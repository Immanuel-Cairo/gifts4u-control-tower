import { error } from '@sveltejs/kit';
import { products } from '../../../lib/catalog';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const product = products.find((p) => p.code === params.code);
	if (!product) throw error(404, 'Product niet gevonden');
	return { product };
};
