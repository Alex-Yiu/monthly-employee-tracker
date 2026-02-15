<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function update(Request $request)
    {
        $request->validate([
            'name'     => 'required|string|max:255',
            'position' => 'nullable|string|max:255',
            'unit'     => 'nullable|string|max:255',
        ]);

        $user = $request->user();

        $user->update([
            'name'     => $request->name,
            'position' => $request->position,
            'unit'     => $request->unit,
        ]);

        $user->refresh();

        return response()->json([
            'message' => 'Profile updated successfully',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role ?? 'employee',
                'position' => $user->position,
                'unit' => $user->unit,
                'profile_photo_url' => $user->profile_photo_url,
            ],
        ], 200);
    }
}
