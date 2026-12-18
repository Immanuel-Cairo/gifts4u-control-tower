import { createProxyMiddleware, fixRequestBody } from 'http-proxy-middleware';
import type { ServerResponse } from 'http';

export const WEBSHOP_PATHS = ['/webshop'];

export function createWebshopProxy(target = process.env.WEBSHOP_SERVICE_URL || 'http://localhost:4002') {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathFilter: (path) => WEBSHOP_PATHS.some((prefix) => path.startsWith(prefix)),
    on: {
      // server.ts runs express.json() before this proxy, which drains the request
      // stream; re-serialize the parsed body onto the proxied request.
      proxyReq: fixRequestBody,
      error: (_err, _req, res) => {
        const response = res as ServerResponse;
        response.writeHead(502, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({ error: 'webshop-service is unavailable' }));
      },
    },
  });
}

export const webshopProxy = createWebshopProxy();
