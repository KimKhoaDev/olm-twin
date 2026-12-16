import http from 'node:http';
import https from 'node:https';
import { URL, pathToFileURL } from 'node:url';

const DEFAULT_PORT = Number(process.env.PORT || 3001);

const ROUTES = {
  '/proxy/account': 'https://account.olm.vn',
  '/proxy/beta': 'https://beta.olm.vn',
  '/proxy/olm': 'https://olm.vn',
  '/proxy/cdn2': 'https://cdn2.olm.vn',
  '/proxy/cdn3': 'https://cdn3.olm.vn',
  '/proxy/convert': 'https://convert.olm.vn',
  '/proxy/convert8': 'https://convert8.olm.vn',
  '/proxy/convert150': 'https://convert150.olm.vn',
};

function setCors(res, reqOrigin) {
  res.setHeader('Access-Control-Allow-Origin', reqOrigin || '*');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With, X-Token-Auth, X-XSRF-TOKEN, X-OLM-Cookie'
  );
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
}

function resolveTarget(reqUrl) {
  for (const [prefix, base] of Object.entries(ROUTES)) {
    if (reqUrl === prefix || reqUrl.startsWith(prefix + '/')) {
      const rest = reqUrl.slice(prefix.length) || '/';
      return new URL(rest, base);
    }
  }
  return null;
}

export function startProxyServer(port = DEFAULT_PORT) {
  const server = http.createServer((req, res) => {
    const origin = req.headers.origin;
    setCors(res, origin);

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, service: 'olm-twin-proxy', routes: Object.keys(ROUTES) }));
      return;
    }

    const targetUrl = resolveTarget(req.url || '/');
    if (!targetUrl) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unknown proxy route', url: req.url }));
      return;
    }

    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      const headers = { ...req.headers };
      delete headers.host;
      delete headers.origin;
      delete headers.referer;
      if (headers['x-olm-cookie']) {
        headers.cookie = headers['x-olm-cookie'];
        delete headers['x-olm-cookie'];
      }
      headers.host = targetUrl.host;
      headers['user-agent'] = headers['user-agent'] || 'OLM/2.0.0 (TwinProxy)';

      const proxyReq = https.request(
        targetUrl,
        {
          method: req.method,
          headers,
        },
        (proxyRes) => {
          const outHeaders = { ...proxyRes.headers };
          delete outHeaders['access-control-allow-origin'];
          delete outHeaders['access-control-allow-credentials'];
          delete outHeaders['content-security-policy'];
          delete outHeaders['x-frame-options'];
          res.writeHead(proxyRes.statusCode || 502, outHeaders);
          proxyRes.pipe(res);
        }
      );

      proxyReq.on('error', (err) => {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Upstream request failed', message: err.message }));
      });

      if (body.length > 0) {
        proxyReq.write(body);
      }
      proxyReq.end();
    });
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`[olm-twin-proxy] listening on http://127.0.0.1:${port}`);
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startProxyServer(DEFAULT_PORT);
}
