<script lang="ts">
	import { STAPPEN, type Stap, type Status } from '#lib/demo/orders.ts';

	// Toont hoe ver een order in de keten is: één segment per stap.
	let { stap, status, labels = false }: { stap: Stap; status: Status; labels?: boolean } = $props();

	let huidig = $derived(STAPPEN.indexOf(stap));
	let afgerond = $derived(status === 'afgerond');
</script>

{#if labels}
	<ol class="groot" aria-label="Keten, huidige stap: {stap}">
		{#each STAPPEN as s, i (s)}
			<li
				class:klaar={i < huidig || afgerond}
				class:huidig={i === huidig && !afgerond}
				class:probleem={i === huidig && status === 'vertraagd'}
				aria-current={i === huidig && !afgerond ? 'step' : undefined}
			>
				<span class="balk"></span>
				<span class="naam">{s}</span>
			</li>
		{/each}
	</ol>
{:else}
	<div class="klein" aria-label="Huidige stap: {stap}">
		<div class="segmenten" aria-hidden="true">
			{#each STAPPEN as s, i (s)}
				<span
					class:klaar={i < huidig || afgerond}
					class:huidig={i === huidig && !afgerond}
					class:probleem={i === huidig && status === 'vertraagd'}
				></span>
			{/each}
		</div>
		<span class="stapnaam">{stap}</span>
	</div>
{/if}

<style>
	.klein {
		display: flex;
		align-items: center;
		gap: 10px;
		white-space: nowrap;
	}

	.segmenten {
		display: flex;
		gap: 3px;
	}

	.segmenten span {
		width: 22px;
		height: 6px;
		border-radius: 1px;
		background: #e2e5df;
	}

	.stapnaam {
		color: var(--color-muted);
	}

	.groot {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.groot .balk {
		display: block;
		height: 8px;
		border-radius: 2px;
		background: #e2e5df;
	}

	.groot .naam {
		display: block;
		margin-top: 6px;
		font-size: 13px;
		color: var(--color-muted);
	}

	.groot .huidig .naam {
		color: var(--color-ink);
		font-weight: 600;
	}

	.segmenten span.klaar,
	li.klaar .balk {
		background: var(--color-primary);
	}

	.segmenten span.huidig,
	li.huidig .balk {
		background: #8fb3a5;
	}

	.segmenten span.probleem,
	li.probleem .balk {
		background: #9a3b2e;
	}
</style>
