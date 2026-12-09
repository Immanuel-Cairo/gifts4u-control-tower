import { fail } from '@sveltejs/kit';
import { api } from '#lib/server/api.js';
import { capacityError, planningCounts, type CapacityPlan } from '#lib/dhl-capacity.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, fetch, locals, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const date =
		url.searchParams.get('date') ??
		new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
	try {
		const response = await api(
			fetch,
			`/dhl/capacity?date=${encodeURIComponent(date)}`, {
 headers: locals.token ? { Authorization: `Bearer ${locals.token}` } : {}, signal: AbortSignal.timeout(8000) }
		);
		if (response.status === 404) return { date, capacity: null, message: null, canEdit: true };
		if (!response.ok)
			return { date, capacity: null, message: capacityError(response.status), canEdit: false };
		return {
			date,
			capacity: (await response.json()) as CapacityPlan,
			message: null,
			canEdit: true
		};
	} catch {
		return { date, capacity: null, message: capacityError(503), canEdit: false };
	}
};

export const actions: Actions = {
	save: async ({ request, fetch, locals }) => {
		const body = await request.formData();
		const values = {
			date: String(body.get('date') ?? ''),
			planned: String(body.get('planned') ?? ''),
			available: String(body.get('available') ?? ''),
			version: String(body.get('version') ?? '')
		};
		const counts = planningCounts(values.planned, values.available, values.version);
		if (!counts) return fail(422, { message: capacityError(422), values, saved: false });
		try {
			const response = await api(
				fetch,
				`/dhl/capacity?date=${encodeURIComponent(values.date)}`, {
 headers: locals.token ? { Authorization: `Bearer ${locals.token}` } : {},
					method: 'PUT',
					body: JSON.stringify(counts),
					signal: AbortSignal.timeout(8000)
				}
			);
			if (!response.ok)
				return fail(response.status, {
					message: capacityError(response.status),
					values,
					saved: false
				});
			return { saved: true, message: 'De capaciteitsplanning is opgeslagen.' };
		} catch {
			return fail(503, { message: capacityError(503), values, saved: false });
		}
	}
};
