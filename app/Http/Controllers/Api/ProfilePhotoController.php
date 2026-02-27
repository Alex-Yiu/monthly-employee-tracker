<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProfilePhotoController extends Controller
{
    public function update(Request $request)
    {
        // ✅ Allow WEBP + increase to 5MB
        $request->validate([
            'photo' => 'required|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
        ]);

        $user = $request->user();

        // ✅ Only delete old photo if it was uploaded into storage (profile-photos/*)
        // If it was a preset like /profiles/foxp1.png, DO NOT delete.
        if ($user->profile_photo && str_starts_with($user->profile_photo, 'profile-photos/')) {
            Storage::disk('public')->delete($user->profile_photo);
        }

        // Store new photo
        $path = $request->file('photo')->storePublicly('profile-photos', 'public');

        // Update user
        $user->update(['profile_photo' => $path]);

        $user->refresh();

        return response()->json([
            'message' => 'Profile photo updated successfully',
            'profile_photo_url' => $user->profile_photo_url,
        ]);
    }

    // ✅ NEW: set preset avatar (stores into profile_photo)
    public function avatar(Request $request)
    {
        $request->validate([
            'avatar' => ['required', 'string', 'max:255'],
        ]);

        $user = $request->user();
        $avatar = $request->input('avatar');

        // ✅ Security: allow only preset path inside public/profiles
        if (!str_starts_with($avatar, '/profiles/')) {
            return response()->json([
                'message' => 'Invalid avatar selected.',
            ], 422);
        }

        // ✅ If old was an uploaded file, delete it
        if ($user->profile_photo && str_starts_with($user->profile_photo, 'profile-photos/')) {
            Storage::disk('public')->delete($user->profile_photo);
        }

        // ✅ Save preset path into the same column
        $user->update([
            'profile_photo' => $avatar,
        ]);

        $user->refresh();

        return response()->json([
            'message' => 'Profile avatar updated successfully',
            'profile_photo_url' => $user->profile_photo_url,
        ]);
    }
}