import { api } from './api';
import type { Transport } from '#lib/DTO/transportDTO.ts';

export async function getTransports(fetch: typeof globalThis.fetch) {
	try {
		const response = await api(fetch, '/dhl/shipments', { signal: AbortSignal.timeout(10000) });
		if (!response.ok) throw new Error();
		const result: { data: Transport[]; meta: { unavailable: string[] } } = await response.json();
		return {
			shipments: result.data,
			warning: result.meta.unavailable.length
				? 'Laatste gegevens niet opgehaald van ' +
					result.meta.unavailable.join(', ') +
					'. Eerdere zendingen blijven zichtbaar.'
				: ''
		};
	} catch {
		return { shipments: [], warning: 'DHL is tijdelijk niet bereikbaar. Probeer opnieuw.' };
	}
}
