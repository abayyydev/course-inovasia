"use client";

import React from "react";
import NotificationDropdown from "@/components/layout/NotificationDropdown";

interface NavbarProps {
  onMenuClick: () => void;
  onCollapseToggle?: () => void;
  isCollapsed?: boolean;
}

export default function Navbar({
  onMenuClick,
  onCollapseToggle,
  isCollapsed,
}: NavbarProps) {
  return (
    <nav className="fixed top-0 z-50 w-full bg-white dark:bg-[#1b2636] border-b border-slate-200 dark:border-slate-700 h-16 transition-colors shadow-xs">
      <div className="px-4 lg:px-6 h-full flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Tombol Menu Mobile (Drawer) */}
          <button
            onClick={onMenuClick}
            className="lg:hidden text-slate-500 hover:text-[#00BCD4] transition-colors p-1 cursor-pointer"
            title="Buka Menu"
          >
            <span className="material-symbols-outlined text-[24px]">menu</span>
          </button>

          {/* ✨ Tombol Menu Desktop (Focus Mode / Collapse Sidebar) */}
          <button
            onClick={onCollapseToggle}
            className="hidden lg:flex text-slate-500 hover:text-[#00BCD4] transition-colors p-1 cursor-pointer rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            title={isCollapsed ? "Perlebar Sidebar" : "Mode Fokus"}
          >
            <span className="material-symbols-outlined text-[24px]">
              {isCollapsed ? "menu" : "menu_open"}
            </span>
          </button>

          <div className="flex items-center gap-3 cursor-pointer">
            {/* Teks Branding Responsif (Tumpuk di Mobile, Sejajar di Desktop) */}
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
              <span className="text-[17px] sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-none sm:leading-normal">
                Inovasia
              </span>
              <span className="text-[11px] sm:text-xl font-bold sm:font-normal text-[#00BCD4] leading-none sm:leading-normal mt-0.5 sm:mt-0">
                Digital Academy
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 md:gap-6">
          <div className="flex items-center gap-3 border-l border-slate-200 dark:border-slate-700 pl-4 h-8">
            {/* ✨ NOTIFIKASI DROPDOWN (MODUL 2.1 - 2.5) */}
            <NotificationDropdown />
          </div>
        </div>
      </div>
    </nav>
  );
}
