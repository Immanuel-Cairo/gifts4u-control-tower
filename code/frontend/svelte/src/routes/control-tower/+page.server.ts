import type { PageServerLoad } from './$types';
import type { ControlTowerException, ControlTowerOrder } from '#lib/DTO/controlTowerDTO.js';
import { api } from '#lib/server/api.js';

export const load: PageServerLoad = async ({ fetch, depends, setHeaders }) => {
	depends('control-tower:overview');
	setHeaders({ 'cache-control': 'private, no-store' });
	try {
		const init = { signal: AbortSignal.timeout(6000) };
		const responses = await Promise.all([
			api(fetch, '/control-tower/orders', init),
			api(fetch, '/control-tower/exceptions?state=open', init)
		]);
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
			orders: [] as ControlTowerOrder[],
			exceptions: [] as ControlTowerException[],
			updatedAt: null as string | null,
			error: 'Control Tower is niet bereikbaar. Probeer het opnieuw.'
		};
	}
};
