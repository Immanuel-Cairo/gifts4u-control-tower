import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addItem, cartCount, cartTotal, removeItem } from './cart.ts';

const knuffel = {
	sku: '01 S B',
	name: 'Knuffel',
	category: 'Knuffels',
	size: 'S',
	color: 'Bruin',
	price: 12.95
};

const mok = {
	sku: '02 L W',
	name: 'Mok',
	category: 'Mokken',
	size: 'L',
	color: 'Wit',
	price: 9.95
};

test('addItem voegt een nieuw product toe met het opgegeven aantal', () => {
	const lines = addItem([], knuffel, 2);

	assert.equal(lines.length, 1);
	assert.equal(lines[0].sku, '01 S B');
	assert.equal(lines[0].quantity, 2);
});

test('addItem hoogt het aantal op bij een bestaande SKU (geen dubbele regel)', () => {
	let lines = addItem([], knuffel);
	lines = addItem(lines, knuffel);

	assert.equal(lines.length, 1);
	assert.equal(lines[0].quantity, 2);
});

test('addItem voegt verschillende producten als aparte regels toe', () => {
	const lines = addItem(addItem([], knuffel), mok);

	assert.equal(lines.length, 2);
	assert.deepEqual(
		lines.map((line) => line.sku),
		['01 S B', '02 L W']
	);
});

test('removeItem verwijdert de regel met die SKU', () => {
	const lines = removeItem(addItem(addItem([], knuffel), mok), '01 S B');

	assert.deepEqual(
		lines.map((line) => line.sku),
		['02 L W']
	);
});

test('cartTotal telt prijs × aantal op', () => {
	const lines = addItem(addItem([], knuffel, 2), mok, 1);

	assert.equal(cartTotal(lines).toFixed(2), '35.85');
});

test('cartTotal en cartCount zijn 0 bij een lege winkelwagen', () => {
	assert.equal(cartTotal([]), 0);
	assert.equal(cartCount([]), 0);
});

test('cartCount telt het totaal aantal stuks', () => {
	const lines = addItem(addItem([], knuffel, 2), mok, 3);

	assert.equal(cartCount(lines), 5);
});
