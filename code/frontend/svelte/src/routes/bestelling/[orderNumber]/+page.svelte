<script lang="ts">
	import { friendlyOrderStatus } from '#lib/order-status.ts';

	let { data } = $props();
	const order = $derived(data.order);
	const status = $derived(order ? friendlyOrderStatus(order.status, order.lines.map((l: any) => l.lineStatus ?? '')) : null);
</script>

<svelte:head><title>Bestelling {data.orderNumber} | Gifts 4 You</title></svelte:head>

<section class="track">
	<p class="eyebrow">Bestelling volgen</p>
	<h1>Bestelling {data.orderNumber}</h1>

	{#if data.error}
		<div class="card error"><p>{data.error}</p><a href="/bestelling">Andere bestelling opzoeken</a></div>
	{:else if order}
		<div class="card">
			<p class="label">Status</p>
			<p class="status">{status}</p>
			<p class="meta">Verwachte leverdatum: <strong>{order.expectedDeliveryDate?.slice(0,10) ?? '-'}</strong></p>
			<p class="meta">Ontvangen op: {new Date(order.receivedAt).toLocaleString('nl-NL')}</p>
		</div>

		<div class="card">
			<h2>Artikelen</h2>
			<ul class="lines">
				{#each order.lines as line}
					<li><span class="sku">{line.sku}</span> <span class="muted">x{line.quantity}</span> <span class="pill">{line.lineStatus}</span></li>
				{/each}
			</ul>
		</div>
		<p class="muted small">Dit is een demo-statuspagina. Ververs de pagina om de laatste status te zien.</p>
	{:else}
		<div class="card error"><p>Bestelling niet gevonden.</p></div>
	{/if}
</section>

<style>
	.track { max-width: 760px; margin: 0 auto; padding: 2rem 1.5rem; font-family: 'Sora', system-ui, sans-serif; color:#111827; }
	.eyebrow { margin:0 0 .5rem; font-size:.8rem; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:#e84e1b; }
	h1 { margin:0 0 1rem; color:#0f2147; font-size:2rem; }
	.card { background:#fff; border:1px solid #e5e7eb; border-radius:14px; padding:1.25rem; margin-bottom:1rem; }
	.label { margin:0; color:#6b7280; font-size:.85rem; }
	.status { margin:.25rem 0 .75rem; font-size:1.6rem; font-weight:800; color:#0f2147; }
	.meta { margin:.25rem 0; color:#374151; }
	h2 { margin:0 0 .75rem; font-size:1.1rem; color:#0f2147; }
	.lines { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:.6rem; }
	.lines li { display:flex; gap:.75rem; align-items:center; padding:.5rem 0; border-bottom:1px solid #f3f4f6; }
	.sku { font-weight:700; color:#0f2147; min-width:90px; }
	.pill { margin-left:auto; font-size:.75rem; background:#eff6ff; color:#1d4ed8; padding:.25rem .6rem; border-radius:999px; }
	.muted { color:#6b7280; }
	.small { font-size:.85rem; }
	.error { background:#fff7ed; border-color:#fed7aa; color:#9a3412; }
	.error a { color:#0f2147; font-weight:600; }
</style>
