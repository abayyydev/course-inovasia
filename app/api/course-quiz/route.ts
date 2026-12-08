import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const serviceToken = process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN || 'DpacnJf3uEQeM7HN';

/**
 * Resolusi Base URL backend Katib Cloud secara dinamis per request.
 * Menghindari pemanggilan http://localhost:3000 di serverless Vercel / production.
 */
function resolveQuizBaseUrl(request: Request): string {
  const host = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '').toLowerCase();
  if (host.includes('inovasia.co.id')) {
    return 'https://prod.katib.cloud';
  }
  if (
    host.includes('vercel.app') ||
    host.includes('dev.') ||
    host.includes('staging.') ||
    host.includes('master.')
  ) {
    return 'https://dev.katib.cloud';
  }

  const envUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
  if (envUrl && envUrl.includes('katib.cloud')) {
    return envUrl;
  }

  if (process.env.NODE_ENV === 'development' && !process.env.VERCEL && envUrl) {
    return envUrl;
  }

  return process.env.VERCEL_ENV === 'production' ? 'https://prod.katib.cloud' : 'https://dev.katib.cloud';
}

const noStoreHeaders = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  'Pragma': 'no-cache',
  'Expires': '0',
};

const getHeaders = (incomingAuth?: string | null) => ({
  'Accept': 'application/json',
  'Content-Type': 'application/json',
  'Authorization': incomingAuth || `Bearer ${serviceToken}`,
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
});

// ==============================================================
// 1. GET COURSE QUIZ & RESULTS PROXY
// ==============================================================
export async function GET(request: Request) {
  try {
    const baseUrl = resolveQuizBaseUrl(request);
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action'); // 'list' | 'detail' | 'review' | 'result' | 'history' | 'user-results' | 'table' | 'public-review'
    const authHeader = request.headers.get('authorization');

    // 1.1 DETAIL QUIZ (Pertanyaan & Info Kuis untuk Pengerjaan Siswa)
    if (action === 'detail') {
      const quizId = searchParams.get('quizId');
      if (!quizId) {
        return NextResponse.json({ error: 'quizId parameter wajib disertakan.' }, { status: 400, headers: noStoreHeaders });
      }

      const targetUrl = `${baseUrl}/detail/course_quiz/${quizId}`;
      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: getHeaders(authHeader),
        cache: 'no-store'
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return NextResponse.json(
          { error: json.message || json.detail?.message || `Gagal mengambil detail kuis (${res.status})` },
          { status: res.status, headers: noStoreHeaders }
        );
      }

      // 🛡️ SECURITY: Strip `correct_answer` before sending questions to student client
      const rawQuiz = json?.data?.quiz || json?.quiz || {};
      const rawQuestions = json?.data?.questions || json?.questions || [];

      const sanitizedQuestions = rawQuestions.map((q: any) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { correct_answer, ...safeQ } = q;
        return safeQ;
      });

      return NextResponse.json({
        data: {
          quiz: rawQuiz,
          questions: sanitizedQuestions
        }
      }, { status: 200, headers: noStoreHeaders });
    }

    // 1.2 DETAIL REVIEW PEMBAHASAN HASIL KUIS (Quiz Result Breakdown)
    if (action === 'review' || action === 'result') {
      const resultId = searchParams.get('resultId');
      const quizId = searchParams.get('quizId');
      const customerId = searchParams.get('customerId');

      let targetUrl = '';
      if (resultId) {
        targetUrl = `${baseUrl}/detail/course_quiz_result_by_id/${resultId}`;
      } else if (quizId && customerId) {
        const query = new URLSearchParams();
        const attempt = searchParams.get('attempt');
        const sort = searchParams.get('sort');
        const highest = searchParams.get('highest');
        if (attempt) query.append('attempt', attempt);
        if (sort) query.append('sort', sort);
        if (highest) query.append('highest', highest);

        const queryString = query.toString() ? `?${query.toString()}` : '';
        targetUrl = `${baseUrl}/detail/course_quiz_result/${quizId}/${customerId}${queryString}`;
      } else {
        return NextResponse.json(
          { error: 'Parameter resultId atau kombinasi (quizId & customerId) wajib disertakan.' },
          { status: 400, headers: noStoreHeaders }
        );
      }

      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: getHeaders(authHeader),
        cache: 'no-store'
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return NextResponse.json(
          { error: json.message || `Gagal mengambil review hasil kuis (${res.status})` },
          { status: res.status, headers: noStoreHeaders }
        );
      }

      const rawData = json.data || json;
      const targetQuizId = rawData.quiz_id || quizId;

      // 🛡️ ENHANCEMENT: Jika data hasil kuis dari Katib belum menggabungkan array questions,
      // ambil master pertanyaan dari /detail/course_quiz/:quiz_id dan gabungkan dengan jawaban siswa
      if (targetQuizId && (!Array.isArray(rawData.questions) || rawData.questions.length === 0)) {
        try {
          const detailRes = await fetch(`${baseUrl}/detail/course_quiz/${targetQuizId}`, {
            method: 'GET',
            headers: getHeaders(authHeader),
            cache: 'no-store'
          });
          if (detailRes.ok) {
            const detailJson = await detailRes.json().catch(() => ({}));
            const rawQuiz = detailJson?.data?.quiz || detailJson?.quiz || {};
            const rawQuestions = detailJson?.data?.questions || detailJson?.questions || [];
            const userAnswers = rawData.answers || {};

            const mergedQuestions = rawQuestions.map((q: any, idx: number) => {
              const uAns = userAnswers[String(q.question_id)] || userAnswers[q.question_id] || '';
              const cAns = q.correct_answer || '';
              const isAnswered = Boolean(uAns);
              const isCorrect = isAnswered && uAns.toLowerCase() === cAns.toLowerCase();

              return {
                question_id: q.question_id,
                index: idx,
                order_index: q.order_index || idx + 1,
                question_text: q.question_text,
                question_type: q.question_type || 'multiple_choice',
                options: [
                  { id: 'a', text: q.option_a },
                  { id: 'b', text: q.option_b },
                  { id: 'c', text: q.option_c },
                  { id: 'd', text: q.option_d }
                ].filter((opt: any) => opt.text),
                option_a: q.option_a,
                option_b: q.option_b,
                option_c: q.option_c,
                option_d: q.option_d,
                user_answer: uAns,
                correct_answer: cAns,
                is_answered: isAnswered,
                is_correct: isCorrect,
                points: q.points || 100,
                points_earned: isCorrect ? (q.points || 100) : 0,
                explanation: q.explanation || null
              };
            });

            rawData.questions = mergedQuestions;
            if (!rawData.quiz_title) rawData.quiz_title = rawQuiz.title;
            if (!rawData.passing_score) rawData.passing_score = rawQuiz.passing_score;
          }
        } catch (mergeErr) {
          console.warn('[Proxy Quiz Review] Gagal menggabungkan butir pertanyaan:', mergeErr);
        }
      }

      return NextResponse.json({ data: rawData }, { status: 200, headers: noStoreHeaders });
    }

    // 1.3 PUBLIC QUIZ REVIEW (Akses Tanpa Auth)
    if (action === 'public-review') {
      const resultId = searchParams.get('resultId');
      if (!resultId) {
        return NextResponse.json({ error: 'resultId wajib disertakan.' }, { status: 400, headers: noStoreHeaders });
      }

      const targetUrl = `${baseUrl}/public/detail/course_quiz_result_by_id/${resultId}`;
      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        cache: 'no-store'
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return NextResponse.json(
          { error: json.message || `Hasil kuis tidak ditemukan (${res.status})` },
          { status: res.status, headers: noStoreHeaders }
        );
      }

      return NextResponse.json(json, { status: 200, headers: noStoreHeaders });
    }

    // 1.4 AMBIL DRAF PENGERJAAN KUIS AKTIF (Active Quiz Draft)
    if (action === 'draft') {
      const quizId = searchParams.get('quizId') || searchParams.get('quiz_id');
      const customerId = searchParams.get('customerId') || searchParams.get('customer_id');

      if (!quizId || !customerId) {
        return NextResponse.json({ error: 'quizId dan customerId wajib disertakan.' }, { status: 400, headers: noStoreHeaders });
      }

      const targetUrl = `${baseUrl}/quiz/draft/${quizId}/${customerId}`;
      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: getHeaders(authHeader),
        cache: 'no-store'
      });

      const json = await res.json().catch(() => ({ success: true, has_draft: false, data: null }));
      return NextResponse.json(json, { status: res.status || 200, headers: noStoreHeaders });
    }

    // 1.5 RIWAYAT SELURUH PERCOBAAN SISWA (Attempt History)
    if (action === 'history') {
      const quizId = searchParams.get('quizId');
      const customerId = searchParams.get('customerId');

      if (!quizId || !customerId) {
        return NextResponse.json({ error: 'quizId dan customerId wajib disertakan.' }, { status: 400, headers: noStoreHeaders });
      }

      let historyData: any[] = [];
      try {
        const targetUrl = `${baseUrl}/history/course_quiz_results/${quizId}/${customerId}`;
        const res = await fetch(targetUrl, {
          method: 'GET',
          headers: getHeaders(authHeader),
          cache: 'no-store'
        });

        if (res.ok) {
          const json = await res.json().catch(() => ({ data: [] }));
          if (Array.isArray(json.data) && json.data.length > 0) {
            historyData = json.data;
          }
        }
      } catch (_) {}

      // 🛡️ Fallback: Jika endpoint /history/ 404 (seperti pada prod.katib.cloud), ambil percobaan dari /detail/course_quiz_result
      if (historyData.length === 0) {
        try {
          const detailRes = await fetch(`${baseUrl}/detail/course_quiz_result/${quizId}/${customerId}`, {
            method: 'GET',
            headers: getHeaders(authHeader),
            cache: 'no-store'
          });
          if (detailRes.ok) {
            const detailJson = await detailRes.json().catch(() => ({}));
            const d = detailJson.data || detailJson;
            if (d && (d.result_id || d.score !== undefined)) {
              historyData = [{
                result_id: d.result_id || 1,
                quiz_id: Number(quizId),
                quiz_title: d.quiz_title || 'Kuis Evaluasi',
                customer_id: Number(customerId),
                course_id: d.course_id || 0,
                score: parseFloat(d.score) || 0,
                correct_count: d.correct_count || 0,
                total_questions: d.total_questions || 0,
                is_passed: d.is_passed || (parseFloat(d.score) >= (d.passing_score || 70) ? 'yes' : 'no'),
                attempt: d.attempt || 1,
                passing_score: d.passing_score || 70,
                created_at: d.created_at || new Date().toISOString()
              }];
            }
          }
        } catch (_) {}
      }

      return NextResponse.json({
        data: historyData
      }, { status: 200, headers: noStoreHeaders });
    }

    // 1.5 KATALOG SELURUH HASIL KUIS SISWA (User Results Archive)
    if (action === 'user-results') {
      const customerId = searchParams.get('customerId');
      const courseId = searchParams.get('courseId');

      if (!customerId) {
        return NextResponse.json({ error: 'customerId wajib disertakan.' }, { status: 400, headers: noStoreHeaders });
      }

      const targetUrl = courseId
        ? `${baseUrl}/list/course_quiz_results/${courseId}/${customerId}`
        : `${baseUrl}/list/course_quiz_results/${customerId}`;

      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: getHeaders(authHeader),
        cache: 'no-store'
      });

      const json = await res.json().catch(() => ({ data: [] }));
      if (!res.ok) {
        return NextResponse.json(
          { error: json.message || `Gagal mengambil daftar hasil kuis (${res.status})`, data: [] },
          { status: res.status, headers: noStoreHeaders }
        );
      }

      return NextResponse.json({
        data: Array.isArray(json.data) ? json.data : []
      }, { status: 200, headers: noStoreHeaders });
    }

    // 1.6 REKAP TABEL HASIL KUIS SELURUH SISWA (Teacher / Admin Table View)
    if (action === 'table') {
      const quizId = searchParams.get('quizId');
      const page = searchParams.get('page') || '1';
      const search = searchParams.get('search') || '';

      if (!quizId) {
        return NextResponse.json({ error: 'quizId wajib disertakan.' }, { status: 400, headers: noStoreHeaders });
      }

      const query = new URLSearchParams();
      if (search) query.append('search', search);

      const queryString = query.toString() ? `?${query.toString()}` : '';
      const targetUrl = `${baseUrl}/table/course_quiz_results/${quizId}/${page}${queryString}`;

      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: getHeaders(authHeader),
        cache: 'no-store'
      });

      const json = await res.json().catch(() => ({ tableData: [], totalRecords: 0, totalPages: 1, currentPage: 1 }));
      if (!res.ok) {
        return NextResponse.json(
          { error: json.message || `Gagal mengambil tabel hasil kuis (${res.status})` },
          { status: res.status, headers: noStoreHeaders }
        );
      }

      return NextResponse.json(json, { status: 200, headers: noStoreHeaders });
    }

    // 1.7 LIST QUIZ PER KELAS: GET /list/course_quiz/:course_id/:customer_id (Default fallback jika tanpa action)
    const courseId = searchParams.get('courseId');
    const customerId = searchParams.get('customerId');

    if (!courseId || !customerId) {
      return NextResponse.json({ error: 'courseId dan customerId wajib disertakan.' }, { status: 400, headers: noStoreHeaders });
    }

    const targetUrl = `${baseUrl}/list/course_quiz/${courseId}/${customerId}`;
    const res = await fetch(targetUrl, {
      method: 'GET',
      headers: getHeaders(authHeader),
      cache: 'no-store'
    });

    const json = await res.json().catch(() => ({ listData: [] }));
    if (!res.ok) {
      return NextResponse.json(
        { error: json.message || `Gagal mengambil list kuis (${res.status})`, listData: [] },
        { status: res.status, headers: noStoreHeaders }
      );
    }

    return NextResponse.json({
      listData: Array.isArray(json.listData) ? json.listData : []
    }, { status: 200, headers: noStoreHeaders });

  } catch (error: any) {
    console.error('[API Proxy Course Quiz GET Error]:', error);
    return NextResponse.json({ error: 'Server internal gagal memproses request kuis.' }, { status: 500, headers: noStoreHeaders });
  }
}

// ==============================================================
// 2. POST SUBMIT COURSE QUIZ / SAVE DRAFT
// ==============================================================
export async function POST(request: Request) {
  try {
    const baseUrl = resolveQuizBaseUrl(request);
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const body = await request.json().catch(() => null);

    if (!body) {
      return NextResponse.json({ error: 'Payload tidak boleh kosong.' }, { status: 400, headers: noStoreHeaders });
    }

    const authHeader = request.headers.get('authorization');

    // 2.1 SIMPAN DRAF KUIS (Save / Update Quiz Draft)
    if (action === 'draft' || body.is_draft || body.action === 'save_draft') {
      if (!body.quiz_id || !body.customer_id) {
        return NextResponse.json(
          { error: 'quiz_id dan customer_id wajib disertakan untuk menyimpan draf.' },
          { status: 400, headers: noStoreHeaders }
        );
      }

      const targetUrl = `${baseUrl}/quiz/draft/save`;
      const res = await fetch(targetUrl, {
        method: 'POST',
        headers: getHeaders(authHeader),
        body: JSON.stringify(body),
        cache: 'no-store'
      });

      const json = await res.json().catch(() => ({}));
      return NextResponse.json(json, { status: res.status || 200, headers: noStoreHeaders });
    }

    // 2.2 SUBMIT JAWABAN KUIS (Submit Course Quiz)
    if (!body.quiz_id || !body.customer_id || !body.course_id || !body.answers) {
      return NextResponse.json(
        { error: 'Payload tidak lengkap. quiz_id, customer_id, course_id, dan answers wajib disertakan.' },
        { status: 400, headers: noStoreHeaders }
      );
    }

    const targetUrl = `${baseUrl}/submit/course_quiz`;

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: getHeaders(authHeader),
      body: JSON.stringify(body),
      cache: 'no-store'
    });

    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json(
        { error: json.message || json.detail?.message || `Gagal mengirim jawaban kuis (${res.status})` },
        { status: res.status, headers: noStoreHeaders }
      );
    }

    return NextResponse.json(json, { status: res.status || 200, headers: noStoreHeaders });

  } catch (error: any) {
    console.error('[API Proxy Course Quiz POST Error]:', error);
    return NextResponse.json({ error: 'Server internal gagal memproses aksi kuis.' }, { status: 500, headers: noStoreHeaders });
  }
}

// ==============================================================
// 3. DELETE QUIZ DRAFT: /quiz/draft/:quiz_id/:customer_id
// ==============================================================
export async function DELETE(request: Request) {
  try {
    const baseUrl = resolveQuizBaseUrl(request);
    const { searchParams } = new URL(request.url);
    const quizId = searchParams.get('quizId') || searchParams.get('quiz_id');
    const customerId = searchParams.get('customerId') || searchParams.get('customer_id');

    if (!quizId || !customerId) {
      return NextResponse.json({ error: 'quizId dan customerId wajib disertakan.' }, { status: 400, headers: noStoreHeaders });
    }

    const authHeader = request.headers.get('authorization');
    const targetUrl = `${baseUrl}/quiz/draft/${quizId}/${customerId}`;

    const res = await fetch(targetUrl, {
      method: 'DELETE',
      headers: getHeaders(authHeader),
      cache: 'no-store'
    });

    const json = await res.json().catch(() => ({ success: true, message: 'Draf kuis berhasil dibuang.' }));
    return NextResponse.json(json, { status: res.status || 200, headers: noStoreHeaders });
  } catch (error: any) {
    console.error('[API Proxy Course Quiz DELETE Error]:', error);
    return NextResponse.json({ error: 'Server internal gagal menghapus draf kuis.' }, { status: 500, headers: noStoreHeaders });
  }
}
