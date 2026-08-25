import type { PageServerLoad } from './$types';
import { listTenants } from '$lib/server/api';
import { SESSION_COOKIE } from '$lib/server/session';

export const load: PageServerLoad = async ({ cookies }) => {
	const token = cookies.get(SESSION_COOKIE) as string;
	const tenants = await listTenants(token);
	return { tenants };
};
