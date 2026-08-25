import { describe, it, expect, vi, beforeEach } from 'vitest';
import { isActionFailure } from '@sveltejs/kit';
import { actions } from './+page.server';
import * as api from '$lib/server/api';

vi.mock('$lib/server/api', () => ({
	createApplication: vi.fn(),
	listApplications: vi.fn()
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

describe('applications page actions', () => {
	beforeEach(() => vi.resetAllMocks());

	it('create falha com 400 sem slug ou nome', async () => {
		const event = makeEvent({ slug: '', name: '' });
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.create(event as any);

		expect(isActionFailure(result)).toBe(true);
		expect(api.createApplication).not.toHaveBeenCalled();
	});

	it('create chama createApplication com slug e nome', async () => {
		vi.mocked(api.createApplication).mockResolvedValue({
			id: 'a1',
			slug: 'comprasfly',
			name: 'ComprasFly',
			created_at: 'x'
		});
		const event = makeEvent({ slug: 'comprasfly', name: 'ComprasFly' });

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.create(event as any);

		expect(result).toEqual({ success: true });
		expect(api.createApplication).toHaveBeenCalledWith('tok', {
			slug: 'comprasfly',
			name: 'ComprasFly'
		});
	});

	it('create falha com 400 quando o backend recusa (slug duplicado)', async () => {
		vi.mocked(api.createApplication).mockResolvedValue(null);
		const event = makeEvent({ slug: 'comprasfly', name: 'ComprasFly' });

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const result = await actions.create(event as any);

		expect(isActionFailure(result)).toBe(true);
	});
});
