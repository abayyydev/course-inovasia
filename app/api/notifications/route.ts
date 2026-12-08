import { NextResponse } from 'next/server';
import { API_BASE_URL } from '@/lib/config';

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const baseUrl = API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000';
const serviceToken = process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || 'DpacnJf3uEQeM7HN';

// Helper headers
const getHeaders = () => ({
  'Accept': 'application/json',
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${serviceToken}`,
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
});

// ==============================================================
// 1. GET NOTIFICATIONS (2.1 List & 2.2 Count)
// ==============================================================
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customerId');
    const action = searchParams.get('action'); // 'list' | 'count' | null (both)

    if (!customerId) {
      return NextResponse.json({ error: 'Customer ID diperlukan.' }, { status: 400 });
    }

    // Jika hanya minta unread_count
    if (action === 'count') {
      const countUrl = `${baseUrl}/count/notifications/${customerId}`;
      const countRes = await fetch(countUrl, {
        method: 'GET',
        headers: getHeaders(),
        cache: 'no-store'
      });
      const countData = await countRes.json().catch(() => ({ unread_count: 0 }));
      return NextResponse.json(countData, { status: countRes.ok ? 200 : countRes.status });
    }

    // Fetch list notifikasi (2.1)
    const listUrl = `${baseUrl}/list/notifications/${customerId}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const [listResResult, countResResult] = await Promise.allSettled([
      fetch(listUrl, {
        method: 'GET',
        headers: getHeaders(),
        cache: 'no-store',
        signal: controller.signal
      }),
      fetch(`${baseUrl}/count/notifications/${customerId}`, {
        method: 'GET',
        headers: getHeaders(),
        cache: 'no-store'
      })
    ]);

    clearTimeout(timeoutId);

    let listData: any[] = [];
    if (listResResult.status === 'fulfilled' && listResResult.value.ok) {
      const parsed = await listResResult.value.json().catch(() => ({ listData: [] }));
      listData = parsed?.listData || [];
    } else {
      console.warn('[API Notifications] Gagal mengambil list notifikasi dari Katib');
    }

    let unreadCount = 0;
    if (countResResult.status === 'fulfilled' && countResResult.value.ok) {
      const parsedCount = await countResResult.value.json().catch(() => ({ unread_count: 0 }));
      unreadCount = typeof parsedCount?.unread_count === 'number' ? parsedCount.unread_count : 0;
    } else {
      // Fallback hitung manual dari list
      unreadCount = listData.filter(item => item.is_read === 'no').length;
    }

    return NextResponse.json({
      listData,
      unread_count: unreadCount
    }, { status: 200 });

  } catch (error: any) {
    console.error('[API Notifications GET Error]:', error);
    return NextResponse.json({ error: 'Gagal mengambil data notifikasi.', listData: [], unread_count: 0 }, { status: 500 });
  }
}

// ==============================================================
// 2. PUT NOTIFICATIONS (2.3 Mark Read, 2.4 Mark All, 2.5 Delete)
// ==============================================================
export async function PUT(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { action, notifId, customerId } = body;

    // 2.4 Mark All as Read
    if (action === 'read_all') {
      if (!customerId) {
        return NextResponse.json({ error: 'Customer ID diperlukan untuk menandai semua notifikasi.' }, { status: 400 });
      }

      const targetUrl = `${baseUrl}/read/notifications/all/${customerId}`;
      const response = await fetch(targetUrl, {
        method: 'PUT',
        headers: getHeaders(),
        cache: 'no-store'
      });

      const data = await response.json().catch(() => ({ success: false }));
      return NextResponse.json(data, { status: response.ok ? 200 : response.status });
    }

    // 2.5 Delete Notification
    if (action === 'delete') {
      if (!notifId) {
        return NextResponse.json({ error: 'Notification ID diperlukan untuk menghapus notifikasi.' }, { status: 400 });
      }

      const targetUrl = `${baseUrl}/delete/notification/${notifId}`;
      const response = await fetch(targetUrl, {
        method: 'PUT',
        headers: getHeaders(),
        cache: 'no-store'
      });

      const data = await response.json().catch(() => ({ success: false }));
      return NextResponse.json(data, { status: response.ok ? 200 : response.status });
    }

    // 2.3 Mark Single Notification as Read (default jika ada notifId)
    if (notifId || action === 'read') {
      if (!notifId) {
        return NextResponse.json({ error: 'Notification ID diperlukan.' }, { status: 400 });
      }

      const targetUrl = `${baseUrl}/read/notification/${notifId}`;
      const response = await fetch(targetUrl, {
        method: 'PUT',
        headers: getHeaders(),
        cache: 'no-store'
      });

      const data = await response.json().catch(() => ({ success: false }));
      return NextResponse.json(data, { status: response.ok ? 200 : response.status });
    }

    return NextResponse.json({ error: 'Aksi notifikasi tidak valid.' }, { status: 400 });

  } catch (error: any) {
    console.error('[API Notifications PUT Error]:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan saat memproses notifikasi.' }, { status: 500 });
  }
}

// ==============================================================
// 3. DELETE NOTIFICATION (Alternative shortcut for 2.5)
// ==============================================================
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const notifId = searchParams.get('notifId');

    if (!notifId) {
      return NextResponse.json({ error: 'Notification ID diperlukan.' }, { status: 400 });
    }

    const targetUrl = `${baseUrl}/delete/notification/${notifId}`;
    const response = await fetch(targetUrl, {
      method: 'PUT', // Sesuai spesifikasi Katib 2.5: Method adalah PUT
      headers: getHeaders(),
      cache: 'no-store'
    });

    const data = await response.json().catch(() => ({ success: false }));
    return NextResponse.json(data, { status: response.ok ? 200 : response.status });

  } catch (error: any) {
    console.error('[API Notifications DELETE Error]:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan saat menghapus notifikasi.' }, { status: 500 });
  }
}
