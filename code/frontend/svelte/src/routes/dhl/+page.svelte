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
	<header>
		<p class="eyebrow">ZENDINGEN</p>
		<h1>Volg de zending van je order.</h1>
		<p class="page-intro">Bekijk de bestemming, vervoersfase en verwachte levering op één plek.</p>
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
