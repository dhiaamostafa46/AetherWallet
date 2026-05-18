<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Models\User;
use Symfony\Component\HttpFoundation\Response;
use Laravel\Sanctum\PersonalAccessToken;
use Illuminate\Support\Facades\Auth;

class CustomApiAuth
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next, ...$permissions): Response
    {
        $authHeader = $request->header('Authorization') 
            ?? $request->server('HTTP_AUTHORIZATION') 
            ?? $request->server('REDIRECT_HTTP_AUTHORIZATION');

        $token = null;
        if ($authHeader && str_starts_with($authHeader, 'Bearer ')) {
            $token = str_replace('Bearer ', '', $authHeader);
        } elseif ($request->has('api_token')) {
            $token = $request->input('api_token');
        } elseif ($request->query('api_token')) {
            $token = $request->query('api_token');
        }

        if (!$token) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized: Missing or invalid token format. Please provide Authorization Bearer token.'
            ], 401);
        }

        // Resolve token using Laravel Sanctum (supports rotation, revocation, and hashing out-of-the-box)
        $accessToken = PersonalAccessToken::findToken($token);

        if (!$accessToken) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized: Invalid or expired token.'
            ], 401);
        }

        $user = $accessToken->tokenable;

        if (!$user || !$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized: User is inactive or not found.'
            ], 401);
        }

        // Authenticate the user for the current request context
        Auth::login($user);

        // Optional permission check (Spatie Integration)
        foreach ($permissions as $permission) {
            if (!$user->hasPermissionTo($permission) && !$user->hasRole('admin')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Forbidden: You do not have the required permission [' . $permission . ']'
                ], 403);
            }
        }

        return $next($request);
    }
}
