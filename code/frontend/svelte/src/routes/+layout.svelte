<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import NavBar from '#lib/components/NavBar.svelte';
	import { controlTowerLinks, isControlTowerPath } from '#lib/nav.ts';
	import { cart } from '../lib/cart.svelte';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Onder /controle-tower een eigen navigatie, zonder de webshop-links.
	let controlTower = $derived(isControlTowerPath(page.url.pathname));

	onMount(() => {
		cart.hydrate();
	});
</script>

{#if page.url.pathname === '/dhl'}
	<main>{@render children()}</main>
{:else}
	<div class="flex min-h-screen flex-col bg-[var(--color-background)] text-[var(--color-ink)]">
		<header class="border-b border-[var(--color-border)] bg-white">
			{#if controlTower}
				<NavBar
					activePath={page.url.pathname}
					links={controlTowerLinks}
					homeHref="/controle-tower/prints"
					subtitle="Control Tower"
				/>
			{:else}
				<NavBar activePath={page.url.pathname} />
			{/if}
		</header>
		<main class="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
			{@render children()}
		</main>
		<footer class="mt-10 bg-[var(--color-ink)] px-4 py-8 text-center text-sm text-[#faf8f5]">
			<div class="mx-auto max-w-5xl">GIFTS-4-U · Gepersonaliseerde cadeaus</div>
		</footer>
	</div>
{/if}
