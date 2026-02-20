<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompanyHoliday;
use Illuminate\Http\Request;

class CompanyHolidayController extends Controller
{
    /**
     * GET /holidays?month=YYYY-MM
     * ✅ PUBLIC — employees + admin can view
     */
    public function index(Request $request)
    {
        $request->validate([
            'month' => ['nullable', 'regex:/^\d{4}-\d{2}$/'],
        ]);

        $query = CompanyHoliday::query();

        if ($request->filled('month')) {
            $query->where('date', 'like', $request->month . '%');
        }

        return response()->json(
            $query->orderBy('date')->orderBy('id')->get()
        );
    }

    /**
     * POST /holidays
     * ✅ ADMIN ONLY
     */
    public function store(Request $request)
    {
        $user = $request->user();

        if (!$user || ($user->role ?? 'employee') !== 'admin') {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $validated = $request->validate([
            'date' => ['required', 'date', 'date_format:Y-m-d'],
            'name' => ['required', 'string', 'max:255'],
        ]);

        $holiday = CompanyHoliday::create([
            'date' => $validated['date'],
            'name' => $validated['name'],
            'created_by' => $user->id,
        ]);

        return response()->json($holiday, 201);
    }

    /**
     * PUT /holidays/{id}
     * ✅ ADMIN ONLY
     * 🔥 THIS IS WHAT WAS MISSING FOR EDIT TO WORK
     */
    public function update(Request $request, $id)
    {
        $user = $request->user();

        if (!$user || ($user->role ?? 'employee') !== 'admin') {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'date' => ['nullable', 'date', 'date_format:Y-m-d'],
        ]);

        $holiday = CompanyHoliday::findOrFail($id);

        // update fields safely
        if (isset($validated['name'])) {
            $holiday->name = $validated['name'];
        }

        if (isset($validated['date'])) {
            $holiday->date = $validated['date'];
        }

        $holiday->save();

        return response()->json($holiday);
    }

    /**
     * DELETE /holidays/{id}
     * ✅ ADMIN ONLY
     */
    public function destroy(Request $request, $id)
    {
        $user = $request->user();

        if (!$user || ($user->role ?? 'employee') !== 'admin') {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $holiday = CompanyHoliday::findOrFail($id);
        $holiday->delete();

        return response()->json(null, 204);
    }
}