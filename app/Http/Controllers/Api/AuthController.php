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

            'favorite_color_answer' => ['required', 'string', 'max:255'],
            'pet_name_answer'       => ['required', 'string', 'max:255'],
        ]);

        $fullName = trim(collect([
            $validated['first_name'] ?? null,
            $validated['middle_name'] ?? null,
            $validated['last_name'] ?? null,
            $validated['suffix'] ?? null,
        ])->filter(fn ($v) => $v !== null && trim($v) !== '')->implode(' '));

        $user = User::create([
            'name'        => $fullName,
            'first_name'  => trim($validated['first_name']),
            'middle_name' => isset($validated['middle_name']) && trim($validated['middle_name']) !== ''
                ? trim($validated['middle_name'])
                : null,
            'last_name'   => trim($validated['last_name']),
            'suffix'      => isset($validated['suffix']) && trim($validated['suffix']) !== ''
                ? trim($validated['suffix'])
                : null,

            'email'       => trim($validated['email']),
            'password'    => Hash::make($validated['password']),
            'role'        => 'employee',

            'position'    => null,
            'unit'        => null,

            'recovery_favorite_color' => Hash::make($this->normalizeAnswer($validated['favorite_color_answer'])),
            'recovery_pet_name'       => Hash::make($this->normalizeAnswer($validated['pet_name_answer'])),
        ]);

        $token = $user->createToken('auth_token')->plainTextToken;

        $user->refresh();

        return response()->json([
            'token' => $token,
            'user'  => $this->userPayload($user),
        ], 201);
    }

    /**
     * VERIFY RECOVERY ANSWERS
     * If either favorite color OR pet name is correct, recovery passes.
     */
    public function verifyRecovery(Request $request)
    {
        $validated = $request->validate([
            'first_name'            => ['required', 'string', 'max:255'],
            'last_name'             => ['required', 'string', 'max:255'],
            'email'                 => ['required', 'email'],
            'favorite_color_answer' => ['nullable', 'string', 'max:255'],
            'pet_name_answer'       => ['nullable', 'string', 'max:255'],
        ]);

        $user = User::whereRaw('LOWER(first_name) = ?', [strtolower(trim($validated['first_name']))])
            ->whereRaw('LOWER(last_name) = ?', [strtolower(trim($validated['last_name']))])
            ->whereRaw('LOWER(email) = ?', [strtolower(trim($validated['email']))])
            ->first();

        if (!$user) {
            return response()->json([
                'message' => 'No account matched the provided information.',
            ], 404);
        }

        $favoriteColorCorrect = false;
        $petNameCorrect = false;

        if (!empty($validated['favorite_color_answer']) && $user->recovery_favorite_color) {
            $favoriteColorCorrect = Hash::check(
                $this->normalizeAnswer($validated['favorite_color_answer']),
                $user->recovery_favorite_color
            );
        }

        if (!empty($validated['pet_name_answer']) && $user->recovery_pet_name) {
            $petNameCorrect = Hash::check(
                $this->normalizeAnswer($validated['pet_name_answer']),
                $user->recovery_pet_name
            );
        }

        if (!$favoriteColorCorrect && !$petNameCorrect) {
            return response()->json([
                'message' => 'Recovery answers did not match.',
            ], 422);
        }

        return response()->json([
            'message' => 'Recovery verified successfully.',
            'recovery_verified' => true,
            'user_id' => $user->id,
        ], 200);
    }

    /**
     * RESET PASSWORD AFTER RECOVERY
     */
    public function resetRecoveredPassword(Request $request)
    {
        $validated = $request->validate([
            'user_id'   => ['required', 'integer', 'exists:users,id'],
            'password'  => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = User::findOrFail($validated['user_id']);

        $user->password = Hash::make($validated['password']);
        $user->tokens()->delete();
        $user->save();

        return response()->json([
            'message' => 'Password updated successfully. You may now log in.',
        ], 200);
    }

    /**
     * Normalize answers before hashing/checking
     */
    private function normalizeAnswer(?string $value): string
    {
        return strtolower(trim((string) $value));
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

            'position' => $user->position,
            'unit'     => $user->unit,

            'first_name'        => $user->first_name ?? null,
            'middle_name'       => $user->middle_name ?? null,
            'last_name'         => $user->last_name ?? null,
            'suffix'            => $user->suffix ?? null,
            'section_head'      => $user->section_head ?? null,
            'regional_director' => $user->regional_director ?? null,

            'has_recovery_favorite_color' => !empty($user->recovery_favorite_color),
            'has_recovery_pet_name'       => !empty($user->recovery_pet_name),

            'profile_photo_url' => $user->profile_photo_url,
        ];
    }
}