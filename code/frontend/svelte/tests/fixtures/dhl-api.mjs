// Deterministic upstream for browser tests only; never used by the application.
import { createServer } from 'node:http';

createServer((req, res) => {
	res.setHeader('content-type', 'application/json');
	if (req.headers.authorization !== 'Bearer test-dhl-session') {
		res.writeHead(401).end(JSON.stringify({ error: { code: 'UNAUTHORIZED' } }));
		return;
	}
	const url = new URL(req.url, 'http://127.0.0.1');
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
