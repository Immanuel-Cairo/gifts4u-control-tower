import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { api, errorMessage } from '#lib/server/api.ts';
import {
	buildOrderId,
	buildPrintRequest,
	buildWebshopOrder,
	expectedDeliveryDate,
	type CheckoutLineResult,
	type CheckoutResult,
	type OrderLine
} from '#lib/order.ts';

type StockResponse = {
	data?: { sku: string; stockQuantity: number; status: string; available: boolean };
};

type PrintResponse = {
	data?: { id: string; status: string };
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
 * daarna, alleen bij voldoende voorraad, een printverzoek bij Printz.
 * Daarna wordt de bestelling opgeslagen in de webshop-service (zodat hij terug te vinden is).
 */
export const POST: RequestHandler = async ({ request, fetch }) => {
	const body = (await request.json().catch(() => null)) as { lines?: unknown } | null;
	const lines = Array.isArray(body?.lines) ? body.lines.filter(isValidLine) : [];

	if (lines.length === 0) {
		return json({ message: 'Je winkelwagen is leeg of bevat ongeldige regels.' }, { status: 400 });
	}

	const orderId = buildOrderId();
	const deliveryDate = expectedDeliveryDate();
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
					available > 0
						? `Niet genoeg voorraad (${available} beschikbaar).`
						: 'Niet op voorraad — geen printverzoek verstuurd.'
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

		const print = (await printResponse.json()) as PrintResponse;
		results.push({
				sku: line.sku,
				quantity: line.quantity,
				inStock: true,
				available,
				message: `Printverzoek verstuurd (${print.data?.status ?? 'RECEIVED'}).`,
				printJobId: print.data?.id
		});
	}

	const result: CheckoutResult = {
		orderId,
		expectedDeliveryDate: deliveryDate,
		lines: results
	};

	// Bestelling opslaan in webshop-service (demo: best effort, maar met duidelijke melding)
	const saveResponse = await api(fetch, '/webshop/orders', {
		method: 'POST',
		body: JSON.stringify(buildWebshopOrder(orderId, deliveryDate, lines, results))
	}).catch(() => null);

	if (!saveResponse?.ok) {
		result.saved = false;
		result.saveMessage = 'Bestelling verwerkt, maar opslaan in webshop-service lukte niet. Bewaar je ordernummer.';
		return json(result, { status: 200 });
	}

	result.saved = true;
	return json(result);
};
