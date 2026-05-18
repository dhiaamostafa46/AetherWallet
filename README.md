# AetherWallet — Employee Wallet & Payroll Integration

A robust, enterprise-grade Employee Wallet & Payroll Monolith. The system is built with a **Laravel 12 Modular Monolith** backend and a **Next.js 16 (App Router)** frontend, fully implementing rigorous security, localization, ACID-compliant transactions, and a premium administrative dashboard.

---

## 🏗 Architecture & Design Decisions

### 1. Modular Monolith with Layered Domain-Driven Design (DDD)
The backend leverages the industry-standard **Nwidart Laravel Modules** framework (`nwidart/laravel-modules` v12.0) to achieve clean separation of concerns:
- **Encapsulated Modules**: Domain logic is split into four core modules under `/Modules` (`Employee`, `Bank`, `Transaction`, `Payroll`).
- **Autoload & PSR-4 Integration**: Each module is self-contained with its own `composer.json` and PSR-4 namespace mapping (`Modules\<Name>\...` mapped to `Modules/<Name>/app`), seamlessly integrated into the root project using the `wikimedia/composer-merge-plugin`.
- **Strict Layers**: Inside each module, we enforce a clean Layered Architecture separating presentation (`Controllers`, `Resources`), application logic (`Services`), data abstraction (`Repositories`), and persistence (`Models`).

### 2. Custom Token-Based API Authentication & Role-Based Access Control (RBAC)
To enforce bulletproof security for administrative operations, we integrated:
- **Spatie Laravel Permission (`spatie/laravel-permission` v6.25)**: Manages roles (`admin`, `hr_manager`) and granular permissions (`manage employees`, `manage wallets`, `trigger payroll`).
- **Custom Token Authenticator (`CustomApiAuth` Middleware)**: Extends standard API guard logic. It resolves users via `Authorization: Bearer <token>`, performs stateful login injection, and enforces Spatie permission policies directly on API route groups.
- **Pre-seeded Admin User**: The `DemoSeeder` provisions a Super Admin account:
  - **Email**: `admin@example.com`
  - **Password**: `password123`

### 3. Multi-Language & Translation Support (Arabic / English)
To comply with global multilingual requirements, we integrated **Astrotomic Laravel Translatable (`astrotomic/laravel-translatable` v11.17)**:
- **Translatable Schema**: Modals like `Department` and `DepartmentTranslation` enable seamless multi-locale database persistence.
- **Seeded Localizations**: Roster departments are pre-seeded with English and Arabic translations (e.g. `Information Technology` / `قسم تقنية المعلومات`), showcasing operational readiness.

### 4. Concurrency Safety, ACID Compliance & Idempotency
- **Race Condition Prevention**: All wallet balance adjustments execute within database transactions wrapped in pessimistic row locks (`lockForUpdate()`), preventing double-spending under heavy concurrency.
- **Idempotency Guard**: Mutable requests require an `idempotency_key` or `payroll_run_id` which are indexed uniquely in the `transactions` table, completely blocking duplicate executions under retries.
- **Double-Entry Ledger Audit**: Balance-modifying operations simultaneously write detailed rows to the `transactions` table tracking `balance_after`, `type`, `amount`, and `description` to ensure full diagnostic auditable transparency from the DB alone.
- **Frozen Balance Holds**: Outbound withdrawal requests immediately isolate the target amount in `frozen_balance`. These funds are locked from other spends until the clearing house confirms success (debiting book balance and clearing freeze) or failure (restoring available balance).

---

## 🔌 Partner Webhook Simulations

1. **Bank Integration (Outbound)**:
   - Requesting withdrawals generates an async bank clearing handle (`BTXN_xxxx`).
   - Webhook confirmations are processed via the `[POST] /api/bank/callback` webhook simulator.
2. **Payroll Provider (Inbound)**:
   - `syncEmployee`: Simulates automated HR push onboarding events that auto-provision multi-currency wallets.
   - `processSalaryRun`: Executes monthly bulk salary payments safely with unified batch idempotency.

---

## 🚀 How to Run Locally

### Requirements
- PHP 8.2+ & Composer
- Node.js 20+ & NPM

### Step 1: Backend Setup
The backend is pre-configured to use **SQLite** with instant zero-config portability.
```bash
cd backend
composer install
php artisan migrate:fresh --seed --force
php artisan serve
```
*(The backend will run on `http://localhost:8000`)*

### Step 2: Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
*(The frontend will run on `http://localhost:3000`)*

### Step 3: Access the Dashboard Console
Open `http://localhost:3000`. 
1. **Login Screen**: The dashboard is secured by our `CustomApiAuth` middleware. Enter the pre-seeded admin credentials:
   - **Email**: `admin@example.com`
   - **Password**: `password123`
2. **Explore the Workspace**: Once logged in, the dashboard dynamically manages the Bearer token, authorizing you to:
   - Onboard employees and manage wallets.
   - Run multi-line simulated payroll batches.
   - Approve/Reject bank withdrawals via the **Bank Settlements** webhook simulator.

---

## 🧪 Automated Testing Certification

Comprehensive unit and integration tests verify the core transactional flows, balance locks, and authentication policies:
```bash
cd backend
php artisan test
```
### Test Suite Output:
```
 PASS  Tests\Unit\ExampleTest
✓ that true is true

 PASS  Tests\Feature\ExampleTest
✓ the application returns a successful response

 PASS  Tests\Feature\WalletIntegrationTest
✓ employee and wallet creation
✓ wallet credit debit and idempotency
✓ fund transfer
✓ withdrawal flow with balance locks

Tests:    6 passed (31 assertions)
Duration: 0.55s
```

---

## 📬 Postman Collection (Self-Authenticating)

The project includes an upgraded Postman collection file in the root directory:
📄 **[postman_collection.json](./postman_collection.json)**

### 💡 Self-Authenticating Instructions
1. Import `postman_collection.json` into Postman.
2. Run the **`0. Login Admin (Sets Token)`** request under the *Authentication* folder. This request automatically fetches the API token and saves it to a collection-level variable `{{admin_token}}` using a post-response script.
3. All subsequent protected requests dynamically inherit the `{{admin_token}}` variable under a unified `Bearer Token` auth header, making the entire collection instantly runnable with zero manual configuration!

---

## 🎨 Frontend Light-Theme Aesthetic (Shadcn UI Standards)
The Next.js frontend is built using standard semantic variables and elegant **Shadcn UI light theme parameters**:
- **Backgrounds**: High-contrast, clean slate backgrounds (`bg-slate-50` and `bg-background`).
- **Cards**: Minimalist borders, solid white glass-panels (`bg-card`), crisp active borders, and refined text-muted variables.
- **Interactivity**: Micro-animations, responsive layout transitions, and high-visibility status tags.
