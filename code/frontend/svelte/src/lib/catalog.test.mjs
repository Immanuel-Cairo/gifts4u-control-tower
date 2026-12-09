import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isValidSku, products, skuFor } from './catalog.ts';

test('catalogus bevat producten met naam, categorie, maten, kleuren en prijs', () => {
	assert.ok(products.length > 0);

	for (const product of products) {
		assert.ok(product.name.trim().length > 0, `naam ontbreekt bij ${product.code}`);
		assert.ok(product.category.trim().length > 0, `categorie ontbreekt bij ${product.code}`);
		assert.ok(product.sizes.length > 0, `maten ontbreken bij ${product.code}`);
		assert.ok(product.colors.length > 0, `kleuren ontbreken bij ${product.code}`);
		assert.ok(product.price > 0, `prijs ontbreekt bij ${product.code}`);
	}
});

test('elke productcode is twee cijfers en uniek', () => {
	const codes = products.map((product) => product.code);

	for (const code of codes) {
		assert.match(code, /^\d{2}$/, `ongeldige productcode: ${code}`);
	}
	assert.equal(new Set(codes).size, codes.length, 'dubbele productcode gevonden');
});

test('elke SKU-combinatie volgt het formaat <product> <maat> <kleur> en is uniek', () => {
	const skus = [];

	for (const product of products) {
		for (const size of product.sizes) {
			for (const color of product.colors) {
				const sku = skuFor(product, size, color.code);
				assert.ok(isValidSku(sku), `ongeldige SKU: ${sku}`);
				skus.push(sku);
			}
		}
	}

	assert.equal(new Set(skus).size, skus.length, 'dubbele SKU gevonden');
});

test('isValidSku keurt geldige en ongeldige SKUs correct', () => {
	assert.equal(isValidSku('01 S B'), true);
	assert.equal(isValidSku('02 L W'), true);
	assert.equal(isValidSku('1 S B'), false);
	assert.equal(isValidSku('01 sb'), false);
	assert.equal(isValidSku('01-S-B'), false);
});
