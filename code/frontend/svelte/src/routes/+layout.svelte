<script lang="ts">
	import './layout.css';
	import './control-tower.css';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const bijgewerkt = new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
</script>

<div class="app">
	<header class="appbalk">
		<div class="binnen">
			<a class="product" href="/"><strong>Gifts4U</strong> <span>Control Tower</span></a>
			<p class="meta">
				Bijgewerkt om {bijgewerkt}
				{#if data.role}<span class="rol">{data.role}</span>{/if}
			</p>
		</div>
	</header>

	{@render children()}
</div>

<style>
	.appbalk {
		background: var(--color-ink);
		color: #e8efe8;
	}

	.appbalk .binnen {
		display: flex;
		justify-content: space-between;
		align-items: center;
		height: 52px;
	}

	.product {
		text-decoration: none;
	}

	.product strong {
		font-weight: 600;
		color: white;
	}

	.product span {
		margin-left: 10px;
		padding-left: 10px;
		border-left: 1px solid #4b5f58;
		color: #b9c7c0;
	}

	.meta {
		margin: 0;
		font-size: 13px;
		color: #b9c7c0;
	}

	.rol {
		margin-left: 12px;
		padding: 2px 8px;
		border: 1px solid #4b5f58;
		border-radius: 4px;
		text-transform: capitalize;
	}

	@media (max-width: 720px) {
		.meta {
			display: none;
		}
	}
</style>
