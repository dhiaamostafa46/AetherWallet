"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

// API Base URL config (pointing to our Laravel artisan server)
export const API_BASE = "http://localhost:8000/api";

// High-fidelity dynamic translations for dynamic locale switching
export const TRANSLATIONS = {
  en: {
    title: "AetherWallet",
    subtitle: "Modular Monolith",
    authAs: "AUTHENTICATED AS",
    overview: "Overview Hub",
    employees: "Employee Directory",
    wallets: "Wallet Desk",
    payroll: "Payroll Simulator",
    bank: "Bank Settlements",
    users: "Users & Permissions",
    systemHealth: "SYSTEM HEALTH",
    apiStatus: "API Status",
    database: "Database",
    environment: "Environment",
    syncData: "Sync Engine Data",
    apiUnreachable: "API Server Unreachable",
    logout: "Terminate Auth Session",
    
    // Overview tab
    activeEmployees: "Active Employees",
    provisionedWallets: "Provisioned Wallets",
    inflightWithdrawals: "In-Flight Withdrawals",
    ledgerSize: "Total Ledger Size",
    quickOps: "Quick Operations",
    salaryRunDesc: "Push a simulated monthly salary batch run.",
    bankCallbackDesc: "Settle pending withdrawal balance freezes.",
    transferDesc: "Move funds dynamically between employee accounts.",
    ledgerAuditLogs: "Ledger Audit Logs",
    viewFullDesk: "View full desk",
    noLedger: "No ledger history logged yet. Run a payroll sync or credit a wallet!",
    systemWallet: "System Wallet",
    
    // Employees tab
    addEmployee: "Add Employee",
    firstName: "First Name",
    lastName: "Last Name",
    emailAddress: "Email Address",
    externalPayrollId: "External Payroll ID",
    optional: "(Optional)",
    onboardEmployee: "Onboard Employee",
    staffRoster: "Staff Roster",
    name: "Name",
    contact: "Contact",
    status: "Status",
    walletsCol: "Wallets",
    actions: "Actions",
    noEmployees: "No employees onboarded yet. Fill in the form on the left!",
    payrollRef: "Payroll Ref",
    active: "Active",
    suspended: "Suspended",
    terminated: "Terminated",
    suspend: "Suspend",
    terminate: "Terminate",
    
    // Wallet tab
    targetEmployee: "Target Employee Context",
    chooseEmployee: "-- Choose Employee to manage wallets --",
    onboardStatus: "Onboarding status",
    noWallets: "This employee doesn't have any wallets yet. Add one below!",
    spendable: "Spendable",
    held: "Held",
    createWallet: "Create Wallet",
    walletName: "Wallet Name",
    currency: "Currency",
    initialDeposit: "Initial Deposit",
    provisionWallet: "Provision Wallet",
    internalTransfer: "Internal Funds Transfer",
    sourceWallet: "Source Wallet",
    destWallet: "Destination Wallet",
    selectSource: "-- Select Source --",
    selectDest: "-- Select Destination --",
    amount: "Amount",
    idempotencyKey: "Idempotency Key",
    autoGen: "(Auto-generated)",
    description: "Description",
    executeTransfer: "Execute Transfer",
    credit: "Credit (Deposit / Bonus)",
    category: "Category",
    executeDeposit: "Execute Deposit",
    outboundWithdrawal: "Outbound Withdrawal (Pending Hold)",
    holdNotice: "Upon withdrawal submission, funds will be held in a frozen state on the wallet to prevent double-spending.",
    requestPayout: "Request Bank Payout",
    ledgerTitle: "Double-Entry Chronological Ledger",
    timestamp: "Timestamp",
    walletHolder: "Wallet & Holder",
    type: "Type",
    balanceAfter: "Balance After",
    
    // Payroll Tab
    simulateSync: "Simulate Employee Sync (Webhook)",
    syncDesc: "Triggers a push sync from the external HR system to onboard/modify employee records.",
    fireSync: "Fire Sync Employee Webhook",
    simulateRun: "Simulate Monthly Salary Run",
    runDesc: "Dispatches a salary run period. Employees will be credited their respective amounts via background queue workers.",
    salaryPeriod: "Salary Period",
    paymentsBatch: "Salary Deposits Batch",
    addLine: "Add Employee Line",
    dispatchBatch: "Dispatch Salary Payout Batch",
    
    // Bank Tab
    clearingHouse: "Clearing House Settlements",
    clearingDesc: "Transactions currently clearing with the partner bank. In our async model, funds remain locked until settled via callbacks.",
    clearingId: "Bank Clearing ID",
    statusCol: "Clearing Status",
    controls: "Settlement Controls",
    noWithdrawals: "No bank withdrawals processed yet. Request a withdrawal in the Wallet Desk!",
    successBtn: "Simulate Success",
    failedBtn: "Simulate Reject",
    settlementDone: "Settlement Complete"
  },
  ar: {
    title: "AetherWallet",
    subtitle: "المونوليث المعياري",
    authAs: "تم تسجيل الدخول بصفتك",
    overview: "لوحة التحكم",
    employees: "دليل الموظفين",
    wallets: "إدارة المحافظ",
    payroll: "محاكي الرواتب",
    bank: "التسويات البنكية",
    users: "المستخدمين والصلاحيات",
    systemHealth: "حالة النظام",
    apiStatus: "حالة الـ API",
    database: "قاعدة البيانات",
    environment: "البيئة التشغيلية",
    syncData: "مزامنة البيانات",
    apiUnreachable: "خادم الـ API غير متصل",
    logout: "تسجيل الخروج",
    
    // Overview tab
    activeEmployees: "الموظفون النشطون",
    provisionedWallets: "المحافظ النشطة",
    inflightWithdrawals: "السحوبات المعلقة",
    ledgerSize: "إجمالي العمليات",
    quickOps: "عمليات سريعة",
    salaryRunDesc: "إرسال دفعة رواتب شهرية للعمال والموظفين.",
    bankCallbackDesc: "تسوية مبالغ السحوبات المعلقة بنكياً.",
    transferDesc: "تحويل الأموال ديناميكياً بين محافظ الموظفين.",
    ledgerAuditLogs: "سجل التدقيق المالي",
    viewFullDesk: "عرض كافة الحركات",
    noLedger: "لا يوجد سجل حركات مالية بعد. قم بتشغيل دفعة رواتب أو إيداع أموال!",
    systemWallet: "محفظة النظام",
    
    // Employees tab
    addEmployee: "إضافة موظف جديد",
    firstName: "الاسم الأول",
    lastName: "اسم العائلة",
    emailAddress: "البريد الإلكتروني",
    externalPayrollId: "معرف الرواتب الخارجي",
    optional: "(اختياري)",
    onboardEmployee: "تسجيل الموظف",
    staffRoster: "قائمة الكادر الوظيفي",
    name: "الاسم",
    contact: "الاتصال",
    status: "الحالة",
    walletsCol: "المحافظ",
    actions: "الإجراءات",
    noEmployees: "لم يتم تسجيل أي موظف بعد. قم بتعبئة النموذج الجانبي!",
    payrollRef: "مرجع الرواتب",
    active: "نشط",
    suspended: "موقوف",
    terminated: "مفصول",
    suspend: "إيقاف",
    terminate: "فصل",
    
    // Wallet tab
    targetEmployee: "الموظف المستهدف الحالي",
    chooseEmployee: "-- اختر موظفاً لإدارة محافظه المالي --",
    onboardStatus: "حالة التوظيف",
    noWallets: "لا يمتلك هذا الموظف أي محافظ مالية بعد. أضف محفظة بالأسفل!",
    spendable: "المتاح للصرف",
    held: "المجمد معلقاً",
    createWallet: "إنشاء محفظة جديدة",
    walletName: "اسم المحفظة",
    currency: "العملة",
    initialDeposit: "المبلغ الافتتاحي",
    provisionWallet: "تفعيل المحفظة",
    internalTransfer: "تحويل أموال داخلي",
    sourceWallet: "المحفظة المرسلة",
    destWallet: "المحفظة المستلمة",
    selectSource: "-- اختر محفظة الإرسال --",
    selectDest: "-- اختر محفظة الاستلام --",
    amount: "المبلغ",
    idempotencyKey: "رمز تفادي التكرار",
    autoGen: "(توليد تلقائي)",
    description: "البيان / الوصف",
    executeTransfer: "إتمام التحويل",
    credit: "إيداع مالي (مكافأة / تعويض)",
    category: "التصنيف",
    executeDeposit: "إتمام الإيداع",
    outboundWithdrawal: "طلب سحب خارجي (تجميد فوري)",
    holdNotice: "عند طلب السحب، سيتم تجميد الأموال فوراً في محفظة الموظف لمنع الصرف المزدوج حتى تسوية البنك.",
    requestPayout: "إرسال طلب السحب للبنك",
    ledgerTitle: "سجل العمليات التاريخي مزدوج القيد",
    timestamp: "التوقيت الفعلي",
    walletHolder: "المحفظة وصاحبها",
    type: "النوع",
    balanceAfter: "الرصيد بعد الحركة",
    
    // Payroll Tab
    simulateSync: "محاكاة مزامنة الموظفين (Webhook)",
    syncDesc: "إرسال حدث مزامنة تلقائي من نظام شؤون الموظفين الخارجي لإضافة أو تعديل موظف.",
    fireSync: "إرسال حدث المزامنة",
    simulateRun: "محاكاة دفعة الرواتب الشهرية",
    runDesc: "إرسال رواتب الموظفين. ستتم معالجة كل حوالة بشكل غير متزامن عبر طوابير العمل في الخلفية (Background Queue Workers).",
    salaryPeriod: "الفترة المستهدفة",
    paymentsBatch: "قائمة رواتب الموظفين المجمعة",
    addLine: "إضافة سطر موظف جديد",
    dispatchBatch: "تشغيل دفعة الرواتب",
    
    // Bank Tab
    clearingHouse: "غرفة المقاصة والتسويات البنكية",
    clearingDesc: "الحوالات المعلقة حالياً لدى البنك. في النظام غير المتزامن، تظل الأموال مجمدة حتى تأكيد نجاح أو رفض المعاملة.",
    clearingId: "معرف التسوية البنكي",
    statusCol: "حالة التسوية",
    controls: "إدارة التسويات البنكية",
    noWithdrawals: "لا توجد عمليات سحب معلقة حالياً. قم بطلب سحب من نافذة إدارة المحافظ!",
    successBtn: "تأكيد نجاح السحب",
    failedBtn: "تأكيد رفض السحب",
    settlementDone: "اكتملت التسوية"
  }
};

interface AppContextType {
  locale: "en" | "ar";
  t: typeof TRANSLATIONS.en;
  toggleLanguage: () => void;
  themeMode: "light" | "dark";
  toggleThemeMode: () => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
  authToken: string | null;
  currentUser: any;
  handleLogin: (e: React.FormEvent, email: string, password: string) => Promise<boolean>;
  handleLogout: () => void;
  employees: any[];
  setEmployees: React.Dispatch<React.SetStateAction<any[]>>;
  transactions: any[];
  withdrawals: any[];
  systemUsers: any[];
  health: any;
  loading: boolean;
  actionLoading: boolean;
  setActionLoading: (loading: boolean) => void;
  errorMsg: string | null;
  setErrorMsg: (msg: string | null) => void;
  successMsg: string | null;
  setSuccessMsg: (msg: string | null) => void;
  showFeedback: (success: boolean, msg: string) => void;
  refreshAllData: (tokenOverride?: string) => Promise<void>;
  selectedEmployee: any;
  setSelectedEmployee: (emp: any) => void;
  activePayrollRunId: string | null;
  setActivePayrollRunId: (id: string | null) => void;
  payrollRunStatus: any;
  setPayrollRunStatus: (status: any) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [locale, setLocale] = useState<"en" | "ar">("ar");
  const t = TRANSLATIONS[locale];

  const [themeMode, setThemeMode] = useState<"light" | "dark">("light");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const [employees, setEmployees] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [systemUsers, setSystemUsers] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);

  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [activePayrollRunId, setActivePayrollRunId] = useState<string | null>(null);
  const [payrollRunStatus, setPayrollRunStatus] = useState<any>(null);

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const showFeedback = (success: boolean, msg: string) => {
    if (success) {
      setSuccessMsg(msg);
      setErrorMsg(null);
      setTimeout(() => setSuccessMsg(null), 5000);
    } else {
      setErrorMsg(msg);
      setSuccessMsg(null);
      setTimeout(() => setErrorMsg(null), 6000);
    }
  };

  const toggleLanguage = () => {
    const nextLocale = locale === "en" ? "ar" : "en";
    setLocale(nextLocale);
    localStorage.setItem("aether_locale", nextLocale);
  };

  const toggleThemeMode = () => {
    const nextTheme = themeMode === "light" ? "dark" : "light";
    setThemeMode(nextTheme);
    localStorage.setItem("aether_theme", nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("aether_token");
    localStorage.removeItem("aether_user");
    setAuthToken(null);
    setCurrentUser(null);
    setEmployees([]);
    setTransactions([]);
    setWithdrawals([]);
    setSystemUsers([]);
    setHealth(null);
  };

  const handleLogin = async (e: React.FormEvent, email: string, password: string): Promise<boolean> => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        localStorage.setItem("aether_token", data.data.token);
        localStorage.setItem("aether_user", JSON.stringify(data.data.user));
        setAuthToken(data.data.token);
        setCurrentUser(data.data.user);
        refreshAllData(data.data.token);
        return true;
      } else {
        showFeedback(false, data.message || "Invalid credentials.");
        return false;
      }
    } catch (err) {
      showFeedback(false, locale === 'ar' ? "فشل الاتصال بخادم الـ API." : "Connection failed to Laravel server.");
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  const refreshAllData = async (tokenOverride?: string) => {
    const activeToken = tokenOverride || authToken;
    if (!activeToken) return;

    setLoading(true);
    try {
      const headers = {
        "Authorization": `Bearer ${activeToken}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
      };

      const healthRes = await fetch(`${API_BASE}/health`).catch(() => null);
      if (healthRes) {
        const hData = await healthRes.json();
        setHealth(hData);
      } else {
        setHealth({ status: "DOWN", services: { database: { status: "unhealthy", error: "Connection lost." } } });
      }

      const empRes = await fetch(`${API_BASE}/employees`, { headers });
      if (empRes.ok) {
        const empData = await empRes.json();
        setEmployees(empData.data || []);
        if (selectedEmployee) {
          const updated = empData.data.find((e: any) => e.id === selectedEmployee.id);
          if (updated) setSelectedEmployee(updated);
        }
      } else if (empRes.status === 401) {
        handleLogout();
        return;
      }

      const txRes = await fetch(`${API_BASE}/transactions`, { headers });
      if (txRes.ok) {
        const txData = await txRes.json();
        setTransactions(txData.data || []);
      }

      const wdRes = await fetch(`${API_BASE}/withdrawals`, { headers });
      if (wdRes.ok) {
        const wdData = await wdRes.json();
        setWithdrawals(wdData.data || []);
      }

      const usersRes = await fetch(`${API_BASE}/users`, { headers });
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setSystemUsers(usersData.data || []);
      }
    } catch (err) {
      console.error("Failed fetching context data", err);
    } finally {
      setLoading(false);
    }
  };

  // Dynamically set dir and lang on document when locale changes
  useEffect(() => {
    if (typeof window !== "undefined") {
      document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
      document.documentElement.lang = locale;
    }
  }, [locale]);

  // Hydrate context from localStorage
  useEffect(() => {
    const savedToken = localStorage.getItem("aether_token");
    const savedUser = localStorage.getItem("aether_user");
    const savedLocale = localStorage.getItem("aether_locale") as "ar" | "en";
    const savedTheme = (localStorage.getItem("aether_theme") as "light" | "dark") || "light";
    
    if (savedToken && savedUser) {
      setAuthToken(savedToken);
      setCurrentUser(JSON.parse(savedUser));
    }
    if (savedLocale) {
      setLocale(savedLocale);
    } else {
      // Default to Arabic locale
      setLocale("ar");
    }
    if (savedTheme) {
      setThemeMode(savedTheme);
      if (savedTheme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }
  }, []);

  // Sync polling for active payroll batch status
  useEffect(() => {
    if (!activePayrollRunId || !authToken) return;

    const fetchStatus = async () => {
      try {
        const res = await fetch(`${API_BASE}/payroll/salary-runs/${activePayrollRunId}`, {
          headers: { 
            "Authorization": `Bearer ${authToken}`,
            "Accept": "application/json"
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.data) {
            setPayrollRunStatus(data.data);
            if (["completed", "partially_failed", "failed"].includes(data.data.status)) {
              setActivePayrollRunId(null);
            }
          }
        }
      } catch (err) {
        console.error("Failed fetching payroll progress status", err);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 2000);
    return () => clearInterval(interval);
  }, [activePayrollRunId, authToken]);

  // General trigger to sync everything when token updates
  useEffect(() => {
    if (authToken) {
      refreshAllData();
    }
  }, [authToken]);

  return (
    <AppContext.Provider
      value={{
        locale,
        t,
        toggleLanguage,
        themeMode,
        toggleThemeMode,
        isMobileMenuOpen,
        setIsMobileMenuOpen,
        authToken,
        currentUser,
        handleLogin,
        handleLogout,
        employees,
        setEmployees,
        transactions,
        withdrawals,
        systemUsers,
        health,
        loading,
        actionLoading,
        setActionLoading,
        errorMsg,
        setErrorMsg,
        successMsg,
        setSuccessMsg,
        showFeedback,
        refreshAllData,
        selectedEmployee,
        setSelectedEmployee,
        activePayrollRunId,
        setActivePayrollRunId,
        payrollRunStatus,
        setPayrollRunStatus,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};
