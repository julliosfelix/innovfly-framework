import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createTenant, listTenants } from '$lib/server/api';
import { SESSION_COOKIE } from '$lib/server/session';

export const load: PageServerLoad = async ({ cookies }) => {
	const token = cookies.get(SESSION_COOKIE) as string;
	const tenants = await listTenants(token);
	return { tenants };
};

export const actions: Actions = {
	create: async ({ request, cookies }) => {
		const token = cookies.get(SESSION_COOKIE) as string;
		const data = await request.formData();
		const name = String(data.get('name') ?? '').trim();

		if (!name) {
			return fail(400, { error: 'Informe o nome do Tenant.' });
		}

		const tenant = await createTenant(token, name);
		if (!tenant) {
			return fail(400, { error: 'Não foi possível criar o Tenant.' });
		}

		return { success: true };
	}
};
