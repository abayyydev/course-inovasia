"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { DM_Sans } from "next/font/google";
import Cookies from "js-cookie";
import { SectionQuizItem, CourseCurriculumSection, CourseCurriculumMaterial } from "@/types";
import StudentQuizModal from "@/components/course/quiz/StudentQuizModal";
import QuizReviewModal from "@/components/course/quiz/QuizReviewModal";
import { useToast } from "@/components/ui/ToastProvider";
import { getApiBaseUrl, BASE_URL } from "@/lib/api";
import { filterAndSortCurriculum } from "@/lib/curriculum";

const googleSansAlt = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
});

const getBaseUrl = (): string => getApiBaseUrl();

interface Chapter {
  id: string;
  title: string;
  type: "article" | "document" | "video" | "quiz";
  status: string;
  content?: string;
  url?: string;
  quizData?: SectionQuizItem;
}

interface Module {
  id: string;
  section: string;
  chapters: Chapter[];
}

const formatArticleHtml = (htmlContent: string) => {
  if (!htmlContent) {
    return '<p class="italic text-slate-400">Konten materi kosong.</p>';
  }

  // Proxy Katib cloud image URLs if present
  return htmlContent.replace(
    /<img([^>]+)src=["'](https?:\/\/[^"']*\.katib\.cloud\/[^"']*)["']([^>]*)>/gi,
    (_match, before, url, after) => {
      const proxied = `/api/proxy-image?url=${encodeURIComponent(url)}`;
      return `<img${before}src="${proxied}"${after}>`;
    }
  );
};

export default function DynamicMaterialsTab({
  courseSlug,
}: {
  courseSlug: string;
}) {
  const router = useRouter();
  const [modules, setModules] = useState<Module[]>([]);
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const [activeChapterId, setActiveChapterId] = useState<string>("");
  const [isLoaded, setIsLoaded] = useState(false);

  // State sentral untuk ID materi yang sudah completed
  const [completedChapterIds, setCompletedChapterIds] = useState<string[]>([]);

  // State untuk menyimpan nilai progres dari API
  const [courseProgress, setCourseProgress] = useState(0);

  // State untuk minimize / collapse Daftar Materi
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // State untuk Table of Contents (TOC) & Scrollspy pada Materi Artikel
  const [articleHeadings, setArticleHeadings] = useState<
    Array<{ id: string; text: string; level: number }>
  >([]);
  const [activeHeadingId, setActiveHeadingId] = useState<string>("");
  const [isTocDrawerOpen, setIsTocDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("materials_sidebar_collapsed");
      if (saved !== null) {
        setIsSidebarCollapsed(saved === "true");
      }
    } catch (e) {}
  }, []);

  const toggleMaterialsSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("materials_sidebar_collapsed", String(next));
      } catch (e) {}
      return next;
    });
  };

  // State indikator saat trigger POST awal berjalan
  const [isStarting, setIsStarting] = useState(false);

  // Modern Toast & Modal Feedback
  const { showToast } = useToast();
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [hasCertificate, setHasCertificate] = useState(false);
  const [certificateInfo, setCertificateInfo] = useState<any>(null);

  // State Modal Kuis Pengerjaan
  const [activeQuizModal, setActiveQuizModal] = useState<{
    isOpen: boolean;
    quizId: number;
    sectionName?: string;
    currentAttempts?: number;
    isPassed?: boolean;
  }>({
    isOpen: false,
    quizId: 0,
    currentAttempts: 0,
    isPassed: false,
  });

  // State Modal Review Hasil Kuis & Riwayat Pembahasan
  const [reviewModalState, setReviewModalState] = useState<{
    isOpen: boolean;
    quizId: number;
    quizTitle?: string;
  }>({
    isOpen: false,
    quizId: 0,
    quizTitle: "",
  });

  // Fungsi Helper untuk mengambil Token
  const getRealToken = () => {
    return process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || "DpacnJf3uEQeM7HN";
  };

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
        console.warn("Gagal membaca profil dari storage");
      }
    }
    const sessionCookie = Cookies.get("auth_session") || Cookies.get("token") || "";
    if (sessionCookie && !isNaN(Number(sessionCookie))) {
      return sessionCookie;
    }
    return "session_active";
  };

  // Helper untuk mengecek apakah siswa sudah memiliki sertifikat untuk kelas ini
  const checkCertificateStatus = useCallback(async () => {
    try {
      const customerId = getCustomerId();
      if (!customerId || customerId === "session_active") return false;

      // Prioritas 1: Cek langsung endpoint detail sertifikat per course
      const res = await fetch(`/api/certificate?courseId=${courseSlug}&customerId=${customerId}`, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      if (res.ok) {
        const json = await res.json().catch(() => ({}));
        const cert = json?.detail?.data || json?.detail || json?.data || json;
        const status = cert?.certificate_status || cert?.status;
        if (status === "issued" || cert?.issued || cert?.certificate_id || cert?.instructor_sign) {
          setHasCertificate(true);
          setCertificateInfo(cert);
          return true;
        }
      }

      // Prioritas 2 (Fallback): Cek dari list seluruh sertifikat milik user
      const listRes = await fetch(`/api/certificate?customerId=${customerId}`, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      if (listRes.ok) {
        const listJson = await listRes.json().catch(() => ({}));
        const items = listJson?.listData || listJson?.data || [];
        if (Array.isArray(items)) {
          const matched = items.find(
            (c: any) =>
              String(c.course_id) === String(courseSlug) &&
              (c.certificate_status === "issued" || c.status === "issued" || c.issued)
          );
          if (matched) {
            setHasCertificate(true);
            setCertificateInfo(matched);
            return true;
          }
        }
      }

      setHasCertificate(false);
      return false;
    } catch (e) {
      console.warn("Gagal mengecek status sertifikat:", e);
      setHasCertificate(false);
      return false;
    }
  }, [courseSlug]);

  // ==========================================
  // LOGIC 1: FETCH KURIKULUM & KUIS PER SECTION
  // ==========================================
  const fetchCurriculum = useCallback(async () => {
    setIsLoaded(false);

    try {
      if (!BASE_URL) return;

      const token = getRealToken();
      const customerId = getCustomerId();

      const timeStamp = new Date().getTime();
      const endpoint = customerId
        ? `${getBaseUrl()}/detail/course_curriculum/${courseSlug}/${customerId}?t=${timeStamp}`
        : `${getBaseUrl()}/detail/course_curriculum/${courseSlug}?t=${timeStamp}`;

      // Panggil curriculum & list quiz paralel
      const [curriculumRes, quizRes] = await Promise.allSettled([
        fetch(endpoint, {
          method: "GET",
          cache: "no-store",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
          },
        }),
        customerId
          ? fetch(`/api/course-quiz?courseId=${courseSlug}&customerId=${customerId}&t=${timeStamp}`, {
              method: "GET",
              headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
              },
              cache: "no-store",
            })
          : Promise.resolve(null),
      ]);

      let resJson: any = {};
      if (curriculumRes.status === "fulfilled" && curriculumRes.value.ok) {
        try {
          resJson = await curriculumRes.value.json();
        } catch (e) {
          console.warn("API tidak mengembalikan format JSON yang valid.");
        }
      }

      // Parsing data kuis
      let quizzesList: SectionQuizItem[] = [];
      if (quizRes.status === "fulfilled" && quizRes.value && quizRes.value.ok) {
        try {
          const qJson = await quizRes.value.json();
          quizzesList = Array.isArray(qJson.listData) ? qJson.listData : [];
        } catch (e) {
          console.warn("Gagal parsing response kuis:", e);
        }
      }

      // Filter kuis: Tampilkan kuis yang berstatus 'publish' atau 'published' (sembunyikan 'draft')
      const publishedQuizzes = quizzesList.filter((q) => {
        const s = String(q?.status || "").trim().toLowerCase();
        return s === "publish" || s === "published";
      });

      if (
        curriculumRes.status === "fulfilled" &&
        curriculumRes.value.ok &&
        resJson.status === "success" &&
        resJson.detail?.curriculum
      ) {
        const rawCurriculum: CourseCurriculumSection[] = Array.isArray(resJson.detail.curriculum)
          ? resJson.detail.curriculum
          : [];

        // 🛡️ Filter & urutkan kurikulum (Defense-in-Depth):
        // Jika section berstatus 'draft', seluruh materi di dalamnya otomatis tersembunyi
        // meskipun materi tersebut berstatus 'published'.
        const sortedSections = filterAndSortCurriculum(rawCurriculum);

        const completedTemp: string[] = [];

        const mappedModules: Module[] = sortedSections
          .map((sec: any, index: number) => {
            const secIdNumber = Number(sec.section_id);

            // 1. Map materi biasa yang berstatus published
            const sectionChapters: Chapter[] = (sec.materials || []).map((mat: any) => {
              const matId = String(mat.material_id);

              if (mat.status === "completed") {
                completedTemp.push(matId);
              }

              return {
                id: matId,
                title: mat.title,
                type: mat.type || "article",
                status: mat.status || "locked",
                content: mat.content_html || "",
                url: mat.file_url || "",
              };
            });

            // 2. Cari kuis yang cocok dengan section_id dan status 'publish'
            const sectionQuiz = publishedQuizzes.find(
              (q) => Number(q.section_id) === secIdNumber
            );

            // 3. Jika ada kuis yang dipublish, sisipkan di posisi paling akhir materi section
            if (sectionQuiz) {
              const quizChapterId = `quiz-${sectionQuiz.quiz_id}`;

              if (sectionQuiz.is_passed === 1) {
                completedTemp.push(quizChapterId);
              }

              sectionChapters.push({
                id: quizChapterId,
                title: sectionQuiz.title,
                type: "quiz",
                status: sectionQuiz.is_passed === 1 ? "completed" : "available",
                quizData: sectionQuiz,
              });
            }

            return {
              id: String(sec.section_id || `sec-${index}`),
              section: sec.title,
              chapters: sectionChapters,
            };
          });

        setModules(mappedModules);
        setCompletedChapterIds(completedTemp);

        // ==============================================================
        // KALKULASI PROGRES TERPADU (MATERI + KUIS) & KOREKSI STATUS
        // ==============================================================
        const allChapters = mappedModules.flatMap((mod) => mod.chapters);
        const totalChapters = allChapters.length;
        const completedChaptersCount = completedTemp.length;

        // Cek status kuis ter-publish
        const hasUnpassedQuiz = publishedQuizzes.some((q) => q.is_passed !== 1);
        const hasUncompletedChapter = allChapters.some((c) => !completedTemp.includes(c.id));

        let integratedPct = 0;
        if (totalChapters > 0) {
          integratedPct = Math.round((completedChaptersCount / totalChapters) * 100);
        } else if (resJson.detail?.progress_summary?.percentage) {
          integratedPct = Number(resJson.detail.progress_summary.percentage);
        }

        // 🛡️ ATURAN INTEGRITAS PROGRES:
        // Jika belum mengerjakan kuis atau belum lulus, progress bar BELUM dinyatakan selesai (tidak boleh 100%)
        if (hasUnpassedQuiz) {
          if (integratedPct >= 100) {
            integratedPct = 95;
          }
        } else if (!hasUncompletedChapter && totalChapters > 0) {
          // Hanya mencapai 100% jika seluruh materi dan kuis sudah lulus tuntas
          integratedPct = 100;
        }

        setCourseProgress(integratedPct);

        // Evaluasi status tindakan untuk sinkronisasi kartu kelas (My Courses)
        let actionStatus: "completed" | "need_quiz" | "continue" = "continue";
        if (!hasUnpassedQuiz && !hasUncompletedChapter && totalChapters > 0) {
          actionStatus = "completed";
        } else {
          const firstUnfinished = allChapters.find((c) => !completedTemp.includes(c.id));
          if (firstUnfinished?.type === "quiz") {
            actionStatus = "need_quiz";
          } else {
            actionStatus = "continue";
          }
        }

        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(`course_progress_${courseSlug}`, String(integratedPct));
            localStorage.setItem(`course_action_${courseSlug}`, actionStatus);
            if (resJson.detail?.course_id) {
              localStorage.setItem(`course_progress_${resJson.detail.course_id}`, String(integratedPct));
              localStorage.setItem(`course_action_${resJson.detail.course_id}`, actionStatus);
            }
          } catch (e) {
            // Abaikan error saat menulis ke storage
          }
        }

        // Set active chapter (prioritaskan query parameter ?chapter={id} atau hash #section-{id} di URL)
        if (mappedModules.length > 0) {
          const urlChapterId =
            typeof window !== "undefined"
              ? new URLSearchParams(window.location.search).get("chapter")
              : null;
          const urlSectionHash =
            typeof window !== "undefined" && window.location.hash.startsWith("#section-")
              ? window.location.hash.replace("#section-", "")
              : null;

          const matchedUrlModule = urlChapterId
            ? mappedModules.find((m) => m.chapters.some((c) => c.id === urlChapterId))
            : null;

          if (urlChapterId && matchedUrlModule) {
            setActiveChapterId(urlChapterId);
            setExpandedSections([matchedUrlModule.id]);
          } else if (urlSectionHash) {
            const hashMod = mappedModules.find((m) => m.id === urlSectionHash);
            if (hashMod && hashMod.chapters.length > 0) {
              setExpandedSections([hashMod.id]);
              setActiveChapterId((prev) => prev || hashMod.chapters[0].id);
            }
          } else {
            const firstNonEmptyMod = mappedModules.find((m) => m.chapters.length > 0);
            if (firstNonEmptyMod) {
              const allChaps = mappedModules.flatMap((m) => m.chapters);
              setActiveChapterId((prev) => {
                if (prev && allChaps.some((c) => c.id === prev)) {
                  return prev;
                }
                return firstNonEmptyMod.chapters[0].id;
              });

              setExpandedSections((prev) => {
                if (prev.length > 0 && mappedModules.some((m) => prev.includes(m.id))) {
                  return prev;
                }
                return [firstNonEmptyMod.id];
              });
            }
          }
        }
      } else {
        setModules([]);
      }
    } catch (err) {
      console.error("[Fetch Error] Gagal memuat kurikulum:", err);
      setModules([]);
    } finally {
      setIsLoaded(true);
    }
  }, [courseSlug, expandedSections.length]);

  useEffect(() => {
    fetchCurriculum();
    checkCertificateStatus();
  }, [fetchCurriculum, checkCertificateStatus]);

  const flatChapters = useMemo(() => {
    return modules.flatMap((sec) => sec.chapters);
  }, [modules]);

  // ==========================================
  // LOGIC 2: CEK KUNCI MATERI & KUIS
  // ==========================================
  const isChapterUnlocked = useCallback(
    (chapterId: string) => {
      const index = flatChapters.findIndex((c) => c.id === chapterId);
      if (index <= 0) return true; // Materi pertama selalu terbuka

      const targetChapter = flatChapters[index];

      // Untuk Kuis: Terbuka jika materi sebelumnya dalam section sudah tidak locked atau selesai
      if (targetChapter.type === "quiz") {
        const prevChapter = flatChapters[index - 1];
        if (!prevChapter) return true;
        return completedChapterIds.includes(prevChapter.id) || prevChapter.status !== "locked";
      }

      // Materi ke-N terbuka hanya jika statusnya dari DB BUKAN "locked"
      return targetChapter.status !== "locked";
    },
    [flatChapters, completedChapterIds],
  );

  const currentIndex = flatChapters.findIndex((c) => c.id === activeChapterId);
  const activeChapter = currentIndex !== -1 ? flatChapters[currentIndex] : null;
  const prevChapter = currentIndex > 0 ? flatChapters[currentIndex - 1] : null;
  const nextChapter =
    currentIndex !== -1 && currentIndex < flatChapters.length - 1
      ? flatChapters[currentIndex + 1]
      : null;

  const articleContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!articleContentRef.current || activeChapter?.type !== "article") return;

    const container = articleContentRef.current;

    // Bersihkan elemen manipulasi terdahulu jika ada
    container.querySelectorAll(".custom-caption").forEach((el) => el.remove());
    container.querySelectorAll(".copy-code-btn").forEach((el) => el.remove());

    // a0. Pisahkan paragraf <p> yang mencampur <img> dan teks biasa (sisa format inline: true lama)
    // agar teks non-caption tetap rata kiri (text-align: left) dan gambar berdiri sendiri
    const paragraphsWithImg = Array.from(container.querySelectorAll("p")).filter(
      (p) =>
        p.querySelector("img") &&
        !p.closest(".ida-toc-card") &&
        !p.closest("[data-type='toc-card']") &&
        !p.closest(".ida-course-continuation-card") &&
        !p.closest("[data-type='course-continuation']") &&
        !p.closest(".ida-material-mention-card") &&
        !p.closest("[data-type='material-link']") &&
        !p.closest(".ida-section-mention-card") &&
        !p.closest("[data-type='section-link']")
    );

    paragraphsWithImg.forEach((p) => {
      const hasNonEmptyText = Array.from(p.childNodes).some((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          return (node.textContent || "").trim().length > 0;
        }
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as HTMLElement;
          if (el.tagName === "IMG" || el.tagName === "BR") return false;
          return (el.textContent || "").trim().length > 0;
        }
        return false;
      });

      if (!hasNonEmptyText) return;

      // Simpan alignment dari parent <p> lama untuk diwariskan ke <img> yang belum punya data-align
      const rawParentAlign = (
        p.getAttribute("data-align") ||
        p.getAttribute("align") ||
        p.style.textAlign ||
        ""
      ).toLowerCase();
      const inheritedAlign = rawParentAlign.includes("right") || p.classList.contains("has-text-align-right")
        ? "right"
        : rawParentAlign.includes("left") || p.classList.contains("has-text-align-left")
        ? "left"
        : rawParentAlign.includes("center") || p.classList.contains("has-text-align-center")
        ? "center"
        : "";

      const replacementNodes: Node[] = [];
      let textBuffer: Node[] = [];

      const flushTextBuffer = () => {
        const hasVisibleContent = textBuffer.some((n) =>
          n.nodeType === Node.TEXT_NODE
            ? (n.textContent || "").trim().length > 0
            : (n as HTMLElement).tagName !== "BR"
        );
        if (hasVisibleContent) {
          const newP = document.createElement("p");
          newP.style.textAlign = "left";
          textBuffer.forEach((n) => newP.appendChild(n));
          replacementNodes.push(newP);
        }
        textBuffer = [];
      };

      Array.from(p.childNodes).forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE && (node as HTMLElement).tagName === "IMG") {
          flushTextBuffer();
          const imgEl = node as HTMLElement;
          if (!imgEl.getAttribute("data-align") && !imgEl.getAttribute("align") && inheritedAlign) {
            imgEl.setAttribute("data-align", inheritedAlign);
          }
          replacementNodes.push(imgEl);
        } else {
          textBuffer.push(node);
        }
      });
      flushTextBuffer();

      if (replacementNodes.length > 0) {
        p.replaceWith(...replacementNodes);
      }
    });

    // a. Penyesuaian Posisi, Ukuran, dan Alt-Text Caption Gambar
    const images = container.querySelectorAll("img");
    images.forEach((img) => {
      // 1. Ekstraksi alignment dari img, atribut bawaan, atau elemen pembungkus (Tiptap TextAlign)
      const parent = img.parentElement;
      let align = (
        img.getAttribute("data-align") ||
        img.getAttribute("align") ||
        ""
      ).toLowerCase();

      if (!align && parent) {
        const parentAlign = (
          parent.getAttribute("data-align") ||
          parent.getAttribute("align") ||
          parent.style.textAlign ||
          ""
        ).toLowerCase();

        if (
          parentAlign.includes("right") ||
          parent.classList.contains("has-text-align-right") ||
          parent.classList.contains("text-right")
        ) {
          align = "right";
        } else if (
          parentAlign.includes("left") ||
          parent.classList.contains("has-text-align-left") ||
          parent.classList.contains("text-left")
        ) {
          align = "left";
        }
      }

      // Default jika tidak ditentukan spesifik
      if (!align) {
        align = "center";
      }

      // Set atribut data-align agar selektor CSS selaras
      img.setAttribute("data-align", align);

      // Baca custom width dari style inline atau data-width
      const customWidth = img.style.width || img.getAttribute("data-width");

      // Pastikan gambar responsif & block display
      img.style.setProperty("max-width", "100%");
      img.style.setProperty("height", "auto");
      img.style.setProperty("display", "block");

      if (customWidth) {
        img.style.width = customWidth;
      }

      // Terapkan perataan margin secara dinamis dengan priority important (hanya pada <img>)
      if (align === "left") {
        img.style.setProperty("margin-left", "0px", "important");
        img.style.setProperty("margin-right", "auto", "important");
      } else if (align === "right") {
        img.style.setProperty("margin-left", "auto", "important");
        img.style.setProperty("margin-right", "0px", "important");
      } else {
        // default "center"
        img.style.setProperty("margin-left", "auto", "important");
        img.style.setProperty("margin-right", "auto", "important");
      }

      // 2. Alt-Text Gambar menjadi Caption
      const altText = img.getAttribute("alt")?.trim();
      if (altText) {
        img.style.marginBottom = "0";
        const caption = document.createElement("span");
        const alignClass =
          align === "left"
            ? "text-left"
            : align === "right"
            ? "text-right"
            : "text-center";

        caption.className = `custom-caption block ${alignClass} text-xs md:text-sm text-slate-400 dark:text-slate-500 italic mt-2 mb-8 px-4`;
        caption.textContent = altText;

        if (customWidth) {
          caption.style.width = "100%";
          caption.style.maxWidth = customWidth;
          if (align === "left") {
            caption.style.marginLeft = "0";
            caption.style.marginRight = "auto";
          } else if (align === "right") {
            caption.style.marginLeft = "auto";
            caption.style.marginRight = "0";
          } else {
            caption.style.marginLeft = "auto";
            caption.style.marginRight = "auto";
          }
        }

        img.insertAdjacentElement("afterend", caption);
      }
    });

    // b. Tombol 1-Click "Copy Code" pada Blok Kode
    const preBlocks = container.querySelectorAll("pre");
    preBlocks.forEach((pre) => {
      pre.style.position = "relative";
      pre.classList.add("group/code");

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className =
        "copy-code-btn absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/85 hover:bg-slate-700/90 text-slate-300 hover:text-white text-xs font-medium backdrop-blur-md border border-slate-700/60 shadow-md transition-all cursor-pointer z-10 select-none opacity-80 hover:opacity-100 group-hover/code:opacity-100";
      copyBtn.innerHTML = `
        <span class="material-symbols-outlined text-[15px]">content_copy</span>
        <span class="copy-label">Salin</span>
      `;

      let timer: ReturnType<typeof setTimeout> | null = null;

      copyBtn.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();

        const codeEl = pre.querySelector("code");
        let textToCopy = "";
        if (codeEl) {
          textToCopy = codeEl.innerText;
        } else {
          const clone = pre.cloneNode(true) as HTMLElement;
          clone.querySelectorAll(".copy-code-btn").forEach((b) => b.remove());
          textToCopy = clone.innerText;
        }

        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(textToCopy);
          } else {
            const textArea = document.createElement("textarea");
            textArea.value = textToCopy;
            textArea.style.position = "fixed";
            textArea.style.left = "-999999px";
            textArea.style.top = "-999999px";
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            document.execCommand("copy");
            textArea.remove();
          }

          const iconSpan = copyBtn.querySelector(".material-symbols-outlined");
          const labelSpan = copyBtn.querySelector(".copy-label");

          if (iconSpan) iconSpan.textContent = "check";
          if (labelSpan) labelSpan.textContent = "Tersalin!";
          copyBtn.classList.add("text-emerald-400");

          if (timer) clearTimeout(timer);
          timer = setTimeout(() => {
            if (iconSpan) iconSpan.textContent = "content_copy";
            if (labelSpan) labelSpan.textContent = "Salin";
            copyBtn.classList.remove("text-emerald-400");
          }, 2000);
        } catch (err) {
          console.error("Gagal menyalin kode:", err);
        }
      });

      pre.appendChild(copyBtn);
    });

    // c. Ekstraksi Headings (H1 - H6) untuk Floating TOC & Scrollspy
    // Abaikan heading internal kartu (seperti judul kartu TOC, kelanjutan, materi, atau section)
    const headingEls = Array.from(
      container.querySelectorAll<HTMLElement>("h1, h2, h3, h4, h5, h6")
    ).filter(
      (el) =>
        !el.closest(".ida-toc-card") &&
        !el.closest("[data-type='toc-card']") &&
        !el.closest(".ida-course-continuation-card") &&
        !el.closest("[data-type='course-continuation']") &&
        !el.closest(".ida-material-mention-card") &&
        !el.closest("[data-type='material-link']") &&
        !el.closest(".ida-section-mention-card") &&
        !el.closest("[data-type='section-link']")
    );

    const extractedHeadings: Array<{ id: string; text: string; level: number }> = [];

    headingEls.forEach((h, index) => {
      const text = h.textContent?.trim() || "";
      if (!text) return;

      // Pastikan setiap heading memiliki ID slug (fallback jika materi lama)
      if (!h.id) {
        const generatedSlug = text
          .toLowerCase()
          .replace(/[^\w\s-]/g, "")
          .replace(/[\s_-]+/g, "-")
          .replace(/^-+|-+$/g, "");
        h.id = generatedSlug ? `${generatedSlug}-${index}` : `heading-${index}`;
      }

      const level = parseInt(h.tagName.substring(1), 10) || 2;
      extractedHeadings.push({
        id: h.id,
        text,
        level,
      });
    });

    setArticleHeadings(extractedHeadings);
    if (extractedHeadings.length > 0) {
      setActiveHeadingId(extractedHeadings[0].id);
    }
  }, [activeChapter]);

  // Scrollspy: Deteksi heading aktif saat siswa menggulir halaman artikel
  useEffect(() => {
    if (activeChapter?.type !== "article" || articleHeadings.length === 0) return;

    const handleScroll = () => {
      const scrollPos = window.scrollY + 130;
      let current = articleHeadings[0]?.id || "";

      for (const h of articleHeadings) {
        const el = document.getElementById(h.id);
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY;
          if (top <= scrollPos) {
            current = h.id;
          } else {
            break;
          }
        }
      }

      setActiveHeadingId(current);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [activeChapter?.type, articleHeadings]);

  const scrollToHeading = (id: string) => {
    const targetEl =
      document.getElementById(id) ||
      document.querySelector(`[id="${CSS.escape(id)}"]`);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
      targetEl.classList.remove("heading-landing-target");
      void (targetEl as HTMLElement).offsetWidth;
      targetEl.classList.add("heading-landing-target");
      setTimeout(() => {
        targetEl.classList.remove("heading-landing-target");
      }, 2200);
      window.history.pushState(null, "", `#${id}`);
      setActiveHeadingId(id);
      setIsTocDrawerOpen(false);
    }
  };

  // Smart Click Interceptor untuk navigasi lintas materi, section, kelas lain, dan anchor dalam artikel
  const handleArticleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement).closest("a");
    if (!anchor) return;

    const href = anchor.getAttribute("href");
    if (!href) return;

    try {
      const url = new URL(href, window.location.origin);
      const targetChapterId = url.searchParams.get("chapter");
      const targetCourse = url.searchParams.get("course");

      // 1. Link ke materi (/article-builder?course={courseSlug}&chapter={materialId} atau ?chapter={id})
      if (targetChapterId) {
        const localSectionId = findSectionByChapter(targetChapterId);
        const isSameCourse =
          !targetCourse ||
          String(targetCourse) === String(courseSlug) ||
          localSectionId !== "";

        if (isSameCourse) {
          e.preventDefault();
          e.stopPropagation();
          if (localSectionId) {
            setExpandedSections((prev) =>
              prev.includes(localSectionId) ? prev : [...prev, localSectionId]
            );
          }
          setActiveChapterId(targetChapterId);
          window.scrollTo({ top: 100, behavior: "smooth" });
          return;
        }

        if (targetCourse) {
          e.preventDefault();
          router.push(`/course/${targetCourse}?chapter=${encodeURIComponent(targetChapterId)}`);
          return;
        }
      }

      // 2. Link ke section (/course/{courseSlug}#section-{sectionId} atau #section-{sectionId})
      const sectionMatch = url.hash.match(/^#section-(.+)$/);
      if (sectionMatch) {
        const targetSectionId = sectionMatch[1];
        const coursePathMatch = url.pathname.match(/^\/course\/([^/]+)/);
        const targetCourseSlug = coursePathMatch ? coursePathMatch[1] : null;
        const isSameCoursePath =
          href.startsWith("#") ||
          !targetCourseSlug ||
          String(targetCourseSlug) === String(courseSlug);

        if (isSameCoursePath) {
          e.preventDefault();
          e.stopPropagation();
          setExpandedSections((prev) =>
            prev.includes(targetSectionId) ? prev : [...prev, targetSectionId]
          );
          setTimeout(() => {
            document
              .getElementById(`section-${targetSectionId}`)
              ?.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 60);
          return;
        }

        e.preventDefault();
        router.push(`/course/${targetCourseSlug}#section-${targetSectionId}`);
        return;
      }

      // 3. Anchor heading dalam artikel (#slug)
      if (href.startsWith("#")) {
        const targetId = href.substring(1);
        if (targetId) {
          scrollToHeading(targetId);
          e.preventDefault();
          e.stopPropagation();
        }
      }
    } catch {
      // Biarkan navigasi default berjalan jika URL tidak valid
    }
  };

  const toggleSection = (secId: string) => {
    setExpandedSections((prev) => (prev.includes(secId) ? [] : [secId]));
  };

  const handleNavigate = (chapterId: string, sectionId: string) => {
    setActiveChapterId(chapterId);
    setExpandedSections([sectionId]);
    window.scrollTo({ top: 100, behavior: "smooth" });
  };

  const findSectionByChapter = (chapId: string) => {
    return (
      modules.find((sec) => sec.chapters.some((c) => c.id === chapId))?.id || ""
    );
  };

  const findSectionTitleByChapter = (chapId: string) => {
    return (
      modules.find((sec) => sec.chapters.some((c) => c.id === chapId))?.section || ""
    );
  };

  // ==========================================
  // LOGIC 3: TRIGGER POST "MULAI BELAJAR" (BULK INIT)
  // ==========================================
  const handleStartCourse = async () => {
    const customerId = getCustomerId();

    if (!customerId || !activeChapter) {
      showToast(
        "error",
        "Gagal memulai kelas: Sesi Anda tidak valid. Silakan muat ulang atau login kembali."
      );
      return;
    }

    setIsStarting(true);
    try {
      const token = getRealToken();

      const response = await fetch(`${getBaseUrl()}/add/course_progress`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customer_id: Number(customerId),
          course_id: Number(courseSlug),
          material_id: Number(activeChapter.id),
          status: "viewed",
        }),
      });

      if (response.ok) {
        showToast("success", "Selamat belajar! Kelas berhasil dimulai.");
        await fetchCurriculum();
      } else {
        const errText = await response.text();
        console.error(
          `[POST FAILED] BE menolak dengan status ${response.status}. Detail:`,
          errText,
        );
        showToast("error", `Gagal memulai kelas: Respons Server ${response.status}`);
      }
    } catch (error) {
      console.error("Gagal memulai kelas (Kesalahan Jaringan):", error);
      showToast("error", "Gagal memulai kelas: Terjadi gangguan jaringan.");
    } finally {
      setIsStarting(false);
    }
  };

  // ==========================================
  // LOGIC 4: UBAH STATUS JADI 'COMPLETED' (TOMBOL NEXT)
  // ==========================================
  const markCurrentChapterAsComplete = async () => {
    if (!activeChapter || completedChapterIds.includes(activeChapter.id))
      return;

    // Kuis tidak diupdate via endpoint material progress biasa, melainkan via submit quiz
    if (activeChapter.type === "quiz") return;

    const currentId = activeChapter.id;
    const customerId = getCustomerId();

    // 1. Optimistic UI: Layar langsung ceklis hijau & toast notifikasi
    setCompletedChapterIds((prev) => [...prev, currentId]);
    showToast("success", `Materi "${activeChapter.title}" selesai dipelajari!`);

    // 2. Kirim update ke Database
    if (customerId) {
      try {
        const token = getRealToken();

        const response = await fetch(
          `${getBaseUrl()}/update/course_progress/${currentId}/${customerId}`,
          {
            method: "PUT",
            cache: "no-store",
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (!response.ok) {
          const errText = await response.text();
          console.error(
            `[PUT FAILED] Gagal Update Materi ${currentId}:`,
            errText,
          );
        } else {
          fetchCurriculum();
        }
      } catch (error) {
        console.error("Gagal sinkronisasi progres:", error);
      }
    }
  };

  const handleNextNavigation = () => {
    markCurrentChapterAsComplete();
    if (nextChapter) {
      handleNavigate(nextChapter.id, findSectionByChapter(nextChapter.id));
    }
  };

  const handleFinishCourse = async () => {
    // 🛡️ Periksa apakah masih ada kuis berstatus publish yang belum lulus
    const unpassedQuiz = modules
      .flatMap((m) => m.chapters)
      .find((c) => c.type === "quiz" && c.quizData && c.quizData.is_passed !== 1);

    if (unpassedQuiz) {
      showToast(
        "info",
        `Harap selesaikan dan lulus kuis "${unpassedQuiz.title}" terlebih dahulu sebelum menyelesaikan kelas.`
      );
      // Navigasikan pengguna langsung ke tab/item kuis yang belum diselesaikan
      const parentSection = findSectionByChapter(unpassedQuiz.id);
      handleNavigate(unpassedQuiz.id, parentSection);
      return;
    }

    markCurrentChapterAsComplete();
    await checkCertificateStatus();
    setShowCompletionModal(true);
    showToast(
      "success",
      "Selamat! Anda telah menyelesaikan seluruh rangkaian materi kelas ini."
    );
  };

  const getSafeDriveUrl = (url?: string) => {
    if (!url) return "";
    const match = url.match(/(?:file\/d\/|id=)([\w-]+)/);
    if (match) {
      return `https://drive.google.com/file/d/${match[1]}/preview`;
    }
    return url;
  };

  if (!isLoaded && flatChapters.length === 0) {
    return (
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 pb-16 items-start animate-pulse">
        {/* Skeleton Sidebar Materi */}
        <aside className="w-full lg:w-80 xl:w-84 shrink-0 bg-white dark:bg-[#111111] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="h-6 w-40 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800/70 rounded-full" />
          <div className="space-y-3 pt-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 w-full bg-slate-100 dark:bg-slate-800/70 rounded-xl" />
            ))}
          </div>
        </aside>
        {/* Skeleton Konten Materi */}
        <div className="flex-1 w-full bg-white dark:bg-[#111111] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5">
          <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-8 w-2/3 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-64 w-full bg-slate-100 dark:bg-slate-800/70 rounded-2xl" />
          <div className="space-y-2.5">
            <div className="h-4 w-full bg-slate-100 dark:bg-slate-800/70 rounded" />
            <div className="h-4 w-5/6 bg-slate-100 dark:bg-slate-800/70 rounded" />
            <div className="h-4 w-3/4 bg-slate-100 dark:bg-slate-800/70 rounded" />
          </div>
        </div>
      </div>
    );
  }

  const safeUrl =
    activeChapter?.type === "document"
      ? getSafeDriveUrl(activeChapter.url)
      : activeChapter?.url;

  const isFirstMaterialIndex =
    flatChapters.findIndex((c) => c.id === activeChapter?.id) === 0;
  const isFirstMaterialLocked =
    isFirstMaterialIndex && activeChapter?.status === "locked";

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 animate-fade-in pb-16 items-start">
      {/* SIDEBAR DAFTAR MATERI & KUIS */}
      {!isSidebarCollapsed && (
        <aside className="w-full lg:w-80 xl:w-84 shrink-0 bg-white dark:bg-[#111111] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden lg:sticky lg:top-20 flex flex-col h-auto lg:h-[calc(100vh-6rem)] animate-fade-in transition-all">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 space-y-3">
            <div className="flex items-center justify-between">
              <h3
                className={`text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 ${googleSansAlt.className}`}
              >
                <span className="material-symbols-outlined text-[#00BCD4]">
                  menu_book
                </span>{" "}
                Daftar Materi
              </h3>

              {/* Tombol Tutup / Collapse Daftar Materi */}
              <button
                onClick={toggleMaterialsSidebar}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer"
                title="Sembunyikan Daftar Materi (Mode Layar Lebih Lebar)"
              >
                <span className="material-symbols-outlined text-[20px]">
                  first_page
                </span>
              </button>
            </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs font-bold text-slate-500 dark:text-slate-400">
              <span>Progres Belajar</span>
              <span className="text-[#00BCD4]">{courseProgress}%</span>
            </div>
            <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#00BCD4] transition-all duration-500 ease-out"
                style={{ width: `${courseProgress}%` }}
              />
            </div>
          </div>
        </div>

        <div className="p-3 max-h-[40vh] lg:max-h-full overflow-y-auto custom-scrollbar space-y-2">
          {modules.length === 0 ? (
            <p className="text-center text-slate-400 text-sm py-8">
              Materi belum tersedia.
            </p>
          ) : (
            modules.map((mod) => {
              const isExpanded = expandedSections.includes(mod.id);
              return (
                <div
                  key={mod.id}
                  id={`section-${mod.id}`}
                  className="bg-white dark:bg-slate-900/30 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  <button
                    onClick={() => toggleSection(mod.id)}
                    className="w-full flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left outline-none cursor-pointer"
                  >
                    <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      {mod.section}
                    </span>
                    <span
                      className={`material-symbols-outlined text-[18px] text-slate-400 transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`}
                    >
                      expand_more
                    </span>
                  </button>
                  <div
                    className={`transition-all duration-300 ease-in-out ${isExpanded ? "max-h-300 opacity-100 p-2" : "max-h-0 opacity-0 overflow-hidden"}`}
                  >
                    <div className="space-y-1">
                      {mod.chapters.length === 0 ? (
                        <p className="text-[11px] italic text-slate-400 dark:text-slate-500 px-2.5 py-2">
                          Materi sedang dipersiapkan.
                        </p>
                      ) : (
                        mod.chapters.map((chapter) => {
                        const isActive = activeChapterId === chapter.id;
                        const isUnlocked = isChapterUnlocked(chapter.id);
                        const isCompleted = completedChapterIds.includes(
                          chapter.id,
                        );
                        const isQuiz = chapter.type === "quiz";
                        const quizData = chapter.quizData;

                        return (
                          <button
                            key={chapter.id}
                            disabled={!isUnlocked}
                            onClick={() =>
                              isUnlocked && handleNavigate(chapter.id, mod.id)
                            }
                            className={`w-full text-left flex items-center justify-between gap-2 sm:gap-3 p-2.5 rounded-xl transition-all text-[13px] sm:text-sm font-medium outline-none cursor-pointer 
                                   ${
                                     isActive
                                       ? "bg-cyan-50 text-[#00BCD4] dark:bg-cyan-900/20 dark:text-cyan-400 font-bold border border-cyan-100 dark:border-cyan-800"
                                       : !isUnlocked
                                         ? "text-slate-300 dark:text-slate-600 opacity-60 cursor-not-allowed border border-transparent"
                                         : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent"
                                   }`}
                          >
                            <div className="flex items-center gap-2 overflow-hidden">
                              <span
                                className={`material-symbols-outlined text-[16px] sm:text-[18px] shrink-0 ${
                                  isActive
                                    ? "text-[#00BCD4]"
                                    : !isUnlocked
                                      ? "text-slate-300 dark:text-slate-600"
                                      : "text-slate-400"
                                }`}
                              >
                                {!isUnlocked
                                  ? "lock"
                                  : isQuiz
                                    ? "quiz"
                                    : chapter.type === "article"
                                      ? "article"
                                      : chapter.type === "video"
                                        ? "play_circle"
                                        : "picture_as_pdf"}
                              </span>
                              <span className="truncate">{chapter.title}</span>
                            </div>

                            {/* Badge Status untuk Kuis */}
                            {isQuiz && quizData ? (
                              <div className="flex items-center gap-1 shrink-0">
                                {quizData.is_passed === 1 ? (
                                  <span className="material-symbols-outlined text-[16px] text-emerald-500 shrink-0">
                                    check_circle
                                  </span>
                                ) : quizData.attempts > 0 ? (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
                                    Ulangi
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-cyan-100 text-[#00BCD4] dark:bg-cyan-950/60 dark:text-cyan-400">
                                    Kuis
                                  </span>
                                )}
                              </div>
                            ) : (
                              /* Badge Status untuk Materi Biasa */
                              <>
                                {isCompleted && !isActive && (
                                  <span className="material-symbols-outlined text-[14px] sm:text-[16px] text-emerald-500 shrink-0">
                                    check_circle
                                  </span>
                                )}
                                {isActive && (
                                  <span className="size-1.5 rounded-full bg-[#00BCD4] shrink-0 animate-pulse"></span>
                                )}
                              </>
                            )}
                          </button>
                        );
                      })
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
      )}

      {/* TAMPILAN MINIMIZE DESKTOP: Rail Vertikal Ramping (Tidak Offside / Tidak Menabrak Navbar) */}
      {isSidebarCollapsed && (
        <aside className="hidden lg:flex w-14 shrink-0 bg-white dark:bg-[#111111] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden sticky top-20 flex-col items-center py-4 gap-4 h-[calc(100vh-6rem)] transition-all z-20 animate-fade-in">
          {/* Tombol Buka / Expand Daftar Materi */}
          <button
            onClick={toggleMaterialsSidebar}
            className="size-10 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#00BCD4] hover:text-white text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shadow-xs group"
            title="Buka Daftar Materi"
          >
            <span className="material-symbols-outlined text-[22px] group-hover:scale-110 transition-transform">
              last_page
            </span>
          </button>

          {/* Ikon & Indikator Progres Vertikal */}
          <div className="flex-1 flex flex-col items-center justify-between py-2">
            <span className="material-symbols-outlined text-[#00BCD4] text-[20px]">
              menu_book
            </span>
            
            <div className="flex flex-col items-center gap-2">
              <span className="text-[10px] font-extrabold text-[#00BCD4] bg-[#00BCD4]/10 px-1.5 py-0.5 rounded-full border border-[#00BCD4]/20">
                {courseProgress}%
              </span>
              <span className="text-[9px] font-bold uppercase tracking-widest [writing-mode:vertical-lr] rotate-180 text-slate-400 dark:text-slate-500">
                Materi
              </span>
            </div>
          </div>
        </aside>
      )}

      {/* TAMPILAN MINIMIZE MOBILE: Bar Ramping In-Flow di Atas Konten (Tidak Mengapung ke Navbar) */}
      {isSidebarCollapsed && (
        <div className="lg:hidden w-full bg-white dark:bg-[#111111] rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between shadow-xs mb-2 animate-fade-in">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-[#00BCD4]/10 flex items-center justify-center text-[#00BCD4]">
              <span className="material-symbols-outlined text-[20px]">menu_book</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-slate-800 dark:text-white">Daftar Materi</span>
              <span className="text-[10px] font-semibold text-slate-400">Progres {courseProgress}%</span>
            </div>
          </div>
          <button
            onClick={toggleMaterialsSidebar}
            className="px-3 py-1.5 bg-[#00BCD4] text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer hover:bg-[#00acc1] transition-all"
          >
            <span>Buka Materi</span>
            <span className="material-symbols-outlined text-[16px]">expand_more</span>
          </button>
        </div>
      )}

      {/* AREA KONTEN */}
      <div className="flex-1 w-full flex flex-col gap-6 relative min-w-0">
        {activeChapter ? (
          <>
            <div
              className={`bg-white dark:bg-[#111111] p-4 sm:p-6 md:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden min-h-125 flex flex-col ${isFirstMaterialLocked ? "pb-32" : ""}`}
            >
              <div className="absolute top-0 left-0 w-1.5 h-full z-0 bg-[#00BCD4]"></div>

              {/* OVERLAY LAYAR BLUR (HANYA MUNCUL DI MATERI PERTAMA YANG LOCKED) */}
              {isFirstMaterialLocked && (
                <div className="absolute inset-0 z-50 flex flex-col items-center justify-start pt-12 sm:pt-16 bg-white/80 dark:bg-black/80 backdrop-blur-sm">
                  <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 text-center max-w-sm mx-4 transform transition-all mt-4">
                    <span className="material-symbols-outlined text-4xl sm:text-5xl text-[#00BCD4] mb-3 sm:mb-4">
                      school
                    </span>
                    <h3 className="text-lg sm:text-xl font-extrabold text-slate-800 dark:text-white mb-2">
                      Siap Memulai Kelas?
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-5 sm:mb-6 leading-relaxed">
                      Klik tombol di bawah untuk membuka seluruh akses materi dan merekam progres belajarmu.
                    </p>
                    <button
                      onClick={handleStartCourse}
                      disabled={isStarting}
                      className={`w-full bg-[#00BCD4] text-white py-3 sm:py-3.5 rounded-xl text-sm sm:text-base font-bold transition-all shadow-lg shadow-cyan-500/30 flex items-center justify-center gap-2 cursor-pointer ${isStarting ? "opacity-70 cursor-wait" : "hover:scale-105 hover:bg-[#00acc1]"}`}
                    >
                      {isStarting ? (
                        <>
                          <span className="size-4 sm:size-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                          Menyiapkan...
                        </>
                      ) : (
                        "Mulai Belajar"
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* HEADER KONTEN */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 sm:mb-6 border-b border-slate-100 dark:border-slate-800 pb-4 sm:pb-5">
                <div>
                  <div className="flex items-center gap-2 text-slate-400 text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-1.5 sm:mb-2">
                    <span className="material-symbols-outlined text-[14px] sm:text-[16px] text-[#00BCD4]">
                      {activeChapter.type === "article"
                        ? "menu_book"
                        : activeChapter.type === "video"
                          ? "play_circle"
                          : activeChapter.type === "quiz"
                            ? "quiz"
                            : "picture_as_pdf"}
                    </span>
                    {activeChapter.type === "article"
                      ? "Modul Bacaan"
                      : activeChapter.type === "video"
                        ? "Materi Video"
                        : activeChapter.type === "quiz"
                          ? "Kuis Evaluasi Sesi"
                          : "Dokumen Lampiran"}
                  </div>
                  <h2
                    className={`text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight sm:leading-snug ${googleSansAlt.className}`}
                  >
                    {activeChapter.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  {/* Tombol Daftar Isi Cepat (Hanya Muncul di Tipe Artikel jika ada Heading) */}
                  {activeChapter.type === "article" && articleHeadings.length >= 2 && (
                    <button
                      onClick={() => setIsTocDrawerOpen((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-cyan-500/30 bg-cyan-50/60 dark:bg-cyan-950/40 text-[#00BCD4] hover:bg-[#00BCD4] hover:text-white text-xs font-bold transition-all cursor-pointer shadow-2xs"
                      title="Buka Navigasi Daftar Isi Artikel"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        format_list_bulleted
                      </span>
                      <span>Daftar Isi ({articleHeadings.length})</span>
                    </button>
                  )}

                  {/* Tombol Toggle Sembunyikan / Buka Daftar Materi */}
                  <button
                    onClick={toggleMaterialsSidebar}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 hover:text-[#00BCD4] hover:border-[#00BCD4]/50 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                    title={isSidebarCollapsed ? "Tampilkan Daftar Materi" : "Sembunyikan Daftar Materi (Layar Lebih Lebar)"}
                  >
                    <span className="material-symbols-outlined text-[18px] text-[#00BCD4]">
                      {isSidebarCollapsed ? "menu_book" : "dock_to_right"}
                    </span>
                    <span>{isSidebarCollapsed ? "Buka Daftar Materi" : "Layar Lebar"}</span>
                  </button>

                  {activeChapter.type === "document" && safeUrl && (
                    <a
                      href={safeUrl.replace("/preview", "/view")}
                      target="_blank"
                      rel="noreferrer"
                      className="hidden sm:flex items-center gap-1.5 bg-cyan-50 dark:bg-cyan-900/20 text-[#00BCD4] px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#00BCD4] hover:text-white transition-all shadow-sm shrink-0"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        open_in_new
                      </span>{" "}
                      Buka Penuh
                    </a>
                  )}
                </div>
              </div>

              {/* 1. TAMPILAN MATERI BACAAN (ARTICLE) */}
              {activeChapter.type === "article" && (
                <div
                  ref={articleContentRef}
                  onClick={handleArticleClick}
                  className={
                    "prose prose-sm sm:prose-base md:prose-lg prose-slate dark:prose-invert max-w-none leading-relaxed " +
                    // Headings (H1 - H6)
                    "[&>h1]:text-3xl sm:[&>h1]:text-4xl [&>h1]:font-black [&>h1]:text-slate-900 dark:[&>h1]:text-white [&>h1]:mb-6 [&>h1]:mt-10 [&>h1]:tracking-tight " +
                    "[&>h2]:text-2xl sm:[&>h2]:text-3xl [&>h2]:font-extrabold [&>h2]:text-slate-900 dark:[&>h2]:text-white [&>h2]:mb-6 [&>h2]:mt-10 [&>h2]:tracking-tight " +
                    "[&>h3]:text-xl sm:[&>h3]:text-2xl [&>h3]:font-bold [&>h3]:text-slate-900 dark:[&>h3]:text-white [&>h3]:mb-4 [&>h3]:mt-8 [&>h3]:tracking-tight " +
                    "[&>h4]:text-lg sm:[&>h4]:text-xl [&>h4]:font-bold [&>h4]:text-slate-900 dark:[&>h4]:text-white [&>h4]:mb-3 [&>h4]:mt-6 [&>h4]:tracking-tight " +
                    "[&>h5]:text-base sm:[&>h5]:text-lg [&>h5]:font-bold [&>h5]:text-slate-900 dark:[&>h5]:text-white [&>h5]:mb-2 [&>h5]:mt-4 [&>h5]:tracking-tight " +
                    "[&>h6]:text-sm sm:[&>h6]:text-base [&>h6]:font-bold [&>h6]:text-slate-800 dark:[&>h6]:text-slate-200 [&>h6]:mb-2 [&>h6]:mt-3 [&>h6]:tracking-tight " +
                    // Paragraf
                    "[&>p]:text-slate-600 dark:[&>p]:text-slate-300 [&>p]:mb-5 [&>p]:text-base sm:[&>p]:text-[17px] [&>p]:leading-relaxed " +
                    // Blok Kode & Syntax Tokens
                    "[&>pre]:bg-[#0f111a] [&>pre]:text-slate-200 [&>pre]:p-5 [&>pre]:rounded-2xl [&>pre]:font-mono [&>pre]:text-sm [&>pre]:shadow-xl [&>pre]:border [&>pre]:border-slate-800 [&>pre]:overflow-x-auto " +
                    "[&_.hljs-comment]:text-slate-400 [&_.hljs-quote]:text-slate-400 [&_.hljs-quote]:italic " +
                    "[&_.hljs-keyword]:text-rose-400 [&_.hljs-selector-tag]:text-rose-400 " +
                    "[&_.hljs-string]:text-emerald-300 [&_.hljs-regexp]:text-emerald-300 " +
                    "[&_.hljs-number]:text-amber-300 [&_.hljs-literal]:text-teal-300 " +
                    "[&_.hljs-function]:text-cyan-300 [&_.hljs-title]:text-yellow-300 " +
                    "[&_.hljs-params]:text-orange-200 [&_.hljs-built_in]:text-purple-400 " +
                    "[&_.hljs-attr]:text-cyan-400 [&_.hljs-attribute]:text-cyan-400 " +
                    "[&_.hljs-type]:text-emerald-400 [&_.hljs-class]:text-yellow-300 " +
                    // Blockquote, Link, Marks, Sub/Sup & Inline Code
                    "[&>blockquote]:border-l-4 [&>blockquote]:border-[#00BCD4] [&>blockquote]:bg-cyan-50/50 dark:[&>blockquote]:bg-cyan-900/10 [&>blockquote]:p-5 [&>blockquote]:rounded-r-2xl [&>blockquote]:italic [&>blockquote]:text-slate-700 dark:[&>blockquote]:text-slate-300 " +
                    "[&_a]:text-[#00BCD4] [&_a]:underline [&_a]:underline-offset-4 [&_a]:font-semibold hover:[&_a]:text-cyan-600 " +
                    "[&_u]:underline [&_u]:underline-offset-4 " +
                    "[&_mark]:rounded-md [&_mark]:px-1 [&_mark]:py-0.5 [&_mark]:text-inherit " +
                    "[&_sub]:text-[0.75em] [&_sub]:bottom-[-0.25em] " +
                    "[&_sup]:text-[0.75em] [&_sup]:top-[-0.5em] " +
                    "[&_:not(pre)>code]:bg-slate-100 dark:[&_:not(pre)>code]:bg-slate-800 [&_:not(pre)>code]:text-[#00BCD4] [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:rounded-md [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-sm " +
                    "[&>hr]:my-8 [&>hr]:border-slate-200 dark:[&>hr]:border-slate-800 " +
                    // Tabel
                    "[&_table]:w-full [&_table]:border-collapse [&_table]:my-6 [&_table]:rounded-xl [&_table]:overflow-hidden [&_table]:border [&_table]:border-slate-200 dark:[&_table]:border-slate-700 " +
                    "[&_th]:bg-slate-100 dark:[&_th]:bg-slate-800 [&_th]:font-bold [&_th]:p-3 [&_th]:text-left [&_th]:text-slate-800 dark:[&_th]:text-slate-200 [&_th]:border [&_th]:border-slate-200 dark:[&_th]:border-slate-700 " +
                    "[&_td]:p-3 [&_td]:border [&_td]:border-slate-200 dark:[&_td]:border-slate-700 [&_td]:text-slate-700 dark:[&_td]:text-slate-300 " +
                    // Task List / Checklist
                    "[&_ul[data-type='taskList']]:list-none [&_ul[data-type='taskList']]:p-0 [&_ul[data-type='taskList']]:my-4 [&_ul[data-type='taskList']]:space-y-2 " +
                    "[&_ul[data-type='taskList']_li]:flex [&_ul[data-type='taskList']_li]:items-start [&_ul[data-type='taskList']_li]:gap-3 [&_ul[data-type='taskList']_li]:m-0 [&_ul[data-type='taskList']_li]:p-0 " +
                    "[&_ul[data-type='taskList']_li_label]:flex [&_ul[data-type='taskList']_li_label]:items-center [&_ul[data-type='taskList']_li_label]:justify-center [&_ul[data-type='taskList']_li_label]:select-none [&_ul[data-type='taskList']_li_label]:cursor-pointer [&_ul[data-type='taskList']_li_label]:pt-[3px] [&_ul[data-type='taskList']_li_label]:shrink-0 " +
                    "[&_ul[data-type='taskList']_li_label_input]:size-[18px] [&_ul[data-type='taskList']_li_label_input]:rounded-md [&_ul[data-type='taskList']_li_label_input]:border-slate-300 dark:[&_ul[data-type='taskList']_li_label_input]:border-slate-600 [&_ul[data-type='taskList']_li_label_input]:text-[#00BCD4] [&_ul[data-type='taskList']_li_label_input]:focus:ring-2 [&_ul[data-type='taskList']_li_label_input]:focus:ring-[#00BCD4]/30 [&_ul[data-type='taskList']_li_label_input]:cursor-pointer " +
                    "[&_ul[data-type='taskList']_li_div]:flex-1 [&_ul[data-type='taskList']_li_div]:min-w-0 " +
                    "[&_ul[data-type='taskList']_li_div>p]:m-0 [&_ul[data-type='taskList']_li_div>p]:p-0 [&_ul[data-type='taskList']_li_div>p]:leading-relaxed " +
                    "[&_li[data-checked='true']>div]:line-through [&_li[data-checked='true']>div]:text-slate-400 dark:[&_li[data-checked='true']>div]:text-slate-500 " +
                    // Images & Layout
                    "[&_img]:rounded-2xl [&_img]:shadow-lg [&_img]:mt-2 [&_img]:max-w-full [&_img]:h-auto [&_img]:border [&_img]:border-slate-200 dark:[&_img]:border-slate-800 " +
                    "article-canvas flex-1 break-words"
                  }
                  dangerouslySetInnerHTML={{
                    __html: formatArticleHtml(activeChapter.content || ""),
                  }}
                />
              )}

              {/* 2. TAMPILAN DOKUMEN / VIDEO */}
              {(activeChapter.type === "document" ||
                activeChapter.type === "video") && (
                <div className="flex flex-col gap-4 flex-1">
                  <div className="relative w-full flex-1 aspect-video md:aspect-16/10 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0f111a] shadow-inner group">
                    {safeUrl ? (
                      <>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 z-0 bg-slate-50 dark:bg-[#0f111a]">
                          <span className="size-8 border-4 border-slate-200 dark:border-slate-800 border-t-[#00BCD4] rounded-full animate-spin mb-3"></span>
                          <p className="text-xs sm:text-sm font-medium animate-pulse">
                            Memuat media...
                          </p>
                        </div>
                        <iframe
                          src={safeUrl}
                          className="absolute inset-0 w-full h-full z-10 bg-transparent"
                          allowFullScreen
                        ></iframe>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8 text-center relative z-10">
                        <span className="material-symbols-outlined text-4xl sm:text-5xl mb-2">
                          broken_image
                        </span>
                        <p className="text-xs sm:text-sm font-bold">
                          Media belum dilampirkan.
                        </p>
                      </div>
                    )}
                  </div>

                  {safeUrl && activeChapter.type === "document" && (
                    <a
                      href={safeUrl.replace("/preview", "/view")}
                      target="_blank"
                      rel="noreferrer"
                      className="sm:hidden flex items-center justify-center gap-1.5 bg-cyan-50 dark:bg-cyan-900/20 text-[#00BCD4] px-4 py-3 rounded-xl text-xs font-bold hover:bg-[#00BCD4] hover:text-white transition-all shadow-sm w-full"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        open_in_new
                      </span>{" "}
                      Buka di Tab Baru
                    </a>
                  )}
                </div>
              )}

              {/* 3. TAMPILAN KUIS AKHIR SESI (QUIZ CARD) */}
              {activeChapter.type === "quiz" && activeChapter.quizData && (
                <div className="flex flex-col gap-6 flex-1 py-2">
                  <div className="bg-linear-to-br from-cyan-50/40 via-white to-slate-50/60 dark:from-cyan-950/20 dark:via-[#131620] dark:to-slate-900/40 p-6 sm:p-8 rounded-2xl border border-cyan-100/80 dark:border-cyan-900/40 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="size-11 rounded-2xl bg-cyan-100/70 dark:bg-cyan-900/40 text-[#00BCD4] dark:text-cyan-300 flex items-center justify-center border border-cyan-200/50 dark:border-cyan-800/40">
                          <span className="material-symbols-outlined text-2xl">quiz</span>
                        </div>
                        <div>
                          <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-[#00BCD4] dark:text-cyan-400">
                            Evaluasi Pemahaman Sesi
                          </span>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {findSectionTitleByChapter(activeChapter.id)}
                          </p>
                        </div>
                      </div>

                      {activeChapter.quizData.is_passed === 1 ? (
                        <span className="px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 border border-emerald-300 dark:border-emerald-800">
                          <span className="material-symbols-outlined text-[16px]">verified</span>
                          Lulus ({activeChapter.quizData.highest_score || 100})
                        </span>
                      ) : activeChapter.quizData.attempts >= 2 ? (
                        <span className="px-3.5 py-1.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5 border border-rose-300 dark:border-rose-800">
                          <span className="material-symbols-outlined text-[16px]">block</span>
                          Belum Lulus ({activeChapter.quizData.attempts}/2 Percobaan - Batas Maksimal)
                        </span>
                      ) : activeChapter.quizData.attempts > 0 ? (
                        <span className="px-3.5 py-1.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 text-xs font-bold flex items-center gap-1.5 border border-amber-300 dark:border-amber-800">
                          <span className="material-symbols-outlined text-[16px]">history</span>
                          Belum Lulus ({activeChapter.quizData.attempts}/2 Percobaan)
                        </span>
                      ) : (
                        <span className="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px]">schedule</span>
                          Belum Dikerjakan (Maks. 2x)
                        </span>
                      )}
                    </div>

                    {activeChapter.quizData.description && (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {activeChapter.quizData.description}
                      </p>
                    )}

                    {/* Metadata Kuis */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="p-4 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
                        <span className="material-symbols-outlined text-amber-500 text-2xl">timer</span>
                        <div>
                          <span className="text-[11px] text-slate-400 block font-semibold">Durasi Waktu</span>
                          <span className="text-sm font-bold text-slate-800 dark:text-white">
                            {activeChapter.quizData.time_limit} Menit
                          </span>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
                        <span className="material-symbols-outlined text-emerald-500 text-2xl">verified</span>
                        <div>
                          <span className="text-[11px] text-slate-400 block font-semibold">Batas Lulus</span>
                          <span className="text-sm font-bold text-slate-800 dark:text-white">
                            {activeChapter.quizData.passing_score}%
                          </span>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center gap-3">
                        <span className="material-symbols-outlined text-amber-500 text-2xl">military_tech</span>
                        <div>
                          <span className="text-[11px] text-slate-400 block font-semibold">Nilai Terbaik</span>
                          <span className="text-sm font-bold text-slate-800 dark:text-white">
                            {activeChapter.quizData.highest_score ? `${activeChapter.quizData.highest_score}` : "-"}
                          </span>
                        </div>
                      </div>

                      <div className={`p-4 rounded-xl border flex items-center gap-3 ${
                        activeChapter.quizData.attempts >= 2 && activeChapter.quizData.is_passed !== 1
                          ? "bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40"
                          : "bg-white dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800"
                      }`}>
                        <span className={`material-symbols-outlined text-2xl ${
                          activeChapter.quizData.attempts >= 2 && activeChapter.quizData.is_passed !== 1
                            ? "text-rose-500"
                            : "text-cyan-600 dark:text-cyan-400"
                        }`}>
                          replay
                        </span>
                        <div>
                          <span className="text-[11px] text-slate-400 block font-semibold">Percobaan</span>
                          <span className={`text-sm font-bold ${
                            activeChapter.quizData.attempts >= 2 && activeChapter.quizData.is_passed !== 1
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-slate-800 dark:text-white"
                          }`}>
                            {activeChapter.quizData.attempts} / 2
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* CTA Button Mulai / Ulangi / Lihat Pembahasan (Batas Maksimal 2x Percobaan Mutlak) */}
                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      {activeChapter.quizData.attempts >= 2 ? (
                        <>
                          <button
                            disabled
                            className="w-full sm:w-auto px-8 py-3.5 bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-xl text-sm font-bold transition-all cursor-not-allowed flex items-center justify-center gap-2"
                            title="Batas maksimal 2x percobaan telah tercapai"
                          >
                            <span className="material-symbols-outlined text-lg">lock</span>
                            <span>Batas 2x Percobaan Tercapai</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setReviewModalState({
                                isOpen: true,
                                quizId: activeChapter.quizData!.quiz_id,
                                quizTitle: activeChapter.quizData?.title,
                              })
                            }
                            className="w-full sm:w-auto px-6 py-3.5 bg-cyan-50/80 hover:bg-cyan-100/90 dark:bg-cyan-950/40 dark:hover:bg-cyan-900/60 text-cyan-900 dark:text-cyan-200 border border-cyan-200/80 dark:border-cyan-800/70 rounded-xl text-sm font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-lg text-[#00BCD4]">history_edu</span>
                            <span>Lihat Pembahasan & Riwayat</span>
                          </button>
                        </>
                      ) : activeChapter.quizData.is_passed === 1 ? (
                        <>
                          <button
                            onClick={() =>
                              setActiveQuizModal({
                                isOpen: true,
                                quizId: activeChapter.quizData!.quiz_id,
                                sectionName: findSectionTitleByChapter(activeChapter.id),
                                currentAttempts: activeChapter.quizData?.attempts || 0,
                                isPassed: true,
                              })
                            }
                            className="w-full sm:w-auto px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-lg">refresh</span>
                            <span>Ulangi Kuis (Percobaan Ke-2 / Terakhir)</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setReviewModalState({
                                isOpen: true,
                                quizId: activeChapter.quizData!.quiz_id,
                                quizTitle: activeChapter.quizData?.title,
                              })
                            }
                            className="w-full sm:w-auto px-6 py-3.5 bg-cyan-50/80 hover:bg-cyan-100/90 dark:bg-cyan-950/40 dark:hover:bg-cyan-900/60 text-cyan-900 dark:text-cyan-200 border border-cyan-200/80 dark:border-cyan-800/70 rounded-xl text-sm font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-lg text-[#00BCD4]">history_edu</span>
                            <span>Lihat Pembahasan & Riwayat</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() =>
                              setActiveQuizModal({
                                isOpen: true,
                                quizId: activeChapter.quizData!.quiz_id,
                                sectionName: findSectionTitleByChapter(activeChapter.id),
                                currentAttempts: activeChapter.quizData?.attempts || 0,
                                isPassed: false,
                              })
                            }
                            className="w-full sm:w-auto px-8 py-3.5 bg-[#00BCD4] hover:bg-[#00acc1] text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-lg">
                              {activeChapter.quizData.attempts > 0 ? "replay" : "play_arrow"}
                            </span>
                            <span>
                              {activeChapter.quizData.attempts > 0
                                ? "Ulangi Kuis (Percobaan Ke-2 / Terakhir)"
                                : "Mulai Kerjakan Kuis"}
                            </span>
                          </button>

                          {activeChapter.quizData.attempts > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setReviewModalState({
                                  isOpen: true,
                                  quizId: activeChapter.quizData!.quiz_id,
                                  quizTitle: activeChapter.quizData?.title,
                                })
                              }
                              className="w-full sm:w-auto px-6 py-3.5 bg-cyan-50/80 hover:bg-cyan-100/90 dark:bg-cyan-950/40 dark:hover:bg-cyan-900/60 text-cyan-900 dark:text-cyan-200 border border-cyan-200/80 dark:border-cyan-800/70 rounded-xl text-sm font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-lg text-[#00BCD4]">history_edu</span>
                              <span>Lihat Pembahasan Percobaan 1</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* BUTTON NAVIGATION BAWAH */}
            <div
              className={`flex flex-row items-center justify-between gap-3 mt-4 ${isFirstMaterialLocked ? "opacity-0 pointer-events-none" : "opacity-100 transition-opacity duration-500"}`}
            >
              {prevChapter ? (
                <button
                  onClick={() =>
                    handleNavigate(
                      prevChapter.id,
                      findSectionByChapter(prevChapter.id),
                    )
                  }
                  className={`flex-1 flex items-center justify-center gap-1 sm:gap-2 px-3 sm:px-5 py-2.5 sm:py-3 bg-white dark:bg-[#111111] border border-slate-200 dark:border-slate-800 hover:border-[#00BCD4] hover:text-[#00BCD4] text-slate-600 dark:text-slate-300 rounded-xl sm:rounded-2xl text-[11px] sm:text-sm font-bold transition-all shadow-sm active:scale-95 cursor-pointer ${googleSansAlt.className}`}
                >
                  <span className="material-symbols-outlined text-[16px] sm:text-[18px]">
                    arrow_back
                  </span>
                  <span className="truncate">Sebelumnya</span>
                </button>
              ) : (
                <div className="flex-1"></div>
              )}

              {nextChapter ? (
                <button
                  onClick={handleNextNavigation}
                  className={`flex-1 flex items-center justify-center gap-1 sm:gap-2 px-3 sm:px-6 py-2.5 sm:py-3 bg-[#00BCD4] hover:bg-[#00acc1] text-white rounded-xl sm:rounded-2xl text-[11px] sm:text-sm font-bold transition-all shadow-lg shadow-cyan-500/20 active:scale-95 cursor-pointer ${googleSansAlt.className}`}
                >
                  <span className="truncate">Selanjutnya</span>
                  <span className="material-symbols-outlined text-[16px] sm:text-[18px]">
                    arrow_forward
                  </span>
                </button>
              ) : (
                <button
                  onClick={handleFinishCourse}
                  className={`flex-1 flex items-center justify-center gap-1 sm:gap-2 px-3 sm:px-6 py-2.5 sm:py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl sm:rounded-2xl text-[11px] sm:text-sm font-bold shadow-lg shadow-emerald-500/20 active:scale-95 cursor-pointer ${googleSansAlt.className}`}
                >
                  <span className="material-symbols-outlined text-[16px] sm:text-[18px]">
                    check_circle
                  </span>
                  <span className="truncate">Selesai</span>
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 dark:bg-[#111111] rounded-3xl border border-slate-200 dark:border-slate-800 h-125">
            <span className="material-symbols-outlined text-5xl sm:text-6xl text-slate-300 dark:text-slate-700 mb-4">
              menu_book
            </span>
            <p className="text-sm sm:text-base text-slate-500 font-medium">
              Pilih materi di menu samping untuk mulai belajar.
            </p>
          </div>
        )}
      </div>

      {/* STUDENT QUIZ MODAL */}
      <StudentQuizModal
        isOpen={activeQuizModal.isOpen}
        onClose={() => setActiveQuizModal({ isOpen: false, quizId: 0, currentAttempts: 0, isPassed: false })}
        quizId={activeQuizModal.quizId}
        courseId={courseSlug}
        customerId={getCustomerId()}
        sectionName={activeQuizModal.sectionName}
        currentAttempts={activeQuizModal.currentAttempts}
        isPassed={activeQuizModal.isPassed}
        onQuizCompleted={async (result) => {
          if (result.is_passed === "yes") {
            const quizChapterId = `quiz-${activeQuizModal.quizId}`;
            setCompletedChapterIds((prev) =>
              prev.includes(quizChapterId) ? prev : [...prev, quizChapterId]
            );
          }
          await fetchCurriculum();
        }}
      />

      {/* QUIZ REVIEW & ATTEMPT HISTORY MODAL */}
      <QuizReviewModal
        isOpen={reviewModalState.isOpen}
        onClose={() => setReviewModalState({ isOpen: false, quizId: 0, quizTitle: "" })}
        quizId={reviewModalState.quizId}
        customerId={getCustomerId()}
        quizTitle={reviewModalState.quizTitle}
      />

      {/* COURSE COMPLETION MODERN MODAL DIALOG */}
      {showCompletionModal && (
        <div className="fixed inset-0 z-9999 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-300">
          <div className="relative w-full max-w-lg bg-white dark:bg-[#161c28] border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl text-center transform transition-all animate-in zoom-in-95 duration-300">
            {/* Ambient Glow */}
            <div className="absolute -top-16 left-1/2 -translate-x-1/2 size-40 bg-gradient-to-br from-cyan-400/20 via-emerald-400/20 to-blue-400/20 rounded-full blur-3xl pointer-events-none" />

            {/* Celebration Trophy Icon */}
            <div className="relative mx-auto size-20 sm:size-24 rounded-3xl bg-gradient-to-tr from-[#00BCD4]/10 via-emerald-500/10 to-[#00BCD4]/20 border border-[#00BCD4]/30 flex items-center justify-center shadow-lg shadow-cyan-500/10 mb-5">
              <span className="material-symbols-outlined text-4xl sm:text-5xl text-[#00BCD4] animate-bounce">
                workspace_premium
              </span>
            </div>

            {/* Badge */}
            <div className="flex items-center justify-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40 uppercase tracking-wider">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Materi 100% Selesai
              </span>
            </div>

            {/* Headline */}
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">
              Selamat! Anda Menyelesaikan Semua Materi 🎉
            </h3>

            {/* Subtitle */}
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm leading-relaxed mb-6">
              {hasCertificate
                ? "Luar biasa! Seluruh materi dan tugas akhir pada kelas ini telah berhasil Anda tuntaskan secara paripurna."
                : "Luar biasa! Seluruh materi dan kurikulum pada kelas ini telah berhasil Anda tuntaskan."}
            </p>

            {/* Callout Card: Proposisi Berdasarkan Status Sertifikat */}
            {hasCertificate ? (
              <div className="bg-gradient-to-br from-emerald-500/10 via-cyan-500/10 to-emerald-500/15 dark:from-emerald-950/30 dark:via-[#16292b] dark:to-cyan-950/40 border border-emerald-500/30 dark:border-emerald-500/40 rounded-2xl p-4 sm:p-5 text-left mb-6 relative overflow-hidden">
                <div className="flex items-start gap-3.5">
                  <div className="size-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5">
                    <span className="material-symbols-outlined text-[24px]">
                      workspace_premium
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        Sertifikat Kelulusan Resmi Anda Sudah Terbit 🎓
                      </h4>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-500 text-white">
                        Tersedia
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      Selamat! E-Certificate resmi kelulusan Anda untuk kursus ini telah terverifikasi dan ditandatangani. Anda dapat melihat, membagikan, atau mengunduh sertifikat digital Anda di halaman sertifikat profil.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-gradient-to-br from-cyan-500/5 via-emerald-500/5 to-cyan-500/10 dark:from-cyan-950/20 dark:via-[#162235] dark:to-cyan-950/30 border border-cyan-500/20 dark:border-cyan-500/30 rounded-2xl p-4 sm:p-5 text-left mb-6 relative overflow-hidden">
                <div className="flex items-start gap-3.5">
                  <div className="size-10 rounded-xl bg-[#00BCD4]/10 border border-[#00BCD4]/30 flex items-center justify-center shrink-0 text-[#00BCD4] mt-0.5">
                    <span className="material-symbols-outlined text-[22px]">
                      assignment_turned_in
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        Klaim E-Certificate Kelulusan Resmi
                      </h4>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-[#00BCD4] text-white">
                        Wajib
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      Sertifikat resmi hanya dapat diterbitkan setelah Anda mengumpulkan <strong>tugas akhir (assignment)</strong>. Kirimkan tautan repository GitHub dan demo proyek Anda sekarang agar segera dievaluasi oleh tim instruktur!
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setShowCompletionModal(false)}
                className="flex-1 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs sm:text-sm font-bold transition-all cursor-pointer"
              >
                {hasCertificate ? "Tutup" : "Nanti Saja"}
              </button>

              {hasCertificate ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowCompletionModal(false);
                    window.location.href = "/profile?tab=certificates";
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-[#00BCD4] hover:from-emerald-600 hover:to-teal-600 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-emerald-500/25 active:scale-95 transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    workspace_premium
                  </span>
                  <span>Lihat Sertifikat</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setShowCompletionModal(false);
                    // Pindah ke tab assignment tanpa membuka popup formulir pengisian
                    window.dispatchEvent(new CustomEvent('switchTab', { detail: 'assignments' }));
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#00BCD4] to-cyan-500 hover:from-cyan-500 hover:to-cyan-600 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-cyan-500/25 active:scale-95 transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    send
                  </span>
                  <span>Kirim Assignment Sekarang</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FLOATING QUICK JUMP TABLE OF CONTENTS (TOC) BUTTON */}
      {activeChapter?.type === "article" && articleHeadings.length >= 2 && (
        <aside
          aria-label="Navigasi Daftar Isi Artikel"
          className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-2 print:hidden animate-fade-in"
        >
          <button
            onClick={() => setIsTocDrawerOpen((prev) => !prev)}
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-white border border-cyan-500/40 shadow-xl hover:shadow-cyan-500/20 hover:border-[#00BCD4] backdrop-blur-md transition-all active:scale-95 cursor-pointer group text-xs font-bold"
            title="Buka Navigasi Daftar Isi Artikel"
          >
            <span className="material-symbols-outlined text-[18px] text-[#00BCD4] group-hover:rotate-12 transition-transform">
              toc
            </span>
            <span className="font-bold">Daftar Isi</span>
            <span className="size-5 rounded-full bg-[#00BCD4] text-white text-[10px] font-black flex items-center justify-center">
              {articleHeadings.length}
            </span>
          </button>
        </aside>
      )}

      {/* FLOATING TABLE OF CONTENTS DRAWER / SLIDE-OVER PANEL */}
      {isTocDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div
            className="fixed inset-0"
            onClick={() => setIsTocDrawerOpen(false)}
          />
          <div className="relative w-full max-w-sm h-full bg-white dark:bg-[#131620] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-300">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-cyan-100/70 dark:bg-cyan-900/40 text-[#00BCD4] flex items-center justify-center">
                  <span className="material-symbols-outlined text-xl">
                    format_list_bulleted
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                    Daftar Isi Artikel
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {articleHeadings.length} Bagian Materi
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsTocDrawerOpen(false)}
                className="size-8 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                title="Tutup"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Drawer Content / List Headings dengan Scrollspy */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-1">
              {articleHeadings.map((h, i) => {
                const isActive = activeHeadingId === h.id;
                const indentClass =
                  h.level === 1 || h.level === 2
                    ? "pl-3 font-bold"
                    : h.level === 3
                    ? "pl-6 text-[13px] font-medium"
                    : "pl-9 text-xs font-normal";

                return (
                  <button
                    key={`${h.id}-${i}`}
                    onClick={() => scrollToHeading(h.id)}
                    className={`w-full text-left py-2 px-3 rounded-xl transition-all flex items-start gap-2.5 cursor-pointer group ${indentClass} ${
                      isActive
                        ? "bg-cyan-500/10 text-[#00BCD4] font-bold border-l-3 border-[#00BCD4] dark:bg-cyan-950/40"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-[#00BCD4]"
                    }`}
                  >
                    <span
                      className={`text-[11px] pt-0.5 shrink-0 transition-colors ${
                        isActive
                          ? "text-[#00BCD4]"
                          : "text-slate-400 group-hover:text-[#00BCD4]"
                      }`}
                    >
                      {h.level <= 2 ? "§" : "•"}
                    </span>
                    <span className="line-clamp-2 leading-snug">{h.text}</span>
                  </button>
                );
              })}
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center text-[11px] text-slate-500">
              <span>Klik judul untuk melompat</span>
              <button
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  setIsTocDrawerOpen(false);
                }}
                className="text-[#00BCD4] hover:underline font-bold flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">arrow_upward</span>
                Ke Atas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
