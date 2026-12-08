import { NextResponse } from 'next/server';
import { cookies } from 'next/headers'; // ✨ IMPORT COOKIES NEXT.JS
import { API_BASE_URL } from '@/lib/config';

// Mencegah ECONNRESET / SSL Error di localhost
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

// ✨ FUNGSI UTAMA (UpdateHandler) ✨
async function UpdateHandler(request: Request) {
  try {
    const bodyData = await request.json(); 
    
    if (!bodyData.customer_id) {
        return NextResponse.json({ error: "ID Customer tidak ditemukan. Gagal update." }, { status: 400 });
    }

    // ✨ AMAN & DINAMIS: Normalisasi Base URL agar tidak ada double slash (//)
    const rawBaseUrl = API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
    const baseUrl = rawBaseUrl.endsWith('/') ? rawBaseUrl.slice(0, -1) : rawBaseUrl;
    
    // Endpoint Profile API (Sesuai dokumentasi: /update/customer/[id])
    const targetUrl = `${baseUrl}/update/customer/${bodyData.customer_id}`; 

    // ✨ AMAN & DINAMIS: Ambil token milik user yang sedang aktif dari Cookies
    const cookieStore = await cookies();
    const activeUserToken = cookieStore.get('api_token')?.value;
    
    // Fallback ke ENV jika token user tidak terbaca (Mencegah Hardcode)
    const fallbackToken = process.env.NEXT_PUBLIC_API_TOKEN || process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || "";
    const finalToken = activeUserToken ? activeUserToken : fallbackToken;

    // Eksekusi ke Katib (Otomatis membawa field 'pekerjaan' & 'institusi' di dalam bodyData)
    const backendResponse = await fetch(targetUrl, {
      method: 'PUT', 
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${finalToken}`, // Menggunakan token dinamis
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36'
      },
      body: JSON.stringify(bodyData), 
      cache: 'no-store'
    });

    const responseText = await backendResponse.text();
    let data;
    
    // Validasi agar terhindar dari "Unexpected end of JSON input"
    if (!responseText) {
       console.error("[Profile Update Proxy] Katib merespons dengan body KOSONG.");
       return NextResponse.json({ error: 'Server tidak mengembalikan data.' }, { status: 502 });
    }

    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error("[Profile Update Proxy] Gagal parse JSON dari Katib:", responseText);
      return NextResponse.json({ error: 'Format data dari server salah.' }, { status: 502 });
    }
    
    if (!backendResponse.ok) {
       console.error(`[Profile Update Proxy] Gagal. Status: ${backendResponse.status}`, data);
       return NextResponse.json({ error: data.message || "Gagal menyimpan perubahan profil" }, { status: backendResponse.status });
    }

    return NextResponse.json(data);

  } catch (error: any) {
    console.error("[Profile Update Proxy] Error Internal/Koneksi:", error.message);
    return NextResponse.json({ error: 'Server internal gagal memproses request update.' }, { status: 500 });
  }
}

// ============================================================================
// ✨ EXPORT MULTIPLE METHODS ✨
// ============================================================================
export async function POST(request: Request) {
  return UpdateHandler(request);
}

export async function PUT(request: Request) {
  return UpdateHandler(request);
}