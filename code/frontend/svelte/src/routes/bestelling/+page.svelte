<script lang="ts">
	let orderNumber = $state('');
	function go() {
		const v = orderNumber.trim();
		if (v) window.location.href = '/bestelling/' + encodeURIComponent(v);
	}
</script>

<svelte:head><title>Bestelling volgen | Gifts 4 You</title></svelte:head>

<section class="track">
	<h1>Bestelling volgen</h1>
	<p>Vul je ordernummer in (bijvoorbeeld <code>WEB-20261217-0001</code>).</p>
	<form class="row" onsubmit={(e) => { e.preventDefault(); go(); }}>
		<input bind:value={orderNumber} placeholder="Ordernummer" aria-label="Ordernummer" />
		<button type="submit">Bekijk status</button>
	</form>
</section>

<style>
	.track { max-width: 720px; margin: 0 auto; padding: 2rem 1.5rem; font-family: 'Sora', system-ui, sans-serif; }
	h1 { color: #0f2147; margin: 0 0 .5rem; }
	p { color: #6b7280; }
	.row { display:flex; gap:.75rem; margin-top:1rem; flex-wrap:wrap; }
	input { flex:1; min-width:220px; padding:.8rem 1rem; border:1px solid #d1d5db; border-radius:10px; font:inherit; }
	button { padding:.8rem 1.1rem; border:0; border-radius:10px; background:#0f2147; color:#fff; font:inherit; font-weight:700; cursor:pointer; }
	code { background:#f3f4f6; padding:.1rem .35rem; border-radius:4px; }
</style>
