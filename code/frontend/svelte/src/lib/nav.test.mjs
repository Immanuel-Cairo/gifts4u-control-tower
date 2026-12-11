import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isActiveLink, navLinks } from './nav.ts';

test('navigatie bevat de importpagina', () => {
	assert.deepEqual(
		navLinks.map((link) => link.label),
		['Home', 'Assortiment', 'Winkelwagen', 'prints', 'Import']
	);
	assert.deepEqual(
		navLinks.map((link) => link.href),
		['/', '/assortiment', '/winkelwagen', '/controle-tower/prints', '/import']
	);
});

test('markeert alleen de actieve pagina als actief', () => {
	assert.equal(isActiveLink('/winkelwagen', '/winkelwagen'), true);
	assert.equal(isActiveLink('/winkelwagen', '/'), false);
	assert.equal(isActiveLink('/winkelwagen', '/assortiment'), false);
});

test('matcht de home-link alleen op het root-pad', () => {
	assert.equal(isActiveLink('/', '/'), true);
	assert.equal(isActiveLink('/assortiment', '/'), false);
});

test('houdt een submap van een link actief', () => {
	assert.equal(isActiveLink('/assortiment/kerst', '/assortiment'), true);
});

test('negeert query strings en hashes bij het bepalen van de actieve link', () => {
	assert.equal(isActiveLink('/winkelwagen?stap=2', '/winkelwagen'), true);
	assert.equal(isActiveLink('/winkelwagen#overzicht', '/winkelwagen'), true);
});
