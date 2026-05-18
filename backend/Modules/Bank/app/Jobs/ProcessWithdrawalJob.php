<?php

namespace Modules\Bank\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Modules\Bank\Models\Withdrawal;
use Modules\Bank\Services\BankIntegrationService;
use Modules\Employee\Repositories\WalletRepositoryInterface;
use Illuminate\Support\Facades\Log;

class ProcessWithdrawalJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * The number of times the job may be attempted.
     *
     * @var int
     */
    public $tries = 5;

    /**
     * The number of seconds to wait before retrying the job (exponential backoff).
     *
     * @var array
     */
    public $backoff = [10, 30, 60, 120, 300];

    /**
     * Create a new job instance.
     */
    public function __construct(protected string $withdrawalId)
    {
        // We pass the UUID of the withdrawal
    }

    /**
     * Execute the job.
     */
    public function handle(
        BankIntegrationService $bankIntegrationService,
        WalletRepositoryInterface $walletRepository
    ): void {
        $withdrawal = Withdrawal::find($this->withdrawalId);
        if (!$withdrawal || $withdrawal->status !== 'pending') {
            return;
        }

        $wallet = $withdrawal->wallet;
        if (!$wallet) {
            return;
        }

        Log::info("Processing async outbound bank payout for Withdrawal ID: {$this->withdrawalId}");

        // Call the mock external bank API
        $bankResponse = $bankIntegrationService->initiateOutboundTransfer($wallet->currency, $withdrawal->amount);

        if ($bankResponse['success']) {
            Log::info("Async Bank payout initiated successfully. Bank TXN ID: {$bankResponse['bank_transaction_id']}");
            // Update withdrawal with the actual bank clearing ID
            $withdrawal->update([
                'bank_transaction_id' => $bankResponse['bank_transaction_id']
            ]);
        } else {
            Log::warning("Async Bank payout rejected directly by gateway: " . ($bankResponse['message'] ?? 'Rejected'));
            
            // If the bank directly rejected: unlock funds and fail withdrawal
            \Illuminate\Support\Facades\DB::transaction(function () use ($wallet, $withdrawal, $walletRepository) {
                // Re-lock wallet to prevent race conditions
                $lockedWallet = $walletRepository->findByIdWithLock($wallet->id);
                $newFrozen = (float) $lockedWallet->frozen_balance - (float) $withdrawal->amount;
                if ($newFrozen < 0) {
                    $newFrozen = 0.0;
                }

                $walletRepository->updateBalances($lockedWallet->id, (float) $lockedWallet->balance, $newFrozen);

                $withdrawal->update([
                    'status' => 'failed',
                    'failure_reason' => $bankResponse['message'] ?? 'Directly rejected by bank gateway.'
                ]);
            });
        }
    }

    /**
     * Handle a job failure after maximum retry attempts.
     * This acts as the Dead Letter Queue (DLQ) handler to prevent funds from being frozen forever.
     */
    public function failed(\Throwable $exception): void
    {
        Log::emergency("CRITICAL: ProcessWithdrawalJob failed after maximum retries for Withdrawal ID: {$this->withdrawalId}. Exception: " . $exception->getMessage());

        $withdrawal = Withdrawal::find($this->withdrawalId);
        if (!$withdrawal || $withdrawal->status !== 'pending') {
            return;
        }

        $wallet = $withdrawal->wallet;
        if (!$wallet) {
            return;
        }

        // Automatic Rollback / Unfreeze funds
        try {
            $walletRepository = app(WalletRepositoryInterface::class);
            \Illuminate\Support\Facades\DB::transaction(function () use ($wallet, $withdrawal, $walletRepository) {
                // Re-lock wallet to prevent race conditions
                $lockedWallet = $walletRepository->findByIdWithLock($wallet->id);
                $newFrozen = (float) $lockedWallet->frozen_balance - (float) $withdrawal->amount;
                if ($newFrozen < 0) {
                    $newFrozen = 0.0;
                }

                $walletRepository->updateBalances($lockedWallet->id, (float) $lockedWallet->balance, $newFrozen);

                // Mark the withdrawal as failed
                $withdrawal->update([
                    'status' => 'failed',
                    'failure_reason' => 'Failed after maximum retry attempts. Outbound bank transfer timed out.'
                ]);
            });
            Log::info("Successfully rolled back and unfrozen {$withdrawal->amount} {$wallet->currency} for Wallet ID: {$wallet->id} due to job failure policy.");
        } catch (\Exception $e) {
            Log::alert("FAILED TO ROLLBACK withdrawal funds for Withdrawal ID: {$this->withdrawalId}. Manual intervention required: " . $e->getMessage());
        }
    }
}
