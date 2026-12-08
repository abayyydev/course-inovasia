"use client";

import React from "react";
import { AssignmentData } from "@/hooks/useAssignments";

interface AssignmentTableProps {
  assignments: AssignmentData[];
  loading: boolean;
  isSearching: boolean;
  onEdit: (item: AssignmentData) => void;
  onDelete: (id: number) => void;
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
}

export default function AssignmentTable({
  assignments,
  loading,
  isSearching,
  onEdit,
  onDelete,
  currentPage,
  totalPages,
  totalRecords,
  setCurrentPage,
}: AssignmentTableProps) {
  
  const renderStatusBadge = (reviewed: string, isOptimistic?: boolean) => {
    if (isOptimistic) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-cyan-50 text-cyan-600 dark:bg-cyan-950/40 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-800">
          <span className="material-symbols-outlined text-[13px] animate-spin">
            progress_activity
          </span>
          Menyinkronkan...
        </span>
      );
    }
    if (reviewed === "yes") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
          <span className="size-1.5 rounded-full bg-emerald-500"></span>
          Selesai Direview
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
        <span className="size-1.5 rounded-full bg-amber-500 animate-pulse"></span>
        Menunggu Review
      </span>
    );
  };

  return (
    <>
      <div className="overflow-x-auto overflow-y-auto max-h-[65vh] min-h-100 relative custom-scrollbar">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-20 shadow-sm">
            <tr className="bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 text-[11px] uppercase tracking-wider">
              <th className="sticky top-0 bg-slate-100 dark:bg-slate-900 p-5 font-bold border-b border-r border-slate-200 dark:border-slate-700 text-center">
                Tugas & Proyek
              </th>
              <th className="sticky top-0 bg-slate-100 dark:bg-slate-900 p-5 font-bold border-b border-r border-slate-200 dark:border-slate-700 text-center">
                Tautan & Deskripsi
              </th>
              <th className="sticky top-0 bg-slate-100 dark:bg-slate-900 p-5 font-bold border-b border-r border-slate-200 dark:border-slate-700 text-center">
                Skor Evaluasi
              </th>
              <th className="sticky top-0 bg-slate-100 dark:bg-slate-900 p-5 font-bold border-b border-r border-slate-200 dark:border-slate-700 text-center">
                Status & Komentar
              </th>
              <th className="sticky top-0 bg-slate-100 dark:bg-slate-900 p-5 font-bold border-b border-slate-200 dark:border-slate-700 text-center">
                Aksi
              </th>
            </tr>
          </thead>
          
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
            {loading && !isSearching ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`} className="animate-pulse">
                  <td className="p-5 align-top border-r border-slate-200 dark:border-slate-700/50">
                    <div className="flex flex-col gap-2">
                      <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-5 w-40 rounded-md bg-slate-200 dark:bg-slate-800" />
                      <div className="h-3.5 w-28 rounded bg-slate-100 dark:bg-slate-800/70 mt-1" />
                    </div>
                  </td>
                  <td className="p-5 align-top border-r border-slate-200 dark:border-slate-700/50">
                    <div className="flex flex-col gap-2">
                      <div className="h-4 w-full max-w-52 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-4 w-3/4 max-w-40 rounded bg-slate-100 dark:bg-slate-800/70" />
                      <div className="flex items-center gap-2 mt-1">
                        <div className="h-6 w-14 rounded bg-slate-200 dark:bg-slate-800" />
                        <div className="h-6 w-16 rounded bg-slate-200 dark:bg-slate-800" />
                      </div>
                    </div>
                  </td>
                  <td className="p-5 align-top text-center border-r border-slate-200 dark:border-slate-700/50">
                    <div className="size-14 rounded-2xl bg-slate-200 dark:bg-slate-800 mx-auto" />
                  </td>
                  <td className="p-5 align-top border-r border-slate-200 dark:border-slate-700/50">
                    <div className="flex flex-col gap-2">
                      <div className="h-6 w-32 rounded-full bg-slate-200 dark:bg-slate-800" />
                      <div className="h-10 w-full rounded-lg bg-slate-100 dark:bg-slate-800/70" />
                    </div>
                  </td>
                  <td className="p-5 align-top text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="size-8 rounded-lg bg-slate-200 dark:bg-slate-800" />
                      <div className="size-8 rounded-lg bg-slate-200 dark:bg-slate-800" />
                    </div>
                  </td>
                </tr>
              ))
            ) : assignments.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-16 text-center">
                  <div className="size-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                    <span className="material-symbols-outlined text-4xl">
                      folder_off
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tidak ada data ditemukan
                  </h3>
                  <p className="text-slate-500 text-sm">
                    Coba ubah kata kunci pencarian atau tambah tugas baru.
                  </p>
                </td>
              </tr>
            ) : (
              assignments.map((item) => {
                const displayReviewed = item.reviewed === "yes" ? "yes" : "no";
                const isPendingSync = item.assignment_id < 0 || Boolean(item.isOptimistic);
                const hasScore =
                  item.evaluation_score !== undefined &&
                  item.evaluation_score !== null &&
                  item.evaluation_score !== "" &&
                  item.evaluation_score !== "0";
                const rawScore = hasScore
                  ? item.evaluation_score
                  : item.score !== undefined && item.score !== null && item.score !== ""
                  ? item.score
                  : "-";
                const displayComment = item.comment || "";

                return (
                  <tr
                    key={item.assignment_id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors group"
                  >
                    <td className="p-5 align-top border-r border-slate-200 dark:border-slate-700/50">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded w-fit uppercase">
                          {item.course || "Project"}
                        </span>
                        {/* ✨ FIX: Menggunakan max-w-50 ketimbang max-w-[200px] ✨ */}
                        <p className="font-extrabold text-slate-900 dark:text-white text-base max-w-50 truncate">
                          {item.project_title}
                        </p>
                        <p className="text-xs font-medium text-slate-500 flex items-center gap-1 mt-1">
                          <span className="material-symbols-outlined text-[14px]">
                            calendar_month
                          </span>
                          {item.date && item.date !== "00/00/0000" ? item.date : "Belum ditentukan"}
                        </p>
                      </div>
                    </td>

                    <td className="p-5 align-top max-w-62.5 border-r border-slate-200 dark:border-slate-700/50">
                      <div className="flex flex-col gap-2">
                        <p
                          className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2"
                          title={item.description}
                        >
                          {item.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          {(item.git_repo_url || item.git_repo) && (
                            <a
                              href={item.git_repo_url || item.git_repo}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-[#00BCD4] transition-colors bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-1 rounded shadow-sm"
                            >
                              <span className="material-symbols-outlined text-[12px]">
                                code
                              </span>{" "}
                              Repo
                            </a>
                          )}
                          {item.deployment_url && (
                            <a
                              href={item.deployment_url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-blue-500 transition-colors bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-1 rounded shadow-sm"
                            >
                              <span className="material-symbols-outlined text-[12px]">
                                public
                              </span>{" "}
                              Live App
                            </a>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="p-5 align-top text-center border-r border-slate-200 dark:border-slate-700/50">
                      <div
                        className={`inline-flex flex-col items-center justify-center size-14 rounded-2xl shadow-lg border-2 transition-all duration-300 mx-auto ${
                          displayReviewed === "yes"
                            ? "bg-linear-to-br from-amber-400 to-orange-500 shadow-orange-500/20 text-white border-white dark:border-slate-800"
                            : "bg-slate-100 dark:bg-slate-800 shadow-slate-200/20 dark:shadow-none text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {displayReviewed === "yes" && rawScore !== "-" ? (
                          <>
                            <span className="text-xl font-black leading-none">
                              {rawScore}
                            </span>
                            <span className="material-symbols-outlined text-[16px] mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                              star
                            </span>
                          </>
                        ) : (
                          <span className="text-2xl font-black leading-none text-slate-300 dark:text-slate-600">
                            -
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="p-5 align-top max-w-50 border-r border-slate-200 dark:border-slate-700/50">
                      <div className="flex flex-col items-start gap-2">
                        {renderStatusBadge(displayReviewed, isPendingSync)}
                        {displayComment && (
                          <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 p-2.5 rounded-lg w-full relative mt-1">
                            <span className="absolute -top-2 left-3 bg-white dark:bg-slate-800 text-[9px] font-bold text-blue-500 px-1 uppercase tracking-wider">
                              Mentor
                            </span>
                            <p
                              className="text-xs text-slate-600 dark:text-slate-300 font-medium italic line-clamp-2 mt-1"
                              title={displayComment}
                            >
                              "{displayComment}"
                            </p>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="p-5 align-top text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => onEdit(item)}
                          disabled={isPendingSync}
                          className={`size-8 rounded-lg bg-slate-100 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center transition-all shadow-xs ${
                            isPendingSync
                              ? "opacity-40 cursor-not-allowed"
                              : "hover:text-[#00BCD4] hover:bg-cyan-50 dark:hover:bg-cyan-950/40 cursor-pointer active:scale-95"
                          }`}
                          title={isPendingSync ? "Sedang menyinkronkan ke server..." : "Edit Tugas"}
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            edit
                          </span>
                        </button>
                        <button
                          onClick={() => onDelete(item.assignment_id)}
                          disabled={isPendingSync}
                          className={`size-8 rounded-lg bg-slate-100 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center transition-all shadow-xs ${
                            isPendingSync
                              ? "opacity-40 cursor-not-allowed"
                              : "hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer active:scale-95"
                          }`}
                          title={isPendingSync ? "Sedang menyinkronkan ke server..." : "Hapus Tugas"}
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            delete
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {!loading && totalPages > 1 && (
        <div className="p-5 border-t border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 flex flex-col md:flex-row items-center justify-between gap-4 rounded-b-3xl">
          
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="text-sm font-bold text-slate-500 flex items-center">
              Total:{" "}
              <span className="text-slate-900 dark:text-white px-2 py-1 bg-slate-200 dark:bg-slate-700 rounded-md mx-1.5">
                {totalRecords}
              </span>{" "}
              Tugas
            </div>
            
            <div className="hidden sm:block w-px h-5 bg-slate-300 dark:bg-slate-600"></div>
            
            <div className="text-sm font-medium text-slate-500">
              Halaman{" "}
              <strong className="text-slate-900 dark:text-white">{currentPage}</strong>{" "}
              dari{" "}
              <strong className="text-slate-900 dark:text-white">{totalPages || 1}</strong>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="px-2 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 hover:text-[#00BCD4] dark:hover:bg-slate-700 transition-colors flex items-center justify-center"
              title="Halaman Pertama"
            >
              <span className="material-symbols-outlined text-[18px]">keyboard_double_arrow_left</span>
            </button>

            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 hover:text-[#00BCD4] dark:hover:bg-slate-700 transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              <span className="hidden sm:inline">Prev</span>
            </button>

            <div className="px-4 py-2 bg-[#00BCD4] text-white rounded-lg text-sm font-bold shadow-md shadow-cyan-500/20">
              {currentPage}
            </div>

            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage >= totalPages}
              className="px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-bold text-slate-600 dark:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 hover:text-[#00BCD4] dark:hover:bg-slate-700 transition-colors flex items-center gap-1"
            >
              <span className="hidden sm:inline">Next</span>
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>

            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage >= totalPages}
              className="px-2 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 hover:text-[#00BCD4] dark:hover:bg-slate-700 transition-colors flex items-center justify-center"
              title="Halaman Terakhir"
            >
              <span className="material-symbols-outlined text-[18px]">keyboard_double_arrow_right</span>
            </button>
          </div>

        </div>
      )}
    </>
  );
}