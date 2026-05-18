<?php

namespace Tests\Feature;

use Tests\TestCase;
use Modules\Employee\Models\Employee;
use Modules\Employee\Models\Wallet;
use Modules\Bank\Models\Withdrawal;
use Modules\Transaction\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use App\Models\User;

class WalletIntegrationTest extends TestCase
{
    use RefreshDatabase;

    protected string $token;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Create permissions
        Permission::create(['name' => 'manage employees']);
        Permission::create(['name' => 'manage wallets']);
        Permission::create(['name' => 'trigger payroll']);

        // 2. Create Admin user
        $user = User::create([
            'name' => 'Test Admin',
            'email' => 'test@example.com',
            'password' => Hash::make('password'),
            'is_active' => true,
        ]);

        $role = Role::create(['name' => 'admin']);
        $role->givePermissionTo(['manage employees', 'manage wallets', 'trigger payroll']);
        $user->assignRole('admin');

        $this->token = $user->createToken('test_token')->plainTextToken;
    }

    /**
     * Helper to make authenticated requests.
     */
    protected function authPost(string $uri, array $data = [])
    {
        return $this->withHeaders([
            'Authorization' => 'Bearer ' . $this->token
        ])->postJson($uri, $data);
    }

    /**
     * Test creating employees and wallets.
     */
    public function test_employee_and_wallet_creation(): void
    {
        // 1. Create employee via API
        $response = $this->authPost('/api/employees', [
            'first_name' => 'John',
            'last_name' => 'Doe',
            'email' => 'john.doe@example.com',
        ]);

        $response->assertStatus(201);
        $response->assertJsonPath('data.first_name', 'John');
        $employeeId = $response->json('data.id');

        // 2. Create wallet via API
        $walletResponse = $this->authPost('/api/wallets', [
            'employee_id' => $employeeId,
            'name' => 'Salary Wallet',
            'currency' => 'USD',
            'balance' => 1000,
        ]);

        $walletResponse->assertStatus(201);
        $walletResponse->assertJsonPath('data.currency', 'USD');
        $walletResponse->assertJsonPath('data.balance', 1000);
        $walletId = $walletResponse->json('data.id');

        // 3. Verify ledger entry exists for the initial deposit
        $this->assertDatabaseHas('transactions', [
            'wallet_id' => $walletId,
            'credit_amount' => 1000,
            'debit_amount' => 0,
            'category' => 'payroll_deposit',
        ]);
    }

    /**
     * Test crediting, debiting, and idempotency.
     */
    public function test_wallet_credit_debit_and_idempotency(): void
    {
        $employee = Employee::create([
            'first_name' => 'Jane',
            'last_name' => 'Smith',
            'email' => 'jane.smith@example.com',
        ]);

        $wallet = Wallet::create([
            'employee_id' => $employee->id,
            'name' => 'Salary Wallet',
            'currency' => 'USD',
            'balance' => 500,
            'frozen_balance' => 0,
        ]);

        $idempotencyKey = 'unique_credit_key_123';

        // 1. Credit Wallet
        $response = $this->authPost("/api/wallets/{$wallet->id}/credit", [
            'amount' => 200,
            'category' => 'bonus',
            'idempotency_key' => $idempotencyKey,
            'description' => 'Holiday bonus',
        ]);

        $response->assertStatus(200);
        $wallet->refresh();
        $this->assertEquals(700, $wallet->balance);

        // 2. Retry Credit with same idempotency key (must be ignored)
        $responseDuplicate = $this->authPost("/api/wallets/{$wallet->id}/credit", [
            'amount' => 200,
            'category' => 'bonus',
            'idempotency_key' => $idempotencyKey,
        ]);

        $responseDuplicate->assertStatus(200);
        $wallet->refresh();
        $this->assertEquals(700, $wallet->balance); // Balance did not change!

        // 3. Debit Wallet
        $debitKey = 'unique_debit_key_456';
        $debitResponse = $this->authPost("/api/wallets/{$wallet->id}/debit", [
            'amount' => 300,
            'category' => 'fee',
            'idempotency_key' => $debitKey,
        ]);

        $debitResponse->assertStatus(200);
        $wallet->refresh();
        $this->assertEquals(400, $wallet->balance);

        // 4. Overdebiting fails
        $failResponse = $this->authPost("/api/wallets/{$wallet->id}/debit", [
            'amount' => 500,
            'category' => 'fee',
            'idempotency_key' => 'fail_key',
        ]);

        $failResponse->assertStatus(400);
        $wallet->refresh();
        $this->assertEquals(400, $wallet->balance); // Balance remains unchanged
    }

    /**
     * Test fund transfers between employee wallets.
     */
    public function test_fund_transfer(): void
    {
        $employee = Employee::create([
            'first_name' => 'Alice',
            'last_name' => 'Wonder',
            'email' => 'alice@example.com',
        ]);

        $salaryWallet = Wallet::create([
            'employee_id' => $employee->id,
            'name' => 'Salary Wallet',
            'currency' => 'USD',
            'balance' => 1000,
        ]);

        $savingsWallet = Wallet::create([
            'employee_id' => $employee->id,
            'name' => 'Savings Wallet',
            'currency' => 'USD',
            'balance' => 200,
        ]);

        // Transfer $300 from salary to savings
        $response = $this->authPost('/api/wallets/transfer', [
            'source_wallet_id' => $salaryWallet->id,
            'destination_wallet_id' => $savingsWallet->id,
            'amount' => 300,
            'idempotency_key' => 'transfer_key_789',
        ]);

        $response->assertStatus(200);

        $salaryWallet->refresh();
        $savingsWallet->refresh();

        $this->assertEquals(700, $salaryWallet->balance);
        $this->assertEquals(500, $savingsWallet->balance);

        // Assert two ledger transactions are generated
        $this->assertDatabaseHas('transactions', [
            'wallet_id' => $salaryWallet->id,
            'debit_amount' => 300,
            'credit_amount' => 0,
            'category' => 'transfer_out',
        ]);

        $this->assertDatabaseHas('transactions', [
            'wallet_id' => $savingsWallet->id,
            'credit_amount' => 300,
            'debit_amount' => 0,
            'category' => 'transfer_in',
        ]);
    }

    /**
     * Test Bank Withdrawal Flow & Hold/Settlement consistency.
     */
    public function test_withdrawal_flow_with_balance_locks(): void
    {
        $employee = Employee::create([
            'first_name' => 'Bob',
            'last_name' => 'Builder',
            'email' => 'bob@example.com',
        ]);

        $wallet = Wallet::create([
            'employee_id' => $employee->id,
            'name' => 'Salary Wallet',
            'currency' => 'USD',
            'balance' => 1000,
            'frozen_balance' => 0,
        ]);

        // 1. Request withdrawal of $400
        $response = $this->authPost('/api/withdrawals', [
            'wallet_id' => $wallet->id,
            'amount' => 400,
        ]);

        $response->assertStatus(201);
        $bankTxId = $response->json('data.bank_transaction_id');
        $this->assertNotEmpty($bankTxId);

        $wallet->refresh();
        // Book balance is still 1000, but 400 is frozen
        $this->assertEquals(1000, $wallet->balance);
        $this->assertEquals(400, $wallet->frozen_balance);
        $this->assertEquals(600, $wallet->available_balance);

        // 2. Try to spend $700 (must fail because only 600 is spendable)
        $spendResponse = $this->authPost("/api/wallets/{$wallet->id}/debit", [
            'amount' => 700,
            'category' => 'fee',
            'idempotency_key' => 'spend_key_fail',
        ]);
        $spendResponse->assertStatus(400);

        // 3. Confirm async bank success callback (Public Webhook)
        $callbackResponse = $this->postJson('/api/bank/callback', [
            'bank_transaction_id' => $bankTxId,
            'status' => 'success',
        ]);

        $callbackResponse->assertStatus(200);

        $wallet->refresh();
        // Balance is debited, freeze is released
        $this->assertEquals(600, $wallet->balance);
        $this->assertEquals(0, $wallet->frozen_balance);

        // Verify ledger entry was created upon successful settlement
        $this->assertDatabaseHas('transactions', [
            'wallet_id' => $wallet->id,
            'debit_amount' => 400,
            'credit_amount' => 0,
            'category' => 'withdrawal',
        ]);
    }

    /**
     * Test Employee Offboarding and transaction prevention.
     */
    public function test_employee_offboarding_and_transaction_prevention(): void
    {
        // 1. Onboard employee via payroll sync
        $syncResponse = $this->authPost('/api/payroll/employees', [
            'external_payroll_id' => 'EMP_HR_999',
            'first_name' => 'Charlie',
            'last_name' => 'Brown',
            'email' => 'charlie@example.com',
            'status' => 'active',
            'currency' => 'USD',
        ]);
        $syncResponse->assertStatus(200);
        $employeeId = $syncResponse->json('data.employee_id');

        // Verify wallet was auto-created and has USD
        $wallet = Wallet::where('employee_id', $employeeId)->first();
        $this->assertNotNull($wallet);
        $this->assertEquals('USD', $wallet->currency);

        // Fund it with $500
        $this->authPost("/api/wallets/{$wallet->id}/credit", [
            'amount' => 500,
            'category' => 'bonus',
            'idempotency_key' => 'charlie_initial_bonus',
        ]);
        $wallet->refresh();
        $this->assertEquals(500, $wallet->balance);

        // 2. Offboard the employee via webhook
        $offboardResponse = $this->authPost('/api/payroll/offboard', [
            'external_payroll_id' => 'EMP_HR_999',
            'offboarding_reason' => 'Contract ended',
        ]);
        $offboardResponse->assertStatus(200);
        $offboardResponse->assertJsonPath('data.action', 'offboarded');
        $offboardResponse->assertJsonPath('data.status', 'terminated');

        // 3. Try to credit their wallet (must fail)
        $creditResponse = $this->authPost("/api/wallets/{$wallet->id}/credit", [
            'amount' => 100,
            'category' => 'bonus',
            'idempotency_key' => 'charlie_terminated_credit',
        ]);
        $creditResponse->assertStatus(400);

        // 4. Try to debit their wallet (must fail)
        $debitResponse = $this->authPost("/api/wallets/{$wallet->id}/debit", [
            'amount' => 50,
            'category' => 'fee',
            'idempotency_key' => 'charlie_terminated_debit',
        ]);
        $debitResponse->assertStatus(400);

        // 5. Try to withdraw (must fail)
        $withdrawResponse = $this->authPost('/api/withdrawals', [
            'wallet_id' => $wallet->id,
            'amount' => 100,
        ]);
        $withdrawResponse->assertStatus(400);
    }
}
