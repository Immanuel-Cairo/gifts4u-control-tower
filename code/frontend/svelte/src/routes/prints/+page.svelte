<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

{#each data.printJobs as printjob (printjob.id)}
	<h1>{printjob.sku}</h1>
{/each}
