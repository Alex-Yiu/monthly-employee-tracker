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

        $user = $request->user(); // Sanctum authenticated user

        // Delete old photo if exists
        if ($user->profile_photo) {
            Storage::disk('public')->delete($user->profile_photo);
        }

        // Store new photo
        $path = $request->file('photo')->storePublicly('profile-photos', 'public');

        // Update user
        $user->update(['profile_photo' => $path]);

        // Refresh user data so accessor uses latest value
        $user->refresh();

        return response()->json([
            'message' => 'Profile photo updated successfully',
            'profile_photo_url' => $user->profile_photo_url,
        ]);
    }
}
