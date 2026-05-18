"use client";

import React from "react";
import { AppProvider, useApp } from "../context/AppContext";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import LoginView from "../components/LoginView";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import "./globals.css";

function LayoutContent({ children }: { children: React.ReactNode }) {
  const { 
    authToken, 
    locale, 
    loading, 
    successMsg, 
    errorMsg 
  } = useApp();

  // If the admin user is not authenticated, lock the portal and show login view
  if (!authToken) {
    return <LoginView />;
  }

  const isRtl = locale === "ar";

  return (
    <div 
      className="min-h-screen flex bg-background text-foreground transition-all duration-200"
      dir={isRtl ? "rtl" : "ltr"}
    >
      {/* 1. Global Navigation Sidebar */}
      <Sidebar />

      {/* 2. Main content container */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Global Dynamic Header Bar */}
        <Header />

        {/* Dynamic page contents wrapper */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
          <div className="max-w-[1600px] mx-auto w-full">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-4">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-muted-foreground font-bold tracking-widest uppercase">
                  {locale === "ar" ? "جاري مزامنة الدفاتر المالية..." : "Syncing Financial Ledgers..."}
                </p>
              </div>
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      {/* Floating feedback notifications */}
      {successMsg && (
        <div className={`fixed bottom-6 ${isRtl ? 'left-6' : 'right-6'} z-50 flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 p-4 rounded-2xl shadow-xl backdrop-blur-md animate-in slide-in-from-bottom duration-300`}>
          <CheckCircle2 className="w-5 h-5 shrink-0 animate-bounce" />
          <span className="text-xs font-bold">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className={`fixed bottom-6 ${isRtl ? 'left-6' : 'right-6'} z-50 flex items-center gap-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 p-4 rounded-2xl shadow-xl backdrop-blur-md animate-in slide-in-from-bottom duration-300`}>
          <ShieldAlert className="w-5 h-5 shrink-0 animate-bounce" />
          <span className="text-xs font-bold">{errorMsg}</span>
        </div>
      )}
    </div>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background font-sans">
        <AppProvider>
          <LayoutContent>{children}</LayoutContent>
        </AppProvider>
      </body>
    </html>
  );
}
