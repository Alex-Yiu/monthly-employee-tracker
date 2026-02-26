<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompanyAlert;
use Illuminate\Http\Request;

class CompanyAlertController extends Controller
{
    /**
     * GET /alerts?month=YYYY-MM
     * ✅ PUBLIC — same as holidays (viewable by everyone)
     */
    public function index(Request $request)
    {
        $request->validate([
            'month' => ['nullable', 'regex:/^\d{4}-\d{2}$/'],
        ]);

        $query = CompanyAlert::query();

        if ($request->filled('month')) {
            $query->where('date', 'like', $request->month . '%');
        }

        return response()->json(
            $query->orderBy('date')->orderBy('id')->get()
        );
    }

    /**
     * POST /alerts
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
            'type' => ['required', 'in:blue,red'],
            'remarks' => ['nullable', 'string'],
        ]);

        // ✅ only one per date
        if (CompanyAlert::where('date', $validated['date'])->exists()) {
            return response()->json(['message' => 'An alert already exists for this date.'], 422);
        }

        $alert = CompanyAlert::create([
            'date' => $validated['date'],
            'type' => $validated['type'],
            'remarks' => $validated['remarks'] ?? null,
            'created_by' => $user->id,
        ]);

        return response()->json($alert, 201);
    }

    /**
     * PUT /alerts/{id}
     * ✅ ADMIN ONLY
     */
    public function update(Request $request, $id)
    {
        $user = $request->user();

        if (!$user || ($user->role ?? 'employee') !== 'admin') {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $validated = $request->validate([
            'type' => ['required', 'in:blue,red'],
            'remarks' => ['nullable', 'string'],
            'date' => ['nullable', 'date', 'date_format:Y-m-d'],
        ]);

        $alert = CompanyAlert::findOrFail($id);

        // if changing date, enforce uniqueness
        if (isset($validated['date']) && $validated['date'] !== $alert->date->format('Y-m-d')) {
            if (CompanyAlert::where('date', $validated['date'])->where('id', '!=', $alert->id)->exists()) {
                return response()->json(['message' => 'An alert already exists for this date.'], 422);
            }
            $alert->date = $validated['date'];
        }

        $alert->type = $validated['type'];
        $alert->remarks = $validated['remarks'] ?? null;

        $alert->save();

        return response()->json($alert);
    }

    /**
     * DELETE /alerts/{id}
     * ✅ ADMIN ONLY
     */
    public function destroy(Request $request, $id)
    {
        $user = $request->user();

        if (!$user || ($user->role ?? 'employee') !== 'admin') {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $alert = CompanyAlert::findOrFail($id);
        $alert->delete();

        return response()->json(null, 204);
    }
}