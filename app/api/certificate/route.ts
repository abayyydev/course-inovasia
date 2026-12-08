import { NextResponse } from 'next/server';
import { API_BASE_URL } from '@/lib/config';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const noStoreHeaders = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  'Pragma': 'no-cache',
  'Expires': '0',
};

export async function GET(request: Request) {
  try {
    // Tangkap dari Query Parameter
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');
    const customerId = searchParams.get('customerId');

    if (!customerId) {
        return NextResponse.json({ error: 'ID peserta (customerId) wajib disertakan.' }, { status: 400, headers: noStoreHeaders });
    }
    
    const rawBaseUrl = API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
    const baseUrl = rawBaseUrl.endsWith("/") ? rawBaseUrl.slice(0, -1) : rawBaseUrl;
    
    const timestamp = Date.now();
    // Jika ada courseId > 0, ambil detail, jika tidak ada/0 ambil list
    const targetUrl = (courseId && courseId !== "0")
      ? `${baseUrl}/detail/course_certificate/${courseId}/${customerId}?t=${timestamp}`
      : `${baseUrl}/list/course_certificate/${customerId}?t=${timestamp}`;
    const serviceToken = process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN;

    const backendResponse = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${serviceToken}`,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      cache: 'no-store' 
    });

    const responseText = await backendResponse.text();
    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      console.error(`[CRITICAL] Backend Katib TIDAK mengirim JSON:\n`, responseText);
      return NextResponse.json({ error: 'Sistem Katib merespons dengan format tidak valid.' }, { status: 502, headers: noStoreHeaders });
    }

    if (!backendResponse.ok) {
       console.error(`[Proxy Cert] Katib menolak. Status: ${backendResponse.status}`);
       return NextResponse.json(
         { error: data?.detail?.message || data?.message || `Akses ditolak oleh Katib (Status ${backendResponse.status})` },
         { status: backendResponse.status, headers: noStoreHeaders }
       );
    }

    return NextResponse.json(data, { headers: noStoreHeaders });

  } catch (error: any) {
    console.error(`[Proxy Cert] Fetch Gagal [${error.code || error.name}]:`, error.message);
    return NextResponse.json({ error: 'Server internal gagal memproses request ke Backend.' }, { status: 500, headers: noStoreHeaders });
  }
}