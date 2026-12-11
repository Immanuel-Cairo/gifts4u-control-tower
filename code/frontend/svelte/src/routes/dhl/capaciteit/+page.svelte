<script lang="ts">
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>DHL · Capaciteitsplanning | GIFTS4U</title></svelte:head>

<main class="dhl-page">
	<p class="eyebrow">TRANSPORTPLANNING</p>
	<h1>Grip op de capaciteit.</h1>
	<p class="page-intro">Vergelijk de geplande vervoersvraag met de beschikbare ruimte per datum.</p>
	<section class="panel" aria-labelledby="date-heading">
		<h2 id="date-heading">Kies een planningsdatum</h2>
		<form method="GET" action="/dhl/capaciteit">
			<label for="planning-date">Datum</label>
			<div class="search-row">
				<input id="planning-date" name="date" type="date" value={data.date} required /><button
					type="submit">Bekijk capaciteit</button
				>
			</div>
		</form>
	</section>
	{#if data.message}<p class="notice" role="alert">{data.message}</p>{/if}
	{#if form?.message}<p
			class:notice={!form.saved}
			class:success={form.saved}
			role={form.saved ? 'status' : 'alert'}
		>
			{form.message}
		</p>{/if}
	{#if data.capacity}
		<section class="panel" aria-labelledby="capacity-heading">
			<h2 id="capacity-heading">Capaciteit op {data.date}</h2>
			<dl class="capacity-figures">
				<div>
					<dt>Geplande zendingen</dt>
					<dd>{data.capacity.planned}</dd>
				</div>
				<div>
					<dt>Beschikbare capaciteit</dt>
					<dd>{data.capacity.available}</dd>
				</div>
				<div class:shortage={data.capacity.shortage > 0}>
					<dt>Tekort</dt>
					<dd>{data.capacity.shortage}</dd>
				</div>
			</dl>
			<p class:notice={data.capacity.shortage > 0} role="status">
				{data.capacity.shortage > 0
					? `Er is ruimte nodig voor ${data.capacity.shortage} extra zendingen.`
					: 'De geplande zendingen passen binnen de beschikbare capaciteit.'}
			</p>
		</section>
	{:else if data.canEdit}
		<p class="empty">
			Voor deze datum is nog geen planning vastgelegd. De capaciteit is nog onbekend.
		</p>
	{/if}
	{#if data.exceptionMessage}<p class="notice" role="alert">{data.exceptionMessage}</p>{/if}
	{#if data.canEdit && data.capacity && data.capacity.shortage > 0 && !data.exceptions.some((exception) => exception.planVersion === data.capacity?.version)}
		<section class="panel" aria-labelledby="report-heading">
			<h2 id="report-heading">Capaciteitstekort melden</h2>
			<p>
				Leg het tekort van {data.capacity.shortage} zendingen op {data.date} vast voor opvolging door
				Control Tower.
			</p>
			<form method="POST" action={`?/report&date=${encodeURIComponent(data.date)}`}>
				<input
					type="hidden"
					name="eventId"
					value={form?.exceptionValues?.eventId ?? data.eventId}
				/>
				<input type="hidden" name="date" value={data.date} />
				<input
					type="hidden"
					name="version"
					value={form?.exceptionValues?.version ?? data.capacity.version}
				/>
				<div class="plan-inputs">
					<label
						>Eigenaar<input
							name="owner"
							required
							maxlength="200"
							value={form?.exceptionValues?.owner ?? ''}
						/></label
					>
					<label
						>Vervolgactie<input
							name="nextAction"
							required
							maxlength="1000"
							value={form?.exceptionValues?.nextAction ?? ''}
						/></label
					>
				</div>
				<button type="submit">Tekort melden</button>
			</form>
		</section>
	{/if}
	{#each data.exceptions as exception (exception.exceptionId)}
		<section class="panel exception-panel" aria-label={`Tekortmelding voor ${exception.date}`}>
			<h2>Tekortmelding voor {exception.date}</h2>
			<p>
				Vastgelegd bij planningsversie {exception.planVersion}: {exception.planned} gepland, {exception.available}
				beschikbaar, tekort {exception.shortage}.
			</p>
			<dl>
				<div>
					<dt>Eigenaar</dt>
					<dd>{exception.owner}</dd>
				</div>
				<div>
					<dt>Vervolgactie</dt>
					<dd>{exception.nextAction}</dd>
				</div>
			</dl>
			<p
				class:notice={exception.syncStatus === 'PENDING'}
				class:success={exception.syncStatus === 'CONFIRMED'}
			>
				{exception.syncStatus === 'CONFIRMED'
					? 'Bevestigd door Control Tower'
					: 'Opgeslagen — wacht op bevestiging door Control Tower'}
			</p>
			{#if exception.syncStatus === 'PENDING'}
				<form method="POST" action={`?/retry&date=${encodeURIComponent(data.date)}`}>
					<input type="hidden" name="exceptionId" value={exception.exceptionId} />
					<button type="submit">Opnieuw versturen</button>
				</form>
			{/if}
		</section>
	{/each}
	{#if data.canEdit}
		<section class="panel" aria-labelledby="edit-heading">
			<h2 id="edit-heading">{data.capacity ? 'Planning aanpassen' : 'Planning vastleggen'}</h2>
			<p class="footnote">
				Gebruik de geplande aantallen voor deze datum. Verwachte leverdatums bepalen de
				vervoersvraag niet.
			</p>
			<form method="POST" action={`?/save&date=${encodeURIComponent(data.date)}`}>
				<input type="hidden" name="date" value={data.date} />
				<input
					type="hidden"
					name="version"
					value={form?.values?.version ?? data.capacity?.version ?? 0}
				/>
				<div class="plan-inputs">
					<label
						>Geplande zendingen<input
							name="planned"
							type="number"
							min="0"
							max="1000000"
							step="1"
							required
							value={form?.values?.planned ?? data.capacity?.planned ?? ''}
						/></label
					>
					<label
						>Beschikbare capaciteit<input
							name="available"
							type="number"
							min="0"
							max="1000000"
							step="1"
							required
							value={form?.values?.available ?? data.capacity?.available ?? ''}
						/></label
					>
				</div>
				<button type="submit">Planning opslaan</button>
			</form>
		</section>
	{/if}
</main>

<style>
	.capacity-figures {
		margin-bottom: 24px;
		grid-template-columns: repeat(3, 1fr);
	}
	.capacity-figures dd {
		font-size: 40px;
		font-weight: 700;
	}
	.shortage dd {
		color: var(--dhl-red);
	}
	.plan-inputs {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 20px;
		margin: 24px 0;
	}
	.plan-inputs input {
		display: block;
		width: 100%;
		margin-top: 8px;
	}
	.success {
		padding: 20px;
		border-left: 4px solid #287834;
		background: #e8f4e9;
	}
	@media (max-width: 640px) {
		.capacity-figures,
		.plan-inputs {
			grid-template-columns: 1fr;
		}
	}
</style>
