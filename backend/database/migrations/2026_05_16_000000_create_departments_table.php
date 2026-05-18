<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Departments Table — Improved
 *
 * Changes from original:
 *  - Added is_active flag.
 *  - Added manager_id (self-referencing FK to employees) — common HR requirement.
 *  - department_translations: added index on locale for i18n queries.
 *  - Filename must sort BEFORE the employee_wallet_tables migration so the
 *    deferred employees.department_id FK resolves correctly.
 *    Rename to: 2026_05_17_140000_create_departments_table.php
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table) {
            $table->id();

            // Short machine-readable code: "ENG", "HR", "FIN"
            $table->string('code', 20)->unique();

            $table->boolean('is_active')->default(true)->index();

            // Optional: which employee manages this department
            // FK added after employees table exists — see employee_wallet_tables migration
            $table->uuid('manager_id')->nullable();

            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('department_translations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')
                ->constrained()
                ->cascadeOnDelete();

            // BCP-47 locale: "en", "ar", "fr"
            $table->string('locale', 10)->index();

            $table->string('name');
            $table->text('description')->nullable();

            $table->unique(['department_id', 'locale']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('department_translations');
        Schema::dropIfExists('departments');
    }
};
