<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>Import registreren · GIFTS-4-U</title>
</svelte:head>

<section class="space-y-6">
	<header class="space-y-2">
		<h1 class="text-3xl sm:text-4xl">Importpartij registreren</h1>
		<p class="text-[var(--color-muted)]">
			Registreer aankomende blanco producten uit Hongkong. Dit boekt nog geen fysieke
			magazijnvoorraad.
		</p>
	</header>

	<form
		method="POST"
		class="max-w-xl space-y-4 rounded-[var(--radius)] border border-[var(--color-border)] bg-white p-5"
	>
		<label class="block space-y-1">
			<span class="font-semibold">Leverancier</span>
			<input
				name="supplier"
				required
				class="w-full rounded border border-[var(--color-border)] p-2"
			/>
		</label>
		<label class="block space-y-1">
			<span class="font-semibold">Zendingnummer</span>
			<input
				name="shipmentReference"
				required
				class="w-full rounded border border-[var(--color-border)] p-2"
			/>
		</label>
		<label class="block space-y-1">
			<span class="font-semibold">SKU</span>
			<input name="sku" required class="w-full rounded border border-[var(--color-border)] p-2" />
		</label>
		<label class="block space-y-1">
			<span class="font-semibold">Aantal</span>
			<input
				name="quantity"
				type="number"
				min="1"
				step="1"
				required
				class="w-full rounded border border-[var(--color-border)] p-2"
			/>
		</label>
		<button
			class="rounded-full bg-[var(--color-primary)] px-5 py-3 font-semibold text-white"
			type="submit"
		>
			Partij registreren
		</button>
	</form>

	{#if form?.error}
		<p role="alert" class="text-red-700">{form.error}</p>
	{:else if form?.success}
		<p role="status">{form.success}</p>
	{/if}

	<section class="space-y-3">
		<h2 class="text-2xl">Geregistreerde partijen</h2>
		{#if data.shipments.length === 0}
			<p class="text-[var(--color-muted)]">Er zijn nog geen importpartijen geregistreerd.</p>
		{:else}
			<div class="overflow-x-auto">
				<table class="w-full border-collapse text-left">
					<thead>
						<tr class="border-b border-[var(--color-border)]">
							<th class="p-2">Leverancier</th>
							<th class="p-2">Zendingnummer</th>
							<th class="p-2">SKU</th>
							<th class="p-2">Aantal</th>
						</tr>
					</thead>
					<tbody>
						{#each data.shipments as shipment (shipment.lotId)}
							{#each shipment.lines as line (line.id)}
								<tr class="border-b border-[var(--color-border)]">
									<td class="p-2">{shipment.supplier}</td>
									<td class="p-2">{shipment.shipmentReference}</td>
									<td class="p-2">{line.sku}</td>
									<td class="p-2">{line.quantity}</td>
								</tr>
							{/each}
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>
</section>
