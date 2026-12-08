"use client";

import React, { useState, useEffect } from "react";
import { DM_Sans } from "next/font/google";
import { useStudentQuiz } from "@/hooks/useStudentQuiz";
import { QuizAttemptHistoryItem, QuizQuestionReviewItem } from "@/types";

const googleSansAlt = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
});

interface QuizReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  resultId?: number;
  quizId: number;
  customerId: number | string;
  courseTitle?: string;
  quizTitle?: string;
}

export default function QuizReviewModal({
  isOpen,
  onClose,
  resultId: initialResultId,
  quizId,
  customerId,
  courseTitle,
  quizTitle,
}: QuizReviewModalProps) {
  const {
    quizReview,
    loadingReview,
    reviewError,
    quizHistory,
    loadingHistory,
    historyError,
    fetchQuizResult,
    fetchQuizHistory,
  } = useStudentQuiz();

  const [activeTab, setActiveTab] = useState<"review" | "history">("review");
  const [currentResultId, setCurrentResultId] = useState<number | undefined>(initialResultId);

  useEffect(() => {
    if (isOpen) {
      setCurrentResultId(initialResultId);
      setActiveTab("review");

      if (initialResultId) {
        fetchQuizResult({ resultId: initialResultId, quizId, customerId });
      } else if (quizId && customerId) {
        fetchQuizResult({ quizId, customerId, sort: "highest" });
      }

      if (quizId && customerId) {
        fetchQuizHistory(quizId, customerId);
      }
    }
  }, [isOpen, initialResultId, quizId, customerId, fetchQuizResult, fetchQuizHistory]);

  const handleSelectHistoryAttempt = async (attemptItem: QuizAttemptHistoryItem) => {
    setCurrentResultId(attemptItem.result_id);
    setActiveTab("review");
    await fetchQuizResult({
      resultId: attemptItem.result_id,
      quizId: attemptItem.quiz_id || quizId,
      customerId,
      attempt: attemptItem.attempt,
    });
  };

  if (!isOpen) return null;

  const isPassed = quizReview?.is_passed === "yes";
  const questions: QuizQuestionReviewItem[] = quizReview?.questions || [];

  // Fallback riwayat percobaan jika endpoint history belum terisi namun quizReview aktif tersedia
  const effectiveHistory: QuizAttemptHistoryItem[] =
    quizHistory.length > 0
      ? quizHistory
      : quizReview
      ? [
          {
            result_id: quizReview.result_id || initialResultId || 0,
            quiz_id: quizReview.quiz_id || quizId,
            quiz_title: quizReview.quiz_title || quizTitle || "Kuis Sesi",
            customer_id: Number(customerId),
            course_id: Number(quizReview.course_id || 0),
            score: quizReview.score || 0,
            attempt: quizReview.attempt || 1,
            is_passed: quizReview.is_passed || "no",
            correct_count: quizReview.correct_count || 0,
            total_questions: quizReview.total_questions || questions.length,
            passing_score: quizReview.passing_score || 70,
            created_at: quizReview.created_at || new Date().toISOString(),
          },
        ]
      : [];

  return (
    <div className="fixed inset-0 z-9999 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-white dark:bg-[#121824] border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`size-10 rounded-2xl flex items-center justify-center shrink-0 ${
              isPassed 
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20" 
                : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
            }`}>
              <span className="material-symbols-outlined text-[22px]">
                {isPassed ? "verified" : "assignment_turned_in"}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className={`text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate ${googleSansAlt.className}`}>
                  {quizReview?.quiz_title || quizTitle || "Pembahasan Kuis"}
                </h3>
                {quizReview && (
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold uppercase shrink-0 ${
                    isPassed
                      ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                      : "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
                  }`}>
                    {isPassed ? "Lulus" : "Belum Lulus"}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {courseTitle || quizReview?.course_title || "Evaluasi Lembar Jawaban Siswa"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="size-9 rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition-all cursor-pointer"
            aria-label="Tutup Modal"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* TABS SELECTOR & SCORE OVERVIEW */}
        <div className="px-6 py-3 border-b border-slate-100 dark:border-white/5 bg-slate-50/30 dark:bg-white/[0.01] flex flex-wrap items-center justify-between gap-3">
          {/* Tab Buttons */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/50 dark:bg-slate-800/60 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab("review")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "review"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <span className="material-symbols-outlined text-base">quiz</span>
              <span>Pembahasan Soal</span>
              {questions.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {questions.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "history"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <span className="material-symbols-outlined text-base">history</span>
              <span>Riwayat Percobaan</span>
              {effectiveHistory.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 font-extrabold">
                  {effectiveHistory.length}
                </span>
              )}
            </button>
          </div>

          {/* Quick Metrics Bar (jika data review ada) */}
          {quizReview && (
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-300 font-bold">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                <span>{quizReview.correct_count} Benar</span>
              </div>
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300 font-bold">
                <span className="material-symbols-outlined text-sm">cancel</span>
                <span>{quizReview.total_questions - quizReview.correct_count} Salah</span>
              </div>
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-extrabold">
                <span>Skor:</span>
                <span className={isPassed ? "text-emerald-600 dark:text-emerald-400 text-sm" : "text-amber-600 dark:text-amber-400 text-sm"}>
                  {quizReview.score}
                </span>
                <span className="text-[10px] text-slate-400 font-normal">/ 100</span>
              </div>
            </div>
          )}
        </div>

        {/* MODAL BODY (SCROLLABLE) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          
          {/* TAB 1: PEMBAHASAN SOAL */}
          {activeTab === "review" && (
            <div>
              {loadingReview ? (
                <div className="space-y-5 animate-pulse">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="h-5 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
                        <div className="h-5 w-20 rounded-full bg-slate-100 dark:bg-slate-800/70" />
                      </div>
                      <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="space-y-2.5">
                        {Array.from({ length: 4 }).map((_, optIdx) => (
                          <div key={optIdx} className="h-10 w-full rounded-xl bg-slate-100 dark:bg-slate-800/70" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : reviewError ? (
                <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-300 text-xs sm:text-sm text-center">
                  <p className="font-bold mb-1">Gagal Menampilkan Pembahasan</p>
                  <p className="opacity-90">{reviewError}</p>
                </div>
              ) : questions.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-xs sm:text-sm">
                  Tidak ada butir soal yang dapat ditampilkan untuk percobaan ini.
                </div>
              ) : (
                <div className="space-y-5">
                  {questions.map((q, idx) => {
                    const questionNumber = idx + 1;
                    const isQuestionCorrect = q.is_correct === true;
                    const userAnswer = (q.user_answer || "").toLowerCase();
                    const correctAnswer = (q.correct_answer || "").toLowerCase();

                    return (
                      <div
                        key={q.question_id || idx}
                        className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                          isQuestionCorrect
                            ? "bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800"
                            : "bg-white dark:bg-slate-900/60 border-rose-200/80 dark:border-rose-900/30"
                        }`}
                      >
                        {/* Question Top Info */}
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <div className="flex items-center gap-2">
                            <span className="size-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-700 dark:text-slate-300">
                              {questionNumber}
                            </span>
                            <span className="text-xs font-semibold text-slate-400">
                              Pertanyaan {questionNumber} dari {questions.length}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {isQuestionCorrect ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                                <span className="material-symbols-outlined text-sm">check_circle</span>
                                <span>Benar (+{q.points_earned || q.points || 0} Pts)</span>
                              </span>
                            ) : !q.is_answered ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                                <span className="material-symbols-outlined text-sm">help</span>
                                <span>Tidak Dijawab (0 Pts)</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
                                <span className="material-symbols-outlined text-sm">cancel</span>
                                <span>Salah (0 Pts)</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Question Text */}
                        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed mb-4">
                          {q.question_text}
                        </h4>

                        {/* Options List */}
                        <div className="space-y-2">
                          {(
                            q.options && q.options.length > 0
                              ? q.options
                              : [
                                  { id: "a", text: q.option_a },
                                  { id: "b", text: q.option_b },
                                  { id: "c", text: q.option_c || "" },
                                  { id: "d", text: q.option_d || "" },
                                ].filter((opt) => opt.text)
                          ).map((opt) => {
                            const optKey = (opt.id || "").toLowerCase();
                            const isSelected = userAnswer === optKey;
                            const isCorrectKey = correctAnswer === optKey;

                            let optionClasses = "border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 text-slate-700 dark:text-slate-300";
                            let badgeInfo = null;

                            if (isSelected && isCorrectKey) {
                              // Siswa memilih jawaban yang benar (HIJAU KUAT)
                              optionClasses = "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 shadow-sm";
                              badgeInfo = (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-500 text-white shrink-0">
                                  <span className="material-symbols-outlined text-xs">check</span>
                                  <span>Jawaban Anda (Benar)</span>
                                </span>
                              );
                            } else if (isSelected && !isCorrectKey) {
                              // Siswa memilih jawaban yang salah (MERAH)
                              optionClasses = "border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100 shadow-sm";
                              badgeInfo = (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-rose-500 text-white shrink-0">
                                  <span className="material-symbols-outlined text-xs">close</span>
                                  <span>Jawaban Anda (Salah)</span>
                                </span>
                              );
                            } else if (isCorrectKey) {
                              // Kunci jawaban sebenarnya saat murid salah/tidak jawab (OUTLINE HIJAU LEMBUT)
                              optionClasses = "border-emerald-500/80 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 border-dashed";
                              badgeInfo = (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 shrink-0">
                                  <span className="material-symbols-outlined text-xs">done_all</span>
                                  <span>Kunci Jawaban</span>
                                </span>
                              );
                            }

                            return (
                              <div
                                key={optKey}
                                className={`flex items-start justify-between gap-3 p-3 sm:p-3.5 rounded-xl border text-xs sm:text-sm transition-all ${optionClasses}`}
                              >
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <span className={`size-6 rounded-md flex items-center justify-center text-[11px] font-black uppercase shrink-0 mt-0.5 ${
                                    isSelected && isCorrectKey
                                      ? "bg-emerald-500 text-white"
                                      : isSelected && !isCorrectKey
                                      ? "bg-rose-500 text-white"
                                      : isCorrectKey
                                      ? "bg-emerald-600 text-white"
                                      : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                                  }`}>
                                    {optKey}
                                  </span>
                                  <span className="leading-relaxed font-medium break-words">
                                    {opt.text}
                                  </span>
                                </div>

                                {badgeInfo}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: RIWAYAT PERCOBAAN */}
          {activeTab === "history" && (
            <div>
              {loadingHistory ? (
                <div className="space-y-3 animate-pulse">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div className="size-11 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
                        <div className="space-y-2 flex-1">
                          <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800" />
                          <div className="h-3.5 w-28 rounded bg-slate-100 dark:bg-slate-800/70" />
                        </div>
                      </div>
                      <div className="h-9 w-32 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
                    </div>
                  ))}
                </div>
              ) : historyError ? (
                <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-300 text-xs sm:text-sm text-center">
                  <p className="font-bold mb-1">Gagal Menampilkan Riwayat</p>
                  <p className="opacity-90">{historyError}</p>
                </div>
              ) : effectiveHistory.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-xs sm:text-sm">
                  Belum ada riwayat percobaan tercatat untuk kuis ini.
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                    Berikut adalah seluruh catatan percobaan kuis Anda. Klik tombol <strong>Lihat Pembahasan</strong> pada percobaan mana pun untuk menelaah butir soalnya.
                  </p>

                  {effectiveHistory.map((h, i) => {
                    const isAttemptPassed = h.is_passed === "yes";
                    const isSelected = currentResultId === h.result_id;

                    return (
                      <div
                        key={h.result_id || i}
                        className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                          isSelected
                            ? "bg-cyan-500/5 dark:bg-cyan-500/10 border-cyan-500/40 shadow-sm"
                            : "bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 ${
                            isAttemptPassed
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                              : "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
                          }`}>
                            <span className="material-symbols-outlined text-2xl">
                              {isAttemptPassed ? "emoji_events" : "pending_actions"}
                            </span>
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900 dark:text-white">
                                Percobaan Ke-{h.attempt || i + 1}
                              </span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                                isAttemptPassed
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                                  : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                              }`}>
                                {isAttemptPassed ? "Lulus" : "Belum Lulus"}
                              </span>
                              {isSelected && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#00BCD4] text-white">
                                  Aktif
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {h.created_at ? new Date(h.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "Tanggal tidak tersedia"}
                            </p>
                          </div>
                        </div>

                        {/* Attempt Stats & Action */}
                        <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100 dark:border-slate-800">
                          <div className="text-left sm:text-right">
                            <div className="text-sm font-black text-slate-900 dark:text-white">
                              Skor: <span className={isAttemptPassed ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}>{h.score}</span> / 100
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {h.correct_count} dari {h.total_questions} Benar
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSelectHistoryAttempt(h)}
                            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#00BCD4] hover:text-white dark:hover:bg-[#00BCD4] text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                          >
                            <span className="material-symbols-outlined text-base">visibility</span>
                            <span>Buka Review</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-bold transition-all cursor-pointer"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
}
