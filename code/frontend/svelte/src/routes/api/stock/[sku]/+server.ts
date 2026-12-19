import { json } from '@sveltejs/kit';
import { api } from '#lib/server/api.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, fetch }) => {
	const sku = params.sku;
	const response = await api(fetch, `/magazijn/stock/${encodeURIComponent(sku)}`).catch(() => null);
	if (!response) return json({ available: null, stockQuantity: null, error: 'Voorraadservice niet bereikbaar.' }, { status: 200 });
	if (!response.ok) return json({ available: null, stockQuantity: null, error: 'Voorraad onbekend.' }, { status: 200 });
	const body = (await response.json()) as { data?: { stockQuantity: number; available: boolean } };
	return json({
		available: body.data?.available ?? null,
		stockQuantity: body.data?.stockQuantity ?? null,
		error: null
	});
};
