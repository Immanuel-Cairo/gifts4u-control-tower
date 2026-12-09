<script lang="ts">
	import { onMount } from 'svelte';
	import { cart } from '../../lib/cart.svelte';

	onMount(() => {
		cart.hydrate();
	});

	const euro = (value: number) =>
		value.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' });
</script>

<svelte:head>
	<title>Winkelwagen · Gifts4U</title>
</svelte:head>

<section class="space-y-6">
	<header class="space-y-2">
		<h1 class="text-3xl sm:text-4xl">Winkelwagen</h1>
		<p class="max-w-2xl text-[var(--color-muted)]">
			Bekijk wat je hebt klaargezet. Afrekenen volgt in een latere stap.
		</p>
	</header>

	{#if cart.lines.length === 0}
		<p
			class="rounded-[var(--radius)] border border-dashed border-[var(--color-border)] bg-white p-6 text-center text-[var(--color-muted)]"
		>
			Je winkelwagen is nog leeg. Voeg producten toe via het
			<a class="underline" href="/assortiment">assortiment</a>.
		</p>
	{:else}
		<ul class="space-y-3">
			{#each cart.lines as line (`${line.sku}|${line.photoName}|${line.text}`)}
				<li
					class="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius)] border border-[var(--color-border)] bg-white p-4"
				>
					<div class="space-y-1">
						<p class="font-semibold">{line.name}</p>
						<p class="font-mono text-sm text-[var(--color-muted)]">{line.sku}</p>
						{#if line.photoName}
							<p class="text-sm text-[var(--color-muted)]">
								Foto/ontwerp: <span class="font-medium">{line.photoName}</span>
							</p>
						{/if}
						{#if line.text}
							<p class="text-sm text-[var(--color-muted)]">
								Tekst: <span class="font-medium">“{line.text}”</span>
							</p>
						{/if}
					</div>
					<div class="flex items-center gap-4">
						<span class="text-sm text-[var(--color-muted)]">
							{line.quantity} × {euro(line.price)}
						</span>
						<span class="font-semibold">{euro(line.price * line.quantity)}</span>
						<button
							type="button"
							class="text-sm text-[var(--color-accent)] underline"
							onclick={() => cart.remove(line.sku, line.photoName, line.text)}
						>
							Verwijderen
						</button>
					</div>
				</li>
			{/each}
		</ul>

		<div class="flex items-center justify-between border-t border-[var(--color-border)] pt-4">
			<span class="text-lg font-semibold">Totaal</span>
			<span class="text-lg font-semibold">{euro(cart.total)}</span>
		</div>
	{/if}
</section>
