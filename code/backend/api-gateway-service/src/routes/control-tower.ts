import { createProxyMiddleware, fixRequestBody } from 'http-proxy-middleware';
import type { ServerResponse } from 'node:http';

export function createControlTowerProxy(
  target = process.env.CONTROL_TOWER_SERVICE_URL || 'http://localhost:4005',
) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathFilter: (path) => path.startsWith('/control-tower/'),
    proxyTimeout: 5000,
    timeout: 6000,
    on: {
      proxyReq: fixRequestBody,
      error: (_error, _req, res) => {
        const response = res as ServerResponse;
        if (response.headersSent) return;
        response.writeHead(502, {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        });
        response.end(
          JSON.stringify({
            error: {
              code: 'UPSTREAM_UNAVAILABLE',
              message: 'Control Tower is tijdelijk niet bereikbaar.',
            },
          }),
        );
      },
    },
  });
}
