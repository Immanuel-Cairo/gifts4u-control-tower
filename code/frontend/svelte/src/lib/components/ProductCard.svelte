<script lang="ts">
	import type { Product } from '../catalog';
	import { hasPersonalization } from '../cart';
	import { cart } from '../cart.svelte';

	let { product }: { product: Product } = $props();

	let size = $state('');
	let color = $state('');
	let quantity = $state(1);
	let text = $state('');
	let photoName = $state('');
	let error = $state('');
	let fileInput: HTMLInputElement;

	$effect(() => {
		size = product.sizes[0] ?? '';
		color = product.colors[0]?.code ?? '';
	});

	const prijs = $derived(
		product.price.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' })
	);

	function onFileChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		photoName = input.files?.[0]?.name ?? '';
	}

	function add() {
		const cleanText = text.trim();
		if (!hasPersonalization(photoName, cleanText)) {
			error = 'Voeg een foto/ontwerp of een tekst toe voor personalisatie.';
			return;
		}
		if (!Number.isInteger(quantity) || quantity < 1) {
			error = 'Vul een geldig aantal in.';
			return;
		}
		error = '';
		cart.add(product, size, color, quantity, { photoName, text: cleanText });
		text = '';
		photoName = '';
		quantity = 1;
		if (fileInput) fileInput.value = '';
	}
</script>

<article
	class="flex h-full flex-col gap-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-white p-5 shadow-sm"
>
	<div class="space-y-1">
		<p class="text-xs font-semibold tracking-wide text-[var(--color-primary)] uppercase">
			{product.category}
		</p>
		<h2 class="text-xl" style="font-family: var(--font-heading)">{product.name}</h2>
		<p class="text-sm text-[var(--color-muted)]">Vanaf {prijs} per stuk</p>
	</div>

	<div class="grid grid-cols-3 gap-2">
		<label class="text-sm">
			<span class="mb-1 block text-[var(--color-muted)]">Maat</span>
			<select
				bind:value={size}
				class="w-full rounded-lg border border-[#cfc8bd] bg-white px-2 py-2"
			>
				{#each product.sizes as s (s)}
					<option value={s}>{s}</option>
				{/each}
			</select>
		</label>
		<label class="text-sm">
			<span class="mb-1 block text-[var(--color-muted)]">Kleur</span>
			<select
				bind:value={color}
				class="w-full rounded-lg border border-[#cfc8bd] bg-white px-2 py-2"
			>
				{#each product.colors as c (c.code)}
					<option value={c.code}>{c.label}</option>
				{/each}
			</select>
		</label>
		<label class="text-sm">
			<span class="mb-1 block text-[var(--color-muted)]">Aantal</span>
			<input
				type="number"
				min="1"
				bind:value={quantity}
				class="w-full rounded-lg border border-[#cfc8bd] bg-white px-2 py-2"
			/>
		</label>
	</div>

	<label class="text-sm">
		<span class="mb-1 block text-[var(--color-muted)]">Foto of ontwerp (optioneel bij tekst)</span>
		<input
			bind:this={fileInput}
			type="file"
			accept="image/*,.pdf"
			onchange={onFileChange}
			class="w-full text-sm"
		/>
		{#if photoName}
			<span class="mt-1 block text-xs text-[var(--color-muted)]">Gekozen: {photoName}</span>
		{/if}
	</label>

	<label class="text-sm">
		<span class="mb-1 block text-[var(--color-muted)]">Tekst op product (optioneel bij foto)</span>
		<input
			type="text"
			maxlength="60"
			bind:value={text}
			placeholder="Bijv. naam of korte tekst"
			class="w-full rounded-lg border border-[#cfc8bd] bg-white px-2 py-2"
		/>
	</label>

	{#if error}
		<p class="text-sm font-semibold text-[#a5240f]" role="alert">{error}</p>
	{/if}

	<button
		type="button"
		class="mt-auto rounded-full bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
		onclick={add}
	>
		In winkelwagen
	</button>
</article>
