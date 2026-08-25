import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

/**
 * Guarda única de todas as rotas do Platform Admin. Reflete a mesma
 * decisão que o backend já toma (require_master_admin) — não introduz
 * lógica de autorização própria, só reage ao que locals.user (populado em
 * hooks.server.ts a partir de GET /admin/me) já diz.
 */
const PUBLIC_ROUTES = ['/login'];

export const load: LayoutServerLoad = async ({ locals, url }) => {
	const isPublicRoute = PUBLIC_ROUTES.includes(url.pathname);

	if (!locals.user && !isPublicRoute) {
		redirect(303, '/login');
	}
	if (locals.user && isPublicRoute) {
		redirect(303, '/');
	}

	return { user: locals.user };
};
