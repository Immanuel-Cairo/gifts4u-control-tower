<script lang="ts" module>
	export type ProgressState = 'done' | 'ok' | 'delayed' | 'problem' | 'open';

	export const stages = ['Aangemaakt', 'Magazijn', 'Printz', 'Klant'] as const;

	const stageByStatus: [RegExp, number][] = [
		[/deliver|afgeleverd|bezorgd|transit|onderweg/i, 3],
		[/print/i, 2],
		[/warehouse|magazijn|pick|reserv/i, 1]
	];

	export function currentStage(status: string) {
		return stageByStatus.find(([pattern]) => pattern.test(status))?.[1] ?? 0;
	}

	export function progress(stage: number, current: ProgressState): ProgressState[] {
		return stages.map((_, index) => (index < stage ? 'done' : index === stage ? current : 'open'));
	}
</script>

<script lang="ts">
	let { states }: { states: ProgressState[] } = $props();

	const labels: Record<ProgressState, string> = {
		done: 'doorgegeven',
		ok: 'hier, op schema',
		delayed: 'hier, vertraagd',
		problem: 'hier, probleem',
		open: 'nog niet bereikt'
	};
</script>

<ol class="progress">
	{#each stages as stage, index (stage)}
		<li class={states[index]} title={`${stage}: ${labels[states[index]]}`}>
			<span class="sr-only">{stage}: {labels[states[index]]}</span>
		</li>
	{/each}
</ol>

<style>
	.progress {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 4px;
		width: 160px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		height: 8px;
		border-radius: 2px;
		background: #dadce0;
	}
	.done,
	.ok {
		background: #1e8e3e;
	}
	.delayed {
		background: #e37400;
	}
	.problem {
		background: #d93025;
	}
</style>
