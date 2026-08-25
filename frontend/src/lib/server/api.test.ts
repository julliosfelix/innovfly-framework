import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
	login,
	logout,
	getMe,
	listUsers,
	createUser,
	deactivateUser,
	createTenant,
	createApplication,
	createMembership,
	grantApplicationAccess,
	listMemberships,
	listApplicationAccess
} from './api';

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

	it('createUser envia o payload e retorna o User criado', async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValue(new Response(JSON.stringify({ id: '1', email: 'a@a.com' }), { status: 200 }));
		vi.stubGlobal('fetch', fetchMock);

		const result = await createUser('tok', {
			email: 'a@a.com',
			password: 'senha',
			full_name: 'A',
			is_master_admin: false
		});

		expect(result).toEqual({ id: '1', email: 'a@a.com' });
		const [url, init] = fetchMock.mock.calls[0];
		expect(String(url)).toContain('/admin/users');
		expect(init.headers['X-Session-Token']).toBe('tok');
		expect(JSON.parse(init.body)).toEqual({
			email: 'a@a.com',
			password: 'senha',
			full_name: 'A',
			is_master_admin: false
		});
	});

	it('createUser retorna null (não lança) em conflito (email duplicado)', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
		const result = await createUser('tok', {
			email: 'a@a.com',
			password: 'senha',
			full_name: 'A',
			is_master_admin: false
		});
		expect(result).toBeNull();
	});

	it('deactivateUser chama o endpoint correto com o id do User', async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValue(new Response(JSON.stringify({ id: 'u1', is_active: false }), { status: 200 }));
		vi.stubGlobal('fetch', fetchMock);

		const result = await deactivateUser('tok', 'u1');

		expect(result).toEqual({ id: 'u1', is_active: false });
		const [url, init] = fetchMock.mock.calls[0];
		expect(String(url)).toContain('/admin/users/u1/deactivate');
		expect(init.method).toBe('POST');
	});

	it('createTenant envia { name } e retorna o Tenant criado', async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValue(new Response(JSON.stringify({ id: 't1', name: 'Shot Gastrobar' }), { status: 200 }));
		vi.stubGlobal('fetch', fetchMock);

		const result = await createTenant('tok', 'Shot Gastrobar');

		expect(result).toEqual({ id: 't1', name: 'Shot Gastrobar' });
		const [, init] = fetchMock.mock.calls[0];
		expect(JSON.parse(init.body)).toEqual({ name: 'Shot Gastrobar' });
	});

	it('createApplication envia slug e nome', async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValue(
				new Response(JSON.stringify({ id: 'a1', slug: 'comprasfly', name: 'ComprasFly' }), { status: 200 })
			);
		vi.stubGlobal('fetch', fetchMock);

		await createApplication('tok', { slug: 'comprasfly', name: 'ComprasFly' });

		const [, init] = fetchMock.mock.calls[0];
		expect(JSON.parse(init.body)).toEqual({ slug: 'comprasfly', name: 'ComprasFly' });
	});

	it('createMembership envia user_id e tenant_id', async () => {
		const fetchMock = vi
			.fn()
			.mockResolvedValue(
				new Response(JSON.stringify({ id: 'm1', user_id: 'u1', tenant_id: 't1' }), { status: 200 })
			);
		vi.stubGlobal('fetch', fetchMock);

		await createMembership('tok', { user_id: 'u1', tenant_id: 't1' });

		const [url, init] = fetchMock.mock.calls[0];
		expect(String(url)).toContain('/admin/memberships');
		expect(JSON.parse(init.body)).toEqual({ user_id: 'u1', tenant_id: 't1' });
	});

	it('grantApplicationAccess chama o endpoint da membership com application_id no corpo', async () => {
		const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: 'granted' }), { status: 200 }));
		vi.stubGlobal('fetch', fetchMock);

		const result = await grantApplicationAccess('tok', 'm1', 'a1');

		expect(result).toBe(true);
		const [url, init] = fetchMock.mock.calls[0];
		expect(String(url)).toContain('/admin/memberships/m1/applications');
		expect(JSON.parse(init.body)).toEqual({ application_id: 'a1' });
	});

	it('grantApplicationAccess retorna false (não lança) em conflito', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
		expect(await grantApplicationAccess('tok', 'm1', 'a1')).toBe(false);
	});

	it('listMemberships lança em resposta não-2xx', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
		await expect(listMemberships('tok')).rejects.toThrow();
	});

	it('listApplicationAccess chama o endpoint da membership certa', async () => {
		const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify([]), { status: 200 }));
		vi.stubGlobal('fetch', fetchMock);

		await listApplicationAccess('tok', 'm1');

		const [url] = fetchMock.mock.calls[0];
		expect(String(url)).toContain('/admin/memberships/m1/applications');
	});
});
