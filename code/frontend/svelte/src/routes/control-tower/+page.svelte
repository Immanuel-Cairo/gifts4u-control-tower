<script lang="ts">
	import { invalidate } from '$app/navigation';
	import SupplyChain from '#lib/components/SupplyChain.svelte';
	import OrderProgress, {
		currentStage,
		progress,
		type ProgressState
	} from '#lib/components/OrderProgress.svelte';
	import type { ControlTowerOrder } from '#lib/DTO/controlTowerDTO.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let refreshing = $state(false);
	let refreshError = $state('');
	const urgentExceptions = $derived(
		data.exceptions.filter((exception) => exception.urgency === 'high').length
	);
	const urgency = { low: 'Laag', medium: 'Middel', high: 'Hoog' };
	const dateTime = (value: string) =>
		new Date(value).toLocaleString('nl-NL', {
			timeZone: 'Europe/Amsterdam',
			dateStyle: 'short',
			timeStyle: 'short'
		});
	const exceptionsFor = (orderId: string) =>
		data.exceptions.filter((exception) => exception.affectedOrderIds.includes(orderId));
	function orderProgress(order: ControlTowerOrder) {
		const delayed = order.eta !== null && order.eta.slice(0, 10) > order.data.promisedDeliveryDate;
		const state: ProgressState = exceptionsFor(order.orderId).length
			? 'problem'
			: delayed
				? 'delayed'
				: 'ok';
		return progress(currentStage(order.status), state);
	}
	const examples = [
		{ label: 'Op schema: bij Printz', states: progress(2, 'ok') },
		{ label: 'Vertraagd: ETA na leverbelofte, in magazijn', states: progress(1, 'delayed') },
		{ label: 'Probleem: open uitzondering bij Printz', states: progress(2, 'problem') }
	];
	async function refresh() {
		refreshing = true;
		refreshError = '';
		try {
			await invalidate('control-tower:overview');
		} catch {
			refreshError = 'Vernieuwen mislukt. De getoonde gegevens zijn mogelijk verouderd.';
		} finally {
			refreshing = false;
		}
	}
</script>

<svelte:head><title>Control Tower · Gifts4U</title></svelte:head>

<div class="page">
	<header>
		<div>
			<h1>Control Tower</h1>
			<p role="status" aria-live="polite" class:warning={data.error || refreshError}>
				{#if data.error || refreshError}{data.error || refreshError}
				{:else if data.updatedAt}Bijgewerkt: {dateTime(data.updatedAt)}{/if}
			</p>
		</div>
		<button type="button" onclick={refresh} disabled={refreshing}
			>{refreshing ? 'Bezig…' : 'Vernieuwen'}</button
		>
	</header>

	<dl class="totals" aria-label="Totalen">
		<div>
			<dt>Orders</dt>
			<dd>{data.error ? '—' : data.orders.length}</dd>
		</div>
		<div>
			<dt>Open uitzonderingen</dt>
			<dd>{data.error ? '—' : data.exceptions.length}</dd>
		</div>
		<div>
			<dt>Hoge urgentie</dt>
			<dd>{data.error ? '—' : urgentExceptions}</dd>
		</div>
	</dl>

	<SupplyChain />

	<section id="exceptions" aria-labelledby="exceptions-heading">
		<h2 id="exceptions-heading">Open uitzonderingen</h2>
		<p class="note">Een uitzondering verandert de laatst bevestigde orderstatus niet.</p>
		<div class="table-scroll">
			<table>
				<thead>
					<tr>
						<th scope="col">Bron</th>
						<th scope="col">Oorzaak</th>
						<th scope="col">Urgentie</th>
						<th scope="col">Eigenaar</th>
						<th scope="col">Vervolgactie</th>
						<th scope="col">Orders</th>
						<th scope="col">Gemeld</th>
					</tr>
				</thead>
				<tbody>
					{#if data.error}
						<tr><td colspan="7" class="empty">Geen gegevens beschikbaar.</td></tr>
					{:else}
						{#each data.exceptions as exception (`${exception.source}:${exception.exceptionId}`)}
							<tr>
								<td>{exception.source.toUpperCase()}</td>
								<td class="wrap">{exception.cause}</td>
								<td
									><span class="urgency" class:high={exception.urgency === 'high'}
										>{urgency[exception.urgency]}</span
									></td
								>
								<td>{exception.owner}</td>
								<td class="wrap">{exception.nextAction}</td>
								<td
									>{exception.affectedOrderIds.length
										? exception.affectedOrderIds.join(', ')
										: '—'}</td
								>
								<td>{dateTime(exception.occurredAt)}</td>
							</tr>
						{:else}
							<tr><td colspan="7" class="empty">Geen open uitzonderingen.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>

	<section id="orders" aria-labelledby="orders-heading">
		<h2 id="orders-heading">Orders</h2>
		<div class="legend">
			<p>
				Voortgang in vier stappen: aangemaakt, magazijn, Printz, klant.
				<span class="key done">groen</span> doorgegeven of op schema,
				<span class="key delayed">oranje</span> vertraagd, <span class="key problem">rood</span>
				probleem,
				<span class="key open">grijs</span> nog niet bereikt.
			</p>
			<figure aria-labelledby="example-caption">
				<figcaption id="example-caption">Voorbeeld (geen echte orders)</figcaption>
				<ul>
					{#each examples as example (example.label)}
						<li><OrderProgress states={example.states} /><span>{example.label}</span></li>
					{/each}
				</ul>
			</figure>
		</div>
		<div class="table-scroll">
			<table>
				<thead>
					<tr>
						<th scope="col">Order</th>
						<th scope="col">Klanttype</th>
						<th scope="col">Voortgang</th>
						<th scope="col">Bevestigde status</th>
						<th scope="col">Leverbelofte</th>
						<th scope="col">ETA (schatting)</th>
						<th scope="col">Artikelen</th>
					</tr>
				</thead>
				<tbody>
					{#if data.error}
						<tr><td colspan="7" class="empty">Geen gegevens beschikbaar.</td></tr>
					{:else}
						{#each data.orders as order (order.orderId)}
							<tr>
								<td class="order-id">{order.orderId}</td>
								<td>{order.data.customerType}</td>
								<td><OrderProgress states={orderProgress(order)} /></td>
								<td>
									{order.status}
									<small>{order.source} · {dateTime(order.occurredAt)}</small>
									{#each exceptionsFor(order.orderId) as exception (`${exception.source}:${exception.exceptionId}`)}
										<small class="order-exception">Uitzondering: {exception.cause}</small>
									{/each}
								</td>
								<td>{order.data.promisedDeliveryDate}</td>
								<td>{order.eta ?? 'Onbekend'}</td>
								<td>
									{#each order.data.lines as line (line.sku)}
										<small>{line.quantity} × {line.sku}</small>
									{/each}
								</td>
							</tr>
						{:else}
							<tr><td colspan="7" class="empty">Nog geen orders ontvangen.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>
</div>

<style>
	.page {
		display: grid;
		gap: 20px;
		max-width: 1280px;
		padding: 24px 32px 40px;
	}
	header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
	}
	h1 {
		margin: 0;
		font-size: 24px;
	}
	h2 {
		margin: 0;
		font-size: 17px;
	}
	header p,
	.note {
		margin: 4px 0 0;
		font-size: 13px;
		color: var(--color-muted);
	}
	.warning {
		padding: 8px 12px;
		border-left: 3px solid #b3261e;
		background: #fdecea;
		color: #8c1d18;
	}
	button {
		min-height: 40px;
		padding: 8px 16px;
		border: 1px solid #1a5fb4;
		border-radius: var(--radius-small);
		background: #1a5fb4;
		color: white;
		font-weight: 700;
		cursor: pointer;
	}
	button:hover {
		background: #174f96;
	}
	button:disabled {
		opacity: 0.6;
		cursor: wait;
	}
	.totals {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin: 0;
	}
	.totals div {
		min-width: 160px;
		padding: 12px 16px;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background: white;
	}
	.totals dt {
		font-size: 13px;
		color: var(--color-muted);
	}
	.totals dd {
		margin: 4px 0 0;
		font-size: 24px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	section {
		scroll-margin-top: 16px;
	}
	.table-scroll {
		overflow-x: auto;
		margin-top: 10px;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background: white;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13px;
		text-align: left;
	}
	th {
		padding: 10px 12px;
		border-bottom: 1px solid var(--color-border);
		background: #f0f2f4;
		font-weight: 700;
		white-space: nowrap;
	}
	td {
		padding: 10px 12px;
		border-bottom: 1px solid #eceef0;
		vertical-align: top;
		white-space: nowrap;
	}
	tbody tr:last-child td {
		border-bottom: 0;
	}
	td.wrap {
		min-width: 220px;
		white-space: normal;
	}
	td small {
		display: block;
		margin-top: 2px;
		font-size: 12px;
		color: var(--color-muted);
	}
	.order-id {
		font-family: Consolas, monospace;
		font-size: 12px;
	}
	.urgency.high,
	.order-exception {
		color: #b3261e;
		font-weight: 700;
	}
	.order-exception {
		white-space: normal;
	}
	.empty {
		padding: 20px 12px;
		text-align: center;
		color: var(--color-muted);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 32px;
		margin-top: 8px;
		font-size: 13px;
		color: var(--color-muted);
	}
	.legend p {
		max-width: 420px;
		margin: 0;
		line-height: 1.6;
	}
	.key {
		font-weight: 700;
	}
	.key::before {
		content: '';
		display: inline-block;
		width: 10px;
		height: 10px;
		margin-right: 4px;
		border-radius: 2px;
		vertical-align: -1px;
		background: #dadce0;
	}
	.key.done::before {
		background: #1e8e3e;
	}
	.key.delayed::before {
		background: #e37400;
	}
	.key.problem::before {
		background: #d93025;
	}
	figure {
		margin: 0;
		padding: 10px 14px;
		border: 1px dashed #b8bcc2;
		border-radius: var(--radius);
		background: white;
	}
	figcaption {
		margin-bottom: 6px;
		font-weight: 700;
		color: var(--color-ink);
	}
	figure ul {
		display: grid;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	figure li {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	@media (max-width: 600px) {
		.page {
			padding: 16px;
		}
		header {
			flex-direction: column;
		}
	}
</style>
