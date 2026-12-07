export type Product = {
	/** Unieke SKU-basis in het formaat `<productcode> <maat> <kleur>` bij keuze. */
	code: string;
	name: string;
	category: string;
	sizes: readonly string[];
	colors: readonly { code: string; label: string }[];
	price: number;
};

export const COLOR_LABELS: Record<string, string> = {
	W: 'Wit',
	B: 'Bruin',
	P: 'Roze',
	Z: 'Zwart'
};

/**
 * Demo-catalogus voor het assortimentsoverzicht.
 * Bewust lokaal/statisch: later vervangt de webshop-service dit door echte
 * SKU's inclusief voorraad/ATP.
 */
export const products: readonly Product[] = [
	{
		code: '01',
		name: 'Knuffelbeer',
		category: 'Knuffels',
		sizes: ['S', 'M', 'L'],
		colors: [
			{ code: 'B', label: 'Bruin' },
			{ code: 'W', label: 'Wit' }
		],
		price: 16.95
	},
	{
		code: '02',
		name: 'Fotomok',
		category: 'Mokken',
		sizes: ['M', 'L'],
		colors: [
			{ code: 'W', label: 'Wit' },
			{ code: 'Z', label: 'Zwart' }
		],
		price: 11.5
	},
	{
		code: '03',
		name: 'T-shirt',
		category: 'T-shirts',
		sizes: ['S', 'M', 'L'],
		colors: [
			{ code: 'W', label: 'Wit' },
			{ code: 'P', label: 'Roze' },
			{ code: 'Z', label: 'Zwart' }
		],
		price: 18.95
	},
	{
		code: '04',
		name: 'Sierkussen',
		category: 'Kussens',
		sizes: ['M', 'L'],
		colors: [
			{ code: 'W', label: 'Wit' },
			{ code: 'P', label: 'Roze' }
		],
		price: 21.0
	},
	{
		code: '05',
		name: 'Dekbedovertrek',
		category: 'Dekbedovertrekken',
		sizes: ['M', 'L'],
		colors: [{ code: 'W', label: 'Wit' }],
		price: 49.95
	},
	{
		code: '06',
		name: 'Telefoonhoesje',
		category: 'Telefoonhoesjes',
		sizes: ['S', 'M', 'L'],
		colors: [
			{ code: 'Z', label: 'Zwart' },
			{ code: 'W', label: 'Wit' },
			{ code: 'P', label: 'Roze' }
		],
		price: 14.95
	}
];

export function skuFor(product: Product, size: string, color: string): string {
	return `${product.code} ${size} ${color}`;
}

/** Controleert of een SKU het formaat `<product> <maat> <kleur>` volgt. */
export function isValidSku(sku: string): boolean {
	return /^\d{2} [A-Z] [A-Z]$/.test(sku);
}
