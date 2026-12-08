import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { destroySessionAndCache } from '@/lib/auth';
import { getApiBaseUrl } from '@/lib/api';

export interface UserData {
  customer_id: number | string;
  owner_id?: number | string;
  nama?: string;
  nama_belakang?: string;
  email?: string;
  phone?: string;
  tanggal_lahir?: string;
  alamat?: string;
  region_id?: number;
  region_name?: string;
  nik?: string | number | null;
  kategori_id?: number | null;
  role?: string;
  photo?: string;
  kelurahan?: string;
  kecamatan?: string;
  kota?: string;
  provinsi?: string;
  kode_pos?: string;
  name?: string;
  pekerjaan?: string; // ✨ DITAMBAHKAN
  institusi?: string; // ✨ DITAMBAHKAN
  [key: string]: any;
}

const safeJsonParse = (str: string | null) => {
  if (!str) return {};
  try {
    return JSON.parse(str);
  } catch (e) {
    console.error("Gagal membaca LocalStorage (Corrupted JSON). Resetting...");
    return {};
  }
};

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

const broadcastProfileUpdate = (fullDataPayload?: any) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ngodingai_profile_updated', { detail: fullDataPayload }));
  }
};

// ============================================================================
// ✨ REM CAKRAM GLOBAL (Global Cache) ✨
// ============================================================================
let globalProfileSyncDone = false;
let globalCachedUser: UserData | null = null;

export const useProfileLogic = () => {
  const router = useRouter();

  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  const [isEditing, setIsEditing] = useState(false);
  const [regionOptions, setRegionOptions] = useState<any[]>([]);
  const [isSearchingRegion, setIsSearchingRegion] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const syncProfileWithServer = async (customerId: string | number, fallbackData?: any, forceSync: boolean = false) => {
    try {
      if (globalProfileSyncDone && globalCachedUser && !forceSync) {
        setUser(globalCachedUser);
        setLoading(false);
        return;
      }

      const response = await fetch(`/api/profile/get-detail?id=${customerId}&t=${Date.now()}`);
      const result = await response.json();
      const serverData = result.detail;

      const currentSessionString = localStorage.getItem('user_profile');
      const currentSession = currentSessionString ? JSON.parse(currentSessionString) : {};

      if (serverData && (serverData.nama || serverData.customer_id)) {
        const localPhoto = currentSession.photo || '';
        const isLocalBase64 = localPhoto.startsWith('data:image');

        // ✨ CEGATAN BARU: Format URL jika balasan API cuma nama file
        let fetchedPhoto = serverData.photo || '';
        if (fetchedPhoto && !fetchedPhoto.startsWith('http') && !fetchedPhoto.startsWith('data:image')) {
          // Sesuaikan domain dev Anda di bawah ini
          fetchedPhoto = `${getApiBaseUrl()}/photo/customer/${fetchedPhoto}`;
        }

        // Gunakan fetchedPhoto yang sudah diformat
        const finalSyncPhoto = isLocalBase64 ? localPhoto : (fetchedPhoto || localPhoto);

        const finalUserData = {
          ...serverData,
          photo: finalSyncPhoto,
          phone: serverData.phone || fallbackData?.phone || currentSession.phone || '',
          email: serverData.email || fallbackData?.email || currentSession.email || ''
        };

        setUser(finalUserData as UserData);

        globalCachedUser = finalUserData;
        globalProfileSyncDone = true;

        const combinedName = `${serverData.nama || ''} ${serverData.nama_belakang || ''}`.trim();
        const cleanSidebarSession = {
          token: currentSession.token,
          customer_id: serverData.customer_id,
          name: combinedName || currentSession.name,
          photo: finalSyncPhoto,
        };

        // Pencegahan Error Quota Exceeded
        try {
          localStorage.setItem('user_profile', JSON.stringify(cleanSidebarSession));
        } catch (e) {
          console.warn("Storage penuh saat sinkronisasi!");
        }

        broadcastProfileUpdate(finalUserData);

      } else {
        console.warn("API Get Detail mengembalikan null/404 (Ini Wajar Untuk User Baru):", result.message);

        if (fallbackData) {
          let namaDepan = fallbackData.nama || fallbackData.name || '';
          let namaBelakang = fallbackData.nama_belakang || fallbackData.last_name || '';

          if (!fallbackData.nama && fallbackData.name) {
            const nameParts = fallbackData.name.trim().split(' ');
            namaDepan = nameParts[0] || '';
            namaBelakang = nameParts.slice(1).join(' ') || '';
          }

          const convertedFallback = {
            ...fallbackData,
            nama: namaDepan,
            nama_belakang: namaBelakang,
            phone: fallbackData.phone || currentSession.phone || '',
            email: fallbackData.email || currentSession.email || '',
            tanggal_lahir: fallbackData.tanggal_lahir || fallbackData.birth || '',
            alamat: fallbackData.alamat || fallbackData.address || '',
            photo: fallbackData.photo || currentSession.photo || ''
          };

          setUser(convertedFallback as UserData);
          globalCachedUser = convertedFallback;
          globalProfileSyncDone = true;
          broadcastProfileUpdate(convertedFallback);
        } else {
          handleLogout();
        }
      }
    } catch (error) {
      console.error("Gagal sinkronisasi:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initProfile = () => {
      try {
        const storedProfile = localStorage.getItem('user_profile');
        if (storedProfile) {
          const parsedData = JSON.parse(storedProfile);
          if (parsedData.customer_id) {
            syncProfileWithServer(parsedData.customer_id, parsedData);
          } else {
            destroySessionAndCache();
            window.location.replace('/');
          }
        } else {
          destroySessionAndCache();
            window.location.replace('/');
        }
      } catch (error) {
        destroySessionAndCache();
            window.location.replace('/');
      }
    };
    initProfile();

    const handleGlobalUpdate = (event: any) => {
      if (event.detail) {
        setUser(prev => prev ? { ...prev, ...event.detail } : event.detail);
        globalCachedUser = { ...globalCachedUser, ...event.detail } as UserData;
      }
      const freshData = localStorage.getItem('user_profile');
      if (freshData) {
        const parsed = JSON.parse(freshData);
        setUser(prev => prev ? { ...prev, name: parsed.name, photo: parsed.photo } as UserData : null);
      }
    };

    window.addEventListener('ngodingai_profile_updated', handleGlobalUpdate);
    return () => window.removeEventListener('ngodingai_profile_updated', handleGlobalUpdate);
  }, [router]);

  const handleLogout = () => {
    globalProfileSyncDone = false;
    globalCachedUser = null;
    destroySessionAndCache();
    window.location.replace('/');
  };

  const searchRegion = async (keyword: string) => {
    setIsSearchingRegion(true);
    try {
      const response = await fetch(`/api/region?keyword=${encodeURIComponent(keyword)}`);
      const result = await response.json();
      if (Array.isArray(result)) setRegionOptions(result);
      else if (result?.tableData && Array.isArray(result.tableData)) setRegionOptions(result.tableData);
      else if (result?.data && Array.isArray(result.data)) setRegionOptions(result.data);
      else setRegionOptions([]);
    } catch (error) {
      setRegionOptions([]);
    } finally {
      setIsSearchingRegion(false);
    }
  };

  const updateProfile = async (formData: Partial<UserData>) => {
    const updatedUser = { ...user, ...formData };
    setUser(updatedUser as UserData);

    const currentSessionString = localStorage.getItem('user_profile');
    let currentSession = currentSessionString ? JSON.parse(currentSessionString) : {};
    const combinedName = `${formData.nama || ''} ${formData.nama_belakang || ''}`.trim();

    const updatedSession = {
      ...currentSession,
      ...updatedUser,
      name: combinedName || currentSession.name,
      photo: currentSession.photo || formData.photo
    };

    try {
      localStorage.setItem('user_profile', JSON.stringify(updatedSession));
    } catch (e) {
      console.warn("Storage penuh saat update profil.");
    }

    broadcastProfileUpdate(updatedUser);

    // ✨ FIX TUGAS 11: Pastikan Pekerjaan & Institusi terkirim ke route internal
    const payloadToBackend = {
      customer_id: formData.customer_id,
      owner_id: formData.owner_id,
      phone: formData.phone || '',
      nama: formData.nama || '',
      nama_belakang: formData.nama_belakang || '',
      email: formData.email || '',
      tanggal_lahir: formData.tanggal_lahir || '',
      alamat: formData.alamat || '',
      region_id: formData.region_id,
      nik: formData.nik || null,
      kategori_id: formData.kategori_id || null,
      pekerjaan: formData.pekerjaan || '', // ✨ Ditambahkan
      institusi: formData.institusi || '', // ✨ Ditambahkan
    };

    const response = await fetch('/api/profile/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payloadToBackend),
    });

    if (!response.ok) {
      throw new Error("Gagal menyimpan data ke server database.");
    }

    setTimeout(() => {
      if (formData.customer_id) syncProfileWithServer(formData.customer_id, formData, true);
    }, 1500);

    return true;
  };

  const uploadPhoto = async (file: File) => {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    if (!validTypes.includes(file.type)) throw new Error("Format tidak valid. Gunakan JPG/PNG.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Maksimal ukuran foto adalah 5MB.");
    if (!user || !user.customer_id) throw new Error("Sesi pengguna tidak ditemukan.");

    setIsUploadingPhoto(true);
    try {
      // 1. Dapatkan Base64 HANYA untuk UI (Optimistic Update)
      const base64LocalImage = await fileToBase64(file);
      const updatedUser = { ...user, photo: base64LocalImage };

      setUser(updatedUser as UserData);
      broadcastProfileUpdate(updatedUser);
      // ^^^ Sidebar & Profile akan langsung terupdate dengan base64 dari RAM, tanpa menyentuh Storage.

      // 2. Upload ke Backend
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(`/api/profile/upload-photo?id=${user.customer_id}`, {
        method: 'POST', body: formData,
      });

      if (!response.ok) throw new Error("Gagal mengunggah foto ke server backend.");

      // 3. (Opsional tapi disarankan)
      // Idealnya, API upload-photo mereturn URL gambar baru. 
      // Jika ya, langsung panggil sync tanpa setTimeout.
      // const resData = await response.json();
      // syncProfileWithServer(user.customer_id as string, { ...updatedUser, photo: resData.url }, true);

      // Jika API tidak mereturn URL, pertahankan Timeout namun naikkan durasinya sedikit untuk server lambat
      setTimeout(() => {
        syncProfileWithServer(user.customer_id as string, updatedUser, true);
      }, 2000);

      return true;
    } catch (error: any) {
      throw error;
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  return {
    user, setUser, loading, handleLogout,
    isEditing, setIsEditing, updateProfile,
    regionOptions, isSearchingRegion, searchRegion,
    uploadPhoto, isUploadingPhoto
  };
};