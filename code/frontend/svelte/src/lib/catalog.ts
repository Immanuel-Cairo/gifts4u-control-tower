export type Product = {
	/** Unieke SKU in het formaat `<product> <maat> <kleur>`, bijvoorbeeld `01 S B`. */
	sku: string;
	name: string;
	category: string;
	size: string;
	color: string;
	price: number;
};

/**
 * Demo-catalogus voor het assortimentsoverzicht.
 *
 * Deze lijst is bewust lokaal en statisch: de UI kan zo los van de backend
 * gebouwd en getest worden. Later vervangt de webshop-service dit door de
 * echte SKU's inclusief voorraad/ATP.
 */
export const products: readonly Product[] = [
	{
		sku: '01 S B',
		name: 'Knuffel',
		category: 'Knuffels',
		size: 'S',
		color: 'Bruin',
		price: 12.95
	},
	{
		sku: '02 L W',
		name: 'Mok',
		category: 'Mokken',
		size: 'L',
		color: 'Wit',
		price: 9.95
	},
	{
		sku: '03 M P',
		name: 'T-shirt',
		category: 'Kleding',
		size: 'M',
		color: 'Roze',
		price: 19.95
	}
];

/** Controleert of een SKU het formaat `<product> <maat> <kleur>` volgt. */
export function isValidSku(sku: string): boolean {
	return /^\d{2} [A-Z] [A-Z]$/.test(sku);
}
