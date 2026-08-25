import { describe, it, expect, vi, beforeEach } from 'vitest';
import { login, logout, getMe, listUsers } from './api';

describe('api wrapper (lib/server/api.ts)', () => {
	beforeEach(() => {
		vi.unstubAllGlobals();
	});

	it('login posts credentials as JSON and returns session_token + user on success', async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValue(
				new Response(JSON.stringify({ session_token: 'tok', user: { id: '1' } }), { status: 200 })
			);
		vi.stubGlobal('fetch', fetchMock);

		const result = await login('a@a.com', 'senha');

		expect(result).toEqual({ session_token: 'tok', user: { id: '1' } });
		const [url, init] = fetchMock.mock.calls[0];
		expect(String(url)).toContain('/auth/login');
		expect(init.method).toBe('POST');
		expect(JSON.parse(init.body)).toEqual({ email: 'a@a.com', password: 'senha' });
	});

	it('login returns null (não lança) em credenciais inválidas', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn().mockResolvedValue(new Response(null, { status: 401 }))
		);
		expect(await login('a@a.com', 'errada')).toBeNull();
	});

	it('login returns null (não lança) quando o backend está fora do ar', async () => {
		vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')));
		expect(await login('a@a.com', 'senha')).toBeNull();
	});

	it('getMe envia o token como header X-Session-Token', async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValue(new Response(JSON.stringify({ id: '1', email: 'a@a.com' }), { status: 200 }));
		vi.stubGlobal('fetch', fetchMock);

		await getMe('tok-abc');

		const [, init] = fetchMock.mock.calls[0];
		expect(init.headers['X-Session-Token']).toBe('tok-abc');
	});

	it('logout nunca lança, mesmo se a chamada ao backend falhar', async () => {
		vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
		await expect(logout('tok')).resolves.toBeUndefined();
	});

	it('listUsers lança em resposta não-2xx', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
		await expect(listUsers('tok')).rejects.toThrow();
	});
});
