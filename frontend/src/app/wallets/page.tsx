"use client";

import React, { useState } from "react";
import { useApp, API_BASE } from "../../context/AppContext";
import Dialog from "../../components/ui/dialog";
import { 
  Wallet as WalletIcon, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Plus, 
  Send, 
  Coins, 
  ArrowRightLeft, 
  Info,
  History,
  Building,
  DollarSign,
  Printer,
  Download
} from "lucide-react";

export default function WalletsPage() {
  const { 
    locale, 
    t, 
    employees, 
    authToken, 
    refreshAllData, 
    showFeedback, 
    selectedEmployee,
    setSelectedEmployee,
    actionLoading, 
    setActionLoading 
  } = useApp();

  // Dialog State triggers
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreditDebitOpen, setIsCreditDebitOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);

  // Forms state
  const [walletForm, setWalletForm] = useState({
    name: "",
    currency: "USD",
    initial_deposit: "0"
  });

  const [creditForm, setCreditForm] = useState({
    type: "credit", // credit, debit, or withdrawal
    amount: "",
    category: "bonus",
    description: "",
    idempotency_key: ""
  });

  const [transferForm, setTransferForm] = useState({
    source_wallet_id: "",
    destination_wallet_id: "",
    amount: "",
    description: ""
  });

  const isRtl = locale === "ar";
  const activeWallets = selectedEmployee?.wallets || [];

  const handleCreateWalletSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) return;
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE}/wallets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`
        },
        body: JSON.stringify({
          employee_id: selectedEmployee.id,
          ...walletForm
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, isRtl ? `تم فتح محفظة ${walletForm.name} بنجاح.` : `Wallet ${walletForm.name} provisioned successfully!`);
        setWalletForm({ name: "", currency: "USD", initial_deposit: "0" });
        setIsCreateOpen(false);
        refreshAllData();
      } else {
        showFeedback(false, data.message || "Failed to create wallet.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreditDebitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeWalletId = activeWallets[0]?.id;
    if (!activeWalletId) {
      showFeedback(false, isRtl ? "الموظف لا يمتلك أي محفظة حالياً." : "No wallets active for employee.");
      return;
    }
    setActionLoading(true);

    if (creditForm.type === "withdrawal") {
      // Outbound withdrawal
      try {
        const res = await fetch(`${API_BASE}/withdrawals`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${authToken}`
          },
          body: JSON.stringify({
            wallet_id: activeWalletId,
            amount: parseFloat(creditForm.amount),
            idempotency_key: creditForm.idempotency_key || `wd_${Date.now()}`
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showFeedback(true, isRtl ? "تم قيد طلب السحب البنكي وتجميد المبلغ بنجاح!" : "Outbound payout submitted. Funds held in frozen state.");
          setCreditForm({ type: "credit", amount: "", category: "bonus", description: "", idempotency_key: "" });
          setIsCreditDebitOpen(false);
          refreshAllData();
        } else {
          showFeedback(false, data.message || "Withdrawal request failed.");
        }
      } catch (err) {
        showFeedback(false, "Connection error.");
      } finally {
        setActionLoading(false);
      }
    } else {
      // Inbound credit / debit
      const endpoint = creditForm.type === "credit" ? "credit" : "debit";
      try {
        const res = await fetch(`${API_BASE}/wallets/${activeWalletId}/${endpoint}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${authToken}`
          },
          body: JSON.stringify({
            amount: parseFloat(creditForm.amount),
            category: creditForm.category,
            description: creditForm.description,
            idempotency_key: creditForm.idempotency_key || `manual_${Date.now()}`
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showFeedback(true, isRtl ? "تمت العملية المالية وتوثيقها لحظياً بنجاح!" : "Ledger updated successfully via double-entry system.");
          setCreditForm({ type: "credit", amount: "", category: "bonus", description: "", idempotency_key: "" });
          setIsCreditDebitOpen(false);
          refreshAllData();
        } else {
          showFeedback(false, data.message || "Ledger entry rejected.");
        }
      } catch (err) {
        showFeedback(false, "Connection error.");
      } finally {
        setActionLoading(false);
      }
    }
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE}/wallets/transfer`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`
        },
        body: JSON.stringify({
          source_wallet_id: transferForm.source_wallet_id,
          destination_wallet_id: transferForm.destination_wallet_id,
          amount: parseFloat(transferForm.amount),
          description: transferForm.description,
          idempotency_key: `trans_${Date.now()}`
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, isRtl ? "تم تحويل الأموال بنجاح وخصمها لحظياً." : "Internal funds transfer succeeded!");
        setTransferForm({ source_wallet_id: "", destination_wallet_id: "", amount: "", description: "" });
        setIsTransferOpen(false);
        refreshAllData();
      } else {
        showFeedback(false, data.message || "Transfer rejected.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownloadCSV = () => {
    if (!selectedEmployee || activeWallets.length === 0) return;
    const headers = isRtl
      ? ["معرف المحفظة", "اسم المحفظة", "العملة", "الرصيد الدفتري", "الرصيد المجمد", "الرصيد المتاح", "تاريخ الإنشاء"]
      : ["Wallet ID", "Wallet Name", "Currency", "Book Balance", "Frozen Balance", "Available Balance", "Created At"];

    const rows = activeWallets.map((w: any) => [
      w.id,
      w.name,
      w.currency,
      w.balance,
      w.frozen_balance,
      w.balance - w.frozen_balance,
      w.created_at || ""
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((e: any[]) => e.map((val: any) => `"${val.toString().replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `wallets_${selectedEmployee.first_name}_${selectedEmployee.last_name}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* 1. TOP HEADER ROW AND QUICK CREATE ACTIONS */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-foreground">
            {isRtl ? "إدارة المحافظ والعمليات Ledger" : "Ledger & Wallet Desk"}
          </h2>
          <p className="text-[10px] text-slate-400 font-bold mt-1">
            {isRtl ? "إشراف مالي كامل وتوثيق مزدوج القيد لرواتب ومحافظ الموظفين" : "Double-entry bookkeeping audit dashboard for employee wallets"}
          </p>
        </div>

        {/* Create/Edit action triggers inside Radix Dialogs! */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Print Button */}
          <button
            onClick={handlePrint}
            className="flex items-center justify-center p-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-xs transition-all cursor-pointer text-slate-400 hover:text-foreground"
            title={isRtl ? "طباعة التقارير" : "Print Reports"}
          >
            <Printer className="w-4 h-4" />
          </button>
          
          {/* Download Button */}
          <button
            disabled={!selectedEmployee || activeWallets.length === 0}
            onClick={handleDownloadCSV}
            className="flex items-center justify-center p-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-xs transition-all disabled:opacity-40 disabled:pointer-events-none cursor-pointer text-slate-400 hover:text-foreground"
            title={isRtl ? "تحميل كـ Excel / CSV" : "Download as Excel / CSV"}
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            disabled={!selectedEmployee}
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-700 disabled:opacity-40 disabled:pointer-events-none shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-primary" />
            <span>{isRtl ? "فتح محفظة" : "Provision Wallet"}</span>
          </button>
          
          <button
            disabled={!selectedEmployee || activeWallets.length === 0}
            onClick={() => setIsCreditDebitOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-700 disabled:opacity-40 disabled:pointer-events-none shadow-xs transition-all cursor-pointer"
          >
            <Coins className="w-3.5 h-3.5 text-emerald-500" />
            <span>{isRtl ? "إيداع وسحب مباشر" : "Credit / Debit"}</span>
          </button>

          <button
            disabled={!selectedEmployee || activeWallets.length < 2}
            onClick={() => {
              // Pre-fill source wallet
              if (activeWallets.length > 0) {
                setTransferForm({
                  ...transferForm,
                  source_wallet_id: activeWallets[0].id.toString(),
                  destination_wallet_id: activeWallets[1]?.id.toString() || ""
                });
              }
              setIsTransferOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-700 disabled:opacity-40 disabled:pointer-events-none shadow-xs transition-all cursor-pointer"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-500" />
            <span>{isRtl ? "تحويل أموال داخلي" : "Internal Transfer"}</span>
          </button>
        </div>
      </div>

      {/* 2. TARGET EMPLOYEE SELECTOR (Linear Slate Design) */}
      <div className="glass-panel p-6 rounded-3xl bg-white border border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.01)]">
        <label className="text-[10px] text-slate-400 font-bold block mb-2 uppercase tracking-wider">
          {isRtl ? "تحديد الموظف لإدارة الأرصدة والمحافظ" : "Select Target Employee Workspace"}
        </label>
        <select
          value={selectedEmployee?.id || ""}
          onChange={(e) => {
            const found = employees.find(emp => emp.id.toString() === e.target.value);
            setSelectedEmployee(found || null);
          }}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 font-bold shadow-xs cursor-pointer"
        >
          <option value="">{t.chooseEmployee}</option>
          {employees.map(emp => (
            <option key={emp.id} value={emp.id}>
              {emp.first_name} {emp.last_name} ({emp.email} — {emp.external_payroll_id || `EMP-${emp.id}`})
            </option>
          ))}
        </select>
      </div>

      {/* 3. GRID OF WALLETS FOR SELECTED EMPLOYEE */}
      {selectedEmployee && (
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-3xl bg-white border border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.01)]">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-4">
              <WalletIcon className="w-4 h-4 text-indigo-500" />
              <span>{isRtl ? "المحافظ الاستثمارية والجارية النشطة" : "Active Ledger Wallets"}</span>
            </h3>

            {activeWallets.length === 0 ? (
              <div className="py-12 text-center text-slate-400 italic font-bold border border-dashed border-slate-100 rounded-2xl text-xs">
                {isRtl ? "الموظف لا يمتلك أي محفظة حالياً. اضغط على 'فتح محفظة' بالرأس العلوي للإنشاء!" : "No active wallets provisioned. Click 'Provision Wallet' at the top to create one!"}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeWallets.map((w: any) => (
                  <div key={w.id} className="relative p-5 rounded-2xl border border-slate-100 bg-slate-50/20 overflow-hidden shadow-xs hover:border-primary/20 transition-all">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-black text-foreground">{w.name}</span>
                      <span className="text-[10px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">{w.currency}</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                      <div>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">{t.spendable}</p>
                        <h4 className="text-base font-black text-emerald-500 font-mono mt-1">
                          {parseFloat(w.balance).toFixed(2)} {w.currency}
                        </h4>
                      </div>
                      <div>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">{t.held}</p>
                        <h4 className="text-base font-black text-amber-500 font-mono mt-1">
                          {parseFloat(w.frozen_balance || 0).toFixed(2)} {w.currency}
                        </h4>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. RADIX UI DIALOG MODALS FOR ALL CREATE/EDIT ACTIONS (Zero page refresh!) */}
      {/* ========================================================================= */}

      {/* A. Create Wallet Modal */}
      {isCreateOpen && (
        <Dialog
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          title={isRtl ? "فتح محفظة استثمارية/جارية جديدة" : "Onboard New Employee Wallet"}
          description={isRtl ? "إنشاء محفظة تابعة للموظف لربط الحركات المالية والرواتب المزدوجة" : "Provision a new functional ledger currency partition for the active record"}
          showCloseButton={false}
        >
          <form onSubmit={handleCreateWalletSubmit} className="space-y-4 pt-2 text-right-dir">
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{t.walletName}</label>
              <input 
                type="text" 
                required
                value={walletForm.name}
                onChange={(e) => setWalletForm({ ...walletForm, name: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 font-bold"
                placeholder={isRtl ? "محفظة الرواتب" : "Salary Wallet"}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold block">{t.currency}</label>
                <select 
                  value={walletForm.currency}
                  onChange={(e) => setWalletForm({ ...walletForm, currency: e.target.value })}
                  className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none font-bold"
                >
                  <option value="USD">USD ($)</option>
                  <option value="SAR">SAR (ر.س)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold block">{t.initialDeposit}</label>
                <input 
                  type="number" 
                  required
                  value={walletForm.initial_deposit}
                  onChange={(e) => setWalletForm({ ...walletForm, initial_deposit: e.target.value })}
                  className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none font-mono font-bold"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <button 
                type="button" 
                onClick={() => setIsCreateOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50"
              >
                {isRtl ? "إلغاء" : "Cancel"}
              </button>
              <button 
                type="submit" 
                disabled={actionLoading}
                className="px-5 py-2 bg-primary hover:bg-primary/95 text-white rounded-xl text-xs font-black shadow-md"
              >
                {t.provisionWallet}
              </button>
            </div>
          </form>
        </Dialog>
      )}

      {/* B. Credit / Debit Modal */}
      {isCreditDebitOpen && (
        <Dialog
          isOpen={isCreditDebitOpen}
          onClose={() => setIsCreditDebitOpen(false)}
          title={isRtl ? "تنفيذ عملية إيداع / سحب مالي مباشر" : "Manual Ledger Credit / Debit Entry"}
          description={isRtl ? "إدخال معاملة مالية يدوية وتوثيق القيد المزدوج في دفتر اليومية" : "Write a direct transactional event in the double-entry accounting book"}
          showCloseButton={false}
        >
          <form onSubmit={handleCreditDebitSubmit} className="space-y-4 pt-2 text-right-dir">
            
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{t.type}</label>
              <select
                value={creditForm.type}
                onChange={(e) => setCreditForm({ ...creditForm, type: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none font-bold"
              >
                <option value="credit">{isRtl ? "إيداع مالي (Credit)" : "Deposit Credit"}</option>
                <option value="debit">{isRtl ? "سحب فوري مباشر (Debit)" : "Direct Debit"}</option>
                <option value="withdrawal">{isRtl ? "سحب بنكي خارجي (Pending Outbound)" : "Outbound Payout Request"}</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold block">{t.amount}</label>
                <input 
                  type="number" 
                  required
                  value={creditForm.amount}
                  onChange={(e) => setCreditForm({ ...creditForm, amount: e.target.value })}
                  className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none font-mono font-bold"
                  placeholder="100"
                />
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold block">{t.category}</label>
                <select
                  value={creditForm.category}
                  disabled={creditForm.type === 'withdrawal'}
                  onChange={(e) => setCreditForm({ ...creditForm, category: e.target.value })}
                  className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none font-bold"
                >
                  <option value="bonus">{isRtl ? "مكافأة" : "Bonus"}</option>
                  <option value="salary">{isRtl ? "راتب" : "Salary"}</option>
                  <option value="deduction">{isRtl ? "خصم إداري" : "Deduction"}</option>
                  <option value="refund">{isRtl ? "تسوية مستحقات" : "Refund"}</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{t.description}</label>
              <input 
                type="text" 
                value={creditForm.description}
                onChange={(e) => setCreditForm({ ...creditForm, description: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none font-bold"
                placeholder={isRtl ? "مكافأة أداء العمل الإضافي" : "Extra performance bonus..."}
              />
            </div>

            {creditForm.type === "withdrawal" && (
              <div className="bg-amber-500/10 p-3 border border-amber-500/20 text-amber-600 rounded-xl flex gap-1.5 text-[9px] leading-relaxed">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>{t.holdNotice}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <button 
                type="button" 
                onClick={() => setIsCreditDebitOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50"
              >
                {isRtl ? "إلغاء" : "Cancel"}
              </button>
              <button 
                type="submit" 
                disabled={actionLoading}
                className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black shadow-md animate-in"
              >
                {creditForm.type === "withdrawal" ? t.requestPayout : t.executeDeposit}
              </button>
            </div>
          </form>
        </Dialog>
      )}

      {/* C. Internal Transfer Modal */}
      {isTransferOpen && (
        <Dialog
          isOpen={isTransferOpen}
          onClose={() => setIsTransferOpen(false)}
          title={isRtl ? "تحويل أموال داخلي بين محفظتين" : "Internal Wallet-to-Wallet Transfer"}
          description={isRtl ? "تحويل آمن وبنفس العملة لتسوية الحسابات الداخلية للموظف" : "Same-currency ledger-backed funds movement"}
          showCloseButton={false}
        >
          <form onSubmit={handleTransferSubmit} className="space-y-4 pt-2 text-right-dir">
            
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{isRtl ? 'المحفظة المرسِلة' : 'Source Wallet'}</label>
              <select
                value={transferForm.source_wallet_id}
                onChange={(e) => setTransferForm({ ...transferForm, source_wallet_id: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none font-bold"
              >
                <option value="">{t.selectSource}</option>
                {activeWallets.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name} ({w.balance} {w.currency})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{isRtl ? 'المحفظة المستلِمة' : 'Destination Wallet'}</label>
              <select
                value={transferForm.destination_wallet_id}
                onChange={(e) => setTransferForm({ ...transferForm, destination_wallet_id: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none font-bold"
              >
                <option value="">{t.selectDest}</option>
                {activeWallets.map((w: any) => (
                  <option key={w.id} value={w.id}>{w.name} ({w.balance} {w.currency})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{t.amount}</label>
              <input 
                type="number" 
                required
                value={transferForm.amount}
                onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none font-mono font-bold"
                placeholder="50"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{t.description}</label>
              <input 
                type="text" 
                value={transferForm.description}
                onChange={(e) => setTransferForm({ ...transferForm, description: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none font-bold"
                placeholder={isRtl ? "تحويل إلى محفظة الادخار" : "Savings transfer..."}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <button 
                type="button" 
                onClick={() => setIsTransferOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50"
              >
                {isRtl ? "إلغاء" : "Cancel"}
              </button>
              <button 
                type="submit" 
                disabled={actionLoading}
                className="px-5 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-black shadow-md"
              >
                {t.executeTransfer}
              </button>
            </div>
          </form>
        </Dialog>
      )}

    </div>
  );
}
