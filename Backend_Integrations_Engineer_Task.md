# 🌐 وثيقة مرجع وتكامل واجهات برمجة التطبيقات الكاملة | Complete API Integration Reference Specification
## 🏆 مشروع AetherWallet — نظام إدارة محافظ الموظفين والرواتب المؤسسية

تم إعداد هذه الوثيقة البرمجية لتوضيح خريطة طريق واجهات برمجة التطبيقات (APIs) بالكامل لنظام **AetherWallet** المالي، لتشرح بالتفصيل كافة المدخلات والمخرجات لكل مسار متطابق تماماً مع هيكلية الكود البرمجي (Modular Monolith) والمخطط الهيكلي للمشروع.

---

## 🏛️ البنية التحتية لحماية وضمان سلامة البيانات المالية
يمتلك النظام تصميمًا ماليًا صارمًا يمنع حدوث أي ثغرات مالية شائعة مثل **الإنفاق المزدوج (Double-Spending)** أو **تكرار العمليات (Replay Attacks)**:

> [!IMPORTANT]
> **مفاهيم الأمان المالي المطبقة في الواجهات:**
> 1. **القفل المتشائم لقاعدة البيانات (Pessimistic DB Locks):** عند محاولة سحب أو شحن رصيد، يتم حجز سجل المحفظة فورياً عبر `SELECT ... FOR UPDATE` لمنع تعديله من أي طلب موازٍ حتى إتمام الحفظ وتحرير العملية.
> 2. **مفاتيح منع التكرار المالي (Idempotency Keys):** تتطلب العمليات المالية إرسال مفتاح فريد لعدم التكرار `idempotency_key` مثل (`payroll_run_2026_05_emp_12`). إذا تم إعادة إرسال الطلب بنفس المفتاح، يتم تجاهله وإرجاع نفس النتيجة السابقة حماية للرصيد.
> 3. **تجميد الأرصدة المؤقت (Frozen Balances):** عند طلب سحب مالي، لا يُخصم المبلغ مباشرة من الدفتر المالي بل يُنقل إلى حقل `frozen_balance` ليكون معلقاً وغير قابل للتصرف حتى يتم تسويته بنجاح أو فشله عبر الويب هوك الخاص بالبنك الشريك.
> 4. **أمان التوكن المخصص (`CustomApiAuth` Middleware):** جميع الواجهات المحمية تفحص توكن المرور بصيغة `Authorization: Bearer <token>` وتتحقق من الصلاحيات المالية الدقيقة لكل موظف/مدير عبر Spatie Permissions.

---

## 🗺️ مخطط توجيه الطلبات للواجهات | API Request Routing Blueprint

```mermaid
graph TD
    %% Auth
    Public[البوابات العامة - Public Routes] -->|POST| Login["/api/login (تسجيل الدخول)"]
    Public -->|GET| Health["/api/health (الحالة الفنية)"]

    %% Protected
    Auth[البوابات المحمية - Protected Routes] -->|Bearer Token| EmpMod[Module: Employee]
    Auth -->|Bearer Token| WalletMod[Module: Wallets]
    Auth -->|Bearer Token| TxMod[Module: Transactions]
    Auth -->|Bearer Token| BankMod[Module: Bank & Withdrawals]
    Auth -->|Bearer Token| PayMod[Module: Payroll Webhooks]

    %% Employees
    EmpMod -->|GET| ListEmp["/api/employees"]
    EmpMod -->|POST| CreateEmp["/api/employees"]
    EmpMod -->|GET| ShowEmp["/api/employees/{id}"]
    EmpMod -->|PATCH| StatusEmp["/api/employees/{id}/status"]

    %% Wallets
    WalletMod -->|POST| OpenWallet["/api/wallets"]
    WalletMod -->|POST| CreditWallet["/api/wallets/{id}/credit"]
    WalletMod -->|POST| DebitWallet["/api/wallets/{id}/debit"]
    WalletMod -->|POST| TransferWallet["/api/wallets/transfer"]

    %% Transactions
    TxMod -->|GET| ListTx["/api/transactions"]

    %% Bank
    BankMod -->|GET| ListWithdraw["/api/withdrawals"]
    BankMod -->|POST| ReqWithdraw["/api/withdrawals"]
    BankMod -->|POST| BankCallback["/api/bank/callback (Public Webhook)"]

    %% Payroll
    PayMod -->|POST| SyncPayroll["/api/payroll/employees"]
    PayMod -->|POST| RunPayroll["/api/payroll/salary-runs"]
    PayMod -->|GET| StatusPayroll["/api/payroll/salary-runs/{id}"]
```

---

## 📂 تفاصيل الواجهات البرمجية | Complete Endpoint Reference

### 1. طبقة الصحة الفنية والمصادقة العامة | System Health & Authentication

#### 🟢 فحص الحالة التشغيلية | Check Application Health
* **المسار:** `GET /api/health`
* **الحماية:** عام (Public) - لا يتطلب توكن.
* **الوصف:** فحص حيوي لحالة النظام والاتصال بقاعدة البيانات لضمان الجاهزية التشغيلية.
* **المدخلات:** لا يوجد.
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "status": "UP",
  "timestamp": "2026-05-18T10:17:34+03:00",
  "services": {
    "database": {
      "status": "healthy",
      "driver": "sqlite",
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
  "timestamp": "2026-05-18T10:17:34+03:00",
  "services": {
    "database": {
      "status": "unhealthy",
      "driver": "sqlite",
      "error": "Database connection refused"
    }
  },
  "environment": "local",
  "php_version": "8.2.12",
  "laravel_version": "12.0.0"
}
```

---

#### 🔑 تسجيل دخول المسؤولين | Admin Login
* **المسار:** `POST /api/login`
* **الحماية:** عام (Public) - لا يتطلب توكن.
* **الوصف:** مصادقة مسؤولي النظام واستخراج رمز الوصول (Access Token).
* **المدخلات (JSON Request Body):**
| اسم الحقل | النوع | وجوب الإدخال | شروط التحقق | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `email` | String | مطلوب (Required) | `email` | البريد الإلكتروني للمسؤول (المدرج بالبذرة) |
| `password` | String | مطلوب (Required) | الحد الأدنى | كلمة مرور الحساب |

* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "token": "1|qXyZ123abc...",
    "user": {
      "id": 1,
      "name": "Super Admin",
      "email": "admin@example.com",
      "roles": ["admin"],
      "permissions": [
        "manage employees",
        "manage wallets",
        "trigger payroll"
      ]
    }
  }
}
```
* **المخرجات في حال فشل المصادقة (HTTP 401 - Unauthorized):**
```json
{
  "success": false,
  "message": "Invalid email or password."
}
```

---

#### 🚪 تسجيل الخروج | Admin Logout
* **المسار:** `POST /api/logout`
* **الحماية:** محمي (`auth.custom`). يتطلب `Authorization: Bearer <token>`.
* **الوصف:** إبطال وحذف التوكن النشط حالياً للمسؤول.
* **المدخلات:** لا يوجد (يتم استخلاص التوكن من الهيدر).
* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Logout successful.",
  "data": null
}
```

---

### 2. طبقة إدارة الموظفين والمستخدمين | Employee & User Management Module
> [!NOTE]
> جميع الواجهات الحساسة في هذا القسم تتطلب صلاحية **`manage employees`**.

#### 📋 عرض قائمة الموظفين | List Employees
* **المسار:** `GET /api/employees`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage employees`.
* **الوصف:** استعراض قائمة الموظفين مع معلومات محافظهم مع دعم البحث والفلترة والترقيم التلقائي.
* **المدخلات (Query Parameters):**
| اسم المعامل | النوع | وجوب الإدخال | افتراضي | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `per_page` | Integer | اختياري | `15` | عدد العناصر المعروضة في الصفحة الواحدة |
| `search` | String | اختياري | `null` | البحث بالاسم الأول، الاسم الأخير، أو البريد |
| `status` | String | اختياري | `null` | فلترة بحسب الحالة: `active`, `suspended`, `terminated` |

* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "90e21a22-38b8-4d51-9efb-91cc8bb179fa",
      "first_name": "Ahmed",
      "last_name": "Al-Malki",
      "email": "ahmed@example.com",
      "status": "active",
      "external_payroll_id": "EXT-EMP-001",
      "wallets": [
        {
          "id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
          "name": "Salary Wallet",
          "currency": "SAR",
          "balance": 8500.50,
          "frozen_balance": 0.00
        }
      ]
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

#### ➕ إنشاء موظف جديد | Create Employee
* **المسار:** `POST /api/employees`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage employees`.
* **الوصف:** تسجيل موظف جديد يدوياً في النظام.
* **المدخلات (JSON Request Body):**
| اسم الحقل | النوع | وجوب الإدخال | شروط التحقق | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `first_name` | String | مطلوب | `required\|string\|max:255` | الاسم الأول للموظف |
| `last_name` | String | مطلوب | `required\|string\|max:255` | اسم العائلة للموظف |
| `email` | String | مطلوب | `required\|email\|max:255` | بريد إلكتروني فريد للنظام |
| `status` | String | اختياري | `in:active,suspended,terminated` | حالة الموظف الافتراضية (افتراضي: active) |
| `external_payroll_id` | String | اختياري | `string\|nullable\|max:255` | المعرّف الخاص بالموظف في نظام الرواتب الخارجي |

* **المخرجات الناجحة (HTTP 201 - Created):**
```json
{
  "success": true,
  "message": "Employee created successfully.",
  "data": {
    "id": "90e21a22-38b8-4d51-9efb-91cc8bb179fa",
    "first_name": "Ahmed",
    "last_name": "Al-Malki",
    "email": "ahmed@example.com",
    "status": "active",
    "external_payroll_id": "EXT-EMP-001",
    "wallets": []
  }
}
```

---

#### 🔍 جلب تفاصيل موظف محدد | Show Single Employee
* **المسار:** `GET /api/employees/{id}`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage employees`.
* **الوصف:** جلب كافة تفاصيل الموظف ومحافظه عن طريق معرّفه الفريد.
* **المدخلات (Path Parameter):**
| المعامل | النوع | وجوب الإدخال | الوصف |
| :--- | :--- | :--- | :--- |
| `id` | UUID | مطلوب | معرّف الموظف المطلوب الاستعلام عنه |

* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": {
    "id": "90e21a22-38b8-4d51-9efb-91cc8bb179fa",
    "first_name": "Ahmed",
    "last_name": "Al-Malki",
    "email": "ahmed@example.com",
    "status": "active",
    "external_payroll_id": "EXT-EMP-001",
    "wallets": [
      {
        "id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
        "name": "Salary Wallet",
        "currency": "SAR",
        "balance": 8500.50,
        "frozen_balance": 0.00
      }
    ]
  }
}
```

---

#### 🔄 تعديل حالة الموظف | Update Employee Status
* **المسار:** `PATCH /api/employees/{id}/status`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage employees`.
* **الوصف:** إيقاف أو تنشيط الموظف إدارياً (الموظف suspended/terminated لن يتمكن من القيام بأي عمليات مالية أو استقبال رواتب).
* **المدخلات (JSON Request Body):**
| اسم الحقل | النوع | وجوب الإدخال | شروط التحقق | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `status` | String | مطلوب | `required\|in:active,suspended,terminated` | الحالة الجديدة المراد تطبيقها |

* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Employee status successfully changed to suspended."
}
```

---

#### 👥 إدارة حسابات مسؤولي النظام | User & Role Management APIs
تتحكم هذه الواجهات بمستخدمي لوحة التحكم (Admins / HR Managers):
* **المسارات المدعومة:**
  - `GET /api/users` (استعراض المسؤولين مع صلاحياتهم)
  - `POST /api/users` (إنشاء مسؤول جديد - يتطلب `name`, `email`, `password`, `role: admin|hr_manager`)
  - `PUT/PATCH /api/users/{id}` (تحديث بيانات المسؤول أو تجميده عبر `is_active`)
  - `DELETE /api/users/{id}` (حذف مسؤول سوفت ديليت)

* **مثال استجابة لإنشاء مسؤول جديد (HTTP 201 - Created):**
```json
{
  "success": true,
  "message": "User created successfully.",
  "data": {
    "id": 2,
    "name": "Sarah Ahmed",
    "email": "sarah.hr@example.com",
    "is_active": true,
    "roles": ["hr_manager"]
  }
}
```

---

### 3. طبقة المحافظ والحركات المالية المدققة | Wallets & Transaction Ledger Module
> [!NOTE]
> جميع الواجهات الحساسة في هذا القسم تتطلب صلاحية **`manage wallets`**.

#### 🏦 فتح محفظة لموظف | Open Employee Wallet
* **المسار:** `POST /api/wallets`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage wallets`.
* **الوصف:** فتح محفظة فرعية جديدة (مثل راتب، ادخار) بعملة معينة لموظف مسجل.
* **المدخلات (JSON Request Body):**
| اسم الحقل | النوع | وجوب الإدخال | شروط التحقق | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `employee_id` | UUID | مطلوب | `required\|uuid\|exists:employees,id` | معرّف الموظف المالك للمحفظة |
| `name` | String | مطلوب | `required\|string\|max:255` | اسم المحفظة (مثال: Salary Wallet) |
| `currency` | String | مطلوب | `required\|string\|size:3` | رمز العملة المكون من 3 أحرف (ISO 4217) مثل `SAR`, `USD` |
| `balance` | Numeric | اختياري | `sometimes\|numeric\|min:0` | رصيد افتتاحي للمحفظة (الافتراضي: 0) |

* **المخرجات الناجحة (HTTP 201 - Created):**
```json
{
  "success": true,
  "message": "Wallet created successfully.",
  "data": {
    "id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
    "employee_id": "90e21a22-38b8-4d51-9efb-91cc8bb179fa",
    "name": "Savings Wallet",
    "currency": "SAR",
    "balance": 1000.00,
    "frozen_balance": 0.00
  }
}
```

---

#### 📥 شحن رصيد محفظة | Credit Wallet
* **المسار:** `POST /api/wallets/{id}/credit`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage wallets`.
* **الوصف:** شحن المحفظة المالية المحددة بملغ مالي (مثل إيداع راتب، مكافأة، استرجاع).
* **المدخلات (JSON Request Body):**
| اسم الحقل | النوع | وجوب الإدخال | شروط التحقق | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `amount` | Numeric | مطلوب | `required\|numeric\|gt:0` | المبلغ المراد إيداعه (يجب أن يكون أكبر من 0) |
| `category` | String | مطلوب | `in:payroll_deposit,bonus,refund,transfer_in` | نوع العملية المالية المدققة للتصنيف والتقرير المالي |
| `idempotency_key` | String | مطلوب | `required\|string\|max:255` | مفتاح عدم التكرار الفريد لمنع ازدواجية الطلب والخطأ المالي |
| `reference_id` | String | اختياري | `string\|nullable` | معرّف مرجعي للعملية الخارجية (مثل معرّف بنكي أو رقم دفعة) |
| `description` | String | اختياري | `string\|nullable` | وصف تفصيلي للعملية لأغراض المحاسبة |

* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Wallet credited successfully.",
  "data": {
    "id": "a9010ab2-12ef-4b47-be4e-c529a1bbfa33",
    "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
    "type": "credit",
    "amount": 500.00,
    "balance_after": 1500.00,
    "category": "bonus",
    "idempotency_key": "idempotent-key-001",
    "reference_id": "REF-BONUS-99",
    "description": "Quarterly performance bonus payment",
    "created_at": "2026-05-18T10:17:34+03:00"
  }
}
```

---

#### 📤 خصم من محفظة | Debit Wallet
* **المسار:** `POST /api/wallets/{id}/debit`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage wallets`.
* **الوصف:** خصم مبلغ مالي مباشر من رصيد المحفظة. يتم فحص توافر الرصيد الكافي وقفل السجل متشائماً.
* **المدخلات (JSON Request Body):**
| اسم الحقل | النوع | وجوب الإدخال | شروط التحقق | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `amount` | Numeric | مطلوب | `required\|numeric\|gt:0` | المبلغ المطلوب خصمه (أكبر من 0) |
| `category` | String | مطلوب | `in:withdrawal,fee,savings_allocation,transfer_out` | تصنيف العملية المالية لدفتر القيد المزدوج |
| `idempotency_key` | String | مطلوب | `required\|string\|max:255` | مفتاح فريد لضمان عدم تكرار عملية الخصم المالي |
| `reference_id` | String | اختياري | `string\|nullable` | معرّف مرجعي خارجي للمعاملة |
| `description` | String | اختياري | `string\|nullable` | تفاصيل إضافية لشرح الخصم المالي |

* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Wallet debited successfully.",
  "data": {
    "id": "b3040ab5-34ef-4c67-de8e-f529a1bbcc44",
    "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
    "type": "debit",
    "amount": 200.00,
    "balance_after": 1300.00,
    "category": "savings_allocation",
    "idempotency_key": "idempotent-debit-001",
    "reference_id": "REF-SAV-01",
    "description": "Monthly transfer to savings account",
    "created_at": "2026-05-18T10:17:34+03:00"
  }
}
```

---

#### 🔄 تحويل الأموال بين المحافظ | Transfer Funds
* **المسار:** `POST /api/wallets/transfer`
* **الحماية:** محمية (Bearer Token) + صلاحية `manage wallets`.
* **الوصف:** تحويل فوري وآمن للأموال بين محفظتين لنفس الموظف أو موظف آخر.
> [!WARNING]
> **شرط التحويل الأساسي:** يجب أن تكون المحفظة المرسِلة والمستقبِلة بنفس العملة تماماً (Same-currency only).

* **المدخلات (JSON Request Body):**
| اسم الحقل | النوع | وجوب الإدخال | شروط التحقق | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `source_wallet_id` | UUID | مطلوب | `required\|uuid\|exists:wallets,id` | معرّف المحفظة المخصوم منها (المصدر) |
| `destination_wallet_id` | UUID | مطلوب | `required\|uuid\|exists:wallets,id` | معرّف المحفظة المودع فيها (المستقبل) |
| `amount` | Numeric | مطلوب | `required\|numeric\|gt:0` | المبلغ المراد نقله (أكبر من 0) |
| `idempotency_key` | String | مطلوب | `required\|string` | مفتاح منع التكرار لعملية التحويل بالكامل |
| `reference_id` | String | اختياري | `string\|nullable` | معرّف إشارة خارجي |
| `description` | String | اختياري | `string\|nullable` | سبب التحويل وتفاصيله |

* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Funds transferred successfully.",
  "data": {
    "source_transaction": {
      "id": "c1190bc1-44ef-1234-abcd-e999f1ab8888",
      "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
      "type": "debit",
      "amount": 300.00,
      "balance_after": 1000.00,
      "category": "transfer_out",
      "idempotency_key": "transfer-key-may-26",
      "reference_id": "TXFR-1002",
      "description": "Internal transfer to savings wallet",
      "created_at": "2026-05-18T10:17:34+03:00"
    },
    "destination_transaction": {
      "id": "c2290bc2-55ef-1234-abcd-e999f1ab9999",
      "wallet_id": "f884cb22-98c8-77fb-b70d-a093229b99f2",
      "type": "credit",
      "amount": 300.00,
      "balance_after": 300.00,
      "category": "transfer_in",
      "idempotency_key": "transfer-key-may-26-dest",
      "reference_id": "TXFR-1002",
      "description": "Internal transfer from salary wallet",
      "created_at": "2026-05-18T10:17:34+03:00"
    }
  }
}
```

---

#### 📜 سجل الأستاذ العام للمعاملات | Transaction Ledger History
* **المسار:** `GET /api/transactions`
* **الحماية:** محمية (Bearer Token).
* **الوصف:** استعراض سجل تدقيق مالي تفصيلي وزمني لكافة الحركات المالية على النظام.
* **المدخلات (Query Parameters):**
| اسم المعامل | النوع | وجوب الإدخال | افتراضي | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `per_page` | Integer | اختياري | `15` | عدد المعاملات المعروضة في كل صفحة |
| `wallet_id` | UUID | اختياري | `null` | تصفية المعاملات لمحفظة محددة فقط |
| `type` | String | اختياري | `null` | فلترة بحسب نوع المعاملة: `credit`, `debit` |
| `category` | String | اختياري | `null` | فلترة بحسب التصنيف (مثال: `payroll_deposit`, `withdrawal`) |

* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "a9010ab2-12ef-4b47-be4e-c529a1bbfa33",
      "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
      "type": "credit",
      "amount": 5000.00,
      "balance_after": 5000.00,
      "category": "payroll_deposit",
      "idempotency_key": "payroll_run_2026_05_emp_12",
      "reference_id": "RUN-ID-MAY",
      "description": "Monthly payroll salary run deposit",
      "created_at": "2026-05-18T10:17:34+03:00"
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

### 4. طبقة المدفوعات والتسوية البنكية الخارحية | Bank Integration Module

#### 💸 طلب سحب نقدي للخارج | Request Outbound Withdrawal
* **المسار:** `POST /api/withdrawals`
* **الحماية:** محمية (Bearer Token).
* **الوصف:** تقديم طلب سحب رصيد من المحفظة إلى حساب بنكي خارجي.
> [!IMPORTANT]
> **قاعدة تجميد الأرصدة (Hold Mechanism):**
> فور تقديم الطلب، يتم نقل المبلغ من الرصيد النشط المتاح للمحفظة (`balance`) إلى حقل المعلقات البنكية (`frozen_balance`). هذا يحمى الرصيد من الإنفاق المتعدد. يتم فك الحجز وإتمامه فقط عند ورود الويب-هوك البنكي النهائي.

* **المدخلات (JSON Request Body):**
| اسم الحقل | النوع | وجوب الإدخال | شروط التحقق | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `wallet_id` | UUID | مطلوب | `required\|uuid\|exists:wallets,id` | معرّف المحفظة المطلوب السحب منها |
| `amount` | Numeric | مطلوب | `required\|numeric\|gt:0` | قيمة المبلغ المطلوب سحبه (يجب ألا تتجاوز الرصيد المتاح للخصم) |

* **المخرجات الناجحة (HTTP 201 - Created):**
```json
{
  "success": true,
  "message": "Withdrawal requested successfully. Funds are pending clearing and have been locked.",
  "data": {
    "id": "w8890ab8-88ef-4c88-de8e-f529a1bb22aa",
    "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
    "amount": 1500.00,
    "status": "pending",
    "bank_transaction_id": "BTXN_20260518101734_XYZ",
    "failure_reason": null,
    "created_at": "2026-05-18T10:17:34+03:00"
  }
}
```

---

#### 📋 استعراض طلبات السحب البنكية | List Outbound Withdrawals
* **المسار:** `GET /api/withdrawals`
* **الحماية:** محمية (Bearer Token).
* **الوصف:** عرض ومتابعة عمليات السحب الخارجي وحالتها البنكية المؤكدة أو المعلقة.
* **المدخلات (Query Parameters):**
| اسم المعامل | النوع | وجوب الإدخال | افتراضي | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `per_page` | Integer | اختياري | `15` | الترقيم الصفحي لمعاملات السحب |
| `wallet_id` | UUID | اختياري | `null` | تصفية السحوبات لمحفظة محددة |
| `status` | String | اختياري | `null` | تصفية حسب الحالة البنكية للتسوية: `pending`, `success`, `failed` |

* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "w8890ab8-88ef-4c88-de8e-f529a1bb22aa",
      "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
      "amount": 1500.00,
      "status": "pending",
      "bank_transaction_id": "BTXN_20260518101734_XYZ",
      "failure_reason": null,
      "created_at": "2026-05-18T10:17:34+03:00"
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

#### 🔔 ويب هوك تسوية السحوبات البنكية | simulated Bank Clearing Callback Webhook
* **المسار:** `POST /api/bank/callback`
* **الحماية:** عام (Public Webhook) - يتم استدعاؤه بشكل برمي ومؤمن من خوادم البنك المحاكي للتسويات.
* **الوصف:** نقطة الاستقبال والتسوية النهائية للبنك الشريك. عند تأكيد العملية، يتم خصم الرصيد المحجوز نهائياً أو إعادته للموظف في حال الرفض البنكي.
* **المدخلات (JSON Request Body):**
| اسم الحقل | النوع | وجوب الإدخال | شروط التحقق | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `bank_transaction_id` | String | مطلوب | `required\|string` | المعرّف البنكي الفريد للحوالة المعلقة المستلم عند السحب |
| `status` | String | مطلوب | `required\|in:success,failed` | النتيجة النهائية للتسوية البنكية الفعلية |
| `failure_reason` | String | اختياري | `string\|nullable\|max:255` | سبب الرفض البنكي (مثل: رقم آيبان خاطئ، حساب مجمد) |

* **مخرجات تأكيد التسوية الناجحة للعملية (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Bank settlement confirmation processed successfully.",
  "data": {
    "id": "w8890ab8-88ef-4c88-de8e-f529a1bb22aa",
    "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
    "amount": 1500.00,
    "status": "success",
    "bank_transaction_id": "BTXN_20260518101734_XYZ",
    "failure_reason": null,
    "created_at": "2026-05-18T10:17:34+03:00"
  }
}
```
* **مخرجات الرفض البنكي وإعادة الرصيد للموظف (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Bank settlement confirmation processed successfully.",
  "data": {
    "id": "w8890ab8-88ef-4c88-de8e-f529a1bb22aa",
    "wallet_id": "e674cb11-12c8-47fb-a70d-f093229b4db7",
    "amount": 1500.00,
    "status": "failed",
    "bank_transaction_id": "BTXN_20260518101734_XYZ",
    "failure_reason": "Insufficient balance or invalid destination IBAN account.",
    "created_at": "2026-05-18T10:17:34+03:00"
  }
}
```

---

### 5. ويب هوكس نظام الرواتب الخارجي | Inbound Payroll Provider Module
> [!NOTE]
> جميع المسارات في هذا القسم تتطلب صلاحية **`trigger payroll`** من مسؤول النظام لتمثيل طلب نظام HR الخارجي.

#### 🔄 ويب هوك مزامنة الموظف | Sync/Onboard Employee Webhook
* **المسار:** `POST /api/payroll/employees`
* **الحماية:** محمية (Bearer Token) + صلاحية `trigger payroll`.
* **الوصف:** استلام حدث إضافة موظف أو تحديث حالته من نظام الموارد البشرية الخارجي (مثل ERPNext أو Workday). في حال كان الموظف جديداً، يتم إنشاؤه تلقائياً وتفريع محفظة الراتب الافتراضية له فورياً.
* **المدخلات (JSON Request Body):**
| اسم الحقل | النوع | وجوب الإدخال | شروط التحقق | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `external_payroll_id` | String | مطلوب | `required\|string\|max:255` | معرّف الموظف في نظام HR الخارجي |
| `first_name` | String | مطلوب | `required\|string\|max:255` | الاسم الأول للموظف |
| `last_name` | String | مطلوب | `required\|string\|max:255` | اسم العائلة للموظف |
| `email` | String | مطلوب | `required\|email\|max:255` | بريد إلكتروني فريد للموظف |
| `status` | String | اختياري | `in:active,suspended,terminated` | حالة الموظف النشطة (افتراضي: active) |
| `currency` | String | اختياري | `string\|size:3` | العملة الافتراضية للمحفظة المنشأة له (افتراضي: USD) |

* **المخرجات الناجحة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Employee synced from payroll partner successfully.",
  "data": {
    "employee": {
      "id": "90e21a22-38b8-4d51-9efb-91cc8bb179fa",
      "first_name": "Sarah",
      "last_name": "Al-Otaibi",
      "email": "sarah.otaibi@payroll.com",
      "status": "active",
      "external_payroll_id": "EXT-PAY-989",
      "created_at": "2026-05-18T10:17:34+03:00"
    },
    "wallet": {
      "id": "f884cb22-98c8-77fb-b70d-a093229b99f2",
      "name": "Salary Wallet (SAR)",
      "currency": "SAR",
      "balance": 0.00
    }
  }
}
```

---

#### 💸 تشغيل دفعة الرواتب المجمعة | Process Salary Run Webhook
* **المسار:** `POST /api/payroll/salary-runs`
* **الحماية:** محمية (Bearer Token) + صلاحية `trigger payroll`.
* **الوصف:** استلام دفعة رواتب مجمعة للشركة كاملة عن شهر معين. يتم قبول الطلب وتوزيع المبالغ المالية لكل موظف مدرج بالدفعة بشكل **غير متزامن (Asynchronous Batch Jobs)** عبر طوابير المعالجة (Redis Queue) لضمان السرعة والاتساق وقدرة استيعاب آلاف الموظفين دون انقطاع.
* **المدخلات (JSON Request Body):**
| اسم الحقل | النوع | وجوب الإدخال | شروط التحقق | الوصف |
| :--- | :--- | :--- | :--- | :--- |
| `payroll_run_id` | String | مطلوب | `required\|string\|max:255` | معرّف فريد للدفعة المجمعة لمنع التكرار (Batch Idempotency) |
| `period` | String | مطلوب | `required\|regex:/^\d{4}-\d{2}$/` | شهر الرواتب بالصيغة القياسية: `YYYY-MM` (مثال: `2026-05`) |
| `payments` | Array | مطلوب | `required\|array\|min:1` | قائمة الموظفين والمبالغ المستحق دفعها بالعملات المحددة |
| `payments.*.external_payroll_id` | String | مطلوب | `string` | معرّف الموظف الخارجي المستحق |
| `payments.*.amount` | Numeric | مطلوب | `numeric\|gt:0` | قيمة الراتب المستحق |
| `payments.*.currency` | String | مطلوب | `string\|size:3` | عملة تحويل راتب هذا الموظف |

* **المخرجات الناجحة واستجابة الاستلام الفوري للدفعة (HTTP 200 - OK):**
```json
{
  "success": true,
  "message": "Salary run processed.",
  "data": {
    "payroll_run_id": "RUN-MAY-2026",
    "period": "2026-05",
    "status": "processing",
    "total_payments": 2,
    "processed_count": 0,
    "failed_count": 0
  }
}
```

---

#### 📊 الاستعلام المباشر عن حالة دفعة الرواتب | Query Salary Run Batch Status
* **المسار:** `GET /api/payroll/salary-runs/{id}`
* **الحماية:** محمية (Bearer Token) + صلاحية `trigger payroll`.
* **الوصف:** تتبع وتدقيق مباشر لحالة المعالجة الخلفية لدفعة الرواتب في الوقت الفعلي واستخراج سجل الأخطاء إن وجد.
* **المدخلات (Path Parameter):**
| المعامل | النوع | وجوب الإدخال | الوصف |
| :--- | :--- | :--- | :--- |
| `id` | String | مطلوب | المعرّف الفريد للدفعة المستعلم عنها (`payroll_run_id`) |

* **المخرجات الناجحة لاكتمال المعالجة (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": {
    "payroll_run_id": "RUN-MAY-2026",
    "period": "2026-05",
    "status": "completed",
    "total_payments": 2,
    "processed_count": 2,
    "failed_count": 0,
    "error_log": []
  }
}
```
* **المخرجات في حال الفشل أو عدم اكتمال تحويل الرواتب للجميع (HTTP 200 - OK):**
```json
{
  "success": true,
  "data": {
    "payroll_run_id": "RUN-MAY-2026",
    "period": "2026-05",
    "status": "failed",
    "total_payments": 2,
    "processed_count": 1,
    "failed_count": 1,
    "error_log": [
      {
        "external_payroll_id": "EXT-EMP-ERR",
        "error": "Employee with ID EXT-EMP-ERR does not exist on our core systems."
      }
    ]
  }
}
```

---

## 💡 نصائح تشغيلية وتجربة سريعة عبر Postman

> [!TIP]
> **التجربة الذكية للمجموعة البرمجية:**
> 1. يحتوي مجلد المشروع على ملف التصدير الخاص بـ Postman تحت مسمى [postman_collection.json](./postman_collection.json).
> 2. بمجرد قيامك باستيراد الملف، قم بتشغيل طلب **`0. Login Admin (Sets Token)`** الموجود في مجلد *Authentication*.
> 3. يقوم الطلب بتشغيل سكربت استخلاص تلقائي لرمز الحماية المتغير وتحديث متغير المجموعة الموحد `{{admin_token}}` فورياً.
> 4. ترث جميع الطلبات المحمية الأخرى رمز الوصول هذا بصيغة `Bearer Token`، لتبدأ الفحص وتجربة التدفقات بضغطة زر وبدون أي تعديلات يدوية!
