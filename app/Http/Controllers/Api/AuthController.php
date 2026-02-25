<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use App\Models\User;

class AuthController extends Controller
{
    /**
     * LOGIN (TOKEN-BASED)
     */
    public function login(Request $request)
    {
        $validated = $request->validate([
            'email'    => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', trim($validated['email']))->first();

        if (!$user || !Hash::check($validated['password'], $user->password)) {
            return response()->json(['message' => 'Invalid email or password'], 401);
        }

        // One active token per user (optional, but you already do this)
        $user->tokens()->delete();
        $token = $user->createToken('auth_token')->plainTextToken;

        $user->refresh();

        return response()->json([
            'token' => $token,
            'user'  => $this->userPayload($user),
        ], 200);
    }

    /**
     * LOGOUT
     */
    public function logout(Request $request)
    {
        // If token is already gone or request is unauthenticated, avoid crashing
        $token = $request->user()?->currentAccessToken();
        if ($token) {
            $token->delete();
        }

        return response()->json([
            'message' => 'Logout successful',
        ]);
    }

    /**
     * REGISTER (AUTO-LOGIN)
     * Updated to match your current users table columns:
     * first_name (required), middle_name (optional), last_name (required), suffix (optional)
     */
    public function register(Request $request)
    {
        $validated = $request->validate([
            'first_name'  => ['required', 'string', 'max:255'],
            'middle_name' => ['nullable', 'string', 'max:255'],
            'last_name'   => ['required', 'string', 'max:255'],
            'suffix'      => ['nullable', 'string', 'max:255'],

            'email'       => ['required', 'email', 'unique:users,email'],
            'password'    => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        // Build the `name` column (full display name)
        $fullName = trim(collect([
            $validated['first_name'] ?? null,
            $validated['middle_name'] ?? null,
            $validated['last_name'] ?? null,
            $validated['suffix'] ?? null,
        ])->filter(fn ($v) => $v !== null && trim($v) !== '')->implode(' '));

        $user = User::create([
            'name'        => $fullName,
            'first_name'  => trim($validated['first_name']),
            'middle_name' => isset($validated['middle_name']) && trim($validated['middle_name']) !== '' ? trim($validated['middle_name']) : null,
            'last_name'   => trim($validated['last_name']),
            'suffix'      => isset($validated['suffix']) && trim($validated['suffix']) !== '' ? trim($validated['suffix']) : null,

            'email'       => trim($validated['email']),
            'password'    => Hash::make($validated['password']),
            'role'        => 'employee',

            // existing fields you already added
            'position'    => null,
            'unit'        => null,
        ]);

        // ✅ create token so user is authenticated immediately after signup
        $token = $user->createToken('auth_token')->plainTextToken;

        $user->refresh();

        return response()->json([
            'token' => $token,
            'user'  => $this->userPayload($user),
        ], 201);
    }

    /**
     * Consistent safe user payload for FE (NO PASSWORD)
     */
    private function userPayload(User $user): array
    {
        return [
            'id'    => $user->id,
            'name'  => $user->name,
            'email' => $user->email,
            'role'  => $user->role ?? 'employee',

            // current profile fields
            'position' => $user->position,
            'unit'     => $user->unit,

            // profile fields
            'first_name'        => $user->first_name ?? null,
            'middle_name'       => $user->middle_name ?? null,
            'last_name'         => $user->last_name ?? null,
            'suffix'            => $user->suffix ?? null,
            'section_head'      => $user->section_head ?? null,
            'regional_director' => $user->regional_director ?? null,

            'profile_photo_url' => $user->profile_photo_url,
        ];
    }
}