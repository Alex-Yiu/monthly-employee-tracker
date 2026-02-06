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

        $onLeave = $query->clone()->where('status', 'on_leave')->count();
        $cto = $query->clone()->where('status', 'cto')->count();
        $autoOffset = $query->clone()->where('status', 'auto_offset')->count();

        return response()->json([
            'total_entries' => $query->count(),
            'on_leave'      => $onLeave,
            'cto'           => $cto,
            'auto_offset'   => $autoOffset,
        ]);
    }

    private function buildFilteredQuery(Request $request, $status)
    {
        $month = $request->query('month', now()->format('Y-m')); // default to current month

        $query = DB::table('calendar_entries')
            ->join('employees', 'calendar_entries.employee_id', '=', 'employees.id')
            ->where('status', $status)
            ->where('date', 'like', $month . '%');

        return $query->select('employees.name', DB::raw('COUNT(*) as total'))
            ->groupBy('employees.id', 'employees.name');
    }

    public function onLeaveNotFiled(Request $request)
    {
        $data = $this->buildFilteredQuery($request, 'on_leave_not_filed')->get();
        return response()->json($data);
    }

    public function autoOffsetNotFiled(Request $request)
    {
        $data = $this->buildFilteredQuery($request, 'auto_offset_not_filed')->get();
        return response()->json($data);
    }

    public function onLeave(Request $request)
    {
        $data = $this->buildFilteredQuery($request, 'on_leave')->get();
        return response()->json($data);
    }

    public function autoOffset(Request $request)
    {
        $data = $this->buildFilteredQuery($request, 'auto_offset')->get();
        return response()->json($data);
    }

    public function cto(Request $request)
    {
        $data = $this->buildFilteredQuery($request, 'cto')->get();
        return response()->json($data);
    }
}