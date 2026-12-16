export const routes = {
	IMPORT: ['Hongkong', 'Magazijn Middelburg'],
	PRINTZ: ['Magazijn Middelburg', 'Printz Middelburg'],
	CUSTOMER: ['Printz Middelburg', 'Klant']
} as const;
export const phases = ['PLANNED', 'RECEIVED', 'SENT', 'DELIVERED'] as const;
export const labels = {
	PLANNED: 'Aangemeld',
	RECEIVED: 'Ontvangen door DHL',
	SENT: 'Verzonden',
	DELIVERED: 'Afgeleverd',
	FAILED: 'Fout'
};
export type Transport = {
	id: number;
	orderId: string;
	itemId: string;
	sku: string;
	trackingNumber: string;
	leg: keyof typeof routes;
	status: (typeof phases)[number];
	failed: boolean;
	pickupConfirmed: boolean;
	version: number;
	history: { id: number; status: keyof typeof labels; changedBy: string; changedAt: string }[];
};
export const formatTime = (value: string) =>
	new Date(value).toLocaleString('nl-NL', {
		timeZone: 'Europe/Amsterdam',
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit'
	});
export function matches(row: Transport, query: string) {
	return [row.orderId, row.sku, row.trackingNumber].some((value) =>
		value.toLowerCase().includes(query.trim().toLowerCase())
	);
}
