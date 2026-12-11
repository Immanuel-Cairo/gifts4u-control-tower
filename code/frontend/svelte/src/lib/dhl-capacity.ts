export interface CapacityPlan {
	date: string;
	planned: number;
	available: number;
	shortage: number;
	version: number;
	updatedAt: string;
}

export interface CapacityException {
	exceptionId: string;
	date: string;
	planVersion: number;
	planned: number;
	available: number;
	shortage: number;
	owner: string;
	nextAction: string;
	createdAt: string;
	syncStatus: 'PENDING' | 'CONFIRMED';
}

export function capacityError(status: number) {
	if (status === 401) return 'Meld je aan met een geldige DHL-sessie.';
	if (status === 403) return 'Je account heeft geen toegang tot de DHL-planning.';
	if (status === 409)
		return 'De planning is door iemand anders gewijzigd. Herlaad de datum en controleer de cijfers opnieuw.';
	if (status === 400 || status === 422)
		return 'Controleer de datum en gebruik gehele aantallen van 0 tot en met 1.000.000.';
	return 'De capaciteitsplanning is tijdelijk niet beschikbaar. Probeer het opnieuw.';
}

export function planningCounts(planned: string, available: string, version: string) {
	if (![planned, available, version].every((value) => /^\d+$/.test(value))) return null;
	const numbers = [planned, available, version].map(Number);
	if (!numbers.every(Number.isSafeInteger) || numbers[0] > 1000000 || numbers[1] > 1000000)
		return null;
	return { planned: numbers[0], available: numbers[1], version: numbers[2] };
}
