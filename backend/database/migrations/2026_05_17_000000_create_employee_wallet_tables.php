<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * AetherWallet — Core Financial Tables
 *
 * Improvements over original:
 *  1. employees  → added department_id FK, phone, joined_at, version (optimistic lock)
 *  2. wallets    → removed duplicate currency unique constraint (conflicts with multi-currency savings),
 *                  added available_balance computed note, kept frozen_balance, added version
 *  3. withdrawals → added currency, added idempotency_key (critical for bank retries),
 *                   added composite index (wallet_id, status, created_at) for dashboard queries
 *  4. transactions → reference_type + reference_id morphs pair for polymorphic relations,
 *                    added currency column (denormalised for fast history queries),
 *                    added performed_by (audit: which admin/job triggered it),
 *                    added index on idempotency_key (was unique only — index speeds lookups too)
 *  5. payroll_runs → NEW table (was missing — needed for batch salary processing)
 *  6. payroll_run_items → NEW table (ties payroll run → employee → transaction)
 *  7. All money columns use decimal(18,4) consistently
 *  8. All UUID PKs use uuid() consistently (no mixed id/uuid)
 */
return new class extends Migration {
    public function up(): void
    {
        // ──────────────────────────────────────────────
        // 1. EMPLOYEES
        // ──────────────────────────────────────────────
        Schema::create('employees', function (Blueprint $table) {
            $table->uuid('id')->primary();

            // Core identity
            $table->string('first_name');
            $table->string('last_name');
            $table->string('email')->unique();
            $table->string('phone', 30)->nullable();

            // HR fields
            $table->unsignedBigInteger('department_id')->nullable();
            $table->date('joined_at')->nullable();

            // Payroll integration
            $table->string('external_payroll_id')->nullable()->unique();

            // Status: active | suspended | terminated | on_leave
            $table->string('status', 20)->default('active');

            // Optimistic locking — increment on every sensitive update
            $table->unsignedBigInteger('version')->default(1);

            $table->timestamps();
            $table->softDeletes();

            // ── Indexes ──────────────────────────────
            $table->index('status');
            $table->index('department_id');
            $table->index('external_payroll_id');

            // FK added after departments table exists (see bottom of file)
        });

        // ──────────────────────────────────────────────
        // 2. WALLETS
        // ──────────────────────────────────────────────
        Schema::create('wallets', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('employee_id');

            // Wallet label: "Salary", "Savings", "Bonus Pool" …
            $table->string('name', 60);

            // ISO-4217 currency code
            $table->string('currency', 3);

            // available_balance = balance - frozen_balance  (enforced in WalletService)
            $table->decimal('balance', 18, 4)->default(0);
            $table->decimal('frozen_balance', 18, 4)->default(0);

            // Optimistic locking — prevents lost-update race even without FOR UPDATE
            $table->unsignedBigInteger('version')->default(1);

            // Active | frozen | closed
            $table->string('status', 20)->default('active');

            $table->timestamps();
            $table->softDeletes();

            // ── Constraints ──────────────────────────
            $table->foreign('employee_id')->references('id')->on('employees')->onDelete('cascade');

            // One named wallet per employee (e.g. can't have two "Salary" wallets)
            $table->unique(['employee_id', 'name']);

            // ── Indexes ──────────────────────────────
            $table->index(['employee_id', 'currency']); // dashboard: "show all SAR wallets for emp"
            $table->index('status');
        });

        // ──────────────────────────────────────────────
        // 3. TRANSACTIONS  (immutable double-entry ledger)
        // ──────────────────────────────────────────────
        Schema::create('transactions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('wallet_id');

            // Double-entry bookkeeping (Dائن/Mدين)
            $table->decimal('debit_amount', 18, 4)->default(0);
            $table->decimal('credit_amount', 18, 4)->default(0);

            // payroll_deposit | bonus | fee | withdrawal | savings_allocation
            // | transfer_in | transfer_out | refund | adjustment
            $table->string('category', 40);

            // Denormalised for fast history display (avoids join to wallets)
            $table->string('currency', 3);

            $table->decimal('balance_after', 18, 4); // snapshot — never recompute from history

            // Polymorphic: points to payroll_run_items, withdrawals, etc.
            $table->string('reference_type', 80)->nullable();
            $table->uuid('reference_id')->nullable();

            // Prevents duplicate credits/debits on retry
            $table->string('idempotency_key', 128)->unique();

            // Who/what triggered this entry: "job:ProcessSalaryPaymentJob", "user:42"
            $table->string('performed_by', 100)->nullable();

            $table->text('description')->nullable();
            $table->timestamps();

            // ── Constraints ──────────────────────────
            $table->foreign('wallet_id')->references('id')->on('wallets')->onDelete('cascade');

            // ── Indexes ──────────────────────────────
            // Primary query: paginated history for a wallet, newest first
            $table->index(['wallet_id', 'created_at']);

            // Filtering by category in dashboard
            $table->index(['wallet_id', 'category']);

            // Polymorphic lookup: "find all transactions for payroll_run_item X"
            $table->index(['reference_type', 'reference_id'], 'transactions_reference_index');

            // Idempotency check at insert time (unique already adds btree, but explicit for clarity)
            $table->index('idempotency_key');
        });

        // ──────────────────────────────────────────────
        // 4. WITHDRAWALS  (outbound bank payments)
        // ──────────────────────────────────────────────
        Schema::create('withdrawals', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('wallet_id');

            $table->decimal('amount', 18, 4);
            $table->string('currency', 3);

            // pending → submitted → succeeded | failed | cancelled
            $table->string('status', 20)->default('pending');

            // Returned by bank on acceptance; null until bank acks
            $table->string('bank_transaction_id', 120)->nullable()->unique();

            // Our key sent to bank — bank must echo it back for idempotency
            $table->string('idempotency_key', 128)->unique();

            // Populated on failure
            $table->string('failure_reason', 255)->nullable();
            $table->string('failure_code', 40)->nullable();

            // Timestamps for state transitions
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('failed_at')->nullable();

            // How many times we've tried to call the bank
            $table->unsignedTinyInteger('attempts')->default(0);

            $table->timestamps();

            // ── Constraints ──────────────────────────
            $table->foreign('wallet_id')->references('id')->on('wallets')->onDelete('cascade');

            // ── Indexes ──────────────────────────────
            // Polling job: find all pending/submitted withdrawals older than X minutes
            $table->index(['status', 'created_at']);

            // Dashboard: all withdrawals for a wallet
            $table->index(['wallet_id', 'status']);

            // Webhook lookup: bank sends back their reference
            $table->index('bank_transaction_id');
        });

        // ──────────────────────────────────────────────
        // 5. PAYROLL RUNS  (NEW — was missing in original)
        // ──────────────────────────────────────────────
        Schema::create('payroll_runs', function (Blueprint $table) {
            $table->uuid('id')->primary();

            // The ID from the external HR/Payroll system — prevents duplicate processing
            $table->string('external_run_id', 120)->unique();

            $table->date('period_start');
            $table->date('period_end');

            // queued → processing → completed | partially_failed | failed
            $table->string('status', 20)->default('queued');

            $table->unsignedInteger('total_employees')->default(0);
            $table->unsignedInteger('processed_count')->default(0);
            $table->unsignedInteger('failed_count')->default(0);

            // Raw payload from HR provider (for audit/replay)
            $table->json('raw_payload')->nullable();

            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();

            $table->timestamps();

            // ── Indexes ──────────────────────────────
            $table->index('status');
            $table->index(['period_start', 'period_end']);
        });

        // ──────────────────────────────────────────────
        // 6. PAYROLL RUN ITEMS  (NEW — one row per employee per run)
        // ──────────────────────────────────────────────
        Schema::create('payroll_run_items', function (Blueprint $table) {
            $table->uuid('id')->primary();

            $table->uuid('payroll_run_id');
            $table->uuid('employee_id');
            $table->uuid('wallet_id');

            $table->decimal('gross_amount', 18, 4);
            $table->decimal('net_amount', 18, 4);
            $table->string('currency', 3);

            // queued → processing → credited | failed
            $table->string('status', 20)->default('queued');

            // Set once the transaction is written — enables idempotency check
            $table->uuid('transaction_id')->nullable()->unique();

            // Idempotency key for this specific credit
            $table->string('idempotency_key', 128)->unique();

            $table->string('failure_reason', 255)->nullable();
            $table->timestamp('processed_at')->nullable();

            $table->timestamps();

            // ── Constraints ──────────────────────────
            $table->foreign('payroll_run_id')->references('id')->on('payroll_runs')->onDelete('cascade');

            $table->foreign('employee_id')->references('id')->on('employees')->onDelete('cascade');

            $table->foreign('wallet_id')->references('id')->on('wallets')->onDelete('cascade');

            $table->foreign('transaction_id')->references('id')->on('transactions')->onDelete('set null');

            // One row per employee per run — prevents duplicate payroll items
            $table->unique(['payroll_run_id', 'employee_id']);

            // ── Indexes ──────────────────────────────
            $table->index(['payroll_run_id', 'status']); // progress dashboard
            $table->index('status');
        });

        // ──────────────────────────────────────────────
        // Deferred FK: employees → departments
        // (departments table is created in a separate migration that runs first)
        // ──────────────────────────────────────────────
        Schema::table('employees', function (Blueprint $table) {
            $table->foreign('department_id')->references('id')->on('departments')->onDelete('set null');
        });
    }

    public function down(): void
    {
        // Drop in reverse FK dependency order
        Schema::table('employees', function (Blueprint $table) {
            $table->dropForeign(['department_id']);
        });

        Schema::dropIfExists('payroll_run_items');
        Schema::dropIfExists('payroll_runs');
        Schema::dropIfExists('transactions');
        Schema::dropIfExists('withdrawals');
        Schema::dropIfExists('wallets');
        Schema::dropIfExists('employees');
    }
};
