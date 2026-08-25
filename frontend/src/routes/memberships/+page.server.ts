import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	createMembership,
	grantApplicationAccess,
	listApplicationAccess,
	listApplications,
	listMemberships,
	listTenants,
	listUsers,
	type ApplicationAccessRead
} from '$lib/server/api';
import { SESSION_COOKIE } from '$lib/server/session';

export const load: PageServerLoad = async ({ cookies }) => {
	const token = cookies.get(SESSION_COOKIE) as string;
	const [memberships, users, tenants, applications] = await Promise.all([
		listMemberships(token),
		listUsers(token),
		listTenants(token),
		listApplications(token)
	]);

	const accessByMembership: Record<string, ApplicationAccessRead[]> = {};
	for (const membership of memberships) {
		accessByMembership[membership.id] = await listApplicationAccess(token, membership.id);
	}

	return { memberships, users, tenants, applications, accessByMembership };
};

export const actions: Actions = {
	createMembership: async ({ request, cookies }) => {
		const token = cookies.get(SESSION_COOKIE) as string;
		const data = await request.formData();
		const user_id = String(data.get('user_id') ?? '');
		const tenant_id = String(data.get('tenant_id') ?? '');

		if (!user_id || !tenant_id) {
			return fail(400, { error: 'Selecione User e Tenant.' });
		}

		const membership = await createMembership(token, { user_id, tenant_id });
		if (!membership) {
			return fail(400, { error: 'Não foi possível criar a Membership (já existe?).' });
		}

		return { success: true };
	},

	grantAccess: async ({ request, cookies }) => {
		const token = cookies.get(SESSION_COOKIE) as string;
		const data = await request.formData();
		const membership_id = String(data.get('membership_id') ?? '');
		const application_id = String(data.get('application_id') ?? '');

		if (!membership_id || !application_id) {
			return fail(400, { error: 'Selecione a Application.' });
		}

		const granted = await grantApplicationAccess(token, membership_id, application_id);
		if (!granted) {
			return fail(400, { error: 'Não foi possível conceder o acesso (já concedido?).' });
		}

		return { success: true };
	}
};
