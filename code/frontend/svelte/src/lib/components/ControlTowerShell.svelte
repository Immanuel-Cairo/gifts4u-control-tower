<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';

	let { children }: { children: Snippet } = $props();

	const links = [
		{ href: '/control-tower', label: 'Overzicht' },
		{ href: '/control-tower#exceptions', label: 'Uitzonderingen' },
		{ href: '/control-tower#orders', label: 'Orders' },
		{ href: '/import', label: 'Import' },
		{ href: '/controle-tower/prints', label: 'Printz' }
	];
	const current = (href: string) => !href.includes('#') && page.url.pathname === href;
</script>

<div class="tower-shell">
	<a class="skip" href="#tower-content">Ga naar de inhoud</a>
	<aside aria-label="Control Tower-navigatie">
		<a class="brand" href="/control-tower">GIFTS4U <span>Control Tower</span></a>
		<nav>
			{#each links as link (link.href)}
				<a
					href={link.href}
					class:active={current(link.href)}
					aria-current={current(link.href) ? 'page' : undefined}>{link.label}</a
				>
			{/each}
		</nav>
	</aside>
	<main id="tower-content" tabindex="-1">{@render children()}</main>
</div>

<style>
	.tower-shell {
		--color-ink: #1d1f21;
		--color-muted: #5f6368;
		--color-border: #dcdfe3;
		--radius: 4px;
		--radius-small: 3px;
		display: grid;
		grid-template-columns: 200px minmax(0, 1fr);
		min-height: 100vh;
		background: #f5f6f7;
		color: var(--color-ink);
		font-family: Arial, Helvetica, sans-serif;
		font-size: 14px;
	}
	.tower-shell :global(h1),
	.tower-shell :global(h2),
	.tower-shell :global(h3) {
		font-family: inherit;
	}
	.tower-shell :global(:focus-visible) {
		outline: 2px solid #1a5fb4;
		outline-offset: 2px;
	}
	.skip {
		position: fixed;
		top: -80px;
		left: 16px;
		padding: 12px;
		background: white;
		z-index: 20;
	}
	.skip:focus {
		top: 16px;
	}
	aside {
		position: sticky;
		top: 0;
		height: 100vh;
		padding: 20px 0;
		background: #26292c;
		color: #e8eaed;
	}
	.brand {
		display: block;
		padding: 0 20px 20px;
		font-weight: 700;
		font-size: 16px;
		text-decoration: none;
	}
	.brand span {
		display: block;
		font-weight: 400;
		font-size: 13px;
		color: #aeb3b8;
	}
	nav a {
		display: block;
		padding: 10px 20px;
		color: #d2d5d9;
		text-decoration: none;
		border-left: 3px solid transparent;
	}
	nav a:hover {
		background: #33373b;
	}
	nav .active {
		border-left-color: #8ab4f8;
		background: #33373b;
		color: white;
		font-weight: 700;
	}
	main {
		min-width: 0;
	}
	@media (max-width: 800px) {
		.tower-shell {
			grid-template-columns: 1fr;
		}
		aside {
			position: static;
			height: auto;
			padding: 12px 0 0;
		}
		.brand {
			padding: 0 16px 8px;
		}
		nav {
			display: flex;
			overflow-x: auto;
		}
		nav a {
			white-space: nowrap;
			border-left: 0;
			border-bottom: 3px solid transparent;
		}
		nav .active {
			border-bottom-color: #8ab4f8;
		}
	}
</style>
