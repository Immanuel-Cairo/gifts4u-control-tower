<script lang="ts">
	import { page } from '$app/state';
</script>

<main class="binnen fout">
	<h1>{page.status === 404 ? 'Niet gevonden' : 'Er ging iets mis'}</h1>
	<p>{page.error?.message}</p>
	<p><a href="/">Terug naar het ketenoverzicht</a></p>
</main>

<style>
	.fout {
		padding-top: 40px;
	}

	.fout p {
		color: var(--color-muted);
	}
</style>
