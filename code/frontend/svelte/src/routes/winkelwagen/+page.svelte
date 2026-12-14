<script lang="ts">
	import { onMount } from 'svelte';
	import { cart } from '../../lib/cart.svelte';
	import type { CheckoutResult } from '../../lib/order';

	type CheckoutResponse = CheckoutResult & { message?: string };

	onMount(() => {
		cart.hydrate();
	});

	let placing = $state(false);
	let checkout = $state<CheckoutResult | null>(null);
	let checkoutError = $state('');

	async function placeOrder() {
		placing = true;
		checkout = null;
		checkoutError = '';

		try {
			const response = await fetch('/api/checkout', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ lines: cart.lines })
			});
			const body = (await response.json().catch(() => null)) as CheckoutResponse | null;

			if (!response.ok) {
				checkoutError = body?.message ?? 'Bestelling plaatsen mislukt.';
				return;
			}

			if (!body) {
				checkoutError = 'De webshop ontving geen geldig antwoord.';
				return;
			}

			checkout = body;
		} catch {
			checkoutError = 'De webshop kon de voorraadservice niet bereiken. Probeer het opnieuw.';
		} finally {
			placing = false;
		}
	}

	const euro = (value: number) =>
		value.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' });

	const formatDeliveryDate = (value: string) =>
		new Date(`${value}T12:00:00`).toLocaleDateString('nl-NL', {
			weekday: 'long',
			day: 'numeric',
			month: 'long'
		});
</script>

<svelte:head>
	<title>Winkelwagen · Gifts4U</title>
</svelte:head>

<section class="space-y-6">
	<header class="space-y-2">
		<h1 class="text-3xl sm:text-4xl">Winkelwagen</h1>
		<p class="max-w-2xl text-[var(--color-muted)]">
			Bekijk wat je hebt klaargezet en plaats je bestelling. We checken eerst de voorraad bij het
			magazijn.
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

		<div
			class="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border)] pt-4"
		>
			<span class="text-lg font-semibold">Totaal</span>
			<div class="flex flex-wrap items-center gap-4">
				<span class="text-lg font-semibold">{euro(cart.total)}</span>
				<button
					type="button"
					class="rounded-full bg-[var(--color-primary)] px-6 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
					onclick={placeOrder}
					disabled={placing}
				>
					{placing ? 'Bezig met voorraadcheck…' : 'Bestelling plaatsen'}
				</button>
			</div>
		</div>

		<p class="text-sm text-[var(--color-muted)]">
			Bij het plaatsen van de bestelling checken we eerst de voorraad bij het magazijn. Alleen
			regels met voldoende voorraad gaan daarna als printverzoek naar Printz.
		</p>

		{#if checkoutError}
			<p class="rounded-[var(--radius)] border border-red-200 bg-red-50 p-4 text-sm text-red-800">
				{checkoutError}
			</p>
		{/if}

		{#if checkout}
			<section
				class="space-y-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-white p-5"
			>
				<header class="space-y-1">
					<h2 class="text-xl font-semibold">Bestelling {checkout.orderId}</h2>
					<p class="text-sm text-[var(--color-muted)]">
						Verwachte levering: {formatDeliveryDate(checkout.expectedDeliveryDate)}
					</p>
				</header>

				<ul class="space-y-2">
					{#each checkout.lines as line, index (index)}
						<li class="rounded-[var(--radius-small)] border border-[var(--color-border)] p-3">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<span class="font-mono text-sm">{line.sku}</span>
								<span
									class="rounded-full px-3 py-1 text-xs font-medium {line.printJobId
										? 'bg-green-100 text-green-800'
										: line.inStock
											? 'bg-amber-100 text-amber-800'
											: 'bg-red-100 text-red-700'}"
								>
									{line.printJobId
										? 'Printverzoek aangemaakt'
										: line.inStock
											? 'Printverzoek mislukt'
											: 'Niet op voorraad'}
								</span>
							</div>
							<p class="mt-1 text-sm text-[var(--color-muted)]">{line.message}</p>
							{#if line.printJobId}
								<p class="mt-1 font-mono text-xs text-[var(--color-muted)]">
									Printopdracht: {line.printJobId}
								</p>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	{/if}
</section>
