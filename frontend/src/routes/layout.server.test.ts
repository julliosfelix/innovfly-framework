import { describe, it, expect } from 'vitest';
import { isRedirect } from '@sveltejs/kit';
import { load } from './+layout.server';

const user = {
	id: '1',
	email: 'a@a.com',
	full_name: 'A',
	is_master_admin: true,
	is_active: true,
	created_at: 'x'
};

describe('root layout guard', () => {
	it('redirects unauthenticated users to /login', async () => {
		try {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			await load({ locals: { user: null }, url: new URL('http://localhost/') } as any);
			expect.unreachable();
		} catch (e) {
			expect(isRedirect(e)).toBe(true);
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			expect((e as any).location).toBe('/login');
		}
	});

	it('allows unauthenticated access to /login without redirecting', async () => {
		const result = await load({
			locals: { user: null },
			url: new URL('http://localhost/login')
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} as any);
		expect(result).toEqual({ user: null });
	});

	it('redirects an already-authenticated user away from /login', async () => {
		try {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			await load({ locals: { user }, url: new URL('http://localhost/login') } as any);
			expect.unreachable();
		} catch (e) {
			expect(isRedirect(e)).toBe(true);
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			expect((e as any).location).toBe('/');
		}
	});

	it('lets an authenticated user through to a protected route', async () => {
		const result = await load({
			locals: { user },
			url: new URL('http://localhost/users')
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
		} as any);
		expect(result).toEqual({ user });
	});
});
