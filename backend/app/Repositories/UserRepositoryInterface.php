<?php

namespace App\Repositories;

use App\Models\User;
use Illuminate\Support\Collection;

interface UserRepositoryInterface
{
    /**
     * Get all users eager loading their Spatie roles and direct permissions.
     *
     * @return \Illuminate\Support\Collection
     */
    public function getAllWithRolesAndPermissions(): Collection;

    /**
     * Find a system user by their primary key.
     *
     * @param  int  $id
     * @return \App\Models\User|null
     */
    public function findById(int $id): ?User;

    /**
     * Create a new administrator user record.
     *
     * @param  array  $data
     * @return \App\Models\User
     */
    public function createUser(array $data): User;

    /**
     * Update user details and optionally sync roles.
     *
     * @param  int  $id
     * @param  array  $data
     * @return \App\Models\User|null
     */
    public function updateUser(int $id, array $data): ?User;

    /**
     * Soft delete a system user from database.
     *
     * @param  int  $id
     * @return bool
     */
    public function deleteUser(int $id): bool;
}
