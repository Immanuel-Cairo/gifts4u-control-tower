// Deterministic upstream for browser tests only; never used by the application.
import { createServer } from 'node:http';

const plans = new Map();
const exceptions = new Map();

createServer((req, res) => {
	res.setHeader('content-type', 'application/json');
	if (req.headers.authorization !== 'Bearer test-dhl-session') {
		res.writeHead(401).end(JSON.stringify({ error: { code: 'UNAUTHORIZED' } }));
		return;
	}
	const url = new URL(req.url, 'http://127.0.0.1');
	if (url.pathname.startsWith('/dhl/capacity/exceptions')) {
		if (req.method === 'GET') {
			res.end(
				JSON.stringify({
					data: [...exceptions.values()].filter(
						(item) => item.date === url.searchParams.get('date')
					)
				})
			);
			return;
		}
		if (url.pathname.endsWith('/retry')) {
			const item = exceptions.get(url.pathname.split('/')[4]);
			if (!item) {
				res.writeHead(404).end('{}');
				return;
			}
			item.syncStatus = 'CONFIRMED';
			res.end(JSON.stringify({ data: item }));
			return;
		}
		let raw = '';
		req.on('data', (chunk) => {
			raw += chunk;
		});
		req.on('end', () => {
			const body = JSON.parse(raw);
			const existing = exceptions.get(body.eventId);
			if (existing) {
				res.end(JSON.stringify({ data: existing, duplicate: true }));
				return;
			}
			const plan = plans.get(body.date);
			if (!plan || plan.version !== body.version || plan.shortage <= 0) {
				res.writeHead(409).end('{}');
				return;
			}
			const item = {
				...plan,
				exceptionId: body.eventId,
				planVersion: plan.version,
				owner: body.owner,
				nextAction: body.nextAction,
				createdAt: new Date().toISOString(),
				syncStatus: 'PENDING'
			};
			exceptions.set(body.eventId, item);
			res.writeHead(201).end(JSON.stringify({ data: item, duplicate: false }));
		});
		return;
	}
	if (url.pathname === '/dhl/capacity') {
		const date = url.searchParams.get('date');
		if (req.method === 'PUT') {
			let raw = '';
			req.on('data', (chunk) => {
				raw += chunk;
			});
			req.on('end', () => {
				const body = JSON.parse(raw);
				const current = plans.get(date);
				if (body.version !== (current?.version ?? 0)) {
					res.writeHead(409).end('{}');
					return;
				}
				const plan = {
					date,
					...body,
					shortage: Math.max(0, body.planned - body.available),
					version: body.version + 1,
					updatedAt: new Date().toISOString()
				};
				plans.set(date, plan);
				res.writeHead(current ? 200 : 201).end(JSON.stringify(plan));
			});
			return;
		}
		const plan = plans.get(date);
		res.writeHead(plan ? 200 : 404).end(JSON.stringify(plan ?? {}));
		return;
	}
	if (url.pathname !== '/dhl/shipments') {
		res.writeHead(404).end('{}');
		return;
	}
	const data =
		url.searchParams.get('orderId') === '1001'
			? [
					{
						shipmentId: '00000000-0000-4000-8000-000000000001',
						orderId: '1001',
						status: 'In Transit',
						eta: '2026-12-20T14:00:00Z',
						destination: {
							recipientName: 'Demo Ontvanger',
							addressLine: 'Demostraat 10',
							postalCode: '1000AA',
							city: 'Amsterdam',
							countryCode: 'NL'
						}
					}
				]
			: [];
	res.end(JSON.stringify({ data, meta: { count: data.length } }));
}).listen(4198, '127.0.0.1');
