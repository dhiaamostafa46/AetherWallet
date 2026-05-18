<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(
            \Modules\Employee\Repositories\EmployeeRepositoryInterface::class,
            \Modules\Employee\Repositories\EmployeeRepository::class
        );

        $this->app->bind(
            \Modules\Employee\Repositories\WalletRepositoryInterface::class,
            \Modules\Employee\Repositories\WalletRepository::class
        );

        $this->app->bind(
            \Modules\Transaction\Repositories\TransactionRepositoryInterface::class,
            \Modules\Transaction\Repositories\TransactionRepository::class
        );

        $this->app->bind(
            \Modules\Bank\Repositories\WithdrawalRepositoryInterface::class,
            \Modules\Bank\Repositories\WithdrawalRepository::class
        );

        $this->app->bind(
            \App\Repositories\UserRepositoryInterface::class,
            \App\Repositories\UserRepository::class
        );
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        //
    }
}

