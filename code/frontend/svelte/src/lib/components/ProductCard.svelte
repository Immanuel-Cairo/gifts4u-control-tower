<script lang="ts">
	import type { Product } from '../catalog';
	import { cart } from '../cart.svelte';

	let { product }: { product: Product } = $props();

	const prijs = $derived(
		product.price.toLocaleString('nl-NL', {
			style: 'currency',
			currency: 'EUR'
		})
	);
</script>

<article
	class="flex h-full flex-col gap-2 rounded-[var(--radius)] border border-[var(--color-border)] bg-white p-4 shadow-sm"
>
	<div class="space-y-1">
		<h2 class="text-lg" style="font-family: var(--font-heading)">{product.name}</h2>
		<p class="text-sm text-[var(--color-muted)]">{product.category}</p>
	</div>

	<dl class="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
		<dt class="text-[var(--color-muted)]">SKU</dt>
		<dd class="font-mono">{product.sku}</dd>
		<dt class="text-[var(--color-muted)]">Maat</dt>
		<dd>{product.size}</dd>
		<dt class="text-[var(--color-muted)]">Kleur</dt>
		<dd>{product.color}</dd>
	</dl>

	<p class="mt-auto pt-2 text-base font-semibold">{prijs}</p>

	<button
		type="button"
		class="rounded-[var(--radius-small)] bg-[var(--color-primary)] px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
		onclick={() => cart.add(product)}
	>
		In winkelwagen
	</button>
</article>
