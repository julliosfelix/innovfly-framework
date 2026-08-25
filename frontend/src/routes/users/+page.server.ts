import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createUser, deactivateUser, listUsers } from '$lib/server/api';
import { SESSION_COOKIE } from '$lib/server/session';

export const load: PageServerLoad = async ({ cookies }) => {
	// Garantido presente: +layout.server.ts já redirecionou para /login
	// se não houvesse sessão válida.
	const token = cookies.get(SESSION_COOKIE) as string;
	const users = await listUsers(token);
	return { users };
};

export const actions: Actions = {
	create: async ({ request, cookies }) => {
		const token = cookies.get(SESSION_COOKIE) as string;
		const data = await request.formData();
		const email = String(data.get('email') ?? '').trim();
		const password = String(data.get('password') ?? '');
		const full_name = String(data.get('full_name') ?? '').trim();
		const is_master_admin = data.get('is_master_admin') === 'on';

		if (!email || !password || !full_name) {
			return fail(400, { error: 'Preencha email, senha e nome.' });
		}

		const user = await createUser(token, { email, password, full_name, is_master_admin });
		if (!user) {
			return fail(400, { error: 'Não foi possível criar o User (email já cadastrado?).' });
		}

		return { success: true };
	},

	deactivate: async ({ request, cookies }) => {
		const token = cookies.get(SESSION_COOKIE) as string;
		const data = await request.formData();
		const userId = String(data.get('user_id') ?? '');

		if (!userId) {
			return fail(400, { error: 'user_id ausente.' });
		}

		const user = await deactivateUser(token, userId);
		if (!user) {
			return fail(400, { error: 'Não foi possível inativar este User.' });
		}

		return { success: true };
	}
};
