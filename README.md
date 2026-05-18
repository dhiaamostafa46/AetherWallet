# AetherWallet — Employee Wallet & Payroll Integration

A robust, enterprise-grade Employee Wallet & Payroll Monolith. The system is built with a **Laravel 12 Modular Monolith** backend and a **Next.js 16 (App Router)** frontend, fully implementing rigorous security, localization, ACID-compliant transactions, and a premium administrative dashboard.

---

## 🏛️ Complete System Architecture Blueprint

AetherWallet is architected as a highly performant, secure, and decoupled **Modular Monolith** applying **Domain-Driven Design (DDD)** principles. The code is divided into self-contained business contexts inside the `/Modules` directory, ensuring simple scalability and code separation.

### Visual Architecture Diagram
The following schematic showcases the end-to-end request lifecycle, gateway authorization layers, encapsulated domain modules, queue workers, and transaction-safe database isolation:

![AetherWallet System Architecture Diagram](architecture_sketch.png)

---

### System Data Flow Schematic (ASCII)
```
+-----------------------------------------------------------------------------------+
|                                 CLIENT / NEXT.JS CONSOLE                          |
+-----------------------------------------------------------------------------------+
                                         |
                                         v [HTTPS Request]
+-----------------------------------------------------------------------------------+
|                                 API GATEWAY LAYER                                 |
|  - CustomApiAuth Middleware (Extracts Bearer Token, authenticates Admin user)     |
|  - Spatie RBAC Check (Verifies required permissions: manage employees, etc)      |
+-----------------------------------------------------------------------------------+
                                         |
                                         v [Authorized Payload]
+-----------------------------------------------------------------------------------+
|                            MODULAR MONOLITH CORE (DDD)                            |
|  Encapsulated domain modules residing in '/backend/Modules', fully decoupled:     |
|                                                                                   |
|  [Employee Module]  -----> Manages profiles, multi-currency wallets, and ledgers   |
|  [Transaction Module] ---> Executes and audit-logs balance transfers & mutations   |
|  [Payroll Module]  ------> Handles bulk salary batch runs & external HR sync      |
|  [Bank Module]  ---------> Manages outbound clearing settlements & webhooks        |
+-----------------------------------------------------------------------------------+
          |                                  |                        |
          v [Async Queue Jobs]               v [ACID Reads/Writes]    v [Pessimistic Locks]
+----------------------+           +-------------------+   +------------------------+
|    QUEUE WORKERS     |           |  SQLITE DATABASE  |   |  PESSIMISTIC ROW LOCK  |
| - ProcessSalaryJob   |           | - Transactions    |   | - SELECT FOR UPDATE    |
| - ProcessWithdrawal  |           | - Employees       |   | - Enforces sequential  |
|                      |           | - Wallets (State) |   |   balance adjustments  |
+----------------------+           +-------------------+   +------------------------+
          |                                  ^                        ^
          | [External API Callback]          |                        |
          v                                  +------------------------+
+-----------------------------------------------------------------------------------+
|                            EXTERNAL INTEGRATION HOOKS                             |
|  - Inbound: Simulates HR Onboarding & Salary Runs via Payroll Webhooks            |
|  - Outbound: Simulates partner clearance settlements via Bank Callback Webhooks   |
+-----------------------------------------------------------------------------------+
```

---

### 📂 Directory & Component Structure
The codebase strictly separates presentation, business logic, data access, and persistent layers:

#### 🖥️ Laravel Backend Structure
```text
backend/
├── app/
│   ├── Http/
│   │   └── Middleware/
│   │       └── CustomApiAuth.php        <-- Resolves Bearer Tokens & boots Admin user state
│   ├── Models/
│   │   └── User.php                     <-- System Admin credentials with roles/permissions
│   └── Providers/
│       └── AppServiceProvider.php       <-- Binds Interfaces to Repositories (IoC)
├── Modules/
│   ├── Employee/                        <-- Domain: Employee Profiles & Wallet Balances
│   │   ├── app/
│   │   │   ├── Controllers/             <-- REST APIs for profile and wallet management
│   │   │   ├── DTOs/                    <-- Data Transfer Objects for type-safe payloads
│   │   │   ├── Models/                  <-- Employee and Wallet SQLite schemas
│   │   │   ├── Repositories/            <-- Data access layer utilizing SELECT FOR UPDATE holds
│   │   │   └── Services/                <-- Computes financial balances and ledger entries
│   ├── Transaction/                     <-- Domain: Double-Entry Immutable Ledger
│   │   ├── app/
│   │   │   ├── Controllers/             <-- chronological, filterable history queries
│   │   │   ├── Models/                  <-- Transaction persistence model
│   │   │   └── Repositories/            <-- Appends read-only, audited ledger transactions
│   ├── Payroll/                         <-- Domain: Async HR Batch Processing
│   │   ├── app/
│   │   │   ├── Controllers/             <-- Webhook handlers for payroll syncing & runs
│   │   │   ├── Jobs/                    <-- ProcessSalaryPaymentJob (Async queue worker)
│   │   │   └── Services/                <-- Integrates external HR partner payroll profiles
│   └── Bank/                            <-- Domain: Outbound Settlement & Clearing
│       ├── app/
│       │   ├── Controllers/             <-- Outbound withdrawal request and callback endpoints
│       │   ├── Jobs/                    <-- ProcessWithdrawalJob (Async payment settlement queue)
│       │   ├── Models/                  <-- Outbound withdrawal requests schema
│       │   ├── Repositories/            <-- Handles frozen balance allocation states
│       │   └── Services/                <-- Simulates connection to banking partner gateways
└── routes/
    └── api.php                          <-- Gateway API router mapped with permission checks
```

#### 🎨 Next.js 15 Frontend Structure
```text
frontend/
├── src/
│   └── app/
│       ├── globals.css                  <-- UI styling themes & Shadcn HSL variables
│       ├── layout.tsx                   <-- Global container loading Geist fonts and styles
│       └── page.tsx                     <-- Premium Management Console supporting full RTL/LTR
```

---

### 🔄 System Operational Flow (Asynchronous Salary Runs)
To ensure system responsiveness and prevent HTTP gateway timeouts, massive monthly payroll salary runs are split and executed asynchronously:

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Admin Console (Next.js)
    participant API as Gateway Router (PayrollController)
    participant PS as Payroll Coordinator (PayrollService)
    participant Queue as Queue Broker (Queue/Redis)
    participant Worker as Background Consumer (ProcessSalaryPaymentJob)
    participant WS as Wallet Manager (WalletService)
    participant DB as SQLite Storage (SELECT FOR UPDATE)

    Admin->>API: Execute Batch Salary Run (HTTP POST)
    Note over API: Verifies custom Bearer Auth & Spatie 'trigger payroll' permission
    API->>PS: processSalaryRun(array payments)
    loop For Each Employee in Payment List
        PS->>Queue: Dispatch ProcessSalaryPaymentJob (Async Task)
    end
    PS-->>API: Return immediate batch processing status (processing)
    API-->>Admin: Display live processing progress on console screen

    Note over Worker: Async queue worker picks up job from queue
    Queue->>Worker: Consume Job
    Worker->>DB: Lock wallet record exclusively (SELECT ... FOR UPDATE)
    Worker->>WS: creditWallet() with unique batch idempotency key
    WS->>DB: Insert double-entry ledger record
    WS->>DB: Update wallet available balance
    DB-->>Worker: Commit Transaction & release row lock
    Note over Worker: Fire realtime notification to update console progress
```

---

### 🔒 Concurrency & Security Engineering

The backend applies multiple architectural safeguards protecting financial data integrity:

1. **Robust Bearer Token Middleware**:
   Authentication is managed by [CustomApiAuth](file:///d:/Exam/backend/app/Http/Middleware/CustomApiAuth.php), which safely parses and extracts Authorization headers regardless of server deployment configurations (Apache/Nginx/CGI redirects):
   ```php
   $authHeader = $request->header('Authorization') 
       ?? $request->server('HTTP_AUTHORIZATION') 
       ?? $request->server('REDIRECT_HTTP_AUTHORIZATION');
   ```

2. **Race Condition Prevention (Pessimistic Lock)**:
   Concurrent operations on the same wallet are forced into sequential execution by applying pessimistic database row locking (`lockForUpdate()`) via the repository layer before computing balances:
   ```php
   $wallet = $this->walletRepository->findByIdWithLock($walletId);
   ```

3. **Strict Transactional Idempotency**:
   To prevent duplicate ledger entries during communication dropouts, every mutation includes an `idempotency_key` or `payroll_run_id` which are validated against unique constraints in the `transactions` schema, failing duplicate transactions safely.

4. **Async Outbound Settlement holds (`frozen_balance`)**:
   Outbound banking payments apply a strict balance-holding pattern:
   * **Immediate Lock**: A withdrawal isolates the target funds inside `frozen_balance`. The available balance is computed as `balance - frozen_balance`, instantly preventing double-spending while leaving book totals intact.
   * **Clearance Webhook**: When the clearing bank fires the webhook callback (`/api/bank/callback`), AetherWallet unlocks the hold, permanently debiting the ledger on success or returning funds on clearance failure.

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
   - `offboard`: Simulates automated HR offboarding events that terminate employees, automatically deactivating/freezing all associated wallets and preventing any future financial activities.
   - `processSalaryRun`: Executes monthly bulk salary payments safely with unified batch idempotency.

---

## 📡 Backend API Reference

All routes are prefixed with `/api`. Protected routes require a valid `Authorization: Bearer <token>` header resolved via custom token verification.

### 🔓 Public Endpoints

| Method | Endpoint | Description | Controllers & Handlers |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Check database and app operational health status. | [HealthController.php](file:///d:/Exam/backend/app/Http/Controllers/HealthController.php) |
| `POST` | `/login` | Authenticate system administrator and retrieve custom token. | [AuthController.php](file:///d:/Exam/backend/app/Http/Controllers/AuthController.php) |
| `POST` | `/bank/callback` | Webhook callback simulating clearing house withdrawal clearance or settlement. | [WithdrawalController.php](file:///d:/Exam/backend/Modules/Bank/app/Controllers/WithdrawalController.php) |

---

### 🔒 Protected Endpoints

#### 🔑 Authentication
| Method | Endpoint | Description | Controllers & Handlers |
| :--- | :--- | :--- | :--- |
| `POST` | `/logout` | Terminate session and invalidate Bearer Token. | [AuthController.php](file:///d:/Exam/backend/app/Http/Controllers/AuthController.php) |

#### 👥 Employee Profiles Management (requires `manage employees` permission)
| Method | Endpoint | Description | Controllers & Handlers |
| :--- | :--- | :--- | :--- |
| `GET` | `/employees` | Retrieve paginated, filterable roster of all registered employees. | [EmployeeController.php](file:///d:/Exam/backend/Modules/Employee/app/Controllers/EmployeeController.php) |
| `POST` | `/employees` | Onboard and register a new employee profile. | [EmployeeController.php](file:///d:/Exam/backend/Modules/Employee/app/Controllers/EmployeeController.php) |
| `GET` | `/employees/{id}` | Fetch individual profile details. | [EmployeeController.php](file:///d:/Exam/backend/Modules/Employee/app/Controllers/EmployeeController.php) |
| `PUT/PATCH`| `/employees/{id}` | Update biographical employee data. | [EmployeeController.php](file:///d:/Exam/backend/Modules/Employee/app/Controllers/EmployeeController.php) |
| `DELETE` | `/employees/{id}` | Remove employee profile. | [EmployeeController.php](file:///d:/Exam/backend/Modules/Employee/app/Controllers/EmployeeController.php) |
| `PATCH` | `/employees/{id}/status` | Transition status between active, suspended, or terminated. | [EmployeeController.php](file:///d:/Exam/backend/Modules/Employee/app/Controllers/EmployeeController.php) |

#### 💳 Wallet Operations (requires `manage wallets` permission)
| Method | Endpoint | Description | Controllers & Handlers |
| :--- | :--- | :--- | :--- |
| `POST` | `/wallets` | Open a named ledger account/wallet under an employee profile. | [WalletController.php](file:///d:/Exam/backend/Modules/Employee/app/Controllers/WalletController.php) |
| `POST` | `/wallets/{id}/credit` | Deposit funds (bonus, refund, deposit) with strict idempotency. | [WalletController.php](file:///d:/Exam/backend/Modules/Employee/app/Controllers/WalletController.php) |
| `POST` | `/wallets/{id}/debit` | Deduct funds (fees, withdrawals) checking spendable bounds. | [WalletController.php](file:///d:/Exam/backend/Modules/Employee/app/Controllers/WalletController.php) |
| `POST` | `/wallets/transfer` | Execute same-currency transfer between wallets. | [WalletController.php](file:///d:/Exam/backend/Modules/Employee/app/Controllers/WalletController.php) |

#### 📖 Double-Entry Ledger History
| Method | Endpoint | Description | Controllers & Handlers |
| :--- | :--- | :--- | :--- |
| `GET` | `/transactions` | Access full chronological history of audit-logged ledgers. | [TransactionController.php](file:///d:/Exam/backend/Modules/Transaction/app/Controllers/TransactionController.php) |

#### 🏦 Outbound Settlements & Payouts
| Method | Endpoint | Description | Controllers & Handlers |
| :--- | :--- | :--- | :--- |
| `GET` | `/withdrawals` | Retrieve chronological audit history of outbound bank clears. | [WithdrawalController.php](file:///d:/Exam/backend/Modules/Bank/app/Controllers/WithdrawalController.php) |
| `GET` | `/withdrawals/{id}` | Retrieve processing status and detail of outbound clearance request. | [WithdrawalController.php](file:///d:/Exam/backend/Modules/Bank/app/Controllers/WithdrawalController.php) |
| `POST` | `/withdrawals` | Initiate bank settlement payout, isolating balance in holds. | [WithdrawalController.php](file:///d:/Exam/backend/Modules/Bank/app/Controllers/WithdrawalController.php) |

#### 🔌 Inbound Payroll Integrations (requires `trigger payroll` permission)
| Method | Endpoint | Description | Controllers & Handlers |
| :--- | :--- | :--- | :--- |
| `POST` | `/payroll/employees` | Webhook simulating automated external HR onboarding push. | [PayrollController.php](file:///d:/Exam/backend/Modules/Payroll/app/Controllers/PayrollController.php) |
| `POST` | `/payroll/offboard` | Webhook offboarding payroll employee and freezing future spends. | [PayrollController.php](file:///d:/Exam/backend/Modules/Payroll/app/Controllers/PayrollController.php) |
| `POST` | `/payroll/salary-runs` | Dispatch non-blocking background monthly bulk salary runs. | [PayrollController.php](file:///d:/Exam/backend/Modules/Payroll/app/Controllers/PayrollController.php) |
| `GET` | `/payroll/salary-runs/{id}`| Query asynchronous status and progress of dispatch salary run. | [PayrollController.php](file:///d:/Exam/backend/Modules/Payroll/app/Controllers/PayrollController.php) |

---

## 🚀 How to Run Locally

### Requirements
- PHP 8.2+ & Composer
- Node.js 20+ & NPM

### Step 1: Backend Setup & Database Configuration

By default, the backend is pre-configured to use **SQLite** for zero-configuration, instant portability. However, you can seamlessly switch to **MySQL** or **PostgreSQL** in your local environment.

#### Option A: Running with SQLite (Default)
No external database setup required! Simply run:
```bash
cd backend
composer install
php artisan migrate:fresh --seed --force
php artisan serve
```

#### Option B: Running with MySQL
1. Ensure your local MySQL server is running and create an empty database named `aether_wallet`.
2. Open the `backend/.env` file and update the database configuration section:
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=aether_wallet
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
```
3. Run the migrations, seed database, and boot service:
```bash
cd backend
composer install
php artisan migrate:fresh --seed --force
php artisan serve
```

#### Option C: Running with PostgreSQL
1. Ensure your local PostgreSQL server is running and create an empty database named `aether_wallet`.
2. Open the `backend/.env` file and update the database configuration section:
```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=aether_wallet
DB_USERNAME=postgres
DB_PASSWORD=your_pgsql_password
```
3. Run the migrations, seed database, and boot service:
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
✓ employee offboarding and transaction prevention

Tests:    7 passed (41 assertions)
Duration: 1.13s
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

---

## 🚀 What I Would Improve With More Time

If given additional time to scale AetherWallet to a high-volume, multi-national production workload, we would implement the following enhancements:

1. **Add Rate Limiting on Webhook Endpoints**:
   - Enforce strict, configurable rate limiting (such as token-bucket or IP-based throttling via Laravel's built-in `RateLimiter` or Redis throttlers) on critical public and payroll webhook endpoints (`/api/bank/callback` and `/api/payroll/*`) to prevent DoS attacks and secure the system.

2. **Add FX Currency Conversion Service**:
   - Build an integrated foreign exchange (FX) conversion service. This would fetch live exchange rates from trusted external APIs, cache them in Redis, and handle safe multi-currency transfers or withdrawals (e.g. converting SAR to USD or EUR) with complete double-entry transaction ledgers mapping original amounts, conversion rates, and exact exchange spreads.

3. **Add Real-Time Notifications via WebSockets**:
   - Integrate a WebSocket broadcasting layer (via Laravel Reverb or Pusher) to push instantaneous, real-time updates directly to the Next.js administrative console. This would update progress bars for asynchronous payroll runs, notify admins immediately when a bank callback succeeds/fails, and update wallet states dynamically without requiring a manual page refresh.
