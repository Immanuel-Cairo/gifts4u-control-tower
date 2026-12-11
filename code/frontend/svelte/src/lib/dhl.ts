export interface Shipment {
	shipmentId: string;
	orderId: string;
	status: 'Planned' | 'In Transit' | 'Delivered';
	eta: string | null;
	destination: {
		recipientName: string;
		addressLine: string;
		postalCode: string;
		city: string;
		countryCode: string;
	};
}

export const statusLabels = {
	Planned: 'Gepland · wacht op ophaling',
	'In Transit': 'Onderweg',
	Delivered: 'Afgeleverd'
};

export function formatEta(eta: string | null): string {
	if (!eta) return 'Nog onbekend';
	return new Intl.DateTimeFormat('nl-NL', {
		dateStyle: 'long',
		timeStyle: 'short',
		timeZone: 'Europe/Amsterdam'
	}).format(new Date(eta));
}

export async function loadShipments(
	orderId: string,
	request: (path: string) => Promise<Response>
): Promise<{ shipments: Shipment[]; message: string | null }> {
	if (!orderId) return { shipments: [], message: null };
	if (orderId.length > 200) {
		return { shipments: [], message: 'Gebruik een ordernummer van maximaal 200 tekens.' };
	}
	try {
		const response = await request(`/dhl/shipments?orderId=${encodeURIComponent(orderId)}`);
		if (response.status === 401) {
			return {
				shipments: [],
				message: 'Meld je aan met een geldige DHL-sessie om zendingen te bekijken.'
			};
		}
		if (response.status === 403) {
			return { shipments: [], message: 'Je account heeft geen toegang tot DHL-zendingen.' };
		}
		if (!response.ok) throw new Error('DHL unavailable');
		const body = (await response.json()) as { data: Shipment[] };
		if (!Array.isArray(body.data)) throw new Error('Invalid DHL response');
		return { shipments: body.data, message: null };
	} catch {
		return {
			shipments: [],
			message: 'Zendingen zijn tijdelijk niet beschikbaar. Probeer het opnieuw.'
		};
	}
}
