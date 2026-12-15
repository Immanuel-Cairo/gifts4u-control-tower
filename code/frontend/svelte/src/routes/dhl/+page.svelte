<script lang="ts">
	import { enhance } from '$app/forms';
	import { formatTime, labels, matches, phases, routes } from '#lib/DTO/transportDTO.ts';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	let query = $state('');
	let filter = $state('Alle');
	const statuses = [...phases, 'FAILED'] as const;
	const tabs = ['Alle', 'Onderweg', 'Fout', 'Afgeleverd'];
	const visible = $derived(
		data.shipments.filter(
			(row) =>
				matches(row, query) &&
				(filter === 'Alle' ||
					(filter === 'Fout'
						? row.failed
						: filter === 'Afgeleverd'
							? row.status === 'DELIVERED' && !row.failed
							: row.status === 'SENT' && !row.failed))
		)
	);
</script>

<svelte:head><title>Zendingen beheren | DHL</title></svelte:head>
<div class="min-h-screen bg-white text-[#191919]">
	<header class="bg-gradient-to-r from-[#fc0] via-[#ffda43] to-[#fff3bc]">
		<div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
			<a href="/dhl"><img src="/dhl.svg" alt="DHL" width="146" height="32" /></a>
			<nav class="flex flex-wrap items-center gap-6 text-sm font-bold">
				<a href="/dhl">Zendingen</a><a href="/controle-tower/orders">Control Tower ↗</a>
				{#if data.employee}<form method="POST" action="?/switch">
						<button class="cursor-pointer hover:underline">{data.employee} · Wisselen</button>
					</form>{/if}
			</nav>
		</div>
	</header>
	<div class="mx-auto max-w-6xl px-6 py-9">
		{#if !data.employee}
			<form
				class="mx-auto mt-12 max-w-md space-y-5 border-t-4 border-[#fc0] p-8 shadow-lg"
				method="POST"
				action="?/start"
			>
				<h1 class="text-3xl font-black text-[#d40511] uppercase">Mijn zendingen</h1>
				<label class="block font-bold"
					>Naam medewerker<input
						class="mt-2 block w-full border p-3 font-normal"
						name="name"
						autocomplete="name"
						placeholder="Voor- en achternaam"
						required
						maxlength="80"
					/></label
				>
				<button class="primary w-full">Aan de slag →</button>
			</form>
		{:else}
			<div class="flex flex-wrap items-center justify-between gap-5">
				<h1 class="text-3xl font-black tracking-tight text-[#d40511] uppercase sm:text-4xl">
					Mijn zendingen
				</h1>
				<form class="flex w-full max-w-lg" onsubmit={(event) => event.preventDefault()}>
					<input
						class="min-w-0 flex-1 border border-gray-500 px-4 py-3"
						type="search"
						aria-label="Zoek een zending"
						placeholder="Track & Trace, ordernummer of SKU"
						bind:value={query}
					/>
					<button class="primary" onclick={() => (filter = 'Alle')}>Zoeken</button>
				</form>
			</div>
			<div class="my-7 flex flex-wrap gap-6 border-b border-gray-300 text-sm">
				{#each tabs as tab (tab)}<button
						class="cursor-pointer border-b-4 border-transparent pb-3 font-bold aria-pressed:border-[#d40511] aria-pressed:text-[#d40511]"
						aria-pressed={tab === filter}
						onclick={() => (filter = tab)}>{tab}</button
					>{/each}
				<a class="ml-auto font-bold text-[#d40511]" href="/dhl" data-sveltekit-reload
					>↻ Vernieuwen</a
				>
			</div>
			<div class="mb-6 flex flex-wrap items-center gap-3 bg-[#f5f5f5] p-4 text-sm font-bold">
				{#each ['Hongkong', 'Magazijn Middelburg', 'Printz Middelburg', 'Klant'] as step, i (step)}
					{#if i}<span class="text-[#d40511]">→ DHL →</span>{/if}{step}
				{/each}
			</div>
			{#if data.warning}<p role="alert" class="mb-4 bg-amber-50 p-3">{data.warning}</p>{/if}
		{/if}
		{#if form?.error}<p role="alert" class="my-4 text-red-700">
				{form.error}
			</p>{:else if form?.success}<p role="status" class="mb-4 text-emerald-800">
				{form.success}
			</p>{/if}
		{#if data.employee}
			<div class="space-y-5">
				{#each visible as row (row.id + '-' + row.version)}
					{@const last = row.history.at(-1)}
					{@const index = phases.indexOf(row.status)}
					{@const current = row.failed ? 'FAILED' : row.status}
					<article
						class="border border-l-4 border-gray-200 p-5 shadow-sm {row.failed
							? 'border-l-[#d40511]'
							: 'border-l-[#fc0]'}"
					>
						<div class="flex flex-wrap items-start justify-between gap-4">
							<div>
								<p class="text-xs font-bold tracking-wider text-gray-600 uppercase">
									Track & Trace
								</p>
								<h2 class="my-1 text-xl font-black">{row.trackingNumber}</h2>
								<p class="text-sm">
									{row.leg === 'IMPORT' ? 'Importpartij' : 'Order'}
									{row.orderId} · SKU <b>{row.sku}</b>
								</p>
							</div>
							<div>
								<p class="font-bold">
									{routes[row.leg][0]} <span class="text-[#d40511]">→</span>
									{routes[row.leg][1]}
								</p>
								<p class="mt-1 text-sm text-gray-600">
									{last
										? last.changedBy + ' · ' + formatTime(last.changedAt)
										: 'Wacht op ontvangst door DHL'}
								</p>
							</div>
							<form method="POST" action="?/status" use:enhance class="flex flex-wrap gap-2">
								<input type="hidden" name="id" value={row.id} /><input
									type="hidden"
									name="version"
									value={row.version}
								/>
								<select
									name="status"
									required
									aria-label={'Status aanpassen voor ' + row.trackingNumber}
									class="min-w-0 cursor-pointer rounded-sm border border-gray-500 bg-white px-3 py-2 text-sm"
								>
									<option value="">{labels[current]} · Wijzigen</option>
									{#each statuses as status (status)}
										<option value={status} disabled={status === current}>
											{status === 'DELIVERED' && row.leg === 'CUSTOMER'
												? 'Ontvangen bij klant'
												: labels[status]}
										</option>
									{/each}
								</select>
								<button class="primary">Opslaan</button>
							</form>
						</div>
						{#if row.status === 'DELIVERED' && row.leg !== 'CUSTOMER' && !row.pendingReceipt}
							<p class="mt-3 text-xs text-gray-600">
								Ontvangst verwerkt. Een correctie draait de voorraadboeking of printopdracht niet
								terug.
							</p>
						{/if}
						{#if row.pendingReceipt}<p role="status" class="mt-4 text-amber-800">
								Ontvangst bij {routes[row.leg][1]} nog niet bevestigd. DHL probeert het opnieuw.
							</p>{/if}
						{#if row.failed}<p class="mt-4 font-bold text-red-700">
								Fout gemeld · laatst bevestigd: {labels[row.status]}
							</p>{/if}
						<ol class="my-5 grid grid-cols-4 text-center text-xs sm:text-sm">
							{#each phases as phase, i (phase)}
								<li class="relative pt-5 {i <= index ? 'font-bold' : 'text-gray-500'}">
									<span
										class="absolute top-1 left-0 h-1 w-full {i <= index
											? 'bg-[#fc0]'
											: 'bg-gray-200'}"
									></span>
									<span
										class="absolute top-0 left-1/2 size-3 -translate-x-1/2 rounded-full {i <= index
											? 'bg-[#d40511]'
											: 'bg-gray-300'}"
									></span>
									{labels[phase]}
								</li>
							{/each}
						</ol>
						{#if last}<details class="border-t border-gray-200 pt-3 text-sm">
								<summary class="cursor-pointer font-bold"
									>Geschiedenis ({row.history.length})</summary
								>
								{#each row.history as change (change.id)}<p class="mt-2">
										{formatTime(change.changedAt)} · {labels[change.status]} · {change.changedBy}
									</p>{/each}
							</details>{/if}
					</article>
				{:else}<p class="py-10 text-center">
						{data.warning ? 'Geen opgeslagen zendingen beschikbaar.' : 'Geen zendingen gevonden.'}
					</p>{/each}
			</div>
		{/if}
	</div>
</div>

<style>
	.primary {
		background: #d40511;
		color: white;
		border-radius: 3px;
		padding: 12px 22px;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}
	.primary:hover {
		background: #a8000c;
	}
	article {
		overflow-wrap: anywhere;
	}
</style>
