import type { Handle } from '@sveltejs/kit';
import { getMe } from '$lib/server/api';
import { SESSION_COOKIE } from '$lib/server/session';

/**
 * Resolve o usuário atual a partir do cookie de sessão em toda requisição
 * SSR. Falha fechado: cookie ausente, sessão inválida/expirada, ou o
 * backend fora do ar — em qualquer um desses casos locals.user fica null
 * e o guard em +layout.server.ts redireciona para /login.
 */
export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	event.locals.user = token ? await getMe(token) : null;

	return resolve(event);
};
