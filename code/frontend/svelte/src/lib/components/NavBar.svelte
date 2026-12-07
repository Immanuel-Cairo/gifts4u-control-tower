<script lang="ts">
	import { isActiveLink, navLinks } from '../nav';

	let { activePath = '/' }: { activePath?: string } = $props();
</script>

<nav
	aria-label="Hoofdnavigatie"
	class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3"
>
	<a href="/" class="text-lg font-semibold" style="font-family: var(--font-heading)"> Gifts4U </a>
	<ul class="flex flex-wrap items-center gap-1 sm:gap-2">
		{#each navLinks as link (link.href)}
			<li>
				<a
					href={link.href}
					aria-current={isActiveLink(activePath, link.href) ? 'page' : undefined}
					class="rounded-[var(--radius-small)] px-3 py-2 text-sm transition-colors hover:bg-white/10 aria-[current=page]:bg-white/15"
				>
					{link.label}
				</a>
			</li>
		{/each}
	</ul>
</nav>
