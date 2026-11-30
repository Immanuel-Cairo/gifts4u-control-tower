import type { ServerResponse } from 'node:http';
import { createProxyMiddleware, fixRequestBody } from 'http-proxy-middleware';

/** Thin HTTP proxy used for every local supply-chain service. */
export function createServiceProxy(paths: string[], target: string, serviceName: string) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathFilter: (path) => paths.some((prefix) => path.startsWith(prefix)),
    on: {
      // express.json() in server.ts drains the request stream; put the parsed
      // body back on the proxied request or POSTs arrive with an empty body.
      proxyReq: fixRequestBody,
      error: (_error, _req, res) => {
        const response = res as ServerResponse;
        response.writeHead(502, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({ error: `${serviceName} is unavailable` }));
      },
    },
  });
}
