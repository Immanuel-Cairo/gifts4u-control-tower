<script lang="ts">
	import Keten from '#lib/components/Keten.svelte';
	import { statusTekst, datum, datumTijd } from '#lib/demo/orders.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let order = $derived(data.order);
	// Nieuwste gebeurtenis bovenaan
	let historie = $derived([...order.historie].reverse());
</script>

<svelte:head>
	<title>Order {order.id} · Gifts4U Control Tower</title>
</svelte:head>

<main class="binnen">
	<nav class="kruimel" aria-label="Kruimelpad">
		<a href="/">Ketenoverzicht</a>
		<span aria-hidden="true">/</span>
		<span aria-current="page">Order {order.id}</span>
	</nav>

	<div class="paginakop kop">
		<div>
			<h1>Order <span class="mono nummer">{order.id}</span></h1>
			<p>{order.klant} · {order.type} · besteld op {datumTijd(order.besteld)}</p>
		</div>
		<span class="status {order.status}">{statusTekst[order.status]}</span>
	</div>

	<div class="kaart keten">
		<Keten stap={order.stap} status={order.status} labels />
	</div>

	<div class="raster">
		<div>
			<section aria-labelledby="producten-kop">
				<div class="sectiekop"><h2 id="producten-kop">Producten</h2></div>
				<div class="tabel">
					<table class="smal">
						<thead>
							<tr>
								<th scope="col">Product</th>
								<th scope="col" class="rechts">Aantal</th>
								<th scope="col">Printstatus</th>
							</tr>
						</thead>
						<tbody>
							{#each order.items as item (item.product)}
								<tr>
									<td>{item.product}</td>
									<td class="rechts mono">{item.aantal}</td>
									<td>{item.printStatus}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</section>

			<section aria-labelledby="historie-kop">
				<div class="sectiekop"><h2 id="historie-kop">Historie</h2></div>
				<ol class="kaart historie">
					{#each historie as g, i (i)}
						<li>
							<span class="mono tijd">{datumTijd(g.tijd)}</span>
							<span>{g.omschrijving}</span>
							<span class="bron">{g.bron}</span>
						</li>
					{/each}
				</ol>
			</section>
		</div>

		<aside>
			<section aria-labelledby="gegevens-kop">
				<div class="sectiekop"><h2 id="gegevens-kop">Gegevens</h2></div>
				<dl class="kaart gegevens">
					<dt>Klant</dt>
					<dd>{order.klant}</dd>
					<dt>Klanttype</dt>
					<dd>{order.type}</dd>
					<dt>Bezorgadres</dt>
					<dd>{order.bezorgadres}</dd>
					<dt>Beloofde leverdatum</dt>
					<dd>{datum(order.beloofd)}</dd>
					<dt>Track &amp; trace</dt>
					<dd class:mono={order.trackingCode}>{order.trackingCode ?? 'Nog niet verzonden'}</dd>
				</dl>
			</section>

			<section aria-labelledby="uitz-kop">
				<div class="sectiekop"><h2 id="uitz-kop">Uitzonderingen</h2></div>
				{#each data.uitzonderingen as u (u.omschrijving)}
					<div class="kaart uitzondering">
						<span class="urgentie {u.urgentie.toLowerCase()}">{u.urgentie}</span>
						<p class="titel">{u.omschrijving}</p>
						<p>Eigenaar: {u.eigenaar} · open sinds {u.openSinds}</p>
						<p>Volgende actie: {u.volgendeActie}</p>
					</div>
				{:else}
					<p class="kaart geen">Geen open uitzonderingen voor deze order.</p>
				{/each}
			</section>
		</aside>
	</div>

	<p class="voetnoot">Demogegevens. De koppeling met de services via de api-gateway volgt.</p>
</main>

<style>
	.kruimel {
		display: flex;
		gap: 8px;
		padding-top: 20px;
		font-size: 13px;
		color: var(--color-muted);
	}

	.kop {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 16px;
		padding-top: 12px;
	}

	.nummer {
		font-size: inherit;
	}

	.kaart {
		background: white;
		border: 1px solid var(--color-border);
		border-radius: 6px;
	}

	.keten {
		padding: 16px 18px;
	}

	.raster {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		gap: 24px;
	}

	.smal {
		min-width: 0;
	}

	/* Historie als tijdlijn */
	.historie {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.historie li {
		display: grid;
		grid-template-columns: 130px 1fr auto;
		gap: 12px;
		padding: 10px 14px;
		border-bottom: 1px solid #eceee9;
	}

	.historie li:last-child {
		border-bottom: 0;
	}

	.tijd {
		color: var(--color-muted);
	}

	.bron {
		font-size: 12px;
		color: var(--color-muted);
	}

	/* Gegevens */
	.gegevens {
		margin: 0;
		padding: 6px 16px;
	}

	.gegevens dt {
		padding-top: 10px;
		font-size: 12px;
		color: var(--color-muted);
	}

	.gegevens dd {
		margin: 2px 0 0;
		padding-bottom: 10px;
		border-bottom: 1px solid #eceee9;
	}

	.gegevens dd:last-child {
		border-bottom: 0;
	}

	.uitzondering {
		padding: 12px 16px;
	}

	.uitzondering + .uitzondering {
		margin-top: 10px;
	}

	.uitzondering p {
		margin: 4px 0 0;
		color: var(--color-muted);
	}

	.uitzondering .titel {
		color: var(--color-ink);
		font-weight: 600;
	}

	.geen {
		margin: 0;
		padding: 12px 16px;
		color: var(--color-muted);
	}

	@media (max-width: 860px) {
		.raster {
			grid-template-columns: 1fr;
		}

		.historie li {
			grid-template-columns: 1fr;
			gap: 2px;
		}
	}
</style>
