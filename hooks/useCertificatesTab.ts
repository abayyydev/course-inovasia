import { useState, useEffect, useRef, useCallback } from "react";
import { useAssignments } from "@/hooks/useAssignments";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import Cookies from "js-cookie";
import { getApiBaseUrl } from "@/lib/api";

export function useCertificatesTab() {
  const [selectedCourseId, setSelectedCourseId] = useState<number>(0);
  const [selectedCourseName, setSelectedCourseName] = useState<string>("");

  const [isProcessing, setIsProcessing] = useState(false);
  const certificateRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [scale, setScale] = useState(1);
  const [sessionName, setSessionName] = useState("Nama Peserta");

  const [toast, setToast] = useState<{
    message: string;
    type: "error" | "success" | "loading";
  } | null>(null);
  const toastTimer = useRef<NodeJS.Timeout | null>(null);

  const { assignments, loading: loadingAssignments } = useAssignments();
  
  // State untuk List Sertifikat Kursus (Tampilan Awal)
  const [certificatesList, setCertificatesList] = useState<any[]>([]);
  const [loadingList, setLoadingList] = useState<boolean>(true);
  const [listError, setListError] = useState<string | null>(null);

  const [certificateData, setCertificateData] = useState<any>(null);
  const [loadingCert, setLoadingCert] = useState(false);
  const [certError, setCertError] = useState<string | null>(null);

  // Helper untuk mendapatkan customerId & token
  const getAuthAndCustomerId = () => {
    try {
      const storedProfile = localStorage.getItem('user_profile');
      if (!storedProfile) return { customerId: null, token: "" };

      const parsedProfile = JSON.parse(storedProfile);
      const customerId = parsedProfile.customer_id || parsedProfile.id || parsedProfile.user_id;

      const token = process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || 
                    Cookies.get("api_token") || 
                    localStorage.getItem("api_token") || 
                    parsedProfile.token || 
                    "";

      return { customerId, token };
    } catch {
      return { customerId: null, token: "" };
    }
  };

  // ==========================================================================
  // 1. FETCH DAFTAR SERTIFIKAT KURSUS SISWA (TAMPILAN AWAL)
  // Endpoint: <<baseUrl>>/list/course_certificate/:customer_id
  // ==========================================================================
  const fetchCertificatesList = useCallback(async () => {
    setLoadingList(true);
    setListError(null);

    try {
      const { customerId, token } = getAuthAndCustomerId();

      if (!customerId) {
        throw new Error("Sesi pengguna tidak ditemukan atau ID Peserta belum tersedia.");
      }

      const timestamp = Date.now();
      // Prioritaskan internal proxy agar bypass SSL/CORS & cache-busting
      let response = await fetch(`/api/certificate?customerId=${customerId}&t=${timestamp}`, {
        method: "GET",
        headers: {
          "Accept": "application/json",
          "Authorization": `Bearer ${token}`
        },
        cache: "no-store"
      });

      if (!response.ok) {
        const baseUrl = getApiBaseUrl();
        response = await fetch(`${baseUrl}/list/course_certificate/${customerId}?t=${timestamp}`, {
          method: "GET",
          headers: {
            "Accept": "application/json",
            "Authorization": `Bearer ${token}`
          },
          cache: "no-store"
        });
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || result.message || `Error Server (${response.status})`);
      }

      if (Array.isArray(result.listData)) {
        setCertificatesList(result.listData);
      } else if (Array.isArray(result.data)) {
        setCertificatesList(result.data);
      } else if (Array.isArray(result)) {
        setCertificatesList(result);
      } else {
        setCertificatesList([]);
      }
    } catch (err: any) {
      console.warn("Gagal memuat list sertifikat:", err.message);
      setListError(err.message);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    fetchCertificatesList();
  }, [fetchCertificatesList]);

  // ==========================================================================
  // 2. FETCH DETAIL SERTIFIKAT KELAS
  // Endpoint: <<baseUrl>>/detail/course_certificate/:course_id/:customer_id
  // ==========================================================================
  useEffect(() => {
    const fetchCertificateData = async () => {
      if (!selectedCourseId || selectedCourseId === 0) {
        setLoadingCert(false);
        return;
      }

      setLoadingCert(true);
      setCertError(null);

      try {
        const { customerId, token } = getAuthAndCustomerId();
        
        if (!customerId) {
          throw new Error("ID Peserta tidak valid di dalam sesi.");
        }

        const timestamp = Date.now();
        // Prioritaskan internal proxy
        let response = await fetch(`/api/certificate?courseId=${selectedCourseId}&customerId=${customerId}&t=${timestamp}`, {
          method: "GET",
          headers: {
            "Accept": "application/json",
            "Authorization": `Bearer ${token}`
          },
          cache: "no-store"
        });

        if (!response.ok) {
          const baseUrl = getApiBaseUrl();
          response = await fetch(`${baseUrl}/detail/course_certificate/${selectedCourseId}/${customerId}?t=${timestamp}`, {
            method: "GET",
            headers: {
              "Accept": "application/json",
              "Authorization": `Bearer ${token}`
            },
            cache: "no-store"
          });
        }
        
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || result.message || `Error Server Katib: ${response.status}`);
        }

        if (result.detail && result.detail.data) {
          setCertificateData(result.detail.data);
        } else if (result.detail) {
          setCertificateData(result.detail);
        } else if (result.data) {
          setCertificateData(result.data);
        } else {
          throw new Error("Format data dari server tidak sesuai.");
        }

      } catch (err: any) {
        console.warn("Info Sertifikat:", err.message);
        setCertError(err.message);
      } finally {
        setLoadingCert(false);
      }
    };

    fetchCertificateData();
  }, [selectedCourseId]);

  // ==========================================
  // LOGIKA UI & HELPER
  // ==========================================
  const showToast = (message: string, type: "error" | "success" | "loading" = "error") => {
    setToast({ message, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    if (type !== "loading") {
      toastTimer.current = setTimeout(() => setToast(null), 3500);
    }
  };

  useEffect(() => {
    try {
      const storedProfile = localStorage.getItem("user_profile");
      if (storedProfile) {
        const parsedProfile = JSON.parse(storedProfile);
        const fullName = `${parsedProfile.nama || ""} ${parsedProfile.nama_belakang || ""}`.trim();
        setSessionName(
          fullName || parsedProfile.full_name || parsedProfile.name || "Nama Peserta"
        );
      }
    } catch (err) {
      console.error("Gagal membaca sesi user:", err);
    }
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || selectedCourseId === 0 || loadingCert) return;

    const updateScale = () => {
      window.requestAnimationFrame(() => {
        if (containerRef.current) {
          const containerWidth = containerRef.current.clientWidth;
          if (containerWidth > 0) setScale(containerWidth / 1000);
        }
      });
    };

    const observer = new ResizeObserver(updateScale);
    observer.observe(container);
    updateScale();

    return () => observer.disconnect();
  }, [loadingCert, selectedCourseId]);

  const handleEditProfile = () => {
    window.dispatchEvent(new CustomEvent("triggerEditProfile"));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDownload = async () => {
    if (!certificateRef.current) return;
    setIsProcessing(true);
    showToast("Sedang menyiapkan PDF resolusi tinggi...", "loading");

    try {
      await document.fonts.ready;
      const dataUrl = await toPng(certificateRef.current, {
        quality: 1,
        pixelRatio: 2,
        cacheBust: true,
        skipFonts: true,
        style: {
          backgroundColor: "#ffffff",
          transform: "scale(1)",
          transformOrigin: "top left",
        },
      });

      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      pdf.addImage(dataUrl, "PNG", 0, 0, pdfWidth, pdfHeight);

      const safeName = sessionName.replace(/[^a-z0-9]/gi, "_");
      pdf.save(`Sertifikat_NgodingAI_${safeName}.pdf`);
      showToast("Sertifikat berhasil diunduh!", "success");
    } catch (err: any) {
      console.warn("Render PDF Error:", err.message);
      showToast("Gagal mengunduh sertifikat. Silakan coba lagi.", "error");
    } finally {
      setIsProcessing(false);
    }
  };

  const rawCertData = certificateData as any;
  const displayData: any = rawCertData?.detail?.data || rawCertData?.data || rawCertData || {};

  return {
    selectedCourseId,
    setSelectedCourseId,
    selectedCourseName,
    setSelectedCourseName,
    certificatesList,
    loadingList,
    listError,
    refetchCertificatesList: fetchCertificatesList,
    assignments,
    loadingAssignments,
    loadingCert,
    certError,
    isProcessing,
    certificateRef,
    containerRef,
    scale,
    sessionName,
    toast,
    displayData,
    handleEditProfile,
    handleDownload,
  };
}