<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Repositories\UserRepositoryInterface;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class UserController extends Controller
{
    /**
     * The User repository instance.
     *
     * @var \App\Repositories\UserRepositoryInterface
     */
    protected UserRepositoryInterface $userRepo;

    /**
     * Create a new controller instance.
     *
     * @param  \App\Repositories\UserRepositoryInterface  $userRepo
     */
    public function __construct(UserRepositoryInterface $userRepo)
    {
        $this->userRepo = $userRepo;
    }

    /**
     * List all system users with their roles and permissions.
     */
    public function index(): JsonResponse
    {
        $users = $this->userRepo->getAllWithRolesAndPermissions();

        $formatted = $users->map(function ($user) {
            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'is_active' => $user->is_active,
                'last_login_at' => $user->last_login_at?->toIso8601String(),
                'last_login_ip' => $user->last_login_ip,
                'roles' => $user->roles->pluck('name'),
                'permissions' => $user->getAllPermissions()->pluck('name'),
                'created_at' => $user->created_at->toIso8601String(),
            ];
        });

        return $this->successResponse($formatted);
    }

    /**
     * Create a new administrator/manager user.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:6',
            'role' => 'required|string|in:admin,hr_manager',
        ]);

        $user = $this->userRepo->createUser($validated);

        return $this->successResponse([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'is_active' => $user->is_active,
            'roles' => $user->roles->pluck('name'),
        ], 'User created successfully.', 201);
    }

    /**
     * Update user details or suspend/activate status.
     */
    public function update(Request $request, $id): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|string|email|max:255|unique:users,email,' . $id,
            'password' => 'sometimes|nullable|string|min:6',
            'is_active' => 'sometimes|boolean',
            'role' => 'sometimes|string|in:admin,hr_manager',
        ]);

        $user = $this->userRepo->updateUser((int) $id, $validated);

        if (!$user) {
            return $this->errorResponse('User not found.', 404);
        }

        return $this->successResponse([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'is_active' => $user->is_active,
            'roles' => $user->roles->pluck('name'),
        ], 'User updated successfully.');
    }

    /**
     * Soft delete a user from the system.
     */
    public function destroy($id): JsonResponse
    {
        $user = $this->userRepo->findById((int) $id);
        if (!$user) {
            return $this->errorResponse('User not found.', 404);
        }

        if ($user->id === \Illuminate\Support\Facades\Auth::id()) {
            return $this->errorResponse('Cannot delete your own active session user.', 400);
        }

        $this->userRepo->deleteUser((int) $id);

        return $this->successResponse(null, 'User soft deleted successfully.');
    }
}
