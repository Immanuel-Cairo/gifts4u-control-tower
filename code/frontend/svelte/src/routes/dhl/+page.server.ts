import { fail, redirect } from '@sveltejs/kit';
import { api, errorMessage } from '#lib/server/api.ts';
import { getTransports } from '#lib/server/transports.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, fetch, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const employee = cookies.get('dhlEmployee') || '';
	return { employee, ...(employee ? await getTransports(fetch) : { shipments: [], warning: '' }) };
};

export const actions: Actions = {
	start: async ({ request, cookies, url }) => {
		const name = String((await request.formData()).get('name') ?? '').trim();
		if (!name || name.length > 80)
			return fail(400, { error: 'Vul je naam in (maximaal 80 tekens).' });
		cookies.set('dhlEmployee', name, {
			path: '/dhl',
			httpOnly: true,
			sameSite: 'lax',
			secure: url.protocol === 'https:',
			maxAge: 28800
		});
		redirect(303, '/dhl');
	},
	switch: ({ cookies }) => {
		cookies.delete('dhlEmployee', { path: '/dhl' });
		redirect(303, '/dhl');
	},
	status: async ({ request, cookies, fetch }) => {
		const changedBy = cookies.get('dhlEmployee');
		if (!changedBy) return fail(400, { error: 'Vul eerst je naam in.' });
		const form = await request.formData();
		const id = String(form.get('id'));
		if (!/^\d+$/.test(id)) return fail(400, { error: 'Onbekende zending.' });
		const response = await api(fetch, '/dhl/shipments/' + id + '/status', {
			method: 'POST',
			body: JSON.stringify({
				changedBy,
				status: form.get('status'),
				version: Number(form.get('version'))
			})
		}).catch(() => null);
		if (!response?.ok)
			return fail(400, {
				error: errorMessage(
					await response?.json().catch(() => null),
					'Status niet opgeslagen. Probeer opnieuw.'
				)
			});
		return { success: 'Status opgeslagen door ' + changedBy + '.' };
	}
};
