"use client";

import React, { useState, useEffect, useCallback } from "react";
import { DM_Sans } from "next/font/google";
// ✨ FIX: js-cookie dihapus karena token murni dari ENV

import { BASE_URL, requestJson, buildJsonHeaders } from "@/lib/api";

const googleSansAlt = DM_Sans({ subsets: ['latin'], weight: ['400', '500', '700', '800'] });

interface EvaluationTabProps {
  showToast: (message: string, type: "error" | "success" | "loading") => void;
}

interface PendingCourse {
  course_id: number;
  batch_id: number;
  title: string;
  instructor: string;
  date?: string;
}

interface ReviewHistory {
  testi_id: number;
  customer_id: number;
  course: string;
  rating: number;
  testimoni: string;
}

export default function EvaluationTab({ showToast }: EvaluationTabProps) {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  
  const [selectedCourse, setSelectedCourse] = useState<PendingCourse | null>(null);
  
  const [pendingList, setPendingList] = useState<PendingCourse[]>([]);
  const [isLoadingPending, setIsLoadingPending] = useState(false);
  
  const [historyList, setHistoryList] = useState<ReviewHistory[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  const ownerId = Number(process.env.NEXT_PUBLIC_OWNER_ID || 4409);

  const getCustomerId = useCallback(() => {
    if (typeof window !== "undefined") {
      const profileStr = localStorage.getItem("user_profile");
      if (profileStr) {
        try {
          const profile = JSON.parse(profileStr);
          return profile.id || profile.user_id || 0; 
        } catch {
          return 0;
        }
      }
    }
    return 0;
  }, []);

  // ✨ FIX: Ambil token murni HANYA dari ENV
  const getAuthToken = useCallback(() => {
    return process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || "";
  }, []);

  // ==========================================
  // FETCH DAFTAR MENUNGGU EVALUASI
  // ==========================================
  const fetchPendingEvaluations = useCallback(async () => {
    setIsLoadingPending(true);
    try {
      // TODO: Endpoint untuk pending list saat sudah ada
      setPendingList([]); 
    } catch (error) {
      console.error("Gagal menarik daftar evaluasi tertunda:", error);
    } finally {
      setIsLoadingPending(false);
    }
  }, []);

  // ==========================================
  // FETCH RIWAYAT ULASAN
  // ==========================================
  const fetchHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    try {
      const token = getAuthToken();
      
      // ✨ FIX: Cegah pemanggilan API jika ENV token kosong (Early Return)
      if (!token) {
        console.warn("[Evaluasi] NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN kosong. Membatalkan request.");
        setHistoryList([]);
        return; 
      }

      const customerId = getCustomerId();
      if (!customerId) return;

      const endpoint = `${BASE_URL}/list/course_testimoni/${ownerId}`;

      const json = await requestJson<{ listData?: ReviewHistory[] }>(endpoint, {
        headers: buildJsonHeaders(token)
      });

      if (json.listData && Array.isArray(json.listData)) {
        const myReviews = json.listData.filter(
          (item: ReviewHistory) => Number(item.customer_id) === Number(customerId)
        );
        setHistoryList(myReviews);
      }
    } catch (error: any) {
      console.error("Gagal menarik riwayat ulasan:", error.message || error);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [ownerId, getCustomerId, getAuthToken]);

  useEffect(() => {
    fetchPendingEvaluations();
    fetchHistory();
  }, [fetchPendingEvaluations, fetchHistory]);

  const handleOpenReview = (course: PendingCourse) => {
    setSelectedCourse(course);
    setRating(0);
    setFeedback("");
  };

  // ==========================================
  // SUBMIT ULASAN KE BACKEND
  // ==========================================
  const handleSubmitEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;

    setIsSubmittingRating(true);
    showToast('Mengirim ulasan Anda...', 'loading');
    
    try {
      const token = getAuthToken();

      if (!token) {
        throw new Error("Konfigurasi Server Error: Token ENV tidak ditemukan.");
      }

      const customerId = getCustomerId();
      const endpoint = `${BASE_URL}/add/course_testimoni`;

      const payload = {
        owner_id: ownerId,
        course_id: Number(selectedCourse.course_id),
        batch_id: Number(selectedCourse.batch_id),
        customer_id: Number(customerId),
        rating: rating,
        testimoni: feedback.trim()
      };

      const result = await requestJson<{ data?: { success: boolean; message?: string } }>(endpoint, {
        method: "POST",
        headers: buildJsonHeaders(token),
        body: JSON.stringify(payload),
      });

      if (result.data?.success || (result as any).status === "success") {
        showToast('Terima kasih! Ulasan Anda berhasil disimpan.', 'success');
        
        setPendingList(prev => prev.filter(c => c.course_id !== selectedCourse.course_id));
        setSelectedCourse(null);
        
        fetchHistory();
      } else {
        throw new Error(result.data?.message || "Gagal menyimpan ulasan.");
      }
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      showToast(err.message, 'error');
    } finally {
      setIsSubmittingRating(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-700 pb-6">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Ulasan & Evaluasi</h3>
          <p className="text-sm text-slate-500 mt-1">Berikan penilaian untuk kelas yang telah Anda selesaikan.</p>
        </div>
        <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 px-4 py-2 rounded-xl font-bold text-sm">
          <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
          {historyList.length} Ulasan Diberikan
        </div>
      </div>

      {/* FORM MODAL / EXPANDED VIEW */}
      {selectedCourse && (
        <div className="bg-white dark:bg-slate-900 border-2 border-amber-400/50 shadow-xl shadow-amber-500/10 rounded-3xl p-6 md:p-8 relative overflow-hidden animate-in fade-in zoom-in-95 duration-300">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-linear-to-r from-amber-400 to-orange-500"></div>
          <button 
            onClick={() => setSelectedCourse(null)}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-full transition-colors"
          >
            <span className="material-symbols-outlined text-[20px] block">close</span>
          </button>

          <div className="text-center mb-8 mt-2">
            <span className="material-symbols-outlined text-[48px] text-amber-400 mb-2">rate_review</span>
            <h4 className={`text-xl font-extrabold text-slate-900 dark:text-white mb-2 ${googleSansAlt.className}`}>
              Evaluasi Kelas
            </h4>
            <p className="text-sm text-slate-500 font-medium">Anda sedang menilai kelas:</p>
            <p className="text-base font-bold text-[#00BCD4] mt-1">{selectedCourse.title}</p>
          </div>

          <form onSubmit={handleSubmitEvaluation} className="space-y-8 max-w-2xl mx-auto">
            <div className="flex flex-col items-center justify-center py-8 border border-slate-200 dark:border-slate-700 rounded-2xl bg-slate-50/50 dark:bg-slate-800/50 shadow-inner">
              <p className="text-sm font-bold text-slate-600 dark:text-slate-300 mb-6">Seberapa puas Anda dengan kelas ini?</p>
              <div className="flex items-center gap-2 md:gap-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    className="p-1 transition-transform hover:scale-110 active:scale-95 outline-none"
                  >
                    <span className={`material-symbols-outlined text-[40px] md:text-[56px] transition-colors ${
                      (hoveredRating || rating) >= star 
                      ? 'text-amber-400 drop-shadow-sm' 
                      : 'text-slate-200 dark:text-slate-700' 
                    }`} style={{ fontVariationSettings: `'FILL' ${(hoveredRating || rating) >= star ? 1 : 0}` }}>
                      star
                    </span>
                  </button>
                ))}
              </div>
              <p className="text-xs font-extrabold text-amber-500 mt-5 uppercase tracking-wider h-4">
                {rating === 1 && "Sangat Kurang 😞"}
                {rating === 2 && "Kurang Baik 😕"}
                {rating === 3 && "Cukup Baik 😐"}
                {rating === 4 && "Sangat Baik 🙂"}
                {rating === 5 && "Luar Biasa Memuaskan! 🤩"}
                {rating === 0 && "Pilih Bintang"}
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block ml-1">Komentar & Masukan (Wajib)</label>
              <textarea 
                required
                rows={4} 
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Ceritakan pengalaman Anda mengikuti kelas ini..." 
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3.5 text-sm font-medium text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 outline-none resize-none transition-all shadow-sm" 
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button 
                type="submit"
                disabled={rating === 0 || feedback.trim() === "" || isSubmittingRating} 
                className={`px-8 py-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 w-full md:w-auto ${rating > 0 && feedback.trim() !== "" ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-lg shadow-amber-500/25 active:scale-95' : 'bg-slate-100 text-slate-400 cursor-not-allowed dark:bg-slate-800 dark:text-slate-600'} ${googleSansAlt.className}`}
              >
                {isSubmittingRating ? (
                  <span className="size-5 border-2 border-white/30 border-t-white rounded-full animate-spin block"></span>
                ) : (
                  <span className="material-symbols-outlined text-[20px]">send</span>
                )}
                {isSubmittingRating ? 'Mengirim...' : 'Kirim Ulasan Sekarang'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DAFTAR MENUNGGU EVALUASI */}
      {!selectedCourse && (
        <section>
          <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">pending_actions</span>
            Menunggu Evaluasi ({pendingList.length})
          </h4>
          
          {isLoadingPending ? (
            <div className="flex items-center justify-center py-12">
              <span className="size-8 border-4 border-slate-200 border-t-amber-500 rounded-full animate-spin"></span>
            </div>
          ) : pendingList.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingList.map((course) => (
                <div key={course.course_id} className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div>
                    <span className="text-[10px] font-bold text-amber-500 bg-amber-50 dark:bg-amber-500/10 px-2 py-1 rounded-md mb-3 inline-block">Belum Dinilai</span>
                    <h5 className="font-bold text-slate-900 dark:text-white text-base leading-snug line-clamp-2">{course.title}</h5>
                    <p className="text-xs text-slate-500 mt-2 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[14px]">person</span> {course.instructor}
                    </p>
                  </div>
                  <button 
                    onClick={() => handleOpenReview(course)}
                    className="mt-6 w-full py-2.5 bg-[#00BCD4]/10 hover:bg-[#00BCD4] text-[#00BCD4] hover:text-white rounded-xl text-sm font-bold transition-colors flex justify-center items-center gap-1.5"
                  >
                    Beri Penilaian <span className="material-symbols-outlined text-[18px]">edit_square</span>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-slate-50 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-8 text-center flex flex-col items-center justify-center">
              <span className="material-symbols-outlined text-[48px] text-slate-300 dark:text-slate-600 mb-3">done_all</span>
              <p className="text-slate-500 font-medium text-sm">Hebat! Anda telah memberikan ulasan untuk semua kelas yang diselesaikan.</p>
            </div>
          )}
        </section>
      )}

      {/* RIWAYAT ULASAN DARI API */}
      {!selectedCourse && (
        <section className="pt-4 border-t border-slate-100 dark:border-slate-800/50">
          <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">history</span>
            Riwayat Ulasan Anda
          </h4>

          {isLoadingHistory ? (
            <div className="flex items-center justify-center py-8">
              <span className="size-6 border-2 border-slate-200 border-t-amber-500 rounded-full animate-spin"></span>
            </div>
          ) : historyList.length > 0 ? (
            <div className="space-y-4">
              {historyList.map((review, idx) => (
                <div key={`${review.testi_id}-${idx}`} className="bg-white dark:bg-slate-800/30 border border-slate-100 dark:border-slate-700 rounded-2xl p-5 flex flex-col sm:flex-row gap-5">
                  <div className="flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 rounded-xl p-4 min-w-25 border border-slate-100 dark:border-slate-700">
                    <span className="text-3xl font-extrabold text-slate-900 dark:text-white mb-1">{review.rating}<span className="text-lg text-slate-400">/5</span></span>
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <span key={i} className={`material-symbols-outlined text-[14px] ${i < review.rating ? 'text-amber-400' : 'text-slate-200 dark:text-slate-700'}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                          star
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col justify-center">
                    <h5 className="font-bold text-slate-900 dark:text-white text-sm mb-1">{review.course || "Kelas Terdaftar"}</h5>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed italic">
                      &quot;{review.testimoni || 'Tidak ada komentar tertulis.'}&quot;
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 italic">Belum ada riwayat ulasan.</p>
          )}
        </section>
      )}

    </div>
  );
}