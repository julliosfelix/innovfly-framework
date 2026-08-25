import { dev } from '$app/environment';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { login } from '$lib/server/api';
import { SESSION_COOKIE } from '$lib/server/session';

/** 12h — mesmo prazo de expiração da Session no backend (iam/models.py). */
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const data = await request.formData();
		const email = String(data.get('email') ?? '').trim();
		const password = String(data.get('password') ?? '');

		if (!email || !password) {
			return fail(400, { error: 'Informe email e senha.' });
		}

		const result = await login(email, password);
		if (!result) {
			return fail(401, { error: 'Credenciais inválidas.' });
		}

		cookies.set(SESSION_COOKIE, result.session_token, {
			path: '/',
			httpOnly: true,
			secure: !dev,
			sameSite: 'lax',
			maxAge: SESSION_MAX_AGE_SECONDS
		});

		redirect(303, '/');
	}
};
