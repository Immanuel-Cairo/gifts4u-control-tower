<script lang="ts">
	import type { PageProps } from './$types';
	import type { PrintJobDTO, PrintJobStatus } from '#lib/DTO/printJobsDTO.ts';

	let { data }: PageProps = $props();

	const steps = [
		{ status: 'RECEIVED', label: 'Ontvangen' },
		{ status: 'PRINTING', label: 'Printen' },
		{ status: 'QUALITY_CHECK', label: 'Kwaliteitscontrole' },
		{ status: 'READY_TO_SHIP', label: 'Klaar voor verzending' }
	] as const;

	const labels: Record<PrintJobStatus, string> = {
		RECEIVED: 'Ontvangen',
		PRINTING: 'Printen',
		QUALITY_CHECK: 'Kwaliteitscontrole',
		READY_TO_SHIP: 'Klaar voor verzending',
		FAILED: 'Mislukt'
	};

	let failedCount = $derived(data.printJobs.filter((job) => job.status === 'FAILED').length);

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
			failedAt && stepStart
				? Math.round((Date.parse(failedAt) - Date.parse(stepStart)) / 60000)
				: null;
		const changedBy = job.statusHistory.findLast((entry) => entry.status === 'FAILED')?.changedById;
		return { step: step.label, failedAt, minutes, changedBy };
	}

	function formatDate(value: string | null): string {
		if (!value) return '—';
		return new Date(value).toLocaleString('nl-NL', {
			day: '2-digit',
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

<section class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-2xl font-semibold">Printopdrachten</h1>
			<p class="text-sm text-[var(--color-muted)]">
				Overzicht van alle opdrachten bij Printz en hun status.
			</p>
		</div>
		<div class="flex gap-2 text-sm">
			<span class="rounded-full bg-[var(--color-soft)] px-3 py-1"
				>{data.printJobs.length} opdrachten</span
			>
			{#if failedCount > 0}
				<span class="rounded-full bg-red-100 px-3 py-1 font-medium text-red-700"
					>{failedCount} mislukt</span
				>
			{/if}
		</div>
	</div>

	{#if data.printJobs.length === 0}
		<p
			class="rounded-[var(--radius)] border border-[var(--color-border)] bg-white p-6 text-center text-[var(--color-muted)]"
		>
			Er zijn op dit moment geen printopdrachten.
		</p>
	{:else}
		<ul class="space-y-4">
			{#each data.printJobs as job (job.id)}
				{@const failed = job.status === 'FAILED'}
				{@const current = currentStep(job)}
				<li
					class="rounded-[var(--radius)] border bg-white p-5 shadow-sm {failed
						? 'border-red-300'
						: 'border-[var(--color-border)]'}"
				>
					<div class="mb-5 flex flex-wrap items-start justify-between gap-2">
						<div>
							<p class="font-semibold">{job.sku}</p>
							<p class="text-xs text-[var(--color-muted)]">
								Order {job.orderId} · Item {job.itemId}
							</p>
						</div>
						<p class="text-xs text-[var(--color-muted)]">
							Laatst bijgewerkt: {formatDate(job.updatedAt)}
						</p>
					</div>

					<!-- Statuslijn -->
					<ol class="flex items-start">
						{#each steps as step, i (step.status)}
							{@const done =
								i < current || (!failed && i === current && step.status === 'READY_TO_SHIP')}
							{@const active = i === current}
							{@const error = failed && active}
							{@const time = i <= current ? reachedAt(job, step.status) : null}
							<li class="relative flex flex-1 flex-col items-center text-center">
								{#if i > 0}
									<span
										class="absolute top-3 right-1/2 h-0.5 w-full -translate-y-1/2 {error
											? 'bg-red-500'
											: i <= current
												? 'bg-[var(--color-primary)]'
												: 'bg-[var(--color-border)]'}"
									></span>
								{/if}
								<span
									class="relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold
									{error
										? 'border-red-500 bg-red-500 text-white'
										: done
											? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
											: active
												? 'border-[var(--color-primary)] bg-white text-[var(--color-primary)]'
												: 'border-[var(--color-border)] bg-white text-[var(--color-muted)]'}"
								>
									{error ? '!' : done ? '✓' : i + 1}
								</span>
								<span
									class="mt-2 text-xs {error
										? 'font-semibold text-red-600'
										: active
											? 'font-semibold'
											: 'text-[var(--color-muted)]'}"
								>
									{error ? `Mislukt bij ${step.label.toLowerCase()}` : step.label}
								</span>
								{#if time}
									<span class="text-[11px] text-[var(--color-muted)]">{formatDate(time)}</span>
								{/if}
							</li>
						{/each}
					</ol>

					{#if failed}
						{@const info = failure(job)}
						<div
							class="mt-5 rounded-[var(--radius-small)] border border-red-200 bg-red-50 p-3 text-sm text-red-800"
						>
							<p class="font-semibold">Mislukt tijdens {info.step.toLowerCase()}</p>
							<p class="text-xs">
								Op {formatDate(info.failedAt)}
								{#if info.minutes !== null}· {formatDuration(info.minutes)} na start van deze stap{/if}
								{#if info.changedBy}· gemeld door {info.changedBy}{/if}
							</p>
						</div>
					{/if}

					<details class="mt-4 border-t border-[var(--color-border)] pt-3 text-xs" open={failed}>
						<summary class="cursor-pointer text-[var(--color-muted)]">
							Statusgeschiedenis ({job.statusHistory.length})
						</summary>
						<ul class="mt-2 space-y-1">
							{#each job.statusHistory as entry (entry.id)}
								<li
									class="flex justify-between gap-2 {entry.status === 'FAILED'
										? 'font-semibold text-red-600'
										: ''}"
								>
									<span>{labels[entry.status]}</span>
									<span class="text-right text-[var(--color-muted)]">
										{formatDate(entry.changedAt)} · {entry.changedById}
									</span>
								</li>
							{/each}
						</ul>
					</details>
				</li>
			{/each}
		</ul>
	{/if}
</section>
