# 🌐 وثيقة مرجع وتوثيق واجهات برمجة التطبيقات الكاملة | AetherWallet API Reference Specification

تم إعداد هذا الدليل التوضيحي الفني الشامل ليوضح بدقة كافة مسارات العمليات لـ **واجهات برمجة التطبيقات (APIs)** الخاصة بنظام **AetherWallet** المالي، متضمناً تفاصيل دقيقة حول المدخلات (البيانات التجريبية) والمخرجات لكل مسار متطابق تماماً مع الكود البرمجي المحدث وقاعدة البيانات الحية المرتكزة على القيود المحاسبية الثنائية.

---

## 🏛️ البنية التحتية لحماية وضمان سلامة البيانات المالية

يمتلك نظام **AetherWallet** تصميمًا محاسبيًا دقيقًا يمنع حدوث أي ثغرات مالية شائعة:
1. **القفل المتشائم لقاعدة البيانات (Pessimistic DB Locks):** يتم حجز رصيد المحفظة فورياً عبر `SELECT ... FOR UPDATE` عند السحب أو الشحن لمنع تعارض الحركات المتزامنة.
2. **مفاتيح منع التكرار المالي (Idempotency Keys):** تتطلب العمليات المالية إرسال مفتاح فريد لعدم التكرار `idempotency_key` لمنع احتساب نفس القيد المالي مرتين بالخطأ.
3. **تجميد الأرصدة المؤقت (Frozen Balances):** عند طلب سحب مالي، يُنقل المبلغ فورياً إلى حقل المعلقات `frozen_balance` ليكون معلقاً وغير قابل للتصرف حتى يتم تسويته بنجاح أو فشله عبر الويب-هوك البنكي.
4. **توكن المرور وصلاحيات الوصول (Spatie RBAC):** جميع الواجهات محمية وتتحقق من توكن المرور بصيغة `Authorization: Bearer <token>` وتتحقق من الصلاحيات المالية الدقيقة للمستخدم.

---

## 📂 الفهرس التفصيلي للواجهات البرمجية | Complete Endpoint Reference

---

### 1. طبقة الصحة الفنية والمصادقة | Auth & System Health

#### 🟢 فحص الحالة التشغيلية | Check Application Health
* **المسار:** `GET /api/health`
* **الحماية:** عام (Public) - لا يتطلب توكن.
* **الوصف:** فحص حيوي لحالة النظام والاتصال بقاعدة البيانات لضمان الجاهزية التشغيلية.
* **المدخلات (Query / Params):** لا يوجد.
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "status": "UP",
  "timestamp": "2026-05-18T10:31:11+03:00",
  "services": {
    "database": {
      "status": "healthy",
      "driver": "mysql",
      "error": null
    }
  },
  "environment": "local",
  "php_version": "8.2.12",
  "laravel_version": "12.0.0"
}
```
* **المخرجات في حال الفشل (HTTP 503 - Service Unavailable):**
```json
{
  "status": "DOWN",
  "timestamp": "2026-05-18T10:31:11+03:00",
  "services": {
    "database": {
      "status": "unhealthy",
      "driver": "mysql",
      "error": "Database connection refused"
    }
  }
}
```

---

#### 🔑 تسجيل دخول المسؤولين | Administrator Login
* **المسار:** `POST /api/login`
* **الحماية:** عام (Public).
* **الوصف:** مصادقة مستخدمي لوحة التحكم بالبريد وكلمة المرور لتوليد توكن Sanctum.
* **المدخلات التجريبية (JSON Body):**
```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": {
    "token": "4|aBcdEFghIjKlMnOpQrStUvWxYz1234567890",
    "user": {
      "id": 1,
      "name": "Super Admin",
      "email": "admin@example.com",
      "roles": [
        "admin"
      ],
      "permissions": [
        "manage employees",
        "manage wallets",
        "view reports"
      ]
    }
  },
  "message": "Login successful."
}
```
* **المخرجات في حال الفشل (HTTP 401 - Unauthorized):**
```json
{
  "success": false,
  "message": "Invalid email or password."
}
```

---

#### 🚪 تسجيل خروج المسؤول | Logout Session
* **المسار:** `POST /api/logout`
* **الحماية:** محمية (Bearer Token).
* **الوصف:** إبطال وحذف توكن Sanctum النشط للجلسة الحالية فوراً.
* **المدخلات (JSON Body):** لا يوجد.
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": null,
  "message": "Logout successful."
}
```

---

### 2. إدارة الموظفين | Employee Management Module

#### 👥 استعراض قائمة الموظفين | List Employees
* **المسار:** `GET /api/employees`
* **الحماية:** محمية (Bearer Token).
* **الوصف:** استعراض قائمة الموظفين المسجلين بالنظام مع إمكانية التصفية والبحث والترقيم.
* **المدخلات التجريبية (Query Parameters):**
  - `per_page`: `15` (اختياري)
  - `status`: `active` (اختياري - `active`, `suspended`, `terminated`)
  - `search`: `John` (اختياري - للبحث بالاسم أو البريد)
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "90e21a22-38b8-4d51-9efb-91cc8bb179fa",
      "first_name": "John",
      "last_name": "Doe",
      "email": "john.1715998273@example.com",
      "status": "active",
      "external_payroll_id": "EXT-EMP-001",
      "created_at": "2026-05-18T10:31:11+03:00"
    }
  ],
  "meta": {
    "current_page": 1,
    "last_page": 1,
    "per_page": 15,
    "total": 1
  }
}
```

---

#### ➕ إنشاء ملف موظف جديد | Create Employee Profile
* **المسار:** `POST /api/employees`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage employees`.
* **الوصف:** إضافة موظف جديد وتخصيص بياناته بالنظام تمهيداً لفتح المحافظ المالية له.
* **المدخلات التجريبية (JSON Body):**
```json
{
  "first_name": "John",
  "last_name": "Doe",
  "email": "john.1715998273@example.com",
  "status": "active"
}
```
* **المخرجات الناجحة (HTTP 201 - Created):**
```json
{
  "success": true,
  "message": "Employee created successfully.",
  "data": {
    "id": "90e21a22-38b8-4d51-9efb-91cc8bb179fa",
    "first_name": "John",
    "last_name": "Doe",
    "email": "john.1715998273@example.com",
    "status": "active",
    "external_payroll_id": null,
    "created_at": "2026-05-18T10:31:11+03:00"
  }
}
```
* **المخرجات في حال خطأ التحقق (HTTP 422 - Unprocessable Entity):**
```json
{
  "message": "The email has already been taken.",
  "errors": {
    "email": [
      "The email has already been taken."
    ]
  }
}
```

---

#### 🔍 عرض تفاصيل موظف | Show Employee Profile
* **المسار:** `GET /api/employees/{id}`
* **الحماية:** محمية (Bearer Token).
* **الوصف:** عرض البيانات الشخصية الدقيقة للموظف مع كافة المحافظ التابعة له وعملاتها.
* **المدخلات (URL Parameter):**
  - `id`: `90e21a22-38b8-4d51-9efb-91cc8bb179fa` (UUID الموظف)
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": {
    "id": "90e21a22-38b8-4d51-9efb-91cc8bb179fa",
    "first_name": "John",
    "last_name": "Doe",
    "email": "john.1715998273@example.com",
    "status": "active",
    "external_payroll_id": null,
    "wallets": [
      {
        "id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
        "name": "Salary Wallet",
        "currency": "SAR",
        "balance": 1000.00,
        "frozen_balance": 0.00
      }
    ],
    "created_at": "2026-05-18T10:31:11+03:00"
  }
}
```

---

#### 🔄 تعديل حالة الموظف | Update Employee Status
* **المسار:** `PATCH /api/employees/{id}/status`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage employees`.
* **الوصف:** تعديل حالة الموظف بالنظام لتجميد حساباته أو إيقافه المباشر.
* **المدخلات (URL Parameter):**
  - `id`: `90e21a22-38b8-4d51-9efb-91cc8bb179fa`
* **المدخلات التجريبية (JSON Body):**
```json
{
  "status": "suspended"
}
```
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Employee status updated successfully.",
  "data": {
    "id": "90e21a22-38b8-4d51-9efb-91cc8bb179fa",
    "first_name": "John",
    "last_name": "Doe",
    "email": "john.1715998273@example.com",
    "status": "suspended",
    "external_payroll_id": null,
    "created_at": "2026-05-18T10:31:11+03:00"
  }
}
```

---

### 3. عمليات المحافظ المالية | Wallets Module

#### 🏦 فتح محفظة مالية جديدة | Open Wallet
* **المسار:** `POST /api/wallets`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage wallets`.
* **الوصف:** إنشاء محفظة إلكترونية مخصصة للموظف بعملة محددة لبدء تلقي المدفوعات.
* **المدخلات التجريبية (JSON Body):**
```json
{
  "employee_id": "90e21a22-38b8-4d51-9efb-91cc8bb179fa",
  "name": "Salary Wallet",
  "currency": "SAR",
  "balance": 1000.00
}
```
* **المخرجات الناجحة (HTTP 201 - Created):**
```json
{
  "success": true,
  "message": "Wallet created successfully.",
  "data": {
    "id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
    "employee_id": "90e21a22-38b8-4d51-9efb-91cc8bb179fa",
    "name": "Salary Wallet",
    "currency": "SAR",
    "balance": 1000.00,
    "frozen_balance": 0.00
  }
}
```

---

#### 📥 إيداع وشحن رصيد | Credit Wallet
* **المسار:** `POST /api/wallets/{id}/credit`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage wallets`.
* **الوصف:** شحن المحفظة بالمبلغ المحدد (مثل بونص، إرجاع، مكافأة) مع التحقق من منع التكرار.
* **المدخلات (URL Parameter):**
  - `id`: `e674cb11-12c8-47fb-a70d-f093229b4db7` (معرّف المحفظة)
* **المدخلات التجريبية (JSON Body):**
```json
{
  "amount": 500.00,
  "category": "bonus",
  "idempotency_key": "credit_txn_key_1715998273",
  "reference_id": "REF-BONUS-999",
  "description": "Quarterly performance bonus payment"
}
```
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Wallet credited successfully.",
  "data": {
    "id": "a9010ab2-12ef-4b47-be4e-c529a1bbfa33",
    "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
    "category": "bonus",
    "type": "credit",
    "amount": 500.0,
    "debit_amount": 0.0,
    "credit_amount": 500.0,
    "balance_after": 1500.0,
    "reference_id": "REF-BONUS-999",
    "idempotency_key": "credit_txn_key_1715998273",
    "description": "Quarterly performance bonus payment",
    "created_at": "2026-05-18T10:31:11+03:00",
    "updated_at": "2026-05-18T10:31:11+03:00"
  }
}
```

---

#### 📤 سحب وخصم مباشر | Debit Wallet
* **المسار:** `POST /api/wallets/{id}/debit`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage wallets`.
* **الوصف:** خصم فوري ومباشر من رصيد المحفظة المتاح مع التأكد من وجود رصيد كافي.
* **المدخلات (URL Parameter):**
  - `id`: `e674cb11-12c8-47fb-a70d-f093229b4db7`
* **المدخلات التجريبية (JSON Body):**
```json
{
  "amount": 200.00,
  "category": "fee",
  "idempotency_key": "debit_txn_key_1715998273",
  "reference_id": "REF-FEE-11",
  "description": "System maintenance service fee"
}
```
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Wallet debited successfully.",
  "data": {
    "id": "b3040ab5-34ef-4c67-de8e-f529a1bbcc44",
    "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
    "category": "fee",
    "type": "debit",
    "amount": 200.0,
    "debit_amount": 200.0,
    "credit_amount": 0.0,
    "balance_after": 1300.0,
    "reference_id": "REF-FEE-11",
    "idempotency_key": "debit_txn_key_1715998273",
    "description": "System maintenance service fee",
    "created_at": "2026-05-18T10:31:11+03:00",
    "updated_at": "2026-05-18T10:31:11+03:00"
  }
}
```
* **المخرجات في حال عدم كفاية الرصيد (HTTP 400 - Bad Request):**
```json
{
  "success": false,
  "message": "Insufficient active balance. Active: 1000.0000, Required: 2000.0000"
}
```

---

#### 🔄 تحويل الأموال بين المحافظ | Transfer Funds
* **المسار:** `POST /api/wallets/transfer`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage wallets`.
* **الوصف:** تحويل فوري ومحمي للقيد المزدوج بين محفظتين بنفس العملة (Same-Currency).
* **المدخلات التجريبية (JSON Body):**
```json
{
  "source_wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
  "destination_wallet_id": "f884cb22-98c8-77fb-b70d-a093229b99f2",
  "amount": 300.00,
  "idempotency_key": "transfer_txn_key_1715998273",
  "reference_id": "REF-TXFR-55",
  "description": "Transferring salary to savings allocation"
}
```
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Funds transferred successfully.",
  "data": {
    "source_transaction": {
      "id": "c1190bc1-44ef-1234-abcd-e999f1ab8888",
      "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
      "category": "transfer_out",
      "type": "debit",
      "amount": 300.0,
      "debit_amount": 300.0,
      "credit_amount": 0.0,
      "balance_after": 1000.0,
      "reference_id": "REF-TXFR-55",
      "idempotency_key": "transfer_txn_key_1715998273",
      "description": "Transferring salary to savings allocation",
      "created_at": "2026-05-18T10:31:11+03:00"
    },
    "destination_transaction": {
      "id": "c2290bc2-55ef-1234-abcd-e999f1ab9999",
      "wallet_id": "f884cb22-98c8-77fb-b70d-a093229b99f2",
      "category": "transfer_in",
      "type": "credit",
      "amount": 300.0,
      "debit_amount": 0.0,
      "credit_amount": 300.0,
      "balance_after": 300.0,
      "reference_id": "REF-TXFR-55",
      "idempotency_key": "transfer_txn_key_1715998273_dest",
      "description": "Transferring salary to savings allocation",
      "created_at": "2026-05-18T10:31:11+03:00"
    }
  }
}
```

---

### 4. سجل القيود المالية العامة | Transactions Ledger Module

#### 📜 استعراض القيود المحاسبية | Get Ledger History
* **المسار:** `GET /api/transactions`
* **الحماية:** محمية (Bearer Token).
* **الوصف:** استعراض تاريخ حركات الأستاذ العام المالي المدقق مع الفلاتر المتقدمة.
* **المدخلات التجريبية (Query Parameters):**
  - `per_page`: `15` (اختياري)
  - `wallet_id`: `e674cb11-12c8-47fb-a70d-f093229b4db7` (اختياري)
  - `type`: `credit` (اختياري - `credit` أو `debit`)
  - `category`: `payroll_deposit` (اختياري)
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "a9010ab2-12ef-4b47-be4e-c529a1bbfa33",
      "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
      "category": "payroll_deposit",
      "type": "credit",
      "amount": 1000.0,
      "debit_amount": 0.0,
      "credit_amount": 1000.0,
      "balance_after": 1000.0,
      "reference_id": "RUN-MAY-2026",
      "idempotency_key": "payroll_run_2026_05_emp_12",
      "description": "Monthly payroll salary run deposit",
      "created_at": "2026-05-18T10:31:11+03:00",
      "updated_at": "2026-05-18T10:31:11+03:00"
    }
  ],
  "meta": {
    "current_page": 1,
    "last_page": 1,
    "per_page": 15,
    "total": 1
  }
}
```

---

### 5. التسويات البنكية والويب-هوك | Bank Settlements & Webhooks

#### 💸 استعراض طلبات السحب البنكي | List Withdrawals
* **المسار:** `GET /api/withdrawals`
* **الحماية:** محمية (Bearer Token).
* **الوصف:** استعراض كافة طلبات السحب الخارجي للبنك وحالاتها التشغيلية.
* **المدخلات التجريبية (Query Parameters):**
  - `wallet_id`: `e674cb11-12c8-47fb-a70d-f093229b4db7` (اختياري)
  - `status`: `pending` (اختياري - `pending`, `success`, `failed`)
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "w8890ab8-88ef-4c88-de8e-f529a1bb22aa",
      "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
      "amount": 400.0,
      "status": "pending",
      "bank_transaction_id": "BTXN_20260518_XYZ",
      "failure_reason": null,
      "created_at": "2026-05-18T10:31:11+03:00",
      "updated_at": "2026-05-18T10:31:11+03:00"
    }
  ]
}
```

---

#### 💸 طلب سحب نقدي بنكي للخارج | Request Outbound Withdrawal
* **المسار:** `POST /api/withdrawals`
* **الحماية:** محمية (Bearer Token).
* **الوصف:** طلب سحب مالي لتحويله لبنك خارجي. يقوم النظام فورياً بنقل الرصيد إلى المعلقات `frozen_balance` لضمان السلامة المحاسبية.
* **المدخلات التجريبية (JSON Body):**
```json
{
  "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
  "amount": 400.00
}
```
* **المخرجات الناجحة (HTTP 201 - Created):**
```json
{
  "success": true,
  "message": "Withdrawal requested successfully. Funds are pending clearing and have been locked.",
  "data": {
    "id": "w8890ab8-88ef-4c88-de8e-f529a1bb22aa",
    "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
    "amount": 400.0,
    "status": "pending",
    "bank_transaction_id": "BTXN_20260518_XYZ",
    "failure_reason": null,
    "created_at": "2026-05-18T10:31:11+03:00",
    "updated_at": "2026-05-18T10:31:11+03:00"
  }
}
```

---

#### ⚙️ ويب-هوك البنك الشريك للمطابقة | Partner Bank Callback
* **المسار:** `POST /api/bank/callback`
* **الحماية:** عام (Public) - لا يتطلب توكن مصادقة.
* **الوصف:** استدعاء بنكي خارجي مؤتمت لتأكيد نجاح تسوية السحب أو فشلها للإفراج عن رصيد الضمان أو خصمه نهائياً.
* **المدخلات التجريبية (JSON Body):**
```json
{
  "bank_transaction_id": "BTXN_20260518_XYZ",
  "status": "success",
  "failure_reason": null
}
```
* **المخرجات الناجحة في حال التسوية (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Bank settlement confirmation processed successfully.",
  "data": {
    "id": "w8890ab8-88ef-4c88-de8e-f529a1bb22aa",
    "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
    "amount": 400.0,
    "status": "success",
    "bank_transaction_id": "BTXN_20260518_XYZ",
    "failure_reason": null,
    "created_at": "2026-05-18T10:31:11+03:00",
    "updated_at": "2026-05-18T10:31:11+03:00"
  }
}
```

---

### 6. مزامنة الرواتب وتشغيلها | Payroll Integration Module

#### 🔄 مزامنة بيانات الموظفين الخارجيين | External Employee Sync
* **المسار:** `POST /api/payroll/employees`
* **الحماية:** محمية (Bearer Token).
* **الوصف:** ويب-هوك لاستقبال وتحديث بيانات الموظفين المسجلين في أنظمة شريكة (توليد تلقائي للمحافظ عند المزامنة الأولى).
* **المدخلات التجريبية (JSON Body):**
```json
{
  "external_payroll_id": "EXT-909",
  "first_name": "Sarah",
  "last_name": "Smith",
  "email": "sarah.1715998273@hr.com",
  "status": "active",
  "currency": "SAR"
}
```
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Employee synced from payroll partner successfully.",
  "data": {
    "success": true,
    "action": "created",
    "employee_id": "77f21a99-38b8-4d51-9efb-91cc8bb1909a"
  }
}
```

---

#### 💸 تنفيذ دفعة رواتب جماعية | Execute Bulk Salary Run
* **المسار:** `POST /api/payroll/salary-runs`
* **الحماية:** محمية (Bearer Token).
* **الوصف:** إطلاق عملية صرف رواتب موظفين جماعية، توزع على العمال الخلفيين (Queue Workers) لضمان المعالجة السريعة والآمنة.
* **المدخلات التجريبية (JSON Body):**
```json
{
  "payroll_run_id": "RUN_MAY_2026_1715998273",
  "period": "2026-05",
  "payments": [
    {
      "external_payroll_id": "EXT-909",
      "amount": 5000.00,
      "currency": "SAR"
    }
  ]
}
```
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Salary run processed.",
  "data": {
    "payroll_run_id": "RUN_MAY_2026_1715998273",
    "period": "2026-05",
    "status": "processing",
    "total_jobs": 1,
    "message": "Salary run batch offloaded to background queue workers successfully."
  }
}
```

---

#### 📊 تتبع حالة دفعة الرواتب | Track Salary Run Status
* **المسار:** `GET /api/payroll/salary-runs/{id}`
* **الحماية:** محمية (Bearer Token).
* **الوصف:** قراءة إحصائيات معالجة دفعة الرواتب اللحظية من الذاكرة المؤقتة.
* **المدخلات (URL Parameter):**
  - `id`: `RUN_MAY_2026_1715998273` (معرّف دفعة الرواتب)
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": {
    "payroll_run_id": "RUN_MAY_2026_1715998273",
    "period": "2026-05",
    "total_jobs": 1,
    "pending_jobs": 0,
    "successful_jobs": 1,
    "failed_jobs": 0,
    "status": "completed",
    "errors": [],
    "created_at": "2026-05-18T10:31:11+03:00"
  }
}
```

---

### 7. إدارة مستخدمي لوحة التحكم | Administrative User Module

#### 👥 قائمة المسؤولين | List Admins
* **المسار:** `GET /api/users`
* **الحماية:** محمية (Bearer Token) + صلاحية `admin`.
* **الوصف:** استعراض قائمة المسؤولين ومدراء النظام وأدوارهم.
* **المدخلات التجريبية (Query Parameters):**
  - `per_page`: `15` (اختياري)
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Super Admin",
      "email": "admin@example.com",
      "is_active": true,
      "last_login_at": "2026-05-18T10:31:11+03:00",
      "last_login_ip": "127.0.0.1",
      "roles": [
        "admin"
      ],
      "permissions": [
        "manage employees",
        "manage wallets"
      ],
      "created_at": "2026-05-18T10:31:11+03:00"
    }
  ]
}
```

---

#### ➕ تسجيل مسؤول جديد | Register Admin
* **المسار:** `POST /api/users`
* **الحماية:** محمية (Bearer Token) + صلاحية `admin`.
* **الوصف:** إنشاء حساب إداري جديد وتخصيص دور Spatie محدد له.
* **المدخلات التجريبية (JSON Body):**
```json
{
  "name": "Sarah Ahmed",
  "email": "sarah.admin.1715998273@example.com",
  "password": "password123",
  "role": "admin"
}
```
* **المخرجات الناجحة (HTTP 201 - Created):**
```json
{
  "success": true,
  "message": "User created successfully.",
  "data": {
    "id": 2,
    "name": "Sarah Ahmed",
    "email": "sarah.admin.1715998273@example.com",
    "is_active": true,
    "roles": [
      "admin"
    ]
  }
}
```

---

#### 🔄 تعديل بيانات مسؤول | Update Admin Details
* **المسار:** `PUT /api/users/{id}`
* **الحماية:** محمية (Bearer Token) + صلاحية `admin`.
* **الوصف:** تعديل الاسم، البريد الإلكتروني، الحالة التشغيلية أو الأدوار لحساب إداري.
* **المدخلات (URL Parameter):**
  - `id`: `2` (معرّف المسؤول العددي)
* **المدخلات التجريبية (JSON Body):**
```json
{
  "name": "Sarah Updated",
  "email": "sarah.admin.1715998273@example.com",
  "is_active": true,
  "role": "hr_manager"
}
```
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "User updated successfully.",
  "data": {
    "id": 2,
    "name": "Sarah Updated",
    "email": "sarah.admin.1715998273@example.com",
    "is_active": true,
    "roles": [
      "hr_manager"
    ]
  }
}
```

---

#### 🗑️ حذف حساب مسؤول | Delete Admin
* **المسار:** `DELETE /api/users/{id}`
* **الحماية:** محمية (Bearer Token) + صلاحية `admin`.
* **الوصف:** حذف ناعم (Soft Delete) للمسؤول لتعطيل صلاحياته وقدرته على تسجيل الدخول فوراً.
* **المدخلات (URL Parameter):**
  - `id`: `2`
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": null,
  "message": "User deleted successfully."
}
```

---

### 🛑 8. الهيكل الموحد للاستجابات والأخطاء الشائعة | Standard Errors

لضمان سهولة الربط، تلتزم جميع الواجهات بهياكل استجابة موحدة في حالات الفشل:

* **خطأ صلاحيات الوصول (HTTP 403 - Forbidden):**
```json
{
  "success": false,
  "message": "This action is unauthorized."
}
```

* **عدم وجود السجل المطلوب (HTTP 404 - Not Found):**
```json
{
  "success": false,
  "message": "Record not found."
}
```

* **خطأ الخادم الداخلي (HTTP 500 - Internal Server Error):**
```json
{
  "success": false,
  "message": "An unexpected error occurred. Please try again later."
}
```
