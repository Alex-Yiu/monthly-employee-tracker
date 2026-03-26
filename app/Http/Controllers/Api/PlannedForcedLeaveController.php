<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CalendarEntry;
use App\Models\User;
use App\Models\UserBalance;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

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
     * Resolve user record for logged-in user (using users table)
     */
    private function tryResolveUser(Request $request): ?User
    {
        $user = $request->user();
        if (!$user) {
            abort(401, 'Unauthenticated.');
        }

        // If user already has employee_id linked (optional)
        if (!empty($user->employee_id)) {
            return User::find($user->employee_id);
        }

        // Name-based matching (fallback)
        $userName = $this->userDisplayName($user);
        $needle = $this->normalizeName($userName);

        $users = User::select('id', 'name', 'first_name', 'middle_name', 'last_name')
            ->where('role', 'employee')
            ->get();

        foreach ($users as $u) {
            if ($this->normalizeName($this->userDisplayName($u)) === $needle) {
                return $u;
            }
        }

        // Token match fallback
        $needleTokens = collect(explode(' ', $needle))->filter()->values()->all();
        sort($needleTokens);

        foreach ($users as $u) {
            $hay = $this->normalizeName($this->userDisplayName($u));
            $hayTokens = collect(explode(' ', $hay))->filter()->values()->all();
            sort($hayTokens);
            if ($needleTokens === $hayTokens) {
                return $u;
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

        $months = $request->query('months');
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

        return response()->json(
            $q->orderBy('date')->orderBy('id')->get()
        );
    }

    /**
     * CREATE PLANNED FORCED LEAVE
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
        $matchedUser = $this->tryResolveUser($request);

        // Employees MUST match a user record
        if (!$isAdmin && !$matchedUser) {
            return response()->json([
                'message' => "Your account name doesn't match any employee record. Please contact admin."
            ], 422);
        }

        // Uniqueness check
        if ($matchedUser) {
            $exists = CalendarEntry::where('status', 'planned_forced_leave')
                ->where('employee_id', $matchedUser->id)
                ->where('date', $validated['date'])
                ->exists();
        } else {
            $exists = CalendarEntry::where('status', 'planned_forced_leave')
                ->whereNull('employee_id')
                ->where('created_by', $user->id)
                ->where('date', $validated['date'])
                ->exists();
        }

        if ($exists) {
            return response()->json(['message' => 'Planned Forced Leave already exists for this date.'], 422);
        }

        $displayName = $matchedUser
            ? $this->userDisplayName($matchedUser)
            : $this->userDisplayName($user);

        $entry = CalendarEntry::create([
            'employee_id' => $matchedUser?->id,   // can be null for some admins
            'created_by'  => $user->id,
            'date'        => $validated['date'],
            'name'        => $displayName,
            'status'      => 'planned_forced_leave',
            'remarks'     => $validated['remarks'] ?? null,
            'color'       => '#E64444',
        ]);

        $usesrBalance = UserBalance::create([
            'calendar_entry_id' => $entry->id,
            'user_id' => Auth::user()->id,
            'current_fl' => 5,
            'current_vl' => 5,
            'used_fl' => 2,
            'used_vl' => 0,
            'undertime' => 0.008
        ]);


        return response()->json($usesrBalance, 201);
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
            $existsQuery = CalendarEntry::where('status', 'planned_forced_leave')
                ->where('date', $validated['date'])
                ->where('id', '!=', $entry->id);

            if ($entry->employee_id) {
                $existsQuery->where('employee_id', $entry->employee_id);
            } else {
                $existsQuery->whereNull('employee_id')
                    ->where('created_by', $entry->created_by);
            }

            if ($existsQuery->exists()) {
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
