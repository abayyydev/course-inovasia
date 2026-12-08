"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import Cookies from "js-cookie";

import { requestJson, buildAuthHeaders } from "@/lib/api"; 
// ✨ FIX: Import Toast Provider bawaan aplikasi Anda
import { useToast } from "@/components/ui/ToastProvider";
import { getApiBaseUrl } from "@/lib/api";
import { filterAndSortCurriculum } from "@/lib/curriculum";

const getBaseUrl = getApiBaseUrl;
const BASE_URL = getApiBaseUrl();

const getDisplayTitle = (title: string) => {
  if (!title) return "";
  if (title.includes("NgodingAI: Membangun Web Aplikasi Dalam Waktu Singkat") || title.includes("NgodingAI: Master GenAI & LLMs")) {
    return "NgodingAI: Belajar ngoding pakai AI, bangun project website dalam waktu singkat";
  }
  return title;
};

const getDynamicThumbnailUrl = (filename: string) => {
  if (!filename) return "";
  const cleanFilename = filename.replace(/^\//, "");
  const rawUrl = cleanFilename.startsWith("http")
    ? cleanFilename
    : `${getBaseUrl()}/thumbnail/course/${cleanFilename}`;

  return `/api/proxy-image?url=${encodeURIComponent(rawUrl)}`;
};

const getInstructorAvatar = (rawPhoto?: string | null, name?: string | null) => {
  if (rawPhoto && typeof rawPhoto === "string" && rawPhoto.trim()) {
    const trimmed = rawPhoto.trim();
    let fullUrl = trimmed;
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://") && !trimmed.startsWith("data:image")) {
      fullUrl = `${getBaseUrl()}/photo/user/${trimmed}`;
    }
    if (fullUrl.includes(".katib.cloud")) {
      return `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`;
    }
    return fullUrl;
  }
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "Instruktur")}&background=00BCD4&color=fff&bold=true`;
};

interface CatalogCourse {
  course_id: number;
  title: string;
  author_name: string | null;
  author_photo?: string | null;
  photo?: string | null;
  thumbnail: string;
  category_name: string;
  level_name: string;
  price: number;
  total_price: number;
}

const getCustomerId = () => {
  let customerId = Cookies.get("auth_session") || Cookies.get("token") || "";
  if (!customerId && typeof window !== "undefined") {
    try {
      const profileStr = localStorage.getItem("user_profile");
      if (profileStr) {
        const profile = JSON.parse(profileStr);
        customerId = profile.customer_id || profile.id || profile.user_id || customerId;
      }
    } catch (e) {
      console.warn("Gagal membaca profil dari storage");
    }
  }
  return customerId;
};

export default function MyClassPage() {
  // ✨ FIX: Inisialisasi fungsi pemanggil Toast
  const { showToast } = useToast();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [courses, setCourses] = useState<CatalogCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [progressMap, setProgressMap] = useState<Record<number, number>>({});
  const [actionMap, setActionMap] = useState<Record<number, "completed" | "need_quiz" | "continue">>({});
  
  // Catatan: State 'error' dan 'setError' sudah dihapus karena kita pakai Toast

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [allowedCourseIds, setAllowedCourseIds] = useState<number[]>([]);

  const fetchCourses = useCallback(async (page: number) => {
    setLoading(true);

    const ownerId = process.env.NEXT_PUBLIC_OWNER_ID;
    
    const getRealToken = () => {
      if (typeof window !== "undefined") {
        try {
          const profileStr = localStorage.getItem("user_profile");
          if (profileStr) {
            const profile = JSON.parse(profileStr);
            if (profile.token) return profile.token; 
          }
        } catch (e) {
          console.warn("Gagal membaca profil dari storage");
        }
      }
      return process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || "";
    };

    const validToken = getRealToken();

    if (!validToken) {
      // ✨ FIX: Gunakan Toast untuk menampilkan error
      showToast('error', "Akses ditolak. Token tidak ditemukan.");
      setLoading(false);
      return;
    }

    let myAllowedIds: number[] = [];
    if (typeof window !== "undefined") {
      try {
        const storedAllowed = localStorage.getItem('allowed_courses');
        if (storedAllowed) {
           myAllowedIds = JSON.parse(storedAllowed);
           setAllowedCourseIds(myAllowedIds);
        }
      } catch (e) {
        console.error("Gagal membaca allowed_courses", e);
      }
    }

    // ✨ SINKRONISASI OTOMATIS: Ambil daftar kelas terbaru siswa langsung dari backend Katib Cloud
    // Memungkinkan penambahan/pengurangan kelas cukup dengan me-refresh halaman (F5) tanpa perlu logout-login
    const customerId = getCustomerId();
    if (customerId && validToken) {
      try {
        const syncUrl = `${getBaseUrl()}/list/course_customer/${customerId}?t=${Date.now()}`;
        const syncRes = await fetch(syncUrl, {
          method: "GET",
          headers: buildAuthHeaders(validToken),
          cache: "no-store",
        });
        if (syncRes.ok) {
          const syncJson = await syncRes.json();
          const list = syncJson.listData || [];
          if (Array.isArray(list)) {
            const freshIds = list
              .map((c: any) => Number(c.course_id))
              .filter((id: number) => !isNaN(id) && id > 0);
            
            // Perbarui cache localStorage & state
            myAllowedIds = freshIds;
            setAllowedCourseIds(freshIds);
            localStorage.setItem('allowed_courses', JSON.stringify(freshIds));

            // Sinkronkan juga ke user_profile jika ada
            const profileStr = localStorage.getItem('user_profile');
            if (profileStr) {
              try {
                const profile = JSON.parse(profileStr);
                profile.course_ids = freshIds;
                localStorage.setItem('user_profile', JSON.stringify(profile));
              } catch (_) {}
            }
          }
        }
      } catch (syncErr) {
        console.warn("Gagal sinkronisasi allowed_courses via API, menggunakan cache lokal:", syncErr);
      }
    }

    try {
      const targetUrl = `${getBaseUrl()}/table/all_course/${ownerId}/${page}`;
      const data = await requestJson<any>(targetUrl, {
        method: "GET",
        headers: buildAuthHeaders(validToken),
      });

      const rawCourses = data.tableData || [];
      
      let secureCourses = rawCourses;
      if (myAllowedIds.length > 0) {
          secureCourses = rawCourses.filter((course: CatalogCourse) => 
              myAllowedIds.includes(course.course_id)
          );
      } else {
          secureCourses = []; 
      }

      setCourses(secureCourses);
      setTotalPages(data.totalPages || 1);

      // Inisialisasi progress awal dari cache localStorage jika ada
      const initialProgress: Record<number, number> = {};
      const initialAction: Record<number, "completed" | "need_quiz" | "continue"> = {};
      if (typeof window !== "undefined") {
        for (const course of secureCourses) {
          const cached = localStorage.getItem(`course_progress_${course.course_id}`);
          if (cached !== null) {
            initialProgress[course.course_id] = Number(cached);
          }
          const cachedAction = localStorage.getItem(`course_action_${course.course_id}`);
          if (cachedAction === "completed" || cachedAction === "need_quiz" || cachedAction === "continue") {
            initialAction[course.course_id] = cachedAction;
          }
        }
      }
      if (Object.keys(initialProgress).length > 0) {
        setProgressMap((prev) => ({ ...prev, ...initialProgress }));
      }
      if (Object.keys(initialAction).length > 0) {
        setActionMap((prev) => ({ ...prev, ...initialAction }));
      }

      // Ambil progres kurikulum aktual & status kuis per kelas secara paralel
      const customerId = getCustomerId();
      if (customerId && secureCourses.length > 0 && validToken) {
        Promise.allSettled(
          secureCourses.map(async (course: CatalogCourse) => {
            try {
              const timeStamp = new Date().getTime();
              const [curriculumRes, quizRes] = await Promise.allSettled([
                fetch(
                  `${getBaseUrl()}/detail/course_curriculum/${course.course_id}/${customerId}?t=${timeStamp}`,
                  {
                    method: "GET",
                    headers: {
                      Accept: "application/json",
                      Authorization: `Bearer ${validToken}`,
                    },
                    cache: "no-store",
                  }
                ),
                fetch(
                  `/api/course-quiz?courseId=${course.course_id}&customerId=${customerId}&t=${timeStamp}`,
                  {
                    method: "GET",
                    headers: {
                      Accept: "application/json",
                      Authorization: `Bearer ${validToken}`,
                    },
                    cache: "no-store",
                  }
                ),
              ]);

              let curriculumJson: any = null;
              if (curriculumRes.status === "fulfilled" && curriculumRes.value.ok) {
                curriculumJson = await curriculumRes.value.json().catch(() => null);
              }

              let quizList: any[] = [];
              if (quizRes.status === "fulfilled" && quizRes.value && quizRes.value.ok) {
                const qJson = await quizRes.value.json().catch(() => ({}));
                quizList = Array.isArray(qJson.listData) ? qJson.listData : [];
              }

              const publishedQuizzes = quizList.filter((q: any) => {
                const s = String(q?.status || "").trim().toLowerCase();
                return s === "publish" || s === "published";
              });
              const hasUnpassedQuiz = publishedQuizzes.some((q: any) => q.is_passed !== 1);

              // 🛡️ Susun urutan sekuensial seluruh item pembelajaran (materi & kuis) yang published
              // Jika section draft, seluruh materi di dalamnya otomatis tersembunyi
              const rawCurriculum: any[] = Array.isArray(curriculumJson?.detail?.curriculum)
                ? curriculumJson.detail.curriculum
                : [];

              const sortedSections = filterAndSortCurriculum(rawCurriculum);

              const sequenceItems: { type: "material" | "quiz"; id: string; isCompleted: boolean }[] = [];

              sortedSections.forEach((sec: any) => {
                const secId = Number(sec.section_id);
                const materials = sec.materials || [];

                materials.forEach((m: any) => {
                  sequenceItems.push({
                    type: "material",
                    id: String(m.material_id),
                    isCompleted: m.status === "completed",
                  });
                });

                const matchedQuiz = publishedQuizzes.find(
                  (q: any) => Number(q.section_id) === secId
                );
                if (matchedQuiz) {
                  sequenceItems.push({
                    type: "quiz",
                    id: `quiz-${matchedQuiz.quiz_id}`,
                    isCompleted: matchedQuiz.is_passed === 1,
                  });
                }
              });

              const totalItems = sequenceItems.length;
              const completedItems = sequenceItems.filter((item) => item.isCompleted).length;

              let pct = 0;
              if (totalItems > 0) {
                pct = Math.round((completedItems / totalItems) * 100);
              } else {
                pct = curriculumJson?.detail?.progress_summary?.percentage ?? 0;
              }

              // 🛡️ ATURAN INTEGRITAS PROGRES: Jika belum mengerjakan / belum lulus kuis publish, tidak boleh 100%
              if (hasUnpassedQuiz) {
                if (pct >= 100) pct = 95;
              } else if (totalItems > 0 && completedItems === totalItems) {
                pct = 100;
              }

              // EVALUASI LABEL STATUS CARD:
              // 1. "Selesai" jika semua kuis dan materi selesai
              // 2. "Kerjakan Quiz" jika item giliran saat ini (atau item belum selesai pertama) adalah kuis
              // 3. "Lanjutkan" jika setelah kuis masih harus membaca materi selanjutnya atau sedang membaca materi
              let action: "completed" | "need_quiz" | "continue" = "continue";
              if (!hasUnpassedQuiz && totalItems > 0 && completedItems === totalItems) {
                action = "completed";
              } else {
                const firstUnfinished = sequenceItems.find((item) => !item.isCompleted);
                if (firstUnfinished?.type === "quiz") {
                  action = "need_quiz";
                } else {
                  action = "continue";
                }
              }

              if (typeof window !== "undefined") {
                try {
                  localStorage.setItem(`course_progress_${course.course_id}`, String(pct));
                  localStorage.setItem(`course_action_${course.course_id}`, action);
                } catch (e) {}
              }

              return { courseId: course.course_id, percentage: pct, action };
            } catch (e) {
              // Abaikan error individual kelas
            }
            return null;
          })
        ).then((results) => {
          const newProgress: Record<number, number> = {};
          const newAction: Record<number, "completed" | "need_quiz" | "continue"> = {};
          results.forEach((r) => {
            if (r.status === "fulfilled" && r.value) {
              newProgress[r.value.courseId] = r.value.percentage;
              newAction[r.value.courseId] = r.value.action;
            }
          });
          if (Object.keys(newProgress).length > 0) {
            setProgressMap((prev) => ({ ...prev, ...newProgress }));
          }
          if (Object.keys(newAction).length > 0) {
            setActionMap((prev) => ({ ...prev, ...newAction }));
          }
        });
      }
    } catch (err: any) {
      console.error("Gagal mengambil data kelas:", err);
      // ✨ FIX: Tampilkan error via Toast melayang, bukan merusak UI halaman
      if (err.message?.includes("401") || err.message?.toLowerCase().includes("unauthorized")) {
        showToast('error', "Sesi Anda telah berakhir. Silakan login ulang.");
      } else {
        showToast('error', err.message || "Gagal memuat data kelas dari server.");
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]); // Jangan lupa masukkan showToast ke dependency array

  useEffect(() => {
    fetchCourses(currentPage);
  }, [currentPage, fetchCourses]);

  const filteredCourses = courses.filter((item) => {
    const displayTitle = getDisplayTitle(item.title);
    const authorName = item.author_name || "Anonymous";
    
    const matchesSearch =
      displayTitle.toLowerCase().includes(search.toLowerCase()) ||
      authorName.toLowerCase().includes(search.toLowerCase());

    let category = "All";
    if (
      displayTitle.toLowerCase().includes("ngoding") ||
      displayTitle.toLowerCase().includes("ai")
    ) {
      category = "AI";
    }

    const matchesFilter = filter === "All" || category === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="p-6 md:p-10 min-h-screen">
      {/* ================= HEADER & SEARCH ================= */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-2">
            My Courses
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm md:text-base">
            Lanjutkan progres belajar Anda dan kumpulkan tugas praktik yang diberikan.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="relative w-full sm:w-80">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kelas Anda..."
              className="pl-10 pr-4 py-2.5 w-full bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#00BCD4]/20 shadow-sm text-sm outline-none transition-all focus:border-[#00BCD4]"
            />
          </div>
        </div>
      </div>

      {/* ================= SECTION 1: DAFTAR KELAS ================= */}
      <div className="mb-14">
        {/* HEADER SECTION & INFO JUMLAH KELAS */}
        <div className="flex items-center justify-between mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#00BCD4]/10 rounded-lg flex items-center justify-center">
              <span className="material-symbols-outlined text-[#00BCD4]">
                library_books
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">
              Kelas Saya
            </h2>
          </div>

          {/* Tombol Segarkan & Badge Jumlah Kelas */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => fetchCourses(currentPage)}
              disabled={loading}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 active:scale-95 cursor-pointer disabled:opacity-50"
              title="Segarkan daftar kelas terbaru dari server"
            >
              <span className={`material-symbols-outlined text-base ${loading ? 'animate-spin text-[#00BCD4]' : ''}`}>
                refresh
              </span>
              <span className="hidden sm:inline">Segarkan Kelas</span>
            </button>

            {!loading && (
              <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-4 py-1.5 rounded-full border border-slate-200 dark:border-slate-700">
                <span className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                  Total:{" "}
                  <span className="text-[#00BCD4]">
                    {filteredCourses.length}
                  </span>{" "}
                  Kelas Aktif
                </span>
              </div>
            )}
          </div> 
        </div>

        {/* ✨ FIX: Blok alert merah (error state) dihilangkan agar UI tetap bersih */}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white dark:bg-[#151e2c] rounded-2xl border border-slate-200 dark:border-white/5 h-80 animate-pulse overflow-hidden flex flex-col"
              >
                <div className="h-48 bg-slate-200 dark:bg-slate-800/50 w-full" />
                <div className="p-5 space-y-4 flex-1">
                  <div className="h-5 bg-slate-200 dark:bg-slate-800/50 w-3/4 rounded" />
                  <div className="mt-auto pt-4 border-t border-slate-100 dark:border-white/5 flex gap-3">
                    <div className="size-8 rounded-full bg-slate-200 dark:bg-slate-800/50 shrink-0" />
                    <div className="h-4 bg-slate-200 dark:bg-slate-800/50 w-1/2 rounded self-center" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredCourses.map((item) => {
              const displayTitle = getDisplayTitle(item.title);
              const thumbUrl = getDynamicThumbnailUrl(item.thumbnail || "");

              return (
                <Link
                  href={`/course/${item.course_id}`}
                  key={item.course_id}
                  className="group bg-white dark:bg-[#151e2c] rounded-2xl border border-slate-200 dark:border-white/5 shadow-sm hover:shadow-2xl hover:shadow-[#00BCD4]/10 hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden h-full relative"
                >
                  <div className="aspect-video w-full relative bg-slate-800 overflow-hidden">
                    {thumbUrl ? (
                      <Image
                        src={thumbUrl}
                        alt={displayTitle}
                        fill
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        unoptimized={true}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-slate-700 to-slate-900 group-hover:scale-105 transition-transform duration-500">
                        <div className="text-center p-4">
                          <span className="material-symbols-outlined text-slate-500 text-4xl mb-2 opacity-50">
                            image
                          </span>
                          <h4 className="text-xl font-black text-slate-400/80 tracking-widest line-clamp-1">
                            {displayTitle.substring(0, 3).toUpperCase()}
                          </h4>
                        </div>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/40 transition-colors duration-300 z-10 flex items-center justify-center">
                      <div className="size-12 rounded-full bg-[#00BCD4] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 shadow-lg">
                        <span className="material-symbols-outlined text-[24px] ml-1">
                          play_arrow
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 flex flex-col flex-1">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug group-hover:text-[#00BCD4] transition-colors mb-2 line-clamp-2">
                      {displayTitle}
                    </h3>

                    {/* Progress Bar Kartu Kelas */}
                    <div className="mt-auto pt-2 pb-3 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                        <span>Progres Belajar</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">
                          {progressMap[item.course_id] ?? 0}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 rounded-full ${
                            (actionMap[item.course_id] === "completed" || (progressMap[item.course_id] ?? 0) >= 100)
                              ? "bg-emerald-500"
                              : actionMap[item.course_id] === "need_quiz"
                                ? "bg-purple-500"
                                : "bg-[#00BCD4]"
                          }`}
                          style={{ width: `${progressMap[item.course_id] ?? 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-white/5">
                      <div className="flex items-center gap-3">
                        <div className="relative size-8 rounded-full overflow-hidden shrink-0 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/5 flex items-center justify-center">
                          <Image
                            src={getInstructorAvatar(
                              (item as any).photo || item.author_photo,
                              item.author_name
                            )}
                            alt={item.author_name || "Instructor"}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-widest mb-0.5">
                            Instructor
                          </span>
                          <p className="text-sm font-bold text-slate-700 dark:text-slate-300 truncate max-w-30 sm:max-w-37.5">
                            {item.author_name || "Anonymous"}
                          </p>
                        </div>
                      </div>
                      
                      {(() => {
                        const currentAction =
                          actionMap[item.course_id] ||
                          ((progressMap[item.course_id] ?? 0) >= 100 ? "completed" : "continue");

                        if (currentAction === "completed") {
                          return (
                            <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
                              <span className="material-symbols-outlined text-[13px] leading-none">
                                check_circle
                              </span>
                              Selesai
                            </div>
                          );
                        }

                        if (currentAction === "need_quiz") {
                          return (
                            <div className="text-[10px] font-bold text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs animate-pulse">
                              <span className="material-symbols-outlined text-[13px] leading-none text-purple-600 dark:text-purple-400">
                                quiz
                              </span>
                              Kerjakan Quiz
                            </div>
                          );
                        }

                        return (
                          <div className="text-[10px] font-bold text-[#00BCD4] bg-[#00BCD4]/10 border border-[#00BCD4]/20 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
                            <span className="material-symbols-outlined text-[13px] leading-none">
                              play_circle
                            </span>
                            Lanjutkan
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="col-span-full py-16 flex flex-col items-center justify-center text-center bg-slate-50 dark:bg-slate-800/20 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
            <div className="size-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-3xl text-slate-400">
                search_off
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-1">
              Belum Ada Kelas
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm max-w-sm">
              Anda belum terdaftar di kelas manapun. Silakan jelajahi katalog kelas kami atau hubungi admin.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
