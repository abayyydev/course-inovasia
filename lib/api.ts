export const getApiBaseUrl = (): string => {
  const envUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
  if (envUrl && envUrl.includes('katib.cloud')) {
    return envUrl;
  }

  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    // Lingkungan staging/dev: domain berawalan dev., staging., master., atau vercel.app
    if (
      hostname.includes('dev.') ||
      hostname.includes('staging.') ||
      hostname.includes('master.') ||
      hostname.includes('vercel.app')
    ) {
      return envUrl || 'https://dev.katib.cloud';
    }

    // Domain produksi resmi inovasia (non-staging)
    if (hostname.includes('inovasia.co.id')) {
      return envUrl || 'https://prod.katib.cloud';
    }

    // Localhost / local dev: gunakan envUrl atau fallback ke dev.katib.cloud untuk aset remote
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.includes('local') ||
      hostname.includes('test')
    ) {
      return envUrl && !envUrl.includes('localhost') ? envUrl : 'https://dev.katib.cloud';
    }
  }

  return envUrl && !envUrl.includes('localhost')
    ? envUrl
    : (process.env.NODE_ENV === 'production' ? 'https://prod.katib.cloud' : 'https://dev.katib.cloud');
};

export const API_BASE_URL = getApiBaseUrl();
export const BASE_URL = API_BASE_URL;

export function buildAuthHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

export function buildJsonHeaders(token?: string): Record<string, string> {
  return buildAuthHeaders(token);
}

export function buildMultipartHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

export async function readApiResponse<T>(
  response: Response,
): Promise<T | string | null> {
  const contentType = response.headers.get('content-type') || '';
  const text = await response.text();

  if (!text) return null;

  if (contentType.includes('application/json')) {
    return JSON.parse(text) as T;
  }

  return text;
}

export async function requestJson<T>(
  url: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  const result = await readApiResponse<{
    message?: string;
    error?: string;
    data?: {
      message?: string;
    };
  }>(response);

  if (!response.ok) {
    const message =
      typeof result === 'object' && result !== null
        ? result.message ||
          result.error ||
          result.data?.message ||
          `HTTP error! status: ${response.status}`
        : `HTTP error! status: ${response.status}`;

    throw new Error(message);
  }

  return result as T;
}
