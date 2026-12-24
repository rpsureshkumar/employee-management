import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, NETWORK_ERROR_MESSAGE } from './client';

afterEach(() => vi.unstubAllGlobals());

describe('api client', () => {
  it('gives the caller the exact message of a 409 response', async () => {
    const body = { status: 409, message: 'Email already in use', fieldErrors: { email: 'Taken' } };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 409 })));

    const error = await api.get('/employees').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).message).toBe('Email already in use');
    expect((error as ApiError).fieldErrors).toEqual({ email: 'Taken' });
  });

  it('reports a network failure with the unreachable-server message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(api.get('/employees')).rejects.toMatchObject({ message: NETWORK_ERROR_MESSAGE });
  });

  it('returns parsed JSON on success', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[1,2]', { status: 200 })));
    await expect(api.get('/x')).resolves.toEqual([1, 2]);
  });
});
