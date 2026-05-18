<?php

namespace App\Repositories;

use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Hash;

class UserRepository extends BaseRepository implements UserRepositoryInterface
{
    /**
     * Get searchable fields array.
     */
    public function getFieldsSearchable(): array
    {
        return ['name', 'email'];
    }

    /**
     * Configure the Model.
     */
    public function model(): string
    {
        return User::class;
    }

    /**
     * Get all users eager loading their Spatie roles and direct permissions.
     */
    public function getAllWithRolesAndPermissions(): Collection
    {
        return $this->model->with(['roles', 'permissions'])->latest()->get();
    }

    /**
     * Find a system user by their primary key.
     */
    public function findById(int $id): ?User
    {
        return $this->find($id);
    }

    /**
     * Create a new administrator user record.
     */
    public function createUser(array $data): User
    {
        $user = $this->model->create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'is_active' => true,
        ]);

        if (isset($data['role'])) {
            $user->assignRole($data['role']);
        }

        return $user;
    }

    /**
     * Update user details and optionally sync roles.
     */
    public function updateUser(int $id, array $data): ?User
    {
        $user = $this->findById($id);
        if (!$user) {
            return null;
        }

        if (isset($data['name'])) {
            $user->name = $data['name'];
        }
        if (isset($data['email'])) {
            $user->email = $data['email'];
        }
        if (!empty($data['password'])) {
            $user->password = Hash::make($data['password']);
        }
        if (isset($data['is_active'])) {
            $user->is_active = (bool) $data['is_active'];
        }

        $user->save();

        if (isset($data['role'])) {
            $user->syncRoles([$data['role']]);
        }

        return $user;
    }

    /**
     * Soft delete a system user from database.
     */
    public function deleteUser(int $id): bool
    {
        // Use BaseRepository delete without spatie activity logs dependencies if not installed
        try {
            return (bool) $this->delete($id, false);
        } catch (\Throwable $e) {
            $user = $this->findById($id);
            if ($user) {
                return (bool) $user->delete();
            }
            return false;
        }
    }
}
