import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildOrderId, buildPrintRequest, designUrlFor, expectedDeliveryDate } from './order.ts';

test('buildOrderId gebruikt de datum en vier cijfers', () => {
	const id = buildOrderId(new Date(2026, 11, 13), () => 0.1234);

	assert.equal(id, 'WEB-20261213-1234');
});

test('expectedDeliveryDate telt vijf werkdagen en slaat het weekend over', () => {
	// Vrijdag 18 december 2026 + 5 werkdagen = vrijdag 25 december.
	assert.equal(expectedDeliveryDate(new Date(2026, 11, 18)), '2026-12-25');
	// Maandag 14 december 2026 + 5 werkdagen = maandag 21 december.
	assert.equal(expectedDeliveryDate(new Date(2026, 11, 14)), '2026-12-21');
});

test('designUrlFor gebruikt de foto en anders de tekst', () => {
	assert.equal(
		designUrlFor({ photoName: 'mijn foto.png', text: 'Hoi' }),
		'https://demo.gifts4u.local/designs/mijn%20foto.png'
	);
	assert.equal(
		designUrlFor({ text: 'Voor mama' }),
		'https://demo.gifts4u.local/designs/Voor%20mama'
	);
	assert.equal(designUrlFor({}), 'https://demo.gifts4u.local/designs/standaard-ontwerp');
});

test('buildPrintRequest bevat de vier velden die Printz nodig heeft', () => {
	assert.deepEqual(
		buildPrintRequest('WEB-20261213-0001', 'WEB-20261213-0001-1', {
			sku: '02 M W',
			photoName: 'foto.png'
		}),
		{
			orderId: 'WEB-20261213-0001',
			itemId: 'WEB-20261213-0001-1',
			sku: '02 M W',
			designUrl: 'https://demo.gifts4u.local/designs/foto.png'
		}
	);
});
