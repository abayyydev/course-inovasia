'use client';

import React, { useState } from 'react';
import Navbar from '@/components/layout/Navbar'; 
import Sidebar from '@/components/layout/Sidebar'; 

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // State untuk Drawer Mobile (HP)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // State untuk Focus Mode Desktop (Sidebar Mini-Rail)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0a]">
      {/* 1. NAVBAR */}
      <Navbar 
        onMenuClick={() => setIsMobileMenuOpen(true)} 
        onCollapseToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isCollapsed={isSidebarCollapsed}
      />
      
      {/* 2. SIDEBAR */}
      <Sidebar 
        isOpen={isMobileMenuOpen} 
        onClose={() => setIsMobileMenuOpen(false)} 
        isCollapsed={isSidebarCollapsed} 
      />

      {/* 3. MAIN CONTENT */}
      <main className={`transition-all duration-300 ease-in-out pt-16 w-full ${
        isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'
      }`}>
        {children}
      </main>
    </div>
  );
}
