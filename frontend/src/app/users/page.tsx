"use client";

import React, { useState } from "react";
import { useApp, API_BASE } from "../../context/AppContext";
import Dialog from "../../components/ui/dialog";
import { Key, Users, Plus, ShieldCheck, UserMinus, ToggleLeft, ToggleRight, Sparkles } from "lucide-react";

export default function UsersPage() {
  const { 
    locale, 
    systemUsers, 
    authToken, 
    refreshAllData, 
    showFeedback, 
    actionLoading, 
    setActionLoading 
  } = useApp();

  const [isProvisionOpen, setIsProvisionOpen] = useState(false);

  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "admin"
  });

  const isRtl = locale === "ar";

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE}/users`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`
        },
        body: JSON.stringify(userForm)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, isRtl ? `تم إضافة المستخدم المسؤول ${userForm.name} بنجاح.` : `Admin user ${userForm.name} successfully created!`);
        setUserForm({ name: "", email: "", password: "", role: "admin" });
        setIsProvisionOpen(false);
        refreshAllData();
      } else {
        showFeedback(false, data.message || "Failed to create user.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: boolean) => {
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE}/users/${userId}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`
        },
        body: JSON.stringify({ is_active: !currentStatus })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, isRtl ? `تم تحديث حالة المستخدم بنجاح.` : `User account status updated successfully.`);
        refreshAllData();
      } else {
        showFeedback(false, data.message || "Failed to update user status.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleUserRole = async (userId: string, currentRole: string) => {
    setActionLoading(true);
    const newRole = currentRole === 'admin' ? 'hr_manager' : 'admin';
    try {
      const res = await fetch(`${API_BASE}/users/${userId}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`
        },
        body: JSON.stringify({ role: newRole })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, isRtl ? `تم تحديث صلاحية المستخدم إلى: ${newRole === 'admin' ? 'مدير كامل' : 'مدير موارد بشرية'}.` : `User role changed to: ${newRole.toUpperCase()}!`);
        refreshAllData();
      } else {
        showFeedback(false, data.message || "Failed to change user role.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm(isRtl ? 'هل أنت متأكد من حذف هذا المستخدم المساعد؟' : 'Are you sure you want to soft delete this user?')) return;
    setActionLoading(true);
    try {
      const res = await fetch(`${API_BASE}/users/${userId}`, {
        method: "DELETE",
        headers: { 
          "Authorization": `Bearer ${authToken}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showFeedback(true, isRtl ? `تم حذف حساب المستخدم بنجاح.` : `User soft deleted successfully.`);
        refreshAllData();
      } else {
        showFeedback(false, data.message || "Failed to delete user.");
      }
    } catch (err) {
      showFeedback(false, "Connection error.");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* 1. TOP TITLE AND PROVISION BUTTON BAR */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-foreground">
            {isRtl ? "إدارة الأدوار والمستخدمين والصلاحيات" : "Access & IAM Console"}
          </h2>
          <p className="text-[10px] text-slate-400 font-bold mt-1">
            {isRtl ? "التحكم في أدوار وصلاحيات Spatie ومنح حق الوصول للوحة التحكم" : "Manage Spatie roles, permissions audit, and administrative accounts"}
          </p>
        </div>

        {/* Provision Admin trigger button */}
        <button
          onClick={() => setIsProvisionOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-black shadow-lg shadow-rose-500/10 hover:shadow-rose-500/20 transition-all cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isRtl ? "إضافة مسؤول جديد" : "Provision Admin Account"}</span>
        </button>
      </div>

      {/* 2. ADMIN LIST TABLE WITH COMPREHENSIVE ACCESS LOGS */}
      <div className="glass-panel p-6 rounded-3xl bg-white border border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.01)]">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs text-foreground text-right-dir">
            <thead className="text-[10px] text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 pb-3">
              <tr>
                <th className="pb-3 text-start">{isRtl ? "المسؤول والبريد" : "Administrator"}</th>
                <th className="pb-3 text-start">{isRtl ? "الترخيص / الدور" : "Assigned Role"}</th>
                <th className="pb-3 text-start">{isRtl ? "أذونات Spatie الممنوحة" : "Direct Permissions"}</th>
                <th className="pb-3 text-start">{isRtl ? "سجل النشاط والدخول" : "Audit Access Log"}</th>
                <th className={`pb-3 ${isRtl ? 'text-left' : 'text-right'}`}>{isRtl ? "الإجراءات والتحكم" : "Access Control"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold">
              {systemUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400 italic">
                    {isRtl ? "لا توجد حسابات مسؤولين مسجلة" : "No active administrator sessions found"}
                  </td>
                </tr>
              ) : (
                systemUsers.map((usr) => (
                  <tr key={usr.id} className="hover:bg-slate-50/40 transition-colors">
                    
                    {/* Admin profile detail */}
                    <td className="py-4 text-start">
                      <div className="font-bold text-foreground text-xs">{usr.name}</div>
                      <div className="text-[10px] text-slate-400 font-bold font-mono mt-0.5">{usr.email}</div>
                    </td>

                    {/* Role badge */}
                    <td className="py-4 text-start">
                      <span className={`px-3 py-1 rounded-full font-bold uppercase text-[9px] border ${
                        usr.roles.includes('admin') 
                          ? 'bg-rose-50 text-rose-600 border-rose-100' 
                          : 'bg-indigo-50 text-indigo-600 border-indigo-100'
                      }`}>
                        {usr.roles.includes('admin') ? (isRtl ? 'مدير كامل' : 'ADMIN') : (isRtl ? 'مدير HR' : 'HR MANAGER')}
                      </span>
                    </td>

                    {/* Spatie Permissions listing */}
                    <td className="py-4 text-start">
                      <div className="flex flex-wrap gap-1 max-w-[220px]">
                        {usr.permissions.length === 0 ? (
                          <span className="text-[9px] text-slate-400 italic font-medium">{isRtl ? 'أذونات الدور الموروثة' : 'inherited role-only'}</span>
                        ) : (
                          usr.permissions.map((p: string) => (
                            <span key={p} className="bg-slate-100 px-2 py-0.5 rounded text-[8px] text-slate-500 font-bold border border-slate-200">
                              {p}
                            </span>
                          ))
                        )}
                      </div>
                    </td>

                    {/* Audit log details */}
                    <td className="py-4 text-start font-mono text-[9px] text-slate-400">
                      {usr.last_login_at ? (
                        <div className="space-y-0.5">
                          <div className="font-bold text-foreground">
                            {new Date(usr.last_login_at).toLocaleString(isRtl ? 'ar-EG' : 'en-US')}
                          </div>
                          <div className="text-[8px] text-slate-400">IP: {usr.last_login_ip || '127.0.0.1'}</div>
                        </div>
                      ) : (
                        <span className="italic text-slate-400">{isRtl ? 'لا توجد حركات مسجلة' : 'No sessions logged'}</span>
                      )}
                    </td>

                    {/* Controls actions with zero refresh! */}
                    <td className="py-4">
                      <div className={`flex ${isRtl ? 'justify-start' : 'justify-end'} items-center gap-2`}>
                        
                        {/* Toggle active / suspend status */}
                        <button
                          onClick={() => handleToggleUserStatus(usr.id, usr.is_active)}
                          className={`px-3 py-1 text-[10px] font-black rounded-lg border transition-all cursor-pointer ${
                            usr.is_active 
                              ? 'bg-amber-50 hover:bg-amber-100 border-amber-100 text-amber-600' 
                              : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-100 text-emerald-600'
                          }`}
                        >
                          {usr.is_active ? (isRtl ? 'تجميد' : 'Suspend') : (isRtl ? 'تنشيط' : 'Activate')}
                        </button>

                        {/* Switch Spatie role */}
                        <button
                          onClick={() => handleToggleUserRole(usr.id, usr.roles[0])}
                          className="px-3 py-1 text-[10px] font-black rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-600 transition-all cursor-pointer"
                        >
                          {isRtl ? 'تعديل الدور' : 'Switch Role'}
                        </button>

                        {/* Delete user */}
                        <button
                          onClick={() => handleDeleteUser(usr.id)}
                          className="p-1 text-slate-400 hover:text-rose-500 rounded-lg transition-all cursor-pointer"
                          title={isRtl ? 'حذف الحساب' : 'Delete Account'}
                        >
                          <UserMinus className="w-4 h-4" />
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

      {/* ========================================================================= */}
      {/* 3. RADIX UI DIALOG MODAL FOR PROVISIONING ACCOUNTS (Zero page refresh!) */}
      {/* ========================================================================= */}
      {isProvisionOpen && (
        <Dialog
          isOpen={isProvisionOpen}
          onClose={() => setIsProvisionOpen(false)}
          title={isRtl ? "تفعيل حساب مسؤول نظام مساعد" : "Provision New Co-Admin Session"}
          description={isRtl ? "إنشاء حساب ببريد إلكتروني وكلمة مرور وتعيين دور Spatie مخصص للوحة التحكم" : "Provision an administrative login token with specific security constraints"}
          showCloseButton={false}
        >
          <form onSubmit={handleCreateUser} className="space-y-4 pt-2 text-right-dir">
            
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{isRtl ? 'الاسم الكامل للمسؤول' : 'Co-Admin Full Name'}</label>
              <input 
                type="text" 
                required
                value={userForm.name}
                onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 font-bold"
                placeholder="Ahmed Salem"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{isRtl ? 'البريد الإلكتروني المهني' : 'Professional Email Address'}</label>
              <input 
                type="email" 
                required
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 font-bold font-mono"
                placeholder="ahmed.salem@aether.com"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{isRtl ? 'كلمة المرور المؤقتة' : 'Temporary Secure Password'}</label>
              <input 
                type="password" 
                required
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 font-bold font-mono"
                placeholder="••••••••"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold block">{isRtl ? 'الدور الوظيفي وصلاحيات Spatie' : 'System Role & Spatie Constraints'}</label>
              <select 
                value={userForm.role}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                className="w-full bg-card border border-input rounded-xl px-3.5 py-2.5 text-xs text-foreground focus:outline-none font-bold cursor-pointer"
              >
                <option value="admin">{isRtl ? "مسؤول نظام كامل (Full Admin)" : "Full System Administrator"}</option>
                <option value="hr_manager">{isRtl ? "مدير الموارد البشرية (HR Manager)" : "HR Staff Manager"}</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <button 
                type="button" 
                onClick={() => setIsProvisionOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-50"
              >
                {isRtl ? "إلغاء" : "Cancel"}
              </button>
              <button 
                type="submit" 
                disabled={actionLoading}
                className="px-5 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-black shadow-md"
              >
                {isRtl ? 'إنشاء حساب وتفعيل' : 'Onboard Administrator'}
              </button>
            </div>

          </form>
        </Dialog>
      )}

    </div>
  );
}
