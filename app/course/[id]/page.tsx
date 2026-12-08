import React, { cache } from 'react';
import Link from 'next/link';
import { cookies } from 'next/headers';

import CoursePlayerDynamic from '@/components/course/CoursePlayerDynamic';
import CourseAccessGuard from '@/components/course/CourseAccessGuard';
import CourseDetailFallbackShell from '@/components/course/CourseDetailFallbackShell';
import AppLayout from '@/components/layout/AppLayout';
import { CourseData } from '@/types';

interface PageProps {
  params: Promise<{ id: string }>;
}

const DEFAULT_SERVICE_TOKEN = "DpacnJf3uEQeM7HN";

const mapApiToCourseData = (apiData: any): CourseData => {
  return {
    slug: String(apiData.course_id || apiData.id || "0"),
    title: apiData.title || apiData.batch_name || "Kelas Tanpa Judul",
    description: apiData.description || apiData.deskripsi || "Deskripsi kelas belum tersedia.",
    instructor: apiData.author_name || apiData.author || "Instruktur",
    thumbnail: apiData.thumbnail || "",
    modules: apiData.modules || apiData.videos || [], 
    progress: 0, 
    tabs: ['Overview', 'Curriculum', 'Instructor', 'Reviews'] 
  } as unknown as CourseData;
};

const getCandidateBaseUrls = (): string[] => {
  const urls: string[] = [];
  const envUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

  // Prioritaskan domain Katib Cloud yang valid terlebih dahulu (hindari localhost di Vercel/production)
  if (envUrl && envUrl.includes('katib.cloud')) {
    urls.push(envUrl);
  }
  if (!urls.includes('https://prod.katib.cloud')) urls.push('https://prod.katib.cloud');
  if (!urls.includes('https://dev.katib.cloud')) urls.push('https://dev.katib.cloud');

  // Sertakan localhost hanya saat development lokal murni
  if (
    process.env.NODE_ENV === 'development' &&
    !process.env.VERCEL &&
    envUrl &&
    (envUrl.includes('localhost') || envUrl.includes('127.0.0.1')) &&
    !urls.includes(envUrl)
  ) {
    urls.push(envUrl);
  }

  return urls;
};

const getCandidateTokens = (apiTokenCookie?: string): string[] => {
  const tokens: string[] = [];
  const envToken = process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN;

  if (envToken && !tokens.includes(envToken)) tokens.push(envToken);
  if (!tokens.includes(DEFAULT_SERVICE_TOKEN)) tokens.push(DEFAULT_SERVICE_TOKEN);
  if (apiTokenCookie && !tokens.includes(apiTokenCookie) && isNaN(Number(apiTokenCookie))) {
    tokens.push(apiTokenCookie);
  }

  return tokens;
};

const fetchSingleHost = async (baseUrl: string, id: string, tokens: string[]): Promise<CourseData> => {
  for (const token of tokens) {
    const response = await fetch(`${baseUrl}/detail/course/${id}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(7500),
      headers: {
        'Accept': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
    });

    if (response.ok) {
      const apiJson = await response.json();
      const rawData = apiJson.data || apiJson.detail || apiJson;
      if (rawData && (rawData.course_id || rawData.id || rawData.title)) {
        return mapApiToCourseData(rawData);
      }
    }

    if (response.status === 404) {
      throw new Error('Course 404');
    }
  }
  throw new Error(`No valid data from ${baseUrl}`);
};

const fetchCourseDetail = cache(async (id: string, apiTokenCookie?: string): Promise<CourseData | null> => {
  const baseUrls = getCandidateBaseUrls();
  const tokens = getCandidateTokens(apiTokenCookie);

  try {
    // Jalankan paralel (Promise.any) agar host tercepat yang sukses langsung dipakai
    return await Promise.any(baseUrls.map((baseUrl) => fetchSingleHost(baseUrl, id, tokens)));
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;

  try {
    const cookieStore = await cookies();
    const apiTokenCookie = cookieStore.get('api_token')?.value;
    const mappedCourse = await fetchCourseDetail(id, apiTokenCookie);

    if (mappedCourse) {
      return {
        title: `${mappedCourse.title} | Inovasia Digital Academy`,
        description: mappedCourse.description,
      };
    }
  } catch (e) {
    console.error("Gagal fetch metadata API:", e);
  }

  return { title: 'Course Detail | Inovasia Digital Academy' };
}

export default async function DynamicCourseDetailPage({ params }: PageProps) {
  const { id } = await params;
  const cookieStore = await cookies();
  const apiTokenCookie = cookieStore.get('api_token')?.value;
  const course = await fetchCourseDetail(id, apiTokenCookie);

  // ====================================================
  // 1. JIKA SSR GAGAL / CLOUDFLARE BLOCK, COBA FALLBACK CLIENT
  // ====================================================
  if (!course) {
    return (
      <AppLayout>
        <CourseDetailFallbackShell courseId={id} />
      </AppLayout>
    );
  }

  // ====================================================
  // 2. JIKA SUKSES, RENDER UI KELAS NORMAL (DENGAN GUARD)
  // ====================================================
  return (
    <AppLayout>
      <CourseAccessGuard requestedCourseId={id}>
        <div className="flex flex-col w-full min-h-screen">
          
          {/* --- HEADER DENGAN MODERN GAMING GRADIENT & BREADCRUMB --- */}
          <div className="relative bg-linear-to-r from-[#1e40af] via-[#1b2636] to-[#1b2636] text-white p-5 md:p-6 border-b border-white/10 shrink-0 overflow-hidden shadow-md">
            
            <div className="absolute top-0 left-0 w-1/2 h-full bg-linear-to-br from-blue-400/10 to-transparent pointer-events-none blur-xl" />

            <div className="relative flex items-center gap-2 text-[11px] font-bold text-slate-100 uppercase tracking-wider z-10">
              <Link href="/my-class" className="hover:text-[#00BCD4] transition-colors duration-200">
                My Courses
              </Link>
              <span className="material-symbols-outlined text-[14px] opacity-70">chevron_right</span>
              
              <span className="text-[#00BCD4] drop-shadow-[0_0_8px_rgba(0,188,212,0.3)] line-clamp-1 max-w-62.5 sm:max-w-md md:max-w-lg truncate block">
                {course?.title}
              </span>
            </div>
          </div>

          <CoursePlayerDynamic courseId={id} courseData={course} />

        </div>
      </CourseAccessGuard>
    </AppLayout>
  );
}
