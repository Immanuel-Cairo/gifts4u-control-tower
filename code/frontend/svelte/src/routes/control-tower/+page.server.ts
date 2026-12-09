import type { PageServerLoad } from './$types';
import type { ControlTowerException, ControlTowerOrder } from '#lib/DTO/controlTowerDTO.js';
import { api, clearSession } from '#lib/server/api.js';

export const load: PageServerLoad = async ({ fetch, locals, cookies, depends, setHeaders }) => {
	depends('control-tower:overview');
	setHeaders({ 'cache-control': 'private, no-store' });
	const empty = {
		orders: [] as ControlTowerOrder[],
		exceptions: [] as ControlTowerException[],
		updatedAt: null as string | null
	};
	if (!locals.token)
		return {
			...empty,
			error: 'Meld je aan met een beheerdersaccount om Control Tower te bekijken.'
		};
	try {
		const init = {
			headers: { Authorization: `Bearer ${locals.token}` },
			signal: AbortSignal.timeout(6000)
		};
		const responses = await Promise.all([
			api(fetch, '/control-tower/orders', init),
			api(fetch, '/control-tower/exceptions?state=open', init)
		]);
		if (responses.some((response) => response.status === 401)) {
			clearSession(cookies);
			return {
				...empty,
				error: 'Je sessie is verlopen. Meld je opnieuw aan met een beheerdersaccount.'
			};
		}
		if (responses.some((response) => response.status === 403)) {
			return { ...empty, error: 'Je account heeft geen toegang tot Control Tower.' };
		}
		if (responses.some((response) => !response.ok)) throw new Error('Control Tower unavailable');
		const [orders, exceptions] = await Promise.all(responses.map((response) => response.json()));
		if (!Array.isArray(orders.orders) || !Array.isArray(exceptions.data))
			throw new Error('Invalid response');
		return {
			orders: orders.orders as ControlTowerOrder[],
			exceptions: exceptions.data as ControlTowerException[],
			updatedAt: new Date().toISOString(),
			error: null
		};
	} catch {
		return {
			...empty,
			error: 'Control Tower is tijdelijk niet bereikbaar. Probeer opnieuw met Vernieuwen.'
		};
	}
};
