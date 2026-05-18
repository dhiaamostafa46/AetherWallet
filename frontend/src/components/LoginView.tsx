"use client";

import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { Coins, Globe, Key, Lock, ShieldAlert } from "lucide-react";

export default function LoginView() {
  const { 
    locale, 
    toggleLanguage, 
    handleLogin, 
    actionLoading, 
    errorMsg 
  } = useApp();

  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("password123");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleLogin(e, email, password);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12 relative overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] rounded-full bg-primary/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-indigo-500/10 blur-[120px] pointer-events-none" />

      {/* Floating Language Toggler */}
      <div className="absolute top-6 right-6 z-50">
        <button
          onClick={toggleLanguage}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-card border border-border text-foreground hover:bg-muted shadow-sm transition-all"
        >
          <Globe className="w-4 h-4 text-slate-500" />
          <span>{locale === "ar" ? "English" : "العربية"}</span>
        </button>
      </div>

      {/* Central Login Card */}
      <div className="glass-panel max-w-md w-full p-8 rounded-3xl space-y-6 shadow-2xl relative border border-primary/10">
        <div className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 flex items-center justify-center">
            <Coins className="w-6 h-6 animate-pulse" />
          </div>
          <h2 className="text-2xl font-black text-foreground">
            {locale === "ar" ? "مرحباً بك في AetherWallet" : "Access AetherWallet Monolith"}
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            {locale === "ar" ? "تسجيل الدخول الآمن لإدارة الأرصدة المالية للأعضاء وصرف الرواتب" : "Authenticated session required to manage employee ledgers, salaries & withdrawals."}
          </p>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-bold animate-in slide-in-from-top duration-200">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 font-bold block">
              {locale === "ar" ? "البريد الإلكتروني" : "Security Administrator Email"}
            </label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-card/60 border border-input rounded-xl pl-10 pr-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-slate-400"
                placeholder="admin@example.com"
              />
              <Key className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-500 font-bold block">
              {locale === "ar" ? "كلمة المرور" : "System Password"}
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-card/60 border border-input rounded-xl pl-10 pr-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-slate-400"
                placeholder="••••••••"
              />
              <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
            </div>
          </div>

          <button
            type="submit"
            disabled={actionLoading}
            className="w-full glow-btn bg-primary hover:bg-primary/95 text-primary-foreground font-black py-3.5 rounded-xl text-sm transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-2"
          >
            {actionLoading ? (
              <span className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin inline-block" />
            ) : (
              locale === "ar" ? "تسجيل الدخول الآمن" : "Establish Secure Session"
            )}
          </button>
        </form>

        {/* Demo Credentials Alert box */}
        <div className="bg-muted p-4 rounded-2xl border border-border text-center space-y-1.5 text-xs">
          <div className="font-bold text-foreground">
            {locale === "ar" ? "💡 بيانات الحساب التجريبي المسبق" : "💡 Demo Credentials (Pre-seeded)"}
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            <div>Email: <span className="font-bold text-primary">admin@example.com</span></div>
            <div>Password: <span className="font-bold text-primary">password123</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
