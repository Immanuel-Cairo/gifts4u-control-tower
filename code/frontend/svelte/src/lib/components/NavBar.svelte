<script lang="ts">
	import { isActiveLink, navLinks, type NavLink } from '../nav';
	import { cart } from '../cart.svelte';

	let {
		activePath = '/',
		links = navLinks,
		homeHref = '/',
		subtitle
	}: {
		activePath?: string;
		links?: readonly NavLink[];
		homeHref?: string;
		subtitle?: string;
	} = $props();
</script>

<nav
	aria-label="Hoofdnavigatie"
	class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4"
>
	<a href={homeHref} class="flex items-baseline gap-2">
		<span
			class="text-2xl font-bold tracking-tight text-[var(--color-primary)]"
			style="font-family: var(--font-heading)"
		>
			GIFTS-4-U
		</span>
		{#if subtitle}
			<span class="text-sm font-semibold text-[var(--color-muted)]">{subtitle}</span>
		{/if}
	</a>
	<ul class="flex flex-wrap items-center gap-1 sm:gap-2">
		{#each links as link (link.href)}
			<li>
				<a
					href={link.href}
					aria-current={isActiveLink(activePath, link.href) ? 'page' : undefined}
					class="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-soft)] aria-[current=page]:bg-[var(--color-primary)] aria-[current=page]:text-white"
				>
					{link.label}
					{#if link.href === '/winkelwagen' && cart.count > 0}
						<span
							class="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--color-ink)] px-1.5 py-0.5 text-xs font-semibold text-white aria-[current=page]:bg-white aria-[current=page]:text-[var(--color-primary)]"
							aria-label={`${cart.count} items in winkelwagen`}
						>
							{cart.count}
						</span>
					{/if}
				</a>
			</li>
		{/each}
	</ul>
</nav>
