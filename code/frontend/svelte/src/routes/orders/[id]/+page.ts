import { error } from '@sveltejs/kit';
import { uitzonderingen, vindOrder } from '#lib/demo/orders.ts';
import type { PageLoad } from './$types';

// Zoekt de order op in de demo-gegevens; later wordt dit een call naar de api-gateway.
export const load: PageLoad = ({ params }) => {
	const order = vindOrder(params.id);
	if (!order) error(404, `Order ${params.id} bestaat niet`);

	return {
		order,
		uitzonderingen: uitzonderingen.filter((u) => u.order === order.id)
	};
};
