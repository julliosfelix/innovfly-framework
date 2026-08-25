import { describe, it, expect, vi, beforeEach } from 'vitest';
import { isActionFailure } from '@sveltejs/kit';
import { actions } from './+page.server';
import * as api from '$lib/server/api';

vi.mock('$lib/server/api', () => ({
	createMembership: vi.fn(),
	grantApplicationAccess: vi.fn(),
	listApplicationAccess: vi.fn(),
	listApplications: vi.fn(),
	listMemberships: vi.fn(),
	listTenants: vi.fn(),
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

describe('memberships page actions', () => {
	beforeEach(() => vi.resetAllMocks());

	it('createMembership falha com 400 sem user_id ou tenant_id', async () => {
		const event = makeEvent({ user_id: '', tenant_id: '' });
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.createMembership(event as any);

		expect(isActionFailure(result)).toBe(true);
		expect(api.createMembership).not.toHaveBeenCalled();
	});

	it('createMembership chama createMembership com user_id e tenant_id', async () => {
		vi.mocked(api.createMembership).mockResolvedValue({
			id: 'm1',
			user_id: 'u1',
			tenant_id: 't1',
			is_active: true,
			created_at: 'x'
		});
		const event = makeEvent({ user_id: 'u1', tenant_id: 't1' });

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.createMembership(event as any);

		expect(result).toEqual({ success: true });
		expect(api.createMembership).toHaveBeenCalledWith('tok', { user_id: 'u1', tenant_id: 't1' });
	});

	it('createMembership falha com 400 quando já existe o vínculo', async () => {
		vi.mocked(api.createMembership).mockResolvedValue(null);
		const event = makeEvent({ user_id: 'u1', tenant_id: 't1' });

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.createMembership(event as any);

		expect(isActionFailure(result)).toBe(true);
	});

	it('grantAccess falha com 400 sem membership_id ou application_id', async () => {
		const event = makeEvent({ membership_id: '', application_id: '' });
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.grantAccess(event as any);

		expect(isActionFailure(result)).toBe(true);
		expect(api.grantApplicationAccess).not.toHaveBeenCalled();
	});

	it('grantAccess chama grantApplicationAccess com os ids corretos', async () => {
		vi.mocked(api.grantApplicationAccess).mockResolvedValue(true);
		const event = makeEvent({ membership_id: 'm1', application_id: 'a1' });

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.grantAccess(event as any);

		expect(result).toEqual({ success: true });
		expect(api.grantApplicationAccess).toHaveBeenCalledWith('tok', 'm1', 'a1');
	});

	it('grantAccess falha com 400 quando o backend recusa (já concedido)', async () => {
		vi.mocked(api.grantApplicationAccess).mockResolvedValue(false);
		const event = makeEvent({ membership_id: 'm1', application_id: 'a1' });

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.grantAccess(event as any);

		expect(isActionFailure(result)).toBe(true);
	});
});
