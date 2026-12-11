import { HONGKONG_SERVICE_API_URL } from '$app/env/private';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

type ImportShipment = {
	lotId: string;
	supplier: string;
	shipmentReference: string;
	lines: Array<{ id: string; sku: string; quantity: number }>;
};

type ApiError = { error?: { message?: string } };

export const load: PageServerLoad = async ({ fetch }) => {
	const response = await fetch(`${HONGKONG_SERVICE_API_URL}/import/shipments`);
	if (!response.ok) {
		throw new Error(`Importpartijen laden mislukt (HTTP ${response.status})`);
	}

	const result: { data: ImportShipment[] } = await response.json();
	return { shipments: result.data };
};

export const actions: Actions = {
	default: async ({ request, fetch }) => {
		const formData = await request.formData();
		const supplier = String(formData.get('supplier') ?? '').trim();
		const shipmentReference = String(formData.get('shipmentReference') ?? '').trim();
		const sku = String(formData.get('sku') ?? '').trim();
		const quantity = Number(formData.get('quantity'));

		if (!supplier || !shipmentReference || !sku || !Number.isInteger(quantity) || quantity <= 0) {
			return fail(400, {
				error: 'Vul leverancier, zendingnummer, SKU en een positief geheel aantal in.'
			});
		}

		const response = await fetch(`${HONGKONG_SERVICE_API_URL}/import/shipments`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				supplier,
				shipmentReference,
				lines: [{ sku, quantity }]
			})
		});

		if (!response.ok) {
			const result: ApiError = await response.json();
			return fail(response.status, {
				error: result.error?.message ?? 'Importpartij registreren mislukt.'
			});
		}

		return { success: `Importpartij ${shipmentReference} geregistreerd.` };
	}
};
