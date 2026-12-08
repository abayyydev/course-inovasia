"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Cookies from "js-cookie";
import { useToast } from "@/components/ui/ToastProvider";
import { hasActiveSession, destroySessionAndCache } from "@/lib/auth";
import { getApiBaseUrl } from "@/lib/api";

interface CourseAccessGuardProps {
  requestedCourseId: string;
  children: React.ReactNode;
}

export default function CourseAccessGuard({ requestedCourseId, children }: CourseAccessGuardProps) {
  const router = useRouter();
  const { showToast } = useToast(); 
  
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    // 0. Cek apakah sesi aktif tersedia (Batas Maksimal 6 Jam)
    const validateCourseSession = () => {
      if (!hasActiveSession()) {
        destroySessionAndCache();
        window.location.replace('/?reason=session_expired');
        return false;
      }
      return true;
    };

    if (!validateCourseSession()) return;

    // Listener saat jendela kembali aktif / tab dibuka kembali
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        validateCourseSession();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    // Watcher interval 30 detik untuk auto-logout real-time jika tab kelas terbuka > 6 jam
    const intervalId = setInterval(() => {
      validateCourseSession();
    }, 30000);

    // 1. Ekstrak daftar izin dari localStorage (allowed_courses)
    let allowedCourses: number[] = [];

    const storedCourses = localStorage.getItem('allowed_courses');
    if (storedCourses) {
      try {
        const parsed = JSON.parse(storedCourses);
        if (Array.isArray(parsed)) {
          allowedCourses = parsed
            .map((item: any) => (typeof item === 'number' ? item : Number(item.course_id || item.id)))
            .filter((val) => !isNaN(val) && val > 0);
        }
      } catch (e) {
        console.warn("Gagal parse allowed_courses:", e);
      }
    }

    // Fallback: Jika allowed_courses kosong, coba ekstrak dari user_profile
    if (allowedCourses.length === 0) {
      const storedProfile = localStorage.getItem('user_profile');
      if (storedProfile) {
        try {
          const profile = JSON.parse(storedProfile);
          const rawList = profile.courses || profile.course_ids || profile.allowed_courses || [];
          if (Array.isArray(rawList)) {
            allowedCourses = rawList
              .map((item: any) => (typeof item === 'number' ? item : Number(item.course_id || item.id)))
              .filter((val) => !isNaN(val) && val > 0);
          }
        } catch (e) {
          console.warn("Gagal parse user_profile courses:", e);
        }
      }
    }
    
    // 2. Ubah tipe data ID target
    const targetId = Number(requestedCourseId);

    // 3. Validasi Keamanan:
    const checkAndSyncAccess = async () => {
      if (allowedCourses.includes(targetId)) {
        setIsAuthorized(true); 
        return;
      }

      // Jika belum ada di cache lokal (atau cache kosong), sync dari backend Katib Cloud secara real-time
      try {
        let customerId = "";
        const profileStr = localStorage.getItem("user_profile");
        if (profileStr) {
          const profile = JSON.parse(profileStr);
          customerId = profile.customer_id || profile.id || profile.user_id || "";
        }
        if (!customerId) {
          const cookieVal = Cookies.get("auth_session") || Cookies.get("token");
          if (cookieVal && !isNaN(Number(cookieVal))) customerId = cookieVal;
        }

        if (customerId) {
          const baseUrl = getApiBaseUrl();
          const token = process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || "DpacnJf3uEQeM7HN";

          const res = await fetch(`${baseUrl}/list/course_customer/${customerId}?t=${Date.now()}`, {
            headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            cache: "no-store",
          });

          if (res.ok) {
            const data = await res.json();
            const list = data.listData || [];
            if (Array.isArray(list)) {
              const freshIds = list
                .map((c: any) => Number(c.course_id))
                .filter((id: number) => !isNaN(id) && id > 0);
              localStorage.setItem("allowed_courses", JSON.stringify(freshIds));

              if (freshIds.includes(targetId)) {
                setIsAuthorized(true);
                return;
              }
            }
          }
        }
      } catch (e) {
        console.warn("Gagal sinkronisasi hak akses kelas terbaru:", e);
      }

      console.warn(`[Route Guard] Akses Ditolak. User tidak terdaftar pada Course ID: ${targetId}`);
      showToast('info', 'Mungkin Anda belum mendaftar di kelas ini.');
      setIsAuthorized(false);
    };

    checkAndSyncAccess();

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      clearInterval(intervalId);
    };
  }, [requestedCourseId, showToast]);

  // =======================================================================
  // VIEW 1: LOADING STATE (Layar putih bersih saat memeriksa)
  // =======================================================================
  if (isAuthorized === null) {
    return <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0a]" />;
  }

  // =======================================================================
  // VIEW 2: AKSES DITOLAK (Ubah menjadi Peluang Upselling)
  // =======================================================================
  if (isAuthorized === false) {
    return (
      <div className="flex flex-col items-center justify-center w-full min-h-[80vh] text-center p-6 bg-slate-50 dark:bg-[#0a0a0a]">
        
        {/* Ikon Gembok Estetik */}
        <div className="relative mb-6">
          <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full animate-pulse"></div>
          <div className="relative size-24 bg-white dark:bg-slate-800 rounded-full border-4 border-slate-100 dark:border-slate-700 flex items-center justify-center shadow-2xl">
             <span className="material-symbols-outlined text-[48px] text-blue-500">
               lock
             </span>
          </div>
        </div>

        <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white mb-3">
          Akses Kelas Terkunci
        </h2>
        
        <p className="text-slate-500 dark:text-slate-400 max-w-md text-sm md:text-base mb-8 leading-relaxed">
          Sepertinya Anda belum mendaftar di kelas ini. Jangan sampai ketinggalan materi berharganya! Tingkatkan keahlian Anda dengan mendaftar kelas ini sekarang.
        </p>

        {/* Tombol Aksi */}
        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <Link
            href="/home"
            className="px-8 py-3.5 bg-[#00BCD4] hover:bg-[#00acc1] text-white rounded-xl font-bold transition-all shadow-lg shadow-cyan-500/20 active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">
              shopping_cart
            </span>
            Daftar Kelas Ini
          </Link>
          
          <Link 
            href="/my-class" 
            className="px-8 py-3.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all flex items-center justify-center cursor-pointer"
          >
            Kembali ke Kelas Saya
          </Link>
        </div>
      </div>
    );
  }

  // =======================================================================
  // VIEW 3: AKSES DIIZINKAN (Render Halaman Course Player)
  // =======================================================================
  return <>{children}</>;
}
