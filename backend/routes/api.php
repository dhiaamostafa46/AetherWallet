<?php

use Modules\Employee\Controllers\EmployeeController;
use Modules\Employee\Controllers\WalletController;
use Modules\Transaction\Controllers\TransactionController;
use Modules\Bank\Controllers\WithdrawalController;
use Modules\Payroll\Controllers\PayrollController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\HealthController;
use Illuminate\Support\Facades\Route;

// Health Endpoint (Public)
Route::get('/health', [HealthController::class, 'health']);

// Authentication Routes (Public)
Route::post('/login', [AuthController::class, 'login']);

// Protected Routes
Route::middleware('auth.custom')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    
    // Employee Routes (requires 'manage employees' permission)
    Route::middleware('auth.custom:manage employees')->group(function () {
        Route::apiResource('employees', EmployeeController::class);
        Route::patch('employees/{id}/status', [EmployeeController::class, 'updateStatus']);
        
        // Admin / User & Role Permissions Management
        Route::apiResource('users', \App\Http\Controllers\UserController::class);
    });

    // Wallet Routes (requires 'manage wallets' permission)
    Route::middleware('auth.custom:manage wallets')->group(function () {
        Route::post('wallets', [WalletController::class, 'store']);
        Route::post('wallets/{id}/credit', [WalletController::class, 'credit']);
        Route::post('wallets/{id}/debit', [WalletController::class, 'debit']);
        Route::post('wallets/transfer', [WalletController::class, 'transfer']);
    });

    // Transaction Ledger
    Route::get('transactions', [TransactionController::class, 'index']);

    // Bank & Withdrawal Routes
    Route::get('withdrawals', [WithdrawalController::class, 'index']);
    Route::get('withdrawals/{id}', [WithdrawalController::class, 'show']);
    Route::post('withdrawals', [WithdrawalController::class, 'store']);

    // Payroll webhook simulation (requires 'trigger payroll' permission)
    Route::middleware('auth.custom:trigger payroll')->group(function () {
        Route::post('payroll/employees', [PayrollController::class, 'syncEmployee']);
        Route::post('payroll/offboard', [PayrollController::class, 'offboard']);
        Route::post('payroll/salary-runs', [PayrollController::class, 'salaryRun']);
        Route::get('payroll/salary-runs/{id}', [PayrollController::class, 'getSalaryRunStatus']);
    });
});

// Bank Callback (Public webhook)
Route::post('bank/callback', [WithdrawalController::class, 'bankCallback']);
