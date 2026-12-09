import { api } from '#lib/server/api.js';
import { loadShipments } from '#lib/dhl.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, fetch, locals, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	const orderId = (url.searchParams.get('orderId') ?? '').trim();
	const result = await loadShipments(orderId, (path) =>
		api(fetch, path, {
			headers: locals.token ? { Authorization: `Bearer ${locals.token}` } : {},
			signal: AbortSignal.timeout(8000)
		})
	);
	return { orderId, ...result };
};
