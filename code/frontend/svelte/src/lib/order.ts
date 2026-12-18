export type OrderLine = {
	sku: string;
	quantity: number;
	photoName?: string;
	text?: string;
};

export type CheckoutLineResult = {
	sku: string;
	quantity: number;
	inStock: boolean;
	/** Actuele voorraad uit het magazijn, of null als die onbekend is. */
	available: number | null;
	message: string;
	printJobId?: string;
};

export type CheckoutResult = {
	orderId: string;
	/** ISO-datum (YYYY-MM-DD) van de verwachte levering. */
	expectedDeliveryDate: string;
	lines: CheckoutLineResult[];
	saved?: boolean;
	saveMessage?: string;
};

/** Ordernummer in de vorm `WEB-20261213-0001`. */
export function buildOrderId(now = new Date(), random: () => number = Math.random): string {
	const datum = isoDate(now).replaceAll('-', '');
	const suffix = String(Math.floor(random() * 10000)).padStart(4, '0');
	return `WEB-${datum}-${suffix}`;
}

/**
 * Verwachtte leverdatum: vandaag + het opgegeven aantal werkdagen.
 * Weekenddagen tellen niet mee.
 */
export function expectedDeliveryDate(now = new Date(), workingDays = 5): string {
	const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	let remaining = Math.max(0, workingDays);

	while (remaining > 0) {
		date.setDate(date.getDate() + 1);
		const day = date.getDay();
		if (day !== 0 && day !== 6) remaining -= 1;
	}

	return isoDate(date);
}

/**
 * Demo-ontwerpreferentie voor Printz. Een echte upload volgt later; nu sturen
 * we de bestandsnaam of de personalisatietekst als designUrl mee.
 */
export function designUrlFor(line: Pick<OrderLine, 'photoName' | 'text'>): string {
	const label = line.photoName?.trim() || line.text?.trim() || 'standaard-ontwerp';
	return `https://demo.gifts4u.local/designs/${encodeURIComponent(label)}`;
}

/** Payload die Printz nodig heeft om een printopdracht aan te maken. */
export function buildPrintRequest(
	orderId: string,
	itemId: string,
	line: Pick<OrderLine, 'sku' | 'photoName' | 'text'>
): { orderId: string; itemId: string; sku: string; designUrl: string } {
	return { orderId, itemId, sku: line.sku, designUrl: designUrlFor(line) };
}

/** Payload voor webshop-service opslag. */
export function buildWebshopOrder(
	orderId: string,
	deliveryDate: string,
	lines: OrderLine[],
	results: CheckoutLineResult[]
) {
	return {
		orderNumber: orderId,
		expectedDeliveryDate: deliveryDate,
		lines: lines.map((line, index) => ({
			sku: line.sku,
			quantity: line.quantity,
			photoName: line.photoName ?? '',
			text: line.text ?? '',
			printJobId: results[index]?.printJobId ?? undefined,
			lineStatus: results[index]?.printJobId
				? 'PRINT_REQUESTED'
				: results[index]?.inStock
					? 'STOCK_OK'
					: 'OUT_OF_STOCK'
		}))
	};
}

function isoDate(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}
