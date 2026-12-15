<script lang="ts">
	import type { PageProps, PageData } from './$types';
	import { labels, formatTime, matches, routes, type Transport } from '#lib/DTO/transportDTO.ts';
	let { data }: PageProps = $props();
	let query = $state('');
	let errorsOnly = $state(false);
	type Line = PageData['lines'][number];
	const printLabels = {
		RECEIVED: 'Opdracht ontvangen',
		PRINTING: 'Printen',
		QUALITY_CHECK: 'Kwaliteitscontrole',
		READY_TO_SHIP: 'Verzendklaar',
		FAILED: 'Mislukt'
	};
	const failed = (line: Line) =>
		line.job?.status === 'FAILED' || line.PRINTZ?.failed || line.CUSTOMER?.failed;
	const lines = $derived(
		data.lines.filter(
			(line) =>
				(!errorsOnly || failed(line)) &&
				([line.orderId, line.itemId, line.sku].some((value) =>
					value.toLowerCase().includes(query.trim().toLowerCase())
				) ||
					(line.PRINTZ && matches(line.PRINTZ, query)) ||
					(line.CUSTOMER && matches(line.CUSTOMER, query)))
		)
	);
	const imports = $derived(
		data.imports.filter((row) => matches(row, query) && (!errorsOnly || row.failed))
	);
	function previousStep(events: NonNullable<Line['job']>['statusHistory']) {
		const last = [...events].reverse().find((event) => event.status !== 'FAILED');
		return last ? printLabels[last.status] : 'Onbekend';
	}
	function history(line: Line) {
		const print = (line.job?.statusHistory ?? []).map((event) => ({
			time: event.changedAt,
			source: 'Printz',
			name: event.changedById,
			status: printLabels[event.status]
		}));
		const dhl = [line.PRINTZ, line.CUSTOMER].flatMap((row) =>
			row
				? row.history.map((event) => ({
						time: event.changedAt,
						source: 'DHL · ' + routes[row.leg][1],
						name: event.changedBy,
						status: labels[event.status]
					}))
				: []
		);
		return [...print, ...dhl].sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
	}
</script>

<svelte:head><title>Orderketen · Control Tower</title></svelte:head>
{#snippet leg(row: Transport | undefined)}
	{@const last = row?.history.at(-1)}
	<li
		class:done={row?.status === 'DELIVERED'}
		class:active={!!row && row.status !== 'DELIVERED'}
		class:failed={row?.failed}
	>
		<strong>DHL</strong>
		{#if row}
			<span>{row.failed ? 'Fout · ' : ''}{labels[row.status]}</span>
			<small>{row.trackingNumber}</small>
			{#if row.pendingReceipt}<small>Bevestiging volgt</small>{/if}
			{#if last}<small>{last.changedBy} · {formatTime(last.changedAt)}</small>{/if}
		{:else}<span>Nog niet bevestigd</span>{/if}
	</li>
{/snippet}
<header class="mb-6 border-b border-[var(--color-border)] pb-4">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<h1 class="text-2xl">Orderketen</h1>
		<a href="/controle-tower/orders" data-sveltekit-reload class="text-sm font-bold">↻ Vernieuwen</a
		>
	</div>
	<div class="mt-4 flex flex-wrap items-center gap-5 text-sm">
		<input
			class="w-full max-w-sm rounded-lg border border-[var(--color-border)] bg-white px-4 py-2"
			type="search"
			bind:value={query}
			aria-label="Zoek een order of zending"
			placeholder="Ordernummer, SKU of Track & Trace"
		/>
		<label class="flex items-center gap-2"
			><input type="checkbox" bind:checked={errorsOnly} /> Alleen fouten</label
		>
		<a class="ml-auto font-semibold text-[var(--color-primary)]" href="/dhl"
			>DHL-medewerkerspagina ↗</a
		>
	</div>
</header>
{#if data.warning}<p class="mb-4 rounded-lg bg-amber-100 p-3" role="alert">{data.warning}</p>{/if}
<aside class="mb-5 rounded-lg border border-[var(--color-border)] bg-white p-4 text-sm">
	<h2 class="mb-2 font-semibold">Voorraadaanvoer</h2>
	<p>Hongkong → DHL → Magazijn Middelburg → Shop</p>
	<p class="mt-1 text-xs text-[var(--color-muted)]">
		Importpartijen staan los van de webshoporders. De winkel is een aparte bestemming.
	</p>
	{#each imports as row (row.id)}
		<details class="mt-3">
			<summary class="cursor-pointer"
				>{row.orderId} · {row.sku} · {row.trackingNumber} · {row.failed ? 'Fout · ' : ''}{labels[
					row.status
				]}{row.pendingReceipt ? ' · Voorraad nog niet bijgewerkt' : ''}</summary
			>
			{#each row.history as event (event.id)}<p>
					{formatTime(event.changedAt)} · DHL · {labels[event.status]} · {event.changedBy}
				</p>{/each}
		</details>
	{/each}
</aside>
<h2 class="mb-3 text-lg">Webshoporders ({lines.length} regels)</h2>
{#each lines as line (JSON.stringify([line.orderId, line.itemId]))}
	{@const events = history(line)}
	{@const job = line.job}
	{@const delivered = line.CUSTOMER?.status === 'DELIVERED' && !line.CUSTOMER.failed}
	<article
		class="mb-4 rounded-lg border border-[var(--color-border)] bg-white p-5 {failed(line)
			? 'border-l-4 border-l-red-600'
			: ''}"
	>
		<div class="flex flex-wrap items-center gap-x-4 gap-y-1">
			<h3 class="font-bold">{line.orderId}</h3>
			<span class="text-sm">SKU <b>{line.sku}</b></span>
			<span class="font-mono text-xs text-[var(--color-muted)]">{line.itemId}</span>
			{#if failed(line)}<b class="ml-auto text-sm text-red-700">Fout gemeld</b>{/if}
		</div>
		<ol aria-label="Route van webshop naar klant">
			<li class="done"><strong>Webshop</strong><span>Besteld</span></li>
			<li class:done={!!line.PRINTZ}>
				<strong>Magazijn</strong><span>{line.PRINTZ ? 'Aangemeld bij DHL' : 'Niet bevestigd'}</span>
			</li>
			{@render leg(line.PRINTZ)}
			<li
				class:done={job?.status === 'READY_TO_SHIP'}
				class:active={!!job && job.status !== 'READY_TO_SHIP'}
				class:failed={job?.status === 'FAILED'}
			>
				<strong>Printz</strong><span
					>{job ? printLabels[job.status] : 'Ontvangst niet bevestigd'}</span
				>
				{#if job?.status === 'FAILED'}<small>Laatste stap: {previousStep(job.statusHistory)}</small
					>{/if}
			</li>
			{@render leg(line.CUSTOMER)}
			<li class:done={delivered}>
				<strong>Klant</strong><span>{delivered ? 'Ontvangen bij klant' : 'Niet bevestigd'}</span>
			</li>
		</ol>
		<details class="border-t border-[var(--color-border)] pt-3 text-sm">
			<summary class="cursor-pointer font-semibold">Geschiedenis ({events.length})</summary>
			{#each events as event, i (i)}<p class="mt-2">
					{formatTime(event.time)} · {event.source} · {event.status} · {event.name}
				</p>{/each}
		</details>
	</article>
{:else}<p class="py-10 text-center text-sm">
		Geen orderregels beschikbaar voor deze selectie.
	</p>{/each}

<style>
	ol {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		margin: 1.5rem 0;
	}
	li {
		position: relative;
		text-align: center;
		padding: 1.4rem 0.25rem 0;
		font-size: 0.8rem;
		color: var(--color-muted);
		overflow-wrap: anywhere;
	}
	li::before {
		content: '';
		position: absolute;
		top: 0;
		left: 50%;
		transform: translateX(-50%);
		width: 13px;
		height: 13px;
		border-radius: 50%;
		background: var(--color-border);
	}
	li:not(:last-child)::after {
		content: '→';
		position: absolute;
		top: 5px;
		left: calc(50% + 10px);
		width: calc(100% - 20px);
		height: 2px;
		line-height: 0;
		text-align: right;
		font-size: 19px;
		background: var(--color-border);
	}
	strong,
	small,
	span {
		display: block;
	}
	small {
		font-size: 0.75rem;
		margin-top: 0.3rem;
	}
	li.done::before {
		background: #00845d;
	}
	li.active::before {
		border: 3px solid #00845d;
		background: white;
	}
	li.failed::before {
		background: #ba1d27;
		border-color: #ba1d27;
	}
	li.failed {
		color: #ba1d27;
	}
	strong {
		color: var(--color-ink);
		margin-bottom: 0.2rem;
	}
	@media (max-width: 950px) {
		ol {
			grid-template-columns: 1fr;
		}
		li {
			text-align: left;
			padding: 0 0 1.6rem 2rem;
		}
		li::before {
			top: 0.25rem;
			left: 7px;
		}
		li:not(:last-child)::after {
			content: '↓';
			top: 1.4rem;
			left: 6px;
			width: 2px;
			height: calc(100% - 1.4rem);
			display: flex;
			align-items: end;
			justify-content: center;
		}
	}
</style>
