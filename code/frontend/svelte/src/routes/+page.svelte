<script lang="ts">
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const message = $derived(
		form && 'message' in form && typeof form.message === 'string' ? form.message : null
	);
	const success = $derived(
		form && 'success' in form && typeof form.success === 'string' ? form.success : null
	);

	function time(value: string): string {
		return new Date(value).toLocaleString('nl-NL', { dateStyle: 'short', timeStyle: 'short' });
	}
</script>

<svelte:head>
	<title>GIFTS-4-U · Control Tower demo</title>
	<meta name="description" content="Minimale demo van de GIFTS-4-U supply chain via de API gateway." />
</svelte:head>

<main class="demo-shell">
	<header class="hero">
		<p class="eyebrow">GIFTS-4-U · lokale demo</p>
		<h1>Control Tower</h1>
		<p class="intro">
			Plaats een order in de webshop. De gateway stuurt hem door, de webshop publiceert
			<code>order.received</code> en de Control Tower toont de order direct in het overzicht.
		</p>
		<p class="meta">Laatst vernieuwd: {time(data.generatedAt)}</p>
	</header>

	{#if data.errors.length}
		<section class="alert" aria-live="polite">
			<strong>Sommige services zijn nog niet bereikbaar:</strong>
			<ul>
				{#each data.errors as error}<li>{error}</li>{/each}
			</ul>
			<p>Start de services en de gateway met de runbook, en vernieuw daarna deze pagina.</p>
		</section>
	{/if}

	{#if message}
		<section class="alert alert-error" role="alert">{message}</section>
	{/if}
	{#if success}
		<section class="alert alert-success" role="status">{success}</section>
	{/if}

	<div class="grid">
		<section class="card">
			<h2>1. Nieuwe demo-order</h2>
			<p>Verzonden via <code>POST /webshop/orders</code> op de gateway.</p>
			<form method="POST">
				<label>
					Klanttype
					<select name="customerType">
						<option value="B2B">B2B</option>
						<option value="B2C">B2C</option>
					</select>
				</label>
				<label>
					SKU
					<input name="sku" value="MUG-WHITE" required maxlength="64" />
				</label>
				<label>
					Aantal
					<input name="quantity" type="number" value="10" min="1" max="1000000" required />
				</label>
				<label>
					Ontwerpversie
					<input name="designVersion" value="design-demo-v1" required maxlength="100" />
				</label>
				<label>
					Beloofde leverdatum
					<input name="promisedDeliveryDate" type="date" value="2099-12-24" required />
				</label>
				<button type="submit">Order plaatsen</button>
			</form>
		</section>

		<section class="card wide">
			<h2>2. Control Tower <span class="count">{data.orders.length}</span></h2>
			<p>Gelezen via <code>GET /control-tower/orders</code>. Alleen bevestigde ketendata.</p>
			{#if data.orders.length === 0}
				<p class="empty">Nog geen orders. Plaats er hierboven een, of draai de demo-seed.</p>
			{:else}
				<div class="table-wrap">
					<table>
						<thead>
							<tr>
								<th>Order</th>
								<th>Status</th>
								<th>Regels</th>
								<th>Beloofd</th>
								<th>Uitzondering</th>
								<th>Ontvangen</th>
							</tr>
						</thead>
						<tbody>
							{#each data.orders as order (order.eventId)}
								<tr>
									<td class="mono">{order.orderId.slice(0, 8)}…</td>
									<td><span class="badge">{order.status}</span></td>
									<td>
										{#each order.data.lines as line}
											{line.quantity}× {line.sku}<br />
										{/each}
									</td>
									<td>{order.data.promisedDeliveryDate}</td>
									<td>
										{#if order.exceptions.length}
											<span class="exception">{order.exceptions[0].cause}</span>
										{:else}
											—
										{/if}
									</td>
									<td>{time(order.receivedAt)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</section>

		<section class="card">
			<h2>3. Printz <span class="count">{data.printJobs.length}</span></h2>
			<p>Printopdrachten via <code>GET /printz/</code>.</p>
			{#each data.printJobs as job (job.id)}
				<div class="list-row">
					<span class="mono">{job.orderId}</span>
					<span>{job.sku}</span>
					<span class="badge subtle">{job.status}</span>
				</div>
			{:else}
				<p class="empty">Geen printjobs geladen.</p>
			{/each}
		</section>

		<section class="card">
			<h2>4. DHL <span class="count">{data.shipments.length}</span></h2>
			<p>Zendingen via <code>GET /dhl/shipments</code>.</p>
			{#each data.shipments as shipment (shipment.id)}
				<div class="list-row">
					<span class="mono">{shipment.orderReference}</span>
					<span>Zending {shipment.id.slice(0, 6)}…</span>
					<span class="badge subtle">{shipment.phase}</span>
				</div>
			{:else}
				<p class="empty">Geen zendingen geladen.</p>
			{/each}
		</section>
	</div>

	<footer>
		Demo-slice: echte voorraad, reserveringen en externe koppelingen zijn bewust buiten scope.
	</footer>
</main>

<style>
	.demo-shell {
		--ink: #172b25;
		--muted: #5f6d67;
		--line: #d9e2dc;
		--brand: #14533f;
		--brand-soft: #e9f3ed;
		max-width: 1180px;
		margin: 0 auto;
		padding: 40px 24px 64px;
		color: var(--ink);
		font-family: Inter, system-ui, 'Segoe UI', sans-serif;
	}
	.hero h1 {
		margin: 4px 0 8px;
		font-size: clamp(2rem, 5vw, 3rem);
		font-weight: 650;
		letter-spacing: -0.03em;
	}
	.eyebrow {
		margin: 0;
		color: var(--brand);
		font-size: 0.8rem;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.intro {
		max-width: 720px;
		margin: 0 0 12px;
		color: var(--muted);
		line-height: 1.6;
	}
	.meta,
	footer {
		color: var(--muted);
		font-size: 0.85rem;
	}
	code {
		padding: 1px 5px;
		border-radius: 5px;
		background: var(--brand-soft);
		font-size: 0.9em;
	}
	.alert {
		margin: 24px 0;
		padding: 14px 18px;
		border: 1px solid #e0b96b;
		border-radius: 10px;
		background: #fff9e8;
	}
	.alert ul {
		margin: 8px 0;
	}
	.alert-error {
		border-color: #d99a95;
		background: #fff0ee;
	}
	.alert-success {
		border-color: #8cbf9d;
		background: #edf8f0;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20px;
		margin-top: 28px;
	}
	.card {
		padding: 22px;
		border: 1px solid var(--line);
		border-radius: 14px;
		background: #fff;
		box-shadow: 0 8px 24px rgb(23 43 37 / 5%);
	}
	.card.wide {
		grid-column: 1 / -1;
	}
	.card h2 {
		margin: 0 0 6px;
		font-size: 1.25rem;
	}
	.card p {
		margin: 0 0 16px;
		color: var(--muted);
		font-size: 0.9rem;
	}
	.count {
		display: inline-block;
		min-width: 26px;
		padding: 2px 8px;
		border-radius: 999px;
		background: var(--brand-soft);
		color: var(--brand);
		font-size: 0.8rem;
		text-align: center;
	}
	form {
		display: grid;
		gap: 12px;
	}
	label {
		display: grid;
		gap: 5px;
		font-size: 0.85rem;
		font-weight: 600;
	}
	input,
	select {
		width: 100%;
		min-height: 42px;
		padding: 9px 11px;
		border: 1px solid var(--line);
		border-radius: 8px;
		font: inherit;
	}
	button {
		min-height: 44px;
		border: 0;
		border-radius: 8px;
		background: var(--brand);
		color: white;
		font-weight: 700;
		cursor: pointer;
	}
	button:hover {
		background: #0f4633;
	}
	.table-wrap {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.88rem;
	}
	th,
	td {
		padding: 10px 12px;
		border-bottom: 1px solid var(--line);
		text-align: left;
		vertical-align: top;
	}
	th {
		color: var(--muted);
		font-size: 0.75rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.badge {
		white-space: nowrap;
		padding: 3px 8px;
		border-radius: 999px;
		background: var(--brand);
		color: white;
		font-size: 0.75rem;
		font-weight: 700;
	}
	.badge.subtle {
		background: var(--brand-soft);
		color: var(--brand);
	}
	.exception {
		color: #a04a2f;
		font-weight: 600;
	}
	.mono {
		font-family: ui-monospace, 'SFMono-Regular', Consolas, monospace;
		font-size: 0.85em;
	}
	.list-row {
		display: grid;
		grid-template-columns: 1fr 1.4fr auto;
		gap: 10px;
		align-items: center;
		padding: 10px 0;
		border-bottom: 1px solid var(--line);
		font-size: 0.88rem;
	}
	.list-row:last-child {
		border-bottom: 0;
	}
	.empty {
		margin: 0;
		color: var(--muted);
		font-style: italic;
	}
	footer {
		margin-top: 28px;
	}
	@media (max-width: 760px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
