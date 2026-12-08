import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { SESSION_DURATION_DAYS, setSessionExpiry } from '@/lib/auth';
import { getApiBaseUrl } from '@/lib/api';

export const useAuthLogic = () => {
  const router = useRouter();

  const [loginState, setLoginState] = useState<'phone' | 'otp'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // --- HELPER: FORMAT NOMOR HP ---
  const formatPhoneNumber = (raw: string) => {
    let clean = raw.replace(/\D/g, ''); 
    if (clean.startsWith('62')) {
      clean = '0' + clean.substring(2);
    } else if (!clean.startsWith('0')) {
      clean = '0' + clean;
    }
    return clean;
  };

  // --- HELPER: AMAN URL & VALIDASI ENV ---
  const getApiConfig = () => {
    const baseUrl = getApiBaseUrl();
    const ownerId = process.env.NEXT_PUBLIC_OWNER_ID || "4409";

    return {
      baseUrl: baseUrl.replace(/\/+$/, ''),
      ownerId: ownerId
    };
  };

  // --- 1. API: REQUEST OTP ---
  const handleCheckPhone = async () => {
    setErrorMessage('');
    
    if (phoneNumber.length < 9) {
      setErrorMessage('Nomor WhatsApp terlalu pendek');
      return;
    }

    setIsLoading(true);

    try {
      const cleanPhone = formatPhoneNumber(phoneNumber);


      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 
          'Accept': 'application/json',
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({
          action: 'request_otp',
          phone: cleanPhone,
        }),
      });
      
      let responseJson;
      try {
        responseJson = await response.json();
      } catch (parseError) {
        throw new Error(`Server tidak merespons JSON valid (Status: ${response.status})`);
      }

      if (!response.ok) {
        throw new Error(responseJson?.message || 'Gagal mengirim OTP. Nomor tidak ditemukan.');
      }

      if (responseJson?.data?.status === 'success' || response.status === 201 || response.status === 200) {

        setLoginState('otp');
      } else {
        throw new Error('Gagal mengirim OTP. Pastikan nomor terdaftar.');
      }

    } catch (error: any) {
      console.error('❌ Error Request OTP:', error);
      if (error.message === 'Failed to fetch') {
        setErrorMessage('Terjadi masalah koneksi atau blokade CORS dari server.');
      } else {
        setErrorMessage(error.message || 'Terjadi kesalahan koneksi server.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // --- 2. API: VERIFY OTP ---
  const handleVerifyLogin = async () => {
    const otpCode = otpValues.join('');
    
    if (otpCode.length < 6) {
      setErrorMessage('Harap masukkan 6 digit kode OTP');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const cleanPhone = formatPhoneNumber(phoneNumber);


      const payload = {
        action: 'verify_otp',
        phone: cleanPhone, 
        otp: otpCode 
      };

      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 
          'Accept': 'application/json',
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify(payload),
      });

      let data;
      try {
        data = await response.json();
      } catch (e) {
        throw new Error(`Gagal membaca respons server (Status: ${response.status})`);
      }

      if (!response.ok) {
        throw new Error(data?.message || 'Kode OTP salah atau kedaluwarsa.');
      }



      if (typeof window !== 'undefined') {
        // Normalisasi struktur respon Katib
        const userProfileToSave = data.data || data.user || data; 
        
        // Simpan profil lengkap
        localStorage.setItem('user_profile', JSON.stringify(userProfileToSave));

        // ✨ UPDATE: Simpan batas kedaluwarsa sesi (Otomatis 6 Jam)
        setSessionExpiry();

        // Ekstrak dan simpan daftar ID course yang diizinkan secara eksplisit
        const allowedCourses = userProfileToSave.course_ids || [];
        localStorage.setItem('allowed_courses', JSON.stringify(allowedCourses));

        // Trigger event agar modul notifikasi dan navbar langsung sinkron membaca notif sesi baru
        window.dispatchEvent(new CustomEvent('ngodingai_profile_updated'));
        window.dispatchEvent(new CustomEvent('ngodingai_session_ready', { detail: userProfileToSave }));
      }

      const activeUserId =
        data?.customer_id ||
        data?.data?.customer_id ||
        data?.data?.id ||
        data?.data?.user_id ||
        data?.user?.customer_id ||
        data?.user?.id ||
        data?.id ||
        'session_active';
      const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';

      // ✨ UPDATE: Cookies sesi kedaluwarsa otomatis setelah 6 Jam (SESSION_DURATION_DAYS = 6/24 = 0.25 hari)
      Cookies.set('auth_session', activeUserId.toString(), { 
          expires: SESSION_DURATION_DAYS, path: '/', secure: isHttps, sameSite: 'lax' 
      });
      Cookies.set('token', activeUserId.toString(), { 
          expires: SESSION_DURATION_DAYS, path: '/', secure: isHttps, sameSite: 'lax'
      });
      const realServiceToken = process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || 'DpacnJf3uEQeM7HN';
      Cookies.set('api_token', realServiceToken, { 
          expires: SESSION_DURATION_DAYS, path: '/', secure: isHttps, sameSite: 'lax' 
      });
      
      window.location.href = '/home'; 

    } catch (error: any) {
      console.error('❌ Error Verify OTP:', error);
      setErrorMessage(error.message || 'Verifikasi gagal. Silakan coba lagi.');
      setOtpValues(['', '', '', '', '', '']); 
      document.getElementById('otp-0')?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  // --- HELPER UI ---
  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otpValues];
    newOtp[index] = value.substring(value.length - 1);
    setOtpValues(newOtp);
    if (value && index < 5) document.getElementById(`otp-${index + 1}`)?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6);
    if (!/^\d+$/.test(pastedData)) return;
    const newOtp = [...otpValues];
    pastedData.split('').forEach((char, i) => { if (i < 6) newOtp[i] = char; });
    setOtpValues(newOtp);
    const nextIndex = Math.min(pastedData.length, 5);
    document.getElementById(`otp-${nextIndex}`)?.focus();
  };

  const resetLogin = () => {
    setLoginState('phone');
    setErrorMessage('');
    setOtpValues(['', '', '', '', '', '']);
  };

  return {
    loginState, phoneNumber, otpValues, isLoading, errorMessage,
    setPhoneNumber, handleCheckPhone, handleVerifyLogin,
    handleOtpChange, handleOtpKeyDown, handleOtpPaste, resetLogin
  };
};