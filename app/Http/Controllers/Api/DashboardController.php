<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function all(Request $request)
    {
        // ✅ supports either:
        // - ?month=YYYY-MM (old)
        // - ?months[]=YYYY-MM&months[]=YYYY-MM (new)
        $months = $request->query('months', null);
        $singleMonth = $request->query('month', now()->format('Y-m'));

        // Normalize months
        if (is_string($months)) {
            $months = [$months];
        }

        if (!is_array($months) || count($months) === 0) {
            $months = [$singleMonth];
        }

        // ✅ validate all months
        foreach ($months as $m) {
            if (!preg_match('/^\d{4}-\d{2}$/', $m)) {
                return response()->json(['error' => 'Invalid month format. Use YYYY-MM'], 400);
            }
        }

        // ✅ reusable month filter (OR where like)
        $applyMonthFilter = function ($query) use ($months) {
            return $query->where(function ($q) use ($months) {
                foreach ($months as $m) {
                    $q->orWhere('date', 'like', $m . '%');
                }
            });
        };

        try {
            $baseQuery = DB::table('calendar_entries');
            $applyMonthFilter($baseQuery);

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

            // ✅ grouped totals can accept single or multiple statuses
            $groupedTotals = function ($statuses) use ($applyMonthFilter) {
                $statuses = is_array($statuses) ? $statuses : [$statuses];

                $q = DB::table('calendar_entries')
                    ->join('employees', 'calendar_entries.employee_id', '=', 'employees.id')
                    ->select(
                        'calendar_entries.employee_id',
                        'employees.name',
                        DB::raw('COUNT(*) as total')
                    );

                $applyMonthFilter($q);

                return $q->whereIn('calendar_entries.status', $statuses)
                    ->groupBy('calendar_entries.employee_id', 'employees.name')
                    ->orderByDesc('total')
                    ->get();
            };

            // ✅ NEW: Planned Forced Leaves grouped totals
            // Supports employee_id = NULL (admins not matched to employees) using LEFT JOIN
            // Uses COALESCE so name is always present
            $plannedForcedGroupedTotals = function () use ($applyMonthFilter) {
                $q = DB::table('calendar_entries')
                    ->leftJoin('employees', 'calendar_entries.employee_id', '=', 'employees.id')
                    ->where('calendar_entries.status', 'planned_forced_leave')
                    ->select(
                        'calendar_entries.employee_id',
                        DB::raw('COALESCE(employees.name, calendar_entries.name) as name'),
                        DB::raw('COUNT(*) as total')
                    );

                $applyMonthFilter($q);

                return $q->groupBy('calendar_entries.employee_id', 'name')
                    ->orderByDesc('total')
                    ->get();
            };

            // ✅ Leave cards with latest + history
            $leaveGroupedWithHistory = function ($status) use ($applyMonthFilter) {
                $q = DB::table('calendar_entries')
                    ->join('employees', 'calendar_entries.employee_id', '=', 'employees.id')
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
                    ->orderByDesc('calendar_entries.date');

                $applyMonthFilter($q);

                $rows = $q->get();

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

            /**
             * ✅ CTO card with latest + history
             * Includes BOTH cto + auto_offset entries so history matches the combined "CTO total"
             */
            $ctoGroupedWithHistory = function ($statuses) use ($applyMonthFilter) {
                $statuses = is_array($statuses) ? $statuses : [$statuses];

                $q = DB::table('calendar_entries')
                    ->join('employees', 'calendar_entries.employee_id', '=', 'employees.id')
                    ->whereIn('calendar_entries.status', $statuses)
                    ->select(
                        'calendar_entries.employee_id',
                        'employees.name',
                        'calendar_entries.date',
                        'calendar_entries.status',
                        'calendar_entries.remarks',
                        'calendar_entries.attachment_path'
                    )
                    ->orderBy('calendar_entries.employee_id')
                    ->orderByDesc('calendar_entries.date');

                $applyMonthFilter($q);

                $rows = $q->get();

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
                        'type' => $r->status,
                        'status' => $r->status,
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

            $cto = $ctoGroupedWithHistory(['cto', 'auto_offset']);

            $onDuty = $groupedTotals('on_duty');

            // ✅ NEW: planned forced leaves data for dashboard (no extra API calls needed)
            $plannedForcedLeaves = $plannedForcedGroupedTotals();

            return response()->json([
                'stats' => $stats,
                'on_leave_not_filed' => $onLeaveNotFiled,
                'auto_offset_not_filed' => $autoOffsetNotFiled,
                'on_leave' => $onLeave,
                'auto_offset' => $autoOffset,
                'cto' => $cto,
                'on_duty' => $onDuty,

                // ✅ NEW
                'planned_forced_leaves' => $plannedForcedLeaves,

                // Optional: helpful for frontend label/debug
                'months' => $months,
            ]);
        } catch (\Exception $e) {
            \Log::error("Dashboard all endpoint error: " . $e->getMessage());
            return response()->json(['error' => 'Failed to load dashboard data'], 500);
        }
    }

    // Optional: if you still use /dashboard/stats somewhere
    public function stats(Request $request)
    {
        $month = $request->query('month', now()->format('Y-m'));

        if (!preg_match('/^\d{4}-\d{2}$/', $month)) {
            return response()->json(['error' => 'Invalid month format. Use YYYY-MM'], 400);
        }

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