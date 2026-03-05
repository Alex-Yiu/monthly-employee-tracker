<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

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

    /**
     * ✅ Set preset avatar
     * POST /api/profile/avatar
     * Body: { "avatar": "/profiles/foxp1.png" } OR { "avatar": "profiles/foxp1.png" }
     */
    public function setAvatar(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'avatar' => 'required|string|max:255',
        ]);

        $avatarInput = $validated['avatar'];

        // Normalize: remove leading slash => "profiles/foxp1.png"
        $avatar = ltrim($avatarInput, '/');

        // ✅ Must be inside "profiles/"
        if (!str_starts_with($avatar, 'profiles/')) {
            return response()->json([
                'message' => 'Invalid avatar path.',
            ], 422);
        }

        // ✅ Must exist inside /public/profiles/
        $publicPath = public_path($avatar); // public/profiles/foxp1.png
        if (!File::exists($publicPath)) {
            return response()->json([
                'message' => 'Avatar not found.',
            ], 404);
        }

        // ✅ Save to DB column (NOT the accessor)
        $user->profile_photo = $avatar; // store as "profiles/foxp1.png"
        $user->save();
        $user->refresh();

        return response()->json([
            'message' => 'Avatar updated successfully',
            'profile_photo_url' => $user->profile_photo_url,
        ], 200);
    }
}