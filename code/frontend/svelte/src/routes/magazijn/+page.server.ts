import { MAGAZIJN_SERVICE_API_URL } from '$app/env/private';
import type { PageServerLoad } from './$types';

type BlankProduct = {
	id: string;
	sku: string;
	name: string;
	price: string;
	stockQuantity: number;
	status: string;
};

export const load: PageServerLoad = async ({ fetch }) => {
	const response = await fetch(`${MAGAZIJN_SERVICE_API_URL}/magazijn`);
	if (!response.ok) {
		throw new Error(`Magazijn laden mislukt (HTTP ${response.status})`);
	}

	const result: { data: BlankProduct[] } = await response.json();
	return { products: result.data };
};