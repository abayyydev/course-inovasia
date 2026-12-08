'use client';

import React, { useState, useEffect, useRef } from 'react';

import DynamicOverviewTab from './tabs/DynamicOverviewTab';
import DynamicMaterialsTab from './tabs/DynamicMaterialsTab';
import VideosTab from './tabs/VideosTab'; 
import AssignmentsTab from './tabs/AssignmentsTab';

// ✨ Peningkatan TypeScript: Mendefinisikan tipe tab agar tidak menggunakan 'any'
type TabId = 'overview' | 'materials' | 'recordings' | 'assignments';

interface CoursePlayerDynamicProps {
  courseId: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  courseData: any; 
}

const TABS = [
  { id: 'overview', icon: 'info', label: 'Overview' },
  { id: 'materials', icon: 'folder_zip', label: 'Materials' },
  { id: 'recordings', icon: 'videocam', label: 'Live Session' },
  { id: 'assignments', icon: 'assignment', label: 'Assignments' },
] as const;

export default function CoursePlayerDynamic({ courseId, courseData }: CoursePlayerDynamicProps) {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  
  // ✨ STATE UNTUK UX GRADIENT FADE
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // Fungsi untuk mengecek posisi scroll saat ini
  const checkScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      // Toleransi 1px untuk pembulatan desimal browser
      setCanScrollLeft(scrollLeft > 1);
      setCanScrollRight(Math.ceil(scrollLeft + clientWidth) < scrollWidth - 1);
    }
  };

  useEffect(() => {
    // Cek posisi scroll saat pertama kali dimuat dan saat layar di-resize
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, []);

  useEffect(() => {
    const handleSwitchTab = (e: CustomEvent<TabId>) => {
      if (e.detail) {
        setActiveTab(e.detail);
      }
    };

    window.addEventListener('switchTab', handleSwitchTab as EventListener);
    return () => window.removeEventListener('switchTab', handleSwitchTab as EventListener);
  }, []);

  return (
    <div className="flex flex-col h-full relative">
      {/* STICKY TAB NAVIGATION DENGAN DYNAMIC FADE */}
      <div className="sticky top-0 z-20 bg-white dark:bg-[#1b2636] border-b border-slate-200 dark:border-slate-700 w-full">
        <div className="relative max-w-7xl mx-auto">
          
          {/* ✨ UX: Shadow Gradien Kiri (Muncul saat digeser ke kanan) */}
          <div 
            className={`absolute top-0 left-0 bottom-0 w-12 bg-linear-to-r from-white dark:from-[#1b2636] to-transparent pointer-events-none z-10 transition-opacity duration-300 ${
              canScrollLeft ? 'opacity-100' : 'opacity-0'
            }`} 
          />

          {/* Container Scroll */}
          <div 
            ref={scrollContainerRef}
            onScroll={checkScroll}
            className="flex items-center gap-6 sm:gap-8 px-6 overflow-x-auto no-scrollbar relative w-full scroll-smooth"
          >
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabId)}
                // ✨ FIX: Tambahkan 'shrink-0' agar tombol tidak tergencet di layar kecil
                className={`shrink-0 py-4 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
                  activeTab === tab.id
                  ? 'text-[#00BCD4] border-[#00BCD4]' 
                  : 'text-slate-500 border-transparent hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* ✨ UX: Shadow Gradien Kanan (Muncul saat ada tab yang tersembunyi di kanan) */}
          <div 
            className={`absolute top-0 right-0 bottom-0 w-12 bg-linear-to-l from-white dark:from-[#1b2636] to-transparent pointer-events-none z-10 transition-opacity duration-300 ${
              canScrollRight ? 'opacity-100' : 'opacity-0'
            }`} 
          />
        </div>
      </div>

      {/* CONTENT AREA */}
      <div className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl 2xl:max-w-[1600px] mx-auto w-full transition-all">
        {activeTab === 'overview' && (
          <DynamicOverviewTab courseSlug={courseId} />
        )}

        {activeTab === 'materials' && (
          <DynamicMaterialsTab courseSlug={courseId} />
        )}

        {activeTab === 'recordings' && (
          <VideosTab courseId={Number(courseId)} slug={courseId} />
        )}

        {activeTab === 'assignments' && (
           <AssignmentsTab /> 
        )}
      </div>
    </div>
  );
}