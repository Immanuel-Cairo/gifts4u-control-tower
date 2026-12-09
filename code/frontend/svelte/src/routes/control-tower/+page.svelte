<script lang="ts">
	import { invalidate } from '$app/navigation';
	import SupplyChain from '#lib/components/SupplyChain.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let refreshing = $state(false);
	let refreshError = $state('');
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
	<header>
		<div>
			<p class="eyebrow">CONTROL TOWER · KETENOVERZICHT</p>
			<h1>Zicht op iedere uitzondering<span>.</span></h1>
			<p>Bevestigde feiten en openstaande problemen, afzonderlijk in beeld.</p>
		</div>
		<button type="button" onclick={refresh} disabled={refreshing}
			>{refreshing ? 'Vernieuwen…' : 'Vernieuwen'}</button
		>
	</header>
	<SupplyChain />
	<p class:warning={data.error || refreshError} role="status" aria-live="polite">
		{#if data.error || refreshError}{data.error || refreshError}
		{:else if data.updatedAt}Laatst opgehaald: {dateTime(data.updatedAt)}. Gebruik Vernieuwen voor
			de actuele stand.{/if}
	</p>
	{#if !data.error}
		<section aria-labelledby="exceptions-heading">
			<h2 id="exceptions-heading">
				Open uitzonderingen <span class="count">{data.exceptions.length}</span>
			</h2>
			<p>Een gemeld probleem verandert de laatst bevestigde orderstatus niet.</p>
			<div class="cards">
				{#each data.exceptions as exception (`${exception.source}:${exception.exceptionId}`)}
					<article class="exception">
						<span class="badge"
							>{exception.source.toUpperCase()} · Open · Urgentie {urgency[exception.urgency]}</span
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
			</div>
		</section>
		<section aria-labelledby="orders-heading">
			<h2 id="orders-heading">Bevestigde orders <span class="count">{data.orders.length}</span></h2>
			<div class="cards">
				{#each data.orders as order (order.orderId)}
					<article>
						<h3>Order {order.orderId}</h3>
						<span class="badge">{order.status}</span>
						<dl>
							<div>
								<dt>Klanttype</dt>
								<dd>{order.data.customerType}</dd>
							</div>
							<div>
								<dt>Bron</dt>
								<dd>{order.source}</dd>
							</div>
							<div>
								<dt>Oorspronkelijke leverbelofte</dt>
								<dd>{order.data.promisedDeliveryDate}</dd>
							</div>
							<div>
								<dt>ETA</dt>
								<dd>{order.eta ?? 'Onbekend'}</dd>
							</div>
						</dl>
						{#each data.exceptions.filter( (exception) => exception.affectedOrderIds.includes(order.orderId) ) as exception (`${exception.source}:${exception.exceptionId}`)}<p
								class="order-warning"
							>
								Open uitzondering: {exception.cause}
							</p>{/each}
						<details>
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
						</details>
					</article>
				{:else}<p class="empty">Er zijn nog geen bevestigde orders ontvangen.</p>{/each}
			</div>
		</section>
	{/if}
</div>

<style>
	.control-tower {
		color: var(--color-ink);
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1.5rem;
		margin-bottom: 2rem;
	}
	.eyebrow {
		font-size: 0.7rem;
		letter-spacing: 0.12em;
		font-weight: 700;
	}
	h1 {
		font-size: clamp(1.75rem, 3vw, 2.5rem);
		font-weight: 700;
		line-height: 1.15;
		margin: 0.75rem 0;
	}
	h1 span {
		color: #7855e9;
	}
	p {
		color: var(--color-muted);
		line-height: 1.5;
		margin-top: 0.75rem;
	}
	button {
		background: #daf352;
		border: 1px solid #bfd538;
		border-radius: var(--radius-small);
		padding: 0.8rem 1.25rem;
		font-weight: 700;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.6;
		cursor: wait;
	}
	:focus-visible {
		outline: 3px solid #7855e9;
		outline-offset: 4px;
	}
	section {
		margin-top: 2rem;
	}
	h2 {
		font-size: 1.2rem;
		font-weight: 700;
	}
	h3 {
		font-weight: 600;
		font-size: 1.1rem;
		line-height: 1.5;
		margin: 0.75rem 0;
	}
	.count,
	.badge {
		display: inline-block;
		font-size: 0.75rem;
		border-radius: 1.5rem;
		padding: 0.35rem 0.65rem;
		background: #e8efe8;
		color: #405526;
	}
	.count {
		margin-left: 0.5rem;
		background: #f0ebfe;
		color: #6345aa;
	}
	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
		gap: 1rem;
		margin-top: 1rem;
	}
	article {
		padding: 1.5rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background: white;
		overflow-wrap: anywhere;
		min-width: 0;
	}
	.exception {
		border-top: 4px solid #7855e9;
	}
	.exception .badge {
		background: #f0ebfe;
		color: #6345aa;
	}
	dl {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		margin-top: 1.25rem;
	}
	dt {
		font-size: 0.75rem;
		color: var(--color-muted);
		margin-bottom: 0.35rem;
	}
	dd {
		margin: 0;
		line-height: 1.5;
	}
	.wide {
		grid-column: 1 / -1;
	}
	details {
		margin-top: 1.25rem;
		border-top: 1px solid var(--color-border);
		padding-top: 1rem;
		font-size: 0.85rem;
	}
	summary {
		cursor: pointer;
		font-weight: 600;
		color: #6345aa;
	}
	.order-warning {
		background: #f0ebfe;
		color: #6345aa;
		border-radius: var(--radius-small);
		padding: 0.75rem;
	}
	.empty {
		padding: 1.5rem;
		border: 1px dashed var(--color-border);
		border-radius: var(--radius-small);
	}
	.warning {
		padding: 1rem;
		background: #fff0d6;
		border-left: 3px solid #a36a13;
	}
	@media (max-width: 640px) {
		header {
			flex-direction: column;
			align-items: flex-start;
		}
		dl {
			grid-template-columns: 1fr;
		}
	}
</style>
