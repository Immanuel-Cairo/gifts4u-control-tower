import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOrderId, buildPrintRequest, buildWebshopOrder, designUrlFor, expectedDeliveryDate } from './order.ts';

test('buildOrderId maakt een WEB-ordernummer met datum en 4 cijfers', () => {
	const id = buildOrderId(new Date(2026, 11, 13), () => 0.42);
	assert.equal(id, 'WEB-20261213-4200');
});

test('expectedDeliveryDate telt 5 werkdagen en slaat weekend over', () => {
	// vrijdag 2026-12-11 + 5 werkdagen = vrijdag 2026-12-18
	assert.equal(expectedDeliveryDate(new Date(2026, 11, 11), 5), '2026-12-18');
});

test('designUrlFor gebruikt de foto-naam als demo-ontwerpreferentie', () => {
	assert.equal(
		designUrlFor({ photoName: 'mijn foto.png', text: 'Hallo' }),
		'https://demo.gifts4u.local/designs/mijn%20foto.png'
	);
});

test('buildPrintRequest maakt de Printz-payload met itemId', () => {
	assert.deepEqual(buildPrintRequest('WEB-20261213-0001', 'WEB-20261213-0001-1', { sku: '02 M W', text: 'Hoi' }), {
		orderId: 'WEB-20261213-0001',
		itemId: 'WEB-20261213-0001-1',
		sku: '02 M W',
		designUrl: 'https://demo.gifts4u.local/designs/Hoi'
	});
});

test('buildWebshopOrder bouwt opslagpayload met regels en status', () => {
	const payload = buildWebshopOrder(
		'WEB-20261213-0001',
		'2026-12-18',
		[{ sku: '02 M W', quantity: 1, photoName: 'f.png', text: 'Hoi' }],
		[{ sku: '02 M W', quantity: 1, inStock: true, available: 5, message: 'ok', printJobId: 'pj1' }]
	);
	assert.equal(payload.orderNumber, 'WEB-20261213-0001');
	assert.equal(payload.expectedDeliveryDate, '2026-12-18');
	assert.equal(payload.lines[0].printJobId, 'pj1');
	assert.equal(payload.lines[0].lineStatus, 'PRINT_REQUESTED');
});
