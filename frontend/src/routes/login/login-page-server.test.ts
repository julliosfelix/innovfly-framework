import { describe, it, expect, vi, beforeEach } from 'vitest';
import { isRedirect, isActionFailure } from '@sveltejs/kit';
import { actions } from './+page.server';
import * as api from '$lib/server/api';

vi.mock('$lib/server/api', () => ({
	login: vi.fn()
}));

function makeRequestEvent(formEntries: Record<string, string>) {
	const formData = new FormData();
	for (const [key, value] of Object.entries(formEntries)) {
		formData.set(key, value);
	}

	const cookies = { set: vi.fn(), get: vi.fn(), delete: vi.fn() };
	return {
		request: { formData: async () => formData },
		cookies
	};
}

describe('login action', () => {
	beforeEach(() => vi.resetAllMocks());

	it('fails with 400 when email or password is missing', async () => {
		const event = makeRequestEvent({ email: '', password: '' });
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.default(event as any);

		expect(isActionFailure(result)).toBe(true);
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		expect((result as any).status).toBe(400);
		expect(api.login).not.toHaveBeenCalled();
	});

	it('fails with 401 and does not set a cookie on invalid credentials', async () => {
		vi.mocked(api.login).mockResolvedValue(null);
		const event = makeRequestEvent({ email: 'a@a.com', password: 'errada' });

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.default(event as any);

		expect(isActionFailure(result)).toBe(true);
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		expect((result as any).status).toBe(401);
		expect(event.cookies.set).not.toHaveBeenCalled();
	});

	it('sets an httpOnly session cookie and redirects to / on success', async () => {
		vi.mocked(api.login).mockResolvedValue({
			session_token: 'tok-123',
			user: {
				id: '1',
				email: 'a@a.com',
				full_name: 'A',
				is_master_admin: true,
				is_active: true,
				created_at: 'x'
			}
		});
		const event = makeRequestEvent({ email: 'a@a.com', password: 'certa' });

		try {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			await actions.default(event as any);
			expect.unreachable();
		} catch (e) {
			expect(isRedirect(e)).toBe(true);
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			expect((e as any).location).toBe('/');
		}

		expect(event.cookies.set).toHaveBeenCalledWith(
			'innovfly_session',
			'tok-123',
			expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' })
		);
	});
});
