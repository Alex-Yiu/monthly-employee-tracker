<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function stats(Request $request)
    {
        $month = $request->query('month', now()->format('Y-m')); // default to current month

        $query = DB::table('calendar_entries')
            ->where('date', 'like', $month . '%');

        return response()->json([
            'total_entries' => $query->count(),
            'on_leave' => $query->clone()->where('status', 'on_leave')->count(),
            'cto' => $query->clone()->where('status', 'cto')->count(),
            'auto_offset' => $query->clone()->where('status', 'auto_offset')->count(),
            'on_leave_not_filed' => $query->clone()->where('status', 'on_leave_not_filed')->count(),
            'auto_offset_not_filed' => $query->clone()->where('status', 'auto_offset_not_filed')->count(),
        ]);
    }

    private function getGroupedTotals(Request $request, $status, $filed = null)
    {
        $month = $request->query('month', now()->format('Y-m'));

        $query = DB::table('calendar_entries')
            ->join('employees', 'calendar_entries.employee_id', '=', 'employees.id')
            ->where('calendar_entries.status', $status)
            ->where('calendar_entries.date', 'like', $month . '%');

        // If filed filter is specified (e.g. not filed = filed is null/false)
        if ($filed !== null) {
            $query->where('calendar_entries.filed', $filed); // adjust column name if different
        }

        return $query->select('employees.name', DB::raw('COUNT(*) as total'))
            ->groupBy('employees.id', 'employees.name')
            ->orderByDesc('total')
            ->get();
    }

    public function onLeaveNotFiled(Request $request)
    {
        return response()->json($this->getGroupedTotals($request, 'on_leave_not_filed'));
    }

    public function autoOffsetNotFiled(Request $request)
    {
        return response()->json($this->getGroupedTotals($request, 'auto_offset_not_filed'));
    }

    public function onLeave(Request $request)
    {
        return response()->json($this->getGroupedTotals($request, 'on_leave'));
    }

    public function autoOffset(Request $request)
    {
        return response()->json($this->getGroupedTotals($request, 'auto_offset'));
    }

    public function cto(Request $request)
    {
        return response()->json($this->getGroupedTotals($request, 'cto'));
    }
    
    public function onDuty(Request $request)
{
    return response()->json($this->getGroupedTotals($request, 'on_duty'));
}
}