import { api } from '#lib/server/api.ts';
import type { PageServerLoad } from './$types';

type Order = {
	orderNumber: string;
	expectedDeliveryDate: string;
	status: string;
	receivedAt: string;
	lines: { sku: string; quantity: number; lineStatus: string; printJobId?: string | null }[];
};

export const load: PageServerLoad = async ({ params, fetch }) => {
	const orderNumber = params.orderNumber;
	const response = await api(fetch, `/webshop/orders/${encodeURIComponent(orderNumber)}`).catch(() => null);

	if (!response) {
		return { order: null as Order | null, orderNumber, error: 'We kunnen de bestelling nu niet ophalen. Probeer het later opnieuw.' };
	}
	if (response.status === 404) {
		return { order: null as Order | null, orderNumber, error: 'Bestelling niet gevonden. Controleer het ordernummer.' };
	}
	if (!response.ok) {
		return { order: null as Order | null, orderNumber, error: 'Er ging iets mis bij het ophalen van de bestelling.' };
	}

	const body = (await response.json()) as { data?: Order };
	return { order: body.data ?? null, orderNumber, error: null as string | null };
};
