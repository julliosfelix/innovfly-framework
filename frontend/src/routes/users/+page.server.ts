import type { PageServerLoad } from './$types';
import { listUsers } from '$lib/server/api';
import { SESSION_COOKIE } from '$lib/server/session';

export const load: PageServerLoad = async ({ cookies }) => {
	// Garantido presente: +layout.server.ts já redirecionou para /login
	// se não houvesse sessão válida.
	const token = cookies.get(SESSION_COOKIE) as string;
	const users = await listUsers(token);
	return { users };
};
