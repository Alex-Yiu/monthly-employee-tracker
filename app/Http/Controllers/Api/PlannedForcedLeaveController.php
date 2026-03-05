<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CalendarEntry;
use App\Models\Employee;
use Illuminate\Http\Request;

class PlannedForcedLeaveController extends Controller
{
    private function normalizeName(string $name): string
    {
        $name = strtolower(trim($name));
        $name = preg_replace('/[.]/', '', $name);

        // If "Last, First Middle" -> convert to "First Middle Last"
        if (str_contains($name, ',')) {
            [$last, $rest] = array_pad(explode(',', $name, 2), 2, '');
            $name = trim($rest . ' ' . $last);
        }

        // remove remaining non letters/spaces/hyphen/apostrophe
        $name = preg_replace("/[^a-z\s\-']+/", ' ', $name);

        // collapse spaces
        $name = preg_replace('/\s+/', ' ', $name);

        return trim($name);
    }

    private function userDisplayName($user): string
    {
        if (!empty($user->name)) return (string) $user->name;

        $parts = array_filter([
            $user->first_name ?? null,
            $user->middle_name ?? null,
            $user->last_name ?? null,
        ]);

        return trim(implode(' ', $parts));
    }

    /**
     * Resolve employee record for logged-in user.
     * - Employees MUST match.
     * - Admins MAY fail to match; we’ll allow employee_id = null.
     */
    private function tryResolveEmployeeForUser(Request $request): ?Employee
    {
        $user = $request->user();
        if (!$user) {
            abort(401, 'Unauthenticated.');
        }

        // direct link
        if (!empty($user->employee_id)) {
            $emp = Employee::find($user->employee_id);
            if ($emp) return $emp;
        }

        // name match
        $userName = $this->userDisplayName($user);
        $needle = $this->normalizeName($userName);

        $employees = Employee::select('id', 'name')->get();

        foreach ($employees as $emp) {
            if ($this->normalizeName($emp->name) === $needle) {
                return $emp;
            }
        }

        // token match fallback
        $needleTokens = collect(explode(' ', $needle))->filter()->values()->all();
        sort($needleTokens);

        foreach ($employees as $emp) {
            $hay = $this->normalizeName($emp->name);
            $hayTokens = collect(explode(' ', $hay))->filter()->values()->all();
            sort($hayTokens);

            if ($needleTokens === $hayTokens) {
                return $emp;
            }
        }

        return null;
    }

    public function index(Request $request)
    {
        $request->validate([
            'month' => ['nullable', 'regex:/^\d{4}-\d{2}$/'],
            'months' => ['nullable', 'array'],
            'months.*' => ['regex:/^\d{4}-\d{2}$/'],
        ]);

        $months = $request->query('months', null);

        if (is_string($months)) {
            $months = [$months];
        }

        $q = CalendarEntry::query()->where('status', 'planned_forced_leave');

        if (is_array($months) && count($months) > 0) {
            $q->where(function ($sub) use ($months) {
                foreach ($months as $m) {
                    $sub->orWhere('date', 'like', $m . '%');
                }
            });
        } elseif ($request->filled('month')) {
            $q->where('date', 'like', $request->month . '%');
        }

        return response()->json($q->orderBy('date')->orderBy('id')->get());
    }

    /**
     * ✅ THIS WAS MISSING (your route calls it)
     * POST /planned-forced-leaves
     */
    public function store(Request $request)
    {
        $user = $request->user();
        if (!$user) abort(401, 'Unauthenticated.');

        $validated = $request->validate([
            'date' => ['required', 'date', 'date_format:Y-m-d'],
            'remarks' => ['nullable', 'string', 'max:1000'],
        ]);

        $isAdmin = ($user->role ?? 'employee') === 'admin';
        $employee = $this->tryResolveEmployeeForUser($request);

        // ✅ Employees MUST match an employee record
        if (!$isAdmin && !$employee) {
            return response()->json([
                'message' => "Your account name doesn't match any employee record. Please contact admin."
            ], 422);
        }

        // ✅ Uniqueness rules:
        // - If employee_id exists: 1 per employee + date
        // - If employee_id is null (admin not in employees): 1 per creator + date
        if ($employee) {
            $exists = CalendarEntry::where('status', 'planned_forced_leave')
                ->where('employee_id', $employee->id)
                ->where('date', $validated['date'])
                ->exists();

            if ($exists) {
                return response()->json(['message' => 'Planned Forced Leave already exists for this date.'], 422);
            }
        } else {
            $exists = CalendarEntry::where('status', 'planned_forced_leave')
                ->whereNull('employee_id')
                ->where('created_by', $user->id)
                ->where('date', $validated['date'])
                ->exists();

            if ($exists) {
                return response()->json(['message' => 'Planned Forced Leave already exists for this date.'], 422);
            }
        }

        $displayName = $employee ? $employee->name : $this->userDisplayName($user);

        $entry = CalendarEntry::create([
            'employee_id' => $employee?->id, // can be null for admin-not-in-employees
            'created_by'  => $user->id,
            'date'        => $validated['date'],
            'name'        => $displayName,
            'status'      => 'planned_forced_leave',
            'remarks'     => $validated['remarks'] ?? null,
            'color'       => '#E64444',
        ]);

        return response()->json($entry, 201);
    }

    public function update(Request $request, $id)
    {
        $user = $request->user();
        if (!$user) abort(401, 'Unauthenticated.');

        $entry = CalendarEntry::where('status', 'planned_forced_leave')->findOrFail($id);

        $isAdmin = ($user->role ?? 'employee') === 'admin';
        $isOwner = (int)($entry->created_by ?? 0) === (int)$user->id;

        if (!$isAdmin && !$isOwner) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $validated = $request->validate([
            'date' => ['sometimes', 'date', 'date_format:Y-m-d'],
            'remarks' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ]);

        if (isset($validated['date'])) {
            if ($entry->employee_id) {
                $exists = CalendarEntry::where('status', 'planned_forced_leave')
                    ->where('employee_id', $entry->employee_id)
                    ->where('date', $validated['date'])
                    ->where('id', '!=', $entry->id)
                    ->exists();
            } else {
                $exists = CalendarEntry::where('status', 'planned_forced_leave')
                    ->whereNull('employee_id')
                    ->where('created_by', $entry->created_by)
                    ->where('date', $validated['date'])
                    ->where('id', '!=', $entry->id)
                    ->exists();
            }

            if ($exists) {
                return response()->json(['message' => 'Planned Forced Leave already exists for this date.'], 422);
            }

            $entry->date = $validated['date'];
        }

        if (array_key_exists('remarks', $validated)) {
            $entry->remarks = $validated['remarks'];
        }

        $entry->save();
        return response()->json($entry);
    }

    public function destroy(Request $request, $id)
    {
        $user = $request->user();
        if (!$user) abort(401, 'Unauthenticated.');

        $entry = CalendarEntry::where('status', 'planned_forced_leave')->findOrFail($id);

        $isAdmin = ($user->role ?? 'employee') === 'admin';
        $isOwner = (int)($entry->created_by ?? 0) === (int)$user->id;

        if (!$isAdmin && !$isOwner) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $entry->delete();
        return response()->json(null, 204);
    }
}