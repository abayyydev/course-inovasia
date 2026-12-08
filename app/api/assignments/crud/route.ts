import { NextResponse } from 'next/server';
import {
  getAssignmentBackendBaseUrl,
  getAssignmentServiceToken,
  getAuthenticatedStudentSession,
  isValidHttpUrlOrEmpty,
  verifyAssignmentOwnership,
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

// ==============================================================
// 1. FUNGSI ADD (POST)
// ==============================================================
export async function POST(request: Request) {
  try {
    const session = await getAuthenticatedStudentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Sesi tidak valid atau telah berakhir. Silakan login kembali.' },
        { status: 401, headers: noStoreHeaders }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Payload tidak valid.' },
        { status: 400, headers: noStoreHeaders }
      );
    }

    const serviceToken = getAssignmentServiceToken();
    if (!serviceToken) {
      return NextResponse.json(
        { error: 'Missing Env Token' },
        { status: 500, headers: noStoreHeaders }
      );
    }

    // Cegah IDOR: tolak jika client mencoba membuat tugas atas nama customer_id lain
    if (
      body.customer_id !== undefined &&
      body.customer_id !== null &&
      Number(body.customer_id) !== session.customerId
    ) {
      return NextResponse.json(
        { error: 'Akses ditolak: Anda tidak dapat mengirim tugas atas nama pengguna lain.' },
        { status: 403, headers: noStoreHeaders }
      );
    }

    const gitRepoUrl = String(body.git_repo_url || body.git_repo || '').trim();
    const deploymentUrl = String(body.deployment_url || '').trim();
    const projectTitle = String(body.project_title || '').trim();
    const description = String(body.description || '').trim();

    if (!projectTitle || !description) {
      return NextResponse.json(
        { error: 'Judul proyek dan deskripsi wajib diisi.' },
        { status: 400, headers: noStoreHeaders }
      );
    }

    if (!isValidHttpUrlOrEmpty(gitRepoUrl) || !isValidHttpUrlOrEmpty(deploymentUrl)) {
      return NextResponse.json(
        { error: 'URL repository dan deployment harus menggunakan protokol http:// atau https://.' },
        { status: 400, headers: noStoreHeaders }
      );
    }

    const ownerId = Number(process.env.NEXT_PUBLIC_OWNER_ID || body.owner_id || 4409);
    const requestedCourseId = Number(body.course_id) || 1;

    // Format Tanggal (YYYY-MM-DD)
    let formattedDate = body.date;
    if (typeof formattedDate === 'string' && formattedDate.includes('/')) {
      const parts = formattedDate.split('/');
      formattedDate = parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : formattedDate;
    } else if (!formattedDate) {
      formattedDate = new Date().toISOString().split('T')[0];
    }

    // Payload strict 8 kolom dengan customer_id terikat sesi
    const payloadKeKatib = {
      owner_id: ownerId,
      course_id: requestedCourseId,
      customer_id: session.customerId,
      date: formattedDate,
      project_title: projectTitle,
      git_repo_url: gitRepoUrl,
      deployment_url: deploymentUrl,
      description,
    };

    const baseUrl = getAssignmentBackendBaseUrl();
    const targetUrl = `${baseUrl}/add/course_assignment`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    let backendResponse;
    try {
      backendResponse = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${serviceToken}`,
        },
        body: JSON.stringify(payloadKeKatib),
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
    } catch {
      clearTimeout(timeoutId);
      return NextResponse.json(
        { error: 'Koneksi ke server terputus.' },
        { status: 504, headers: noStoreHeaders }
      );
    }

    const textResponse = await backendResponse.text();
    let data: any = {};

    try {
      if (textResponse) data = JSON.parse(textResponse);
    } catch {
      console.warn('Response Katib bukan JSON:', textResponse.substring(0, 100));
    }

    const isKatibFailed = data?.data?.success === false || data?.success === false;

    if (!backendResponse.ok || isKatibFailed) {
      const errorMsg = data?.data?.message || data?.message || 'Ditolak oleh Server Katib';
      return NextResponse.json({ error: errorMsg }, { status: 400, headers: noStoreHeaders });
    }

    return NextResponse.json(data, { status: 200, headers: noStoreHeaders });
  } catch (error: any) {
    console.error('🔥 Error di POST API:', error.message);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500, headers: noStoreHeaders }
    );
  }
}

// ==============================================================
// 2. FUNGSI UPDATE & DELETE (PUT)
// ==============================================================
export async function PUT(request: Request) {
  try {
    const session = await getAuthenticatedStudentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Sesi tidak valid atau telah berakhir. Silakan login kembali.' },
        { status: 401, headers: noStoreHeaders }
      );
    }

    const { searchParams } = new URL(request.url);
    const assignmentIdRaw = searchParams.get('id');
    const assignmentId = Number(assignmentIdRaw);
    const body = await request.json().catch(() => null);

    const serviceToken = getAssignmentServiceToken();
    if (!serviceToken || !assignmentIdRaw || !Number.isInteger(assignmentId) || assignmentId <= 0) {
      return NextResponse.json(
        { error: 'Missing Token or Valid Assignment ID' },
        { status: 400, headers: noStoreHeaders }
      );
    }

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'Payload tidak valid.' },
        { status: 400, headers: noStoreHeaders }
      );
    }

    const baseUrl = getAssignmentBackendBaseUrl();

    // Verifikasi kepemilikan tugas sebelum melakukan edit atau soft-delete
    const isOwner = await verifyAssignmentOwnership(
      baseUrl,
      serviceToken,
      session.customerId,
      assignmentId
    );

    if (!isOwner) {
      return NextResponse.json(
        { error: 'Akses ditolak: Anda tidak memiliki izin untuk mengubah atau menghapus tugas ini.' },
        { status: 403, headers: noStoreHeaders }
      );
    }

    const isDeleteAction = body.visibility === 'no';
    let payloadKeKatib: Record<string, unknown> = {};

    if (isDeleteAction) {
      payloadKeKatib = { visibility: 'no' };
    } else {
      const gitRepoUrl = String(body.git_repo_url || body.git_repo || '').trim();
      const deploymentUrl = String(body.deployment_url || '').trim();
      const projectTitle = String(body.project_title || '').trim();
      const description = String(body.description || '').trim();

      if (!projectTitle || !description) {
        return NextResponse.json(
          { error: 'Judul proyek dan deskripsi wajib diisi.' },
          { status: 400, headers: noStoreHeaders }
        );
      }

      if (!isValidHttpUrlOrEmpty(gitRepoUrl) || !isValidHttpUrlOrEmpty(deploymentUrl)) {
        return NextResponse.json(
          { error: 'URL repository dan deployment harus menggunakan protokol http:// atau https://.' },
          { status: 400, headers: noStoreHeaders }
        );
      }

      let formattedDate = body.date;
      if (typeof formattedDate === 'string' && formattedDate.includes('/')) {
        const parts = formattedDate.split('/');
        formattedDate = parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : formattedDate;
      }

      payloadKeKatib = {
        owner_id: Number(process.env.NEXT_PUBLIC_OWNER_ID || body.owner_id || 4409),
        course_id: Number(body.course_id),
        customer_id: session.customerId,
        date: formattedDate,
        project_title: projectTitle,
        git_repo_url: gitRepoUrl,
        deployment_url: deploymentUrl,
        description,
      };
    }

    const targetUrl = isDeleteAction
      ? `${baseUrl}/delete/course_assignment/${assignmentId}`
      : `${baseUrl}/update/course_assignment/${assignmentId}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    let backendResponse;
    try {
      backendResponse = await fetch(targetUrl, {
        method: 'PUT',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${serviceToken}`,
        },
        body: JSON.stringify(payloadKeKatib),
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
    } catch {
      clearTimeout(timeoutId);
      return NextResponse.json(
        { error: 'Koneksi ke server terputus.' },
        { status: 504, headers: noStoreHeaders }
      );
    }

    const textResponse = await backendResponse.text();
    let data: any = {};
    try {
      if (textResponse) data = JSON.parse(textResponse);
    } catch {}

    if (!backendResponse.ok || data?.data?.success === false || data?.success === false) {
      return NextResponse.json(
        { error: data?.data?.message || data?.message || 'Gagal memproses data' },
        { status: 400, headers: noStoreHeaders }
      );
    }

    return NextResponse.json(data, { status: 200, headers: noStoreHeaders });
  } catch {
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500, headers: noStoreHeaders }
    );
  }
}
