<script lang="ts">
	import type { Product } from '../catalog';

	let { product }: { product: Product } = $props();
	const prijs = $derived(product.price.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' }));
</script>

<article class="flex h-full flex-col gap-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-white p-5 shadow-sm">
	<div class="space-y-1">
		<p class="text-xs font-semibold tracking-wide text-[var(--color-primary)] uppercase">{product.category}</p>
		<h2 class="text-xl" style="font-family: var(--font-heading)">{product.name}</h2>
		<p class="text-sm text-[var(--color-muted)]">Vanaf {prijs} per stuk</p>
	</div>
	<p class="text-sm text-[var(--color-muted)]">Maten: {product.sizes.join(', ')} · Kleuren: {product.colors.map((c) => c.label).join(', ')}</p>
	<a
		class="mt-auto inline-flex items-center justify-center rounded-full bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-white no-underline transition-opacity hover:opacity-90"
		href={`/assortiment/${product.code}`}
	>
		Bekijken & personaliseren
	</a>
</article>
