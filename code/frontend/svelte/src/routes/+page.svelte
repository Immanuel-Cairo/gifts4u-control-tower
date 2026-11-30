<script lang="ts">
	import { goto } from '$app/navigation';
	import Keten from '#lib/components/Keten.svelte';
	import {
		orders,
		uitzonderingen,
		statusTekst,
		heeftAandachtNodig,
		productenTekst,
		datum,
		type Order
	} from '#lib/demo/orders.ts';

	type Filter = 'alle' | 'aandacht' | 'afgerond';

	const filters: { id: Filter; label: string; past: (o: Order) => boolean }[] = [
		{ id: 'alle', label: 'Alle', past: () => true },
		{ id: 'aandacht', label: 'Aandacht nodig', past: heeftAandachtNodig },
		{ id: 'afgerond', label: 'Afgerond', past: (o) => o.status === 'afgerond' }
	];

	let filter = $state<Filter>('alle');
	let zoekterm = $state('');

	// Ordernummer zonder '#' en spaties, zodat '#1001' en '1001' hetzelfde zoeken
	let zoeknummer = $derived(zoekterm.replace(/[#\s]/g, ''));

	let zichtbareOrders = $derived(
		orders.filter(
			(o) =>
				filters.find((f) => f.id === filter)!.past(o) &&
				(zoeknummer === '' || o.id.includes(zoeknummer))
		)
	);

	// Enter in het zoekveld opent de order direct als er precies één resultaat is
	function zoek(event: SubmitEvent) {
		event.preventDefault();
		if (zichtbareOrders.length === 1) goto(`/orders/${zichtbareOrders[0].id}`);
	}

	const samenvatting = [
		{ label: 'Open orders', waarde: orders.filter((o) => o.status !== 'afgerond').length },
		{ label: 'In productie bij Printz', waarde: orders.filter((o) => o.stap === 'Printz').length },
		{ label: 'Onderweg met DHL', waarde: orders.filter((o) => o.stap === 'DHL').length },
		{ label: 'Open uitzonderingen', waarde: uitzonderingen.length, waarschuwing: true }
	];
</script>

<svelte:head>
	<title>Ketenoverzicht · Gifts4U Control Tower</title>
</svelte:head>

<main class="binnen">
	<div class="paginakop">
		<h1>Ketenoverzicht</h1>
		<p>Stand van alle orders, van webshop tot bezorging bij de klant.</p>
	</div>

	<dl class="samenvatting">
		{#each samenvatting as s (s.label)}
			<div>
				<dt>{s.label}</dt>
				<dd class:waarschuwing={s.waarschuwing}>{s.waarde}</dd>
			</div>
		{/each}
	</dl>

	<section aria-labelledby="orders-kop">
		<div class="sectiekop">
			<h2 id="orders-kop">Orders</h2>
			<div class="acties">
				<form role="search" onsubmit={zoek}>
					<label for="zoek" class="verborgen">Zoek op ordernummer</label>
					<input
						id="zoek"
						type="search"
						inputmode="numeric"
						placeholder="Zoek op ordernummer"
						autocomplete="off"
						bind:value={zoekterm}
					/>
				</form>
				<div class="tabs" role="group" aria-label="Orders filteren">
					{#each filters as f (f.id)}
						<button type="button" aria-pressed={filter === f.id} onclick={() => (filter = f.id)}>
							{f.label} <span class="aantal">{orders.filter(f.past).length}</span>
						</button>
					{/each}
				</div>
			</div>
		</div>

		<div class="tabel">
			<table>
				<thead>
					<tr>
						<th scope="col">Order</th>
						<th scope="col">Klant</th>
						<th scope="col">Producten</th>
						<th scope="col">Keten</th>
						<th scope="col" class="rechts">Beloofd</th>
						<th scope="col">Status</th>
					</tr>
				</thead>
				<tbody>
					{#each zichtbareOrders as order (order.id)}
						<tr>
							<td class="mono"><a href="/orders/{order.id}">{order.id}</a></td>
							<td>{order.klant}<span class="sub">{order.type}</span></td>
							<td>{productenTekst(order)}</td>
							<td><Keten stap={order.stap} status={order.status} /></td>
							<td class="rechts mono">{datum(order.beloofd)}</td>
							<td><span class="status {order.status}">{statusTekst[order.status]}</span></td>
						</tr>
					{:else}
						<tr>
							<td colspan="6" class="leeg">
								{#if zoeknummer}
									Geen order gevonden met nummer {zoeknummer}.
								{:else}
									Geen orders in deze selectie.
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section aria-labelledby="uitz-kop">
		<div class="sectiekop">
			<h2 id="uitz-kop">Open uitzonderingen</h2>
		</div>

		<div class="tabel">
			<table>
				<thead>
					<tr>
						<th scope="col">Urgentie</th>
						<th scope="col">Omschrijving</th>
						<th scope="col">Order</th>
						<th scope="col">Eigenaar</th>
						<th scope="col">Open sinds</th>
						<th scope="col">Volgende actie</th>
					</tr>
				</thead>
				<tbody>
					{#each uitzonderingen as u (u.omschrijving)}
						<tr>
							<td><span class="urgentie {u.urgentie.toLowerCase()}">{u.urgentie}</span></td>
							<td>{u.omschrijving}</td>
							<td class="mono"><a href="/orders/{u.order}">{u.order}</a></td>
							<td>{u.eigenaar}</td>
							<td>{u.openSinds}</td>
							<td>{u.volgendeActie}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<p class="voetnoot">Demogegevens. De koppeling met de services via de api-gateway volgt.</p>
</main>

<style>
	/* Samenvatting: één balk met vier cellen */
	.samenvatting {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		margin: 0;
		background: white;
		border: 1px solid var(--color-border);
		border-radius: 6px;
	}

	.samenvatting div {
		padding: 14px 18px;
	}

	.samenvatting div + div {
		border-left: 1px solid var(--color-border);
	}

	dt {
		color: var(--color-muted);
		font-size: 13px;
	}

	dd {
		margin: 2px 0 0;
		font-size: 24px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	dd.waarschuwing {
		color: var(--rood);
	}

	.acties {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	/* Zoekveld */
	input[type='search'] {
		font: inherit;
		font-size: 13px;
		width: 200px;
		min-height: 32px;
		padding: 5px 10px;
		border: 1px solid var(--color-border);
		border-radius: 6px;
		background: white;
		color: var(--color-ink);
	}

	input[type='search']:focus-visible {
		outline: 2px solid var(--color-primary);
		outline-offset: 1px;
	}

	.verborgen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Filtertabs */
	.tabs {
		display: inline-flex;
		max-width: 100%;
		overflow-x: auto;
		border: 1px solid var(--color-border);
		border-radius: 6px;
		background: white;
	}

	.tabs button {
		font: inherit;
		font-size: 13px;
		padding: 6px 12px;
		min-height: 32px;
		white-space: nowrap;
		border: 0;
		background: transparent;
		color: var(--color-muted);
		cursor: pointer;
	}

	.tabs button + button {
		border-left: 1px solid var(--color-border);
	}

	.tabs button[aria-pressed='true'] {
		background: var(--color-soft);
		color: var(--color-ink);
		font-weight: 600;
	}

	.tabs button:focus-visible {
		outline: 2px solid var(--color-primary);
		outline-offset: -2px;
	}

	.aantal {
		margin-left: 4px;
		color: var(--color-muted);
		font-weight: 400;
		font-variant-numeric: tabular-nums;
	}

	td a {
		font-weight: 600;
	}

	@media (max-width: 720px) {
		.samenvatting {
			grid-template-columns: repeat(2, 1fr);
		}

		.samenvatting div:nth-child(3) {
			border-left: 0;
		}

		.samenvatting div:nth-child(n + 3) {
			border-top: 1px solid var(--color-border);
		}

		input[type='search'] {
			width: 100%;
		}

		.acties,
		form {
			width: 100%;
		}
	}
</style>
