import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/config";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get("courseId") || "1";
    const customerId = searchParams.get("customerId"); 

    const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").toLowerCase();
    const baseUrl = host.includes("inovasia.co.id")
      ? "https://prod.katib.cloud"
      : host.includes("vercel.app") || host.includes("dev.") || host.includes("staging.")
      ? "https://dev.katib.cloud"
      : API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "https://prod.katib.cloud";
    const serviceToken = process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || "DpacnJf3uEQeM7HN";

    if (!baseUrl || !serviceToken) {
      console.error("[API Proxy Error] Missing Environment Variables.");
      return NextResponse.json(
        { message: "Internal Server Error: Konfigurasi Keamanan Tidak Lengkap." }, 
        { status: 500 }
      );
    }

    if (!customerId) {
       return NextResponse.json(
         { message: "Bad Request: Parameter customerId wajib disertakan." },
         { status: 400 }
       );
    }

    const targetUrl = `${baseUrl}/list/course_video/${courseId}/${customerId}`;


    // ✨ Single-attempt dengan timeout 20 detik (menghindari 3x8s blocking di serverless)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    let backendResponse: Response;

    try {
      backendResponse = await fetch(targetUrl, {
        method: "GET",
        headers: {
          "Accept": "application/json",
          "Authorization": `Bearer ${serviceToken}`,
        },
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
    } catch (err: any) {
      clearTimeout(timeoutId);
      console.warn(`[API Proxy Video] Gagal/Timeout menghubungi ${targetUrl}:`, err?.message);
      return NextResponse.json(
        { message: "Server Katib sedang tidak merespon (Timeout). Silakan muat ulang halaman." },
        { status: 504 }
      );
    }

    if (!backendResponse || !backendResponse.ok) {
      const status = backendResponse?.status || 500;
      return NextResponse.json(
        { message: `Katib Error: Data tidak ditemukan atau ditolak (Status ${status})` },
        { status: status }
      );
    }

    try {
      const data = await backendResponse.json();
      return NextResponse.json(data, { status: 200 });
    } catch (e) {
      return NextResponse.json({ message: "Invalid JSON format from backend" }, { status: 500 });
    }

  } catch (error: any) {
    console.error("[API Proxy Error] Get List Video:", error.message);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}