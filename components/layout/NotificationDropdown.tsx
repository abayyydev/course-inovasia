'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useNotifications } from '@/hooks/useNotifications';
import { NotificationItem } from '@/types';

// Helper format waktu relatif (Bahasa Indonesia)
function formatRelativeTime(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';

  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'Baru saja';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes} mnt lalu`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} jam lalu`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) return 'Kemarin';
  if (diffInDays < 7) return `${diffInDays} hr lalu`;

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// Helper icon & style berdasarkan jenis/source notifikasi
function getNotificationBadge(item: NotificationItem) {
  const typeLower = (item.type || '').toLowerCase();
  const sourceLower = (item.source || '').toLowerCase();

  if (typeLower.includes('quiz') || sourceLower.includes('quiz')) {
    return {
      icon: 'quiz',
      bgClass: 'bg-purple-100 text-purple-600 dark:bg-purple-950/50 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40',
      label: 'Kuis'
    };
  }

  if (sourceLower.includes('publish') || typeLower.includes('publish')) {
    return {
      icon: 'campaign',
      bgClass: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800/40',
      label: 'Kelas Baru'
    };
  }

  if (sourceLower.includes('input') || sourceLower.includes('course')) {
    return {
      icon: 'school',
      bgClass: 'bg-blue-100 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800/40',
      label: 'Kelas'
    };
  }

  if (typeLower.includes('cert') || sourceLower.includes('cert')) {
    return {
      icon: 'workspace_premium',
      bgClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40',
      label: 'Sertifikat'
    };
  }

  return {
    icon: 'notifications',
    bgClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
    label: item.source || 'Info'
  };
}

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    notifications,
    unreadCount,
    isLoading,
    isRefreshing,
    refresh,
    markAsRead,
    markAllAsRead,
    deleteNotification
  } = useNotifications();

  // Close dropdown saat klik di luar
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const filteredNotifications = notifications.filter(item => {
    if (activeTab === 'unread') return item.is_read === 'no';
    return true;
  });

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      {/* 🔔 TOMBOL BELL NOTIFIKASI */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Buka Notifikasi"
        aria-expanded={isOpen}
        className={`relative p-2 rounded-xl transition-all duration-200 ${
          isOpen
            ? 'bg-cyan-50 text-[#00BCD4] dark:bg-cyan-950/30'
            : 'text-slate-400 hover:text-[#00BCD4] hover:bg-slate-50 dark:hover:bg-slate-800/60'
        }`}
        title="Notifikasi"
      >
        <span className="material-symbols-outlined text-[23px] align-middle">
          notifications
        </span>

        {/* Badge Unread Counter */}
        {unreadCount > 0 && (
          <>
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-extrabold text-white ring-2 ring-white dark:ring-[#1b2636] animate-in zoom-in-75">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
            <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-red-400 opacity-75 animate-ping"></span>
          </>
        )}
      </button>

      {/* 📋 POPOVER PANEL NOTIFIKASI */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] sm:w-96 max-w-[24rem] rounded-2xl bg-white dark:bg-[#1b2636] shadow-2xl border border-slate-200 dark:border-slate-700/80 overflow-hidden z-50 animate-in fade-in-0 zoom-in-95 duration-150">
          {/* Header Panel */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Notifikasi
                </h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-[11px] font-bold bg-[#00BCD4]/10 text-[#00BCD4] rounded-full">
                    {unreadCount} Baru
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {/* Refresh Button */}
                <button
                  onClick={() => refresh()}
                  disabled={isRefreshing}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                  title="Segarkan Notifikasi"
                >
                  <span
                    className={`material-symbols-outlined text-[18px] align-middle ${
                      isRefreshing ? 'animate-spin text-[#00BCD4]' : ''
                    }`}
                  >
                    refresh
                  </span>
                </button>

                {/* 2.4 Mark All as Read */}
                {unreadCount > 0 && (
                  <button
                    onClick={() => markAllAsRead()}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#00BCD4] hover:bg-[#00BCD4]/10 rounded-lg transition-colors"
                    title="Tandai semua sudah dibaca"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      done_all
                    </span>
                    <span className="hidden sm:inline">Tandai Dibaca</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'all'
                    ? 'bg-[#00BCD4] text-white shadow-sm shadow-[#00BCD4]/30'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800'
                }`}
              >
                Semua ({notifications.length})
              </button>
              <button
                onClick={() => setActiveTab('unread')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'unread'
                    ? 'bg-[#00BCD4] text-white shadow-sm shadow-[#00BCD4]/30'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800'
                }`}
              >
                Belum Dibaca ({unreadCount})
              </button>
            </div>
          </div>

          {/* List Content */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 custom-scrollbar">
            {isLoading && notifications.length === 0 ? (
              // SKELETON LOADING
              <div className="p-4 space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex gap-3 animate-pulse">
                    <div className="size-9 rounded-xl bg-slate-200 dark:bg-slate-700/60 shrink-0"></div>
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 bg-slate-200 dark:bg-slate-700/60 rounded w-3/4"></div>
                      <div className="h-2.5 bg-slate-200 dark:bg-slate-700/60 rounded w-full"></div>
                      <div className="h-2 bg-slate-200 dark:bg-slate-700/60 rounded w-1/3"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredNotifications.length === 0 ? (
              // EMPTY STATE
              <div className="py-12 px-6 text-center">
                <div className="mx-auto mb-3 size-12 rounded-2xl bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-400">
                  <span className="material-symbols-outlined text-[26px]">
                    notifications_off
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  {activeTab === 'unread'
                    ? 'Semua notifikasi sudah dibaca'
                    : 'Belum ada notifikasi'}
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                  Info kuis, materi baru, dan pembaruan kelas akan muncul di sini.
                </p>
              </div>
            ) : (
              // NOTIFICATION ITEMS (2.1 - 2.5)
              filteredNotifications.map(item => {
                const badge = getNotificationBadge(item);
                const isUnread = item.is_read === 'no';

                return (
                  <div
                    key={item.notif_id}
                    className={`group relative p-3.5 sm:p-4 transition-colors flex gap-3 items-start ${
                      isUnread
                        ? 'bg-cyan-50/40 dark:bg-cyan-950/20 hover:bg-cyan-50/70 dark:hover:bg-cyan-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    {/* Unread indicator dot */}
                    {isUnread && (
                      <span className="absolute left-1.5 top-5 size-1.5 rounded-full bg-[#00BCD4]" />
                    )}

                    {/* Icon Category */}
                    <div
                      className={`size-9 rounded-xl flex items-center justify-center shrink-0 ${badge.bgClass}`}
                    >
                      <span className="material-symbols-outlined text-[19px]">
                        {badge.icon}
                      </span>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 pr-1">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                          {badge.label}
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {formatRelativeTime(item.created_at)}
                        </span>
                      </div>

                      <h4
                        className={`text-sm leading-snug break-words ${
                          isUnread
                            ? 'font-bold text-slate-900 dark:text-white'
                            : 'font-medium text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {item.title}
                      </h4>

                      {item.message && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                          {item.message}
                        </p>
                      )}

                      {/* Quick Action Buttons (2.3 Mark Read & 2.5 Delete) */}
                      <div className="flex items-center gap-2 mt-2 pt-1 border-t border-slate-200/50 dark:border-slate-800/40 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                        {isUnread && (
                          <button
                            onClick={() => markAsRead(item.notif_id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00BCD4] hover:underline"
                            title="Tandai notifikasi ini sudah dibaca"
                          >
                            <span className="material-symbols-outlined text-[14px]">
                              check_circle
                            </span>
                            Tandai dibaca
                          </button>
                        )}

                        <button
                          onClick={() => deleteNotification(item.notif_id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-500 hover:underline ml-auto"
                          title="Hapus notifikasi"
                        >
                          <span className="material-symbols-outlined text-[14px]">
                            delete
                          </span>
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Panel */}
          <div className="p-2.5 px-4 bg-slate-50/70 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span>
              {notifications.length} notifikasi tersimpan
            </span>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-semibold"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
