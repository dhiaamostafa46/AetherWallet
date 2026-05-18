"use client";

import React, { useState } from "react";
import { useApp, API_BASE } from "../context/AppContext";
import Dialog from "../components/ui/dialog";
import { 
  Users, 
  Wallet, 
  Building, 
  FileSpreadsheet, 
  Sparkles,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  Plus,
  TrendingDown,
  Activity,
  CheckCircle2,
  Inbox
} from "lucide-react";

export default function OverviewPage() {
  const { 
    locale, 
    t, 
    employees, 
    transactions, 
    withdrawals, 
    health,
    refreshAllData,
    showFeedback,
    actionLoading,
    setActionLoading
  } = useApp();

  const [selectedWd, setSelectedWd] = useState<any>(null);

  // 1. Metric Calculations
  const activeEmployeesCount = employees.filter(e => e.status === "active").length;
  
  // Total Wallets Balances (Sum of all spendable balances across all employee wallets)
  const totalWalletsBalance = employees.reduce((sum, emp) => {
    const empWalletsSum = (emp.wallets || []).reduce((wSum: number, w: any) => wSum + parseFloat(w.balance || 0), 0);
    return sum + empWalletsSum;
  }, 0);

  // Number of Pending Outbound Bank Withdrawals
  const pendingWithdrawalsCount = withdrawals.filter(w => w.status === "pending").length;

  // Last Payroll Cycle calculation (Salary transactions)
  const salaryTx = transactions.filter(t => t.category === "salary" || t.category === "payroll");
  const lastSalaryAmount = salaryTx.length > 0 ? salaryTx.reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0) : 0;

  const isRtl = locale === "ar";

  const handleSimulateCallbackFromModal = async (status: "success" | "failed") => {
    if (!selectedWd) return;
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE}/bank/callback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bank_transaction_id: selectedWd.bank_transaction_id,
          status: status,
          failure_reason: status === "failed" ? "Clearing House Reject" : null
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, isRtl ? `تمت تسوية الحوالة ${selectedWd.bank_transaction_id} بنجاح!` : `Payout ${selectedWd.bank_transaction_id} settled successfully!`);
        setSelectedWd(null);
        refreshAllData();
      } else {
        showFeedback(false, data.message || "Callback failed.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      
      {/* 1. HERO CARD ("نظرة عامة") - Perfectly replicates the gorgeous pink Sparkles header! */}
      <div className="glass-panel p-6 rounded-3xl bg-white border border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-6 shadow-[0_1px_3px_rgba(15,23,42,0.01)] relative overflow-hidden">
        <div className="flex items-start gap-4">
          <div className="p-3.5 rounded-2xl bg-rose-50 text-rose-500 shrink-0">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-black text-foreground flex items-center gap-1.5">
              <span>{isRtl ? "نظرة عامة" : "Overview Desk"}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1 font-semibold">
              {isRtl ? "مرحباً بك مجدداً. إليك ملخص ذكي لأداء أعمالك اليوم." : "Welcome back. Here is a diagnostic summary of your current finances."}
            </p>
          </div>
        </div>

        {/* Action Buttons: Red/Rose primary and white refresh button matching image! */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => refreshAllData()}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-black text-slate-600 shadow-sm transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isRtl ? "تحديث البيانات" : "Refresh Data"}</span>
          </button>

          <button 
            className="flex items-center gap-1.5 px-5 py-2.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-black shadow-lg shadow-rose-500/20 hover:shadow-rose-500/30 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? "عملية جديدة" : "New Entry"}</span>
          </button>
        </div>
      </div>

      {/* 2. METRIC GRID CARDS (4 Column layout matching image exactly!) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Card 1: Total Assets (Sales) */}
        <div className="glass-panel p-6 rounded-2xl bg-white border border-slate-100 flex flex-col justify-between h-40 shadow-[0_1px_2px_rgba(15,23,42,0.01)] hover:shadow-lg transition-all relative overflow-hidden">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] text-slate-500 font-black uppercase tracking-wider">
              {isRtl ? "إجمالي أرصدة المحافظ" : "Total Wallet Assets"}
            </h4>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-500">
              <Wallet className="w-4.5 h-4.5" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-black text-foreground font-mono leading-none">
              {totalWalletsBalance.toFixed(2)} $
            </h3>
            {/* Soft Green Tag matching image! */}
            <div className="mt-3 flex items-center gap-1 text-[10px] text-emerald-600 font-bold bg-emerald-50/60 px-2 py-0.5 rounded-full w-fit">
              <span>↗ 12%</span>
              <span className="opacity-80">{isRtl ? "مقارنة بالشهر السابق" : "vs last month"}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Total Salary Expenses (Purchases) */}
        <div className="glass-panel p-6 rounded-2xl bg-white border border-slate-100 flex flex-col justify-between h-40 shadow-[0_1px_2px_rgba(15,23,42,0.01)] hover:shadow-lg transition-all relative overflow-hidden">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] text-slate-500 font-black uppercase tracking-wider">
              {isRtl ? "إجمالي الرواتب المصروفة" : "Dispatched Payroll"}
            </h4>
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-500">
              <FileSpreadsheet className="w-4.5 h-4.5" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-black text-foreground font-mono leading-none">
              {lastSalaryAmount.toFixed(0)} $
            </h3>
            {/* Soft Red Tag matching image! */}
            <div className="mt-3 flex items-center gap-1 text-[10px] text-rose-600 font-bold bg-rose-50/60 px-2 py-0.5 rounded-full w-fit">
              <span>↘ 5%</span>
              <span className="opacity-80">{isRtl ? "مقارنة بالشهر السابق" : "vs last month"}</span>
            </div>
          </div>
        </div>

        {/* Card 3: Pending Settlements (Estimated Profit) */}
        <div className="glass-panel p-6 rounded-2xl bg-white border border-slate-100 flex flex-col justify-between h-40 shadow-[0_1px_2px_rgba(15,23,42,0.01)] hover:shadow-lg transition-all relative overflow-hidden">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] text-slate-500 font-black uppercase tracking-wider">
              {isRtl ? "السحوبات المعلقة" : "Pending Withdrawals"}
            </h4>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-500">
              <Building className="w-4.5 h-4.5" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-black text-foreground font-mono leading-none">
              {pendingWithdrawalsCount}
            </h3>
            {/* Soft Amber Tag matching image! */}
            <div className="mt-3 flex items-center gap-1 text-[10px] text-amber-600 font-bold bg-amber-50/60 px-2 py-0.5 rounded-full w-fit">
              <span>↗ 7%</span>
              <span className="opacity-80">{isRtl ? "مقارنة بالشهر السابق" : "vs last month"}</span>
            </div>
          </div>
        </div>

        {/* Card 4: Active Roster (Inventory Value) */}
        <div className="glass-panel p-6 rounded-2xl bg-white border border-slate-100 flex flex-col justify-between h-40 shadow-[0_1px_2px_rgba(15,23,42,0.01)] hover:shadow-lg transition-all relative overflow-hidden">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] text-slate-500 font-black uppercase tracking-wider">
              {isRtl ? "الموظفون النشطون" : "Active Roster"}
            </h4>
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-500">
              <Users className="w-4.5 h-4.5" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-black text-foreground font-mono leading-none">
              {activeEmployeesCount}
            </h3>
            {/* Soft Blue Tag matching image! */}
            <div className="mt-3 flex items-center gap-1 text-[10px] text-sky-600 font-bold bg-sky-50/60 px-2 py-0.5 rounded-full w-fit">
              <span>↗ 10%</span>
              <span className="opacity-80">{isRtl ? "مقارنة بالشهر السابق" : "vs last month"}</span>
            </div>
          </div>
        </div>

      </div>

      {/* 3. MIDDLE LAYOUT: MAIN GRAPHS SECTION (Matching image visual layout!) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Large sales revenue graph placeholder card matching image! */}
        <div className="lg:col-span-2 glass-panel p-6 rounded-3xl bg-white border border-slate-100 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.01)] relative">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-foreground flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-rose-500" />
                <span>{isRtl ? "تحليل إيرادات المعاملات" : "Transactional Revenue Analysis"}</span>
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold mt-1">
                {isRtl ? "تحليل المعاملات اليومية خلال آخر 30 يوماً" : "Daily transaction trends tracking over past 30 days"}
              </p>
            </div>
            
            <button className="px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl text-[10px] font-bold text-slate-500">
              {isRtl ? "آخر 30 يوم" : "Last 30 days"}
            </button>
          </div>

          {/* Clean Mockup Graph visualization! */}
          <div className="h-56 w-full bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 flex flex-col justify-center items-center relative overflow-hidden">
            {/* Elegant wavy lines background */}
            <div className="absolute inset-0 bg-radial-gradient from-transparent to-white/10 opacity-30 pointer-events-none" />
            <Activity className="w-8 h-8 text-rose-300 animate-pulse" />
            <span className="text-[10px] text-slate-400 font-bold mt-2">
              {isRtl ? "التمثيل البياني المخطط قيد المتابعة النشطة" : "Active chart analysis plotting..."}
            </span>
          </div>
        </div>

        {/* Weekly performance placeholder card matching image! */}
        <div className="glass-panel p-6 rounded-3xl bg-white border border-slate-100 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.01)]">
          <div>
            <h3 className="text-sm font-black text-foreground flex items-center gap-1.5">
              <TrendingDown className="w-4 h-4 text-emerald-500" />
              <span>{isRtl ? "أداء الأسبوع" : "Weekly Performance"}</span>
            </h3>
            <p className="text-[10px] text-slate-400 font-semibold mt-1">
              {isRtl ? "مقارنة المعاملات بآخر 7 أيام" : "Comparative transaction analysis last 7 days"}
            </p>
          </div>

          {/* Weekly graph outline */}
          <div className="h-56 w-full bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 flex flex-col justify-center items-center">
            <span className="text-[10px] text-slate-400 font-bold">
              {isRtl ? "مخطط الأداء الأسبوعي" : "Weekly metrics graph..."}
            </span>
          </div>
        </div>

      </div>

      {/* 4. BOTTOM TABLES: Double Column Layout with empty states exactly matching image! */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Right Card: Last pending withdrawals / Last transactions */}
        <div className="glass-panel p-6 rounded-3xl bg-white border border-slate-100 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.01)]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-sm font-black text-foreground flex items-center gap-1.5">
              <Building className="w-4.5 h-4.5 text-rose-500" />
              <span>{isRtl ? "آخر السحوبات المعلقة" : "Recent Pending Payouts"}</span>
            </h3>
            <button className="text-[10px] text-rose-500 hover:text-rose-600 font-bold transition-all flex items-center gap-1">
              <span>{isRtl ? "عرض المقاصة" : "View Clearing"}</span>
              <span>➔</span>
            </button>
          </div>

          {pendingWithdrawalsCount === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-400">
              <Inbox className="w-8 h-8 opacity-40 mb-2" />
              <span className="text-xs font-semibold">{isRtl ? "لا توجد بيانات متاحة" : "No records active"}</span>
            </div>
          ) : (
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-xs text-foreground text-right-dir">
                <thead className="text-[10px] text-slate-500 font-bold uppercase border-b border-slate-100">
                  <tr>
                    <th className="pb-3 text-start">{isRtl ? "الموظف" : "Employee"}</th>
                    <th className="pb-3 text-start">{isRtl ? "المبلغ" : "Amount"}</th>
                    <th className="pb-3 text-start">{isRtl ? "الحالة" : "Status"}</th>
                    <th className="pb-3 text-end">{isRtl ? "التحكم" : "Action"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-semibold">
                  {withdrawals.filter(w => w.status === "pending").slice(0, 3).map((wd) => (
                    <tr key={wd.id} className="hover:bg-slate-50/50">
                      <td className="py-3 text-start font-bold text-foreground">
                        {wd.wallet?.employee ? `${wd.wallet.employee.first_name} ${wd.wallet.employee.last_name}` : "System"}
                      </td>
                      <td className="py-3 text-start font-black text-rose-500 font-mono">
                        -{wd.amount} {wd.currency}
                      </td>
                      <td className="py-3 text-start">
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-50 text-amber-600 border border-amber-100 animate-pulse">
                          PENDING
                        </span>
                      </td>
                      <td className="py-3 text-end">
                        <button
                          onClick={() => setSelectedWd(wd)}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-black rounded-lg border border-rose-100 transition-all cursor-pointer"
                        >
                          {isRtl ? "تسوية" : "Clear"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Left Card: Inventory warnings / System Health notifications matching image empty states! */}
        <div className="glass-panel p-6 rounded-3xl bg-white border border-slate-100 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.01)]">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-sm font-black text-foreground flex items-center gap-1.5">
              <AlertTriangle className="w-4.5 h-4.5 text-amber-500" />
              <span>{isRtl ? "تنبيهات النظام والتسويات" : "System Node Warnings"}</span>
            </h3>
            <button className="text-[10px] text-slate-500 hover:text-slate-600 font-bold transition-all flex items-center gap-1">
              <span>{isRtl ? "إدارة التنبيهات" : "Manage Alerts"}</span>
              <span>➔</span>
            </button>
          </div>

          {/* Replicates the gorgeous green checkmark empty state matching mockup exactly! "كل شيء على ما يرام!" */}
          <div className="py-14 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center shadow-[0_4px_10px_rgba(16,185,129,0.1)]">
              <CheckCircle2 className="w-6 h-6 animate-bounce" />
            </div>
            <span className="text-xs font-black text-foreground">
              {isRtl ? "كل شيء على ما يرام!" : "Everything is running smoothly!"}
            </span>
            <p className="text-[10px] text-slate-400 font-bold">
              {isRtl ? "جميع خدمات قاعدة البيانات والرواتب والمقاصة البنكية متصلة ونشطة." : "All ledger sync, relational database, and clearing nodes are connected."}
            </p>
          </div>
        </div>

      </div>

      {/* 5. VIEW DETAILS MODAL FOR PENDING WITHDRAWALS */}
      {selectedWd && (
        <Dialog
          isOpen={selectedWd !== null}
          onClose={() => setSelectedWd(null)}
          title={isRtl ? 'تفاصيل السحب المعلق لدى المقاصة' : 'Outbound Clearing Details'}
          description={isRtl ? 'رمز تفادي التكرار والمحاكاة الفورية للربط البنكي' : 'Idempotency tracking and partner simulator callback triggers'}
        >
          <div className="space-y-4 text-xs text-slate-600">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 bg-slate-50">
                <span className="font-bold text-slate-500">{isRtl ? 'اسم موظف المستلم:' : 'Holder Employee:'}</span>
                <span className="font-bold text-foreground">{selectedWd.wallet?.employee?.first_name} {selectedWd.wallet?.employee?.last_name}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 bg-slate-50">
                <span className="font-bold text-slate-500">{isRtl ? 'المبلغ المطلوب سحبه:' : 'Outbound Payout:'}</span>
                <span className="font-black text-rose-500 font-mono">-{selectedWd.amount} {selectedWd.currency}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 bg-slate-50">
                <span className="font-bold text-slate-500">{isRtl ? 'معرف التسوية البنكي:' : 'Bank Clearing ID:'}</span>
                <span className="font-bold font-mono text-[10px] text-indigo-600">{selectedWd.bank_transaction_id}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 bg-slate-50">
                <span className="font-bold text-slate-500">{isRtl ? 'رمز تفادي التكرار (Idempotency):' : 'Idempotency Key:'}</span>
                <span className="font-bold font-mono text-[9px] text-foreground">{selectedWd.idempotency_key}</span>
              </div>
            </div>

            {/* Simulation controls */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <h4 className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{isRtl ? 'محاكاة ردود فعل البنك المباشرة' : 'Clear Payout Simulation Callback'}</h4>
              <div className="grid grid-cols-2 gap-3">
                <button
                  disabled={actionLoading}
                  onClick={() => handleSimulateCallbackFromModal("success")}
                  className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{isRtl ? 'تسوية ناجحة' : 'Confirm Success'}</span>
                </button>
                <button
                  disabled={actionLoading}
                  onClick={() => handleSimulateCallbackFromModal("failed")}
                  className="w-full py-2.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{isRtl ? 'تسوية مرفوضة' : 'Simulate Reject'}</span>
                </button>
              </div>
            </div>

          </div>
        </Dialog>
      )}

    </div>
  );
}
