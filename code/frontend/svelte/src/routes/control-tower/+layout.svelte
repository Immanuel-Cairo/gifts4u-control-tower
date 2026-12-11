<script lang="ts">
	import ControlTowerShell from '#lib/components/ControlTowerShell.svelte';
	import type { LayoutProps } from './$types';
	let { children }: LayoutProps = $props();
</script>

<ControlTowerShell>{@render children()}</ControlTowerShell>
