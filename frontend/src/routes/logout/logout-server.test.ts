import { describe, it, expect, vi, beforeEach } from 'vitest';
import { isRedirect } from '@sveltejs/kit';
import { POST } from './+server';
import * as api from '$lib/server/api';

vi.mock('$lib/server/api', () => ({
	logout: vi.fn()
}));

describe('logout endpoint', () => {
	beforeEach(() => vi.resetAllMocks());

	it('calls backend logout with the current token, clears the cookie, and redirects to /login', async () => {
		vi.mocked(api.logout).mockResolvedValue(undefined);
		const cookies = { get: vi.fn(() => 'tok-123'), delete: vi.fn() };

		try {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			await POST({ cookies } as any);
			expect.unreachable();
		} catch (e) {
			expect(isRedirect(e)).toBe(true);
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			expect((e as any).location).toBe('/login');
		}

		expect(api.logout).toHaveBeenCalledWith('tok-123');
		expect(cookies.delete).toHaveBeenCalledWith('innovfly_session', { path: '/' });
	});

	it('still clears the cookie and redirects even without an existing session cookie', async () => {
		const cookies = { get: vi.fn(() => undefined), delete: vi.fn() };

		try {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			await POST({ cookies } as any);
			expect.unreachable();
		} catch (e) {
			expect(isRedirect(e)).toBe(true);
		}

		expect(api.logout).not.toHaveBeenCalled();
		expect(cookies.delete).toHaveBeenCalled();
	});
});
