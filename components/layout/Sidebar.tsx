'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
// ✨ IMPORT SESSION GUARD DI SINI
import SessionGuard from '@/components/layout/SessionGuard';

// --- INTERFACES ---
interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isCollapsed?: boolean;
}

interface UserProfile {
  name: string;
  role: string;
  avatar: string;
}

interface MenuItem {
  label: string;
  href: string;
  icon: string;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    title: "Menu Utama",
    items: [
      { label: 'Home', href: '/home', icon: 'home' }, 
    ]
  },
  {
    title: "Learning Center",
    items: [
      { label: 'My Courses', href: '/my-class', icon: 'school' },
    ]
  },
];

export default function Sidebar({ isOpen, onClose, isCollapsed = false }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<UserProfile>({
    name: 'Loading...',
    role: 'Student',
    avatar: 'https://ui-avatars.com/api/?name=User&background=random'
  });

  // State untuk trigger modal SessionGuard
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  // --- FUNGSI SINKRONISASI REAL-TIME ---
  const loadProfile = useCallback(() => {
    try {
      const storedData = localStorage.getItem('user_profile');
      if (storedData) {
        const parsedData = JSON.parse(storedData);
        
        const firstName = parsedData.nama || parsedData.name || '';
        const lastName = parsedData.nama_belakang || parsedData.last_name || '';
        const fullName = `${firstName} ${lastName}`.trim() || 'Student';
        
        let finalPhotoUrl = parsedData.photo || parsedData.avatar || "";
        
        if (finalPhotoUrl.startsWith('http') && finalPhotoUrl.includes('.katib.cloud')) {
            finalPhotoUrl = `/api/proxy-image?url=${encodeURIComponent(finalPhotoUrl)}`;
        }

        const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=00BCD4&color=fff&bold=true`;

        setUser({
          name: fullName,
          role: parsedData.role || 'Student PRO',
          avatar: finalPhotoUrl || defaultAvatar
        });
      }
    } catch (e) {
      console.error("Gagal memuat profil pengguna:", e);
    }
  }, []);

  useEffect(() => {
    loadProfile();
    window.addEventListener('ngodingai_profile_updated', loadProfile);
    return () => window.removeEventListener('ngodingai_profile_updated', loadProfile);
  }, [loadProfile]);

  // --- HELPER FUNCTIONS ---
  const isActiveLink = (path: string) => pathname === path || pathname?.startsWith(`${path}/`);

  const getLinkClass = (path: string) => {
    const active = isActiveLink(path);
    return active 
      ? 'bg-[#182d4e] shadow-md border-white/10 text-white' 
      : 'hover:bg-white/5 text-slate-400 hover:text-white border-transparent';
  };

  const getIconClass = (path: string) => {
    const active = isActiveLink(path);
    return active ? 'text-[#00BCD4]' : 'text-slate-400 group-hover:text-[#00BCD4]';
  };

  return (
    <>
      {/* Mobile Overlay untuk Sidebar */}
      <div 
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-all duration-300 ${
          isOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
        }`}
      />

      {/* Sidebar Container */}
      <aside className={`
        fixed top-16 bottom-0 left-0 z-40 bg-[#1b2636] text-white border-r border-slate-800/50 flex flex-col transition-all duration-300 ease-in-out shadow-2xl
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} 
        ${isCollapsed ? 'w-72 lg:w-20' : 'w-72'} 
      `}>
        
        {/* Menu Area */}
        <div className="flex flex-col gap-4 p-4 pt-6 flex-1 overflow-y-auto custom-scrollbar overflow-x-hidden">
          <nav className="flex flex-col gap-6">
            {menuGroups.map((group, idx) => (
              <div key={idx} className="flex flex-col gap-2">
                
                {/* Title Group */}
                <p className={`px-4 text-xs font-bold text-slate-500 uppercase tracking-wider transition-all duration-300 ${
                  isCollapsed ? 'lg:opacity-0 lg:h-0 lg:overflow-hidden' : 'opacity-100'
                }`}>
                  {group.title}
                </p>

                <div className="flex flex-col gap-1">
                  {group.items.map((item) => (
                    <Link 
                      key={item.href}
                      href={item.href} 
                      onClick={onClose}
                      title={isCollapsed ? item.label : undefined}
                      className={`flex items-center px-4 py-3 rounded-xl transition-all duration-200 group border ${getLinkClass(item.href)} ${
                        isCollapsed ? 'lg:justify-center' : 'gap-3'
                      }`}
                    >
                      <span className={`material-symbols-outlined transition-colors duration-200 ${getIconClass(item.href)} ${
                        isCollapsed ? 'lg:text-[24px]' : ''
                      }`}>
                        {item.icon}
                      </span>
                      
                      {/* Label Menu */}
                      <div className={`flex-1 flex justify-between items-center whitespace-nowrap transition-all duration-300 ${
                        isCollapsed ? 'lg:w-0 lg:opacity-0 lg:hidden' : 'w-auto opacity-100'
                      }`}>
                        <p className="text-sm font-medium">{item.label}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Footer Profile Section */}
        <div className={`p-4 border-t border-slate-800 bg-[#151e2c] flex transition-all duration-300 ${
          isCollapsed ? 'lg:flex-col lg:items-center lg:gap-4 lg:py-6' : 'items-center justify-between gap-3'
        }`}>
          <Link 
            href="/profile" 
            onClick={onClose} 
            title={isCollapsed ? "Lihat Profil" : undefined}
            className={`flex items-center gap-3 overflow-hidden group hover:bg-white/5 p-2 -m-2 rounded-xl transition-colors ${
              isCollapsed ? 'lg:justify-center' : 'flex-1'
            }`}
          >
            <div className="relative shrink-0">
              <img 
                src={user.avatar} 
                className="size-10 rounded-full border border-slate-600 object-cover bg-slate-800 transition-transform group-hover:scale-105" 
                alt="Profile Avatar" 
                onError={(e) => {
                   const target = e.target as HTMLImageElement;
                   target.onerror = null;
                   target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=00BCD4&color=fff&bold=true`;
                }}
              />
              <div className="absolute -bottom-0.5 -right-0.5 bg-teal-400 size-3 rounded-full border-2 border-[#151e2c]"></div>
            </div>
            
            {/* Teks Nama Profil */}
            <div className={`flex flex-col text-left whitespace-nowrap transition-all duration-300 ${
              isCollapsed ? 'lg:w-0 lg:opacity-0 lg:hidden' : 'w-auto opacity-100'
            }`}>
              <p className="text-white text-sm font-bold truncate capitalize group-hover:text-[#00BCD4] transition-colors">
                {user.name.toLowerCase()}
              </p>
              <p className="text-slate-400 text-[10px] uppercase font-bold truncate tracking-wide">
                {user.role}
              </p>
            </div>
          </Link>

          {/* ✨ Tombol Logout: Hanya men-trigger state, logika logout ada di SessionGuard */}
          <button 
            onClick={() => setIsLogoutModalOpen(true)}
            className="p-2.5 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-400/10 transition-all duration-200 shrink-0"
            title="Keluar"
            aria-label="Logout"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
          </button>
        </div>
      </aside>

      {/* =========================================
          ✨ PEMANGGILAN MODAL REUSABLE ✨
      ========================================= */}
      <SessionGuard 
        isOpen={isLogoutModalOpen} 
        onClose={() => setIsLogoutModalOpen(false)} 
      />
    </>
  );
}