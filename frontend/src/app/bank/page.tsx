"use client";

import React, { useState } from "react";
import { useApp, API_BASE } from "../../context/AppContext";
import { 
  Building, 
  Info,
  Printer,
  Download,
  SlidersHorizontal,
  Search,
  CheckCircle2,
  X,
  RefreshCw,
  Eye
} from "lucide-react";

export default function BankPage() {
  const { 
    locale, 
    t, 
    withdrawals, 
    refreshAllData, 
    showFeedback, 
    actionLoading, 
    setActionLoading 
  } = useApp();

  // Search and Advanced Filters State
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [minAmountFilter, setMinAmountFilter] = useState("");
  const [maxAmountFilter, setMaxAmountFilter] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const handleSimulateBankCallback = async (bankTxId: string, status: "success" | "failed", reason?: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE}/bank/callback`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          bank_transaction_id: bankTxId,
          status: status,
          failure_reason: reason || null
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, locale === 'ar' ? `أتم البنك تسوية المعاملة ${bankTxId} بنجاح بحالة: ${status.toUpperCase()}!` : `Bank settled transaction ${bankTxId} with status: ${status.toUpperCase()}!`);
        refreshAllData();
      } else {
        showFeedback(false, data.message || "Failed to submit bank settlement.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  const isRtl = locale === "ar";

  // Dynamic CSV/Excel Download Handler (Featuring UTF-8 BOM for perfect Excel localized rendering!)
  const handleDownloadCSV = () => {
    const headers = isRtl
      ? ["معرف التسوية البنكي", "تاريخ طلب السحب", "اسم الموظف المستفيد", "اسم المحفظة", "المبلغ المسحوب", "العملة", "حالة التسوية"]
      : ["Clearing Bank ID", "Outbound Date", "Employee Beneficiary", "Source Wallet", "Amount", "Currency", "Settlement Status"];

    const rows = filteredWithdrawals.map(wd => [
      wd.bank_transaction_id,
      new Date(wd.created_at).toLocaleString(isRtl ? 'ar-EG' : 'en-US'),
      `${wd.wallet?.employee?.first_name} ${wd.wallet?.employee?.last_name}`,
      wd.wallet?.name || "",
      wd.amount,
      wd.currency || wd.wallet?.currency || "USD",
      wd.status === "pending" ? (isRtl ? "معلّق" : "Pending") :
      wd.status === "success" ? (isRtl ? "مرحّل" : "Settled") :
      (isRtl ? "مرفوض" : "Rejected")
    ]);

    // Build CSV string with UTF-8 BOM
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `bank_settlements_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // High-fidelity browser printing trigger
  const handlePrint = () => {
    window.print();
  };

  // Multi-dimensional filtration logic
  const filteredWithdrawals = withdrawals.filter(wd => {
    const holderName = `${wd.wallet?.employee?.first_name} ${wd.wallet?.employee?.last_name}`.toLowerCase();
    const bankId = wd.bank_transaction_id.toLowerCase();
    const query = searchTerm.toLowerCase();

    const matchesSearch = holderName.includes(query) || bankId.includes(query);
    const matchesStatus = statusFilter === "all" ? true : wd.status === statusFilter;
    
    let matchesAmount = true;
    const amountVal = parseFloat(wd.amount);
    if (minAmountFilter) {
      if (amountVal < parseFloat(minAmountFilter)) matchesAmount = false;
    }
    if (maxAmountFilter) {
      if (amountVal > parseFloat(maxAmountFilter)) matchesAmount = false;
    }

    return matchesSearch && matchesStatus && matchesAmount;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* 1. TOP TITLE AND ACTIONS BAR */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-foreground">
            {isRtl ? "غرفة المقاصة والتسويات البنكية" : "Clearing House Desk"}
          </h2>
          <p className="text-[10px] text-slate-400 font-bold mt-1">
            {isRtl ? "إرسال وتأكيد الحوالات المعلقة وتسويتها مع البنوك الشريكة" : "Transactions currently clearing with partner bank node"}
          </p>
        </div>

        {/* Buttons at the left in RTL: Print + Download */}
        <div className="flex items-center gap-2">
          <button 
            onClick={handlePrint}
            className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-500 hover:text-foreground shadow-xs transition-all cursor-pointer"
            title={isRtl ? "طباعة التسويات الحالية" : "Print current clearing list"}
          >
            <Printer className="w-4 h-4" />
          </button>
          <button 
            onClick={handleDownloadCSV}
            className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-500 hover:text-foreground shadow-xs transition-all cursor-pointer"
            title={isRtl ? "تحميل كـ Excel / CSV" : "Download as Excel / CSV"}
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. FILTERS AND SEARCH CONSOLE ROW */}
      <div className="relative flex flex-col sm:flex-row items-center gap-3">
        
        {/* Filter Popover Trigger */}
        <div className="relative">
          <button
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-500 hover:text-foreground shadow-xs transition-all cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{isRtl ? "تصفية" : "Filter"}</span>
          </button>

          {/* Filter Popover container */}
          {isFilterOpen && (
            <div className="absolute right-0 top-12 z-40 w-80 p-5 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-black text-foreground">{isRtl ? "خيارات التصفية" : "Filter Options"}</span>
                <button onClick={() => setIsFilterOpen(false)} className="text-slate-400 hover:text-foreground">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Status Selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold block">{isRtl ? "الحالة" : "Status"}</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-card border border-input rounded-xl px-3 py-2 text-xs font-bold text-foreground"
                >
                  <option value="all">{isRtl ? "الكل" : "All"}</option>
                  <option value="pending">{isRtl ? "معلّق بنكياً" : "Pending"}</option>
                  <option value="success">{isRtl ? "مرحّل بنجاح" : "Success"}</option>
                  <option value="failed">{isRtl ? "مرفوض" : "Failed"}</option>
                </select>
              </div>

              {/* Amount Range Selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold block">{isRtl ? "نطاق المبلغ (الحد الأدنى / الأقصى)" : "Amount Range"}</label>
                <div className="grid grid-cols-2 gap-2">
                  <input 
                    type="number"
                    placeholder={isRtl ? "الأدنى" : "Min"}
                    value={minAmountFilter}
                    onChange={(e) => setMinAmountFilter(e.target.value)}
                    className="w-full bg-card border border-input rounded-xl px-2.5 py-1.5 text-[10px] text-foreground font-mono"
                  />
                  <input 
                    type="number"
                    placeholder={isRtl ? "الأقصى" : "Max"}
                    value={maxAmountFilter}
                    onChange={(e) => setMaxAmountFilter(e.target.value)}
                    className="w-full bg-card border border-input rounded-xl px-2.5 py-1.5 text-[10px] text-foreground font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  onClick={() => {
                    setStatusFilter("all");
                    setMinAmountFilter("");
                    setMaxAmountFilter("");
                    setIsFilterOpen(false);
                  }}
                  className="text-[10px] text-slate-400 font-bold hover:underline"
                >
                  {isRtl ? "تفريغ" : "Reset"}
                </button>
                <button
                  onClick={() => setIsFilterOpen(false)}
                  className="px-4 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-[10px] font-bold"
                >
                  {isRtl ? "تطبيق" : "Apply"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Search Bar */}
        <div className="relative w-full">
          <input 
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={isRtl ? "بحث سريع..." : "Quick Search..."}
            className="w-full bg-slate-50/50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/20 text-right-dir font-bold shadow-xs"
          />
          <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
        </div>

      </div>

      {/* 3. SETTLEMENTS DATA TABLE */}
      <div className="glass-panel p-6 rounded-3xl bg-white border border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.01)]">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs text-foreground text-right-dir">
            <thead className="text-[10px] text-slate-400 font-bold uppercase border-b border-slate-100">
              <tr>
                <th className="pb-3 text-start">{isRtl ? "معرف التسوية" : "Clearing ID"}</th>
                <th className="pb-3 text-start">{isRtl ? "تاريخ طلب السحب" : "Date Requested"}</th>
                <th className="pb-3 text-start">{isRtl ? "البيان" : "Description"}</th>
                <th className="pb-3 text-start">{isRtl ? "دائن" : "Amount"}</th>
                <th className="pb-3 text-start">{t.statusCol}</th>
                <th className={`pb-3 ${isRtl ? 'text-left' : 'text-right'}`}>{t.controls}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold text-xs">
              {filteredWithdrawals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400 italic">
                    {isRtl ? "لا توجد بيانات مطابقة للفلترة" : "No bank settlement entries recorded"}
                  </td>
                </tr>
              ) : (
                filteredWithdrawals.map((wd) => (
                  <tr key={wd.id} className="hover:bg-slate-50/40 transition-colors">
                    
                    {/* ID: Red Mono Column */}
                    <td className="py-4 text-start font-black text-rose-500 font-mono">
                      {wd.bank_transaction_id}
                    </td>

                    {/* Date */}
                    <td className="py-4 text-start text-slate-400 font-mono text-[9px]">
                      {new Date(wd.created_at).toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                    </td>

                    {/* Description: Holder name + assigned wallet */}
                    <td className="py-4 text-start">
                      <span className="font-bold text-foreground block">
                        {wd.wallet?.employee?.first_name} {wd.wallet?.employee?.last_name}
                      </span>
                      <span className="text-[9px] text-slate-400 font-semibold block mt-0.5 font-sans">
                        {wd.wallet?.name || (isRtl ? "محفظة الموظف" : "Employee Wallet")}
                      </span>
                    </td>

                    {/* Credit Column */}
                    <td className="py-4 text-start font-black text-rose-500 font-mono">
                      -{parseFloat(wd.amount).toFixed(2)} {wd.currency || wd.wallet?.currency}
                    </td>

                    {/* Status Badges */}
                    <td className="py-4 text-start">
                      <span className={`px-3 py-1 rounded-full font-bold text-[9px] border ${
                        wd.status === "pending" ? "bg-amber-50 text-amber-600 border-amber-100 animate-pulse" :
                        wd.status === "success" ? "bg-emerald-50 text-emerald-600 border-emerald-100" :
                        "bg-rose-50 text-rose-600 border-rose-100"
                      }`}>
                        {wd.status === "pending" ? (isRtl ? "معلّق بنكياً" : "PENDING") : 
                         wd.status === "success" ? (isRtl ? "مرحّل" : "SETTLED") : 
                         (isRtl ? "مرفوض" : "REJECTED")}
                      </span>
                    </td>

                    {/* Actions controls */}
                    <td className="py-4">
                      {wd.status === "pending" ? (
                        <div className={`flex ${isRtl ? 'justify-start' : 'justify-end'} gap-2`}>
                          <button 
                            disabled={actionLoading}
                            onClick={() => handleSimulateBankCallback(wd.bank_transaction_id, "success")}
                            className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-100 text-[10px] font-black rounded-lg transition-all cursor-pointer"
                          >
                            {isRtl ? "تأكيد" : "Confirm"}
                          </button>
                          <button 
                            disabled={actionLoading}
                            onClick={() => handleSimulateBankCallback(wd.bank_transaction_id, "failed", "Simulated Reject")}
                            className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-100 text-[10px] font-black rounded-lg transition-all cursor-pointer"
                          >
                            {isRtl ? "رفض" : "Reject"}
                          </button>
                        </div>
                      ) : (
                        <div className={`flex ${isRtl ? 'justify-start' : 'justify-end'} text-slate-400 italic text-[10px] font-bold`}>
                          {isRtl ? "اكتملت التسوية" : "Settlement Complete"}
                        </div>
                      )}
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
