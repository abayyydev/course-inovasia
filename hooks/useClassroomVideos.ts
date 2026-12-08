import { useState, useEffect, useCallback } from 'react';
import { getApiBaseUrl } from '@/lib/api';

export interface VideoData {
  video_id: number;
  video_url: string;
  video_title: string;
  platform_type: string;
  video_duration: string;
}

export interface BatchData {
  batch_id: number;
  owner_id: number;
  course_id: number;
  batch_period: string;
  batch_name: string;
  video_detail: VideoData[];
}

export const useClassroomVideos = (courseId: number = 1, customerId: number | null = null) => {
  const [batches, setBatches] = useState<BatchData[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<BatchData | null>(null);
  
  const [isLoadingList, setIsLoadingList] = useState<boolean>(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // 1. API: MENGAMBIL LIST BATCH (YANG SEKALIGUS BERISI VIDEOS)
  const fetchBatchList = useCallback(async () => {
    if (!customerId) {
      setIsLoadingList(false);
      return;
    }

    setIsLoadingList(true);
    setError(null);
    try {
      // 1. Coba via internal BFF proxy terlebih dahulu (timeout 18 detik)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 18000);

      let response = await fetch(`/api/course-video/list?courseId=${courseId}&customerId=${customerId}`, { 
        signal: controller.signal 
      }).catch(() => null);
      clearTimeout(timeoutId);

      // 2. Jika BFF proxy kena Vercel serverless timeout (504/502) atau abort karena endpoint Katib >10s,
      // lakukan direct client fallback (browser dapat menunggu hingga 30 detik tanpa batas serverless)
      if (!response || response.status === 504 || response.status === 502) {
        const directToken = process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || 'DpacnJf3uEQeM7HN';
        const directController = new AbortController();
        const directTimeoutId = setTimeout(() => directController.abort(), 30000);

        response = await fetch(`${getApiBaseUrl()}/list/course_video/${courseId}/${customerId}`, {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${directToken}`,
          },
          cache: 'no-store',
          signal: directController.signal,
        });
        clearTimeout(directTimeoutId);
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || `Gagal mengambil list (Status ${response.status})`);
      }
      
      // ✨ SMART EXTRACTOR: Ambil listData yang sudah mengandung array 'videos'
      const listData = result.listData || result.data || [];
      setBatches(listData);

      // Auto-load batch pertama ke dalam player jika datanya ada
      if (listData.length > 0) {
        setSelectedBatch(listData[0]);
      } else {
        setSelectedBatch(null);
      }
      
    } catch (err: unknown) { // ✨ FIX: Gunakan unknown agar ESLint bahagia
      console.error('Error fetching batch list:', err);
      if (err instanceof Error) {
        if (err.name === 'AbortError') {
           setError("Koneksi internet lambat atau server sibuk. Silakan muat ulang.");
        } else {
           setError(err.message);
        }
      } else {
        setError("Gagal memuat daftar video.");
      }
    } finally {
      setIsLoadingList(false);
    }
  }, [courseId, customerId]);

  // 2. FUNGSI GANTI BATCH (✨ SUPER INSTAN, TIDAK NEMBAK API LAGI! ✨)
  const fetchBatchDetail = (batchId: number) => {
    setIsLoadingDetail(true);
    
    // Cari data batch dari memori yang sudah di-download saat awal
    const batch = batches.find(b => b.batch_id === batchId);
    if (batch) {
      setSelectedBatch(batch);
    }
    
    // Setel timeout artifisial super singkat (100ms) sekadar agar UI berkedip cantik
    setTimeout(() => setIsLoadingDetail(false), 100);
  };

  useEffect(() => {
    fetchBatchList();
  }, [fetchBatchList]);

  return {
    batches,
    selectedBatch,
    isLoadingList,
    isLoadingDetail,
    error,
    fetchBatchDetail // Tetap di-export agar komponen UI (ClassroomTab) tidak error
  };
};