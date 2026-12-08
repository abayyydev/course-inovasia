import { NextResponse, type NextRequest } from 'next/server';

const AUTH_COOKIE_NAME = 'auth_session';
const SESSION_EXPIRES_COOKIE = 'session_expires_at';

// Daftarkan seluruh rute halaman siswa yang harus diproteksi
const protectedRoutes = [
  '/home',
  '/my-class',
  '/profile',
  '/course',
];

// Rute autentikasi publik (jika sudah login, redirect ke /home)
const authRoutes = [
  '/',
];

function isProtectedPath(pathname: string) {
  return protectedRoutes.some((route) => {
    return pathname === route || pathname.startsWith(`${route}/`);
  });
}

function isAuthPath(pathname: string) {
  return authRoutes.includes(pathname);
}

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const sessionToken =
    request.cookies.get(AUTH_COOKIE_NAME)?.value ||
    request.cookies.get('token')?.value;

  const sessionExpiresAtStr = request.cookies.get(SESSION_EXPIRES_COOKIE)?.value;
  const sessionExpiresAt = sessionExpiresAtStr ? parseInt(sessionExpiresAtStr, 10) : null;

  // Sesi dianggap kedaluwarsa jika:
  // 1. Tidak memiliki timestamp kedaluwarsa (misal sesi legacy 7 hari sebelum aturan 6 jam)
  // 2. Timestamp kedaluwarsa bukan angka yang valid
  // 3. Waktu saat ini telah melampaui timestamp kedaluwarsa 6 jam
  const isSessionExpired = !sessionExpiresAt || isNaN(sessionExpiresAt) || Date.now() > sessionExpiresAt;

  const protectedPath = isProtectedPath(pathname);
  const authPath = isAuthPath(pathname);

  // 1. Jika mencoba akses rute terproteksi tanpa sesi ATAU sesi telah kedaluwarsa -> lempar ke login (/)
  if (protectedPath && (!sessionToken || isSessionExpired)) {
    const loginUrl = new URL('/', request.url);
    loginUrl.searchParams.set('reason', 'session_expired');
    const response = NextResponse.redirect(loginUrl);

    // Sapu bersih seluruh cookies otentikasi di header respons
    response.cookies.delete(AUTH_COOKIE_NAME);
    response.cookies.delete('token');
    response.cookies.delete('api_token');
    response.cookies.delete(SESSION_EXPIRES_COOKIE);

    // Header anti-cache ketat agar browser tidak memuat halaman dari BFCache saat tombol Back ditekan
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    return response;
  }

  // 2. Jika membuka halaman login (/) tapi memiliki sesi aktif yang valid (belum expired) -> lempar ke /home
  if (authPath && sessionToken && !isSessionExpired) {
    return NextResponse.redirect(new URL('/home', request.url));
  }

  const response = NextResponse.next();

  // Khusus rute terproteksi, tambahkan header no-store untuk mencegah browser menyimpan snapshot DOM
  if (protectedPath) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
  }

  return response;
}

// Cekal semua akses kecuali file statis (gambar, favicon, css, api internal)
export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|assets|favicon.ico).*)',
  ],
};
