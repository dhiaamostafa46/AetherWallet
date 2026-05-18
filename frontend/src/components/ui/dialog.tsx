"use client";

import React, { ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  closeOnOutsideClick?: boolean;
  showCloseButton?: boolean;
}

export default function Dialog({ 
  isOpen, 
  onClose, 
  title, 
  description, 
  children,
  closeOnOutsideClick = true,
  showCloseButton = true
}: DialogProps) {
  const isRtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
  const closeText = isRtl ? "إغلاق" : "Close";

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        
        {/* Semi-transparent deeply blurred premium backdrop */}
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md transition-all duration-300 animate-in fade-in" />
        
        {/* Centered Premium Glassmorphic Modal Content Container */}
        <DialogPrimitive.Content 
          onPointerDownOutside={(e) => {
            if (!closeOnOutsideClick) {
              e.preventDefault();
            }
          }}
          onEscapeKeyDown={(e) => {
            if (!closeOnOutsideClick) {
              e.preventDefault();
            }
          }}
          className="fixed left-[50%] top-[50%] z-50 w-full max-w-lg translate-x-[-50%] translate-y-[-50%] p-8 bg-white dark:bg-[#0e131f] rounded-[24px] border border-slate-100 dark:border-slate-800 shadow-[0_20px_50px_rgba(15,23,42,0.12)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] animate-in fade-in zoom-in-95 duration-250 focus:outline-none overflow-hidden"
        >
          
          {/* A. Signature Top Designer Gradient Line */}
          <div className="absolute top-0 left-0 right-0 h-[5px] bg-gradient-to-r from-rose-500 via-pink-500 via-purple-500 via-violet-500 to-indigo-500" />
          
          {/* B. Header Section with Premium Typography */}
          <div className="flex flex-col space-y-1.5 text-right-dir pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
            <DialogPrimitive.Title className="text-base font-black text-slate-800 dark:text-slate-100 tracking-tight">
              {title}
            </DialogPrimitive.Title>
            {description && (
              <DialogPrimitive.Description className="text-[10px] text-slate-400 dark:text-slate-500 font-bold leading-relaxed">
                {description}
              </DialogPrimitive.Description>
            )}
          </div>
 
          {/* C. Dialog Inner Content Frame */}
          <div className="relative z-10">
            {children}
            
            {showCloseButton && (
              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex justify-end">
                <DialogPrimitive.Close className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-black transition-all cursor-pointer focus:outline-none">
                  {closeText}
                </DialogPrimitive.Close>
              </div>
            )}
          </div>
          
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
