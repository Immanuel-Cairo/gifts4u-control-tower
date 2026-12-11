import { fail } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { api } from '#lib/server/api.js';
import {
	capacityError,
	planningCounts,
	type CapacityPlan,
	type CapacityException
} from '#lib/dhl-capacity.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, fetch, locals, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const date =
		url.searchParams.get('date') ??
		new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
	const exceptionData = {
		eventId: randomUUID(),
		exceptions: [] as CapacityException[],
		exceptionMessage: null as string | null
	};
	try {
		const response = await api(fetch, `/dhl/capacity/exceptions?date=${encodeURIComponent(date)}`, {
			headers: locals.token ? { Authorization: `Bearer ${locals.token}` } : {},
			signal: AbortSignal.timeout(8000)
		});
		if (response.ok) exceptionData.exceptions = (await response.json()).data;
		else if (response.status >= 500)
			exceptionData.exceptionMessage = 'De tekortmeldingen konden niet worden geladen.';
	} catch {
		exceptionData.exceptionMessage = 'De tekortmeldingen konden niet worden geladen.';
	}
	try {
		const response = await api(fetch, `/dhl/capacity?date=${encodeURIComponent(date)}`, {
			headers: locals.token ? { Authorization: `Bearer ${locals.token}` } : {},
			signal: AbortSignal.timeout(8000)
		});
		if (response.status === 404)
			return { ...exceptionData, date, capacity: null, message: null, canEdit: true };
		if (!response.ok)
			return {
				...exceptionData,
				date,
				capacity: null,
				message: capacityError(response.status),
				canEdit: false
			};
		return {
			...exceptionData,
			date,
			capacity: (await response.json()) as CapacityPlan,
			message: null,
			canEdit: true
		};
	} catch {
		return { ...exceptionData, date, capacity: null, message: capacityError(503), canEdit: false };
	}
};

export const actions: Actions = {
	report: async ({ request, fetch, locals }) => {
		const body = await request.formData();
		const exceptionValues = {
			eventId: String(body.get('eventId') ?? ''),
			date: String(body.get('date') ?? ''),
			version: String(body.get('version') ?? ''),
			owner: String(body.get('owner') ?? ''),
			nextAction: String(body.get('nextAction') ?? '')
		};
		try {
			const response = await api(fetch, '/dhl/capacity/exceptions', {
				headers: locals.token ? { Authorization: `Bearer ${locals.token}` } : {},
				method: 'POST',
				body: JSON.stringify({ ...exceptionValues, version: Number(exceptionValues.version) }),
				signal: AbortSignal.timeout(10000)
			});
			if (!response.ok)
				return fail(response.status, {
					saved: false,
					exceptionValues,
					message:
						response.status === 422
							? 'Vul een eigenaar en een concrete vervolgactie in.'
							: capacityError(response.status)
				});
			const result = await response.json();
			return {
				saved: true,
				message:
					result.data.syncStatus === 'CONFIRMED'
						? 'De tekortmelding is bevestigd door Control Tower.'
						: 'De tekortmelding is opgeslagen. Bevestiging door Control Tower staat nog open.'
			};
		} catch {
			return fail(503, {
				saved: false,
				exceptionValues,
				message: 'De uitkomst is nog onbekend. Probeer dezelfde melding opnieuw te versturen.'
			});
		}
	},
	retry: async ({ request, fetch, locals }) => {
		const body = await request.formData();
		try {
			const response = await api(
				fetch,
				`/dhl/capacity/exceptions/${encodeURIComponent(String(body.get('exceptionId') ?? ''))}/retry`,
				{
					headers: locals.token ? { Authorization: `Bearer ${locals.token}` } : {},
					method: 'POST',
					body: '{}',
					signal: AbortSignal.timeout(10000)
				}
			);
			if (!response.ok)
				return fail(response.status, {
					saved: false,
					message: 'De bevestiging kon niet worden opgehaald. Probeer het opnieuw.'
				});
			const result = await response.json();
			return {
				saved: true,
				message:
					result.data.syncStatus === 'CONFIRMED'
						? 'De tekortmelding is bevestigd door Control Tower.'
						: 'De melding blijft bewaard. Control Tower heeft nog niet bevestigd.'
			};
		} catch {
			return fail(503, {
				saved: false,
				message: 'De bevestiging kon niet worden opgehaald. Probeer het opnieuw.'
			});
		}
	},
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
			const response = await api(fetch, `/dhl/capacity?date=${encodeURIComponent(values.date)}`, {
				headers: locals.token ? { Authorization: `Bearer ${locals.token}` } : {},
				method: 'PUT',
				body: JSON.stringify(counts),
				signal: AbortSignal.timeout(8000)
			});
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
