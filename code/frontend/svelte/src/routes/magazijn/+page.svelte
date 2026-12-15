<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Magazijn · Gifts4U</title>
</svelte:head>

<section class="space-y-6">
	<header class="space-y-2">
		<h1 class="text-3xl sm:text-4xl">Magazijn</h1>
	</header>

	{#if data.products.length === 0}
		<p
			class="rounded-[var(--radius)] border border-dashed border-[var(--color-border)] bg-white p-6 text-center text-[var(--color-muted)]"
		>
			Er zijn op dit moment geen producten beschikbaar.
		</p>
	{:else}
	<ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
		{#each data.products as product (product.sku)}
			<li class="rounded-[var(--radius)] border border-[var(--color-border)] bg-white p-4">
				<div class="flex items-start justify-between gap-2">
					<div>
						<h2 class="font-semibold">{product.name}</h2>
						<p class="text-sm text-[var(--color-muted)]">{product.sku}</p>
					</div>
					<span
						class="rounded-full px-2 py-0.5 text-xs font-medium
							{product.status === 'AVAILABLE' && product.stockQuantity > 0
								? 'bg-green-100 text-green-800'
								: 'bg-red-100 text-red-800'}"
					>
						{product.status === 'AVAILABLE' && product.stockQuantity > 0
							? 'Beschikbaar'
							: 'Niet beschikbaar'}
					</span>
				</div>
				<p class="mt-3 text-sm">€{Number(product.price).toFixed(2)}</p>
				<p class="text-sm text-[var(--color-muted)]">Voorraad: {product.stockQuantity}</p>
			</li>
		{/each}
	</ul>
{/if}   
</section>