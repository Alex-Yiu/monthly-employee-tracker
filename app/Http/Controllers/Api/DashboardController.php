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

            $stats = $baseQuery->clone()
                ->selectRaw('
                    COUNT(*) as total_entries,
                    SUM(CASE WHEN status = "on_leave" THEN 1 ELSE 0 END) as on_leave,
                    SUM(CASE WHEN status = "cto" THEN 1 ELSE 0 END) as cto,
                    SUM(CASE WHEN status = "auto_offset" THEN 1 ELSE 0 END) as auto_offset,
                    SUM(CASE WHEN status = "on_leave_not_filed" THEN 1 ELSE 0 END) as on_leave_not_filed,
                    SUM(CASE WHEN status = "auto_offset_not_filed" THEN 1 ELSE 0 END) as auto_offset_not_filed
                ')
                ->first();

            $groupedTotals = function ($status) use ($month) {
                return DB::table('calendar_entries')
                    ->join('employees', 'calendar_entries.employee_id', '=', 'employees.id')
                    ->where('calendar_entries.date', 'like', $month . '%')
                    ->where('calendar_entries.status', $status)
                    ->select('employees.name', DB::raw('COUNT(*) as total'))
                    ->groupBy('employees.id', 'employees.name')
                    ->orderByDesc('total')
                    ->get();
            };

            $onLeaveNotFiled = $groupedTotals('on_leave_not_filed');
            $autoOffsetNotFiled = $groupedTotals('auto_offset_not_filed');
            $onLeave = $groupedTotals('on_leave');
            $autoOffset = $groupedTotals('auto_offset');
            $cto = $groupedTotals('cto');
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

    // Keep stats if you want fallback
    public function stats(Request $request)
    {
        $month = $request->query('month', now()->format('Y-m'));
        $query = DB::table('calendar_entries')->where('date', 'like', $month . '%');
        return response()->json([
            'total_entries' => $query->count(),
            'on_leave' => $query->clone()->where('status', 'on_leave')->count(),
            'cto' => $query->clone()->where('status', 'cto')->count(),
            'auto_offset' => $query->clone()->where('status', 'auto_offset')->count(),
            'on_leave_not_filed' => $query->clone()->where('status', 'on_leave_not_filed')->count(),
            'auto_offset_not_filed' => $query->clone()->where('status', 'auto_offset_not_filed')->count(),
        ]);
    }
}