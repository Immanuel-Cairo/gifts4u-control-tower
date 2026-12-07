<script lang="ts">
	import ProductCard from '#lib/components/ProductCard.svelte';
	import { products } from '../../lib/catalog';
</script>

<svelte:head>
	<title>Assortiment · Gifts4U</title>
</svelte:head>

<section class="space-y-6">
	<header class="space-y-2">
		<h1 class="text-3xl sm:text-4xl">Assortiment</h1>
		<p class="max-w-2xl text-[var(--color-muted)]">
			Kies uit onze gepersonaliseerde cadeaus. Elke kaart toont de SKU die door de hele keten
			gebruikt wordt.
		</p>
	</header>

	{#if products.length === 0}
		<p
			class="rounded-[var(--radius)] border border-dashed border-[var(--color-border)] bg-white p-6 text-center text-[var(--color-muted)]"
		>
			Er zijn op dit moment geen producten beschikbaar.
		</p>
	{:else}
		<ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each products as product (product.sku)}
				<li>
					<ProductCard {product} />
				</li>
			{/each}
		</ul>
	{/if}
</section>
