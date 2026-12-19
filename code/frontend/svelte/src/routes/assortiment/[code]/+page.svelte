<script lang="ts">
	import { hasPersonalization } from '../../../lib/cart';
	import { cart } from '../../../lib/cart.svelte';
	import { expectedDeliveryDate } from '../../../lib/order';
	import { skuFor } from '../../../lib/catalog';
	import { onMount } from 'svelte';

	let { data } = $props();
	const product = $derived(data.product);

	let size = $state('');
	let color = $state('');
	let quantity = $state(1);
	let text = $state('');
	let photoName = $state('');
	let photoPreview = $state('');
	let error = $state('');
	let added = $state(false);
	let stock = $state<{ available: boolean | null; stockQuantity: number | null; error: string | null } | null>(null);
	let fileInput: HTMLInputElement;

	onMount(() => { cart.hydrate(); });

	$effect(() => {
		size = product.sizes[0] ?? '';
		color = product.colors[0]?.code ?? '';
	});

	const prijs = $derived(product.price.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' }));
	const sku = $derived(size && color ? skuFor(product, size, color) : '');
	const needsRestock = $derived(
		stock?.stockQuantity != null && quantity > (stock.stockQuantity ?? 0)
	);
	const delivery = $derived(expectedDeliveryDate(new Date(), needsRestock ? 15 : 5));
	const deliveryNote = $derived(
		stock?.error
			? 'Voorraad nu niet bekend (normale levertijd aangehouden).'
			: needsRestock
				? 'Niet voldoende op voorraad: levering circa 3 weken (bijbestellen).'
				: 'Op voorraad: levering binnen 5 werkdagen.'
	);

	$effect(() => {
		const currentSku = sku;
		if (!currentSku) return;
		stock = null;
		fetch('/api/stock/' + encodeURIComponent(currentSku))
			.then((r) => r.json())
			.then((body) => {
				if (sku === currentSku) stock = body;
			})
			.catch(() => {
				if (sku === currentSku) stock = { available: null, stockQuantity: null, error: 'Voorraadservice niet bereikbaar.' };
			});
	});

	function onFileChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		photoName = file?.name ?? '';
		if (photoPreview) URL.revokeObjectURL(photoPreview);
		photoPreview = file ? URL.createObjectURL(file) : '';
	}

	function add() {
		const cleanText = text.trim();
		if (!hasPersonalization(photoName, cleanText)) {
			error = 'Voeg een foto/ontwerp of een tekst toe voor personalisatie.';
			return;
		}
		if (!Number.isInteger(quantity) || quantity < 1) {
			error = 'Vul een geldig aantal in.';
			return;
		}
		error = '';
		cart.add(product, size, color, quantity, { photoName, text: cleanText });
		added = true;
		setTimeout(() => (added = false), 2000);
	}
</script>

<svelte:head><title>{product.name} | Gifts4U</title></svelte:head>

<section class="detail">
	<a class="back" href="/assortiment">← Terug naar assortiment</a>
	<div class="grid">
		<div class="preview">
			<div class="mockup">
				<div class="mockup-product">{product.name}</div>
				<div class="mockup-base" data-cat={product.category}>
					<div class="product-shape" aria-hidden="true">
						{#if product.category === 'Mokken'}<span class="shape-label">☕ Mok</span>
						{:else if product.category === 'T-shirts'}<span class="shape-label">👕 T-shirt</span>
						{:else if product.category === 'Knuffels'}<span class="shape-label">🧸 Knuffel</span>
						{:else if product.category === 'Kussens'}<span class="shape-label">🛋️ Kussen</span>
						{:else if product.category === 'Dekbedovertrekken'}<span class="shape-label">🛏️ Dekbedovertrek</span>
						{:else if product.category === 'Telefoonhoesjes'}<span class="shape-label">📱 Hoesje</span>
						{:else}<span class="shape-label">{product.name}</span>{/if}
					</div>
					<div class="print-area">
						{#if photoPreview}
							<img class="mockup-photo" src={photoPreview} alt="Jouw upload preview" />
						{:else}
							<div class="mockup-placeholder">Upload een foto en hij verschijnt hier</div>
						{/if}
						{#if text.trim()}
							<div class="mockup-text">{text}</div>
						{/if}
					</div>
				</div>
				<p class="muted small">Live voorbeeld op een standaard {product.category.toLowerCase().replace(/en$/,'').replace(/s$/,'')}.</p>
			</div>
			<p class="muted small">Voorbeeldweergave (demo). Zo zie je ongeveer hoe jouw personalisatie eruitziet.</p>
		</div>

		<div class="info">
			<p class="eyebrow">{product.category}</p>
			<h1>{product.name}</h1>
			<p class="price">{prijs} <span class="muted">per stuk</span></p>
			<p class="delivery">Verwachte levertijd: <strong>{delivery}</strong></p>
			<p class="delivery-note" class:warn={needsRestock || !!stock?.error}>{deliveryNote}{#if stock?.stockQuantity != null}<span class="muted"> (beschikbaar: {stock.stockQuantity})</span>{/if}</p>

			<div class="fields">
				<label><span>Maat</span>
					<select bind:value={size}>{#each product.sizes as s (s)}<option value={s}>{s}</option>{/each}</select>
				</label>
				<label><span>Kleur</span>
					<select bind:value={color}>{#each product.colors as c (c.code)}<option value={c.code}>{c.label}</option>{/each}</select>
				</label>
				<label><span>Aantal</span>
					<input type="number" min="1" bind:value={quantity} />
				</label>
			</div>

			<label class="block"><span>Foto of ontwerp (optioneel bij tekst)</span>
				<input bind:this={fileInput} type="file" accept="image/*,.pdf" onchange={onFileChange} />
				{#if photoName}<span class="muted small">Gekozen: {photoName}</span>{/if}
			</label>

			<label class="block"><span>Tekst op product (optioneel bij foto)</span>
				<input type="text" maxlength="60" bind:value={text} placeholder="Bijv. naam of korte tekst" />
			</label>

			{#if error}<p class="error" role="alert">{error}</p>{/if}

			<button class="add" type="button" onclick={add}>{added ? 'Toegevoegd!' : 'In winkelwagen'}</button>
			<p class="muted small">SKU: {product.code} {size} {color}</p>
		</div>
	</div>
</section>

<style>
	.detail { max-width: 1100px; margin: 0 auto; padding: 2rem 1.5rem 3rem; font-family: 'Sora', system-ui, sans-serif; color:#111827; }
	.back { color:#0f2147; text-decoration:none; font-weight:600; }
	.grid { display:grid; grid-template-columns: 1fr 1fr; gap:2rem; margin-top:1rem; align-items:start; }
	.preview { background:#faf7f2; border:1px solid #e5e7eb; border-radius:16px; padding:1.25rem; }
	.mockup { min-height:340px; border-radius:14px; background:linear-gradient(180deg,#fff,#f3efe9); border:1px dashed #d1d5db; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1rem; padding:1.5rem; position:relative; overflow:hidden; }
	.mockup-base { width:min(340px,100%); min-height:280px; border-radius:18px; background:#f8fafc; border:2px solid #dbe3ee; display:flex; flex-direction:column; align-items:center; justify-content:flex-start; gap:.5rem; padding:1rem; }
	.mockup-base[data-cat="Mokken"] { border-radius:18px 18px 28px 28px; width:260px; }
	.mockup-base[data-cat="Knuffels"] { border-radius:50% 50% 24px 24px; width:280px; }
	.mockup-base[data-cat="Telefoonhoesjes"] { width:200px; min-height:340px; border-radius:32px; }
	.mockup-base[data-cat="T-shirts"] { width:320px; border-radius:12px; }
	.mockup-base[data-cat="Kussens"] { width:300px; min-height:260px; border-radius:10px; }
	.mockup-base[data-cat="Dekbedovertrekken"] { width:320px; min-height:300px; border-radius:8px; }
	.product-shape { font-weight:700; color:#475569; font-size:.9rem; }
	.shape-label { display:inline-block; padding:.2rem .6rem; background:#eef2f7; border-radius:999px; }
	.print-area { flex:1; width:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.75rem; padding:.5rem; }
	.mockup-product { position:absolute; top:12px; left:14px; font-size:.8rem; font-weight:700; color:#6b7280; text-transform:uppercase; letter-spacing:.06em; }
	.mockup-photo { max-width:220px; max-height:220px; object-fit:contain; border-radius:10px; box-shadow:0 8px 24px rgba(0,0,0,.12); }
	.mockup-placeholder { width:220px; height:180px; border-radius:12px; background:#e5e7eb; color:#6b7280; display:flex; align-items:center; justify-content:center; text-align:center; padding:1rem; font-size:.9rem; }
	.mockup-text { font-size:1.4rem; font-weight:800; color:#0f2147; text-align:center; word-break:break-word; }
	.info h1 { margin:.25rem 0; font-size:2.2rem; color:#0f2147; font-family: 'DM Serif Display', Georgia, serif; }
	.eyebrow { margin:0; font-size:.8rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#e84e1b; }
	.price { font-size:1.35rem; font-weight:700; margin:.25rem 0; }
	.delivery { margin:.5rem 0 .25rem; color:#374151; }
	.delivery-note { margin:0 0 1.25rem; color:#166534; font-size:.9rem; }
	.delivery-note.warn { color:#9a3412; }
	.fields { display:grid; grid-template-columns: repeat(3, 1fr); gap:.75rem; margin-bottom:1rem; }
	label span { display:block; margin-bottom:.35rem; font-size:.9rem; color:#6b7280; }
	select,input[type=number],input[type=text] { width:100%; padding:.7rem .8rem; border:1px solid #cfc8bd; border-radius:10px; font:inherit; background:#fff; }
	.block { display:block; margin-bottom:1rem; }
	.add { margin-top:.5rem; padding:.9rem 1.2rem; border:0; border-radius:999px; background:#e84e1b; color:#fff; font:inherit; font-weight:700; cursor:pointer; }
	.error { color:#a5240f; font-weight:600; }
	.muted { color:#6b7280; }
	.small { font-size:.85rem; }
	@media (max-width: 800px) { .grid { grid-template-columns: 1fr; } .fields { grid-template-columns: 1fr; } }
</style>
