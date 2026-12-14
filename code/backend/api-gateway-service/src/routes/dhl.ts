import { createProxyMiddleware, fixRequestBody } from 'http-proxy-middleware';
import type { ServerResponse } from 'node:http';

export function createDhlProxy(target = process.env.DHL_SERVICE_URL || 'http://localhost:4003') {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathFilter: (path) => /^\/dhl\/shipments(?:\/\d+\/status)?$/.test(path),
    proxyTimeout: 10000,
    on: {
      proxyReq: fixRequestBody,
      error: (_error, _req, res) => {
        const response = res as ServerResponse;
        response.writeHead(502, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({ error: { message: 'DHL is niet bereikbaar.' } }));
      },
    },
  });
}

export const dhlProxy = createDhlProxy();
