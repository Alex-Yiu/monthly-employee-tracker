<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function update(Request $request)
    {
        $user = $request->user();

        // ✅ EMPLOYEES CANNOT EDIT PROFILE INFO
        if (($user->role ?? 'employee') !== 'admin') {
            return response()->json([
                'message' => 'Employees cannot edit profile information.',
            ], 403);
        }

        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'middle_name' => 'nullable|string|max:255',
            'last_name' => 'required|string|max:255',
            'suffix' => 'nullable|string|max:255',

            'position' => 'nullable|string|max:255', // Position/Designation
            'unit' => 'nullable|string|max:255',

            'section_head' => 'nullable|string|max:255',
            'regional_director' => 'nullable|string|max:255',
        ]);

        // Keep old "name" column synced (First + M + Last + Suffix)
        $fullName = trim(
            ($validated['first_name'] ?? '') . ' ' .
            (!empty($validated['middle_name']) ? ($validated['middle_name'] . ' ') : '') .
            ($validated['last_name'] ?? '') . ' ' .
            (($validated['suffix'] ?? '') ?: '')
        );

        $user->update(array_merge($validated, [
            'name' => $fullName,
        ]));

        $user->refresh();

        return response()->json([
            'message' => 'Profile updated successfully',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,

                'first_name' => $user->first_name,
                'middle_name' => $user->middle_name,
                'last_name' => $user->last_name,
                'suffix' => $user->suffix,

                'email' => $user->email,
                'role' => $user->role ?? 'employee',

                'position' => $user->position,
                'unit' => $user->unit,
                'section_head' => $user->section_head,
                'regional_director' => $user->regional_director,

                'profile_photo_url' => $user->profile_photo_url,
            ],
        ], 200);
    }
}
