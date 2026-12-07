import type { Product } from './catalog';
import { addItem, cartCount, cartTotal, removeItem, type CartLine } from './cart';

const STORAGE_KEY = 'gifts4u-cart';
const isBrowser = typeof window !== 'undefined';

/**
 * Reactieve winkelwagen-store (Svelte 5 runes).
 *
 * De state leeft in de browser; op de server blijft de winkelwagen leeg en
 * wordt er nooit gemuteerd (de server hydrateert niet en handelt geen klikken
 * af). Zo is er geen gedeelde state tussen requests.
 */
class CartStore {
	lines = $state<CartLine[]>([]);

	total = $derived(cartTotal(this.lines));
	count = $derived(cartCount(this.lines));

	add(product: Product, quantity = 1): void {
		this.lines = addItem(this.lines, product, quantity);
		this.persist();
	}

	remove(sku: string): void {
		this.lines = removeItem(this.lines, sku);
		this.persist();
	}

	/** Leest de eerder opgeslagen winkelwagen uit sessionStorage (browser-only). */
	hydrate(): void {
		if (!isBrowser) return;

		const raw = sessionStorage.getItem(STORAGE_KEY);
		if (!raw) return;

		try {
			const parsed = JSON.parse(raw) as CartLine[];
			if (Array.isArray(parsed)) this.lines = parsed;
		} catch {
			// Corrupte of ongeldige data negeren; begin met een lege winkelwagen.
		}
	}

	private persist(): void {
		if (!isBrowser) return;
		sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.lines));
	}
}

export const cart = new CartStore();
