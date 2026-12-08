import { NextResponse } from 'next/server';

// ✨ FIX UTAMA 1: Memaksa Next.js agar API route ini tidak di-cache secara statis
export const dynamic = 'force-dynamic';

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const imageUrl = searchParams.get('url');

    if (!imageUrl) {
        return new NextResponse('URL gambar tidak disertakan', { status: 400 });
    }

    const serviceToken = process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN;

    if (!serviceToken) {
       console.error("[Proxy Image Error] NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN hilang di .env");
       return new NextResponse('Server Configuration Error', { status: 500 });
    }
    
    const headers: any = {
        'Accept': 'image/webp,image/apng,image/jpeg,image/*,*/*;q=0.8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Authorization': `Bearer ${serviceToken}`
    };

    // ✨ DEBUG LOG: Untuk memantau di terminal VS Code


    const backendResponse = await fetch(imageUrl, {
        method: 'GET',
        headers,
        // ✨ FIX UTAMA 2: Mematikan cache bawaan fetch agar selalu menembak Katib secara real-time
        cache: 'no-store', 
    });

    if (!backendResponse.ok) {
        // ✨ DEBUG LOG: Jika gagal, terminal akan menampilkan alasan spesifik dari Katib
        console.error(`[Proxy Image Error] Katib menolak! Status: ${backendResponse.status} untuk URL: ${imageUrl}`);
        return new NextResponse(`Gagal menarik gambar dari Katib (Status: ${backendResponse.status})`, { status: backendResponse.status });
    }

    const buffer = await backendResponse.arrayBuffer();

    return new NextResponse(buffer, {
        status: 200,
        headers: {
            'Content-Type': backendResponse.headers.get('Content-Type') || 'image/webp',
            // Gambar di-cache di BROWSER pengguna (bukan di server Next.js) selama 1 hari
            'Cache-Control': 'public, max-age=86400, stale-while-revalidate=43200',
        },
    });
  } catch (error: any) {
    console.error('[Proxy Image Fatal Error]:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}