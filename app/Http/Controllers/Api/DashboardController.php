<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function all(Request $request)
    {
        $month = $request->query('month', now()->format('Y-m'));

        if (!preg_match('/^\d{4}-\d{2}$/', $month)) {
            return response()->json(['error' => 'Invalid month format. Use YYYY-MM'], 400);
        }

        try {
            $baseQuery = DB::table('calendar_entries')
                ->where('date', 'like', $month . '%');

            // ✅ Stats (CTO overall = CTO + Auto-offset)
            $stats = $baseQuery->clone()
                ->selectRaw('
                    COUNT(*) as total_entries,
                    SUM(CASE WHEN status = "on_leave" THEN 1 ELSE 0 END) as on_leave,
                    SUM(CASE WHEN status IN ("cto","auto_offset") THEN 1 ELSE 0 END) as cto,
                    SUM(CASE WHEN status = "auto_offset" THEN 1 ELSE 0 END) as auto_offset,
                    SUM(CASE WHEN status = "on_leave_not_filed" THEN 1 ELSE 0 END) as on_leave_not_filed,
                    SUM(CASE WHEN status = "auto_offset_not_filed" THEN 1 ELSE 0 END) as auto_offset_not_filed
                ')
                ->first();

            // ✅ Non-leave cards (support single OR multiple statuses)
            $groupedTotals = function ($statuses) use ($month) {
                $statuses = is_array($statuses) ? $statuses : [$statuses];

                return DB::table('calendar_entries')
                    ->join('employees', 'calendar_entries.employee_id', '=', 'employees.id')
                    ->where('calendar_entries.date', 'like', $month . '%')
                    ->whereIn('calendar_entries.status', $statuses)
                    ->select(
                        'calendar_entries.employee_id',
                        'employees.name',
                        DB::raw('COUNT(*) as total')
                    )
                    ->groupBy('calendar_entries.employee_id', 'employees.name')
                    ->orderByDesc('total')
                    ->get();
            };

            // ✅ Leave cards with latest + entries history
            $leaveGroupedWithHistory = function ($status) use ($month) {
                $rows = DB::table('calendar_entries')
                    ->join('employees', 'calendar_entries.employee_id', '=', 'employees.id')
                    ->where('calendar_entries.date', 'like', $month . '%')
                    ->where('calendar_entries.status', $status)
                    ->select(
                        'calendar_entries.employee_id',
                        'employees.name',
                        'calendar_entries.date',
                        'calendar_entries.leave_type',
                        'calendar_entries.leave_type_other',
                        'calendar_entries.remarks',
                        'calendar_entries.attachment_path'
                    )
                    ->orderBy('calendar_entries.employee_id')
                    ->orderByDesc('calendar_entries.date')
                    ->get();

                $grouped = [];

                foreach ($rows as $r) {
                    $eid = $r->employee_id;

                    if (!isset($grouped[$eid])) {
                        $grouped[$eid] = [
                            'employee_id' => $eid,
                            'name' => $r->name,
                            'total' => 0,
                            'latest' => null,
                            'entries' => [],
                        ];
                    }

                    $entry = [
                        'date' => $r->date,
                        'leave_type' => $r->leave_type,
                        'leave_type_other' => $r->leave_type_other,
                        'remarks' => $r->remarks,
                        'has_attachment' => !empty($r->attachment_path),
                    ];

                    if ($grouped[$eid]['latest'] === null) {
                        $grouped[$eid]['latest'] = $entry;
                    }

                    $grouped[$eid]['total']++;
                    $grouped[$eid]['entries'][] = $entry;
                }

                $result = array_values($grouped);
                usort($result, fn ($a, $b) => ($b['total'] ?? 0) <=> ($a['total'] ?? 0));

                return $result;
            };

            $onLeaveNotFiled = $leaveGroupedWithHistory('on_leave_not_filed');
            $onLeave = $leaveGroupedWithHistory('on_leave');

            $autoOffsetNotFiled = $groupedTotals('auto_offset_not_filed');
            $autoOffset = $groupedTotals('auto_offset');

            // ✅ CTO table card = overall total (CTO + Auto-offset)
            $cto = $groupedTotals(['cto', 'auto_offset']);

            $onDuty = $groupedTotals('on_duty');

            return response()->json([
                'stats' => $stats,
                'on_leave_not_filed' => $onLeaveNotFiled,
                'auto_offset_not_filed' => $autoOffsetNotFiled,
                'on_leave' => $onLeave,
                'auto_offset' => $autoOffset,
                'cto' => $cto,
                'on_duty' => $onDuty,
            ]);
        } catch (\Exception $e) {
            \Log::error("Dashboard all endpoint error: " . $e->getMessage());
            return response()->json(['error' => 'Failed to load dashboard data'], 500);
        }
    }

    public function stats(Request $request)
    {
        $month = $request->query('month', now()->format('Y-m'));
        $query = DB::table('calendar_entries')->where('date', 'like', $month . '%');

        return response()->json([
            'total_entries' => $query->count(),
            'on_leave' => $query->clone()->where('status', 'on_leave')->count(),

            // ✅ CTO stat card = CTO + Auto-offset
            'cto' => $query->clone()->whereIn('status', ['cto', 'auto_offset'])->count(),

            // ✅ Auto-offset stat card remains separate
            'auto_offset' => $query->clone()->where('status', 'auto_offset')->count(),

            'on_leave_not_filed' => $query->clone()->where('status', 'on_leave_not_filed')->count(),
            'auto_offset_not_filed' => $query->clone()->where('status', 'auto_offset_not_filed')->count(),
        ]);
    }
}
