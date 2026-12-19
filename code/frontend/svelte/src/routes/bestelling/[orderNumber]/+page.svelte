<script lang="ts">
	import { friendlyOrderStatus } from '#lib/order-status.ts';

	let { data } = $props();
	const order = $derived(data.order);
	const status = $derived(order ? friendlyOrderStatus(order.status, order.lines.map((l: any) => l.lineStatus ?? '')) : null);

	const steps = ['Bestelling ontvangen', 'In productie (Printz)', 'Klaar voor verzending', 'Onderweg (DHL)', 'Bezorgd'] as const;
	const stepIndex = $derived(
		status === 'Verzonden' ? 3 : status === 'Klaar voor verzending' ? 2 : status === 'In productie' ? 1 : 0
	);

	function fmt(v: string | null | undefined) {
		if (!v) return null;
		const d = new Date(v);
		return Number.isNaN(d.getTime()) ? null : d.toLocaleString('nl-NL');
	}

	const history = $derived.by(() => {
		if (!order) return [] as { when: string; label: string; detail: string }[];
		const items: { when: string; label: string; detail: string }[] = [];
		items.push({ when: fmt(order.receivedAt) ?? '-', label: 'Bestelling ontvangen', detail: `Order ${order.orderNumber} is ontvangen.` });
		for (const line of order.lines) {
			const s = (line.lineStatus ?? '').toUpperCase();
			if (s.includes('PRINT')) items.push({ when: fmt(order.receivedAt) ?? '-', label: 'In productie', detail: `${line.sku} (x${line.quantity}) staat bij Printz.` });
			if (s.includes('READY')) items.push({ when: '-', label: 'Klaar voor verzending', detail: `${line.sku} is klaar voor verzending.` });
			if (s.includes('SHIP') || s.includes('DELIVER')) items.push({ when: '-', label: 'Onderweg', detail: `${line.sku} is overgedragen aan verzending (demo).` });
		}
		if (items.length === 1) items.push({ when: '-', label: 'Wachten op volgende update', detail: 'Er is nog geen volgende scan bekend. Ververs de pagina later.' });
		return items;
	});
</script>

<svelte:head><title>Bestelling {data.orderNumber} | Gifts 4 You</title></svelte:head>

<section class="track">
	<p class="eyebrow">Bestelling volgen</p>
	<h1>Bestelling {data.orderNumber}</h1>

	{#if data.error}
		<div class="card error"><p>{data.error}</p><a href="/bestelling">Andere bestelling opzoeken</a></div>
	{:else if order}
		<div class="card">
			<p class="label">Huidige status</p>
			<p class="status">{status}</p>
			<p class="meta">Verwachte leverdatum: <strong>{order.expectedDeliveryDate?.slice(0,10) ?? '-'}</strong></p>
			<p class="meta">Ontvangen op: {fmt(order.receivedAt) ?? '-'}</p>
		</div>

		<div class="card">
			<h2>Verzendstatus</h2>
			<ol class="timeline">
				{#each steps as step, i}
					<li class:done={i <= stepIndex} class:current={i === stepIndex}>
						<span class="dot"></span>
						<span class="step-label">{step}</span>
						{#if i === 0}<span class="step-time">{fmt(order.receivedAt) ?? ''}</span>{/if}
						{#if i === 4 && stepIndex >= 4}<span class="step-time">{order.expectedDeliveryDate?.slice(0,10) ?? ''}</span>{/if}
					</li>
				{/each}
			</ol>
		</div>

		<div class="card">
			<h2>Verzendgeschiedenis</h2>
			<ul class="history">
				{#each history as item}
					<li>
						<div class="when">{item.when}</div>
						<div><div class="hlabel">{item.label}</div><div class="muted small">{item.detail}</div></div>
					</li>
				{/each}
			</ul>
			<p class="muted small note">Demo-weergave: DHL-scanhistorie verschijnt hier zodra die events beschikbaar zijn. Ververs de pagina voor de laatste status.</p>
		</div>

		<div class="card">
			<h2>Artikelen</h2>
			<ul class="lines">
				{#each order.lines as line}
					<li><span class="sku">{line.sku}</span> <span class="muted">x{line.quantity}</span> <span class="pill">{line.lineStatus}</span></li>
				{/each}
			</ul>
		</div>
	{:else}
		<div class="card error"><p>Bestelling niet gevonden.</p></div>
	{/if}
</section>

<style>
	.track { max-width: 820px; margin: 0 auto; padding: 2rem 1.5rem; font-family: 'Sora', system-ui, sans-serif; color:#111827; }
	.eyebrow { margin:0 0 .5rem; font-size:.8rem; font-weight:600; letter-spacing:.08em; text-transform:uppercase; color:#e84e1b; }
	h1 { margin:0 0 1rem; color:#0f2147; font-size:2rem; }
	.card { background:#fff; border:1px solid #e5e7eb; border-radius:14px; padding:1.25rem; margin-bottom:1rem; }
	.label { margin:0; color:#6b7280; font-size:.85rem; }
	.status { margin:.25rem 0 .75rem; font-size:1.6rem; font-weight:800; color:#0f2147; }
	.meta { margin:.25rem 0; color:#374151; }
	h2 { margin:0 0 .75rem; font-size:1.1rem; color:#0f2147; }
	.timeline { list-style:none; margin:0; padding:0; }
	.timeline li { display:grid; grid-template-columns: 24px 1fr auto; gap:.75rem; align-items:start; padding:.5rem 0; position:relative; }
	.timeline li:not(:last-child)::before { content:''; position:absolute; left:11px; top:28px; bottom:-8px; width:2px; background:#e5e7eb; }
	.dot { width:22px; height:22px; border-radius:50%; background:#e5e7eb; border:2px solid #d1d5db; display:inline-block; margin-top:2px; }
	.timeline li.done .dot { background:#0f2147; border-color:#0f2147; }
	.timeline li.current .step-label { color:#0f2147; font-weight:700; }
	.step-label { color:#6b7280; }
	.timeline li.done .step-label { color:#111827; }
	.step-time { color:#6b7280; font-size:.85rem; }
	.history { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; }
	.history li { display:grid; grid-template-columns: 170px 1fr; gap:1rem; padding:.75rem 0; border-bottom:1px solid #f3f4f6; }
	.when { color:#6b7280; font-size:.85rem; }
	.hlabel { font-weight:600; color:#111827; }
	.lines { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:.6rem; }
	.lines li { display:flex; gap:.75rem; align-items:center; padding:.5rem 0; border-bottom:1px solid #f3f4f6; }
	.sku { font-weight:700; color:#0f2147; min-width:90px; }
	.pill { margin-left:auto; font-size:.75rem; background:#eff6ff; color:#1d4ed8; padding:.25rem .6rem; border-radius:999px; }
	.muted { color:#6b7280; }
	.small { font-size:.85rem; }
	.note { margin-top:1rem; }
	.error { background:#fff7ed; border-color:#fed7aa; color:#9a3412; }
	.error a { color:#0f2147; font-weight:600; }
	@media (max-width:640px) { .history li { grid-template-columns: 1fr; gap:.2rem; } .timeline li { grid-template-columns: 24px 1fr; } .step-time { grid-column:2; } }
</style>
