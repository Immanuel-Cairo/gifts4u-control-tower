<script lang="ts">
	import { invalidate } from '$app/navigation';
	import SupplyChain from '#lib/components/SupplyChain.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let refreshing = $state(false);
	let refreshError = $state('');
	const affectedOrders = $derived(
		new Set(data.exceptions.flatMap((exception) => exception.affectedOrderIds)).size
	);
	const urgentExceptions = $derived(
		data.exceptions.filter((exception) => exception.urgency === 'high').length
	);
	const urgency = { low: 'Laag', medium: 'Middel', high: 'Hoog' };
	const dateTime = (value: string) =>
		new Date(value).toLocaleString('nl-NL', { timeZone: 'Europe/Amsterdam' });
	async function refresh() {
		refreshing = true;
		refreshError = '';
		try {
			await invalidate('control-tower:overview');
		} catch {
			refreshError = 'Vernieuwen mislukt. Getoonde gegevens zijn mogelijk verouderd.';
		} finally {
			refreshing = false;
		}
	}
</script>

<svelte:head><title>Control Tower · Gifts4U</title></svelte:head>

<div class="control-tower">
	<header class="topbar">
		<div>
			<p class="eyebrow">GIFTS4U · CONTROL TOWER</p>
			<h1>Een helder zicht op ieder cadeau<span>.</span></h1>
			<p>Van Hongkong tot aan de voordeur. Iedere stap in beeld.</p>
		</div>
		<button type="button" onclick={refresh} disabled={refreshing}
			>{refreshing ? 'Vernieuwen…' : 'Vernieuwen'}</button
		>
	</header>
	<div class="content">
		<div class="page-heading">
			<div>
				<p class="eyebrow">OVERZICHT</p>
				<h2>Jouw keten, in één overzicht.</h2>
				<p>Bevestigde orderstatussen en open uitzonderingen.</p>
			</div>
			<a class="outline-button" href="#exceptions"
				>Bekijk uitzonderingen <span aria-hidden="true">↗</span></a
			>
		</div>
		<dl class="metrics" aria-label="Samenvatting ketenoverzicht">
			<div>
				<dt>Bevestigde orders</dt>
				<dd>{data.error ? '—' : data.orders.length}</dd>
				<small>Ontvangen in Control Tower</small>
			</div>
			<div class="attention">
				<dt>Open uitzonderingen</dt>
				<dd>{data.error ? '—' : data.exceptions.length}</dd>
				<small>Wachten op opvolging</small>
			</div>
			<div>
				<dt>Gekoppelde orders</dt>
				<dd>{data.error ? '—' : affectedOrders}</dd>
				<small>Met een open uitzondering</small>
			</div>
			<div>
				<dt>Hoge urgentie</dt>
				<dd>{data.error ? '—' : urgentExceptions}</dd>
				<small>Uitzonderingen met prioriteit</small>
			</div>
		</dl>
		<SupplyChain />
		<p id="data-status" class:warning={data.error || refreshError} role="status" aria-live="polite">
			{#if data.error || refreshError}{data.error || refreshError}
			{:else if data.updatedAt}Laatst opgehaald: {dateTime(data.updatedAt)}. Gebruik Vernieuwen voor
				de actuele stand.{/if}
		</p>
		<section id="exceptions" class="panel" aria-labelledby="exceptions-heading">
			<h2 id="exceptions-heading">
				Open uitzonderingen <span class="count">{data.error ? '—' : data.exceptions.length}</span>
			</h2>
			<p>Een gemeld probleem verandert de laatst bevestigde orderstatus niet.</p>
			<div class="cards">
				{#if data.error}<p class="empty">
						Uitzonderingen zijn nog niet beschikbaar. {data.error}
					</p>{:else}
					{#each data.exceptions as exception (`${exception.source}:${exception.exceptionId}`)}
						<article class="exception">
							<span class="badge"
								>{exception.source.toUpperCase()} · Open · Urgentie {urgency[
									exception.urgency
								]}</span
							>
							<h3>{exception.cause}</h3>
							<dl>
								<div>
									<dt>Eigenaar</dt>
									<dd>{exception.owner}</dd>
								</div>
								<div>
									<dt>Vervolgactie</dt>
									<dd>{exception.nextAction}</dd>
								</div>
								<div class="wide">
									<dt>Gekoppelde orders</dt>
									<dd>
										{exception.affectedOrderIds.length
											? exception.affectedOrderIds.join(', ')
											: 'Geen individuele orders gekoppeld'}
									</dd>
								</div>
							</dl>
							<details>
								<summary>Registratiegegevens</summary>
								<p>
									Gebeurtenis: {dateTime(exception.occurredAt)}<br />Ontvangen: {dateTime(
										exception.receivedAt
									)}
								</p>
							</details>
						</article>
					{:else}<p class="empty">Er zijn geen open uitzonderingen ontvangen.</p>{/each}
				{/if}
			</div>
		</section>
		<section id="orders" class="panel" aria-labelledby="orders-heading">
			<h2 id="orders-heading">
				Bevestigde orders <span class="count">{data.error ? '—' : data.orders.length}</span>
			</h2>
			<div class="table-scroll">
				<table>
					<caption class="sr-only">Orders met hun laatst bevestigde status en levergegevens</caption
					><thead
						><tr
							><th scope="col">Order / klanttype</th><th scope="col">Bevestigde status</th><th
								scope="col">Leverbelofte</th
							><th scope="col">ETA · schatting</th><th scope="col">Registratie</th></tr
						></thead
					><tbody>
						{#if data.error}<tr
								><td colspan="5" class="empty"
									>Ordergegevens zijn nog niet beschikbaar. {data.error}</td
								></tr
							>{:else}
							{#each data.orders as order (order.orderId)}
								<tr>
									<td
										><strong class="order-id">{order.orderId}</strong><small
											>{order.data.customerType}</small
										></td
									>
									<td
										><span class="badge">{order.status}</span><small>Bron: {order.source}</small>
										{#each data.exceptions.filter( (exception) => exception.affectedOrderIds.includes(order.orderId) ) as exception (`${exception.source}:${exception.exceptionId}`)}<p
												class="order-warning"
											>
												Open uitzondering: {exception.cause}
											</p>{/each}
									</td>
									<td>{order.data.promisedDeliveryDate}</td>
									<td>{order.eta ?? 'Onbekend'}</td>
									<td
										><details>
											<summary>Ordergegevens</summary>
											<p>
												Gebeurtenis: {dateTime(order.occurredAt)}<br />Ontvangen: {dateTime(
													order.receivedAt
												)}
											</p>
											<ul>
												{#each order.data.lines as line (line.sku)}<li>
														{line.quantity} × {line.sku}
													</li>{/each}
											</ul>
										</details></td
									>
								</tr>
							{:else}<tr
									><td colspan="5" class="empty">Er zijn nog geen bevestigde orders ontvangen.</td
									></tr
								>{/each}
						{/if}
					</tbody>
				</table>
			</div>
		</section>
		<footer>Control Tower <span>Bevestigde feiten · Afwijkingen apart zichtbaar</span></footer>
	</div>
</div>

<style>
	.control-tower {
		color: var(--color-ink);
	}
	.topbar,
	.page-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
	}
	.topbar {
		padding: 28px 32px;
		border-bottom: 1px solid var(--color-border);
		background: white;
	}
	.content {
		padding: 28px 32px 0;
	}
	.eyebrow {
		font-size: 10px;
		letter-spacing: 1.4px;
		font-weight: 600;
	}
	h1 {
		font-size: clamp(22px, 2.4vw, 30px);
		letter-spacing: -0.8px;
		margin: 10px 0 6px;
	}
	h1 span {
		color: var(--tower-purple);
	}
	h2 {
		font-size: 20px;
		letter-spacing: -0.5px;
	}
	.page-heading h2 {
		font-size: 25px;
		margin: 8px 0;
	}
	h3 {
		font-weight: 600;
		font-size: 15px;
		line-height: 1.5;
		margin: 12px 0;
	}
	p {
		color: var(--color-muted);
		line-height: 1.6;
		margin-top: 8px;
		font-size: 12px;
	}
	button,
	.outline-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 12px;
		border-radius: 3px;
		padding: 12px 17px;
		font-size: 12px;
		font-weight: 600;
		cursor: pointer;
		min-height: 44px;
		text-decoration: none;
		flex-shrink: 0;
	}
	button {
		background: var(--tower-lime);
		border: 1px solid var(--tower-lime);
	}
	button:hover {
		background: #cee644;
	}
	button:disabled {
		opacity: 0.6;
		cursor: wait;
	}
	.outline-button {
		background: white;
		border: 1px solid #dddfd6;
	}
	.outline-button:hover {
		border-color: var(--tower-purple);
	}
	.metrics {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		margin: 24px 0;
		background: white;
		border: 1px solid var(--color-border);
		border-radius: 4px;
		overflow: hidden;
		gap: 0;
	}
	.metrics > div {
		padding: 22px;
		border-right: 1px solid var(--color-border);
	}
	.metrics > div:last-child {
		border: 0;
	}
	.metrics .attention {
		background: #f7fae9;
	}
	.metrics dt {
		font-size: 12px;
	}
	.metrics dd {
		font-size: 36px;
		font-weight: 600;
		letter-spacing: -1px;
		margin: 12px 0;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.metrics small {
		font-size: 11px;
		color: var(--color-muted);
	}
	.panel {
		margin-top: 24px;
		padding: 24px;
		background: white;
		border: 1px solid var(--color-border);
		border-radius: 4px;
		scroll-margin-top: 24px;
	}
	.count,
	.badge {
		display: inline-block;
		font-size: 11px;
		border-radius: 3px;
		padding: 5px 8px;
		background: #eef2e5;
		color: #43552a;
	}
	.count {
		margin-left: 8px;
		background: #f0ebfe;
		color: #6345aa;
		vertical-align: middle;
	}
	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
		gap: 16px;
		margin-top: 20px;
	}
	article {
		padding: 20px;
		border: 1px solid var(--color-border);
		border-left: 3px solid var(--tower-purple);
		border-radius: 3px;
		background: #fcfbff;
		overflow-wrap: anywhere;
		min-width: 0;
	}
	.exception .badge {
		background: #f0ebfe;
		color: #6345aa;
	}
	dl {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
		margin-top: 20px;
	}
	dt {
		font-size: 11px;
		color: var(--color-muted);
		margin-bottom: 5px;
	}
	dd {
		margin: 0;
		line-height: 1.5;
		font-size: 13px;
	}
	.wide {
		grid-column: 1 / -1;
	}
	details {
		font-size: 12px;
	}
	article details {
		margin-top: 20px;
		border-top: 1px solid var(--color-border);
		padding-top: 16px;
	}
	summary {
		cursor: pointer;
		font-weight: 600;
		color: #6345aa;
	}
	.order-warning {
		background: #f0ebfe;
		color: #6345aa;
		border-radius: 3px;
		padding: 8px;
	}
	.empty {
		padding: 28px 16px;
		color: var(--color-muted);
		text-align: center;
	}
	.cards .empty {
		border: 1px dashed var(--color-border);
		border-radius: 3px;
		grid-column: 1 / -1;
	}
	.warning {
		padding: 16px;
		background: #fff0d6;
		border-left: 3px solid #a36a13;
	}
	.table-scroll {
		overflow-x: auto;
		margin-top: 20px;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		text-align: left;
		font-size: 12px;
	}
	th {
		padding: 12px;
		background: #f6f7f3;
		color: var(--color-muted);
		font-weight: 500;
		white-space: nowrap;
	}
	td {
		padding: 16px 12px;
		border-bottom: 1px solid var(--color-border);
		vertical-align: top;
		min-width: 140px;
	}
	td small {
		display: block;
		color: var(--color-muted);
		margin-top: 8px;
	}
	.order-id {
		display: block;
		overflow-wrap: anywhere;
		min-width: 120px;
		max-width: 240px;
	}
	footer {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding: 24px 0;
		font-size: 11px;
		color: var(--color-muted);
	}
	@media (max-width: 1100px) {
		.metrics {
			grid-template-columns: repeat(2, 1fr);
		}
		.metrics > div:nth-child(2) {
			border-right: 0;
		}
		.metrics > div:nth-child(-n + 2) {
			border-bottom: 1px solid var(--color-border);
		}
	}
	@media (max-width: 600px) {
		.topbar,
		.page-heading {
			align-items: flex-start;
			flex-direction: column;
			gap: 16px;
		}
		.topbar {
			padding: 24px 20px;
		}
		.content {
			padding: 24px 16px 0;
		}
		.panel {
			padding: 20px 16px;
		}
		.metrics > div {
			padding: 16px;
		}
		article dl {
			grid-template-columns: 1fr;
		}
		footer {
			flex-direction: column;
		}
	}
</style>
