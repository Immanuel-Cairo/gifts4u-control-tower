import type { Product } from './catalog';

export type CartLine = {
	sku: string;
	name: string;
	price: number;
	quantity: number;
};

/**
 * Voegt een product toe aan de winkelwagen. Zit de SKU er al in, dan wordt
 * het aantal opgehoogd in plaats van een dubbele regel toe te voegen.
 */
export function addItem(lines: readonly CartLine[], product: Product, quantity = 1): CartLine[] {
	const bestaand = lines.find((line) => line.sku === product.sku);

	if (bestaand) {
		return lines.map((line) =>
			line.sku === product.sku ? { ...line, quantity: line.quantity + quantity } : line
		);
	}

	return [...lines, { sku: product.sku, name: product.name, price: product.price, quantity }];
}

/** Verwijdert de regel met de gegeven SKU volledig uit de winkelwagen. */
export function removeItem(lines: readonly CartLine[], sku: string): CartLine[] {
	return lines.filter((line) => line.sku !== sku);
}

/** Totaalbedrag van de winkelwagen (prijs × aantal, opgeteld). */
export function cartTotal(lines: readonly CartLine[]): number {
	return lines.reduce((totaal, line) => totaal + line.price * line.quantity, 0);
}

/** Totaal aantal stuks in de winkelwagen. */
export function cartCount(lines: readonly CartLine[]): number {
	return lines.reduce((aantal, line) => aantal + line.quantity, 0);
}
