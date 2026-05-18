# 🏛️ وثيقة المعمارية الكاملة للنظام | Complete System Architecture Blueprint

ترسم هذه الوثيقة المعمارية الهندسية لمشروع **AetherWallet**، وهو نظام إدارة محافظ الموظفين والرواتب المؤسسية المبني بنمط **المونوليث المعياري (Modular Monolith)** فائق الأداء والأمان.

---

## 🗺️ 1. المخطط العام للنظام (High-Level Architecture)

يعتمد النظام على نمط **المونوليث المعياري (Modular Monolith)** حيث يتم تقسيم النظام إلى وحدات مستقلة تماماً (Sub-systems) داخل نفس قاعدة الكود البرمجي، مما يتيح سهولة الصيانة، وإمكانية ترقيتها مستقبلاً إلى **خدمات مصغرة (Microservices)** عند الحاجة دون إعادة كتابة الكود.

```mermaid
graph TD
    %% Frontend Layer
    subgraph Frontend [طبقة الواجهة الأمامية - Next.js 15]
        UI[Dashboard / Console UI]
        State[Locale/Auth State]
        API_Client[Fetch API Service]
    end

    %% Gateway / Auth Layer
    subgraph API_Gateway [بوابة الحماية والتوجيه]
        Route[Laravel Router]
        Auth[CustomApiAuth Middleware]
        CORS[CORS Policy]
    end

    %% Modules Layer
    subgraph Modules [طبقة المعايير والخدمات - Modular Core]
        direction TB
        
        subgraph Mod_Employee [Module: Employee]
            EmpController[EmployeeController]
            EmpService[EmployeeService]
            WalletService[WalletService]
            EmpRepo[EmployeeRepository]
            WalletRepo[WalletRepository]
        end

        subgraph Mod_Transaction [Module: Transaction]
            TxController[TransactionController]
            TxRepo[TransactionRepository]
        end

        subgraph Mod_Payroll [Module: Payroll]
            PayrollController[PayrollController]
            PayrollService[PayrollService]
            SalaryJob[ProcessSalaryPaymentJob]
        end

        subgraph Mod_Bank [Module: Bank]
            WithdrawalController[WithdrawalController]
            WithdrawalRepo[WithdrawalRepository]
            WithdrawalJob[ProcessWithdrawalJob]
            BankIntegration[BankIntegrationService]
        end
    end

    %% Database & Queue
    subgraph Storage [طبقة التخزين ومعالجة الخلفية]
        DB[(Database: MySQL / PostgreSQL)]
        Queue[(Redis Queue / Queue Workers)]
    end

    %% Connections
    UI -->|JSON REST API| Route
    Route --> Auth
    Auth -->|Authorize| Mod_Employee
    Auth -->|Authorize| Mod_Transaction
    Auth -->|Authorize| Mod_Payroll
    Auth -->|Authorize| Mod_Bank

    %% Database Interactions
    EmpRepo -->|FOR UPDATE locks| DB
    WalletRepo -->|Double-Entry write| DB
    TxRepo -->|Ledger Audit Logs| DB
    WithdrawalRepo -->|Pending Freezes| DB

    %% Queue Dispatches
    PayrollService -->|Dispatches Batch| Queue
    Queue -->|Consumes async| SalaryJob
    SalaryJob -->|Credits Wallets| WalletService

    WithdrawalController -->|Dispatches Payout| Queue
    Queue -->|Consumes async| WithdrawalJob
    WithdrawalJob -->|Invokes Partner API| BankIntegration
```

---

## 📂 2. الهيكل الشجري للمشروع (Folder Structure)

تم تنظيم الكود البرمجي في مجلد مستقل للجزء الخلفي (Laravel) ومجلد مستقل للجزء الأمامي (Next.js).

### 🖥️ الجزء الخلفي (Laravel Backend Monolith)
يقع النظام الأساسي للـ Modules في مجلد الجذر `Modules/`:
```text
backend/
├── app/
│   ├── Http/
│   │   └── Middleware/
│   │       └── CustomApiAuth.php        <-- نظام حماية وبدائل التوكن
│   ├── Models/
│   │   └── User.php                     <-- حسابات مديري النظام (Admins)
│   └── Providers/
│       └── AppServiceProvider.php       <-- ربط الواجهات والمخازن (Repository Bindings)
├── Modules/
│   ├── Employee/                        <-- وحدة الموظفين والمحافظ
│   │   ├── app/
│   │   │   ├── Controllers/             <-- معالجة طلبات الموظفين والمحافظ
│   │   │   ├── DTOs/                    <-- هياكل نقل البيانات بأمان وثبات (Data Transfer Objects)
│   │   │   ├── Models/                  <-- Employee & Wallet Models
│   │   │   ├── Repositories/            <-- عزل طبقة البيانات وعمليات القفل (Database Lock)
│   │   │   └── Services/                <-- منطق الأعمال الحسابي وإدارة المحافظ المالي
│   ├── Transaction/                     <-- وحدة سجل الأستاذ العام المزدوج القيد
│   │   ├── app/
│   │   │   ├── Controllers/             <-- استعراض سجل الحركات التدقيقية
│   │   │   ├── Models/                  <-- Transaction Model (Credit/Debit)
│   │   │   └── Repositories/            <-- إدراج سجل القيود المالية الثنائية
│   ├── Payroll/                         <-- وحدة الرواتب ومعالجة الدفعات المجمعة
│   │   ├── app/
│   │   │   ├── Controllers/             <-- محاكاة مزامنة العمال وتشغيل الرواتب
│   │   │   ├── Jobs/                    <-- ProcessSalaryPaymentJob (تشغيل غير متزامن)
│   │   │   └── Services/                <-- التكامل مع أنظمة HR الخارجية
│   └── Bank/                            <-- وحدة المدفوعات الخارجية والتسويات البنكية
│       ├── app/
│       │   ├── Controllers/             <-- تقديم طلب السحب + استقبال الويب هوك للبنك
│       │   ├── Jobs/                    <-- ProcessWithdrawalJob (التحويل البنكي في الخلفية)
│       │   ├── Models/                  <-- Withdrawal Model
│       │   ├── Repositories/            <-- إدارة عمليات تجميد السحوبات وفكها
│       │   └── Services/                <-- محاكاة بوابة الدفع البنكية الخارجية (Mock Gateway)
└── routes/
    └── api.php                          <-- خريطة المسارات الموحدة للنظام
```

### 🎨 الجزء الأمامي (Next.js 15 Frontend)
تعتمد لوحة التحكم بالكامل على تصميم Shadcn UI لتقديم تجربة مستخدم مبهرة وسريعة:
```text
frontend/
├── src/
│   └── app/
│       ├── globals.css                  <-- تهيئة ألوان Shadcn UI ومتغيرات HSL القياسية
│       ├── layout.tsx                   <-- استيراد الخطوط (Geist Sans) وتهيئة الواجهة
│       └── page.tsx                     <-- لوحة التحكم الموحدة مع دعم RTL واللغة العربية
```

---

## 🔄 3. تدفقات البيانات الهامة (Critical Data Flows)

### 💸 أولاً: تدفق معالجة دفعة الرواتب غير المتزامنة (Asynchronous Salary Batch Run)
يتم تنفيذ معالجة الرواتب بشكل غير متزامن بالكامل لحماية النظام من الانهيار عند تحويل آلاف الرواتب دفعة واحدة:

```mermaid
sequenceDiagram
    autonumber
    actor Admin as مدير النظام (Next.js)
    participant API as بوابة الرواتب (PayrollController)
    participant PS as خدمة الرواتب (PayrollService)
    participant Queue as طابور العمليات (Queue/Redis)
    participant Worker as عامل الخلفية (ProcessSalaryPaymentJob)
    participant WS as خدمة المحفظة (WalletService)
    participant DB as قاعدة البيانات (MySQL Locks)

    Admin->>API: إرسال دفعة الرواتب (Batch Salary Run)
    Note over API: تمرير رمز الحماية وإثبات الصلاحيات
    API->>PS: استدعاء معالجة الدفعة (processSalaryRun)
    loop لكل موظف في قائمة الرواتب
        PS->>Queue: توزيع الحوالة كعملية خلفية مستقلة (Dispatch Job)
    end
    PS-->>API: استجابة فورية بنجاح إدراج الرواتب في الطابور (Queued)
    API-->>Admin: عرض حالة المعالجة قيد التشغيل (Queued/Processing)

    Note over Worker: تشغيل العامل غير المتزامن في الخلفية
    Queue->>Worker: استهلاك العملية (Consume Job)
    Worker->>DB: إغلاق سجل المحفظة لمنع التداخل (SELECT ... FOR UPDATE)
    Worker->>WS: تنفيذ عملية الإيداع (creditWallet)
    WS->>DB: إدراج القيد المالي المزدوج في سجل المعاملات (Double-Entry Ledger)
    WS->>DB: تحديث رصيد المحفظة الفعلي
    DB-->>Worker: إتمام الحفظ وتحرير القفل (Commit & Unlock)
    Note over Worker: إرسال تقرير النجاح ومزامنة لوحة التحكم تلقائياً
```

---

## 🔒 4. آليات الأمان ومنع التداخل المالي (Concurrency & Security Design)

يمتلك النظام تصميمًا ماليًا صارمًا يمنع حدوث أي ثغرات مالية شائعة مثل **الإنفاق المزدوج (Double-Spending)** أو **السباق على البيانات (Race Conditions)**:

### 🛡️ أمان التوكن المرن (Bulletproof Token Handler)
- تم بناء ميدل وير خاص مخصص بالكامل لحماية المسارات يعتمد على استخراج التوكن بشكل ذكي ومحمي من السقوط أو الحذف في الخوادم:
```php
$authHeader = $request->header('Authorization') 
    ?? $request->server('HTTP_AUTHORIZATION') 
    ?? $request->server('REDIRECT_HTTP_AUTHORIZATION');
```
ويقوم بالتحقق من الصلاحيات الدقيقة لكل وحدة (Spatie Permissions Integration) لمنع وصول أي حساب غير مخول للوظائف المالية الحساسة.

### 🛑 منع الإنفاق المزدوج عبر القفل المتشائم (Pessimistic Database Lock)
- عند محاولة سحب أموال أو تحويلها، يتم استخدام قفل قاعدة البيانات من النوع المتشائم (`SELECT FOR UPDATE`) داخل المعاملات الحسابية (Database Transactions):
```php
$wallet = $this->walletRepository->findByIdWithLock($walletId);
```
يضمن هذا القفل عدم تمكن أي طلب موازٍ من قراءة رصيد المحفظة أو تعديله حتى تنتهي العملية الحالية تمامًا، مما يقضي على السباقات البرمجية (Race Conditions).

### 🔑 منع التكرار المالي عبر مفاتيح عدم التكرار (Idempotency Keys)
- تحتوي كل عملية إيداع أو تحويل أو سحب على **مفتاح فريد لعدم التكرار (Idempotency Key)** مثل `payroll_run_2026_05_emp_12`.
- قبل تنفيذ أي معاملة مالية، يقوم النظام بالتحقق أولاً مما إذا كان هذا المفتاح مسجلاً مسبقاً في قاعدة البيانات لمنع تكرار خصم أو إيداع المبالغ عند إعادة إرسال الطلب أو حدوث انقطاع في الشبكة.

---

## 🏦 5. تصميم التسوية البنكية غير المتزامنة (Asynchronous Payout & Webhook)

تتبع عمليات السحب الخارجي أعلى المعايير البنكية المتبعة دولياً:
1. **التجميد الفوري (Immediate Balance Hold):** عند طلب موظف سحب مبلغ مالي، يتم خصمه من "الرصيد المتاح للصرف" ووضعه في حقل "الرصيد المجمد المعلق (`frozen_balance`)" لضمان عدم استخدامه في عمليات أخرى.
2. **الاستدعاء غير المتزامن (Async Bank Payout):** يتم إرسال طلب السحب للبنك الشريك عبر طوابير العمل في الخلفية.
3. **تسوية الويب هوك (Webhook Settlement):** تظل الأموال مجمدة حتى يقوم البنك الشريك بالرد الفعلي عبر بوابة التغذية الراجعة (Callback Webhook) لتأكيد نجاح العملية (فك تجميد الرصيد وخصمه نهائياً) أو فشلها (إعادة الأموال للرصيد المتاح للصرف مع توثيق سبب الرفض البنكي).
