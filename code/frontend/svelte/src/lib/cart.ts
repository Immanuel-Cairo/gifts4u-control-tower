import type { Product } from './catalog';
import { skuFor } from './catalog.ts';

export type CartLine = {
	sku: string;
	name: string;
	price: number;
	quantity: number;
	/** Personalistatie: foto/ontwerp (bestandsnaam) en/of tekst. */
	photoName: string;
	text: string;
};

/**
 * Voegt een product toe aan de winkelwagen. Zit exact dezelfde combinatie van
 * SKU + personalisatie er al in, dan wordt het aantal opgehoogd.
 */
export function addItem(
	lines: readonly CartLine[],
	product: Product,
	size: string,
	color: string,
	quantity = 1,
	personalization: { photoName?: string; text?: string } = {}
): CartLine[] {
	const sku = skuFor(product, size, color);
	const photoName = personalization.photoName ?? '';
	const text = personalization.text ?? '';

	const bestaand = lines.find(
		(line) => line.sku === sku && line.photoName === photoName && line.text === text
	);

	if (bestaand) {
		return lines.map((line) =>
			line.sku === sku && line.photoName === photoName && line.text === text
				? { ...line, quantity: line.quantity + quantity }
				: line
		);
	}

	return [...lines, { sku, name: product.name, price: product.price, quantity, photoName, text }];
}

/** Verwijdert de regel die overeenkomt met SKU + personalisatie. */
export function removeItem(
	lines: readonly CartLine[],
	sku: string,
	photoName = '',
	text = ''
): CartLine[] {
	return lines.filter(
		(line) => !(line.sku === sku && line.photoName === photoName && line.text === text)
	);
}

/** Totaalbedrag van de winkelwagen (prijs x aantal, opgeteld). */
export function cartTotal(lines: readonly CartLine[]): number {
	return lines.reduce((totaal, line) => totaal + line.price * line.quantity, 0);
}

/** Totaal aantal stuks in de winkelwagen. */
export function cartCount(lines: readonly CartLine[]): number {
	return lines.reduce((aantal, line) => aantal + line.quantity, 0);
}

/** Een personalisatie is geldig als er een foto/ontwerp of een tekst is. */
export function hasPersonalization(photoName: string, text: string): boolean {
	return photoName.trim().length > 0 || text.trim().length > 0;
}
