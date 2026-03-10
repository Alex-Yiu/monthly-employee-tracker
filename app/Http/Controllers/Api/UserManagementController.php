<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class UserManagementController extends Controller
{
    /**
     * Admin: list users
     */
    public function index(Request $request)
    {
        if (($request->user()->role ?? 'employee') !== 'admin') {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $users = User::select(
            'id',
            'name',
            'first_name',
            'middle_name',
            'last_name',
            'suffix',
            'email',
            'role',
            'position',
            'unit',
            'section_head',
            'regional_director',
            'profile_photo',
            'created_at',
            'updated_at'
        )
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($users);
    }

    /**
     * Admin: view single user
     */
    public function show(Request $request, $id)
    {
        if (($request->user()->role ?? 'employee') !== 'admin') {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $user = User::findOrFail($id);

        return response()->json($user);
    }

    /**
     * Normalize title-cased text
     */
    private function normalizeTitleCase(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $value = trim(preg_replace('/\s+/', ' ', $value));

        if ($value === '') {
            return null;
        }

        return Str::of(Str::lower($value))
            ->title()
            ->value();
    }

    /**
     * Normalize suffix
     */
    private function normalizeSuffix(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $value = trim(preg_replace('/\s+/', ' ', $value));

        if ($value === '') {
            return null;
        }

        return Str::upper($value);
    }

    /**
     * Admin: update user
     */
    public function update(Request $request, $id)
    {
        if (($request->user()->role ?? 'employee') !== 'admin') {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $user = User::findOrFail($id);

        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'middle_name' => 'nullable|string|max:255',
            'last_name' => 'required|string|max:255',
            'suffix' => 'nullable|string|max:255',

            'role' => 'required|in:admin,employee',
            'position' => 'nullable|string|max:255',
            'unit' => 'nullable|string|max:255',
            'section_head' => 'nullable|string|max:255',
            'regional_director' => 'nullable|string|max:255',
        ]);

        $firstName = $this->normalizeTitleCase($validated['first_name'] ?? null);
        $middleName = $this->normalizeTitleCase($validated['middle_name'] ?? null);
        $lastName = $this->normalizeTitleCase($validated['last_name'] ?? null);
        $suffix = $this->normalizeSuffix($validated['suffix'] ?? null);

        $position = $this->normalizeTitleCase($validated['position'] ?? null);
        $unit = $this->normalizeTitleCase($validated['unit'] ?? null);
        $sectionHead = $this->normalizeTitleCase($validated['section_head'] ?? null);
        $regionalDirector = $this->normalizeTitleCase($validated['regional_director'] ?? null);

        $fullName = trim(collect([
            $firstName,
            $middleName,
            $lastName,
            $suffix,
        ])->filter(fn ($value) => $value !== null && trim($value) !== '')->implode(' '));

        $user->update([
            'name' => $fullName,
            'first_name' => $firstName,
            'middle_name' => $middleName,
            'last_name' => $lastName,
            'suffix' => $suffix,
            'role' => $validated['role'],
            'position' => $position,
            'unit' => $unit,
            'section_head' => $sectionHead,
            'regional_director' => $regionalDirector,
        ]);

        $user->refresh();

        return response()->json([
            'message' => 'User updated successfully.',
            'user' => $user,
        ], 200);
    }

    /**
     * Admin: delete user
     */
    public function destroy(Request $request, $id)
    {
        if (($request->user()->role ?? 'employee') !== 'admin') {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $targetUser = User::findOrFail($id);

        if ((int) $request->user()->id === (int) $targetUser->id) {
            return response()->json([
                'message' => 'You cannot delete your own account.',
            ], 422);
        }

        $targetUser->delete();

        return response()->json([
            'message' => 'User deleted successfully.',
        ], 200);
    }
}