import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatEta, loadShipments, statusLabels } from '../src/lib/dhl.ts';

test('encodes the order reference and presents the real returned shipments', async () => {
	const shipment = { shipmentId: 'D-500', orderId: 'ORDER / 2?&', eta: null };
	const result = await loadShipments('ORDER / 2?&', async (path) => {
		assert.equal(path, '/dhl/shipments?orderId=ORDER%20%2F%202%3F%26');
		return Response.json({ data: [shipment] });
	});
	assert.deepEqual(result, { shipments: [shipment], message: null });
});

test('does not fetch all shipments when no order is supplied', async () => {
	assert.deepEqual(
		await loadShipments('', async () => {
			throw new Error('Must not fetch');
		}),
		{ shipments: [], message: null }
	);
});

test('unknown orders show an empty result without an outage message', async () => {
	assert.deepEqual(await loadShipments('unknown', async () => Response.json({ data: [] })), {
		shipments: [],
		message: null
	});
});

test('validates oversized order references before fetching', async () => {
	const result = await loadShipments('x'.repeat(201), async () => {
		throw new Error('Must not fetch');
	});
	assert.match(result.message!, /maximaal 200/);
});

test('explains expired sessions and insufficient permissions separately', async () => {
	for (const [status, message] of [
		[401, /geldige DHL-sessie/],
		[403, /geen toegang/]
	] as const) {
		const result = await loadShipments('1001', async () => new Response(null, { status }));
		assert.deepEqual(result.shipments, []);
		assert.match(result.message!, message);
	}
});

test('service and network failures do not look like orders with no shipments', async () => {
	for (const request of [
		async () => new Response(null, { status: 503 }),
		async () => {
			throw new Error('Network failed');
		},
		async () => Response.json({ unexpected: 'body' })
	]) {
		const result = await loadShipments('1001', request);
		assert.deepEqual(result.shipments, []);
		assert.match(result.message!, /tijdelijk niet beschikbaar/);
	}
});

test('shows missing ETA as unknown, formats Amsterdam time and keeps phases separate', () => {
	assert.equal(formatEta(null), 'Nog onbekend');
	assert.match(formatEta('2026-12-20T14:00:00Z'), /20 december 2026.*15:00/);
	assert.match(statusLabels.Planned, /wacht op ophaling/);
	assert.equal(statusLabels['In Transit'], 'Onderweg');
	assert.equal(statusLabels.Delivered, 'Afgeleverd');
});
