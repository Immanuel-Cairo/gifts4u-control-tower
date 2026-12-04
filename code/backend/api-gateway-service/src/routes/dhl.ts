import { createProxyMiddleware, fixRequestBody } from 'http-proxy-middleware';
import type { ServerResponse } from 'node:http';

export const DHL_PATHS = ['/dhl'];

export function createDhlProxy(target = process.env.DHL_SERVICE_URL || 'http://localhost:4003') {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathFilter: (path) => path === '/dhl' || path.startsWith('/dhl/'),
    proxyTimeout: 5000,
    on: {
      proxyReq: fixRequestBody,
      error: (_err, _req, res) => {
        const response = res as ServerResponse;
        response.writeHead(502, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        response.end(JSON.stringify({ error: { code: 'UNAVAILABLE', message: 'DHL service is unavailable' } }));
      },
    },
  });
}
