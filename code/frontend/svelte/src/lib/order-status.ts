export type FriendlyStatus = 'Besteld' | 'In productie' | 'Klaar voor verzending' | 'Verzonden';

export function friendlyOrderStatus(orderStatus: string, lineStatuses: string[]): FriendlyStatus {
	const lines = lineStatuses.map((s) => s.toUpperCase());
	if (lines.some((s) => s.includes('DELIVER') || s === 'SHIPPED' || s === 'VERZONDEN')) return 'Verzonden';
	if (lines.some((s) => s.includes('READY_TO_SHIP') || s.includes('KLAAR'))) return 'Klaar voor verzending';
	if (lines.some((s) => s.includes('PRINT') || s.includes('PRODUCT'))) return 'In productie';
	if (orderStatus.toUpperCase() === 'RECEIVED' || orderStatus.toUpperCase() === 'ACCEPTED') return 'Besteld';
	return 'Besteld';
}
