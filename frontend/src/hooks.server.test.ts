import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handle } from './hooks.server';
import * as api from '$lib/server/api';
import { SESSION_COOKIE } from '$lib/server/session';

vi.mock('$lib/server/api', () => ({
	getMe: vi.fn()
}));

function makeEvent(token: string | undefined) {
	return {
		cookies: {
			get: vi.fn((name: string) => (name === SESSION_COOKIE ? token : undefined))
		},
		locals: {} as App.Locals
	};
}

describe('hooks.server handle', () => {
	beforeEach(() => {
		vi.resetAllMocks();
	});

	it('sets locals.user to null when there is no session cookie', async () => {
		const event = makeEvent(undefined);
		const resolve = vi.fn(async () => new Response());

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		await handle({ event, resolve } as any);

		expect(event.locals.user).toBeNull();
		expect(api.getMe).not.toHaveBeenCalled();
	});

	it('resolves the user via getMe when a session cookie is present', async () => {
		const user = {
			id: '1',
			email: 'a@a.com',
			full_name: 'A',
			is_master_admin: true,
			is_active: true,
			created_at: 'x'
		};
		vi.mocked(api.getMe).mockResolvedValue(user);
		const event = makeEvent('token-abc');
		const resolve = vi.fn(async () => new Response());

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		await handle({ event, resolve } as any);

		expect(api.getMe).toHaveBeenCalledWith('token-abc');
		expect(event.locals.user).toEqual(user);
	});

	it('sets locals.user to null when getMe fails (sessão inválida/expirada ou backend fora do ar)', async () => {
		vi.mocked(api.getMe).mockResolvedValue(null);
		const event = makeEvent('token-expirado');
		const resolve = vi.fn(async () => new Response());

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		await handle({ event, resolve } as any);

		expect(event.locals.user).toBeNull();
	});
});
