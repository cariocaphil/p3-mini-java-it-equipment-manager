import type { Borrower, Equipment, FieldError } from './types';

/** Relative URL: works behind the Vite dev proxy and when served by Spring Boot. */
const BASE_URL = '/api/equipment';

/**
 * Error raised for any unsuccessful call.
 * status 0 means the backend could not be reached (network failure).
 * For 400/404/409 the backend sends a ProblemDetail: detail and errors[] are extracted when present.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly detail?: string;
  readonly fieldErrors: FieldError[];

  constructor(status: number, detail?: string, fieldErrors: FieldError[] = []) {
    super(detail ?? `HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, headers: { Accept: 'application/json', ...init?.headers } });
  } catch {
    throw new ApiError(0);
  }
  if (!response.ok) {
    throw await toApiError(response);
  }
  return (await response.json()) as T;
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body: unknown = await response.json();
    if (body && typeof body === 'object') {
      const problem = body as { detail?: unknown; errors?: unknown };
      const detail = typeof problem.detail === 'string' ? problem.detail : undefined;
      const fieldErrors = Array.isArray(problem.errors)
        ? problem.errors.filter(
            (e): e is FieldError =>
              !!e && typeof e === 'object' && typeof e.field === 'string' && typeof e.message === 'string',
          )
        : [];
      return new ApiError(response.status, detail, fieldErrors);
    }
  } catch {
    // Body is empty or not JSON: fall through to a generic error.
  }
  return new ApiError(response.status);
}

export function listEquipment(): Promise<Equipment[]> {
  return request<Equipment[]>(BASE_URL);
}

export function borrowEquipment(id: number, borrower: Borrower): Promise<Equipment> {
  return request<Equipment>(`${BASE_URL}/${id}/borrow`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(borrower),
  });
}

export function returnEquipment(id: number): Promise<Equipment> {
  return request<Equipment>(`${BASE_URL}/${id}/return`, { method: 'PUT' });
}
