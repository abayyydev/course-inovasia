"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import CourseAccessGuard from "@/components/course/CourseAccessGuard";
import CoursePlayerDynamic from "@/components/course/CoursePlayerDynamic";
import { getApiBaseUrl } from "@/lib/api";
import { CourseData } from "@/types";

interface CourseDetailFallbackShellProps {
  courseId: string;
}

const DEFAULT_SERVICE_TOKEN = "DpacnJf3uEQeM7HN";

export default function CourseDetailFallbackShell({ courseId }: CourseDetailFallbackShellProps) {
  const [course, setCourse] = useState<CourseData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchFromClient = async () => {
      setIsLoading(true);
      const baseUrls = Array.from(
        new Set([getApiBaseUrl(), "https://prod.katib.cloud", "https://dev.katib.cloud"])
      );
      const token = process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || DEFAULT_SERVICE_TOKEN;

      for (const baseUrl of baseUrls) {
        if (!baseUrl || baseUrl.includes("localhost")) continue;
        try {
          const res = await fetch(`${baseUrl}/detail/course/${courseId}`, {
            cache: "no-store",
            signal: AbortSignal.timeout(8000),
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
          });

          if (res.ok) {
            const apiJson = await res.json();
            const rawData = apiJson.data || apiJson.detail || apiJson;
            if (rawData && (rawData.course_id || rawData.id || rawData.title)) {
              if (!active) return;
              setCourse({
                slug: String(rawData.course_id || rawData.id || courseId),
                title: rawData.title || rawData.batch_name || "Kelas Tanpa Judul",
                description: rawData.description || rawData.deskripsi || "Deskripsi kelas belum tersedia.",
                instructor: rawData.author_name || rawData.author || "Instruktur",
                thumbnail: rawData.thumbnail || "",
                modules: rawData.modules || rawData.videos || [],
                progress: 0,
                tabs: ["Overview", "Curriculum", "Instructor", "Reviews"],
              } as unknown as CourseData);
              setIsLoading(false);
              return;
            }
          }
        } catch {
          // Lanjut ke kandidat berikutnya
        }
      }

      if (active) setIsLoading(false);
    };

    fetchFromClient();
    return () => {
      active = false;
    };
  }, [courseId]);

  if (isLoading) {
    return (
      <div className="flex flex-col w-full min-h-screen animate-pulse">
        <div className="bg-slate-800/80 p-5 md:p-6 border-b border-white/10">
          <div className="h-4 w-56 bg-slate-700 rounded" />
        </div>
        <div className="max-w-7xl mx-auto w-full p-6 space-y-6">
          <div className="flex gap-6 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
          <div className="h-72 w-full bg-slate-100 dark:bg-slate-800/60 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex flex-col items-center justify-center w-full min-h-[80vh] text-center p-6">
        <div className="relative mb-6">
          <div className="absolute inset-0 bg-slate-200 dark:bg-slate-800 rounded-full blur-xl"></div>
          <div className="relative size-24 bg-white dark:bg-slate-800 rounded-full border-4 border-slate-100 dark:border-slate-700 flex items-center justify-center shadow-lg">
            <span className="material-symbols-outlined text-[48px] text-slate-400">search_off</span>
          </div>
        </div>
        <h2 className="text-2xl font-extrabold text-slate-800 dark:text-white mb-2">
          Kelas Tidak Ditemukan
        </h2>
        <p className="text-slate-500 max-w-md mb-8">
          Maaf, kami tidak dapat menemukan kelas dengan ID tersebut. URL mungkin salah atau kelas telah dihapus.
        </p>
        <Link
          href="/my-class"
          className="px-6 py-3 bg-[#00BCD4] text-white rounded-xl font-bold hover:bg-[#00acc1] transition-all shadow-lg shadow-cyan-500/20 active:scale-95 cursor-pointer"
        >
          Kembali ke Kelas Saya
        </Link>
      </div>
    );
  }

  return (
    <CourseAccessGuard requestedCourseId={courseId}>
      <div className="flex flex-col w-full min-h-screen">
        <div className="relative bg-linear-to-r from-[#1e40af] via-[#1b2636] to-[#1b2636] text-white p-5 md:p-6 border-b border-white/10 shrink-0 overflow-hidden shadow-md">
          <div className="absolute top-0 left-0 w-1/2 h-full bg-linear-to-br from-blue-400/10 to-transparent pointer-events-none blur-xl" />
          <div className="relative flex items-center gap-2 text-[11px] font-bold text-slate-100 uppercase tracking-wider z-10">
            <Link href="/my-class" className="hover:text-[#00BCD4] transition-colors duration-200">
              My Courses
            </Link>
            <span className="material-symbols-outlined text-[14px] opacity-70">chevron_right</span>
            <span className="text-[#00BCD4] drop-shadow-[0_0_8px_rgba(0,188,212,0.3)] line-clamp-1 max-w-62.5 sm:max-w-md md:max-w-lg truncate block">
              {course.title}
            </span>
          </div>
        </div>
        <CoursePlayerDynamic courseId={courseId} courseData={course} />
      </div>
    </CourseAccessGuard>
  );
}
