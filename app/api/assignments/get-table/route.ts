import { NextResponse } from 'next/server';
import {
  getAssignmentBackendBaseUrl,
  getAssignmentServiceToken,
  getAuthenticatedStudentSession,
} from '@/lib/assignment-security';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

if (process.env.NODE_ENV === 'development') {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

const noStoreHeaders = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  'Pragma': 'no-cache',
  'Expires': '0',
};

export async function GET(request: Request) {
  try {
    const session = await getAuthenticatedStudentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Sesi tidak valid atau telah berakhir. Silakan login kembali.' },
        { status: 401, headers: noStoreHeaders }
      );
    }

    const { searchParams } = new URL(request.url);
    const requestedCustomerId = searchParams.get('customerId');
    const courseId = searchParams.get('courseId');
    const page = searchParams.get('page') || '1';
    const search = searchParams.get('search') || '';

    // Cegah IDOR: tolak jika client mencoba membaca data milik customer_id lain
    if (
      requestedCustomerId &&
      Number(requestedCustomerId) !== session.customerId
    ) {
      return NextResponse.json(
        { error: 'Akses ditolak: Anda hanya dapat melihat tugas milik sendiri.' },
        { status: 403, headers: noStoreHeaders }
      );
    }

    const serviceToken = getAssignmentServiceToken();
    if (!serviceToken) {
      return NextResponse.json(
        { error: 'Konfigurasi token server tidak tersedia.' },
        { status: 500, headers: noStoreHeaders }
      );
    }

    const baseUrl = getAssignmentBackendBaseUrl();

    // Gunakan customerId terverifikasi dari sesi server (bukan dari input client)
    const targetUrl = new URL(
      `${baseUrl}/table/course_assignment/${session.customerId}/${page}`
    );

    if (search) {
      targetUrl.searchParams.append('search', search);
    }

    if (courseId) {
      targetUrl.searchParams.append('course_id', courseId);
    }

    const finalUrlString = targetUrl.toString();

    // Logic retry & anti-ECONNRESET dengan timeout
    let backendResponse;
    const retries = 3;

    for (let i = 0; i < retries; i++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      try {
        backendResponse = await fetch(finalUrlString, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'Authorization': `Bearer ${serviceToken}`,
          },
          cache: 'no-store',
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        break;
      } catch {
        clearTimeout(timeoutId);
        console.warn(`[API Assignments] Percobaan ${i + 1} gagal (Timeout). Mencoba lagi...`);

        if (i === retries - 1) {
          return NextResponse.json(
            { error: 'Server sedang tidak merespon (Timeout). Silakan muat ulang halaman.' },
            { status: 504, headers: noStoreHeaders }
          );
        }

        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }

    if (!backendResponse || !backendResponse.ok) {
      const status = backendResponse?.status || 500;
      console.error(`[API Assignments] Error Katib: Status ${status}`);
      return NextResponse.json(
        { error: `Gagal mengambil data. Status: ${status}` },
        { status, headers: noStoreHeaders }
      );
    }

    const textData = await backendResponse.text();
    let data: any = { tableData: [], totalRecords: 0, totalPages: 1, currentPage: Number(page) };

    try {
      if (textData) {
        data = JSON.parse(textData);

        if (courseId && data.tableData && Array.isArray(data.tableData)) {
          const filtered = data.tableData.filter(
            (item: any) =>
              !item.course_id ||
              String(item.course_id) === String(courseId) ||
              String(item.course) === String(courseId)
          );
          data.tableData = filtered;
          data.totalRecords = data.tableData.length;
          data.totalPages = Math.max(1, Math.ceil(data.totalRecords / 10));
        }
      }
    } catch {
      console.error('[API Assignments] Katib tidak membalas JSON yang valid.');
    }

    return NextResponse.json(data, { status: 200, headers: noStoreHeaders });
  } catch (error: any) {
    console.error('[API Assignments Error]:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500, headers: noStoreHeaders }
    );
  }
}
