"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import Cookies from "js-cookie";
import { useParams } from "next/navigation"; // 1. Import useParams
import { useAssignments, AssignmentData } from "@/hooks/useAssignments";
import AssignmentTable from "@/components/assignments/AssignmentTable";
import AssignmentFormModal from "@/components/assignments/AssignmentFormModal";
import AssignmentDeleteModal from "@/components/assignments/AssignmentDeleteModal";

export default function AssignmentsTab() {

  const params = useParams();
  const courseId = Number(params?.courseId || params?.id) || 0;

  const {
    assignments,
    loading,
    isProcessing,
    currentPage,
    setCurrentPage,
    totalPages,
    totalRecords, 
    searchQuery,
    setSearchQuery,
    isSearching,
    submitAssignment,
    deleteAssignment,
    fetchAssignments,
  } = useAssignments(courseId);

  // STATE UNTUK MODAL
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [formData, setFormData] = useState<Partial<AssignmentData>>({});
  const [deleteId, setDeleteId] = useState<number | null>(null);

  // STATE SERTIFIKAT KELAS & REFRESH REAKTIF
  const [certStatus, setCertStatus] = useState<"loading" | "issued" | "pending_review" | "not_submitted">("loading");
  const [certData, setCertData] = useState<any>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Helper untuk Customer ID
  const getCustomerId = () => {
    if (typeof window !== "undefined") {
      try {
        const profileStr = localStorage.getItem("user_profile");
        if (profileStr) {
          const profile = JSON.parse(profileStr);
          if (profile.customer_id) return String(profile.customer_id);
          if (profile.id) return String(profile.id);
          if (profile.user_id) return String(profile.user_id);
        }
      } catch (e) {
        console.warn("Gagal membaca user_profile");
      }
    }
    const cookieId = Cookies.get("auth_session") || Cookies.get("token") || "";
    if (cookieId && !isNaN(Number(cookieId))) return cookieId;
    return "";
  };

  // Pengecekan status E-Certificate kelas secara langsung dan tanpa cache
  const checkCourseCertificate = useCallback(async () => {
    if (!courseId) return;
    const customerId = getCustomerId();

    if (!customerId) {
      const hasReviewed = assignments.some((a) => a.reviewed === "yes");
      if (hasReviewed) {
        setCertStatus("issued");
      } else if (assignments.length > 0) {
        setCertStatus("pending_review");
      } else {
        setCertStatus("not_submitted");
      }
      return;
    }

    try {
      const timestamp = Date.now();
      // 1. Cek langsung endpoint detail sertifikat per course
      const res = await fetch(`/api/certificate?courseId=${courseId}&customerId=${customerId}&t=${timestamp}`, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        const cert = json?.detail?.data || json?.detail || json?.data || json;
        const status = cert?.certificate_status || cert?.status;
        if (status === "issued" || cert?.issued || cert?.certificate_id || cert?.instructor_sign) {
          setCertStatus("issued");
          setCertData(cert);
          return;
        }
      }

      // 2. Cek list sertifikat peserta
      const listRes = await fetch(`/api/certificate?customerId=${customerId}&t=${timestamp}`, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      if (listRes.ok) {
        const listJson = await listRes.json().catch(() => ({}));
        const list = listJson?.listData || listJson?.data || [];
        if (Array.isArray(list)) {
          const matched = list.find(
            (item: any) =>
              String(item.course_id) === String(courseId) &&
              (item.certificate_status === "issued" || item.status === "issued" || item.issued)
          );
          if (matched) {
            setCertStatus("issued");
            setCertData(matched);
            return;
          }
        }
      }

      // 3. Fallback evaluasi dari status review tugas tabel
      const hasReviewed = assignments.some((a) => a.reviewed === "yes");
      if (hasReviewed) {
        setCertStatus("issued");
      } else if (assignments.length > 0) {
        setCertStatus("pending_review");
      } else {
        setCertStatus("not_submitted");
      }
    } catch (err) {
      console.warn("Gagal cek status sertifikat:", err);
      const hasReviewed = assignments.some((a) => a.reviewed === "yes");
      if (hasReviewed) {
        setCertStatus("issued");
      } else if (assignments.length > 0) {
        setCertStatus("pending_review");
      } else {
        setCertStatus("not_submitted");
      }
    }
  }, [courseId, assignments]);

  useEffect(() => {
    checkCourseCertificate();
  }, [checkCourseCertificate]);

  // STATE TOAST MODERN
  const [toast, setToast] = useState<{ message: string; type: "error" | "success" | "loading" } | null>(null);
  const toastTimer = useRef<NodeJS.Timeout | null>(null);

  const showToast = (message: string, type: "error" | "success" | "loading" = "error") => {
    setToast({ message, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    if (type !== "loading") {
      toastTimer.current = setTimeout(() => setToast(null), 3500);
    }
  };

  // Handler Refresh Sinkronisasi Tugas & Sertifikat Manual
  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    showToast("Menyinkronkan data tugas & status sertifikat...", "loading");
    try {
      await Promise.allSettled([
        fetchAssignments(currentPage, searchQuery),
        checkCourseCertificate(),
      ]);
      showToast("Data tugas & sertifikat berhasil diperbarui!", "success");
    } catch (e) {
      showToast("Gagal menyinkronkan data.", "error");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleOpenAdd = () => {
    setModalMode("add");
    setFormData({ project_title: "", git_repo: "", deployment_url: "", description: "" });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: AssignmentData) => {
    setModalMode("edit");
    // Penyesuaian mapping URL repo (tergantung key yang dikembalikan API Anda)
    setFormData({ ...item, git_repo: item.git_repo_url || item.git_repo });
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.project_title || !formData.description) {
      showToast("Judul Proyek dan Deskripsi wajib diisi!", "error");
      return;
    }

    // ✨ OPTIMISTIC UI: Tutup modal seketika (0ms delay)
    setIsModalOpen(false);
    showToast(
      modalMode === "add" ? "Tugas berhasil ditambahkan!" : "Perubahan tugas berhasil disimpan!",
      "success"
    );

    // Sisipkan owner_id dari Environment Variable
    const finalPayload = {
      ...formData,
      course_id: courseId,
      owner_id: Number(process.env.NEXT_PUBLIC_OWNER_ID) || 4409, 
    };

    // Kirim finalPayload (proses API berjalan di background dengan optimistic local state)
    const rawResult: any = await submitAssignment(modalMode, finalPayload);
    
    const isSuccess = typeof rawResult === "object" ? rawResult.success : rawResult === true;
    const message = typeof rawResult === "object" ? rawResult.message : isSuccess ? "Berhasil disimpan!" : "Gagal menyimpan.";

    if (isSuccess) {
      checkCourseCertificate();
    } else {
      // Jika server gagal, tampilkan toast error (state sudah otomatis di-rollback)
      showToast(message, "error"); 
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    const targetId = deleteId;
    
    // ✨ OPTIMISTIC UI: Tutup modal seketika (0ms delay)
    setDeleteId(null);
    showToast("Tugas berhasil dihapus!", "success");

    const rawResult: any = await deleteAssignment(targetId);
    const isSuccess = typeof rawResult === "object" ? rawResult.success : rawResult === true;
    const message = typeof rawResult === "object" ? rawResult.message : isSuccess ? "Berhasil dihapus!" : "Gagal menghapus.";

    if (isSuccess) {
      checkCourseCertificate();
    } else {
      // Jika server gagal, tampilkan error (state di-rollback)
      showToast(message, "error");
    }
  };

  return (
    <div className="animate-fade-in relative pb-10">
      
      {/* MODERN TOAST UI DENGAN Z-INDEX DEWA */}
      <div
        className={`fixed top-8 left-1/2 -translate-x-1/2 z-9999 transition-all duration-500 ease-out flex items-center gap-3.5 px-6 py-4 rounded-[25px] shadow-2xl border backdrop-blur-xl ${
          toast
            ? "opacity-100 translate-y-0 scale-100"
            : "opacity-0 -translate-y-12 scale-95 pointer-events-none"
        } ${
          toast?.type === "success"
            ? "bg-emerald-600/80 border-emerald-400/30 text-white shadow-emerald-500/20"
            : toast?.type === "error"
            ? "bg-red-600/80 border-red-400/30 text-white shadow-red-500/20"
            : "bg-slate-800/80 dark:bg-slate-700/80 border-slate-500/30 text-white shadow-slate-900/30"
        }`}
      >
        <span className={`material-symbols-outlined text-[24px] ${toast?.type === 'loading' ? 'animate-spin text-slate-300' : ''}`}>
          {toast?.type === "success" ? "check_circle" : toast?.type === "error" ? "error" : "sync"}
        </span>
        <span className="text-[15px] font-bold tracking-wide">
          {toast?.message}
        </span>
      </div>

      {/* HEADER PAGE */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
            <span className="material-symbols-outlined text-[#00BCD4] text-[32px]">
              assignment
            </span>
            Kumpulkan Tugas Praktik
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Kelola dan pantau seluruh pengumpulan tugas praktik Anda di sini.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer disabled:opacity-50"
            title="Segarkan data tugas dan status sertifikat terbaru"
          >
            <span className={`material-symbols-outlined text-[18px] ${isRefreshing ? 'animate-spin text-[#00BCD4]' : ''}`}>
              refresh
            </span>
            <span>{isRefreshing ? "Menyinkronkan..." : "Segarkan"}</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="flex-1 sm:flex-initial px-5 py-2.5 bg-[#00BCD4] hover:bg-[#00acc1] text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 active:scale-95 whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">add_box</span>
            <span>Kumpulkan Tugas Baru</span>
          </button>
        </div>
      </div>

      {/* BANNER INFORMASI SERTIFIKAT DINAMIS */}
      {certStatus === "issued" ? (
        <div className="mb-6 p-4.5 sm:p-5 rounded-3xl bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-cyan-500/15 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-[#12222e] border-2 border-emerald-500/30 dark:border-emerald-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-in fade-in">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="size-11 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5 sm:mt-0 shadow-inner">
              <span className="material-symbols-outlined text-[26px]">workspace_premium</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  E-Certificate Kelulusan Resmi Anda Sudah Terbit! 🎓
                </h4>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500 text-white uppercase tracking-wider">
                  Tersedia
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                Selamat! Tugas praktik Anda telah selesai dievaluasi oleh mentor dan sertifikat digital kelulusan telah diterbitkan. Anda dapat langsung membuka, mencetak, atau mengunduhnya di tab sertifikat profil.
              </p>
            </div>
          </div>

          <Link
            href="/profile?tab=certificates"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-emerald-500/20 flex items-center gap-2 shrink-0 self-stretch sm:self-auto justify-center active:scale-95 transition-all cursor-pointer"
          >
            <span>Buka E-Certificate</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>
      ) : certStatus === "pending_review" ? (
        <div className="mb-6 p-4.5 sm:p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/15 dark:from-amber-950/30 dark:via-orange-950/20 dark:to-amber-950/30 border border-amber-500/30 dark:border-amber-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-in fade-in">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="size-11 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0 text-amber-600 dark:text-amber-400 mt-0.5 sm:mt-0 shadow-inner">
              <span className="material-symbols-outlined text-[24px]">pending_actions</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Tugas Sedang Dalam Proses Evaluasi Mentor
                </h4>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-white uppercase tracking-wider animate-pulse">
                  Menunggu Review
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                Tugas praktik telah kami terima. E-Certificate kelulusan akan otomatis aktif dan terbit begitu mentor selesai memberikan evaluasi dan skor pada tugas Anda.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-stretch sm:self-auto">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="px-3.5 py-2.5 rounded-xl border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 hover:bg-amber-100/50 text-xs font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <span className={`material-symbols-outlined text-[16px] ${isRefreshing ? 'animate-spin' : ''}`}>refresh</span>
              <span>Cek Ulang</span>
            </button>
            <Link
              href="/profile?tab=certificates"
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-bold shadow-md shadow-amber-500/20 flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
            >
              <span>Tab Sertifikat</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-[#00BCD4]/10 border border-cyan-500/20 dark:border-cyan-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-[#00BCD4]/20 border border-[#00BCD4]/30 flex items-center justify-center shrink-0 text-[#00BCD4]">
              <span className="material-symbols-outlined text-[20px]">assignment_turned_in</span>
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Klaim E-Certificate Kelulusan Resmi
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                Setelah tugas praktik Anda selesai dikumpulkan dan dievaluasi mentor, sertifikat digital resmi akan otomatis terbit.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-3.5 py-1.5 rounded-lg bg-[#00BCD4] hover:bg-[#00acc1] text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 shrink-0 self-end sm:self-auto cursor-pointer"
          >
            <span>Kumpulkan Tugas</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-[#111111] rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* TOOLBAR */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="relative w-full md:w-96 group">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#00BCD4] transition-colors material-symbols-outlined text-[22px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul proyek secara live..."
              className="w-full pl-12 pr-10 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:border-[#00BCD4] focus:ring-4 focus:ring-[#00BCD4]/10 outline-none transition-all font-semibold text-sm placeholder:font-normal text-slate-700 dark:text-white"
            />
            {isSearching && (
              <span className="absolute right-4 top-1/2 -translate-y-1/2 size-5 border-2 border-slate-300 border-t-[#00BCD4] rounded-full animate-spin"></span>
            )}
          </div>
        </div>

        {/* KOMPONEN TABEL */}
        <AssignmentTable 
           assignments={assignments}
           loading={loading}
           isSearching={isSearching}
           onEdit={handleOpenEdit}
           onDelete={(id: number) => setDeleteId(id)}
           currentPage={currentPage}
           totalPages={totalPages}
           totalRecords={totalRecords}
           setCurrentPage={setCurrentPage}
        />
      </div>

      {/* MODAL FORM & DELETE */}
      <AssignmentFormModal 
         isOpen={isModalOpen}
         mode={modalMode}
         formData={formData}
         setFormData={setFormData}
         onClose={() => setIsModalOpen(false)}
         onSubmit={handleFormSubmit}
         isProcessing={isProcessing}
      />

      <AssignmentDeleteModal 
         deleteId={deleteId}
         onClose={() => setDeleteId(null)}
         onConfirm={confirmDelete}
         isProcessing={isProcessing}
      />
      
    </div>
  );
}