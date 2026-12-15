import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { api, errorMessage } from '#lib/server/api.ts';
import {
	buildOrderId,
	buildPrintRequest,
	expectedDeliveryDate,
	type CheckoutLineResult,
	type CheckoutResult,
	type OrderLine
} from '#lib/order.ts';

type StockResponse = {
	data?: { sku: string; stockQuantity: number; status: string; available: boolean };
};

function isValidLine(line: unknown): line is OrderLine {
	const candidate = line as Partial<OrderLine> | null;
	return (
		!!candidate &&
		typeof candidate.sku === 'string' &&
		candidate.sku.trim().length > 0 &&
		Number.isInteger(candidate.quantity) &&
		(candidate.quantity as number) > 0
	);
}

/**
 * Demo-afrekenflow: per regel eerst een voorraadcheck bij het magazijn en
 * daarna het ontwerp bij Printz klaarzetten en het magazijn laten verzenden.
 */
export const POST: RequestHandler = async ({ request, fetch }) => {
	const body = (await request.json().catch(() => null)) as { lines?: unknown } | null;
	const lines = Array.isArray(body?.lines) ? body.lines.filter(isValidLine) : [];

	if (lines.length === 0) {
		return json({ message: 'Je winkelwagen is leeg of bevat ongeldige regels.' }, { status: 400 });
	}

	const orderId = buildOrderId();
	const results: CheckoutLineResult[] = [];

	for (const [index, line] of lines.entries()) {
		const stockResponse = await api(fetch, `/magazijn/stock/${encodeURIComponent(line.sku)}`).catch(
			() => null
		);

		if (!stockResponse?.ok) {
			results.push({
				sku: line.sku,
				quantity: line.quantity,
				inStock: false,
				available: null,
				message: 'Voorraad onbekend — probeer het later opnieuw.'
			});
			continue;
		}

		const stock = (await stockResponse.json()) as StockResponse;
		const available = stock.data?.stockQuantity ?? 0;
		const inStock = Boolean(stock.data?.available) && available >= line.quantity;

		if (!inStock) {
			results.push({
				sku: line.sku,
				quantity: line.quantity,
				inStock: false,
				available,
				message:
					available > 0 ? `Niet genoeg voorraad (${available} beschikbaar).` : 'Niet op voorraad.'
			});
			continue;
		}

		const itemId = `${orderId}-${index + 1}`;
		const printResponse = await api(fetch, '/printz', {
			method: 'POST',
			body: JSON.stringify(buildPrintRequest(orderId, itemId, line))
		}).catch(() => null);

		if (!printResponse?.ok) {
			const failure = printResponse
				? errorMessage(await printResponse.json().catch(() => null), 'Printverzoek mislukt.')
				: 'Printz is niet bereikbaar.';
			results.push({
				sku: line.sku,
				quantity: line.quantity,
				inStock: true,
				available,
				message: `Voorraad ok, maar printverzoek mislukt: ${failure}`
			});
			continue;
		}

		const dispatch = await api(fetch, '/magazijn/dispatch', {
			method: 'POST',
			body: JSON.stringify({ orderId, itemId, sku: line.sku, quantity: line.quantity })
		}).catch(() => null);
		results.push({
			sku: line.sku,
			quantity: line.quantity,
			inStock: dispatch?.status !== 409,
			available,
			message: dispatch?.ok
				? dispatch.status === 202
					? 'Wacht op aanmelding bij DHL'
					: 'Aangemeld bij DHL'
				: dispatch?.status === 409
					? 'Voorraad of orderregel gewijzigd'
					: 'Aanmelding bij magazijn niet bevestigd',
			dispatched: dispatch?.status === 201
		});
	}

	const result: CheckoutResult = {
		orderId,
		expectedDeliveryDate: expectedDeliveryDate(),
		lines: results
	};

	return json(result);
};
