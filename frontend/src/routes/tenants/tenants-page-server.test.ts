import { describe, it, expect, vi, beforeEach } from 'vitest';
import { isActionFailure } from '@sveltejs/kit';
import { actions } from './+page.server';
import * as api from '$lib/server/api';

vi.mock('$lib/server/api', () => ({
	createTenant: vi.fn(),
	listTenants: vi.fn()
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

describe('tenants page actions', () => {
	beforeEach(() => vi.resetAllMocks());

	it('create falha com 400 sem nome', async () => {
		const event = makeEvent({ name: '' });
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.create(event as any);

		expect(isActionFailure(result)).toBe(true);
		expect(api.createTenant).not.toHaveBeenCalled();
	});

	it('create chama createTenant com o nome enviado', async () => {
		vi.mocked(api.createTenant).mockResolvedValue({
			id: 't1',
			name: 'Shot Gastrobar',
			is_active: true,
			created_at: 'x'
		});
		const event = makeEvent({ name: 'Shot Gastrobar' });

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.create(event as any);

		expect(result).toEqual({ success: true });
		expect(api.createTenant).toHaveBeenCalledWith('tok', 'Shot Gastrobar');
	});

	it('create falha com 400 quando o backend recusa', async () => {
		vi.mocked(api.createTenant).mockResolvedValue(null);
		const event = makeEvent({ name: 'Shot Gastrobar' });

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.create(event as any);

		expect(isActionFailure(result)).toBe(true);
	});
});
