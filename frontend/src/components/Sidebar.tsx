"use client";

import React from "react";
import { useApp } from "../context/AppContext";
import { usePathname, useRouter } from "next/navigation";
import { 
  LayoutDashboard, 
  Users, 
  Wallet, 
  FileSpreadsheet, 
  Building, 
  Key,
  ChevronLeft,
  ChevronRight,
  Settings,
  X
} from "lucide-react";

export default function Sidebar() {
  const { 
    locale, 
    t, 
    currentUser, 
    isMobileMenuOpen, 
    setIsMobileMenuOpen 
  } = useApp();

  const pathname = usePathname();
  const router = useRouter();

  // Navigation Items
  const navItems = [
    { id: "overview", label: t.overview, icon: LayoutDashboard, path: "/" },
    { id: "employees", label: t.employees, icon: Users, path: "/employees" },
    { id: "wallets", label: t.wallets, icon: Wallet, path: "/wallets" },
    { id: "payroll", label: t.payroll, icon: FileSpreadsheet, path: "/payroll" },
    { id: "bank", label: t.bank, icon: Building, path: "/bank" },
    { id: "users", label: t.users, icon: Key, path: "/users" },
  ];

  const navigateTo = (path: string) => {
    router.push(path);
    setIsMobileMenuOpen(false);
  };

  const isRtl = locale === "ar";

  return (
    <>
      {/* MOBILE DRAWER MENU - Renders overlay on top of pages when mobile trigger is active */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-sm animate-in fade-in duration-200">
          <div className={`fixed inset-y-0 ${isRtl ? 'right-0' : 'left-0'} w-64 bg-white border-l border-slate-100 shadow-2xl p-6 z-50 animate-in slide-in-from-${isRtl ? 'right' : 'left'} duration-250 flex flex-col justify-between`}>
            <div>
              {/* Header Branding */}
              <div className="flex items-center justify-between pb-5 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center font-black text-sm uppercase shadow-sm">
                    ER
                  </div>
                  <div>
                    <h3 className="font-black text-foreground text-xs leading-none">
                      {isRtl ? "النظام المحاسبي" : "Aether Ledger"}
                    </h3>
                    <p className="text-[10px] text-slate-400 font-bold mt-1 font-mono uppercase tracking-wider">
                      {isRtl ? "الإصدار 1.0" : "Version 1.0"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:bg-muted"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Mobile Nav Links */}
              <nav className="space-y-1 mt-6">
                {navItems.map(item => {
                  const Icon = item.icon;
                  const isActive = pathname === item.path;
                  return (
                    <button
                      key={item.id}
                      onClick={() => navigateTo(item.path)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                        isActive 
                          ? "bg-rose-50 text-rose-600 shadow-sm" 
                          : "text-slate-500 hover:text-foreground hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-rose-600' : 'text-slate-400'}`} />
                        <span>{item.label}</span>
                      </div>
                      {!isActive && (
                        isRtl ? <ChevronLeft className="w-3.5 h-3.5 opacity-40 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 opacity-40 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Mobile Footer */}
            <div className="pt-4 border-t border-slate-100 text-[10px] text-slate-400 font-mono text-center">
              Aether Monolith v2.6
            </div>
          </div>
        </div>
      )}

      {/* DESKTOP PERMANENT SIDEBAR */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col justify-between bg-white border-l border-slate-100 p-6 h-screen sticky top-0 z-30 shadow-[1px_0_0_rgba(15,23,42,0.02)]">
        <div className="space-y-6">
          {/* Header Branding (Matches ER Logo from mockup image!) */}
          <div className="flex items-center gap-3 pb-5 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center font-black text-sm uppercase shadow-sm">
              ER
            </div>
            <div>
              <h3 className="font-black text-foreground text-xs leading-none">
                {isRtl ? "النظام المحاسبي" : "Aether Ledger"}
              </h3>
              <p className="text-[10px] text-slate-400 font-bold mt-1 font-mono uppercase tracking-wider">
                {isRtl ? "الإصدار 1.0" : "Version 1.0"}
              </p>
            </div>
          </div>

          {/* Desktop Nav Items (Perfectly mirrors the elegant links and chevrons!) */}
          <nav className="space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = pathname === item.path;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.path)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                    isActive 
                      ? "bg-rose-50 text-rose-600 shadow-xs" 
                      : "text-slate-500 hover:text-foreground hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-rose-600' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {!isActive && (
                    isRtl ? <ChevronLeft className="w-3.5 h-3.5 opacity-40 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 opacity-40 shrink-0" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Desktop Footer Widget - System Customizer card matching image! */}
        <div className="pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.01)]">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-slate-200/80 text-slate-500">
                <Settings className="w-4 h-4" />
              </div>
              <div className="text-right-dir">
                <h4 className="text-[10px] font-black text-foreground leading-none">
                  {isRtl ? "إعدادات النظام" : "System Settings"}
                </h4>
                <p className="text-[9px] text-slate-400 font-semibold mt-1 leading-none">
                  {isRtl ? "تخصيص كامل للنظام" : "Full Customization"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
