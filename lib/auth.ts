import Cookies from 'js-cookie';

export const AUTH_COOKIE_NAME = 'auth_session';
export const SESSION_EXPIRES_AT_COOKIE = 'session_expires_at';
export const SESSION_EXPIRES_AT_KEY = 'session_expires_at';

// ✨ Konstanta Durasi Sesi 6 Jam
export const SESSION_DURATION_HOURS = 6;
export const SESSION_DURATION_DAYS = SESSION_DURATION_HOURS / 24; // 0.25 hari = 6 jam
export const SESSION_DURATION_MS = SESSION_DURATION_HOURS * 60 * 60 * 1000; // 21.600.000 ms

/**
 * Menyimpan batas kedaluwarsa sesi 6 jam ke LocalStorage dan Cookies
 */
export const setSessionExpiry = () => {
  if (typeof window !== 'undefined') {
    const expiresAt = Date.now() + SESSION_DURATION_MS;
    localStorage.setItem(SESSION_EXPIRES_AT_KEY, String(expiresAt));
    const isHttps = window.location.protocol === 'https:';
    Cookies.set(SESSION_EXPIRES_AT_COOKIE, String(expiresAt), {
      expires: SESSION_DURATION_DAYS,
      path: '/',
      secure: isHttps,
      sameSite: 'lax',
    });
  }
};

/**
 * Memeriksa apakah sesi telah melampaui batas waktu 6 jam
 */
export const isSessionExpired = (): boolean => {
  if (typeof window === 'undefined') return false;

  // Baca dari LocalStorage atau Cookies
  const localExpiresStr = localStorage.getItem(SESSION_EXPIRES_AT_KEY);
  const cookieExpiresStr = Cookies.get(SESSION_EXPIRES_AT_COOKIE);
  const expiresStr = localExpiresStr || cookieExpiresStr;

  // Bila tidak ada timestamp kedaluwarsa sama sekali (sesi lama tanpa batas waktu) -> wajib kedaluwarsa
  if (!expiresStr) {
    return true;
  }

  const expiresAt = parseInt(expiresStr, 10);
  if (isNaN(expiresAt)) return true;

  return Date.now() > expiresAt;
};

/**
 * Membersihkan seluruh sesi otentikasi, token, cache, dan data lokal pengguna secara menyeluruh.
 */
export const destroySessionAndCache = () => {
  // 1. Hapus semua Cookies otentikasi dengan path root wajib agar terhapus tuntas
  Cookies.remove('auth_session', { path: '/' });
  Cookies.remove('token', { path: '/' });
  Cookies.remove('api_token', { path: '/' });
  Cookies.remove(SESSION_EXPIRES_AT_COOKIE, { path: '/' });

  // 2. Bersihkan seluruh LocalStorage dan SessionStorage
  if (typeof window !== 'undefined') {
    localStorage.removeItem(SESSION_EXPIRES_AT_KEY);
    localStorage.removeItem('user_profile');
    localStorage.removeItem('allowed_courses');

    // Bersihkan key progress atau cache dinamis pengguna
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.startsWith('course_progress_') ||
          key.startsWith('course_action_') ||
          key.startsWith('quiz_draft_') ||
          key.startsWith('db_') ||
          key.startsWith('lms_cache_'))
      ) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));

    // Bersihkan session storage
    sessionStorage.clear();
  }
};

/**
 * Memeriksa ketersediaan sesi aktif baik di cookies maupun local storage serta validasi batas 6 jam
 */
export const hasActiveSession = (): boolean => {
  if (typeof window === 'undefined') return false;
  const sessionToken = Cookies.get('auth_session') || Cookies.get('token');
  const userProfile = localStorage.getItem('user_profile');

  // Bila token cookie atau data user_profile tidak tersedia -> sesi tidak aktif
  if (!sessionToken || !userProfile) {
    return false;
  }

  // Bila waktu sesi 6 jam telah terlewati atau tidak valid -> sesi kedaluwarsa
  if (isSessionExpired()) {
    return false;
  }

  return true;
};
