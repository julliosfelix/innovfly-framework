import { describe, it, expect, vi, beforeEach } from 'vitest';
import { isActionFailure } from '@sveltejs/kit';
import { actions } from './+page.server';
import * as api from '$lib/server/api';

vi.mock('$lib/server/api', () => ({
	createUser: vi.fn(),
	deactivateUser: vi.fn(),
	listUsers: vi.fn()
}));

function makeEvent(formEntries: Record<string, string>) {
	const formData = new FormData();
	for (const [key, value] of Object.entries(formEntries)) {
		formData.set(key, value);
	}
	return {
		request: { formData: async () => formData },
		cookies: { get: vi.fn(() => 'tok') }
	};
}

describe('users page actions', () => {
	beforeEach(() => vi.resetAllMocks());

	it('create falha com 400 se faltar campo obrigatório', async () => {
		const event = makeEvent({ email: '', password: '', full_name: '' });
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.create(event as any);

		expect(isActionFailure(result)).toBe(true);
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		expect((result as any).status).toBe(400);
		expect(api.createUser).not.toHaveBeenCalled();
	});

	it('create passa is_master_admin=true quando o checkbox está marcado', async () => {
		vi.mocked(api.createUser).mockResolvedValue({
			id: '1',
			email: 'a@a.com',
			full_name: 'A',
			is_master_admin: true,
			is_active: true,
			created_at: 'x'
		});
		const event = makeEvent({
			email: 'a@a.com',
			password: 'senha',
			full_name: 'A',
			is_master_admin: 'on'
		});

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.create(event as any);

		expect(result).toEqual({ success: true });
		expect(api.createUser).toHaveBeenCalledWith('tok', {
			email: 'a@a.com',
			password: 'senha',
			full_name: 'A',
			is_master_admin: true
		});
	});

	it('create falha com 400 quando o backend recusa (ex.: email duplicado)', async () => {
		vi.mocked(api.createUser).mockResolvedValue(null);
		const event = makeEvent({ email: 'a@a.com', password: 'senha', full_name: 'A' });

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.create(event as any);

		expect(isActionFailure(result)).toBe(true);
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		expect((result as any).status).toBe(400);
	});

	it('deactivate falha com 400 sem user_id', async () => {
		const event = makeEvent({});
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.deactivate(event as any);

		expect(isActionFailure(result)).toBe(true);
		expect(api.deactivateUser).not.toHaveBeenCalled();
	});

	it('deactivate chama deactivateUser com o id enviado', async () => {
		vi.mocked(api.deactivateUser).mockResolvedValue({
			id: 'u1',
			email: 'a@a.com',
			full_name: 'A',
			is_master_admin: false,
			is_active: false,
			created_at: 'x'
		});
		const event = makeEvent({ user_id: 'u1' });

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.deactivate(event as any);

		expect(result).toEqual({ success: true });
		expect(api.deactivateUser).toHaveBeenCalledWith('tok', 'u1');
	});

	it('deactivate falha com 400 quando o backend recusa (ex.: alvo é Master Admin, 409)', async () => {
		// deactivateUser() só retorna null|User — não distingue o motivo (404 vs 409).
		// A UI já esconde o botão para Master Admin; isto cobre quem contornar a UI.
		vi.mocked(api.deactivateUser).mockResolvedValue(null);
		const event = makeEvent({ user_id: 'master-1' });

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.deactivate(event as any);

		expect(isActionFailure(result)).toBe(true);
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		expect((result as any).status).toBe(400);
	});
});
