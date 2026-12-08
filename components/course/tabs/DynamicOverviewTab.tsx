"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { DM_Sans } from "next/font/google";
import Cookies from "js-cookie";
import { getApiBaseUrl } from "@/lib/api";
import {
  SiHtml5,
  SiJavascript,
  SiTailwindcss,
  SiNodedotjs,
  SiGithub,
  SiVercel,
} from "react-icons/si";
import { FaCss3Alt } from "react-icons/fa";

const googleSansAlt = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
});

interface RoadmapItem {
  id: string | number;
  title: string;
  deskripsi: string;
  items: string[];
  step_order: number;
}

interface CourseOverviewData {
  about: string;
  tools: string[];
  audience: string[];
  instructor: string;
  role: string;
  bio: string;
  photo: string;
  roadmap: RoadmapItem[];
}

const fallbackData: CourseOverviewData = {
  about: "Deskripsi kelas sedang dipersiapkan oleh instruktur.",
  tools: [],
  audience: [],
  instructor: "Instruktur Pengajar",
  role: "Mentor Kelas",
  bio: "Instruktur ahli di bidangnya yang siap membantu perjalanan belajarmu.",
  photo: "",
  roadmap: [],
};

// ==========================================
// HELPER TANGGUH: PARSE ITEMS, RICH TEXT, & FOTO
// ==========================================

// Helper 1: Mengonversi items array/string
function parseItems(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch {
      return value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

// ✨ Helper 2: Penyelamat Teks Ngederet (Auto-HTML)
function formatRichText(text: string): string {
  if (!text) return "";
  // Jika teks tidak memiliki tag pembuka HTML sama sekali, berarti ini plain text dengan \n
  if (!/<[a-z][\s\S]*>/i.test(text)) {
    // Ubah \n menjadi tag <br /> agar jarak antar baris rapi dan proporsional
    return text.replace(/\n/g, "<br />");
  }
  // Jika sudah HTML (dari TipTap/Quill), biarkan apa adanya
  return text;
}

// ✨ Helper 3: Normalisasi URL Foto Instruktur (mendukung key "photo" full URL maupun nama file, serta routing lewat proxy Katib)
function formatInstructorPhoto(rawPhoto: unknown, baseUrl: string): string {
  if (!rawPhoto || typeof rawPhoto !== "string") return "";
  const trimmed = rawPhoto.trim();
  if (!trimmed) return "";

  let fullUrl = trimmed;
  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://") && !trimmed.startsWith("data:image")) {
    const cleanBase = baseUrl.replace(/\/+$/, "");
    fullUrl = `${cleanBase}/photo/user/${trimmed}`;
  }

  // ✨ PENTING: Endpoint foto Katib Cloud (/photo/user/*) membatasi akses dengan Bearer token.
  // Gunakan internal BFF proxy (/api/proxy-image) agar browser dapat memuat gambar tanpa 401 Unauthorized.
  if (fullUrl.includes(".katib.cloud")) {
    return `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`;
  }

  return fullUrl;
}

interface DynamicOverviewTabProps {
  courseSlug: string; 
}

export default function DynamicOverviewTab({
  courseSlug,
}: DynamicOverviewTabProps) {
  const [courseData, setCourseData] = useState<CourseOverviewData>(fallbackData);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);

  // Reset status error gambar jika foto berganti
  useEffect(() => {
    setImageError(false);
  }, [courseData.photo]);

  // ==========================================
  // FETCH SEMUA DATA
  // ==========================================
  const fetchOverviewData = useCallback(async () => {
    setIsLoaded(false);
    setError(null);

    try {
      const baseUrl = getApiBaseUrl();
      const token = process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || "DpacnJf3uEQeM7HN";
      const headers = {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      };

      const [detailRes, roadmapRes] = await Promise.allSettled([
        fetch(`${baseUrl}/detail/course/${courseSlug}`, { headers }),
        fetch(`${baseUrl}/list/course_roadmap/${courseSlug}`, { headers }),
      ]);

      const newCourseData = { ...fallbackData };
      let instructorUserId = null;

      // 1. Ekstrak Data Kelas 
      if (detailRes.status === "fulfilled" && detailRes.value.ok) {
        const json = await detailRes.value.json();
        const apiData = json.data || json.detail || json;

        newCourseData.about = apiData.deskripsi || apiData.about || fallbackData.about;
        newCourseData.tools = parseItems(apiData.tools || apiData.tech_stack);
        newCourseData.audience = parseItems(apiData.target_audience);
        
        instructorUserId = apiData.user_id;

        newCourseData.instructor = apiData.author_name || apiData.author || fallbackData.instructor;
        
        // Ambil photo dari data kelas jika ada
        const rawClassPhoto = apiData.photo || apiData.author_photo;
        if (rawClassPhoto) {
          newCourseData.photo = formatInstructorPhoto(rawClassPhoto, baseUrl);
        }
        
        newCourseData.role = apiData.role || fallbackData.role; 
        newCourseData.bio = apiData.biodata || fallbackData.bio; 
      }

      // 2. SINKRONISASI PROFIL INSTRUKTUR
      if (instructorUserId) {
        try {
          const instructorRes = await fetch(`${baseUrl}/detail/course_instructor/${instructorUserId}`, { headers });
          if (instructorRes.ok) {
            const instructorJson = await instructorRes.json();
            const p = instructorJson.detail || instructorJson.data || instructorJson;
            if (p) {
              newCourseData.instructor = p.author_name || p.name || newCourseData.instructor;
              
              // ✨ Ambil photo instructor dari key "photo" (contoh: "https://dev.katib.cloud/photo/user/1792687639884.webp")
              const rawInstructorPhoto = p.photo || p.author_photo;
              if (rawInstructorPhoto) {
                newCourseData.photo = formatInstructorPhoto(rawInstructorPhoto, baseUrl);
              }
              
              newCourseData.bio = p.biodata || p.bio || newCourseData.bio;
              
              if (p.role) {
                newCourseData.role = typeof p.role === 'string' 
                  ? p.role.replace(/,/g, ", ") 
                  : Array.isArray(p.role) ? p.role.join(", ") : String(p.role);
              }
            }
          }
        } catch (err) {
          console.warn("Gagal menarik profil instruktur mendalam.", err);
        }
      }

      // 3. Ekstrak Data Roadmap Materi
      if (roadmapRes.status === "fulfilled" && roadmapRes.value.ok) {
        const json = await roadmapRes.value.json();
        if (json.listData && json.listData.length > 0) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          let mappedRoadmap = json.listData.map((item: any) => ({
            id: item.roadmap_id,
            step_order: Number(item.step_order) || 0,
            title: item.title || "Tahap Pembelajaran",
            deskripsi: item.deskripsi || "",
            items: parseItems(item.items),
          }));

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          mappedRoadmap = mappedRoadmap.sort((a: any, b: any) => a.step_order - b.step_order);
          newCourseData.roadmap = mappedRoadmap;
        }
      }

      setCourseData(newCourseData);
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message);
    } finally {
      setIsLoaded(true);
    }
  }, [courseSlug]);

  useEffect(() => {
    if (courseSlug) {
      fetchOverviewData();
    }
  }, [courseSlug, fetchOverviewData]);

  const stacks = [
    { name: "HTML5", icon: SiHtml5, color: "text-orange-600" },
    { name: "CSS", icon: FaCss3Alt, color: "text-blue-600" },
    { name: "JavaScript", icon: SiJavascript, color: "text-yellow-500" },
    { name: "TailwindCSS", icon: SiTailwindcss, color: "text-cyan-500" },
    { name: "Node.js", icon: SiNodedotjs, color: "text-green-600" },
    { name: "GitHub", icon: SiGithub, color: "text-slate-800 dark:text-white" },
    { name: "Vercel", icon: SiVercel, color: "text-black dark:text-white" },
  ];

  const themeColors = [
    {
      borderHover: "hover:border-cyan-400",
      bgSide: "bg-cyan-500",
      numBg: "bg-cyan-500",
      numShadow: "shadow-cyan-500/25",
      iconText: "text-cyan-500",
    },
    {
      borderHover: "hover:border-indigo-400",
      bgSide: "bg-indigo-500",
      numBg: "bg-indigo-500",
      numShadow: "shadow-indigo-500/25",
      iconText: "text-indigo-500",
    },
    {
      borderHover: "hover:border-emerald-400",
      bgSide: "bg-emerald-500",
      numBg: "bg-emerald-500",
      numShadow: "shadow-emerald-500/25",
      iconText: "text-emerald-500",
    },
  ];

  if (!isLoaded) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-16 animate-pulse">
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white dark:bg-[#111111] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="h-7 w-64 bg-slate-200 dark:bg-slate-800 rounded-lg" />
            <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/70 rounded" />
            <div className="h-4 w-5/6 bg-slate-100 dark:bg-slate-800/70 rounded" />
            <div className="h-4 w-2/3 bg-slate-100 dark:bg-slate-800/70 rounded" />
          </div>
          <div className="bg-white dark:bg-[#111111] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 w-full bg-slate-100 dark:bg-slate-800/70 rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-[#111111] rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-4">
              <div className="size-14 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-5 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-3.5 w-24 bg-slate-100 dark:bg-slate-800/70 rounded" />
              </div>
            </div>
            <div className="h-24 w-full bg-slate-100 dark:bg-slate-800/70 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/10 text-red-500 p-6 rounded-3xl border border-red-100 dark:border-red-900/30">
        <p className="font-bold flex items-center gap-2">
          <span className="material-symbols-outlined">error</span> {error}
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in relative pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* KIRI: UTAMA */}
        <div className="lg:col-span-8 space-y-10">
          <div className="bg-white dark:bg-[#111111] p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1.5 h-full bg-[#00BCD4]"></div>
            <h3 className={`text-xl font-bold mb-4 text-slate-900 dark:text-white flex items-center gap-2 ${googleSansAlt.className}`}>
              <span className="material-symbols-outlined text-[#00BCD4]">description</span>
              Deskripsi Kelas
            </h3>

            {/* ✨ FIX: Menambahkan class prose dan membungkus dengan formatRichText */}
            <article
              className="prose prose-slate dark:prose-invert max-w-none prose-p:leading-relaxed prose-a:text-[#00BCD4] text-slate-600 dark:text-slate-300 wrap-break-word"
              dangerouslySetInnerHTML={{ __html: formatRichText(courseData.about) }}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#00BCD4] text-[16px]">group</span>
                  Siapa yang cocok?
                </h4>
                <div className="flex flex-wrap gap-2">
                  {courseData.audience.length > 0 ? (
                    courseData.audience.map((item, idx) => (
                      <span
                        key={idx}
                        className="bg-cyan-50 dark:bg-cyan-900/20 text-cyan-700 dark:text-cyan-300 border border-cyan-100 dark:border-cyan-800/50 px-2.5 py-1 rounded-lg text-xs font-bold"
                      >
                        {item}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm italic text-slate-400">Umum</span>
                  )}
                </div>
              </div>
              
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-indigo-500 text-[16px]">code</span>
                  Tech Stack
                </h4>
                <div className="flex flex-wrap gap-2">
                  {courseData.tools.length > 0 ? (
                    courseData.tools.map((item, idx) => {
                      const stackMatch = stacks.find(
                        (s) => s.name.toLowerCase() === item.toLowerCase()
                      );
                      return (
                        <span
                          key={idx}
                          className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5"
                        >
                          {stackMatch && <stackMatch.icon className={stackMatch.color} />}
                          {item}
                        </span>
                      );
                    })
                  ) : (
                    <span className="text-sm italic text-slate-400">Belum ada tools spesifik</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ROADMAP TIMELINE */}
          {courseData.roadmap.length > 0 && (
            <div>
              <div className="mb-8">
                <h2 className={`text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white mb-2 ${googleSansAlt.className}`}>
                  Roadmap Pembelajaran
                </h2>
                <p className="text-slate-600 dark:text-slate-400">
                  Tahapan materi yang akan Anda pelajari di kelas ini.
                </p>
              </div>

              <div className="space-y-8 relative">
                <div className="absolute left-6 top-8 bottom-8 w-0.5 bg-slate-200 dark:bg-slate-800 hidden lg:block"></div>
                {courseData.roadmap.map((step, idx) => {
                  const theme = themeColors[idx % 3];
                  return (
                    <div
                      key={step.id || idx}
                      className={`bg-white dark:bg-[#111111] rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 dark:border-slate-800 relative overflow-hidden group ${theme.borderHover} transition-colors z-10`}
                    >
                      <div className={`absolute top-0 left-0 w-1.5 h-full ${theme.bgSide}`}></div>

                      <div className="flex flex-col gap-6">
                        <div className="flex items-start gap-4 md:gap-6">
                          <div className={`shrink-0 size-12 md:size-14 rounded-2xl ${theme.numBg} text-white flex items-center justify-center font-black text-xl md:text-2xl shadow-lg ${theme.numShadow}`}>
                            {String(idx + 1).padStart(2, "0")}
                          </div>
                          <div className="w-full">
                            <h3 className={`text-2xl font-bold text-slate-900 dark:text-white ${googleSansAlt.className}`}>
                              {step.title}
                            </h3>
                            {/* ✨ FIX: Penggunaan prose dan formatRichText */}
                            <div
                              className="prose prose-sm prose-slate dark:prose-invert max-w-none text-slate-600 dark:text-slate-400 mt-2 leading-relaxed wrap-break-word"
                              dangerouslySetInnerHTML={{ __html: formatRichText(step.deskripsi) }}
                            />
                          </div>
                        </div>

                        {step.items && step.items.length > 0 && (
                          <div className="pl-0 md:pl-18">
                            <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-800">
                              <h4 className="font-bold text-slate-900 dark:text-white mb-3 text-xs uppercase tracking-wider flex items-center gap-2">
                                <span className={`material-symbols-outlined ${theme.iconText} text-lg`}>menu_book</span>
                                Materi Pembahasan:
                              </h4>
                              <ul className="space-y-3">
                                {step.items.map((item: string, i: number) => (
                                  <li key={i} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                                    <span className={`material-symbols-outlined ${theme.iconText} text-[18px] shrink-0 mt-0.5`}>check_circle</span>
                                    {item}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* KANAN: ASIDE INSTRUCTOR BOX */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <div className="bg-white dark:bg-[#111111] p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform duration-500">
              <span className="material-symbols-outlined text-6xl">school</span>
            </div>

            <h4 className="text-[11px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 sm:mb-6">
              Instruktur
            </h4>

            {/* Default avatar matching the LMS standard */}
            {(() => {
              const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(courseData.instructor || "Instruktur")}&background=00BCD4&color=fff&bold=true`;
              const displayPhoto = !imageError && courseData.photo ? courseData.photo : defaultAvatar;

              return (
                <div className="flex items-center gap-3 sm:gap-4 mb-4 min-w-0">
                  <div className="relative size-12 sm:size-14 shrink-0">
                    <Image
                      src={displayPhoto}
                      alt={courseData.instructor || "Instruktur"}
                      fill
                      className="rounded-full object-cover border-2 border-white dark:border-slate-700 shadow-md"
                      unoptimized={true}
                      onError={() => setImageError(true)}
                    />
                    <div className="absolute bottom-0 right-0 size-3 sm:size-4 bg-green-500 border-2 border-white dark:border-[#111111] rounded-full" title="Online"></div>
                  </div>
                  <div className="overflow-hidden flex-1 min-w-0">
                    <h3 className={`font-bold text-base sm:text-lg text-slate-900 dark:text-white leading-tight truncate ${googleSansAlt.className}`}>
                      {courseData.instructor}
                    </h3>
                    <p className="text-[10px] sm:text-xs text-[#00BCD4] font-bold uppercase mt-0.5 truncate">
                      {courseData.role}
                    </p>
                  </div>
                </div>
              );
            })()}

            {/* ✨ FIX: Penggunaan prose dan formatRichText */}
            <div
              className="prose prose-sm sm:prose-base prose-slate dark:prose-invert max-w-none text-slate-600 dark:text-slate-400 leading-relaxed mb-4 sm:mb-6 border-t border-b border-slate-100 dark:border-slate-800 py-4 wrap-break-word"
              dangerouslySetInnerHTML={{ __html: formatRichText(courseData.bio) }}
            />
          </div>
        </aside>

      </div>
    </div>
  );
}
