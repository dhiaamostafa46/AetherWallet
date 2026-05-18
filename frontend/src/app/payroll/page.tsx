"use client";

import React, { useState } from "react";
import { useApp, API_BASE } from "../../context/AppContext";
import { 
  FileSpreadsheet, 
  Send, 
  Activity, 
  Plus, 
  Trash2, 
  ShieldAlert, 
  CheckCircle2, 
  XCircle 
} from "lucide-react";

export default function PayrollPage() {
  const { 
    locale, 
    t, 
    employees, 
    authToken, 
    refreshAllData, 
    showFeedback, 
    actionLoading, 
    setActionLoading,
    activePayrollRunId,
    setActivePayrollRunId,
    payrollRunStatus,
    setPayrollRunStatus
  } = useApp();

  // Employee Sync Webhook Form
  const [syncForm, setSyncForm] = useState({
    first_name: "Simulated",
    last_name: "Sync User",
    email: "sync.user@example.com",
    phone: "+966509998877",
    external_payroll_id: "EXT_SYNC_99",
    status: "active"
  });

  // Salary Period
  const [salaryPeriod, setSalaryPeriod] = useState("2026-05");

  // Batch payouts rows
  const [payoutLines, setPayoutLines] = useState<any[]>([
    { employee_id: "1", amount: "500", currency: "USD" }
  ]);

  const handleFireSyncWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE}/payroll/employees`, {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`
        },
        body: JSON.stringify(syncForm)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, locale === 'ar' ? `تم تشغيل حدث المزامنة للموظف ${syncForm.first_name} بنجاح!` : `HR Webhook sync processed!`);
        refreshAllData();
      } else {
        showFeedback(false, data.message || "Failed to trigger HR sync.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddPayoutLine = () => {
    setPayoutLines([...payoutLines, { employee_id: employees[0]?.id.toString() || "1", amount: "500", currency: "USD" }]);
  };

  const handleRemovePayoutLine = (idx: number) => {
    const updated = [...payoutLines];
    updated.splice(idx, 1);
    setPayoutLines(updated);
  };

  const handleUpdatePayoutLine = (idx: number, field: string, val: string) => {
    const updated = [...payoutLines];
    updated[idx][field] = val;
    setPayoutLines(updated);
  };

  const handleDispatchSalaryRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg(null);
    try {
      const formattedLines = payoutLines.map(line => ({
        external_payroll_id: employees.find(emp => emp.id.toString() === line.employee_id)?.external_payroll_id || `EMP_${line.employee_id}`,
        amount: parseFloat(line.amount),
        currency: line.currency
      }));

      // Generate a unique payroll run ID for tracking and idempotency
      const runId = "RUN_" + Date.now();

      const res = await fetch(`${API_BASE}/payroll/salary-runs`, {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`
        },
        body: JSON.stringify({
          payroll_run_id: runId,
          period: salaryPeriod,
          payments: formattedLines
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, locale === 'ar' ? `بدأت معالجة دفعة رواتب الفترة ${salaryPeriod} بنجاح!` : `Salary batch dispatched successfully!`);
        setActivePayrollRunId(runId);
        setPayrollRunStatus({
          id: runId,
          status: "queued",
          total_jobs: formattedLines.length,
          processed_jobs: 0,
          successful_jobs: 0,
          failed_jobs: 0,
          errors: []
        });
      } else {
        showFeedback(false, data.message || "Salary Run execution failed.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  // Compute progress bar percentage
  const total = payrollRunStatus?.total_jobs || 1;
  const processed = (payrollRunStatus?.successful_jobs || 0) + (payrollRunStatus?.failed_jobs || 0);
  const progressPercent = Math.min(Math.round((processed / total) * 100), 100);

  const setErrorMsg = (msg: string | null) => {};

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-200">
      {/* Webhook & Simulators panel */}
      <div className="space-y-8">
        {/* Sync webhook */}
        <div className="glass-panel p-6 rounded-2xl space-y-4 border border-primary/5">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
            <Send className="w-4 h-4 text-indigo-500" />
            {t.simulateSync}
          </h3>
          <p className="text-xs text-muted-foreground">{t.syncDesc}</p>

          <form onSubmit={handleFireSyncWebhook} className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-semibold block">{t.firstName}</label>
                <input 
                  type="text" 
                  value={syncForm.first_name}
                  onChange={(e) => setSyncForm({ ...syncForm, first_name: e.target.value })}
                  className="w-full bg-card border border-input rounded-xl px-3 py-1.5 text-xs text-foreground focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-semibold block">{t.lastName}</label>
                <input 
                  type="text" 
                  value={syncForm.last_name}
                  onChange={(e) => setSyncForm({ ...syncForm, last_name: e.target.value })}
                  className="w-full bg-card border border-input rounded-xl px-3 py-1.5 text-xs text-foreground focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-500 font-semibold block">{t.emailAddress}</label>
              <input 
                type="email" 
                value={syncForm.email}
                onChange={(e) => setSyncForm({ ...syncForm, email: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-3 py-1.5 text-xs text-foreground focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-semibold block">{t.externalPayrollId}</label>
                <input 
                  type="text" 
                  value={syncForm.external_payroll_id}
                  onChange={(e) => setSyncForm({ ...syncForm, external_payroll_id: e.target.value })}
                  className="w-full bg-card border border-input rounded-xl px-3 py-1.5 text-xs text-foreground focus:outline-none font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-semibold block">{t.statusCol}</label>
                <select
                  value={syncForm.status}
                  onChange={(e) => setSyncForm({ ...syncForm, status: e.target.value })}
                  className="w-full bg-card border border-input rounded-xl px-3 py-1.5 text-xs text-foreground focus:outline-none"
                >
                  <option value="active">{t.active}</option>
                  <option value="suspended">{t.suspended}</option>
                </select>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={actionLoading}
              className="w-full glow-btn bg-indigo-500 hover:bg-indigo-600 text-white font-bold py-2 rounded-xl text-xs transition-all shadow-md mt-2"
            >
              {t.fireSync}
            </button>
          </form>
        </div>
      </div>

      {/* Main salary run console */}
      <div className="lg:col-span-2 space-y-8">
        {/* Real-time progress status card */}
        {payrollRunStatus && (
          <div className="glass-panel p-6 rounded-2xl space-y-4 border border-primary/20 relative overflow-hidden bg-primary/5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary animate-pulse" />
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">
                  {locale === 'ar' ? 'مراقب معالجة الرواتب اللحظي' : 'Real-Time Payroll Dispatch Status'}
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">ID: {payrollRunStatus.id}</span>
            </div>

            {/* Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div className="bg-card border border-border p-3 rounded-xl">
                <p className="text-[10px] text-slate-500 font-semibold">{locale === 'ar' ? 'إجمالي الحوالات' : 'Total Jobs'}</p>
                <h4 className="text-lg font-black text-foreground mt-0.5">{payrollRunStatus.total_jobs}</h4>
              </div>
              <div className="bg-card border border-border p-3 rounded-xl">
                <p className="text-[10px] text-slate-500 font-semibold">{locale === 'ar' ? 'قيد المعالجة' : 'Pending'}</p>
                <h4 className="text-lg font-black text-indigo-500 mt-0.5">
                  {total - processed}
                </h4>
              </div>
              <div className="bg-card border border-border p-3 rounded-xl">
                <p className="text-[10px] text-slate-500 font-semibold">{locale === 'ar' ? 'الناجحة' : 'Successful'}</p>
                <h4 className="text-lg font-black text-emerald-500 mt-0.5">{payrollRunStatus.successful_jobs}</h4>
              </div>
              <div className="bg-card border border-border p-3 rounded-xl">
                <p className="text-[10px] text-slate-500 font-semibold">{locale === 'ar' ? 'الفاشلة' : 'Failed'}</p>
                <h4 className="text-lg font-black text-rose-500 mt-0.5">{payrollRunStatus.failed_jobs}</h4>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>{locale === 'ar' ? 'مؤشر تقدم الصرف' : 'Process Progress'}</span>
                <span>{progressPercent}%</span>
              </div>
              <div className="w-full bg-slate-200/50 rounded-full h-3.5 overflow-hidden p-0.5 border border-border">
                <div 
                  className="bg-gradient-to-r from-primary to-indigo-500 h-full rounded-full transition-all duration-300 shadow-md shadow-primary/20"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Status Badge */}
            <div className="flex items-center gap-2 pt-2 text-xs">
              <span className="text-slate-500">{locale === 'ar' ? 'حالة الدفعة:' : 'Batch Status:'}</span>
              <span className={`px-2.5 py-1 rounded-full font-bold uppercase text-[9px] ${
                payrollRunStatus.status === 'completed' ? 'bg-green-500/10 text-green-500' :
                payrollRunStatus.status === 'partially_failed' ? 'bg-amber-500/10 text-amber-500' :
                payrollRunStatus.status === 'failed' ? 'bg-red-500/10 text-red-500' :
                'bg-indigo-500/10 text-indigo-500 animate-pulse'
              }`}>
                {payrollRunStatus.status === 'completed' && (locale === 'ar' ? 'اكتمل بنجاح ✅' : 'Completed ✅')}
                {payrollRunStatus.status === 'partially_failed' && (locale === 'ar' ? 'اكتمل بأخطاء ⚠️' : 'Completed with Errors ⚠️')}
                {payrollRunStatus.status === 'failed' && (locale === 'ar' ? 'فشل بالكامل ❌' : 'Failed ❌')}
                {payrollRunStatus.status === 'processing' && (locale === 'ar' ? 'جاري المعالجة ⏳' : 'Processing ⏳')}
                {payrollRunStatus.status === 'queued' && (locale === 'ar' ? 'في الانتظار 💤' : 'Queued 💤')}
              </span>
            </div>

            {/* Detailed Errors Report */}
            {payrollRunStatus.errors && payrollRunStatus.errors.length > 0 && (
              <div className="space-y-2 pt-4">
                <h4 className="text-sm font-bold text-red-500 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" />
                  {locale === 'ar' ? 'تقرير أخطاء وفشل صرف الرواتب' : 'Salary Dispatch Failures Audit Report'}
                </h4>
                <div className="bg-red-500/5 rounded-xl border border-red-500/15 overflow-hidden">
                  <div className="max-h-[220px] overflow-y-auto custom-scrollbar">
                    <table className="w-full text-xs text-muted-foreground border-collapse text-right-dir">
                      <thead>
                        <tr className="bg-red-500/10 text-red-500 font-bold border-b border-red-500/10">
                          <th className="px-4 py-2 text-start">{locale === 'ar' ? 'الموظف / المعرف' : 'Employee ID'}</th>
                          <th className="px-4 py-2 text-start">{locale === 'ar' ? 'العملة والمبلغ' : 'Amount'}</th>
                          <th className="px-4 py-2 text-start">{locale === 'ar' ? 'سبب الفشل والرفض المالي' : 'Rejection / Failure Reason'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payrollRunStatus.errors.map((err: any, idx: number) => (
                          <tr key={idx} className="border-b border-red-500/5 hover:bg-red-500/10 transition-colors">
                            <td className="px-4 py-2.5 font-semibold text-foreground text-start">{err.employee_id || err.external_payroll_id || 'N/A'}</td>
                            <td className="px-4 py-2.5 font-bold text-foreground text-start">{err.amount} {err.currency}</td>
                            <td className="px-4 py-2.5 text-red-500 text-start">{err.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Salary Run form dispatch */}
        <div className="glass-panel p-6 rounded-2xl space-y-4">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-primary" />
            {t.simulateRun}
          </h3>
          <p className="text-xs text-muted-foreground">{t.runDesc}</p>

          <form onSubmit={handleDispatchSalaryRun} className="space-y-4 pt-2">
            <div className="space-y-1.5 max-w-xs">
              <label className="text-[10px] text-slate-500 font-semibold block">{t.salaryPeriod}</label>
              <input 
                type="text" 
                required
                value={salaryPeriod}
                onChange={(e) => setSalaryPeriod(e.target.value)}
                className="w-full bg-card border border-input rounded-xl px-3.5 py-2 text-xs text-foreground focus:outline-none font-mono font-bold"
                placeholder="2026-05"
              />
            </div>

            {/* Editable payments list */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">{t.paymentsBatch}</span>
                <button
                  type="button"
                  onClick={handleAddPayoutLine}
                  className="flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold bg-primary/10 hover:bg-primary/20 text-primary rounded-lg transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.addLine}
                </button>
              </div>

              <div className="space-y-2 max-h-[220px] overflow-y-auto custom-scrollbar border border-border/60 p-2 rounded-xl bg-muted/20">
                {payoutLines.map((line, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-card p-2.5 border border-border rounded-xl">
                    <div className="flex-1">
                      <select
                        value={line.employee_id}
                        onChange={(e) => handleUpdatePayoutLine(idx, "employee_id", e.target.value)}
                        className="w-full bg-transparent text-[11px] font-bold text-foreground focus:outline-none"
                      >
                        {employees.map(emp => (
                          <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="w-24">
                      <input 
                        type="number" 
                        required
                        value={line.amount}
                        onChange={(e) => handleUpdatePayoutLine(idx, "amount", e.target.value)}
                        className="w-full bg-transparent text-[11px] font-bold text-foreground focus:outline-none font-mono"
                        placeholder="Amount"
                      />
                    </div>

                    <div className="w-16">
                      <select
                        value={line.currency}
                        onChange={(e) => handleUpdatePayoutLine(idx, "currency", e.target.value)}
                        className="w-full bg-transparent text-[11px] font-bold text-foreground focus:outline-none"
                      >
                        <option value="USD">USD</option>
                        <option value="SAR">SAR</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemovePayoutLine(idx)}
                      disabled={payoutLines.length === 1}
                      className="p-1 hover:bg-rose-500/10 text-rose-500 rounded transition-all disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <button 
              type="submit" 
              disabled={actionLoading}
              className="w-full glow-btn bg-primary hover:bg-primary/95 text-primary-foreground font-bold py-3 rounded-xl text-xs transition-all shadow-md mt-2"
            >
              {t.dispatchBatch}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
