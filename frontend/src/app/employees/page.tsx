"use client";

import React, { useState } from "react";
import { useApp, API_BASE } from "../../context/AppContext";
import Calendar from "../../components/ui/calendar";
import Dialog from "../../components/ui/dialog";
import { 
  Users, 
  UserPlus, 
  Key, 
  Phone, 
  Trash2, 
  Search, 
  AlertTriangle,
  Mail,
  User,
  Building,
  Printer,
  Download,
  SlidersHorizontal,
  Eye,
  Edit2,
  RefreshCw,
  X
} from "lucide-react";

export default function EmployeesPage() {
  const { 
    locale, 
    t, 
    employees, 
    authToken, 
    refreshAllData, 
    showFeedback, 
    actionLoading, 
    setActionLoading 
  } = useApp();

  // Search and Advanced Filters State
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [startDateFilter, setStartDateFilter] = useState("");
  const [endDateFilter, setEndDateFilter] = useState("");
  
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Dialog / Modal states
  const [isOnboardOpen, setIsOnboardOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<any>(null);
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<any>(null);

  // Form State
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    external_payroll_id: "",
    department_id: "1", // IT Department by default
  });

  const [joinedAtDate, setJoinedAtDate] = useState<Date>(new Date());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    
    // Format date string for backend Laravel (YYYY-MM-DD)
    const formattedJoinedAt = joinedAtDate.toISOString().split('T')[0];

    try {
      const submitPayload = {
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        phone: form.phone,
        department_id: form.department_id,
        joined_at: formattedJoinedAt
      };

      const res = await fetch(`${API_BASE}/employees`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`
        },
        body: JSON.stringify(submitPayload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, locale === 'ar' ? `تم تسجيل الموظف ${form.first_name} وتفعيل محفظته الموحدة بنجاح!` : `Employee ${form.first_name} onboarded successfully!`);
        
        // Reset state
        setForm({
          first_name: "",
          last_name: "",
          email: "",
          phone: "",
          external_payroll_id: "",
          department_id: "1",
        });
        setJoinedAtDate(new Date());
        setIsOnboardOpen(false); // Close modal on success!
        refreshAllData();
      } else {
        showFeedback(false, data.message || "Failed to onboard employee.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE}/employees/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`
        },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, locale === 'ar' ? "تم تحديث حالة الموظف بنجاح." : "Employee status updated.");
        refreshAllData();
      } else {
        showFeedback(false, data.message || "Failed to update employee status.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteEmployee = async () => {
    if (!deleteConfirmTarget) return;
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE}/employees/${deleteConfirmTarget.id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${authToken}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, locale === 'ar' ? "تم حذف الموظف بنجاح (حذف مؤقت)." : "Employee soft-deleted successfully.");
        setDeleteConfirmTarget(null);
        refreshAllData();
      } else {
        showFeedback(false, data.message || "Failed to delete employee.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  const isRtl = locale === "ar";

  // Dynamic CSV/Excel Download Handler (Featuring UTF-8 BOM for perfect Microsoft Excel rendering of Arabic!)
  const handleDownloadCSV = () => {
    const headers = isRtl
      ? ["الرقم الوظيفي", "الاسم الأول", "اسم العائلة", "البريد الإلكتروني", "رقم الهاتف", "القسم", "الحالة", "تاريخ الانضمام"]
      : ["Employee ID", "First Name", "Last Name", "Email", "Phone", "Department", "Status", "Joined Date"];

    const rows = filteredEmployees.map(emp => [
      emp.external_payroll_id || `EMP-${emp.id}`,
      emp.first_name,
      emp.last_name,
      emp.email,
      emp.phone || "",
      emp.department?.name || (isRtl ? "قسم تقنية المعلومات" : "IT"),
      emp.status === "active" ? (isRtl ? "مرحّل" : "Active") : (isRtl ? "موقوف" : "Suspended"),
      emp.joined_at || ""
    ]);

    // Build CSV string with UTF-8 BOM
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `employees_roster_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // High-fidelity print handler
  const handlePrint = () => {
    window.print();
  };

  // Multi-dimensional filtration logic
  const filteredEmployees = employees.filter(emp => {
    const fullName = `${emp.first_name} ${emp.last_name}`.toLowerCase();
    const email = emp.email.toLowerCase();
    const externalId = emp.external_payroll_id.toLowerCase();
    const query = searchTerm.toLowerCase();

    const matchesSearch = fullName.includes(query) || email.includes(query) || externalId.includes(query);
    const matchesStatus = statusFilter === "all" ? true : emp.status === statusFilter;
    const matchesDept = departmentFilter === "all" ? true : emp.department_id?.toString() === departmentFilter;
    
    let matchesDate = true;
    if (emp.joined_at) {
      const joinDate = new Date(emp.joined_at).getTime();
      if (startDateFilter) {
        const start = new Date(startDateFilter).getTime();
        if (joinDate < start) matchesDate = false;
      }
      if (endDateFilter) {
        const end = new Date(endDateFilter).getTime();
        if (joinDate > end) matchesDate = false;
      }
    }

    return matchesSearch && matchesStatus && matchesDept && matchesDate;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* 1. TOP TITLE AND ACTIONS BAR */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-foreground">
            {isRtl ? "دليل الموظفين" : "Employee Roster"}
          </h2>
          <p className="text-[10px] text-slate-400 font-bold mt-1">
            {isRtl ? "إدارة وتأسيس ملفات الكادر والمحافظ الموحدة" : "Onboard staff and manage cumulative double-entry wallet accounts"}
          </p>
        </div>

        {/* Action button bar */}
        <div className="flex items-center gap-2">
          {/* Action icon triggers */}
          <button 
            onClick={handlePrint}
            className="p-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-slate-500 hover:text-foreground shadow-xs transition-all cursor-pointer"
            title={isRtl ? "طباعة الملف الحالي" : "Print current Roster"}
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

          <button
            onClick={() => setIsOnboardOpen(true)}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-black shadow-lg shadow-rose-500/10 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isRtl ? "موظف جديد" : "Onboard Employee"}</span>
          </button>
        </div>
      </div>

      {/* 2. FILTERS AND SEARCH CONSOLE ROW */}
      <div className="relative flex flex-col sm:flex-row items-center gap-3">
        
        {/* Filter Popover Trigger Button */}
        <div className="relative">
          <button
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-500 hover:text-foreground shadow-xs transition-all cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{isRtl ? "تصفية" : "Filter"}</span>
          </button>

          {/* Popover Filter Options Box (Matches journal-entries mockup!) */}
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
                  <option value="active">{isRtl ? "نشط / مرحّل" : "Active"}</option>
                  <option value="suspended">{isRtl ? "موقف" : "Suspended"}</option>
                </select>
              </div>

              {/* Department Selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold block">{isRtl ? "القسم الوظيفي" : "Department"}</label>
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="w-full bg-card border border-input rounded-xl px-3 py-2 text-xs font-bold text-foreground"
                >
                  <option value="all">{isRtl ? "الكل" : "All Departments"}</option>
                  <option value="1">{isRtl ? "تقنية المعلومات" : "IT"}</option>
                  <option value="2">{isRtl ? "إدارة الموارد البشرية" : "HR"}</option>
                </select>
              </div>

              {/* Date Filters */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold block">{isRtl ? "تاريخ التعيين (من / إلى)" : "Hired Date Range"}</label>
                <div className="grid grid-cols-2 gap-2">
                  <input 
                    type="date"
                    value={startDateFilter}
                    onChange={(e) => setStartDateFilter(e.target.value)}
                    className="w-full bg-card border border-input rounded-xl px-2.5 py-1.5 text-[10px] text-foreground"
                  />
                  <input 
                    type="date"
                    value={endDateFilter}
                    onChange={(e) => setEndDateFilter(e.target.value)}
                    className="w-full bg-card border border-input rounded-xl px-2.5 py-1.5 text-[10px] text-foreground"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  onClick={() => {
                    setStatusFilter("all");
                    setDepartmentFilter("all");
                    setStartDateFilter("");
                    setEndDateFilter("");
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

        {/* Central Search Input with Magnifier on the right matching mockup! */}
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

      {/* 3. ROSTER GRID DATA TABLE (Exact Replica of mock style!) */}
      <div className="glass-panel p-6 rounded-3xl bg-white border border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.01)]">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs text-foreground text-right-dir">
            <thead className="text-[10px] text-slate-400 font-bold uppercase border-b border-slate-100">
              <tr>
                <th className="pb-3 text-start">{isRtl ? "الرقم" : "ID"}</th>
                <th className="pb-3 text-start">{t.name}</th>
                <th className="pb-3 text-start">{t.contact}</th>
                <th className="pb-3 text-start">{isRtl ? "القسم" : "Department"}</th>
                <th className="pb-3 text-start">{t.statusCol}</th>
                <th className={`pb-3 ${isRtl ? 'text-left' : 'text-right'}`}>{isRtl ? "إجراءات" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold text-xs">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400 italic">
                    {isRtl ? "لا توجد بيانات مطابقة للفلترة" : "No employee records matches filters"}
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/40 transition-colors">
                    
                    {/* ID: High-contrast red monospace column JE-style! */}
                    <td className="py-4 text-start font-black text-rose-500 font-mono">
                      {emp.external_payroll_id || `EMP-${emp.id.toString().padStart(6, '0')}`}
                    </td>

                    {/* Name: Bold text with small gray subtext department matching mockup! */}
                    <td className="py-4 text-start">
                      <button
                        onClick={() => setSelectedProfile(emp)}
                        className="font-bold text-foreground hover:text-primary transition-colors text-start block cursor-pointer group"
                      >
                        <span className="group-hover:underline">{emp.first_name} {emp.last_name}</span>
                        <span className="text-[9px] text-slate-400 font-semibold block mt-0.5 font-sans">
                          {emp.department?.name || (isRtl ? 'قسم تقنية المعلومات' : 'IT Department')}
                        </span>
                      </button>
                    </td>

                    <td className="py-4 text-start">
                      <div className="text-foreground">{emp.email}</div>
                      <div className="text-[9px] text-slate-400 font-mono mt-0.5">{emp.phone || 'N/A'}</div>
                    </td>

                    <td className="py-4 text-start text-slate-500 font-bold">
                      {emp.department?.name || (isRtl ? 'تقنية المعلومات' : 'IT Roster')}
                    </td>

                    {/* Status: Emerald green / Amber badges matching mockup! */}
                    <td className="py-4 text-start">
                      <span className={`px-3 py-1 rounded-full font-bold text-[9px] border ${
                        emp.status === "active" 
                          ? "bg-emerald-50 text-emerald-600 border-emerald-100" 
                          : "bg-amber-50 text-amber-600 border-amber-100"
                      }`}>
                        {emp.status === "active" ? (isRtl ? "مرحّل" : "ACTIVE") : (isRtl ? "موقوف" : "SUSPENDED")}
                      </span>
                    </td>

                    {/* Actions: Replicates exact icon lists (print, view, edit, refresh, delete) */}
                    <td className="py-4">
                      <div className={`flex ${isRtl ? 'justify-start' : 'justify-end'} items-center gap-1.5`}>
                        {/* View Button */}
                        <button
                          onClick={() => setSelectedProfile(emp)}
                          className="p-1.5 text-slate-400 hover:text-foreground hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          title="View"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        
                        {/* Status Toggle (Circular Refresh Icon matching reverse entries!) */}
                        <button
                          onClick={() => handleUpdateStatus(emp.id, emp.status === "active" ? "suspended" : "active")}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                          title="Toggle Status"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => setDeleteConfirmTarget(emp)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* A. ONBOARD NEW EMPLOYEE MODAL (Dialog Component using Radix!) */}
      <Dialog
        isOpen={isOnboardOpen}
        onClose={() => setIsOnboardOpen(false)}
        closeOnOutsideClick={false}
        title={t.addEmployee}
        description={isRtl ? 'أدخل تفاصيل الموظف لتسجيله وتفعيل حساباته ومحفظته الموحدة تلقائياً.' : 'Input employee details to synchronize with the ledger ecosystem.'}
        showCloseButton={false}
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{t.firstName}</label>
              <input 
                type="text" 
                required
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-4 py-2 text-xs text-foreground focus:outline-none"
                placeholder="John"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{t.lastName}</label>
              <input 
                type="text" 
                required
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-4 py-2 text-xs text-foreground focus:outline-none"
                placeholder="Doe"
              />
            </div>
          </div>



          <div className="space-y-1.5">
            <label className="text-[10px] text-slate-500 font-bold block">{t.emailAddress}</label>
            <input 
              type="email" 
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full bg-card border border-input rounded-xl px-4 py-2 text-xs text-foreground focus:outline-none"
              placeholder="john.doe@aether.com"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] text-slate-500 font-bold block">
              {isRtl ? 'رقم الهاتف المباشر' : 'Direct Phone'}
            </label>
            <div className="relative">
              <input 
                type="text" 
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full bg-card border border-input rounded-xl pl-10 pr-4 py-2 text-xs text-foreground focus:outline-none"
                placeholder="+966 50 123 4567"
              />
              <Phone className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
            </div>
          </div>

          {/* Interactive Custom Datepicker Calendar */}
          <div className="space-y-1.5">
            <label className="text-[10px] text-slate-500 font-bold block">
              {isRtl ? 'تاريخ التعيين / الانضمام' : 'Joined Date'}
            </label>
            <Calendar 
              selectedDate={joinedAtDate} 
              onChange={setJoinedAtDate} 
              locale={locale} 
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] text-slate-500 font-bold block">
              {isRtl ? 'القسم الوظيفي' : 'Assigned Department'}
            </label>
            <select 
              value={form.department_id}
              onChange={(e) => setForm({ ...form, department_id: e.target.value })}
              className="w-full bg-card border border-input rounded-xl px-4 py-2.5 text-xs text-foreground focus:outline-none font-bold"
            >
              <option value="1">{isRtl ? 'قسم تقنية المعلومات (IT)' : 'Information Technology (IT)'}</option>
              <option value="2">{isRtl ? 'إدارة الموارد البشرية' : 'Human Resources (HR)'}</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button 
              type="button" 
              onClick={() => setIsOnboardOpen(false)}
              className="px-4 py-2 border border-border bg-card rounded-xl text-slate-500 font-bold hover:bg-muted transition-colors cursor-pointer"
            >
              {isRtl ? 'إلغاء' : 'Cancel'}
            </button>
            <button 
              type="submit" 
              disabled={actionLoading}
              className="glow-btn bg-primary hover:bg-primary/95 text-primary-foreground font-black px-5 py-2 rounded-xl transition-all shadow-md cursor-pointer"
            >
              {t.onboardEmployee}
            </button>
          </div>
        </form>
      </Dialog>

      {/* B. VIEW DETAILED PROFILE MODAL (Dialog Component using Radix!) */}
      <Dialog
        isOpen={selectedProfile !== null}
        onClose={() => setSelectedProfile(null)}
        title={isRtl ? 'الملف الوظيفي والتأسيسي للموظف' : 'Full Employee Profile'}
        description={isRtl ? 'تفاصيل الموظف ومحافظه المالية وتاريخ التعيين' : 'Ledger portfolio, hiring audits, and wallets summaries'}
      >
        {selectedProfile && (
          <div className="space-y-4 text-xs text-slate-600">
            {/* Header info */}
            <div className="flex items-center gap-3 bg-muted/40 p-4 border border-border/80 rounded-2xl">
              <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-black text-sm uppercase">
                {selectedProfile.first_name[0]}{selectedProfile.last_name[0]}
              </div>
              <div>
                <h4 className="font-bold text-foreground text-sm">{selectedProfile.first_name} {selectedProfile.last_name}</h4>
                <p className="text-[9px] text-slate-400 font-semibold uppercase mt-0.5">
                  {selectedProfile.department?.name || (isRtl ? 'قسم تقنية المعلومات' : 'IT Department')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 border border-border/60 bg-muted/20 rounded-xl">
                <span className="font-bold text-slate-500 block">{isRtl ? 'تاريخ التعيين:' : 'Hired Date:'}</span>
                <span className="font-black text-foreground mt-1 block font-sans">
                  {selectedProfile.joined_at ? new Date(selectedProfile.joined_at).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', {
                    year: 'numeric', month: 'long', day: 'numeric'
                  }) : 'N/A'}
                </span>
              </div>
              <div className="p-3 border border-border/60 bg-muted/20 rounded-xl">
                <span className="font-bold text-slate-500 block">{isRtl ? 'رمز الهوية الوظيفية:' : 'External ID:'}</span>
                <span className="font-black text-indigo-600 mt-1 block font-mono">
                  {selectedProfile.external_payroll_id}
                </span>
              </div>
            </div>

            {/* Wallet accounts overview */}
            <div className="space-y-2 pt-2">
              <h5 className="font-bold text-foreground">{isRtl ? 'الحسابات والمحافظ المفعّلة' : 'Onboarded Wallet Balances'}</h5>
              
              {(!selectedProfile.wallets || selectedProfile.wallets.length === 0) ? (
                <div className="p-4 border border-dashed border-border rounded-xl text-center text-slate-400 italic">
                  {isRtl ? 'لا يوجد محافظ نشطة لهذا الموظف.' : 'No wallets found.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedProfile.wallets.map((w: any) => (
                    <div key={w.id} className="flex items-center justify-between p-3 border border-border/80 rounded-xl bg-card">
                      <span className="font-bold text-foreground">{w.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] text-slate-400 font-mono">Spendable:</span>
                        <span className="font-black text-emerald-600 font-mono">{w.balance} {w.currency}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Dialog>

      {/* C. DELETE CONFIRMATION MODAL (Dialog Component using Radix!) */}
      <Dialog
        isOpen={deleteConfirmTarget !== null}
        onClose={() => setDeleteConfirmTarget(null)}
        title={isRtl ? 'تأكيد الحذف المؤقت للموظف' : 'Soft Delete Confirmation'}
        showCloseButton={false}
      >
        {deleteConfirmTarget && (
          <div className="space-y-4 text-xs">
            <div className="flex gap-2.5 items-start bg-rose-500/10 p-4 border border-rose-500/20 text-rose-600 rounded-2xl leading-relaxed">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div>
                <h4 className="font-black">{isRtl ? 'إنذار هام لقاعدة البيانات' : 'Relational integrity Alert'}</h4>
                <p className="mt-1 text-[11px]">
                  {isRtl 
                    ? `أنت على وشك إجراء حذف مؤقت (Soft Delete) للموظف ${deleteConfirmTarget.first_name} ${deleteConfirmTarget.last_name}. لن يتم حذف الحساب مالياً لمنع تيتيم القيد المزدوج، بل سيتم إخفاؤه فقط من الدليل.`
                    : `You are soft deleting ${deleteConfirmTarget.first_name} ${deleteConfirmTarget.last_name}. Balances and transactions history will be preserved to prevent double-entry database orphans.`}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmTarget(null)}
                className="px-4 py-2 border border-border bg-card rounded-xl text-slate-500 font-bold hover:bg-muted transition-colors cursor-pointer"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleDeleteEmployee}
                disabled={actionLoading}
                className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-bold transition-colors cursor-pointer"
              >
                {isRtl ? 'تأكيد الحذف مؤقتاً' : 'Confirm Soft Delete'}
              </button>
            </div>
          </div>
        )}
      </Dialog>

    </div>
  );
}
