<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;        // ← Added this line
use App\Exports\DashboardEntriesExport;
use App\Exports\DashboardEntriesCsvExport;
use App\Models\UserBalance;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class DashboardController extends Controller
{
    public function all(Request $request)
    {
        $userBalance = UserBalance::all();


        Log::info("USER BALANCE" . $userBalance);

        // ✅ supports either: ?month=YYYY-MM or ?months[]=YYYY-MM
        $months = $request->query('months', null);
        $singleMonth = $request->query('month', now()->format('Y-m'));

        // Normalize months
        if (is_string($months)) {
            $months = [$months];
        }
        if (!is_array($months) || count($months) === 0) {
            $months = [$singleMonth];
        }

        // Validate months
        foreach ($months as $m) {
            if (!preg_match('/^\d{4}-\d{2}$/', $m)) {
                return response()->json(['error' => 'Invalid month format. Use YYYY-MM'], 400);
            }
        }

        // Reusable month filter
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

            // Stats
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

            // Grouped totals
            $groupedTotals = function ($statuses) use ($applyMonthFilter) {
                $statuses = is_array($statuses) ? $statuses : [$statuses];

                $q = DB::table('calendar_entries')
                    ->join('users', 'calendar_entries.employee_id', '=', 'users.id')
                    ->select(
                        'calendar_entries.employee_id',
                        'users.name',
                        DB::raw('COUNT(*) as total')
                    );

                $applyMonthFilter($q);

                return $q->whereIn('calendar_entries.status', $statuses)
                    ->groupBy('calendar_entries.employee_id', 'users.name')
                    ->orderByDesc('total')
                    ->get();
            };

            // Planned Forced Leaves
            $plannedForcedGroupedTotals = function () use ($applyMonthFilter) {
                $q = DB::table('calendar_entries')
                    ->leftJoin('users', 'calendar_entries.employee_id', '=', 'users.id')
                    ->where('calendar_entries.status', 'planned_forced_leave')
                    ->select(
                        'calendar_entries.employee_id',
                        DB::raw('COALESCE(users.name, calendar_entries.name) as name'),
                        DB::raw('COUNT(*) as total')
                    );

                $applyMonthFilter($q);

                return $q->groupBy('calendar_entries.employee_id', 'name')
                    ->orderByDesc('total')
                    ->get();
            };

            // Leave cards with latest + history
            $leaveGroupedWithHistory = function ($status) use ($applyMonthFilter) {
                $q = DB::table('calendar_entries')
                    ->join('users', 'calendar_entries.employee_id', '=', 'users.id')
                    ->where('calendar_entries.status', $status)
                    ->select(
                        'calendar_entries.employee_id',
                        'users.name',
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
                            'name'        => $r->name,
                            'total'       => 0,
                            'latest'      => null,
                            'entries'     => [],
                        ];
                    }
                    $entry = [
                        'date'             => $r->date,
                        'leave_type'       => $r->leave_type,
                        'leave_type_other' => $r->leave_type_other,
                        'remarks'          => $r->remarks,
                        'has_attachment'   => !empty($r->attachment_path),
                    ];

                    if ($grouped[$eid]['latest'] === null) {
                        $grouped[$eid]['latest'] = $entry;
                    }
                    $grouped[$eid]['total']++;
                    $grouped[$eid]['entries'][] = $entry;
                }

                $result = array_values($grouped);
                usort($result, fn($a, $b) => ($b['total'] ?? 0) <=> ($a['total'] ?? 0));
                return $result;
            };

            // CTO card (cto + auto_offset)
            $ctoGroupedWithHistory = function ($statuses) use ($applyMonthFilter) {
                $statuses = is_array($statuses) ? $statuses : [$statuses];

                $q = DB::table('calendar_entries')
                    ->join('users', 'calendar_entries.employee_id', '=', 'users.id')
                    ->whereIn('calendar_entries.status', $statuses)
                    ->select(
                        'calendar_entries.employee_id',
                        'users.name',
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
                            'name'        => $r->name,
                            'total'       => 0,
                            'latest'      => null,
                            'entries'     => [],
                        ];
                    }
                    $entry = [
                        'date'           => $r->date,
                        'type'           => $r->status,
                        'status'         => $r->status,
                        'remarks'        => $r->remarks,
                        'has_attachment' => !empty($r->attachment_path),
                    ];

                    if ($grouped[$eid]['latest'] === null) {
                        $grouped[$eid]['latest'] = $entry;
                    }
                    $grouped[$eid]['total']++;
                    $grouped[$eid]['entries'][] = $entry;
                }

                $result = array_values($grouped);
                usort($result, fn($a, $b) => ($b['total'] ?? 0) <=> ($a['total'] ?? 0));
                return $result;
            };

            // Execute queries
            $onLeaveNotFiled    = $leaveGroupedWithHistory('on_leave_not_filed');
            $onLeave            = $leaveGroupedWithHistory('on_leave');
            $autoOffsetNotFiled = $groupedTotals('auto_offset_not_filed');
            $autoOffset         = $groupedTotals('auto_offset');
            $cto                = $ctoGroupedWithHistory(['cto', 'auto_offset']);
            $onDuty             = $groupedTotals('on_duty');
            $plannedForcedLeaves = $plannedForcedGroupedTotals();

            return response()->json([
                'UserBalance' => $userBalance,

                'stats'                 => $stats,
                'on_leave_not_filed'    => $onLeaveNotFiled,
                'auto_offset_not_filed' => $autoOffsetNotFiled,
                'on_leave'              => $onLeave,
                'auto_offset'           => $autoOffset,
                'cto'                   => $cto,
                'on_duty'               => $onDuty,
                'planned_forced_leaves' => $plannedForcedLeaves,
                'months'                => $months,
            ]);
        } catch (\Exception $e) {
            Log::error("Dashboard all endpoint error: " . $e->getMessage());   // ← Fixed
            return response()->json(['error' => 'Failed to load dashboard data'], 500);
        }
    }

    // ==================== Export Methods ====================
    private function getExportRows(array $months)
    {
        return DB::table('calendar_entries')
            ->leftJoin('users', 'calendar_entries.employee_id', '=', 'users.id')
            ->where(function ($q) use ($months) {
                foreach ($months as $m) {
                    $q->orWhere('calendar_entries.date', 'like', $m . '%');
                }
            })
            ->select(
                'calendar_entries.employee_id',
                DB::raw('COALESCE(users.name, calendar_entries.name) as name'),
                'calendar_entries.date',
                'calendar_entries.status',
                'calendar_entries.leave_type',
                'calendar_entries.leave_type_other',
                'calendar_entries.remarks',
                'calendar_entries.original_file_name',
                'calendar_entries.created_at',
                'calendar_entries.updated_at',
                DB::raw('CASE WHEN calendar_entries.attachment_path IS NOT NULL AND calendar_entries.attachment_path != "" THEN 1 ELSE 0 END as has_attachment')
            )
            ->orderBy('calendar_entries.date', 'asc')
            ->orderBy('name', 'asc')
            ->get();
    }

    public function exportExcel(Request $request): BinaryFileResponse
    {
        if (!$request->user() || $request->user()->role !== 'admin') {
            abort(403, 'Unauthorized');
        }
        $months = $this->normalizeMonths($request);
        $rows = $this->getExportRows($months);
        $filename = $this->makeExportFilename($months, 'xlsx');
        return Excel::download(new DashboardEntriesExport($rows), $filename);
    }

    public function exportCsv(Request $request): BinaryFileResponse
    {
        if (!$request->user() || $request->user()->role !== 'admin') {
            abort(403, 'Unauthorized');
        }
        $months = $this->normalizeMonths($request);
        $rows = $this->getExportRows($months);
        $filename = $this->makeExportFilename($months, 'csv');
        return Excel::download(
            new DashboardEntriesCsvExport($rows),
            $filename,
            \Maatwebsite\Excel\Excel::CSV,
            ['Content-Type' => 'text/csv; charset=UTF-8']
        );
    }

    public function stats(Request $request)
    {
        $month = $request->query('month', now()->format('Y-m'));
        if (!preg_match('/^\d{4}-\d{2}$/', $month)) {
            return response()->json(['error' => 'Invalid month format. Use YYYY-MM'], 400);
        }
        $query = DB::table('calendar_entries')->where('date', 'like', $month . '%');
        return response()->json([
            'total_entries'        => $query->count(),
            'on_leave'             => $query->clone()->where('status', 'on_leave')->count(),
            'cto'                  => $query->clone()->whereIn('status', ['cto', 'auto_offset'])->count(),
            'auto_offset'          => $query->clone()->where('status', 'auto_offset')->count(),
            'on_leave_not_filed'   => $query->clone()->where('status', 'on_leave_not_filed')->count(),
            'auto_offset_not_filed' => $query->clone()->where('status', 'auto_offset_not_filed')->count(),
        ]);
    }

    private function normalizeMonths(Request $request): array
    {
        $months = $request->query('months', null);
        $singleMonth = $request->query('month', now()->format('Y-m'));
        if (is_string($months)) {
            $months = [$months];
        }
        if (!is_array($months) || count($months) === 0) {
            $months = [$singleMonth];
        }
        foreach ($months as $m) {
            if (!preg_match('/^\d{4}-\d{2}$/', $m)) {
                abort(400, 'Invalid month format. Use YYYY-MM');
            }
        }
        return array_values(array_unique($months));
    }

    private function makeExportFilename(array $months, string $extension): string
    {
        $monthNames = [
            1 => 'january',
            2 => 'february',
            3 => 'march',
            4 => 'april',
            5 => 'may',
            6 => 'june',
            7 => 'july',
            8 => 'august',
            9 => 'september',
            10 => 'october',
            11 => 'november',
            12 => 'december',
        ];
        sort($months);
        $first = $months[0] ?? now()->format('Y-m');
        $last = $months[count($months) - 1] ?? $first;
        [$year] = explode('-', $first);
        $firstMonthNum = (int) explode('-', $first)[1];
        $lastMonthNum = (int) explode('-', $last)[1];
        $firstLabel = $monthNames[$firstMonthNum] ?? 'month';
        $lastLabel = $monthNames[$lastMonthNum] ?? 'month';
        $monthPart = $firstMonthNum === $lastMonthNum
            ? $firstLabel
            : "{$firstLabel}-{$lastLabel}";
        return "employee-monthly-report-{$year}-{$monthPart}.{$extension}";
    }
}
