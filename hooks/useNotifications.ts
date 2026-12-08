'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Cookies from 'js-cookie';
import { NotificationItem } from '@/types';

export function useNotifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const prevRef = useRef<{ list: NotificationItem[]; count: number }>({
    list: [],
    count: 0
  });

  // Ekstrak ID Customer dari Session (LocalStorage / Cookie)
  const resolveCustomerId = useCallback((): number | null => {
    if (typeof window === 'undefined') return null;

    try {
      const profileStr = localStorage.getItem('user_profile');
      if (profileStr) {
        const parsed = JSON.parse(profileStr);
        const resolved = parsed.customer_id || parsed.id || parsed.user_id;
        if (resolved && !isNaN(Number(resolved))) {
          return Number(resolved);
        }
      }
    } catch (e) {
      console.warn('[useNotifications] Gagal membaca user_profile:', e);
    }

    // Fallback ke cookies
    const cookieSession = Cookies.get('auth_session') || Cookies.get('token');
    if (cookieSession && !isNaN(Number(cookieSession))) {
      return Number(cookieSession);
    }

    return null;
  }, []);

  // Fetch data notifikasi dari API
  const fetchNotifications = useCallback(async (targetId?: number, isBackground = false) => {
    const activeId = targetId ?? customerId ?? resolveCustomerId();
    if (!activeId) {
      setIsLoading(false);
      return;
    }

    if (!isBackground) {
      setIsRefreshing(true);
    }

    try {
      setError(null);
      const res = await fetch(`/api/notifications?customerId=${activeId}&t=${Date.now()}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        cache: 'no-store'
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const data = await res.json();
      const list: NotificationItem[] = Array.isArray(data?.listData) ? data.listData : [];
      const count: number = typeof data?.unread_count === 'number'
        ? data.unread_count
        : list.filter(item => item.is_read === 'no').length;

      // Sort: terbaru di atas (jika ada created_at)
      list.sort((a, b) => {
        const timeA = new Date(a.created_at).getTime() || 0;
        const timeB = new Date(b.created_at).getTime() || 0;
        return timeB - timeA;
      });

      setNotifications(list);
      setUnreadCount(count);
      prevRef.current = { list, count };
    } catch (err: any) {
      console.error('[useNotifications] Fetch error:', err);
      setError(err?.message || 'Gagal memuat notifikasi');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [customerId, resolveCustomerId]);

  // 2.3 Mark Single Notification as Read
  const markAsRead = useCallback(async (notifId: number) => {
    // Optimistic Update
    setNotifications(prev => {
      prevRef.current.list = prev;
      return prev.map(item =>
        item.notif_id === notifId ? { ...item, is_read: 'yes' } : item
      );
    });

    setUnreadCount(prev => {
      prevRef.current.count = prev;
      return Math.max(0, prev - 1);
    });

    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'read', notifId })
      });

      if (!res.ok) {
        throw new Error('Gagal menandai notifikasi sebagai dibaca di server');
      }
    } catch (err) {
      console.warn('[useNotifications] Rollback markAsRead:', err);
      // Rollback jika gagal
      setNotifications(prevRef.current.list);
      setUnreadCount(prevRef.current.count);
    }
  }, []);

  // 2.4 Mark All Notifications as Read
  const markAllAsRead = useCallback(async () => {
    const activeId = customerId ?? resolveCustomerId();
    if (!activeId) return;

    // Optimistic Update
    setNotifications(prev => {
      prevRef.current.list = prev;
      return prev.map(item => ({ ...item, is_read: 'yes' }));
    });

    setUnreadCount(prev => {
      prevRef.current.count = prev;
      return 0;
    });

    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'read_all', customerId: activeId })
      });

      if (!res.ok) {
        throw new Error('Gagal menandai semua notifikasi dibaca di server');
      }
    } catch (err) {
      console.warn('[useNotifications] Rollback markAllAsRead:', err);
      setNotifications(prevRef.current.list);
      setUnreadCount(prevRef.current.count);
    }
  }, [customerId, resolveCustomerId]);

  // 2.5 Delete Notification
  const deleteNotification = useCallback(async (notifId: number) => {
    const targetItem = notifications.find(n => n.notif_id === notifId);
    const wasUnread = targetItem?.is_read === 'no';

    // Optimistic Update
    setNotifications(prev => {
      prevRef.current.list = prev;
      return prev.filter(item => item.notif_id !== notifId);
    });

    if (wasUnread) {
      setUnreadCount(prev => {
        prevRef.current.count = prev;
        return Math.max(0, prev - 1);
      });
    }

    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', notifId })
      });

      if (!res.ok) {
        throw new Error('Gagal menghapus notifikasi di server');
      }
    } catch (err) {
      console.warn('[useNotifications] Rollback deleteNotification:', err);
      setNotifications(prevRef.current.list);
      setUnreadCount(prevRef.current.count);
    }
  }, [notifications]);

  // Efek inisialisasi sesi login & listener event
  useEffect(() => {
    const id = resolveCustomerId();
    if (id) {
      setCustomerId(id);
      fetchNotifications(id);
    } else {
      setIsLoading(false);
    }

    // Listener saat sesi login terbentuk atau diperbarui
    const handleSessionReady = (e: any) => {
      const newProfile = e.detail;
      const newId = newProfile?.customer_id || newProfile?.id || resolveCustomerId();
      if (newId) {
        setCustomerId(Number(newId));
        fetchNotifications(Number(newId));
      }
    };

    const handleProfileUpdated = () => {
      const updatedId = resolveCustomerId();
      if (updatedId) {
        setCustomerId(updatedId);
        fetchNotifications(updatedId, true);
      }
    };

    // Auto-refresh saat user kembali ke tab browser
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const curId = resolveCustomerId();
        if (curId) {
          fetchNotifications(curId, true);
        }
      }
    };

    window.addEventListener('ngodingai_session_ready', handleSessionReady);
    window.addEventListener('ngodingai_profile_updated', handleProfileUpdated);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Polling periodik halus setiap 60 detik
    const interval = setInterval(() => {
      const curId = resolveCustomerId();
      if (curId) {
        fetchNotifications(curId, true);
      }
    }, 60000);

    return () => {
      window.removeEventListener('ngodingai_session_ready', handleSessionReady);
      window.removeEventListener('ngodingai_profile_updated', handleProfileUpdated);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(interval);
    };
  }, [resolveCustomerId, fetchNotifications]);

  return {
    notifications,
    unreadCount,
    isLoading,
    isRefreshing,
    error,
    refresh: () => fetchNotifications(undefined, false),
    markAsRead,
    markAllAsRead,
    deleteNotification
  };
}
