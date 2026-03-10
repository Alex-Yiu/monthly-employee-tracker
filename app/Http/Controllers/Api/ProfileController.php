<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;

class ProfileController extends Controller
{
    public function update(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'middle_name' => 'nullable|string|max:255',
            'last_name' => 'required|string|max:255',
            'suffix' => 'nullable|string|max:255',

            'position' => 'nullable|string|max:255',
            'unit' => 'nullable|string|max:255',
            'section_head' => 'nullable|string|max:255',
            'regional_director' => 'nullable|string|max:255',
        ]);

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

                'has_recovery_favorite_color' => !empty($user->recovery_favorite_color),
                'has_recovery_pet_name'       => !empty($user->recovery_pet_name),

                'profile_photo_url' => $user->profile_photo_url,
            ],
        ], 200);
    }

    public function updateRecoveryInfo(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'favorite_color_answer' => 'required|string|max:255',
            'pet_name_answer' => 'required|string|max:255',
        ]);

        $user->recovery_favorite_color = Hash::make($this->normalizeAnswer($validated['favorite_color_answer']));
        $user->recovery_pet_name = Hash::make($this->normalizeAnswer($validated['pet_name_answer']));
        $user->save();
        $user->refresh();

        return response()->json([
            'message' => 'Recovery information updated successfully',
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

                'has_recovery_favorite_color' => !empty($user->recovery_favorite_color),
                'has_recovery_pet_name'       => !empty($user->recovery_pet_name),

                'profile_photo_url' => $user->profile_photo_url,
            ],
        ], 200);
    }

    private function normalizeAnswer(?string $value): string
    {
        return strtolower(trim((string) $value));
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
        $avatar = ltrim($avatarInput, '/');

        if (!str_starts_with($avatar, 'profiles/')) {
            return response()->json([
                'message' => 'Invalid avatar path.',
            ], 422);
        }

        $publicPath = public_path($avatar);
        if (!File::exists($publicPath)) {
            return response()->json([
                'message' => 'Avatar not found.',
            ], 404);
        }

        $user->profile_photo = $avatar;
        $user->save();
        $user->refresh();

        return response()->json([
            'message' => 'Avatar updated successfully',
            'profile_photo_url' => $user->profile_photo_url,
        ], 200);
    }
}