<script lang="ts">
	import type { LayoutProps } from './$types';
	let { children }: LayoutProps = $props();
</script>

<div class="tower-shell">
	<a class="skip" href="#tower-content">Ga naar de inhoud</a>
	<aside aria-label="Control Tower-navigatie">
		<a class="brand" href="/control-tower" aria-label="GIFTS4U Control Tower">
			<svg viewBox="0 0 40 40" aria-hidden="true"
				><path fill="#d8f34c" d="M2 14 21 3l17 10-19 11z" /><path
					fill="#8c71fa"
					d="m2 26 17-10 19 10-19 11z"
				/><path fill="#c9ec36" d="m2 14 17 10v13L2 26z" /></svg
			>
			<span>GIFTS<span class="four">4</span>U<small>CONTROL TOWER</small></span>
		</a>
		<p class="nav-label">WERKRUIMTE</p>
		<nav>
			<a class="active" href="/control-tower" aria-current="page"
				><span aria-hidden="true">◫</span> Overzicht</a
			>
			<a href="/control-tower#exceptions"><span aria-hidden="true">!</span> Uitzonderingen</a>
			<a href="/control-tower#orders"><span aria-hidden="true">≡</span> Orders</a>
			<a href="/import"><span aria-hidden="true">↙</span> Import</a>
			<a href="/controle-tower/prints"><span aria-hidden="true">▤</span> Printz</a>
		</nav>
		<div class="workspace">
			<strong>GIFTS4U Nederland</strong><small>Van aanvoer tot aflevering</small><a href="/"
				>Naar de webshop <span aria-hidden="true">↗</span></a
			>
		</div>
	</aside>
	<main id="tower-content" tabindex="-1">{@render children()}</main>
</div>

<style>
	.tower-shell {
		--color-ink: #151612;
		--color-muted: #666c60;
		--color-border: #e8e9e4;
		--radius: 4px;
		--radius-small: 3px;
		--tower-purple: #7855e9;
		--tower-lime: #daf352;
		display: grid;
		grid-template-columns: 216px minmax(0, 1fr);
		min-height: 100vh;
		max-width: 1800px;
		margin: auto;
		background: #f4f5f0;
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
		outline: 3px solid var(--tower-purple);
		outline-offset: 4px;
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
		display: flex;
		flex-direction: column;
		position: sticky;
		top: 0;
		height: 100vh;
		padding: 36px 0 24px;
		background: #11120f;
		color: #f7f8f2;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 24px 42px;
		font-size: 25px;
		font-weight: 800;
		letter-spacing: -1px;
		text-decoration: none;
	}
	.brand svg {
		width: 36px;
		height: 40px;
		flex-shrink: 0;
	}
	.four {
		color: var(--tower-lime);
	}
	.brand small {
		display: block;
		font-size: 8px;
		letter-spacing: 2.3px;
		margin-top: 5px;
		font-weight: 500;
		color: #b6bbad;
	}
	.nav-label {
		font-size: 10px;
		letter-spacing: 1.8px;
		color: #a4aa98;
		padding: 0 27px 15px;
	}
	nav a {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 15px 25px;
		text-decoration: none;
		color: #d6d8d0;
		font-size: 13px;
	}
	nav a span {
		width: 20px;
		text-align: center;
		font-size: 20px;
		line-height: 1;
	}
	nav a:hover {
		background: #24251e;
	}
	nav .active {
		background: var(--tower-lime);
		color: #151612;
		font-weight: 700;
	}
	.workspace {
		margin: auto 24px 0;
		border-top: 1px solid #323429;
		padding-top: 24px;
		font-size: 12px;
	}
	.workspace small {
		display: block;
		margin-top: 6px;
		color: #a4aa98;
	}
	.workspace a {
		display: inline-block;
		margin-top: 24px;
		color: #d6d8d0;
		text-decoration: none;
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
			padding: 20px 0 0;
		}
		.brand {
			padding: 0 20px 20px;
		}
		.nav-label,
		.workspace {
			display: none;
		}
		nav {
			display: flex;
			overflow-x: auto;
		}
		nav a {
			white-space: nowrap;
			padding: 14px 18px;
		}
	}
</style>
