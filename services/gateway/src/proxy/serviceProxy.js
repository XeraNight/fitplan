import { createProxyMiddleware } from "http-proxy-middleware";

// Routing table (Technical Design §5.2). The audit service also has POST /events, but only our
// own services may call it, so it is not in the table and a browser can never reach it.
export const ROUTES = [
  { service: "routine", prefixes: ["/exercises", "/routines"] },
  { service: "session", prefixes: ["/sessions", "/progress", "/analytics"] },
  { service: "audit", prefixes: ["/audit"] },
];

// A service that has to start first answers within seconds; after 30 s the gateway gives up (503).
const TIMEOUT_MS = 30_000;

export function buildProxies(config) {
  // a service without a URL is not routed yet (its paths answer 404 until it is deployed)
  const routes = ROUTES.filter(({ service }) => config.services[service]);
  return routes.flatMap(({ service, prefixes }) => {
    const proxy = createProxyMiddleware({
      target: config.services[service],
      changeOrigin: true,
      proxyTimeout: TIMEOUT_MS,
      on: {
        proxyReq(proxyReq, req) {
          // the service trusts these headers, so they are always set by the gateway itself
          proxyReq.setHeader("x-user-id", req.user.id);
          proxyReq.setHeader("x-internal-key", config.internalKey);
          proxyReq.removeHeader("authorization");
        },
        error(err, req, res) {
          console.error(`proxy to ${service} failed:`, err.message);
          if (res.headersSent) return res.end();
          res.status(503).json({
            error: { code: "SERVICE_UNAVAILABLE", message: `${service} service is unavailable` },
          });
        },
      },
    });
    // mounted under /api: Express removes "/api", the service receives e.g. /routines/123
    const handles = (path) => prefixes.some((p) => path === p || path.startsWith(`${p}/`));
    return [["/api", (req, res, next) => (handles(req.path) ? proxy(req, res, next) : next())]];
  });
}
