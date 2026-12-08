import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, borrowEquipment, listEquipment, returnEquipment } from './api';
import type { Equipment } from './types';

const laptop: Equipment = {
  id: 1,
  name: 'Laptop',
  category: 'Ordinateur',
  available: true,
  borrowerFirstName: null,
  borrowerLastName: null,
  borrowedAt: null,
  lastReturnedAt: null,
};

function jsonResponse(status: number, body: unknown, contentType = 'application/json'): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': contentType } });
}

function mockFetch(response: Response | Error) {
  const fetchMock = vi.fn(() => (response instanceof Error ? Promise.reject(response) : Promise.resolve(response)));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function caught(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    return error as ApiError;
  }
  throw new Error('Expected the call to fail');
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('listEquipment', () => {
  it('returns the equipment array on 200', async () => {
    const fetchMock = mockFetch(jsonResponse(200, [laptop]));

    await expect(listEquipment()).resolves.toEqual([laptop]);
    expect(fetchMock).toHaveBeenCalledWith('/api/equipment', expect.objectContaining({ headers: expect.anything() }));
  });

  it('returns an empty array on 200 []', async () => {
    mockFetch(jsonResponse(200, []));
    await expect(listEquipment()).resolves.toEqual([]);
  });
});

describe('borrowEquipment', () => {
  it('sends a PUT with the borrower as JSON and returns the updated equipment on 200', async () => {
    const borrowed = { ...laptop, available: false, borrowerFirstName: 'Ada', borrowerLastName: 'Lovelace', borrowedAt: '2026-12-08' };
    const fetchMock = mockFetch(jsonResponse(200, borrowed));

    await expect(borrowEquipment(1, { firstName: 'Ada', lastName: 'Lovelace' })).resolves.toEqual(borrowed);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/equipment/1/borrow');
    expect(init.method).toBe('PUT');
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' });
    expect(JSON.parse(init.body as string)).toEqual({ firstName: 'Ada', lastName: 'Lovelace' });
  });

  it('exposes ProblemDetail field errors on 400', async () => {
    mockFetch(
      jsonResponse(
        400,
        { status: 400, detail: 'Request validation failed', errors: [{ field: 'firstName', message: 'must not be blank' }] },
        'application/problem+json',
      ),
    );

    const error = await caught(borrowEquipment(1, { firstName: ' ', lastName: 'Lovelace' }));
    expect(error.status).toBe(400);
    expect(error.detail).toBe('Request validation failed');
    expect(error.fieldErrors).toEqual([{ field: 'firstName', message: 'must not be blank' }]);
  });

  it('reports 409 when the equipment is already borrowed', async () => {
    mockFetch(jsonResponse(409, { status: 409, detail: 'Equipment 1 is already borrowed' }, 'application/problem+json'));

    const error = await caught(borrowEquipment(1, { firstName: 'Ada', lastName: 'Lovelace' }));
    expect(error.status).toBe(409);
    expect(error.detail).toBe('Equipment 1 is already borrowed');
    expect(error.fieldErrors).toEqual([]);
  });

  it('reports 404 when the equipment does not exist', async () => {
    mockFetch(jsonResponse(404, { status: 404, detail: 'Equipment 99 not found' }, 'application/problem+json'));

    const error = await caught(borrowEquipment(99, { firstName: 'Ada', lastName: 'Lovelace' }));
    expect(error.status).toBe(404);
  });

  it('returns a generic error when the error body is not JSON', async () => {
    mockFetch(new Response('Bad gateway', { status: 502, headers: { 'Content-Type': 'text/plain' } }));

    const error = await caught(borrowEquipment(1, { firstName: 'Ada', lastName: 'Lovelace' }));
    expect(error.status).toBe(502);
    expect(error.detail).toBeUndefined();
    expect(error.fieldErrors).toEqual([]);
  });
});

describe('returnEquipment', () => {
  it('sends a PUT without body and returns the updated equipment on 200', async () => {
    const returned = { ...laptop, lastReturnedAt: '2026-12-08' };
    const fetchMock = mockFetch(jsonResponse(200, returned));

    await expect(returnEquipment(1)).resolves.toEqual(returned);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/equipment/1/return');
    expect(init.method).toBe('PUT');
    expect(init.body).toBeUndefined();
  });

  it('reports 409 when the equipment is not borrowed', async () => {
    mockFetch(jsonResponse(409, { status: 409, detail: 'Equipment 1 is not borrowed' }, 'application/problem+json'));
    expect((await caught(returnEquipment(1))).status).toBe(409);
  });

  it('reports 404 when the equipment does not exist', async () => {
    mockFetch(jsonResponse(404, { status: 404, detail: 'Equipment 99 not found' }, 'application/problem+json'));
    expect((await caught(returnEquipment(99))).status).toBe(404);
  });

  it('reports status 0 when the server cannot be reached', async () => {
    mockFetch(new TypeError('Failed to fetch'));
    expect((await caught(returnEquipment(1))).status).toBe(0);
  });
});
