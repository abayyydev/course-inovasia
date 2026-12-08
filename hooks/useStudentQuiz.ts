import { useState, useCallback } from 'react';
import Cookies from 'js-cookie';
import { getApiBaseUrl } from '@/lib/api';
import { 
  SectionQuizItem, 
  QuizDetailData, 
  QuizSubmitPayload, 
  QuizSubmitResult,
  QuizResultDetail,
  QuizAttemptHistoryItem
} from '@/types';

export function useStudentQuiz() {
  const [quizzes, setQuizzes] = useState<SectionQuizItem[]>([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  const [quizzesError, setQuizzesError] = useState<string | null>(null);

  const [activeQuizDetail, setActiveQuizDetail] = useState<QuizDetailData | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<QuizSubmitResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // States untuk Review Hasil Kuis & Riwayat Percobaan
  const [quizReview, setQuizReview] = useState<QuizResultDetail | null>(null);
  const [loadingReview, setLoadingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [quizHistory, setQuizHistory] = useState<QuizAttemptHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Helper untuk mendapatkan token otentikasi
  const getAuthToken = () => {
    if (typeof window !== 'undefined') {
      try {
        const profileStr = localStorage.getItem('user_profile');
        if (profileStr) {
          const profile = JSON.parse(profileStr);
          if (profile.token) return profile.token;
        }
      } catch (e) {
        console.warn('Gagal membaca token profil:', e);
      }
    }
    return (
      Cookies.get('api_token') ||
      process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN ||
      ''
    );
  };

  // ==============================================================
  // 1. FETCH LIST KUIS KELAS & PROGRESS SISWA
  // ==============================================================
  const fetchQuizzes = useCallback(async (courseId: number | string, customerId: number | string) => {
    if (!courseId || !customerId) return [];
    setLoadingQuizzes(true);
    setQuizzesError(null);

    const token = getAuthToken();
    try {
      // Prioritaskan internal proxy route untuk menghindari CORS/SSL issue
      let res = await fetch(`/api/course-quiz?courseId=${courseId}&customerId=${customerId}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        cache: 'no-store'
      });

      // Fallback langsung ke API jika proxy belum siap atau mengembalikan 404
      if (!res.ok && res.status === 404) {
        const baseUrl = getApiBaseUrl();
        res = await fetch(`${baseUrl}/list/course_quiz/${courseId}/${customerId}`, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          cache: 'no-store'
        });
      }

      const json = await res.json().catch(() => ({ listData: [] }));

      if (!res.ok) {
        throw new Error(json.error || json.message || `Gagal memuat kuis (Status ${res.status})`);
      }

      const rawList: SectionQuizItem[] = Array.isArray(json.listData) ? json.listData : [];
      setQuizzes(rawList);
      return rawList;
    } catch (err: any) {
      console.error('[useStudentQuiz] Error fetchQuizzes:', err);
      setQuizzesError(err.message || 'Gagal memuat kuis');
      return [];
    } finally {
      setLoadingQuizzes(false);
    }
  }, []);

  // ==============================================================
  // 2. FETCH DETAIL KUIS & BUTIR SOAL
  // ==============================================================
  const fetchQuizDetail = useCallback(async (quizId: number) => {
    if (!quizId) return null;
    setLoadingDetail(true);
    setDetailError(null);

    const token = getAuthToken();
    try {
      let res = await fetch(`/api/course-quiz?action=detail&quizId=${quizId}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        cache: 'no-store'
      });

      if (!res.ok && res.status === 404) {
        const baseUrl = getApiBaseUrl();
        res = await fetch(`${baseUrl}/detail/course_quiz/${quizId}`, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          cache: 'no-store'
        });
      }

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(json.error || json.message || `Gagal memuat detail kuis (Status ${res.status})`);
      }

      const detailData: QuizDetailData = {
        quiz: json?.data?.quiz || json?.quiz || {},
        questions: (json?.data?.questions || json?.questions || []).sort(
          (a: any, b: any) => (a.order_index || 0) - (b.order_index || 0)
        )
      };

      setActiveQuizDetail(detailData);
      return detailData;
    } catch (err: any) {
      console.error('[useStudentQuiz] Error fetchQuizDetail:', err);
      setDetailError(err.message || 'Gagal memuat detail soal kuis');
      return null;
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  // ==============================================================
  // 3. SUBMIT LEMBAR JAWABAN KUIS
  // ==============================================================
  const submitQuiz = useCallback(async (payload: QuizSubmitPayload): Promise<QuizSubmitResult | null> => {
    setIsSubmitting(true);
    setSubmitError(null);

    const token = getAuthToken();
    try {
      let res = await fetch('/api/course-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok && res.status === 404) {
        const baseUrl = getApiBaseUrl();
        res = await fetch(`${baseUrl}/submit/course_quiz`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      }

      const result: QuizSubmitResult = await res.json();

      if (!res.ok || !result.success) {
        throw new Error((result as any).error || (result as any).message || `Gagal mengumpulkan kuis (Status ${res.status})`);
      }

      setSubmitResult(result);
      return result;
    } catch (err: any) {
      console.error('[useStudentQuiz] Error submitQuiz:', err);
      setSubmitError(err.message || 'Terjadi kesalahan saat mengumpulkan kuis.');
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  // ==============================================================
  // 4. FETCH REVIEW HASIL KUIS (Butir Soal & Jawaban)
  // ==============================================================
  const fetchQuizResult = useCallback(async (params: {
    resultId?: number;
    quizId?: number;
    customerId?: number | string;
    attempt?: number;
    sort?: string;
    highest?: string;
  }): Promise<QuizResultDetail | null> => {
    const { resultId, quizId, customerId, attempt, sort, highest } = params;
    if (!resultId && (!quizId || !customerId)) {
      setReviewError('Parameter resultId atau quizId & customerId dibutuhkan.');
      return null;
    }

    setLoadingReview(true);
    setReviewError(null);
    const token = getAuthToken();

    try {
      const query = new URLSearchParams();
      query.append('action', 'review');
      if (resultId) query.append('resultId', String(resultId));
      if (quizId) query.append('quizId', String(quizId));
      if (customerId) query.append('customerId', String(customerId));
      if (attempt) query.append('attempt', String(attempt));
      if (sort) query.append('sort', sort);
      if (highest) query.append('highest', highest);

      const res = await fetch(`/api/course-quiz?${query.toString()}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        cache: 'no-store'
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || json.message || `Gagal memuat review kuis (${res.status})`);
      }

      const detail: QuizResultDetail = json.data || json;
      setQuizReview(detail);
      return detail;
    } catch (err: any) {
      console.error('[useStudentQuiz] Error fetchQuizResult:', err);
      setReviewError(err.message || 'Gagal memuat pembahasan kuis');
      return null;
    } finally {
      setLoadingReview(false);
    }
  }, []);

  // ==============================================================
  // 5. FETCH RIWAYAT PERCOBAAN KUIS (Attempt History)
  // ==============================================================
  const fetchQuizHistory = useCallback(async (quizId: number, customerId: number | string): Promise<QuizAttemptHistoryItem[]> => {
    if (!quizId || !customerId) return [];
    setLoadingHistory(true);
    setHistoryError(null);

    const token = getAuthToken();
    try {
      const res = await fetch(`/api/course-quiz?action=history&quizId=${quizId}&customerId=${customerId}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        cache: 'no-store'
      });

      const json = await res.json().catch(() => ({ data: [] }));
      if (!res.ok) {
        throw new Error(json.error || json.message || `Gagal memuat riwayat kuis (${res.status})`);
      }

      const list: QuizAttemptHistoryItem[] = Array.isArray(json.data) ? json.data : [];
      setQuizHistory(list);
      return list;
    } catch (err: any) {
      console.error('[useStudentQuiz] Error fetchQuizHistory:', err);
      setHistoryError(err.message || 'Gagal memuat riwayat percobaan');
      return [];
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  const resetQuizState = useCallback(() => {
    setActiveQuizDetail(null);
    setSubmitResult(null);
    setSubmitError(null);
    setDetailError(null);
    setQuizReview(null);
    setReviewError(null);
    setQuizHistory([]);
    setHistoryError(null);
  }, []);

  return {
    quizzes,
    loadingQuizzes,
    quizzesError,
    activeQuizDetail,
    loadingDetail,
    detailError,
    isSubmitting,
    submitResult,
    submitError,
    quizReview,
    loadingReview,
    reviewError,
    quizHistory,
    loadingHistory,
    historyError,
    fetchQuizzes,
    fetchQuizDetail,
    submitQuiz,
    fetchQuizResult,
    fetchQuizHistory,
    resetQuizState,
    setQuizzes,
    setQuizReview
  };
}
