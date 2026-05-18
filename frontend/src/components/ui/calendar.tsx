"use client";

import React, { useState, useEffect, useRef } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";

interface CalendarProps {
  selectedDate: Date;
  onChange: (date: Date) => void;
  locale?: "ar" | "en";
}

export default function Calendar({ selectedDate, onChange, locale = "ar" }: CalendarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date(selectedDate));
  
  const containerRef = useRef<HTMLDivElement>(null);

  // Close calendar popover on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const daysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const firstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const monthNames = locale === "ar" 
    ? ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
    : ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const weekDays = locale === "ar"
    ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"]
    : ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const handleSelectDay = (day: number) => {
    const selected = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    onChange(selected);
    setIsOpen(false);
  };

  const formattedDateString = selectedDate.toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  // Calculate calendar grid cells
  const totalDays = daysInMonth(currentMonth);
  const startDay = firstDayOfMonth(currentMonth);
  const blankCells = Array(startDay).fill(null);
  const dayCells = Array.from({ length: totalDays }, (_, i) => i + 1);
  const allCells = [...blankCells, ...dayCells];

  return (
    <div className="relative w-full" ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between bg-card border border-input rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 text-right-dir font-bold cursor-pointer hover:bg-muted/40 transition-colors"
      >
        <span className="font-semibold text-xs">{formattedDateString}</span>
        <CalendarIcon className="w-4 h-4 text-primary shrink-0" />
      </button>

      {/* Calendar Grid Popover Card */}
      {isOpen && (
        <div className="absolute top-full mt-2 z-50 w-72 glass-panel p-4 rounded-2xl border border-primary/10 shadow-xl bg-card animate-in fade-in duration-200">
          {/* Header Month / Year controls */}
          <div className="flex items-center justify-between pb-3 border-b border-border/80">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1 hover:bg-muted rounded-lg text-slate-500 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            
            <span className="text-xs font-black text-foreground font-sans">
              {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
            </span>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1 hover:bg-muted rounded-lg text-slate-500 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 text-center py-2 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
            {weekDays.map((day, idx) => (
              <span key={idx}>{day}</span>
            ))}
          </div>

          {/* Grid of days */}
          <div className="grid grid-cols-7 gap-1 text-center font-semibold text-xs">
            {allCells.map((cell, idx) => {
              if (cell === null) {
                return <span key={idx} className="h-8" />;
              }
              const isSelected = 
                selectedDate.getDate() === cell &&
                selectedDate.getMonth() === currentMonth.getMonth() &&
                selectedDate.getFullYear() === currentMonth.getFullYear();

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectDay(cell)}
                  className={`h-8 w-8 rounded-lg flex items-center justify-center font-sans font-bold transition-all ${
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                      : "hover:bg-muted/80 text-foreground"
                  }`}
                >
                  {cell}
                </button>
              );
            })}
          </div>

        </div>
      )}
    </div>
  );
}
