"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { DM_Sans } from "next/font/google";
import { useStudentQuiz } from "@/hooks/useStudentQuiz";
import { QuizSubmitResult } from "@/types";
import QuizReviewModal from "./QuizReviewModal";

const googleSansAlt = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
});

interface StudentQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  quizId: number;
  courseId: number | string;
  customerId: number | string;
  sectionName?: string;
  currentAttempts?: number;
  isPassed?: boolean;
  onQuizCompleted?: (result: QuizSubmitResult) => void;
}

type QuizStage = "intro" | "in_progress" | "submitting" | "result";

const MAX_ATTEMPTS = 2;

interface QuizDraftData {
  quizId: number;
  customerId: string | number;
  courseId?: string | number;
  answers: Record<number | string, "a" | "b" | "c" | "d">;
  timeRemaining: number;
  currentQuestionIndex: number;
  savedAt: number;
}

export default function StudentQuizModal({
  isOpen,
  onClose,
  quizId,
  courseId,
  customerId,
  sectionName,
  currentAttempts = 0,
  isPassed = false,
  onQuizCompleted,
}: StudentQuizModalProps) {
  const {
    activeQuizDetail,
    loadingDetail,
    detailError,
    submitResult,
    submitError,
    fetchQuizDetail,
    submitQuiz,
    resetQuizState,
  } = useStudentQuiz();

  const quiz = activeQuizDetail?.quiz;
  const questions = useMemo(() => activeQuizDetail?.questions || [], [activeQuizDetail?.questions]);

  const [stage, setStage] = useState<QuizStage>("intro");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number | string, "a" | "b" | "c" | "d">>({});
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [savedDraft, setSavedDraft] = useState<QuizDraftData | null>(null);
  const [liveAttempts, setLiveAttempts] = useState<number | null>(null);

  const currentQuestion = questions[currentQuestionIndex];
  // Batas maksimal 2x percobaan kuis mutlak (tidak ada bypass)
  const currentAttemptsCount = liveAttempts !== null ? liveAttempts : (currentAttempts ?? (quiz as any)?.attempts ?? 0);
  const isLimitReached = currentAttemptsCount >= MAX_ATTEMPTS;

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const navContainerRef = useRef<HTMLDivElement | null>(null);
  const numberBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Auto-scroll panel nomor agar nomor soal aktif selalu terlihat di tengah (responsive)
  useEffect(() => {
    if (stage === "in_progress") {
      const activeBtn = numberBtnRefs.current[currentQuestionIndex];
      if (activeBtn) {
        activeBtn.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
          inline: "center",
        });
      }
    }
  }, [currentQuestionIndex, stage]);

  // Helper geser manual panel nomor
  const handleScrollNav = (direction: "left" | "right") => {
    if (navContainerRef.current) {
      const scrollAmount = direction === "left" ? -160 : 160;
      navContainerRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  // Fetch detail quiz dan periksa draft tersimpan saat modal dibuka
  useEffect(() => {
    if (isOpen && quizId) {
      resetQuizState();
      setStage("intro");
      setCurrentQuestionIndex(0);
      setAnswers({});
      setShowExitConfirm(false);
      setShowSubmitConfirm(false);
      setShowReviewModal(false);
      fetchQuizDetail(quizId);

      // Cek apakah ada draft (Server-side + Fallback LocalStorage)
      const loadDraft = async () => {
        let draftFound: QuizDraftData | null = null;
        const draftKey = `quiz_draft_${quizId}_${customerId}`;

        // 1. Cek draft dari Server Backend
        try {
          const res = await fetch(`/api/course-quiz?action=draft&quizId=${quizId}&customerId=${customerId}`, {
            cache: 'no-store'
          });
          if (res.ok) {
            const json = await res.json().catch(() => ({}));
            if (json?.has_draft && json?.data && json.data.time_remaining_seconds > 0) {
              const d = json.data;
              draftFound = {
                quizId,
                customerId,
                courseId,
                answers: d.answers || {},
                currentQuestionIndex: 0,
                timeRemaining: d.time_remaining_seconds,
                savedAt: new Date(d.saved_at || Date.now()).getTime()
              };
              localStorage.setItem(draftKey, JSON.stringify(draftFound));
            }
          }
        } catch (serverErr) {
          console.warn("[Quiz Draft] Gagal mengambil draft server, fallback lokal:", serverErr);
        }

        // 2. Fallback ke LocalStorage jika server belum mengembalikan draft
        if (!draftFound) {
          try {
            const cached = localStorage.getItem(draftKey);
            if (cached) {
              const parsed: QuizDraftData = JSON.parse(cached);
              if (
                parsed &&
                Number(parsed.quizId) === Number(quizId) &&
                parsed.timeRemaining > 0 &&
                Object.keys(parsed.answers || {}).length > 0
              ) {
                draftFound = parsed;
              } else {
                localStorage.removeItem(draftKey);
              }
            }
          } catch {}
        }

        setSavedDraft(draftFound);
      };

      // Periksa live attempts dari history API agar kuncian mutlak 2x percobaan akurat dari database
      const checkLiveAttempts = async () => {
        try {
          const res = await fetch(`/api/course-quiz?action=history&quizId=${quizId}&customerId=${customerId}`, {
            cache: 'no-store'
          });
          if (res.ok) {
            const data = await res.json().catch(() => ({}));
            if (Array.isArray(data?.history)) {
              setLiveAttempts(data.history.length);
            }
          }
        } catch (err) {
          console.warn("[StudentQuizModal] Gagal memeriksa live attempts:", err);
        }
      };
      checkLiveAttempts();

      loadDraft();
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isOpen, quizId, customerId, courseId, fetchQuizDetail, resetQuizState]);

  // Auto-save draft (LocalStorage instan + Server debounced) saat siswa memilih jawaban atau timer berjalan
  useEffect(() => {
    if (stage === "in_progress" && quizId && customerId && timeRemaining > 0) {
      const draftData: QuizDraftData = {
        quizId,
        customerId,
        courseId,
        answers,
        timeRemaining,
        currentQuestionIndex,
        savedAt: Date.now(),
      };

      try {
        localStorage.setItem(`quiz_draft_${quizId}_${customerId}`, JSON.stringify(draftData));
      } catch (err) {
        console.warn("Gagal menyimpan auto-save draft lokal:", err);
      }

      // Debounced auto-save ke server backend (tiap 3 detik)
      const saveTimer = setTimeout(() => {
        const currQ = questions[currentQuestionIndex];
        fetch('/api/course-quiz?action=draft', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            quiz_id: quizId,
            customer_id: Number(customerId),
            course_id: Number(courseId) || 0,
            answers,
            current_question_id: currQ?.question_id || null,
            time_remaining_seconds: timeRemaining,
            client_timestamp: Date.now()
          })
        }).catch(() => {});
      }, 3000);

      return () => clearTimeout(saveTimer);
    }
  }, [stage, quizId, customerId, courseId, answers, timeRemaining, currentQuestionIndex, questions]);

  // Handler Submit Quiz
  const handleSubmit = useCallback(async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setShowSubmitConfirm(false);
    setStage("submitting");

    const payload = {
      quiz_id: quizId,
      customer_id: Number(customerId),
      course_id: Number(courseId),
      answers: answers,
    };

    const res = await submitQuiz(payload);
    if (res && res.success) {
      if (typeof res.attempt === "number") {
        setLiveAttempts(res.attempt);
      }
      // Bersihkan draft tersimpan saat pengerjaan berhasil dikumpulkan
      try {
        localStorage.removeItem(`quiz_draft_${quizId}_${customerId}`);
      } catch {}
      setSavedDraft(null);

      setStage("result");
      if (onQuizCompleted) {
        onQuizCompleted(res);
      }
    } else {
      setStage("in_progress");
    }
  }, [quizId, customerId, courseId, answers, submitQuiz, onQuizCompleted]);

  // Timer Countdown Logic
  useEffect(() => {
    if (stage === "in_progress" && timeRemaining > 0) {
      timerRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            // Auto submit saat waktu habis
            handleSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stage, timeRemaining, handleSubmit]);

  // ✨ KUNCI HALAMAN SAAT MENGERJAKAN SOAL (Anti-keluar / Anti-refresh / Anti-back) ✨
  useEffect(() => {
    if (stage !== "in_progress") return;

    // 1. Kunci Refresh & Tutup Tab Browser (Simpan Draf Otomatis)
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      try {
        const draftData: QuizDraftData = {
          quizId,
          customerId,
          answers,
          timeRemaining,
          currentQuestionIndex,
          savedAt: Date.now(),
        };
        localStorage.setItem(`quiz_draft_${quizId}_${customerId}`, JSON.stringify(draftData));
      } catch {}
      e.preventDefault();
      e.returnValue = "Pengerjaan kuis Anda tersimpan sebagai draf. Yakin ingin menutup halaman ini?";
      return e.returnValue;
    };

    // 2. Kunci Tombol Back Browser (History Lock)
    window.history.pushState(null, "", window.location.href);
    const handlePopState = (e: PopStateEvent) => {
      e.preventDefault();
      window.history.pushState(null, "", window.location.href);
      setShowExitConfirm(true);
    };

    // 3. Kunci Tombol Escape Keyboard
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setShowExitConfirm(true);
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [stage]);

  if (!isOpen) return null;

  // Helper Start Quiz baru (membersihkan draft lama jika ada)
  const handleStartQuiz = () => {
    if (!quiz || isLimitReached) return;
    try {
      localStorage.removeItem(`quiz_draft_${quizId}_${customerId}`);
      fetch(`/api/course-quiz?action=draft&quizId=${quizId}&customerId=${customerId}`, { method: 'DELETE' }).catch(() => {});
    } catch {}
    setSavedDraft(null);
    const initialSeconds = (quiz.time_limit || 15) * 60;
    setTimeRemaining(initialSeconds);
    setCurrentQuestionIndex(0);
    setAnswers({});
    setStage("in_progress");
  };

  // Helper Lanjutkan Pengerjaan dari Draf
  const handleResumeQuiz = () => {
    if (!savedDraft || !quiz || isLimitReached) return;
    setAnswers(savedDraft.answers || {});

    // Arahkan ke posisi butir soal terakhir yang disimpan, atau cari soal pertama yang belum terisi
    let targetIdx = savedDraft.currentQuestionIndex || 0;
    if (questions.length > 0 && targetIdx === 0 && savedDraft.answers) {
      const firstUnanswered = questions.findIndex(q => !savedDraft.answers[q.question_id]);
      if (firstUnanswered !== -1) {
        targetIdx = firstUnanswered;
      }
    }
    targetIdx = Math.min(Math.max(0, targetIdx), Math.max(0, questions.length - 1));

    setCurrentQuestionIndex(targetIdx);
    setTimeRemaining(
      savedDraft.timeRemaining > 0 ? savedDraft.timeRemaining : (quiz.time_limit || 15) * 60
    );
    setStage("in_progress");
  };

  // Helper Hapus Draf dan Mulai dari Awal
  const handleDiscardDraftAndStart = () => {
    try {
      localStorage.removeItem(`quiz_draft_${quizId}_${customerId}`);
      fetch(`/api/course-quiz?action=draft&quizId=${quizId}&customerId=${customerId}`, { method: 'DELETE' }).catch(() => {});
    } catch {}
    setSavedDraft(null);
    handleStartQuiz();
  };

  // Helper restart quiz
  const handleRetakeQuiz = () => {
    if (isLimitReached) return;
    try {
      localStorage.removeItem(`quiz_draft_${quizId}_${customerId}`);
    } catch {}
    setSavedDraft(null);
    setStage("intro");
    setCurrentQuestionIndex(0);
    setAnswers({});
    if (quiz) {
      const initialSeconds = (quiz.time_limit || 15) * 60;
      setTimeRemaining(initialSeconds);
      setStage("in_progress");
    }
  };

  // Format detik ke MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Select Option
  const handleSelectOption = (opt: "a" | "b" | "c" | "d") => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.question_id]: opt,
    }));
  };

  // Hitung jumlah terjawab
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;
  const isAllAnswered = questions.length > 0 && answeredCount >= questions.length;

  // Render Loading Detail (Skeleton Loading)
  if (loadingDetail) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
        <div className="bg-white dark:bg-[#151822] rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 animate-pulse">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="space-y-2 flex-1">
              <div className="h-3.5 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-6 w-2/3 bg-slate-200 dark:bg-slate-800 rounded-lg" />
            </div>
            <div className="size-9 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
          </div>
          <div className="flex gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="size-9 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
            ))}
          </div>
          <div className="space-y-3">
            <div className="h-5 w-full bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-5 w-4/5 bg-slate-100 dark:bg-slate-800/70 rounded" />
          </div>
          <div className="space-y-3 pt-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 w-full rounded-2xl bg-slate-100 dark:bg-slate-800/70" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Render Error Detail
  if (detailError || !quiz) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
        <div className="bg-white dark:bg-[#151822] rounded-3xl p-6 sm:p-8 max-w-md w-full text-center border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
          <div className="size-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-900/20 text-rose-500 flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">error</span>
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white">Gagal Membuka Kuis</h3>
          <p className="text-xs sm:text-sm text-slate-500">{detailError || "Data kuis tidak ditemukan."}</p>
          <button
            onClick={onClose}
            className="w-full py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-bold transition-all"
          >
            Tutup
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          if (stage === "in_progress") {
            setShowExitConfirm(true);
          } else {
            onClose();
          }
        }
      }}
    >
      {/* ============================================================== */}
      {/* 1. TAHAP INTRO (INFORMASI KUIS) */}
      {/* ============================================================== */}
      {stage === "intro" && (
        <div 
          onClick={(e) => e.stopPropagation()}
          className="bg-white dark:bg-[#131620] rounded-3xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-scale-up"
        >
          {/* Header */}
          <div className="p-6 sm:p-8 border-b border-slate-100 dark:border-slate-800/80 bg-linear-to-br from-cyan-50/50 via-transparent to-transparent dark:from-cyan-950/20 relative">
            <button
              onClick={onClose}
              className="absolute top-5 right-5 size-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-white flex items-center justify-center transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#00BCD4] bg-cyan-100/50 dark:bg-cyan-900/30 px-3 py-1 rounded-full">
                {sectionName || quiz.section_name || "Sesi Materi"}
              </span>
              <span className="text-xs text-slate-400 font-semibold">• Evaluasi Akhir</span>
            </div>
            <h2 className={`text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white ${googleSansAlt.className}`}>
              {quiz.title}
            </h2>
            {quiz.description && (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                {quiz.description}
              </p>
            )}
          </div>

          {/* Aturan & Metadata */}
          <div className="p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center">
                <span className="material-symbols-outlined text-cyan-500 text-2xl mb-1">help</span>
                <p className="text-[11px] text-slate-400 font-semibold">Total Soal</p>
                <p className="text-base sm:text-lg font-extrabold text-slate-800 dark:text-white">
                  {questions.length} Butir
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center">
                <span className="material-symbols-outlined text-amber-500 text-2xl mb-1">timer</span>
                <p className="text-[11px] text-slate-400 font-semibold">Waktu</p>
                <p className="text-base sm:text-lg font-extrabold text-slate-800 dark:text-white">
                  {quiz.time_limit} Menit
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-center">
                <span className="material-symbols-outlined text-emerald-500 text-2xl mb-1">verified</span>
                <p className="text-[11px] text-slate-400 font-semibold">Batas Lulus</p>
                <p className="text-base sm:text-lg font-extrabold text-slate-800 dark:text-white">
                  {quiz.passing_score}%
                </p>
              </div>

              <div className={`p-3.5 rounded-2xl border text-center ${
                isLimitReached 
                  ? "bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40" 
                  : "bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800"
              }`}>
                <span className={`material-symbols-outlined text-2xl mb-1 ${isLimitReached ? "text-rose-500" : "text-[#00BCD4]"}`}>
                  replay
                </span>
                <p className="text-[11px] text-slate-400 font-semibold">Percobaan</p>
                <p className={`text-base sm:text-lg font-extrabold ${isLimitReached ? "text-rose-600 dark:text-rose-400" : "text-slate-800 dark:text-white"}`}>
                  {currentAttemptsCount} / {MAX_ATTEMPTS}
                </p>
              </div>
            </div>

            {/* Warning jika batas attempt tercapai ATAU Info Draf Tersedia ATAU Panduan Kuis */}
            {isLimitReached ? (
              <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-4.5 flex items-start gap-3.5">
                <span className="material-symbols-outlined text-rose-600 dark:text-rose-400 text-2xl shrink-0 mt-0.5">
                  block
                </span>
                <div className="text-xs text-rose-800 dark:text-rose-300 leading-relaxed">
                  <p className="font-extrabold text-sm mb-1">Batas Maksimal 2x Percobaan Tercapai</p>
                  <p className="text-[11px] text-rose-700 dark:text-rose-400">
                    Anda telah menggunakan seluruh 2 kesempatan percobaan untuk kuis ini. Hasil pengerjaan terakhir telah dicatat. Silakan hubungi instruktur jika Anda membutuhkan evaluasi tambahan.
                  </p>
                </div>
              </div>
            ) : savedDraft ? (
              <div className="bg-gradient-to-r from-cyan-50/80 via-teal-50/50 to-transparent dark:from-cyan-950/30 dark:via-teal-950/20 dark:to-transparent border border-cyan-200 dark:border-cyan-800/60 rounded-2xl p-4.5 flex items-start gap-3.5 shadow-xs">
                <div className="size-11 rounded-2xl bg-[#00BCD4]/10 text-[#00BCD4] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-2xl">save_as</span>
                </div>
                <div className="flex-1 text-xs text-slate-700 dark:text-slate-200">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="font-extrabold text-sm text-cyan-600 dark:text-cyan-400">
                      Tersedia Draf Pengerjaan Sebelumnya
                    </p>
                    <span className="text-[10px] text-slate-400 bg-white/80 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200/60 dark:border-slate-700 font-mono">
                      {new Date(savedDraft.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    Jawaban Anda sebelumnya tersimpan secara otomatis: <strong className="text-slate-900 dark:text-white font-extrabold">{Object.keys(savedDraft.answers || {}).length} dari {questions.length} butir soal</strong> telah dijawab dengan sisa waktu <strong className="text-cyan-700 dark:text-cyan-400 font-mono font-bold">{formatTime(savedDraft.timeRemaining)}</strong>. Anda dapat langsung melanjutkan atau mengulang dari awal.
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl p-4 flex items-start gap-3">
                <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-xl shrink-0 mt-0.5">
                  info
                </span>
                <div className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                  <p className="font-bold mb-0.5">Peraturan Pengerjaan Kuis:</p>
                  <ul className="list-disc list-inside space-y-1 text-[11px]">
                    <li>Kuis hanya dapat dikerjakan <strong>maksimal 2x percobaan</strong>.</li>
                    <li>Waktu akan mulai berjalan mundur setelah Anda menekan tombol mulai.</li>
                    <li>Jawaban otomatis disimpan jika Anda keluar di tengah pengerjaan.</li>
                    <li>Jawaban akan otomatis dikumpulkan saat waktu habis.</li>
                  </ul>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={onClose}
                className="py-3.5 px-5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-bold transition-all cursor-pointer"
              >
                Kembali
              </button>

              {savedDraft && !isLimitReached ? (
                <>
                  <button
                    onClick={handleDiscardDraftAndStart}
                    className="py-3.5 px-4 bg-slate-200/80 hover:bg-slate-300/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">restart_alt</span>
                    <span>Ulangi dari Awal</span>
                  </button>
                  <button
                    onClick={handleResumeQuiz}
                    disabled={questions.length === 0}
                    className="flex-1 py-3.5 px-5 bg-gradient-to-r from-[#00BCD4] to-teal-500 hover:from-[#00acc1] hover:to-teal-600 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-lg">play_arrow</span>
                    <span>
                      Lanjutkan Kuis ({Object.keys(savedDraft.answers || {}).length}/{questions.length} Terisi)
                    </span>
                  </button>
                </>
              ) : (
                <button
                  onClick={handleStartQuiz}
                  disabled={questions.length === 0 || isLimitReached}
                  className="flex-1 py-3.5 bg-[#00BCD4] hover:bg-[#00acc1] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">
                    {isLimitReached ? "lock" : "play_arrow"}
                  </span>
                  <span>
                    {isLimitReached 
                      ? "Batas 2x Percobaan Tercapai" 
                      : currentAttemptsCount > 0 
                      ? "Mulai Percobaan Ke-2 (Terakhir)" 
                      : "Mulai Kerjakan Kuis"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. TAHAP IN_PROGRESS (LEMBAR SOAL INTERAKTIF) */}
      {/* ============================================================== */}
      {stage === "in_progress" && currentQuestion && (
        <div 
          onClick={(e) => e.stopPropagation()}
          className="bg-white dark:bg-[#131620] rounded-3xl max-w-5xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[95vh] h-full sm:h-[90vh] animate-scale-up"
        >
          {/* Top Bar: Progress & Countdown */}
          <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/60 shrink-0">
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400">
                Soal <span className="text-[#00BCD4] font-extrabold text-sm sm:text-base">{currentQuestionIndex + 1}</span> dari {questions.length}
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="text-xs font-semibold text-slate-400">
                {answeredCount} Terjawab
              </span>
              <span className="hidden sm:inline-block text-slate-300 dark:text-slate-700">•</span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40 px-2 py-0.5 rounded-md border border-teal-200 dark:border-teal-900/40">
                <span className="material-symbols-outlined text-[14px]">cloud_done</span>
                Draf Otomatis Tersimpan
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Countdown Timer */}
              <div
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl font-mono text-xs sm:text-sm font-extrabold transition-colors shadow-xs ${
                  timeRemaining < 60
                    ? "bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 animate-pulse border border-rose-300 dark:border-rose-800"
                    : timeRemaining < 300
                    ? "bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-800"
                    : "bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-800"
                }`}
              >
                <span className="material-symbols-outlined text-[16px] sm:text-[18px]">timer</span>
                <span>{formatTime(timeRemaining)}</span>
              </div>

              {/* Tombol Tutup dengan Konfirmasi */}
              <button
                onClick={() => setShowExitConfirm(true)}
                className="size-8 sm:size-9 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center transition-all cursor-pointer"
                title="Keluar dari Kuis"
              >
                <span className="material-symbols-outlined text-sm sm:text-base">close</span>
              </button>
            </div>
          </div>

          {/* Question Navigator Numbers (Responsive, Horizontal Scroll, Auto-Follow Active Question) */}
          <div className="relative px-2 sm:px-6 py-2.5 bg-slate-50/80 dark:bg-[#11141c] border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 shrink-0">
            {/* Tombol Panah Geser Kiri */}
            <button
              type="button"
              onClick={() => handleScrollNav("left")}
              className="size-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white flex items-center justify-center shrink-0 transition-all cursor-pointer shadow-2xs hover:bg-slate-100 dark:hover:bg-slate-700"
              title="Geser nomor ke kiri"
              aria-label="Geser nomor ke kiri"
            >
              <span className="material-symbols-outlined text-base">chevron_left</span>
            </button>

            {/* Container Tombol Nomor Soal (Scrollable & Responsive) */}
            <div
              ref={navContainerRef}
              className="flex-1 flex items-center gap-1.5 sm:gap-2 overflow-x-auto custom-scrollbar scroll-smooth py-1 px-1 touch-pan-x"
            >
              {questions.map((q: any, idx: number) => {
                const isAnswered = answers[q.question_id] !== undefined;
                const isCurrent = idx === currentQuestionIndex;
                return (
                  <button
                    key={q.question_id}
                    ref={(el) => {
                      numberBtnRefs.current[idx] = el;
                    }}
                    onClick={() => setCurrentQuestionIndex(idx)}
                    title={`Soal #${idx + 1}: ${isAnswered ? "Sudah Terjawab" : "Belum Dijawab"}`}
                    className={`relative size-9 sm:size-10 min-w-9 sm:min-w-10 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 flex items-center justify-center cursor-pointer select-none shrink-0 ${
                      isCurrent
                        ? "bg-[#00BCD4] text-white shadow-md shadow-cyan-500/35 scale-105 ring-2 ring-[#00BCD4] ring-offset-2 ring-offset-white dark:ring-offset-[#11141c] z-10"
                        : isAnswered
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                        : "bg-white dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-700/60"
                    }`}
                  >
                    <span>{idx + 1}</span>

                    {/* Badge Centang Terjawab */}
                    {isAnswered && !isCurrent && (
                      <span className="absolute -top-1 -right-1 size-3.5 bg-emerald-500 text-white rounded-full flex items-center justify-center text-[8px] font-black shadow-xs">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tombol Panah Geser Kanan */}
            <button
              type="button"
              onClick={() => handleScrollNav("right")}
              className="size-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white flex items-center justify-center shrink-0 transition-all cursor-pointer shadow-2xs hover:bg-slate-100 dark:hover:bg-slate-700"
              title="Geser nomor ke kanan"
              aria-label="Geser nomor ke kanan"
            >
              <span className="material-symbols-outlined text-base">chevron_right</span>
            </button>
          </div>

          {/* Main Question Body (Lega & Nyaman Dibaca) */}
          <div className="p-6 sm:p-8 md:p-10 overflow-y-auto flex-1 space-y-6 custom-scrollbar">
            {submitError && (
              <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-2xl text-xs sm:text-sm text-rose-600 dark:text-rose-400 flex items-center gap-2.5">
                <span className="material-symbols-outlined text-lg">error</span>
                <span>{submitError}</span>
              </div>
            )}

            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-[#00BCD4] block">
                Pertanyaan #{currentQuestionIndex + 1}
              </span>
              <h3 className={`text-lg sm:text-xl md:text-2xl font-bold text-slate-800 dark:text-white leading-relaxed tracking-tight ${googleSansAlt.className}`}>
                {currentQuestion.question_text}
              </h3>
            </div>

            {/* Opsi Pilihan Ganda (A, B, C, D) dalam Grid 2 Kolom di Layar Lebar */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 pt-3">
              {(["a", "b", "c", "d"] as const).map((opt) => {
                const optKey = `option_${opt}` as keyof typeof currentQuestion;
                const optText = currentQuestion[optKey] as string;
                if (!optText) return null;

                const isSelected = answers[currentQuestion.question_id] === opt;

                return (
                  <button
                    key={opt}
                    onClick={() => handleSelectOption(opt)}
                    className={`w-full text-left p-4 sm:p-5 rounded-2xl border-2 transition-all flex items-center gap-4 cursor-pointer ${
                      isSelected
                        ? "border-[#00BCD4] bg-cyan-50/80 dark:bg-cyan-950/40 shadow-sm"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <div
                      className={`size-9 sm:size-10 rounded-xl flex items-center justify-center font-black text-xs sm:text-sm uppercase shrink-0 transition-colors ${
                        isSelected
                          ? "bg-[#00BCD4] text-white shadow-md shadow-cyan-500/20"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {opt}
                    </div>
                    <span
                      className={`text-xs sm:text-sm md:text-base leading-relaxed flex-1 ${
                        isSelected
                          ? "font-bold text-slate-900 dark:text-white"
                          : "font-medium text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {optText}
                    </span>
                    {isSelected && (
                      <span className="material-symbols-outlined text-xl text-[#00BCD4] shrink-0">
                        check_circle
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer Controls */}
          <div className="p-4 sm:p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between gap-3 shrink-0">
            <button
              onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
              className="px-4 sm:px-6 py-2.5 sm:py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 disabled:opacity-40 transition-all flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">arrow_back</span>
              <span>Sebelumnya</span>
            </button>

            <div className="flex items-center gap-3">
              {currentQuestionIndex < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                  className="px-5 sm:px-7 py-2.5 sm:py-3 bg-[#00BCD4] hover:bg-[#00acc1] text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md shadow-cyan-500/20 flex items-center gap-2 cursor-pointer"
                >
                  <span>Berikutnya</span>
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </button>
              ) : null}

              <button
                onClick={() => {
                  if (isAllAnswered) {
                    setShowSubmitConfirm(true);
                  }
                }}
                disabled={!isAllAnswered}
                title={
                  isAllAnswered
                    ? "Seluruh soal telah terjawab, klik untuk mengumpulkan lembar kuis"
                    : `Jawab seluruh ${questions.length} butir soal untuk mengaktifkan tombol kumpulkan (tersisa ${unansweredCount} soal)`
                }
                className={`px-5 sm:px-7 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
                  isAllAnswered
                    ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/25 cursor-pointer active:scale-95 animate-pulse"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-70 shadow-none"
                }`}
              >
                <span className="material-symbols-outlined text-base">
                  {isAllAnswered ? "check_circle" : "lock"}
                </span>
                <span>
                  {isAllAnswered
                    ? "Kumpulkan Kuis"
                    : `Kumpulkan Kuis (${answeredCount}/${questions.length})`}
                </span>
              </button>
            </div>
          </div>

          {/* Confirm Submit Dialog */}
          {showSubmitConfirm && (
            <div className="absolute inset-0 z-20 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white dark:bg-[#181b26] rounded-3xl p-6 sm:p-8 max-w-sm w-full border border-slate-200 dark:border-slate-700 shadow-2xl text-center space-y-4 animate-scale-up">
                <div className="size-14 mx-auto rounded-2xl bg-cyan-50 dark:bg-cyan-900/30 text-[#00BCD4] flex items-center justify-center">
                  <span className="material-symbols-outlined text-3xl">help_outline</span>
                </div>
                <h4 className={`text-lg font-bold text-slate-800 dark:text-white ${googleSansAlt.className}`}>Kumpulkan Lembar Kuis?</h4>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Seluruh {questions.length} butir soal telah terisi lengkap. Jawaban Anda akan langsung dihitung dan dinilai secara otomatis oleh sistem.
                </p>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setShowSubmitConfirm(false)}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer"
                  >
                    Periksa Lagi
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={!isAllAnswered}
                    className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
                  >
                    Ya, Kumpulkan
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Confirm Exit Dialog */}
          {showExitConfirm && (
            <div className="absolute inset-0 z-20 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white dark:bg-[#181b26] rounded-3xl p-6 sm:p-8 max-w-sm w-full border border-slate-200 dark:border-slate-700 shadow-2xl text-center space-y-4 animate-scale-up">
                <div className="size-14 mx-auto rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 text-[#00BCD4] flex items-center justify-center">
                  <span className="material-symbols-outlined text-3xl">save_as</span>
                </div>
                <h4 className={`text-lg font-bold text-slate-800 dark:text-white ${googleSansAlt.className}`}>
                  Simpan & Keluar dari Kuis?
                </h4>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Jawaban Anda (<strong className="text-slate-800 dark:text-white font-bold">{answeredCount} dari {questions.length} soal</strong>) beserta sisa waktu ({formatTime(timeRemaining)}) akan tersimpan otomatis sebagai draf. Anda dapat melanjutkannya kapan saja.
                </p>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setShowExitConfirm(false)}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer"
                  >
                    Lanjutkan Kuis
                  </button>
                  <button
                    onClick={() => {
                      try {
                        const draftData: QuizDraftData = {
                          quizId,
                          customerId,
                          courseId,
                          answers,
                          timeRemaining,
                          currentQuestionIndex,
                          savedAt: Date.now(),
                        };
                        localStorage.setItem(`quiz_draft_${quizId}_${customerId}`, JSON.stringify(draftData));
                        setSavedDraft(draftData);

                        const currQ = questions[currentQuestionIndex];
                        fetch('/api/course-quiz?action=draft', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            quiz_id: quizId,
                            customer_id: Number(customerId),
                            course_id: Number(courseId) || 0,
                            answers,
                            current_question_id: currQ?.question_id || null,
                            time_remaining_seconds: timeRemaining,
                            client_timestamp: Date.now()
                          })
                        }).catch(() => {});
                      } catch {}
                      setShowExitConfirm(false);
                      onClose();
                    }}
                    className="flex-1 py-3 bg-[#00BCD4] hover:bg-[#00acc1] text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md shadow-cyan-500/20 cursor-pointer"
                  >
                    Simpan & Keluar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. TAHAP SUBMITTING (MENGHITUNG SKOR) */}
      {/* ============================================================== */}
      {stage === "submitting" && (
        <div 
          onClick={(e) => e.stopPropagation()}
          className="bg-white dark:bg-[#131620] rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-8 text-center space-y-4 animate-scale-up"
        >
          <div className="size-16 mx-auto rounded-full bg-cyan-50 dark:bg-cyan-950/40 text-[#00BCD4] flex items-center justify-center">
            <span className="size-8 border-4 border-[#00BCD4]/30 border-t-[#00BCD4] rounded-full animate-spin"></span>
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">Mengevaluasi Jawaban...</h3>
            <p className="text-xs text-slate-400 mt-1">Sistem sedang mengoreksi dan menghitung skormu.</p>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. TAHAP RESULT (HASIL EVALUASI KELULUSAN & BATAS PERCOBAAN) */}
      {/* ============================================================== */}
      {stage === "result" && submitResult && (
        <div 
          onClick={(e) => e.stopPropagation()}
          className="bg-white dark:bg-[#131620] rounded-3xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-scale-up"
        >
          {submitResult.is_passed === "yes" ? (
            /* LULUS */
            <div className="p-7 sm:p-9 text-center space-y-6">
              <div className="size-20 mx-auto rounded-3xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/10">
                <span className="material-symbols-outlined text-4xl">emoji_events</span>
              </div>

              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-100/50 dark:bg-emerald-900/30 px-3 py-1 rounded-full">
                  Lulus Kuis
                </span>
                <h3 className={`text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mt-2 ${googleSansAlt.className}`}>
                  Selamat! Anda Lulus
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Anda telah menguasai materi pada sesi kurikulum ini.
                </p>
              </div>

              {/* Score Display */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex justify-center items-baseline gap-1">
                  <span className="text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {submitResult.score}
                  </span>
                  <span className="text-sm font-semibold text-slate-400">/ 100</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs pt-3 border-t border-slate-200/60 dark:border-slate-800">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Jawaban Benar</span>
                    <span className="font-bold text-slate-800 dark:text-white">
                      {submitResult.correct_count} / {submitResult.total_questions}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Batas Minimal</span>
                    <span className="font-bold text-slate-800 dark:text-white">
                      {quiz.passing_score}%
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Percobaan Ke</span>
                    <span className="font-bold text-slate-800 dark:text-white">
                      {submitResult.attempt} / {MAX_ATTEMPTS}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(true)}
                  className="flex-1 py-3.5 px-4 bg-cyan-50/80 hover:bg-cyan-100/90 dark:bg-cyan-950/40 dark:hover:bg-cyan-900/60 text-cyan-900 dark:text-cyan-200 border border-cyan-200/80 dark:border-cyan-800/70 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg text-[#00BCD4]">history_edu</span>
                  <span>Lihat Pembahasan</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3.5 px-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Lanjutkan Belajar</span>
                  <span className="material-symbols-outlined text-lg">arrow_forward</span>
                </button>
              </div>
            </div>
          ) : (
            /* BELUM LULUS */
            <div className="p-7 sm:p-9 text-center space-y-6">
              <div className="size-20 mx-auto rounded-3xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/10">
                <span className="material-symbols-outlined text-4xl">sentiment_dissatisfied</span>
              </div>

              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-100/50 dark:bg-amber-900/30 px-3 py-1 rounded-full">
                  Belum Lulus
                </span>
                <h3 className={`text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white mt-2 ${googleSansAlt.className}`}>
                  Skor Belum Mencukupi
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Skor Anda masih di bawah standar batas kelulusan {quiz.passing_score}%.
                </p>
              </div>

              {/* Score Display */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex justify-center items-baseline gap-1">
                  <span className="text-4xl sm:text-5xl font-extrabold text-amber-600 dark:text-amber-400">
                    {submitResult.score}
                  </span>
                  <span className="text-sm font-semibold text-slate-400">/ 100</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs pt-3 border-t border-slate-200/60 dark:border-slate-800">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Jawaban Benar</span>
                    <span className="font-bold text-slate-800 dark:text-white">
                      {submitResult.correct_count} / {submitResult.total_questions}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Batas Minimal</span>
                    <span className="font-bold text-slate-800 dark:text-white">
                      {quiz.passing_score}%
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Percobaan Ke</span>
                    <span className="font-bold text-slate-800 dark:text-white">
                      {submitResult.attempt} / {MAX_ATTEMPTS}
                    </span>
                  </div>
                </div>
              </div>

              {/* Cek Batas Maksimal 2x Percobaan */}
              {submitResult.attempt >= MAX_ATTEMPTS ? (
                <div className="space-y-4">
                  <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl text-xs sm:text-sm text-rose-700 dark:text-rose-300 leading-relaxed text-left flex items-start gap-3">
                    <span className="material-symbols-outlined text-rose-500 text-xl shrink-0 mt-0.5">block</span>
                    <div>
                      <span className="font-bold block mb-0.5">Batas 2x Percobaan Telah Tercapai</span>
                      Anda telah menggunakan seluruh 2 kesempatan untuk kuis ini. Silakan ulangi mempelajari materi kursus.
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => setShowReviewModal(true)}
                      className="flex-1 py-3.5 bg-cyan-50/80 hover:bg-cyan-100/90 dark:bg-cyan-950/40 dark:hover:bg-cyan-900/60 text-cyan-900 dark:text-cyan-200 border border-cyan-200/80 dark:border-cyan-800/70 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-lg text-[#00BCD4]">history_edu</span>
                      <span>Lihat Pembahasan</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 py-3.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => setShowReviewModal(true)}
                      className="flex-1 py-3.5 bg-cyan-50/80 hover:bg-cyan-100/90 dark:bg-cyan-950/40 dark:hover:bg-cyan-900/60 text-cyan-900 dark:text-cyan-200 border border-cyan-200/80 dark:border-cyan-800/70 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-lg text-[#00BCD4]">history_edu</span>
                      <span>Lihat Pembahasan</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRetakeQuiz}
                      className="flex-1 py-3.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-base">refresh</span>
                      <span>Ulangi Kuis (Tersisa 1x)</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    Pelajari Materi Lagi Nanti
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* QUIZ REVIEW MODAL BREAKDOWN */}
      <QuizReviewModal
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        resultId={submitResult?.result_id}
        quizId={quizId}
        customerId={customerId}
        quizTitle={quiz?.title}
      />
    </div>
  );
}
