"use client";

import { useEffect } from "react";

/**
 * Helper untuk menentukan apakah mode inspect lock aktif.
 * Dev, Local, dan branch master: inspect lock NONAKTIF, console.log dan DevTools aktif.
 * Production (main / course.inovasia.co.id): inspect lock AKTIF PENUH.
 */
export function isInspectLockActive(): boolean {
  if (typeof window === "undefined") return false;

  const h = (window.location.hostname || "").toLowerCase();

  // 1. Local environment (localhost, 127.0.0.1, LAN IP)
  const isLocal =
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "0.0.0.0" ||
    h.endsWith(".local") ||
    h.startsWith("192.168.") ||
    h.startsWith("10.") ||
    h.startsWith("172.");

  if (isLocal) return false;

  // 2. Dev / Staging preview (course-inovasia.vercel.app, *.vercel.app)
  const isDevDomain =
    h === "course-inovasia.vercel.app" ||
    h.endsWith(".vercel.app");

  if (isDevDomain) return false;

  // 3. Git branch master (di-inject via build / env)
  const gitBranch =
    process.env.NEXT_PUBLIC_GIT_BRANCH ||
    process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF;

  if (gitBranch === "master") return false;

  // 4. Default: Aktifkan lock untuk production (main branch / course.inovasia.co.id)
  return true;
}

/**
 * InspectLockGuard
 * Mengunci antarmuka aplikasi dari upaya inspeksi DevTools, keyboard shortcut,
 * context menu klik kanan, drag gambar, serta membungkam seluruh method console.
 * HANYA aktif pada environment production (branch main / course.inovasia.co.id).
 */
export function InspectLockGuard() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Jika bukan production lock (local / dev / branch master), jangan pasang guard
    if (!isInspectLockActive()) {
      return;
    }

    // Tandai body dengan class inspect-locked
    document.documentElement.classList.add("inspect-locked");
    document.body.classList.add("inspect-locked");

    // 1. Matikan seluruh fungsi console di window
    const disableConsole = () => {
      try {
        const noop = () => {};
        const methods = [
          "log",
          "debug",
          "info",
          "warn",
          "error",
          "table",
          "trace",
          "dir",
          "dirxml",
          "group",
          "groupCollapsed",
          "groupEnd",
          "time",
          "timeLog",
          "timeEnd",
          "count",
          "countReset",
          "assert",
          "profile",
          "profileEnd",
          "clear",
        ];

        methods.forEach((method) => {
          try {
            Object.defineProperty(window.console, method, {
              value: noop,
              writable: false,
              configurable: false,
            });
          } catch (_) {
            (window.console as any)[method] = noop;
          }
        });
      } catch (_) {}
    };

    disableConsole();

    // 2. Blokir Menu Klik Kanan (Context Menu)
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      return false;
    };

    // 3. Blokir Keyboard Shortcut untuk Inspect & DevTools
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;
      const isShiftOrAlt = e.shiftKey || e.altKey;
      const key = (e.key || "").toLowerCase();

      // F12 (Standard DevTools)
      if (e.key === "F12" || e.keyCode === 123) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Kombinasi Ctrl/Cmd + Shift/Alt + I / J / C / K / E / P (DevTools tabs & command palette)
      if (
        isCtrlOrMeta &&
        isShiftOrAlt &&
        ["i", "j", "c", "k", "e", "p"].includes(key)
      ) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Ctrl/Cmd + U (View Source)
      if (isCtrlOrMeta && key === "u") {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Ctrl/Cmd + S (Save Page)
      if (isCtrlOrMeta && key === "s") {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }

      // Ctrl/Cmd + A (Select All di luar input / textarea)
      if (isCtrlOrMeta && key === "a") {
        const target = e.target as HTMLElement | null;
        const isEditable =
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable);
        if (!isEditable) {
          e.preventDefault();
          e.stopPropagation();
          return false;
        }
      }
    };

    // 4. Blokir Drag & Drop gambar atau elemen
    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
      return false;
    };

    // 5. Anti-Debugging Loop: Hentikan eksekusi jika DevTools dibuka
    const antiDebugInterval = setInterval(() => {
      try {
        (function antiDebugger() {
          try {
            (function () {
              return false;
            }
              ["constructor"]("debugger")
              ());
          } catch (_) {}
        })();
      } catch (_) {}
    }, 500);

    // 6. Deteksi Pembukaan DevTools via Perubahan Dimensi Jendela
    const checkDevToolsOpen = () => {
      const threshold = 160;
      const widthDiff = window.outerWidth - window.innerWidth > threshold;
      const heightDiff = window.outerHeight - window.innerHeight > threshold;
      if (widthDiff || heightDiff) {
        try {
          (function () {}["constructor"]("debugger")());
        } catch (_) {}
      }
    };

    // Pasang Event Listeners dengan opsi capture agar mendahului listener lain
    window.addEventListener("contextmenu", handleContextMenu, { capture: true });
    document.addEventListener("contextmenu", handleContextMenu, { capture: true });
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    document.addEventListener("keydown", handleKeyDown, { capture: true });
    document.addEventListener("dragstart", handleDragStart, { capture: true });
    window.addEventListener("resize", checkDevToolsOpen);

    return () => {
      clearInterval(antiDebugInterval);
      window.removeEventListener("contextmenu", handleContextMenu, { capture: true } as any);
      document.removeEventListener("contextmenu", handleContextMenu, { capture: true } as any);
      window.removeEventListener("keydown", handleKeyDown, { capture: true } as any);
      document.removeEventListener("keydown", handleKeyDown, { capture: true } as any);
      document.removeEventListener("dragstart", handleDragStart, { capture: true } as any);
      window.removeEventListener("resize", checkDevToolsOpen);
    };
  }, []);

  return null;
}

export default InspectLockGuard;
