import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createApplication, listApplications } from '$lib/server/api';
import { SESSION_COOKIE } from '$lib/server/session';

export const load: PageServerLoad = async ({ cookies }) => {
	const token = cookies.get(SESSION_COOKIE) as string;
	const applications = await listApplications(token);
	return { applications };
};

export const actions: Actions = {
	create: async ({ request, cookies }) => {
		const token = cookies.get(SESSION_COOKIE) as string;
		const data = await request.formData();
		const slug = String(data.get('slug') ?? '').trim();
		const name = String(data.get('name') ?? '').trim();

		if (!slug || !name) {
			return fail(400, { error: 'Informe slug e nome da Application.' });
		}

		const application = await createApplication(token, { slug, name });
		if (!application) {
			return fail(400, { error: 'Não foi possível criar a Application (slug já existe?).' });
		}

		return { success: true };
	}
};
