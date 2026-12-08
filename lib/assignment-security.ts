import { cookies } from 'next/headers';
import { API_BASE_URL } from '@/lib/config';

export interface AuthenticatedStudentSession {
  customerId: number;
}

/**
 * Resolve Katib backend base URL for server-side assignment proxy routes.
 */
export function getAssignmentBackendBaseUrl(): string {
  const raw =
    API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://dev.katib.cloud';
  return raw.replace(/\/+$/, '');
}

/**
 * Retrieve server-side Katib bearer token (prefers non-public env var).
 */
export function getAssignmentServiceToken(): string | undefined {
  return (
    process.env.KATIB_SERVICE_TOKEN ||
    process.env.NEXT_PUBLIC_CUSTOMER_UPDATE_TOKEN
  );
}

/**
 * Verify active student session from HTTP cookies (auth_session + session_expires_at).
 * Returns authenticated numeric customerId or null if missing/expired/invalid.
 */
export async function getAuthenticatedStudentSession(): Promise<AuthenticatedStudentSession | null> {
  const cookieStore = await cookies();
  const rawSessionId =
    cookieStore.get('auth_session')?.value ||
    cookieStore.get('token')?.value;
  const rawExpiresAt = cookieStore.get('session_expires_at')?.value;

  if (!rawSessionId) {
    return null;
  }

  const customerId = Number(rawSessionId);

  if (!Number.isInteger(customerId) || customerId <= 0) {
    return null;
  }

  if (rawExpiresAt) {
    const expiresAt = Number(rawExpiresAt);
    if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
      return null;
    }
  }

  return { customerId };
}

/**
 * Validate optional URL fields so only safe http(s) URLs are accepted.
 */
export function isValidHttpUrlOrEmpty(value: unknown): boolean {
  if (value === undefined || value === null || value === '') {
    return true;
  }
  if (typeof value !== 'string') {
    return false;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Verify that an assignment belongs to the authenticated customerId before PUT/DELETE.
 */
export async function verifyAssignmentOwnership(
  baseUrl: string,
  serviceToken: string,
  customerId: number,
  assignmentId: number,
): Promise<boolean> {
  const maxPagesToScan = 20;

  for (let page = 1; page <= maxPagesToScan; page++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
      const res = await fetch(
        `${baseUrl}/table/course_assignment/${customerId}/${page}`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${serviceToken}`,
          },
          cache: 'no-store',
          signal: controller.signal,
        },
      );
      clearTimeout(timeoutId);

      if (!res.ok) {
        return false;
      }

      const data = await res.json().catch(() => null);
      const rows = Array.isArray(data?.tableData) ? data.tableData : [];

      const ownsTarget = rows.some(
        (item: { assignment_id?: unknown }) =>
          Number(item?.assignment_id) === assignmentId,
      );
      if (ownsTarget) {
        return true;
      }

      const totalPages = Number(data?.totalPages) || 1;
      if (page >= totalPages || rows.length === 0) {
        return false;
      }
    } catch {
      clearTimeout(timeoutId);
      return false;
    }
  }

  return false;
}
