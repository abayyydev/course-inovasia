"use client";

import { useState, useEffect } from "react";
import { trimSignatureImage } from "@/lib/signature";

/**
 * Custom React Hook untuk auto-trimming tanda tangan instruktur secara reaktif.
 * 
 * Mengembalikan data URL hasil pemangkasan bounding box yang stabil,
 * sehingga gambar tanda tangan selalu menempel presisi di atas baseline.
 */
export function useTrimmedSignature(rawUrl?: string | null): string {
  const [trimmedUrl, setTrimmedUrl] = useState<string>(rawUrl || "");

  useEffect(() => {
    if (!rawUrl) {
      setTrimmedUrl("");
      return;
    }

    let isMounted = true;
    trimSignatureImage(rawUrl).then((result) => {
      if (isMounted) {
        setTrimmedUrl(result);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [rawUrl]);

  return trimmedUrl || rawUrl || "";
}
