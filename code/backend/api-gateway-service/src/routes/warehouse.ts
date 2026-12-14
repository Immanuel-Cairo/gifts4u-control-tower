import { createProxyMiddleware, fixRequestBody } from 'http-proxy-middleware';
import type { ServerResponse } from 'http';

const target = process.env.WAREHOUSE_SERVICE_URL || 'http://localhost:4004';

export const WAREHOUSE_PATHS = ['/magazijn'];

export const warehouseProxy = createProxyMiddleware({
  target,
  changeOrigin: true,
  pathFilter: (path) => WAREHOUSE_PATHS.some((prefix) => path.startsWith(prefix)),
  on: {
    // server.ts runs express.json() before this proxy, which drains the request
    // stream; re-serialize the parsed body onto the proxied request.
    proxyReq: fixRequestBody,
    error: (_err, _req, res) => {
      const response = res as ServerResponse;
      response.writeHead(502, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ error: 'warehouse-service is unavailable' }));
    },
  },
});
