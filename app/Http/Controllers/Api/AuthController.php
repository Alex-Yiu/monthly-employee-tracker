<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use App\Models\User;

class AuthController extends Controller
{
    /**
     * LOGIN (TOKEN-BASED)
     */
   public function login(Request $request)
{
    $validator = Validator::make($request->all(), [
        'email'    => 'required|email',
        'password' => 'required|string',
    ]);

    if ($validator->fails()) {
        return response()->json([
            'message' => 'Validation failed',
            'errors'  => $validator->errors(),
        ], 422);
    }

    $user = User::where('email', trim($request->email))->first();

    if (!$user || !Hash::check($request->password, $user->password)) {
        return response()->json(['message' => 'Invalid email or password'], 401);
    }

    $user->tokens()->delete();
    $token = $user->createToken('auth_token')->plainTextToken;

    return response()->json([
        'token' => $token,
        'user'  => [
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

    /**
     * LOGOUT
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logout successful',
        ]);
    }

    /**
     * REGISTER
     */
            public function register(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'fullName' => 'required|string|max:255',
            'email'    => 'required|email|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $user = User::create([
            'name'     => $request->fullName,
            'email'    => trim($request->email),
            'password' => Hash::make($request->password),
            'role'     => 'employee',
            'position' => null,
            'unit'     => null,
        ]);

        // ✅ CREATE TOKEN JUST LIKE LOGIN
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'token' => $token, // ⭐ VERY IMPORTANT
            'user'  => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role ?? 'employee',
                'position' => $user->position,
                'unit' => $user->unit,
                'profile_photo_url' => $user->profile_photo_url,
            ],
        ], 201);
    }

}
