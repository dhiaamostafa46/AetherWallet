"use client";

import React from "react";
import { useApp } from "../context/AppContext";
import { 
  Menu, 
  Globe, 
  LogOut, 
  Search,
  Bell,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight,
  ChevronDown
} from "lucide-react";
import { usePathname } from "next/navigation";

export default function Header() {
  const { 
    locale, 
    t, 
    toggleLanguage, 
    themeMode,
    toggleThemeMode,
    isMobileMenuOpen, 
    setIsMobileMenuOpen, 
    currentUser, 
    handleLogout
  } = useApp();

  const pathname = usePathname();

  const getPageTitle = () => {
    if (pathname === "/") return t.overview;
    if (pathname.includes("/employees")) return t.employees;
    if (pathname.includes("/wallets")) return t.wallets;
    if (pathname.includes("/payroll")) return t.payroll;
    if (pathname.includes("/bank")) return t.bank;
    if (pathname.includes("/users")) return t.users;
    return t.overview;
  };

  const isRtl = locale === "ar";

  return (
    <header className="bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between z-30 shadow-[0_1px_2px_rgba(15,23,42,0.01)] sticky top-0">
      
      {/* 1. RIGHT SIDE: Mobile Menu Trigger + High-Fidelity Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="md:hidden p-2 rounded-xl bg-slate-50 text-slate-500 hover:bg-slate-100 transition-all border border-slate-100"
        >
          <Menu className="w-5 h-5" />
        </button>
        
        {/* Breadcrumb matching image: "النظام المحاسبي > لوحة التحكم" */}
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
          <span>{isRtl ? "النظام المحاسبي" : "Aether System"}</span>
          {isRtl ? <ChevronLeft className="w-3.5 h-3.5 opacity-60" /> : <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
          <span className="text-foreground font-black">{getPageTitle()}</span>
        </div>
      </div>

      {/* 2. CENTER: Clean search input with shortcut badge (⌘ K) matching mockup! */}
      <div className="hidden md:flex items-center relative max-w-sm w-full mx-4">
        <input 
          type="text"
          placeholder={isRtl ? "بحث سريع..." : "Quick Search..."}
          className="w-full bg-slate-50 border border-slate-100 rounded-xl pl-9 pr-14 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/20 text-right-dir font-bold"
        />
        <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
        <span className="absolute right-3 top-2.5 px-2 py-0.5 bg-white border border-slate-100 rounded-md text-[9px] text-slate-400 font-bold font-mono shadow-xs">
          ⌘ K
        </span>
      </div>

      {/* 3. LEFT SIDE: Locale, dark/light moon, alerts notification bell, and user card dropdown */}
      <div className="flex items-center gap-4">
        
        {/* Toggle locale switch button */}
        <button
          onClick={toggleLanguage}
          className="p-2 rounded-xl text-slate-400 hover:text-foreground hover:bg-slate-50 transition-colors cursor-pointer"
          title={isRtl ? "Change Language" : "تغيير اللغة"}
        >
          <Globe className="w-4 h-4" />
        </button>

        {/* Dynamic Dark Mode toggle */}
        <button
          onClick={toggleThemeMode}
          className="p-2 rounded-xl text-slate-400 hover:text-foreground hover:bg-slate-50 transition-colors cursor-pointer"
          title={themeMode === "dark" ? (isRtl ? "الوضع المضيء" : "Light Mode") : (isRtl ? "الوضع الداكن" : "Dark Mode")}
        >
          {themeMode === "dark" ? (
            <Sun className="w-4 h-4 text-amber-500" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        {/* Mock Notification alert bell */}
        <button
          className="p-2 rounded-xl text-slate-400 hover:text-foreground hover:bg-slate-50 transition-colors cursor-pointer relative"
          title={isRtl ? "التنبيهات" : "Notifications"}
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-rose-500" />
        </button>

        {/* User Card drop dropdown matching mockup: "888 | مسؤول النظام" with a circle showing ID 8! */}
        {currentUser && (
          <div className="flex items-center gap-2 pl-3 border-l border-slate-100 dir-ltr select-none">
            {/* Circle ID avatar */}
            <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-black text-xs shadow-xs">
              8
            </div>

            {/* Profile text */}
            <div className="hidden lg:block text-right">
              <h4 className="text-xs font-black text-foreground leading-tight">888</h4>
              <p className="text-[9px] text-slate-400 font-bold mt-0.5 uppercase tracking-wider">
                {currentUser.roles[0] === "admin" ? (isRtl ? "مسؤول النظام" : "SYSTEM ADMIN") : (isRtl ? "مدير HR" : "HR MANAGER")}
              </p>
            </div>

            <button 
              onClick={handleLogout}
              className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-lg transition-colors cursor-pointer"
              title={t.logout}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

    </header>
  );
}
