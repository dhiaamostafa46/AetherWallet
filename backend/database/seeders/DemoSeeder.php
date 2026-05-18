<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Department;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Illuminate\Support\Facades\Hash;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Dynamically extract Spatie Permissions directly from registered routes
        $routes = \Illuminate\Support\Facades\Route::getRoutes();
        $permissionsList = [];
        
        foreach ($routes as $route) {
            $middleware = $route->gatherMiddleware();
            foreach ($middleware as $m) {
                if (is_string($m) && str_starts_with($m, 'auth.custom:')) {
                    $parts = explode(':', $m);
                    if (isset($parts[1])) {
                        $routePerms = explode(',', $parts[1]);
                        foreach ($routePerms as $rp) {
                            $permissionsList[] = trim($rp);
                        }
                    }
                }
            }
        }
        
        $permissionsList = array_unique(array_filter($permissionsList));
        
        // Seed each dynamic permission
        $createdPermissions = [];
        foreach ($permissionsList as $permissionName) {
            $createdPermissions[] = Permission::firstOrCreate([
                'name' => $permissionName,
                'guard_name' => 'web'
            ]);
        }

        $adminRole = Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        $hrRole = Role::firstOrCreate(['name' => 'hr_manager', 'guard_name' => 'web']);

        // Give all found route permissions to the admin role
        $adminRole->syncPermissions($createdPermissions);
        
        // Give 'manage employees' permission to the hr_manager role if it exists
        $manageEmployeesPermission = Permission::where('name', 'manage employees')->first();
        if ($manageEmployeesPermission) {
            $hrRole->syncPermissions([$manageEmployeesPermission]);
        }

        // 2. Create User and assign role
        $adminUser = User::create([
            'name' => 'Super Admin',
            'email' => 'admin@example.com',
            'password' => Hash::make('password123'),
        ]);
        $adminUser->assignRole('admin');

        // 3. Create Translatable Departments (Astrotomic)
        $itDept = Department::create(['code' => 'IT_001']);
        
        // Add Arabic Translation
        $itDept->translateOrNew('ar')->name = 'قسم تقنية المعلومات';
        $itDept->translateOrNew('ar')->description = 'القسم المسؤول عن البنية التحتية والبرمجيات';
        
        // Add English Translation
        $itDept->translateOrNew('en')->name = 'Information Technology';
        $itDept->translateOrNew('en')->description = 'Department responsible for IT infrastructure and software';
        
        $itDept->save();

        $hrDept = Department::create(['code' => 'HR_002']);
        $hrDept->translateOrNew('ar')->name = 'الموارد البشرية';
        $hrDept->translateOrNew('en')->name = 'Human Resources';
        $hrDept->save();
    }
}
