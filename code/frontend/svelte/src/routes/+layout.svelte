<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import NavBar from '#lib/components/NavBar.svelte';
	import { cart } from '#lib/cart.svelte.js';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => {
		cart.hydrate();
	});
</script>

<div class="flex min-h-screen flex-col bg-[var(--color-background)] text-[var(--color-ink)]">
	<header class="bg-[var(--color-primary)] text-white">
		<NavBar activePath={page.url.pathname} />
	</header>
	<main class="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
		{@render children()}
	</main>
	<footer class="border-t border-[var(--color-border)] px-4 py-6 text-sm text-[var(--color-muted)]">
		<div class="mx-auto max-w-5xl">
			© {new Date().getFullYear()} Gifts4U · Supply Chain Control Tower
		</div>
	</footer>
</div>
