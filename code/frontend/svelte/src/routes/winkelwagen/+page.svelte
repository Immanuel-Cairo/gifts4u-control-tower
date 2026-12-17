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
			if (body.saved) {
				cart.clear();
			}
		} catch {
			checkoutError = 'De webshop kon de voorraadservice niet bereiken. Probeer het opnieuw.';
		} finally {
			placing = false;
		}
	}

	const euro = (value: number) =>
		value.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' });
</script>

<svelte:head>
	<title>Winkelwagen | Gifts 4 You</title>
</svelte:head>

<section class="cart">
	<div class="heading">
		<p class="eyebrow">Je bestelling</p>
		<h1>Winkelwagen</h1>
		<p class="subtitle">
			Controleer je artikelen. Bij "Bestelling plaatsen" checken we de voorraad en sturen we een
			printverzoek naar Printz.
		</p>
	</div>

	{#if cart.lines.length === 0 && !checkout}
		<div class="empty">
			<h2>Je winkelwagen is nog leeg</h2>
			<p>Kies een cadeau in het assortiment en voeg het toe aan je winkelwagen.</p>
			<a class="shop-link" href="/assortiment">Naar het assortiment</a>
		</div>
	{:else}
		{#if cart.lines.length > 0}
			<ul class="lines">
				{#each cart.lines as line (line.sku + '|' + (line.photoName ?? '') + '|' + (line.text ?? ''))}
					<li class="line">
						<div class="line-main">
							<p class="name">{line.name}</p>
							<p class="meta">{line.sku}</p>
							{#if line.photoName || line.text}
								<p class="personalization">
									{#if line.photoName}Foto: {line.photoName}{/if}
									{#if line.photoName && line.text} · {/if}
									{#if line.text}Tekst: “{line.text}”{/if}
								</p>
							{/if}
						</div>
						<div class="line-side">
							<p class="qty">Aantal: {line.quantity}</p>
							<p class="price">{euro(line.price * line.quantity)}</p>
							<button
								class="remove"
								type="button"
								onclick={() => cart.remove(line.sku, line.photoName, line.text)}
							>
								Verwijderen
							</button>
						</div>
					</li>
				{/each}
			</ul>

			<div class="summary">
				<div class="total">
					<span>Totaal</span>
					<strong>{euro(cart.total)}</strong>
				</div>
				<div class="actions">
					<a class="shop-link secondary" href="/assortiment">Verder winkelen</a>
					<button class="place-order" type="button" onclick={placeOrder} disabled={placing}>
						{placing ? 'Bezig met controleren…' : 'Bestelling plaatsen'}
					</button>
				</div>
				<p class="note">Demo: voorraad wordt live gecontroleerd; je bestelling wordt opgeslagen in de webshop-service.</p>
			</div>
		{/if}

		{#if checkoutError}
			<p class="error" role="alert">{checkoutError}</p>
		{/if}

		{#if checkout}
			<div class="result" aria-live="polite">
				<p class="eyebrow">Bevestiging</p>
				<h2>Bestelling {checkout.orderId}</h2>
				<p class="delivery">
					Verwachte leverdatum: <strong>{checkout.expectedDeliveryDate}</strong>
				</p>
				{#if checkout.saveMessage}
					<p class="warning">{checkout.saveMessage}</p>
				{:else if checkout.saved}
					<p class="saved">Je bestelling is opgeslagen. Bewaar je ordernummer.</p>
				{/if}
				<ul class="result-lines">
					{#each checkout.lines as line (line.sku + line.message)}
						<li class:ok={line.inStock} class:fail={!line.inStock}>
							<span class="result-sku">{line.sku}</span>
							<span class="result-message">{line.message}</span>
						</li>
					{/each}
				</ul>
				<div class="actions">
					<a class="shop-link" href={`/bestelling/${checkout.orderId}`}>Bestelling volgen</a>
					<a class="shop-link secondary" href="/assortiment">Verder winkelen</a>
				</div>
			</div>
		{/if}
	{/if}
</section>

<style>
	.cart {
		max-width: 860px;
		margin: 0 auto;
		padding: 2rem 1.5rem 3rem;
		font-family: 'Sora', system-ui, sans-serif;
		color: #111827;
	}
	.heading { margin-bottom: 1.5rem; }
	.eyebrow {
		margin: 0 0 0.5rem;
		font-size: 0.8rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #e84e1b;
	}
	h1 { margin: 0; font-size: 2rem; font-weight: 700; color: #0f2147; }
	.subtitle { margin: 0.6rem 0 0; color: #6b7280; line-height: 1.6; }
	.empty {
		padding: 2rem;
		border: 1px dashed #d1d5db;
		border-radius: 14px;
		background: #fafafa;
		text-align: center;
	}
	.empty h2 { margin: 0 0 0.5rem; font-size: 1.2rem; color: #0f2147; }
	.empty p { margin: 0 0 1.25rem; color: #6b7280; }
	.lines { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
	.line {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 1rem 0;
		border-bottom: 1px solid #e5e7eb;
	}
	.name { margin: 0; font-weight: 600; color: #0f2147; }
	.meta { margin: 0.25rem 0 0; font-size: 0.9rem; color: #6b7280; }
	.personalization { margin: 0.4rem 0 0; font-size: 0.9rem; color: #374151; }
	.line-side { text-align: right; flex-shrink: 0; }
	.qty { margin: 0; font-size: 0.9rem; color: #6b7280; }
	.price { margin: 0.25rem 0 0.5rem; font-weight: 700; color: #0f2147; }
	.remove {
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-size: 0.85rem;
		color: #b91c1c;
		text-decoration: underline;
		cursor: pointer;
	}
	.summary {
		margin-top: 1.5rem;
		padding: 1.25rem;
		border: 1px solid #e5e7eb;
		border-radius: 14px;
		background: #fafafa;
	}
	.total { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; font-size: 1.1rem; color: #0f2147; }
	.total strong { font-size: 1.4rem; }
	.actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1rem; align-items: center; }
	.shop-link {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0.8rem 1.1rem;
		border-radius: 10px;
		background: #e84e1b;
		color: #ffffff;
		font-weight: 700;
		text-decoration: none;
	}
	.shop-link.secondary { background: #ffffff; color: #0f2147; border: 1px solid #d1d5db; }
	.place-order {
		padding: 0.8rem 1.1rem;
		border: 0;
		border-radius: 10px;
		background: #0f2147;
		color: #ffffff;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.place-order:disabled { opacity: 0.7; cursor: wait; }
	.note { margin: 1rem 0 0; font-size: 0.85rem; color: #6b7280; }
	.error { margin-top: 1rem; padding: 0.9rem 1rem; border-radius: 10px; background: #fef2f2; color: #991b1b; }
	.result { margin-top: 1.5rem; padding: 1.25rem; border: 1px solid #bfdbfe; border-radius: 14px; background: #eff6ff; }
	.result h2 { margin: 0; font-size: 1.3rem; color: #0f2147; }
	.delivery { margin: 0.5rem 0 0; color: #1f2937; }
	.saved { margin: 0.75rem 0 0; color: #166534; font-weight: 600; }
	.warning { margin: 0.75rem 0 0; color: #92400e; font-weight: 600; }
	.result-lines { list-style: none; margin: 1rem 0 0; padding: 0; display: flex; flex-direction: column; gap: 0.6rem; }
	.result-lines li { padding: 0.75rem 0.9rem; border-radius: 10px; display: flex; gap: 0.75rem; align-items: baseline; }
	.result-lines li.ok { background: #ecfdf5; color: #166534; }
	.result-lines li.fail { background: #fff7ed; color: #9a3412; }
	.result-sku { font-weight: 700; min-width: 5.5rem; }
	@media (max-width: 640px) {
		.line { flex-direction: column; }
		.line-side { text-align: left; }
		.result-lines li { flex-direction: column; gap: 0.2rem; }
	}
</style>
