import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isValidSku, products } from './catalog.ts';

test('catalogus bevat minstens één product met naam, categorie en SKU', () => {
	assert.ok(products.length > 0);

	for (const product of products) {
		assert.ok(product.name.trim().length > 0, `naam ontbreekt bij ${product.sku}`);
		assert.ok(product.category.trim().length > 0, `categorie ontbreekt bij ${product.sku}`);
		assert.ok(product.sku.trim().length > 0, 'een SKU ontbreekt');
	}
});

test('elke SKU is uniek binnen de catalogus', () => {
	const skus = products.map((product) => product.sku);
	const uniek = new Set(skus);

	assert.equal(uniek.size, skus.length, `dubbele SKU gevonden in ${JSON.stringify(skus)}`);
});

test('elke SKU volgt het formaat <product> <maat> <kleur>', () => {
	for (const product of products) {
		assert.ok(isValidSku(product.sku), `ongeldige SKU: ${product.sku}`);
	}
});

test('isValidSku keurt geldige en ongeldige SKUs correct', () => {
	assert.equal(isValidSku('01 S B'), true);
	assert.equal(isValidSku('02 L W'), true);
	assert.equal(isValidSku('1 S B'), false);
	assert.equal(isValidSku('01 sb'), false);
	assert.equal(isValidSku('01-S-B'), false);
});
