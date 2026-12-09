import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addItem, cartCount, cartTotal, hasPersonalization, removeItem } from './cart.ts';

const knuffel = {
	code: '01',
	name: 'Knuffelbeer',
	category: 'Knuffels',
	sizes: ['S', 'M', 'L'],
	colors: [
		{ code: 'B', label: 'Bruin' },
		{ code: 'W', label: 'Wit' }
	],
	price: 16.95
};

const mok = {
	code: '02',
	name: 'Fotomok',
	category: 'Mokken',
	sizes: ['M', 'L'],
	colors: [
		{ code: 'W', label: 'Wit' },
		{ code: 'Z', label: 'Zwart' }
	],
	price: 11.5
};

test('addItem voegt een nieuw product toe met SKU, aantal en personalisatie', () => {
	const lines = addItem([], knuffel, 'S', 'B', 2, { text: 'Liefs, Kim' });

	assert.equal(lines.length, 1);
	assert.equal(lines[0].sku, '01 S B');
	assert.equal(lines[0].quantity, 2);
	assert.equal(lines[0].text, 'Liefs, Kim');
	assert.equal(lines[0].photoName, '');
});

test('addItem hoogt het aantal op bij gelijke SKU en personalisatie', () => {
	let lines = addItem([], knuffel, 'S', 'B', 1, { text: 'Hoi' });
	lines = addItem(lines, knuffel, 'S', 'B', 1, { text: 'Hoi' });

	assert.equal(lines.length, 1);
	assert.equal(lines[0].quantity, 2);
});

test('addItem maakt een aparte regel bij andere personalisatie', () => {
	let lines = addItem([], knuffel, 'S', 'B', 1, { text: 'Hoi' });
	lines = addItem(lines, knuffel, 'S', 'B', 1, { text: 'Doei' });

	assert.equal(lines.length, 2);
});

test('addItem voegt verschillende producten als aparte regels toe', () => {
	const lines = addItem(addItem([], knuffel, 'S', 'B', 1, { text: 'A' }), mok, 'M', 'W', 1, {
		photoName: 'foto.jpg'
	});

	assert.equal(lines.length, 2);
	assert.deepEqual(
		lines.map((line) => line.sku),
		['01 S B', '02 M W']
	);
});

test('removeItem verwijdert alleen de regel met die SKU en personalisatie', () => {
	let lines = addItem([], knuffel, 'S', 'B', 1, { text: 'Hoi' });
	lines = addItem(lines, knuffel, 'S', 'B', 1, { text: 'Doei' });
	lines = removeItem(lines, '01 S B', '', 'Hoi');

	assert.deepEqual(
		lines.map((line) => line.text),
		['Doei']
	);
});

test('cartTotal telt prijs x aantal op', () => {
	const lines = addItem(addItem([], knuffel, 'S', 'B', 2, { text: 'A' }), mok, 'M', 'W', 1, {
		text: 'B'
	});

	assert.equal(cartTotal(lines).toFixed(2), '45.40');
});

test('cartTotal en cartCount zijn 0 bij een lege winkelwagen', () => {
	assert.equal(cartTotal([]), 0);
	assert.equal(cartCount([]), 0);
});

test('cartCount telt het totaal aantal stuks', () => {
	const lines = addItem(addItem([], knuffel, 'S', 'B', 2, { text: 'A' }), mok, 'M', 'W', 3, {
		text: 'B'
	});

	assert.equal(cartCount(lines), 5);
});

test('hasPersonalization vereist een foto of een tekst', () => {
	assert.equal(hasPersonalization('', ''), false);
	assert.equal(hasPersonalization('foto.jpg', ''), true);
	assert.equal(hasPersonalization('', 'Tekst'), true);
	assert.equal(hasPersonalization('   ', '   '), false);
});
