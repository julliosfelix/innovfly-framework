import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { logout } from '$lib/server/api';
import { SESSION_COOKIE } from '$lib/server/session';

/**
 * POST, não GET: SvelteKit's default CSRF check (kit.csrf.checkOrigin,
 * ligado por padrão) verifica o header Origin em POST/PUT/PATCH/DELETE
 * com content-type de formulário — cobre esta rota sem nenhuma biblioteca
 * extra (ver plano de implementação, seção CSRF).
 */
export const POST: RequestHandler = async ({ cookies }) => {
	const token = cookies.get(SESSION_COOKIE);
	if (token) {
		await logout(token);
	}
	cookies.delete(SESSION_COOKIE, { path: '/' });

	redirect(303, '/login');
};
