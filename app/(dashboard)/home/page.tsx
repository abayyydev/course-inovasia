"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { DM_Sans } from "next/font/google";
import Cookies from "js-cookie";

import { useProfileLogic } from "@/hooks/useProfileLogic";
import { requestJson, buildAuthHeaders, getApiBaseUrl } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";
import { filterAndSortCurriculum } from "@/lib/curriculum";
import { SalesAdsPayload, SalesAdsResponse } from "@/types";

const googleSansAlt = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
});

const getBaseUrl = getApiBaseUrl;
const BASE_URL = getApiBaseUrl();

interface CourseLevel {
  level_id: number;
  level_name: string;
}

interface CourseCategory {
  category_id: number;
  owner_id: number;
  category_name: string;
}

interface Course {
  course_id: number;
  product_id?: number | null;
  category_id?: number | string;
  category_name: string;
  title: string;
  author_name: string;
  author_photo: string;
  level?: string | number;
  level_id?: string | number;
  level_name?: string;
  price: number;
  total_price: number;
  discount_percent: number | string;
  thumbnail: string;
  status?: string;
  landing_page?: string;
  in_house_training?: string | boolean;
}

const isCourseInHouseTraining = (course?: Pick<Course, "in_house_training"> | null): boolean => {
  if (!course) return false;
  return (
    course.in_house_training === true ||
    String(course.in_house_training || "").trim().toLowerCase() === "yes"
  );
};

const formatRupiah = (angka: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(angka);
};

const getThumbnailUrl = (filename: string) => {
  if (!filename) return "";
  const cleanFilename = filename.replace(/^\//, "");
  const rawUrl = cleanFilename.startsWith("http")
    ? cleanFilename
    : `${getBaseUrl()}/thumbnail/course/${cleanFilename}`;
  return `/api/proxy-image?url=${encodeURIComponent(rawUrl)}`;
};

const getCustomerId = () => {
  let customerId = Cookies.get("auth_session") || Cookies.get("token") || "";
  if (!customerId && typeof window !== "undefined") {
    try {
      const profileStr = localStorage.getItem("user_profile");
      if (profileStr) {
        const profile = JSON.parse(profileStr);
        customerId = profile.customer_id || profile.id || profile.user_id || customerId;
      }
    } catch (e) {
      console.warn("Gagal membaca profil dari storage");
    }
  }
  return customerId;
};

export default function CatalogPage() {
  const { user, loading: isProfileLoading } = useProfileLogic();
  const { showToast } = useToast();
  const userName =
    user?.nama || (user?.name ? user.name.split(" ")[0] : "Pelajar");

  const ownerId = process.env.NEXT_PUBLIC_OWNER_ID;

  const [levels, setLevels] = useState<CourseLevel[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [levelFilter, setLevelFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<number | null>(null);
  const [accessTypeFilter, setAccessTypeFilter] = useState<"all" | "free" | "paid" | "enrolled">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [allowedCourseIds, setAllowedCourseIds] = useState<number[]>([]);
  const [enrollingCourseId, setEnrollingCourseId] = useState<number | null>(null);
  const [registeringPaidCourseId, setRegisteringPaidCourseId] = useState<number | null>(null);

  // State untuk Modal Tanya Admin via WA (In-House Training)
  const [inHouseModalCourse, setInHouseModalCourse] = useState<Course | null>(null);
  const [inHouseQuestion, setInHouseQuestion] = useState("");
  const [isSubmittingInHouse, setIsSubmittingInHouse] = useState(false);

  // State & Ref untuk Horizontal Scrolling Kategori Kelas (YouTube & Airbnb Hybrid)
  const categoryScrollRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDraggingCategory, setIsDraggingCategory] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [dragScrollLeft, setDragScrollLeft] = useState(0);
  const hasDraggedRef = React.useRef(false);

  // State untuk Modal Overview Detail Kelas
  const [selectedModalCourse, setSelectedModalCourse] = useState<Course | null>(null);
  const [modalDetailData, setModalDetailData] = useState<{
    about?: string;
    tools?: string[];
    audience?: string[];
    totalVideos?: number;
    totalSections?: number;
  } | null>(null);
  const [loadingModalDetail, setLoadingModalDetail] = useState(false);

  const getRealToken = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        const profileStr = localStorage.getItem("user_profile");
        if (profileStr) {
          const profile = JSON.parse(profileStr);
          if (profile.token) return profile.token;
        }
      } catch (e) {
        console.warn("Gagal membaca profil dari storage");
      }
    }
    return (
      process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN ||
      Cookies.get("token") ||
      ""
    );
  }, []);

  useEffect(() => {
    const fetchLevels = async () => {
      const validToken = getRealToken();
      if (!validToken) return; 

      try {
        const levelPage = 1; 
        const targetUrl = `${getBaseUrl()}/table/course_level/${ownerId}/${levelPage}`;

        const data = await requestJson<any>(targetUrl, {
          method: "GET",
          headers: buildAuthHeaders(validToken),
        });
        if (data && data.tableData) {
          setLevels(data.tableData);
        }
      } catch (err) {
        console.error("Gagal memuat master level:", err);
      }
    };
    fetchLevels();
  }, [ownerId, getRealToken]);

  // Fetch semua kategori kelas dari backend
  useEffect(() => {
    const fetchCategories = async () => {
      const validToken = getRealToken();
      if (!validToken) {
        setLoadingCategories(false);
        return;
      }
      setLoadingCategories(true);
      try {
        const targetUrl = `${getBaseUrl()}/table/course_category/${ownerId}/1`;
        const data = await requestJson<any>(targetUrl, {
          method: "GET",
          headers: buildAuthHeaders(validToken),
        });
        const rows: CourseCategory[] = data?.tableData || [];
        const totalPages: number = data?.totalPages || 1;
        let allCategories = [...rows];

        if (totalPages > 1) {
          const pagePromises = [];
          for (let p = 2; p <= totalPages; p++) {
            pagePromises.push(
              requestJson<any>(`${getBaseUrl()}/table/course_category/${ownerId}/${p}`, {
                method: "GET",
                headers: buildAuthHeaders(validToken),
              }).catch(() => null)
            );
          }
          const results = await Promise.all(pagePromises);
          results.forEach((res) => {
            if (res && res.tableData) {
              allCategories.push(...res.tableData);
            }
          });
        }

        // Deduplikasi Kategori: Backend Katib Cloud memiliki entri nama kategori duplikat pada database
        const seenCategoryNames = new Set<string>();
        const uniqueCategories: CourseCategory[] = [];
        for (const cat of allCategories) {
          const normName = cat.category_name?.trim().toLowerCase();
          if (!normName) continue;
          if (!seenCategoryNames.has(normName)) {
            seenCategoryNames.add(normName);
            uniqueCategories.push(cat);
          }
        }

        setCategories(uniqueCategories);
      } catch (err) {
        console.error("Gagal memuat kategori kelas:", err);
      } finally {
        setLoadingCategories(false);
      }
    };
    fetchCategories();
  }, [ownerId, getRealToken]);

  const fetchCourses = useCallback(
    async (page: number, selectedLevel: string = "", selectedCategory: number | null = null) => {
      setLoadingCourses(true);
      setError(null);

      const validToken = getRealToken();

      if (!validToken) {
        setError(
          "Akses ditolak. Konfigurasi token sistem tidak ditemukan. Hubungi tim developer untuk mengatur file .env.",
        );
        setLoadingCourses(false);
        return;
      }

      // ✨ SINKRONISASI OTOMATIS: Ambil daftar hak akses kelas terbaru siswa dari backend Katib Cloud
      // Memungkinkan kelas yang baru didaftarkan langsung aktif saat refresh tanpa perlu logout-login
      const customerId = getCustomerId();
      if (customerId && validToken) {
        try {
          const syncUrl = `${getBaseUrl()}/list/course_customer/${customerId}?t=${Date.now()}`;
          const syncRes = await fetch(syncUrl, {
            method: "GET",
            headers: buildAuthHeaders(validToken),
            cache: "no-store",
          });
          if (syncRes.ok) {
            const syncJson = await syncRes.json();
            const list = syncJson.listData || [];
            if (Array.isArray(list)) {
              const freshIds = list
                .map((c: any) => Number(c.course_id))
                .filter((id: number) => !isNaN(id) && id > 0);
              setAllowedCourseIds(freshIds);
              localStorage.setItem("allowed_courses", JSON.stringify(freshIds));
            }
          }
        } catch (syncErr) {
          console.warn("Gagal sinkronisasi allowed_courses di home:", syncErr);
        }
      } else if (typeof window !== "undefined") {
        try {
          const cached = localStorage.getItem("allowed_courses");
          if (cached) setAllowedCourseIds(JSON.parse(cached));
        } catch (_) {}
      }

      try {
        const params = new URLSearchParams();
        if (selectedLevel) {
          params.append("level_id", selectedLevel);
        }
        if (selectedCategory !== null) {
          params.append("category_id", String(selectedCategory));
        }
        params.append("status", "published");

        const queryString = params.toString() ? `?${params.toString()}` : "";
        const targetUrl = `${getBaseUrl()}/table/all_course/${ownerId}/${page}${queryString}`;

        const data = await requestJson<any>(targetUrl, {
          method: "GET",
          headers: buildAuthHeaders(validToken),
        });

        const rawCourses = data.tableData || [];
        
        const publishedCourses = rawCourses.filter(
          (course: any) => course.status !== "draft"
        );

        setCourses(publishedCourses);
        setTotalPages(data.totalPages || 1);
        setTotalRecords(data.totalRecords || publishedCourses.length);
      } catch (err: any) {
        console.error("Gagal mengambil data kelas:", err);

        if (
          err.message?.includes("401") ||
          err.message?.toLowerCase().includes("unauthorized")
        ) {
          setError(
            "Sesi Anda telah berakhir atau akses ditolak oleh server. Silakan coba login ulang.",
          );
        } else {
          setError(err.message || "Gagal memuat katalog kelas.");
        }
      } finally {
        setLoadingCourses(false);
      }
    },
    [ownerId, getRealToken],
  );

  useEffect(() => {
    fetchCourses(currentPage, levelFilter, categoryFilter);
  }, [currentPage, levelFilter, categoryFilter, fetchCourses]);

  // Hitung jumlah kelas per kategori (cocokkan ID maupun nama kategori)
  const courseCounts = React.useMemo(() => {
    const counts: Record<number, number> = {};
    categories.forEach((cat) => {
      const normCatName = cat.category_name?.trim().toLowerCase();
      let count = 0;
      courses.forEach((c) => {
        const matchId =
          c.category_id !== undefined &&
          c.category_id !== null &&
          Number(c.category_id) === Number(cat.category_id);
        const matchName = Boolean(
          c.category_name && c.category_name.trim().toLowerCase() === normCatName
        );
        if (matchId || matchName) {
          count++;
        }
      });
      counts[cat.category_id] = count;
    });
    return counts;
  }, [categories, courses]);

  // Urutkan kategori agar yang memiliki kelas tampil lebih dulu di depan
  const sortedCategories = React.useMemo(() => {
    return [...categories].sort((a, b) => {
      const countA = courseCounts[a.category_id] || 0;
      const countB = courseCounts[b.category_id] || 0;
      if (countA !== countB) return countB - countA;
      return a.category_name.localeCompare(b.category_name);
    });
  }, [categories, courseCounts]);

  // Hitung jumlah filter aktif untuk badge pada tombol Filter
  const activeFilterCount = React.useMemo(() => {
    let count = 0;
    if (levelFilter) count++;
    if (categoryFilter !== null) count++;
    if (accessTypeFilter !== "all") count++;
    return count;
  }, [levelFilter, categoryFilter, accessTypeFilter]);

  // Reset semua filter dan pencarian ke kondisi default
  const resetAllFilters = useCallback(() => {
    setLevelFilter("");
    setCategoryFilter(null);
    setAccessTypeFilter("all");
    setSearchQuery("");
  }, []);

  // Deteksi batas scroll container kategori untuk menampilkan / menyembunyikan chevron & gradient masks
  const checkScrollBounds = useCallback(() => {
    const el = categoryScrollRef.current;
    if (!el) return;
    const tolerance = 4;
    setCanScrollLeft(el.scrollLeft > tolerance);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - tolerance);
  }, []);

  useEffect(() => {
    const el = categoryScrollRef.current;
    if (!el) return;
    checkScrollBounds();
    el.addEventListener("scroll", checkScrollBounds, { passive: true });
    window.addEventListener("resize", checkScrollBounds);
    return () => {
      el.removeEventListener("scroll", checkScrollBounds);
      window.removeEventListener("resize", checkScrollBounds);
    };
  }, [categories, checkScrollBounds]);

  // Geser kategori via tombol panah (smooth scroll 280px)
  const handleScrollCategories = (direction: "left" | "right") => {
    const el = categoryScrollRef.current;
    if (!el) return;
    const distance = 280;
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  // Mouse Drag-to-Scroll Handlers
  const handleCategoryMouseDown = (e: React.MouseEvent) => {
    const el = categoryScrollRef.current;
    if (!el) return;
    setIsDraggingCategory(true);
    setDragStartX(e.pageX - el.offsetLeft);
    setDragScrollLeft(el.scrollLeft);
    hasDraggedRef.current = false;
  };

  const handleCategoryMouseLeaveOrUp = () => {
    setIsDraggingCategory(false);
  };

  const handleCategoryMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingCategory) return;
    const el = categoryScrollRef.current;
    if (!el) return;
    const x = e.pageX - el.offsetLeft;
    const distanceMoved = Math.abs(x - dragStartX);
    if (distanceMoved > 5) {
      hasDraggedRef.current = true;
    }
    const walk = (x - dragStartX) * 1.4; // Multiplier akselerasi geser
    el.scrollLeft = dragScrollLeft - walk;
  };

  // Auto-center active pill saat kategori berubah
  useEffect(() => {
    const el = categoryScrollRef.current;
    if (!el) return;
    const activeBtn = el.querySelector<HTMLButtonElement>('[data-active="true"]');
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [categoryFilter]);

  // Filter kelas berdasarkan search, kategori, level, dan tipe akses secara dinamis (resilient client-side filter)
  const filteredCourses = React.useMemo(() => {
    return courses.filter((course) => {
      // 1. Search Query (judul, topik, instruktur, atau deskripsi)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = course.title?.toLowerCase().includes(q);
        const matchAuthor = course.author_name?.toLowerCase().includes(q);
        const matchCat = course.category_name?.toLowerCase().includes(q);
        const rawDeskripsi = (course as any).deskripsi;
        const matchDesc = typeof rawDeskripsi === "string" && rawDeskripsi.toLowerCase().includes(q);
        if (!matchTitle && !matchAuthor && !matchCat && !matchDesc) return false;
      }

      // 2. Kategori Kursus
      if (categoryFilter !== null) {
        const selectedCat = categories.find((c) => c.category_id === categoryFilter);
        const matchId =
          course.category_id !== undefined &&
          course.category_id !== null &&
          Number(course.category_id) === Number(categoryFilter);
        const matchName =
          Boolean(
            selectedCat &&
            course.category_name &&
            course.category_name.toLowerCase().trim() ===
              selectedCat.category_name.toLowerCase().trim()
          );
        if (!matchId && !matchName) return false;
      }

      // 3. Tingkat Kesulitan / Level
      if (levelFilter) {
        const rawLevelId = course.level_id ?? course.level;
        const matchedLevel = levels.find((l) => String(l.level_id) === String(rawLevelId));
        const levelName = (matchedLevel?.level_name || course.level_name || "").toLowerCase();
        const filterLower = levelFilter.toLowerCase();
        const matchId = String(rawLevelId) === String(levelFilter);
        const matchName = levelName === filterLower;
        if (!matchId && !matchName) return false;
      }

      // 4. Tipe Akses
      if (accessTypeFilter === "free") {
        const isPaid = course.product_id !== null && course.product_id !== undefined && Number(course.product_id) > 0;
        if (isPaid) return false;
      } else if (accessTypeFilter === "paid") {
        const isPaid = course.product_id !== null && course.product_id !== undefined && Number(course.product_id) > 0;
        if (!isPaid) return false;
      } else if (accessTypeFilter === "enrolled") {
        const isEnrolled = allowedCourseIds.includes(course.course_id);
        if (!isEnrolled) return false;
      }

      return true;
    });
  }, [
    courses,
    searchQuery,
    categoryFilter,
    levelFilter,
    accessTypeFilter,
    categories,
    levels,
    allowedCourseIds,
  ]);

  const handleEnrollFreeCourse = async (courseId: number, courseTitle: string) => {
    const customerId = user?.customer_id || getCustomerId();
    const validToken = getRealToken();

    if (!customerId) {
      showToast("error", "Sesi Anda tidak valid. Silakan login kembali.");
      return;
    }

    setEnrollingCourseId(courseId);

    try {
      const targetUrl = `${getBaseUrl()}/add/course_customer`;
      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          ...buildAuthHeaders(validToken),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer_id: Number(customerId),
          course_id: Number(courseId),
        }),
      });

      const resJson = await response.json().catch(() => ({}));

      if (!response.ok || (resJson && resJson.data && resJson.data.success === false)) {
        throw new Error(
          resJson?.message ||
          resJson?.data?.message ||
          "Gagal mendaftar kelas gratis."
        );
      }

      showToast(
        "success",
        `Berhasil mendaftar "${courseTitle}"! Anda sekarang dapat langsung mulai belajar.`
      );

      // Update state allowedCourseIds secara instan (live update)
      const updatedIds = Array.from(new Set([...allowedCourseIds, courseId]));
      setAllowedCourseIds(updatedIds);

      if (typeof window !== "undefined") {
        localStorage.setItem("allowed_courses", JSON.stringify(updatedIds));

        // Sinkronkan ke user_profile jika ada
        const profileStr = localStorage.getItem("user_profile");
        if (profileStr) {
          try {
            const profile = JSON.parse(profileStr);
            profile.course_ids = updatedIds;
            localStorage.setItem("user_profile", JSON.stringify(profile));
          } catch (_) {}
        }

        window.dispatchEvent(new CustomEvent("ngodingai_profile_updated"));
      }
    } catch (err: any) {
      console.error("Gagal mendaftar kelas gratis:", err);
      showToast(
        "error",
        err.message || "Terjadi kesalahan saat mendaftar kelas gratis."
      );
    } finally {
      setEnrollingCourseId(null);
    }
  };

  const getSessionCustomerInfo = () => {
    let profileData: any = user || {};
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("user_profile");
        if (stored) {
          const parsed = JSON.parse(stored);
          profileData = { ...parsed, ...profileData };
        }
      } catch (_) {}
    }

    const customerName = (
      profileData.nama
        ? (profileData.nama_belakang ? `${profileData.nama} ${profileData.nama_belakang}`.trim() : profileData.nama)
        : (profileData.name || "")
    ).trim();

    const rawPhone = String(profileData.phone || profileData.telepon || profileData.customer_phone || "").trim();
    let phone = rawPhone.replace(/[^0-9]/g, "");
    if (phone.startsWith("62")) {
      phone = "0" + phone.slice(2);
    }

    const customerEmail = String(profileData.email || profileData.customer_email || "").trim();
    const domicile = String(
      profileData.kota ||
      profileData.alamat ||
      profileData.provinsi ||
      profileData.region_name ||
      "Indonesia"
    ).trim();

    return { customerName, phone, customerEmail, domicile };
  };

  const handleEnrollPaidCourse = async (course: Course) => {
    if (!course.product_id) {
      showToast("error", "ID produk untuk kelas ini tidak ditemukan.");
      return;
    }

    const { customerName, phone, customerEmail, domicile } = getSessionCustomerInfo();

    if (!customerName) {
      showToast("error", "Nama lengkap Anda belum terisi di profil. Silakan lengkapi profil Anda terlebih dahulu.");
      return;
    }

    if (!phone || phone.length < 9) {
      showToast("info", "Nomor WhatsApp belum valid di profil Anda (contoh: 08123456789).");
      return;
    }

    setRegisteringPaidCourseId(course.course_id);

    try {
      const validToken = getRealToken();
      const targetUrl = `${getBaseUrl()}/add/sales_ads`;

      const requestPayload: SalesAdsPayload = {
        owner_id: Number(ownerId) || 4409,
        user_id: Number(ownerId) || 4409,
        pixel_id: "1092093306872713",
        sales_type_id: 6,
        customer_name: customerName,
        customer_phone: phone,
        customer_email: customerEmail,
        domicile: domicile,
        account_id: 0,
        sales_detail: [
          {
            product_id: Number(course.product_id),
            quantity: 1,
          },
        ],
        notes: `Pendaftaran LMS: ${course.title} (Course ID: ${course.course_id})`,
        meta: "",
      };

      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          ...buildAuthHeaders(validToken),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestPayload),
      });

      const result: SalesAdsResponse = await response.json().catch(() => ({} as any));

      if (!response.ok || result.success === false) {
        // Cek pendaftaran sebelumnya yang belum selesai
        const isPendingOrAlreadyRegistered =
          Boolean(result.wa_contact) ||
          /belum di selesaikan|sebelumnya|INV-|sudah daftar|chat whatsapp/i.test(result.message || "");

        if (isPendingOrAlreadyRegistered) {
          const invMatch = (result.message || "").match(/INV-\w+/i);
          const invoiceNumber = invMatch ? invMatch[0] : "";
          const payUrl = invoiceNumber
            ? `https://inovasia.co.id/vibecoding/paytransfer.html?inv=${invoiceNumber}&price=${course.total_price || course.price}`
            : `https://inovasia.co.id/vibecoding/paytransfer.html?price=${course.total_price || course.price}`;

          if (typeof window !== "undefined") {
            window.open(payUrl, "_blank");
          }

          showToast(
            "info",
            result.message || "Pendaftaran Anda sebelumnya belum diselesaikan. Membuka petunjuk transfer pembayaran BCA."
          );
          return;
        }

        throw new Error(result.message || "Gagal memproses pendaftaran kelas berbayar.");
      }

      // Berhasil
      const salesIdMatch = (result.message || "").match(/\b\d{4,8}\b/);
      const salesId = result.data?.sales_id || result.sales_id || (salesIdMatch ? salesIdMatch[0] : "");
      const payTarget = salesId
        ? `https://inovasia.co.id/vibecoding/paytransfer.html?inv=${salesId}&price=${course.total_price || course.price}`
        : `https://inovasia.co.id/vibecoding/paytransfer.html?price=${course.total_price || course.price}`;

      if (typeof window !== "undefined") {
        window.open(payTarget, "_blank");
      }

      showToast(
        "success",
        `Pendaftaran kelas "${course.title}" berhasil dibuat! Silakan selesaikan pembayaran pada tab instruksi transfer yang terbuka.`
      );
    } catch (err: any) {
      console.error("Gagal mendaftar kelas berbayar:", err);
      showToast(
        "error",
        err.message || "Terjadi kesalahan saat memproses pendaftaran kelas."
      );
    } finally {
      setRegisteringPaidCourseId(null);
    }
  };

  const handleOpenInHouseModal = (course: Course) => {
    setInHouseQuestion("");
    setInHouseModalCourse(course);
  };

  const handleSubmitInHouseWa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inHouseModalCourse) return;

    const trimmedQuestion = inHouseQuestion.trim();
    if (trimmedQuestion.length < 5) {
      showToast("info", "Silakan tuliskan pertanyaan Anda minimal 5 karakter sebelum menghubungi admin.");
      return;
    }

    const { customerName, phone, customerEmail, domicile } = getSessionCustomerInfo();
    if (!customerName) {
      showToast("error", "Nama lengkap Anda belum terisi di profil. Silakan lengkapi profil Anda terlebih dahulu.");
      return;
    }
    if (!phone || phone.length < 9) {
      showToast("info", "Nomor WhatsApp belum valid di profil Anda (contoh: 08123456789).");
      return;
    }

    setIsSubmittingInHouse(true);
    try {
      const validToken = getRealToken();
      const targetUrl = `${getBaseUrl()}/add/sales_ads_wa`;

      const requestPayload: SalesAdsPayload = {
        owner_id: Number(ownerId) || 4409,
        user_id: Number(ownerId) || 4409,
        pixel_id: "1092093306872713",
        sales_type_id: 6,
        customer_name: customerName,
        customer_phone: phone,
        customer_email: customerEmail,
        domicile,
        account_id: 0,
        sales_detail: [
          {
            product_id: Number(inHouseModalCourse.product_id || inHouseModalCourse.course_id),
            quantity: 1,
          },
        ],
        notes: `[In-House Training] ${inHouseModalCourse.title} (Course ID: ${inHouseModalCourse.course_id}) | Pertanyaan: ${trimmedQuestion}`,
        meta: trimmedQuestion,
      };

      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          ...buildAuthHeaders(validToken),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestPayload),
      });

      const result: SalesAdsResponse = await response.json().catch(() => ({} as any));

      const rawWaUrl = result.wa_contact || result.data?.wa_contact || result.redirect_url || "";
      const defaultMessage = `Halo Admin Inovasia, saya ${customerName} ingin bertanya mengenai In-House Training "${inHouseModalCourse.title}":\n\n"${trimmedQuestion}"`;
      let finalWaUrl = `https://wa.me/6287760759450?text=${encodeURIComponent(defaultMessage)}`;

      if (rawWaUrl && rawWaUrl.startsWith("http")) {
        try {
          const parsedUrl = new URL(rawWaUrl);
          const existingText = parsedUrl.searchParams.get("text") || "";
          if (!existingText.includes(trimmedQuestion)) {
            parsedUrl.searchParams.set(
              "text",
              existingText ? `${existingText}\n\nPertanyaan: ${trimmedQuestion}` : defaultMessage
            );
          }
          finalWaUrl = parsedUrl.toString();
        } catch {
          finalWaUrl = rawWaUrl;
        }
      }

      if (typeof window !== "undefined") {
        window.open(finalWaUrl, "_blank", "noopener,noreferrer");
      }

      showToast(
        "success",
        "Pertanyaan tercatat! Membuka WhatsApp untuk terhubung langsung dengan Admin."
      );
      setInHouseModalCourse(null);
      setInHouseQuestion("");
    } catch (err: any) {
      console.error("Gagal memproses tanya admin WA:", err);
      showToast("error", err.message || "Terjadi kesalahan saat menghubungi admin via WhatsApp.");
    } finally {
      setIsSubmittingInHouse(false);
    }
  };

  // Handler untuk Membuka Dialog Modal Overview Detail Kelas
  const handleOpenDetailModal = async (course: Course) => {
    setSelectedModalCourse(course);
    setModalDetailData(null);
    setLoadingModalDetail(true);

    try {
      const validToken = getRealToken();
      const headers = {
        Accept: "application/json",
        ...buildAuthHeaders(validToken),
      };

      const [detailRes, curriculumRes] = await Promise.allSettled([
        fetch(`${getBaseUrl()}/detail/course/${course.course_id}`, { headers }),
        fetch(`${getBaseUrl()}/detail/course_curriculum/${course.course_id}`, { headers }),
      ]);

      let about = (course as any).description || (course as any).deskripsi || "";
      let tools: string[] = [];
      let audience: string[] = [];
      let totalVideos = 0;
      let totalSections = 0;

      if (detailRes.status === "fulfilled" && detailRes.value.ok) {
        const json = await detailRes.value.json().catch(() => ({}));
        const apiData = json.data || json.detail || json;
        if (apiData) {
          about = apiData.deskripsi || apiData.about || apiData.description || about;
          if (apiData.tools || apiData.tech_stack) {
            const rawTools = apiData.tools || apiData.tech_stack;
            if (Array.isArray(rawTools)) tools = rawTools.map(String).filter(Boolean);
            else if (typeof rawTools === "string") {
              try {
                const parsed = JSON.parse(rawTools);
                if (Array.isArray(parsed)) tools = parsed.map(String).filter(Boolean);
              } catch {
                tools = rawTools.split(",").map((s: string) => s.trim()).filter(Boolean);
              }
            }
          }
          if (apiData.target_audience) {
            const rawAudience = apiData.target_audience;
            if (Array.isArray(rawAudience)) audience = rawAudience.map(String).filter(Boolean);
            else if (typeof rawAudience === "string") {
              try {
                const parsed = JSON.parse(rawAudience);
                if (Array.isArray(parsed)) audience = parsed.map(String).filter(Boolean);
              } catch {
                audience = rawAudience.split(",").map((s: string) => s.trim()).filter(Boolean);
              }
            }
          }
        }
      }

      if (curriculumRes.status === "fulfilled" && curriculumRes.value.ok) {
        const cJson = await curriculumRes.value.json().catch(() => ({}));
        const cData = cJson.data || cJson.curriculum || cJson.detail?.curriculum || cJson;
        if (Array.isArray(cData)) {
          const publishedSections = filterAndSortCurriculum(cData);
          totalSections = publishedSections.length;
          totalVideos = publishedSections.reduce((acc: number, sec: any) => {
            return acc + (Array.isArray(sec.materials) ? sec.materials.length : 0);
          }, 0);
        }
      }

      setModalDetailData({
        about,
        tools,
        audience,
        totalVideos,
        totalSections,
      });
    } catch (e) {
      console.error("Gagal memuat detail overview kelas:", e);
    } finally {
      setLoadingModalDetail(false);
    }
  };

  const handleCloseDetailModal = () => {
    setSelectedModalCourse(null);
    setModalDetailData(null);
  };

  // Keyboard navigation & body scroll lock saat modal detail atau modal filter aktif
  useEffect(() => {
    if (selectedModalCourse || isFilterModalOpen) {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          if (isFilterModalOpen) {
            setIsFilterModalOpen(false);
          } else {
            handleCloseDetailModal();
          }
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = "unset";
      };
    }
  }, [selectedModalCourse, isFilterModalOpen]);

  return (
    <div className="p-6 md:p-10 min-h-screen w-full transition-all">
      {/* Greeting Section */}
      <div className="mb-8 bg-white dark:bg-[#111111] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          {isProfileLoading ? (
            <div className="animate-pulse h-8 bg-slate-200 dark:bg-slate-800 rounded w-48 mb-2"></div>
          ) : (
            <h2
              className={`text-2xl md:text-3xl font-extrabold text-slate-800 dark:text-white flex items-center gap-2 ${googleSansAlt.className}`}
            >
              Halo, {userName}! <span className="wave-animation">👋</span>
            </h2>
          )}
          <p className="text-slate-500 text-sm mt-1">
            Siap untuk mempelajari hal baru hari ini?
          </p>
        </div>
        <div className="hidden sm:flex items-center justify-center p-4 bg-[#00BCD4]/10 rounded-full text-[#00BCD4]">
          <span className="material-symbols-outlined text-3xl">school</span>
        </div>
      </div>

      {/* Header Area */}
      <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1
            className={`text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight ${googleSansAlt.className}`}
          >
            Eksplorasi Kelas
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            {searchQuery.trim()
              ? `Menemukan ${filteredCourses.length} kelas untuk pencarian "${searchQuery}".`
              : categoryFilter !== null || levelFilter || accessTypeFilter !== "all"
              ? `Menampilkan ${filteredCourses.length} kelas tersaring.`
              : `Temukan ${totalRecords > 0 ? totalRecords : courses.length} kelas terbaik untuk tingkatkan keahlianmu.`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchCourses(currentPage, levelFilter, categoryFilter)}
          disabled={loadingCourses}
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 active:scale-95 cursor-pointer disabled:opacity-50 self-start md:self-auto"
          title="Segarkan daftar kelas dan status kepemilikan terbaru"
        >
          <span className={`material-symbols-outlined text-base ${loadingCourses ? 'animate-spin text-[#00BCD4]' : ''}`}>
            refresh
          </span>
          <span>Segarkan Katalog</span>
        </button>
      </div>

      {/* Search & Filter Toolbar (Identik dengan academy.inovasia.co.id/learning-path) */}
      <div className="mb-5 flex items-center gap-3">
        {/* Search Input Bar */}
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xl pointer-events-none select-none">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kelas impianmu (judul, materi, topik, atau instruktur)..."
            className="w-full pl-11 pr-10 py-3.5 bg-white dark:bg-[#111111] border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#00BCD4] focus:border-transparent transition-all shadow-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-full transition-colors cursor-pointer"
              title="Hapus kata kunci pencarian"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          )}
        </div>

        {/* Tombol Filter */}
        <button
          type="button"
          onClick={() => setIsFilterModalOpen(true)}
          className={`flex-shrink-0 flex items-center justify-center gap-2 px-5 py-3.5 border rounded-2xl transition-all shadow-xs text-sm font-semibold cursor-pointer active:scale-95 ${
            activeFilterCount > 0
              ? "bg-[#00BCD4]/10 border-[#00BCD4] text-[#00BCD4] dark:bg-[#00BCD4]/20"
              : "bg-white dark:bg-[#111111] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#1a1a1a]"
          }`}
          title="Buka filter lanjutan (Level, Akses, Kategori)"
        >
          <span className="material-symbols-outlined text-xl">tune</span>
          <span className="hidden sm:inline">Filter</span>
          {activeFilterCount > 0 && (
            <span className="size-5 rounded-full bg-[#00BCD4] text-white text-[11px] font-bold flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Active Filter Chips Bar (Jika ada filter aktif atau pencarian) */}
      {(activeFilterCount > 0 || searchQuery.trim()) && (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 dark:text-slate-500 font-medium flex items-center gap-1 mr-1">
            <span className="material-symbols-outlined text-sm">filter_alt</span>
            Filter Aktif:
          </span>

          {searchQuery.trim() && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              <span>Cari: &ldquo;{searchQuery}&rdquo;</span>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="hover:text-red-500 cursor-pointer"
                title="Hapus filter pencarian"
              >
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
            </span>
          )}

          {levelFilter && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              <span>Level: {levelFilter}</span>
              <button
                type="button"
                onClick={() => setLevelFilter("")}
                className="hover:text-red-500 cursor-pointer"
                title="Hapus filter level"
              >
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
            </span>
          )}

          {accessTypeFilter !== "all" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              <span>
                Akses:{" "}
                {accessTypeFilter === "free"
                  ? "Gratis"
                  : accessTypeFilter === "paid"
                  ? "Berbayar"
                  : "Sudah Diikuti"}
              </span>
              <button
                type="button"
                onClick={() => setAccessTypeFilter("all")}
                className="hover:text-red-500 cursor-pointer"
                title="Hapus filter akses"
              >
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
            </span>
          )}

          {categoryFilter !== null && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              <span>
                Kategori:{" "}
                {categories.find((c) => c.category_id === categoryFilter)?.category_name ||
                  categoryFilter}
              </span>
              <button
                type="button"
                onClick={() => setCategoryFilter(null)}
                className="hover:text-red-500 cursor-pointer"
                title="Hapus filter kategori"
              >
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
            </span>
          )}

          <button
            type="button"
            onClick={resetAllFilters}
            className="text-red-500 hover:text-red-600 dark:hover:text-red-400 font-semibold underline cursor-pointer ml-1"
          >
            Hapus Semua
          </button>
        </div>
      )}

      {/* Category Filter Pills (YouTube & Airbnb Hybrid: Floating Chevrons + Edge Fade Masks + Mouse Drag) */}
      <div className="relative mb-6 -mx-1 px-1 group select-none">
        {/* Left Fade Gradient Mask & Floating Chevron */}
        <div
          className={`absolute left-0 top-0 bottom-2 z-10 w-16 bg-gradient-to-r from-slate-50 dark:from-[#0a0a0a] via-slate-50/90 dark:via-[#0a0a0a]/90 to-transparent pointer-events-none transition-opacity duration-300 flex items-center pl-1 ${
            canScrollLeft ? "opacity-100" : "opacity-0"
          }`}
        >
          <button
            type="button"
            onClick={() => handleScrollCategories("left")}
            disabled={!canScrollLeft}
            className="pointer-events-auto size-8 rounded-full bg-white dark:bg-[#161616] border border-slate-200 dark:border-slate-800 shadow-md text-slate-700 dark:text-slate-200 hover:text-[#00BCD4] dark:hover:text-[#00BCD4] hover:border-[#00BCD4]/40 dark:hover:border-[#00BCD4]/40 flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer disabled:pointer-events-none"
            title="Geser kategori ke kiri"
          >
            <span className="material-symbols-outlined text-lg">chevron_left</span>
          </button>
        </div>

        {/* Scrollable Pills Rail */}
        <div
          ref={categoryScrollRef}
          onMouseDown={handleCategoryMouseDown}
          onMouseLeave={handleCategoryMouseLeaveOrUp}
          onMouseUp={handleCategoryMouseLeaveOrUp}
          onMouseMove={handleCategoryMouseMove}
          className={`flex items-center gap-2 overflow-x-auto pb-2 scroll-smooth select-none [&::-webkit-scrollbar]:hidden ${
            isDraggingCategory ? "cursor-grabbing" : "cursor-grab"
          }`}
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {/* Tombol Semua Kelas */}
          <button
            type="button"
            data-active={categoryFilter === null ? "true" : "false"}
            onClick={() => {
              if (hasDraggedRef.current) return;
              setCategoryFilter(null);
              setCurrentPage(1);
            }}
            className={`flex-shrink-0 whitespace-nowrap px-5 py-2.5 rounded-full text-xs md:text-sm font-semibold transition-all duration-200 cursor-pointer active:scale-95 flex items-center gap-1.5 ${
              categoryFilter === null
                ? "bg-[#00BCD4] text-white shadow-md shadow-[#00BCD4]/30"
                : "bg-white dark:bg-[#111111] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-[#1a1a1a] hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">apps</span>
            <span>Semua Kelas</span>
          </button>

          {/* Skeleton Pills saat loading kategori */}
          {loadingCategories ? (
            Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex-shrink-0 h-9 w-28 md:w-36 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse"
              />
            ))
          ) : (
            sortedCategories.map((category) => {
              const isSelected = categoryFilter === category.category_id;
              const courseCount = courseCounts[category.category_id] || 0;

              return (
                <button
                  key={category.category_id}
                  type="button"
                  data-active={isSelected ? "true" : "false"}
                  onClick={() => {
                    if (hasDraggedRef.current) return;
                    setCategoryFilter(isSelected ? null : category.category_id);
                    setCurrentPage(1);
                  }}
                  className={`flex-shrink-0 whitespace-nowrap px-5 py-2.5 rounded-full text-xs md:text-sm font-semibold transition-all duration-200 cursor-pointer active:scale-95 flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-[#00BCD4] text-white shadow-md shadow-[#00BCD4]/30"
                      : "bg-white dark:bg-[#111111] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-[#1a1a1a] hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <span>{category.category_name}</span>
                  {courseCount > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                        isSelected
                          ? "bg-white/25 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {courseCount}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Right Fade Gradient Mask & Floating Chevron */}
        <div
          className={`absolute right-0 top-0 bottom-2 z-10 w-16 bg-gradient-to-l from-slate-50 dark:from-[#0a0a0a] via-slate-50/90 dark:via-[#0a0a0a]/90 to-transparent pointer-events-none transition-opacity duration-300 flex items-center justify-end pr-1 ${
            canScrollRight ? "opacity-100" : "opacity-0"
          }`}
        >
          <button
            type="button"
            onClick={() => handleScrollCategories("right")}
            disabled={!canScrollRight}
            className="pointer-events-auto size-8 rounded-full bg-white dark:bg-[#161616] border border-slate-200 dark:border-slate-800 shadow-md text-slate-700 dark:text-slate-200 hover:text-[#00BCD4] dark:hover:text-[#00BCD4] hover:border-[#00BCD4]/40 dark:hover:border-[#00BCD4]/40 flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer disabled:pointer-events-none"
            title="Geser kategori ke kanan"
          >
            <span className="material-symbols-outlined text-lg">chevron_right</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 p-4 rounded-xl mb-6 text-sm font-medium border border-red-100 dark:border-red-900/30">
          {error}
        </div>
      )}

      {/* Grid Kelas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6 mb-8">
        {loadingCourses ? (
          Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-slate-100 dark:bg-[#161616] rounded-2xl h-[520px] animate-pulse border border-slate-200 dark:border-slate-800"
            ></div>
          ))
        ) : filteredCourses.length > 0 ? (
          filteredCourses.map((course) => {
            const rawLevelId = course.level_id ?? course.level;
            const matchedLevel = levels.find(
              (l) => String(l.level_id) === String(rawLevelId),
            );
            const displayLevel =
              matchedLevel?.level_name ||
              course.level_name ||
              (typeof rawLevelId === "string" && isNaN(Number(rawLevelId))
                ? rawLevelId
                : null) ||
              "Beginner";

            const isEnrolled = allowedCourseIds.includes(course.course_id);
            const isInHouse = isCourseInHouseTraining(course);
            const isPaid = course.product_id !== null && course.product_id !== undefined && Number(course.product_id) > 0;
            const isFree = !isPaid && !isInHouse;

            return (
              <div
                key={course.course_id}
                className={`group bg-white dark:bg-[#111111] rounded-2xl border transition-all duration-300 flex flex-col h-[520px] overflow-hidden ${
                  isEnrolled
                    ? "border-slate-200 dark:border-slate-800 hover:border-[#00BCD4]/50 hover:shadow-xl hover:-translate-y-1 opacity-100"
                    : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md transition-all opacity-100"
                }`}
              >
                {/* Thumbnail Container */}
                <div
                  onClick={() => handleOpenDetailModal(course)}
                  className="relative w-full h-44 sm:h-48 shrink-0 bg-slate-100 dark:bg-slate-800 block overflow-hidden cursor-pointer group/thumb"
                  title={`Lihat overview detail kelas ${course.title}`}
                >
                  {course.thumbnail ? (
                    <Image
                      src={getThumbnailUrl(course.thumbnail)}
                      alt={course.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover group-hover/thumb:scale-105 transition-transform duration-500"
                      unoptimized
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-[#00BCD4]/10 to-[#00BCD4]/30 dark:from-cyan-900/40 dark:to-cyan-800/40 group-hover/thumb:scale-105 transition-transform duration-500">
                      <span
                        className={`text-4xl font-black text-[#00BCD4] dark:text-cyan-400 uppercase tracking-widest ${googleSansAlt.className}`}
                      >
                        {course.title
                          ? (course.title.split(" ").length > 1
                              ? course.title.split(" ")[0][0] +
                                course.title.split(" ")[1][0]
                              : course.title.substring(0, 2)
                            ).toUpperCase()
                          : "C"}
                      </span>
                    </div>
                  )}

                  {/* Badges Overlay */}
                  {isEnrolled ? (
                    <div className="absolute top-3 left-3 bg-emerald-600/90 backdrop-blur-sm text-white text-[10px] font-extrabold px-2 py-1 rounded-md shadow-sm flex items-center gap-1 z-10">
                      <span className="material-symbols-outlined text-[13px]">check_circle</span>
                      <span>Terdaftar</span>
                    </div>
                  ) : isFree ? (
                    <div className="absolute top-3 left-3 bg-emerald-600/90 backdrop-blur-sm text-white text-[10px] font-extrabold px-2 py-1 rounded-md shadow-sm flex items-center gap-1 z-10">
                      <span className="material-symbols-outlined text-[13px]">featured_play_list</span>
                      <span>Kelas Gratis</span>
                    </div>
                  ) : null}

                  <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1 shadow-sm">
                    {displayLevel}
                  </div>
                </div>

                {/* Card Body dengan Layout Fiks & Teratur */}
                <div className="p-5 flex flex-col flex-1 justify-between overflow-hidden">
                  <div
                    onClick={() => handleOpenDetailModal(course)}
                    className="block group/title cursor-pointer"
                    title={`Lihat overview detail kelas ${course.title}`}
                  >
                    <div className="mb-2 inline-block">
                      <span className="text-[9px] sm:text-[10px] font-bold text-[#00BCD4] bg-[#00BCD4]/10 px-2 py-0.5 rounded uppercase inline-block">
                        {course.category_name || "General"}
                      </span>
                    </div>
                    {/* Nama Kelas Tampil Utuh Tanpa Pemotongan/Ellipsis */}
                    <div className="min-h-[4.25rem] flex items-start">
                      <h3
                        className={`text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug group-hover/title:text-[#00BCD4] transition-colors ${googleSansAlt.className}`}
                      >
                        {course.title}
                      </h3>
                    </div>
                  </div>

                  {/* Section Bawah Terpaku (Pinned) Rata di Seluruh Kartu */}
                  <div className="mt-auto">
                    {(() => {
                      const rawInstructorPhoto = (course as any).photo || course.author_photo;
                      let instructorPhotoUrl = "";
                      if (rawInstructorPhoto && typeof rawInstructorPhoto === "string" && rawInstructorPhoto.trim()) {
                        const trimmed = rawInstructorPhoto.trim();
                        let fullUrl = trimmed;
                        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://") && !trimmed.startsWith("data:image")) {
                          fullUrl = `${getBaseUrl()}/photo/user/${trimmed}`;
                        }
                        if (fullUrl.includes(".katib.cloud")) {
                          instructorPhotoUrl = `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`;
                        } else {
                          instructorPhotoUrl = fullUrl;
                        }
                      }

                      const displayUrl = instructorPhotoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(course.author_name || "Instruktur")}&background=00BCD4&color=fff&bold=true`;

                      return (
                        <div className="flex items-center gap-2.5 mb-3">
                          <div className="relative w-7 h-7 rounded-full overflow-hidden shrink-0 bg-slate-200 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center">
                            <Image
                              src={displayUrl}
                              alt={course.author_name || "Instruktur"}
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider leading-none mb-0.5">
                              Instructor
                            </span>
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                              {course.author_name || "Anonymous"}
                            </span>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2.5">
                      <div className="flex flex-col">
                        {isPaid && (course.price > course.total_price || Number(course.discount_percent) > 0) && (
                          <div className="flex items-center gap-1.5 mb-0.5">
                            {course.price > course.total_price && (
                              <span className="text-xs text-slate-400 line-through">
                                {formatRupiah(course.price)}
                              </span>
                            )}
                            {Number(course.discount_percent) > 0 && (
                              <span className="text-[10px] font-extrabold text-red-500 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 px-1.5 py-0.2 rounded">
                                {Number(course.discount_percent) % 1 === 0
                                  ? Number(course.discount_percent)
                                  : Math.round(Number(course.discount_percent))}
                                % OFF
                              </span>
                            )}
                          </div>
                        )}
                        <span
                          className={`text-base sm:text-lg font-extrabold leading-tight ${isFree ? "text-emerald-500" : "text-slate-900 dark:text-white"}`}
                        >
                          {isFree
                            ? "GRATIS"
                            : formatRupiah(course.total_price || course.price)}
                        </span>
                      </div>

                      {/* Aksi Bertumpuk (Atas - Bawah) */}
                      <div className="flex flex-col gap-2">
                        {/* 1. Secondary Action: Lihat Detail Kelas (Atas) */}
                        <button
                          type="button"
                          onClick={() => handleOpenDetailModal(course)}
                          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-cyan-50/70 dark:hover:bg-cyan-950/40 hover:border-[#00BCD4]/50 dark:hover:border-[#00BCD4]/50 text-slate-700 dark:text-slate-200 hover:text-[#00BCD4] dark:hover:text-[#00BCD4] text-xs font-semibold transition-all shadow-2xs active:scale-[0.98] cursor-pointer group/detail"
                          title={`Lihat detail & overview kelas ${course.title}`}
                        >
                          <span className="material-symbols-outlined text-[17px] text-slate-400 dark:text-slate-500 group-hover/detail:text-[#00BCD4] transition-colors">
                            visibility
                          </span>
                          <span>Lihat Detail Kelas</span>
                        </button>

                        {/* 2. Primary Action CTA (Bawah) */}
                        {isEnrolled ? (
                          <Link
                            href={`/course/${course.course_id}`}
                            className="w-full bg-gradient-to-r from-[#00BCD4] to-cyan-500 hover:from-cyan-500 hover:to-cyan-600 text-white py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-cyan-500/20 active:scale-[0.98] transition-all cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[17px]">
                              play_circle
                            </span>
                            <span>Mulai Belajar</span>
                          </Link>
                        ) : isInHouse ? (
                          <button
                            type="button"
                            onClick={() => handleOpenInHouseModal(course)}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-[0.98] transition-all cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[17px]">
                              chat
                            </span>
                            <span>Tanya Admin via WA</span>
                          </button>
                        ) : isFree ? (
                          <button
                            type="button"
                            onClick={() => handleEnrollFreeCourse(course.course_id, course.title)}
                            disabled={enrollingCourseId === course.course_id}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-[0.98] transition-all cursor-pointer disabled:cursor-wait"
                          >
                            {enrollingCourseId === course.course_id ? (
                              <>
                                <span className="size-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                <span>Mendaftarkan...</span>
                              </>
                            ) : (
                              <>
                                <span className="material-symbols-outlined text-[17px]">
                                  add_circle
                                </span>
                                <span>Ambil Kelas Gratis</span>
                              </>
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEnrollPaidCourse(course)}
                            disabled={registeringPaidCourseId === course.course_id}
                            className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-600 dark:bg-white dark:hover:bg-slate-100 dark:disabled:bg-slate-400 text-white dark:text-slate-900 py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-[0.98] transition-all cursor-pointer disabled:cursor-wait"
                          >
                            {registeringPaidCourseId === course.course_id ? (
                              <>
                                <span className="size-3.5 border-2 border-white/30 dark:border-slate-900/30 border-t-white dark:border-t-slate-900 rounded-full animate-spin"></span>
                                <span>Memproses...</span>
                              </>
                            ) : (
                              <>
                                <span className="material-symbols-outlined text-[17px]">
                                  shopping_cart
                                </span>
                                <span>Daftar Kelas</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-16 text-center flex flex-col items-center justify-center bg-white dark:bg-[#111111] border border-slate-200 dark:border-slate-800 rounded-2xl p-8">
            <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-4">
              <span className="material-symbols-outlined text-3xl">
                {searchQuery.trim() ? "search_off" : "category"}
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-1">
              Tidak ada kelas ditemukan
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-4">
              {searchQuery.trim()
                ? `Tidak ada kelas yang cocok dengan kata kunci "${searchQuery}". Coba gunakan kata kunci lain atau reset filter.`
                : categoryFilter !== null || levelFilter || accessTypeFilter !== "all"
                ? "Belum ada kelas yang sesuai dengan kombinasi filter yang Anda pilih."
                : "Belum ada katalog kelas yang tersedia saat ini."}
            </p>
            {(searchQuery.trim() || categoryFilter !== null || levelFilter || accessTypeFilter !== "all") && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-4 py-2.5 rounded-xl bg-[#00BCD4] text-white text-xs font-bold shadow-md shadow-[#00BCD4]/20 hover:opacity-95 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">restart_alt</span>
                <span>Reset Semua Filter & Pencarian</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {!loadingCourses && totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-8">
          <button
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 disabled:opacity-50 flex items-center hover:bg-slate-50 dark:hover:bg-[#161616] text-slate-700 dark:text-slate-300 transition-colors"
          >
            <span className="material-symbols-outlined">chevron_left</span>
          </button>
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Halaman <span className="font-bold">{currentPage}</span> dari{" "}
            <span className="font-bold">{totalPages}</span>
          </span>
          <button
            onClick={() =>
              setCurrentPage((prev) => Math.min(prev + 1, totalPages))
            }
            disabled={currentPage === totalPages}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 disabled:opacity-50 flex items-center hover:bg-slate-50 dark:hover:bg-[#161616] text-slate-700 dark:text-slate-300 transition-colors"
          >
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
        </div>
      )}

      {/* Modal Popup: Overview & Detail Kelas */}
      {selectedModalCourse && (() => {
        const isEnrolled = allowedCourseIds.includes(Number(selectedModalCourse.course_id));
        const isFree = Number(selectedModalCourse.total_price || selectedModalCourse.price || 0) === 0;
        const isPaid = !isFree;

        const rawInstructorPhoto = (selectedModalCourse as any).photo || selectedModalCourse.author_photo;
        let instructorPhotoUrl = "";
        if (rawInstructorPhoto && typeof rawInstructorPhoto === "string" && rawInstructorPhoto.trim()) {
          const trimmed = rawInstructorPhoto.trim();
          let fullUrl = trimmed;
          if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://") && !trimmed.startsWith("data:image")) {
            fullUrl = `${getBaseUrl()}/photo/user/${trimmed}`;
          }
          if (fullUrl.includes(".katib.cloud")) {
            instructorPhotoUrl = `/api/proxy-image?url=${encodeURIComponent(fullUrl)}`;
          } else {
            instructorPhotoUrl = fullUrl;
          }
        }
        const displayInstructorAvatar =
          instructorPhotoUrl ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedModalCourse.author_name || "Instruktur")}&background=00BCD4&color=fff&bold=true`;

        const levelObj = levels.find((l) => String(l.level_id) === String(selectedModalCourse.level || selectedModalCourse.level_id));
        const displayLevel = levelObj?.level_name || (selectedModalCourse.level_name ? selectedModalCourse.level_name : "Semua Level");

        return (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={handleCloseDetailModal}
          >
            <div
              className="relative w-full max-w-2xl max-h-[90vh] bg-white dark:bg-[#151515] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 bg-white/90 dark:bg-[#151515]/90 backdrop-blur-md">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-bold text-[#00BCD4] bg-[#00BCD4]/10 px-2.5 py-1 rounded-full uppercase tracking-wider">
                    {selectedModalCourse.category_name || "General"}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
                    {displayLevel}
                  </span>
                  {isEnrolled && (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full flex items-center gap-1">
                      <span className="material-symbols-outlined text-[13px]">check_circle</span>
                      <span>Terdaftar</span>
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleCloseDetailModal}
                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  title="Tutup dialog"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              {/* Modal Body (Scrollable) */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
                {/* Banner Media */}
                <div className="relative w-full h-48 sm:h-56 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 shadow-inner">
                  {selectedModalCourse.thumbnail ? (
                    <Image
                      src={getThumbnailUrl(selectedModalCourse.thumbnail)}
                      alt={selectedModalCourse.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 600px"
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-[#00BCD4]/15 to-[#00BCD4]/35 dark:from-cyan-900/40 dark:to-cyan-800/40">
                      <span className={`text-5xl font-black text-[#00BCD4] dark:text-cyan-400 uppercase tracking-widest ${googleSansAlt.className}`}>
                        {selectedModalCourse.title.substring(0, 2).toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>

                {/* Title & Price */}
                <div className="flex flex-col gap-2">
                  <h2 className={`text-lg sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug ${googleSansAlt.className}`}>
                    {selectedModalCourse.title}
                  </h2>
                  <div className="flex items-center gap-2.5">
                    {isPaid && selectedModalCourse.price > selectedModalCourse.total_price && (
                      <span className="text-sm text-slate-400 line-through">
                        {formatRupiah(selectedModalCourse.price)}
                      </span>
                    )}
                    {isPaid && Number(selectedModalCourse.discount_percent) > 0 && (
                      <span className="text-xs font-extrabold text-red-500 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 px-2 py-0.5 rounded-md">
                        {Number(selectedModalCourse.discount_percent) % 1 === 0
                          ? Number(selectedModalCourse.discount_percent)
                          : Math.round(Number(selectedModalCourse.discount_percent))}
                        % OFF
                      </span>
                    )}
                    <span className={`text-xl sm:text-2xl font-extrabold ${isFree ? "text-emerald-500" : "text-slate-900 dark:text-white"}`}>
                      {isFree ? "GRATIS" : formatRupiah(selectedModalCourse.total_price || selectedModalCourse.price)}
                    </span>
                  </div>
                </div>

                {/* Instructor Profile */}
                <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                  <div className="relative w-11 h-11 rounded-full overflow-hidden shrink-0 bg-slate-200 dark:bg-slate-700 border border-slate-200 dark:border-slate-600">
                    <Image
                      src={displayInstructorAvatar}
                      alt={selectedModalCourse.author_name || "Instruktur"}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                      Instruktur Pengajar
                    </span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      {selectedModalCourse.author_name || "Instruktur NgodingAI"}
                    </span>
                  </div>
                </div>

                {/* Stats Badges (jika ada modul / video) */}
                {modalDetailData && ((modalDetailData.totalSections ?? 0) > 0 || (modalDetailData.totalVideos ?? 0) > 0) && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                      <span className="material-symbols-outlined text-[20px] text-[#00BCD4]">folder_open</span>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-slate-400 font-medium">Total Bab/Modul</span>
                        <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">{modalDetailData.totalSections} Bagian</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                      <span className="material-symbols-outlined text-[20px] text-emerald-500">video_library</span>
                      <div className="flex flex-col">
                        <span className="text-[10px] text-slate-400 font-medium">Materi Pembelajaran</span>
                        <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">{modalDetailData.totalVideos} Video / Artikel</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Course Overview / Description */}
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-[#00BCD4]">menu_book</span>
                    <span>Overview & Deskripsi Kelas</span>
                  </h3>
                  {loadingModalDetail ? (
                    <div className="space-y-2 py-3 animate-pulse">
                      <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-full"></div>
                      <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6"></div>
                      <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-4/6"></div>
                    </div>
                  ) : modalDetailData?.about ? (
                    <div
                      className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed space-y-2 break-words"
                      dangerouslySetInnerHTML={{
                        __html: modalDetailData.about.includes("<")
                          ? modalDetailData.about
                          : modalDetailData.about.replace(/\n/g, "<br />")
                      }}
                    />
                  ) : (
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 italic">
                      Informasi detail silabus dan overview materi dapat dipelajari secara lengkap di dalam kelas setelah pendaftaran.
                    </p>
                  )}
                </div>

                {/* Tools & Tech Stack */}
                {modalDetailData?.tools && modalDetailData.tools.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 uppercase tracking-wider">
                      <span className="material-symbols-outlined text-[16px] text-[#00BCD4]">build</span>
                      <span>Tools & Teknologi</span>
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {modalDetailData.tools.map((tool, idx) => (
                        <span
                          key={idx}
                          className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Target Audience */}
                {modalDetailData?.audience && modalDetailData.audience.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 uppercase tracking-wider">
                      <span className="material-symbols-outlined text-[16px] text-emerald-500">groups</span>
                      <span>Siapa yang Cocok Mengikuti Kelas Ini?</span>
                    </h3>
                    <ul className="space-y-1.5">
                      {modalDetailData.audience.map((aud, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <span className="material-symbols-outlined text-[16px] text-emerald-500 shrink-0">check_circle</span>
                          <span>{aud}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Modal Sticky Footer */}
              <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/90 dark:bg-[#151515]/90 backdrop-blur-md flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleCloseDetailModal}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm transition-all active:scale-95 cursor-pointer"
                >
                  Tutup
                </button>

                {/* Action CTA inside modal */}
                {isEnrolled ? (
                  <Link
                    href={`/course/${selectedModalCourse.course_id}`}
                    className="w-full sm:w-auto bg-gradient-to-r from-[#00BCD4] to-cyan-500 hover:from-cyan-500 hover:to-cyan-600 text-white py-2.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-cyan-500/20 active:scale-95 transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">play_circle</span>
                    <span>Mulai Belajar Sekarang</span>
                  </Link>
                ) : isCourseInHouseTraining(selectedModalCourse) ? (
                  <button
                    type="button"
                    onClick={() => {
                      const targetCourse = selectedModalCourse;
                      handleCloseDetailModal();
                      handleOpenInHouseModal(targetCourse);
                    }}
                    className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">chat</span>
                    <span>Tanya Admin via WA</span>
                  </button>
                ) : isFree ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleEnrollFreeCourse(selectedModalCourse.course_id, selectedModalCourse.title);
                      handleCloseDetailModal();
                    }}
                    disabled={enrollingCourseId === selectedModalCourse.course_id}
                    className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white py-2.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer disabled:cursor-wait"
                  >
                    <span className="material-symbols-outlined text-[18px]">add_circle</span>
                    <span>Ambil Kelas Gratis</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      handleEnrollPaidCourse(selectedModalCourse);
                      handleCloseDetailModal();
                    }}
                    disabled={registeringPaidCourseId === selectedModalCourse.course_id}
                    className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 disabled:bg-slate-600 dark:bg-white dark:hover:bg-slate-100 dark:disabled:bg-slate-400 text-white dark:text-slate-900 py-2.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all cursor-pointer disabled:cursor-wait"
                  >
                    <span className="material-symbols-outlined text-[18px]">shopping_cart</span>
                    <span>Daftar Kelas ({formatRupiah(selectedModalCourse.total_price || selectedModalCourse.price)})</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal Filter Lanjutan (Popup Dialog Filter) */}
      {isFilterModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setIsFilterModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#111111] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 md:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-[#00BCD4]/10 text-[#00BCD4] flex items-center justify-center">
                  <span className="material-symbols-outlined text-xl">tune</span>
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Filter Kelas
                  </h3>
                  <p className="text-xs text-slate-500">Sesuaikan kriteria pencarian katalog kelas</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFilterModalOpen(false)}
                className="size-8 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Tutup filter"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            {/* Modal Body / Filter Options */}
            <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-6">
              {/* Filter 1: Tingkat Kesulitan / Level */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                  Tingkat Kesulitan
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: "", name: "Semua Level" },
                    { id: "Beginner", name: "Beginner" },
                    { id: "Intermediate", name: "Intermediate" },
                    { id: "Advanced", name: "Advanced" },
                  ].map((lvl) => {
                    const isSelected = levelFilter.toLowerCase() === lvl.id.toLowerCase();
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setLevelFilter(lvl.id)}
                        className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all text-center cursor-pointer ${
                          isSelected
                            ? "bg-[#00BCD4] text-white border-[#00BCD4] shadow-xs"
                            : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                        }`}
                      >
                        {lvl.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filter 2: Tipe Akses Kelas */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                  Tipe Akses
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: "all", name: "Semua", icon: "apps" },
                    { id: "free", name: "Gratis", icon: "redeem" },
                    { id: "paid", name: "Berbayar", icon: "payments" },
                    { id: "enrolled", name: "Diambil", icon: "task_alt" },
                  ].map((typ) => {
                    const isSelected = accessTypeFilter === typ.id;
                    return (
                      <button
                        key={typ.id}
                        type="button"
                        onClick={() => setAccessTypeFilter(typ.id as any)}
                        className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          isSelected
                            ? "bg-[#00BCD4] text-white border-[#00BCD4] shadow-xs"
                            : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[15px]">{typ.icon}</span>
                        <span>{typ.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filter 3: Kategori Kursus */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Kategori Kursus
                  </label>
                  {categoryFilter !== null && (
                    <button
                      type="button"
                      onClick={() => setCategoryFilter(null)}
                      className="text-[11px] font-semibold text-[#00BCD4] hover:underline cursor-pointer"
                    >
                      Reset Kategori
                    </button>
                  )}
                </div>
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter(null)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                      categoryFilter === null
                        ? "bg-[#00BCD4]/10 border-[#00BCD4] text-[#00BCD4] font-bold"
                        : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    <span>Semua Kategori</span>
                    {categoryFilter === null && (
                      <span className="material-symbols-outlined text-base">check</span>
                    )}
                  </button>
                  {sortedCategories.map((cat) => {
                    const isSelected = categoryFilter === cat.category_id;
                    const count = courseCounts[cat.category_id] || 0;
                    return (
                      <button
                        key={cat.category_id}
                        type="button"
                        onClick={() => setCategoryFilter(isSelected ? null : cat.category_id)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#00BCD4]/10 border-[#00BCD4] text-[#00BCD4] font-bold"
                            : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100"
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="truncate">{cat.category_name}</span>
                          {count > 0 && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-700 font-bold">
                              {count}
                            </span>
                          )}
                        </div>
                        {isSelected && (
                          <span className="material-symbols-outlined text-base">check</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 md:p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-red-500 transition-colors cursor-pointer"
              >
                Reset Semua
              </button>
              <button
                type="button"
                onClick={() => setIsFilterModalOpen(false)}
                className="px-6 py-2.5 rounded-xl bg-[#00BCD4] hover:bg-[#00BCD4]/90 text-white font-bold text-xs shadow-md shadow-[#00BCD4]/25 transition-all cursor-pointer active:scale-95"
              >
                Tampilkan {filteredCourses.length} Kelas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tanya Admin via WA (In-House Training) */}
      {inHouseModalCourse && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => !isSubmittingInHouse && setInHouseModalCourse(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#151515] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">chat</span>
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    In-House Training
                  </span>
                  <h3 className={`text-base font-bold text-slate-900 dark:text-white ${googleSansAlt.className}`}>
                    Tanya Admin via WhatsApp
                  </h3>
                </div>
              </div>
              <button
                type="button"
                disabled={isSubmittingInHouse}
                onClick={() => setInHouseModalCourse(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Tutup"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSubmitInHouseWa} className="p-5 sm:p-6 space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Program yang Ditanyakan
                </p>
                <p className="text-sm font-bold text-slate-800 dark:text-white leading-snug">
                  {inHouseModalCourse.title}
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="in-house-question"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Pertanyaan Anda <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="in-house-question"
                  rows={4}
                  required
                  value={inHouseQuestion}
                  onChange={(e) => setInHouseQuestion(e.target.value)}
                  placeholder="Contoh: Halo Admin, kami ingin menanyakan jadwal, silabus custom, dan penawaran harga untuk tim kami (15 orang)."
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all resize-none"
                />
                <p className="text-[11px] text-slate-400">
                  Data kontak Anda otomatis diambil dari sesi login aktif tanpa perlu mengisi form ulang.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isSubmittingInHouse}
                  onClick={() => setInHouseModalCourse(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingInHouse || inHouseQuestion.trim().length < 5}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  {isSubmittingInHouse ? (
                    <>
                      <span className="size-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Menghubungkan...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[16px]">send</span>
                      <span>Kirim & Chat Admin via WA</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}