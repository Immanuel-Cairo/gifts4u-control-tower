<script lang="ts">
	import ControlTowerShell from '#lib/components/ControlTowerShell.svelte';
	import type { LayoutProps } from './$types';
	let { children }: LayoutProps = $props();
</script>

<ControlTowerShell><div class="import-content">{@render children()}</div></ControlTowerShell>

<style>
	.import-content {
		max-width: 960px;
		padding: 32px;
	}
</style>
