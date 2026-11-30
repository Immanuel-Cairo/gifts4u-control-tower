import { fail, type Actions, type ServerLoad } from '@sveltejs/kit';
import { GATEWAY_SERVICE_API_URL } from '$app/env/private';

const gatewayUrl = GATEWAY_SERVICE_API_URL;

export interface OrderLine {
	sku: string;
	quantity: number;
}

export interface OrderView {
	orderId: string;
	eventId: string;
	status: string;
	source: string;
	occurredAt: string;
	receivedAt: string;
	data: {
		customerType: 'B2B' | 'B2C';
		lines: OrderLine[];
		designVersion: string;
		promisedDeliveryDate: string;
	};
	eta: string | null;
	exceptions: Array<{ cause: string; owner: string; state: string }>;
}

export interface PrintJob {
	id: string;
	orderId: string;
	sku: string;
	status: string;
}

export interface Shipment {
	id: string;
	orderReference: string;
	phase: string;
}

interface DashboardData {
	orders: OrderView[];
	printJobs: PrintJob[];
	shipments: Shipment[];
	errors: string[];
	generatedAt: string;
}

async function getJson<T>(fetcher: typeof fetch, path: string, label: string): Promise<{ data?: T; error?: string }> {
	try {
		const response = await fetcher(`${gatewayUrl}${path}`);
		if (!response.ok) return { error: `${label}: gateway gaf ${response.status}` };
		return { data: (await response.json()) as T };
	} catch {
		return { error: `${label}: service niet bereikbaar via de gateway` };
	}
}

async function loadDashboard(fetcher: typeof fetch): Promise<DashboardData> {
	const [orders, jobs, shipments] = await Promise.all([
		getJson<{ data: OrderView[] }>(fetcher, '/control-tower/orders', 'Control Tower'),
		getJson<{ data: PrintJob[] }>(fetcher, '/printz/', 'Printz'),
		getJson<{ data: Shipment[] }>(fetcher, '/dhl/shipments', 'DHL')
	]);

	return {
		orders: orders.data?.data ?? [],
		printJobs: jobs.data?.data ?? [],
		shipments: shipments.data?.data ?? [],
		errors: [orders.error, jobs.error, shipments.error].filter((error): error is string => Boolean(error)),
		generatedAt: new Date().toISOString()
	};
}

export const load: ServerLoad = async ({ fetch }) => loadDashboard(fetch);

export const actions: Actions = {
	default: async ({ request, fetch }) => {
		const form = await request.formData();
		const customerType = String(form.get('customerType') ?? '');
		const sku = String(form.get('sku') ?? '').trim();
		const quantity = Number(form.get('quantity'));
		const designVersion = String(form.get('designVersion') ?? '').trim();
		const promisedDeliveryDate = String(form.get('promisedDeliveryDate') ?? '');

		if (
			(customerType !== 'B2B' && customerType !== 'B2C') ||
			!sku ||
			!Number.isInteger(quantity) ||
			quantity < 1 ||
			!designVersion ||
			!/^\d{4}-\d{2}-\d{2}$/.test(promisedDeliveryDate)
		) {
			return fail(400, {
				message: 'Vul alle velden geldig in: SKU, aantal > 0, ontwerpversie en beloofde leverdatum.'
			});
		}

		try {
			const response = await fetch(`${gatewayUrl}/webshop/orders`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					customerType,
					lines: [{ sku, quantity }],
					designVersion,
					promisedDeliveryDate
				})
			});

			if (!response.ok) {
				const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
				return fail(response.status, {
					message: body?.error?.message ?? `Webshop gaf ${response.status}`
				});
			}

			const result = (await response.json()) as { orderId: string; synchronization: string };
			return {
				success: result.synchronization === 'delivered'
					? `Order ${result.orderId} is doorgestuurd naar de Control Tower.`
					: `Order opgeslagen, maar nog niet gesynchroniseerd met de Control Tower (${result.synchronization}).`,
				...(await loadDashboard(fetch))
			};
		} catch {
			return fail(502, { message: 'De gateway is niet bereikbaar. Start de services eerst.' });
		}
	}
};
