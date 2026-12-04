<script lang="ts">
	import { formatEta, statusLabels } from '#lib/dhl.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>DHL · Zendingen | GIFTS4U</title>
	<meta name="description" content="Bekijk per order de DHL-zendingen en verwachte levering." />
</svelte:head>

<main class="dhl-page">
	<nav aria-label="Hoofdnavigatie"><a href="/">GIFTS4U</a><span>DHL / Transport</span></nav>
	<header>
		<p class="eyebrow">ZENDINGEN</p>
		<h1>Volg de zending van je order.</h1>
		<p>Bekijk de bestemming, vervoersfase en verwachte levering op één plek.</p>
	</header>

	<section aria-labelledby="search-heading" class="panel">
		<h2 id="search-heading">Zoek een order</h2>
		<form method="GET" action="/dhl">
			<label for="orderId">Ordernummer</label>
			<div class="search-row">
				<input
					id="orderId"
					name="orderId"
					value={data.orderId}
					placeholder="Bijvoorbeeld 1001"
					maxlength="200"
					required
				/>
				<button type="submit">Bekijk zendingen <span aria-hidden="true">→</span></button>
			</div>
		</form>
	</section>

	{#if data.message}
		<p class="notice" role="alert">{data.message}</p>
	{:else if data.orderId}
		<section aria-labelledby="results-heading">
			<h2 id="results-heading">Zendingen voor order {data.orderId}</h2>
			{#each data.shipments as shipment (shipment.shipmentId)}
				<article class="panel shipment">
					<div class="shipment-heading">
						<h3>Zending {shipment.shipmentId}</h3>
						<span class="badge" class:delivered={shipment.status === 'Delivered'}
							>{statusLabels[shipment.status]}</span
						>
					</div>
					<dl>
						<div>
							<dt>Ordernummer</dt>
							<dd>{shipment.orderId}</dd>
						</div>
						<div>
							<dt>Bestemming</dt>
							<dd>
								{shipment.destination.recipientName}<br />{shipment.destination.addressLine}<br
								/>{`${shipment.destination.postalCode} ${shipment.destination.city}`}<br />{shipment
									.destination.countryCode}
							</dd>
						</div>
						<div>
							<dt>Verwachte levering · schatting</dt>
							<dd>
								{formatEta(shipment.eta)}<small>Nederlandse tijd</small>
							</dd>
						</div>
					</dl>
				</article>
			{:else}
				<p class="panel empty">
					Geen zendingen gevonden voor deze order. Controleer het ordernummer.
				</p>
			{/each}
		</section>
	{:else}
		<p class="empty">Vul een ordernummer in om de bijbehorende zendingen te bekijken.</p>
	{/if}
	<p class="footnote">
		De verwachte levering is een schatting. Een schatting verandert de vervoersfase niet.
	</p>
</main>

<style>
	/* Colors and typography follow products/prototype/styles.css. */
	:global(body) {
		margin: 0;
		background: #f4f5f0;
	}
	.dhl-page {
		max-width: 1080px;
		margin: auto;
		padding: 32px;
		color: #151612;
		font:
			16px Arial,
			Helvetica,
			sans-serif;
	}
	nav {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding-bottom: 24px;
		border-bottom: 1px solid #e8e9e4;
	}
	nav a {
		color: inherit;
		font-weight: 800;
		text-decoration: none;
	}
	header {
		padding: 40px 0 24px;
	}
	.eyebrow {
		color: #5b6157;
		font-size: 12px;
		font-weight: 700;
		letter-spacing: 0.14em;
	}
	h1 {
		font-size: clamp(28px, 4vw, 42px);
		line-height: 1.15;
		margin: 12px 0;
		letter-spacing: -0.035em;
	}
	h2 {
		font-size: 20px;
		margin: 0 0 20px;
	}
	h3 {
		font-size: 16px;
		margin: 0;
		overflow-wrap: anywhere;
	}
	header > p:last-child,
	.empty,
	.footnote {
		color: #5b6157;
		line-height: 1.6;
	}
	.panel {
		background: white;
		border: 1px solid #e8e9e4;
		border-radius: 16px;
		padding: 24px;
		margin-bottom: 24px;
	}
	label {
		display: block;
		font-size: 14px;
		font-weight: 700;
		margin-bottom: 8px;
	}
	.search-row {
		display: flex;
		gap: 12px;
	}
	input {
		flex: 1;
		min-width: 0;
		border: 1px solid #b8bdb2;
		border-radius: 8px;
		padding: 13px;
		font: inherit;
	}
	button {
		border: 0;
		border-radius: 8px;
		background: #daf352;
		color: #151612;
		padding: 14px 20px;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	:focus-visible {
		outline: 3px solid #7855e9;
		outline-offset: 4px;
	}
	.shipment-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20px;
	}
	.badge {
		padding: 8px 12px;
		background: #f0ebfe;
		color: #5030a7;
		border-radius: 24px;
		font-size: 13px;
		white-space: nowrap;
	}
	.delivered {
		background: #daf352;
		color: #151612;
	}
	dl {
		display: grid;
		grid-template-columns: 1fr 1.5fr 1.5fr;
		gap: 24px;
		margin: 28px 0 0;
	}
	dt {
		font-size: 13px;
		color: #5b6157;
		margin-bottom: 8px;
	}
	dd {
		margin: 0;
		line-height: 1.6;
		overflow-wrap: anywhere;
	}
	small {
		display: block;
		color: #5b6157;
		font-size: 12px;
		margin-top: 6px;
	}
	.notice {
		color: #8d3520;
		background: #fff3ee;
		border-radius: 12px;
		padding: 20px;
	}
	.footnote {
		font-size: 13px;
	}
	@media (max-width: 640px) {
		.dhl-page {
			padding: 20px 16px;
		}
		.search-row,
		.shipment-heading {
			flex-direction: column;
			align-items: stretch;
		}
		.badge {
			align-self: flex-start;
		}
		dl {
			grid-template-columns: 1fr;
		}
	}
</style>
