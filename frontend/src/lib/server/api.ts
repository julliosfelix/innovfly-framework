/**
 * Platform Admin FFC-01 — wrapper de API para o innovfly-framework backend.
 *
 * Deliberadamente pequeno e explícito: só os endpoints que este FFC usa de
 * fato (login, logout, me, listagens read-only). Sem client gerado a
 * partir do OpenAPI — essa decisão de pipeline fica para um FFC futuro
 * (ver ADR-0013 e architecture v5.4.0 §47).
 *
 * Roda só no servidor (pasta lib/server): o browser nunca fala direto com
 * o FastAPI, só com este servidor SvelteKit.
 */
import { env } from '$env/dynamic/private';

const BASE_URL = env.INTERNAL_FRAMEWORK_API_URL ?? 'http://127.0.0.1:8000';

export interface UserRead {
	id: string;
	email: string;
	full_name: string;
	is_master_admin: boolean;
	is_active: boolean;
	created_at: string;
}

export interface TenantRead {
	id: string;
	name: string;
	is_active: boolean;
	created_at: string;
}

export interface ApplicationRead {
	id: string;
	slug: string;
	name: string;
	created_at: string;
}

export interface LoginResult {
	session_token: string;
	user: UserRead;
}

async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
	return fetch(`${BASE_URL}${path}`, {
		...init,
		headers: {
			'Content-Type': 'application/json',
			...init.headers
		}
	});
}

export async function login(email: string, password: string): Promise<LoginResult | null> {
	try {
		const response = await apiFetch('/auth/login', {
			method: 'POST',
			body: JSON.stringify({ email, password })
		});
		if (!response.ok) return null;
		return (await response.json()) as LoginResult;
	} catch {
		return null;
	}
}

/** Best-effort: se o backend estiver fora do ar, o cookie local é apagado de qualquer forma. */
export async function logout(token: string): Promise<void> {
	try {
		await apiFetch('/auth/logout', {
			method: 'POST',
			headers: { 'X-Session-Token': token }
		});
	} catch {
		// intencional — ver docstring acima.
	}
}

/**
 * GET /internal/context exige X-Tenant-Id/X-Application-Id e uma
 * Membership ativa, que o Master Admin não tem por padrão. /admin/me foi
 * adicionado no backend especificamente para isto (ver ADR-0013).
 */
export async function getMe(token: string): Promise<UserRead | null> {
	try {
		const response = await apiFetch('/admin/me', {
			headers: { 'X-Session-Token': token }
		});
		if (!response.ok) return null;
		return (await response.json()) as UserRead;
	} catch {
		return null;
	}
}

export async function listUsers(token: string): Promise<UserRead[]> {
	const response = await apiFetch('/admin/users', {
		headers: { 'X-Session-Token': token }
	});
	if (!response.ok) throw new Error(`Falha ao listar users: ${response.status}`);
	return (await response.json()) as UserRead[];
}

export async function listTenants(token: string): Promise<TenantRead[]> {
	const response = await apiFetch('/admin/tenants', {
		headers: { 'X-Session-Token': token }
	});
	if (!response.ok) throw new Error(`Falha ao listar tenants: ${response.status}`);
	return (await response.json()) as TenantRead[];
}

export async function listApplications(token: string): Promise<ApplicationRead[]> {
	const response = await apiFetch('/admin/applications', {
		headers: { 'X-Session-Token': token }
	});
	if (!response.ok) throw new Error(`Falha ao listar applications: ${response.status}`);
	return (await response.json()) as ApplicationRead[];
}
