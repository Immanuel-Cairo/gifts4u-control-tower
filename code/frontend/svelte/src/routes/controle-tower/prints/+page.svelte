<script lang="ts">
	import { page } from '$app/state';
	import type { PageProps } from './$types';
	import type { PrintJobDTO, PrintJobStatus } from '#lib/DTO/printJobsDTO.ts';

	let { data }: PageProps = $props();

	const steps = [
		{ status: 'RECEIVED', label: 'Ontvangen' },
		{ status: 'PRINTING', label: 'Printen' },
		{ status: 'QUALITY_CHECK', label: 'Controle' },
		{ status: 'READY_TO_SHIP', label: 'Verzendklaar' }
	] as const;

	const labels: Record<PrintJobStatus, string> = {
		RECEIVED: 'Ontvangen',
		PRINTING: 'Printen',
		QUALITY_CHECK: 'Kwaliteitscontrole',
		READY_TO_SHIP: 'Klaar voor verzending',
		FAILED: 'Mislukt'
	};

	// Mislukte opdrachten bovenaan, daarna de meest recent bijgewerkte.
	let jobs = $derived(
		[...data.printJobs].sort(
			(a, b) =>
				Number(b.status === 'FAILED') - Number(a.status === 'FAILED') ||
				Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
		)
	);

	type Filter = 'alle' | 'mislukt' | 'bezig' | 'afgerond';

	const filters: { value: Filter; label: string }[] = [
		{ value: 'alle', label: 'Alle' },
		{ value: 'mislukt', label: 'Mislukt' },
		{ value: 'bezig', label: 'Bezig' },
		{ value: 'afgerond', label: 'Afgerond' }
	];

	// In welke filtergroep een opdracht valt: mislukt, verzendklaar (afgerond) of alles daartussen (bezig).
	function groupOf(job: PrintJobDTO): Filter {
		if (job.status === 'FAILED') return 'mislukt';
		if (job.status === 'READY_TO_SHIP') return 'afgerond';
		return 'bezig';
	}

	// Het filter staat in de URL (?filter=mislukt), zodat je een gefilterde lijst kunt delen.
	let filter = $derived.by((): Filter => {
		const value = page.url.searchParams.get('filter');
		return filters.some((option) => option.value === value) ? (value as Filter) : 'alle';
	});

	let visibleJobs = $derived(filter === 'alle' ? jobs : jobs.filter((job) => groupOf(job) === filter));

	let counts = $derived({
		alle: data.printJobs.length,
		mislukt: data.printJobs.filter((job) => groupOf(job) === 'mislukt').length,
		bezig: data.printJobs.filter((job) => groupOf(job) === 'bezig').length,
		afgerond: data.printJobs.filter((job) => groupOf(job) === 'afgerond').length
	});

	// Index van de huidige stap. Bij FAILED is dat de laatste stap voor de fout in de geschiedenis.
	function currentStep(job: PrintJobDTO): number {
		const status =
			job.status === 'FAILED'
				? (job.statusHistory.findLast((entry) => entry.status !== 'FAILED')?.status ?? 'RECEIVED')
				: job.status;
		return steps.findIndex((step) => step.status === status);
	}

	function reachedAt(job: PrintJobDTO, status: PrintJobStatus): string | null {
		return job.statusHistory.findLast((entry) => entry.status === status)?.changedAt ?? null;
	}

	function failure(job: PrintJobDTO) {
		const failedAt = reachedAt(job, 'FAILED');
		const step = steps[currentStep(job)];
		const stepStart = reachedAt(job, step.status);
		const minutes =
			failedAt && stepStart ? Math.round((Date.parse(failedAt) - Date.parse(stepStart)) / 60000) : null;
		const failedEntry = job.statusHistory.findLast((entry) => entry.status === 'FAILED');
		return {
			step: labels[step.status],
			failedAt,
			minutes,
			changedBy: failedEntry?.changedById,
			description: failedEntry?.description
		};
	}

	function formatDate(value: string | null): string {
		if (!value) return '—';
		return new Date(value).toLocaleString('nl-NL', {
			day: 'numeric',
			month: 'short',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function formatDuration(minutes: number): string {
		if (minutes < 60) return `${minutes} min`;
		return `${Math.floor(minutes / 60)} u ${minutes % 60} min`;
	}
</script>

<section>
	<header class="mb-6 border-b border-[var(--color-border)] pb-4">
		<h1 class="text-2xl">Printopdrachten</h1>
		<nav aria-label="Filter printopdrachten" class="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
			{#each filters as option (option.value)}
				<a
					href={option.value === 'alle' ? '?' : `?filter=${option.value}`}
					aria-current={filter === option.value ? 'page' : undefined}
					class="border-b-2 border-transparent pb-1 text-[var(--color-muted)] hover:text-[var(--color-ink)] aria-[current=page]:border-[var(--color-ink)] aria-[current=page]:font-semibold aria-[current=page]:text-[var(--color-ink)]"
				>
					{option.label}
					<span class={option.value === 'mislukt' && counts.mislukt > 0 ? 'text-red-700' : ''}>
						({counts[option.value]})
					</span>
				</a>
			{/each}
		</nav>
	</header>

	{#if visibleJobs.length === 0}
		<p class="py-10 text-center text-sm text-[var(--color-muted)]">
			{filter === 'alle' ? 'Er zijn op dit moment geen printopdrachten.' : 'Geen printopdrachten in deze categorie.'}
		</p>
	{:else}
		<ul class="space-y-3">
			{#each visibleJobs as job (job.id)}
				{@const failed = job.status === 'FAILED'}
				{@const current = currentStep(job)}
				<li class="rounded-[var(--radius-small)] border border-[var(--color-border)] px-4 py-4 {failed ? 'border-l-4 border-l-red-600 bg-red-50' : 'bg-white'}">
					<div class="grid gap-4 md:grid-cols-[13rem_1fr] md:items-center">
						<div>
							<p class="font-semibold">{job.sku}</p>
							<p class="font-mono text-xs text-[var(--color-muted)]">{job.orderId} / {job.itemId}</p>
						</div>

						<!-- Statuslijn: groen = gedaan, rood = hier ging het mis, grijs = nog niet bereikt -->
						<ol class="flex">
							{#each steps as step, i (step.status)}
								{@const error = failed && i === current}
								{@const done = !error && (i < current || (i === current && step.status === 'READY_TO_SHIP'))}
								{@const active = !failed && i === current && !done}
								{@const time = i <= current ? reachedAt(job, step.status) : null}
								<li class="relative flex flex-1 flex-col items-center text-center">
									{#if i > 0}
										<span
											class="absolute top-[5px] right-1/2 h-0.5 w-full {error
												? 'bg-red-600'
												: i <= current
													? 'bg-emerald-600'
													: 'bg-[var(--color-border)]'}"
										></span>
									{/if}
									<span
										class="relative z-10 h-3 w-3 rounded-full {error
											? 'bg-red-600'
											: done
												? 'bg-emerald-600'
												: active
													? 'border-2 border-emerald-600 bg-white'
													: 'border-2 border-[var(--color-border)] bg-white'}"
									></span>
									<span
										class="mt-1.5 text-xs {error
											? 'font-semibold text-red-700'
											: done || active
												? 'text-[var(--color-ink)]'
												: 'text-[var(--color-muted)]'}"
									>
										{step.label}
									</span>
									<span class="text-[11px] text-[var(--color-muted)]">{time ? formatDate(time) : ' '}</span>
								</li>
							{/each}
						</ol>
					</div>

					{#if failed}
						{@const info = failure(job)}
						<p class="mt-3 text-sm text-red-700">
							<span class="font-semibold">Mislukt tijdens {info.step.toLowerCase()}</span>
							op {formatDate(info.failedAt)}{#if info.minutes !== null}, {formatDuration(info.minutes)} na de start van die stap{/if}{#if info.changedBy}. Gemeld door {info.changedBy}{/if}.
						</p>
						{#if info.description}
							<p class="mt-1 text-sm whitespace-pre-wrap text-[var(--color-ink)]">{info.description}</p>
						{/if}
					{/if}

					<details class="mt-2 text-xs md:ml-[13rem] md:pl-4">
						<summary class="cursor-pointer text-[var(--color-muted)] hover:text-[var(--color-ink)]">
							Geschiedenis ({job.statusHistory.length})
						</summary>
						<table class="mt-2 w-full max-w-md">
							<tbody>
								{#each job.statusHistory as entry (entry.id)}
									<tr class={entry.status === 'FAILED' ? 'font-semibold text-red-700' : ''}>
										<td class="py-0.5 pr-4">{labels[entry.status]}</td>
										<td class="py-0.5 pr-4 text-[var(--color-muted)]">{formatDate(entry.changedAt)}</td>
										<td class="py-0.5 pr-4 text-[var(--color-muted)]">{entry.changedById}</td>
										<td class="py-0.5">{entry.description ?? ''}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</details>
				</li>
			{/each}
		</ul>
	{/if}
</section>
