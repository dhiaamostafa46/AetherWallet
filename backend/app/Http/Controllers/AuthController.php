<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    /**
     * Authenticate user and return token.
     */
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return $this->errorResponse('Invalid email or password.', 401);
        }

        if (!$user->is_active) {
            return $this->errorResponse('Your account is suspended. Please contact the system administrator.', 403);
        }

        // Update audit fields
        $user->last_login_at = now();
        $user->last_login_ip = $request->ip();
        $user->save();

        // Create standard Sanctum token
        $token = $user->createToken('admin_session')->plainTextToken;

        return $this->successResponse([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'roles' => $user->getRoleNames(),
                'permissions' => $user->getAllPermissions()->pluck('name')
            ]
        ], 'Login successful.');
    }

    /**
     * Destroy current session token.
     */
    public function logout(Request $request)
    {
        $user = \Illuminate\Support\Facades\Auth::user();
        if ($user instanceof \App\Models\User) {
            // Revoke current Sanctum token safely
            $token = $user->currentAccessToken();
            if ($token && method_exists($token, 'delete')) {
                $token->delete();
            }
        }

        return $this->successResponse(null, 'Logout successful.');
    }
}
