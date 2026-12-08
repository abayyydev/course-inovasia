'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/layout/Navbar'; 
import Sidebar from '@/components/layout/Sidebar';
import { hasActiveSession, destroySessionAndCache } from '@/lib/auth';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // ✨ STATE PENGUASA: Kontrol ukuran Sidebar (Focus Mode)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMounted, setIsMounted] = useState(false); // Mencegah Hydration Error di Next.js

  // ✨ LIFECYCLE 1: Validasi Sesi (Batas 6 Jam) & Ambil preferensi user saat halaman dimuat
  useEffect(() => {
    const validateSession = () => {
      if (!hasActiveSession()) {
        destroySessionAndCache();
        window.location.replace('/?reason=session_expired');
        return false;
      }
      return true;
    };

    if (!validateSession()) return;

    // Cegah pemulihan halaman dari Back-Forward Cache (BFCache) setelah logout
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        validateSession();
      }
    };
    window.addEventListener('pageshow', handlePageShow);

    // Validasi sesi saat jendela/tab kembali dibuka (focus / visibility)
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        validateSession();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    // Pengecekan berkala (tiap 30 detik) untuk auto-logout tepat setelah 6 jam
    const intervalId = setInterval(() => {
      validateSession();
    }, 30000);

    setIsMounted(true);
    const savedPreference = localStorage.getItem('lms_sidebar_collapsed');
    if (savedPreference === 'true') {
      setIsSidebarCollapsed(true);
    }

    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      clearInterval(intervalId);
    };
  }, []);

  // ✨ FUNGSI TOGGLE: Ubah state sekaligus simpan ke Local Storage
  const handleToggleCollapse = () => {
    const newState = !isSidebarCollapsed;
    setIsSidebarCollapsed(newState);
    localStorage.setItem('lms_sidebar_collapsed', String(newState));
  };

  // Jangan render efek pergeseran sebelum komponen di-mount untuk mencegah kedipan UI (FOUC)
  if (!isMounted) {
    return <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0a]" />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0a]">
      
      {/* 1. NAVBAR - Menerima remote control untuk Sidebar */}
      <Navbar 
        onMenuClick={() => setIsMobileMenuOpen(true)} 
        onCollapseToggle={handleToggleCollapse}
        isCollapsed={isSidebarCollapsed}
      />
      
      {/* 2. SIDEBAR - Menerima instruksi ukuran dari state */}
      <Sidebar 
        isOpen={isMobileMenuOpen} 
        onClose={() => setIsMobileMenuOpen(false)} 
        isCollapsed={isSidebarCollapsed} 
      />

      {/* 3. MAIN CONTENT - Merespon ukuran Sidebar secara dinamis */}
      <main className={`transition-all duration-300 ease-in-out pt-16 ${
        isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'
      }`}>
        {children}
      </main>
      
    </div>
  );
}
