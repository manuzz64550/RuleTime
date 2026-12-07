const http = require('node:http');

const PREVIEW_PORT = 4173;
const PROXY_PORT = 4174;
const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  "connect-src 'self' ws:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const server = http.createServer((request, response) => {
  const upstream = http.request(
    {
      hostname: 'localhost',
      port: PREVIEW_PORT,
      method: request.method,
      path: request.url,
      headers: { host: `localhost:${PREVIEW_PORT}`, 'accept-encoding': 'identity' },
    },
    (result) => {
      const isHtml = result.headers['content-type']?.includes('text/html') ?? false;
      for (const [name, value] of Object.entries(result.headers)) {
        if (
          name !== 'content-security-policy' &&
          value !== undefined &&
          !(isHtml && ['content-length', 'content-encoding', 'etag'].includes(name))
        ) response.setHeader(name, value);
      }
      response.statusCode = result.statusCode ?? 502;
      response.setHeader('Content-Security-Policy', POLICY);
      if (isHtml) {
        const chunks = [];
        result.on('data', (chunk) => chunks.push(chunk));
        result.on('end', () => {
          const html = Buffer.concat(chunks).toString('utf8')
            .replace(/<script data-arena-recording="true">[\s\S]*?<\/script>/gi, '')
            .replace(/<script data-arena-views="true">[\s\S]*?<\/script>/gi, '')
            .replace(/<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/gi, '');
          const body = Buffer.from(html, 'utf8');
          response.setHeader('Content-Length', body.length);
          response.end(body);
        });
      } else {
        result.pipe(response);
      }
    },
  );
  upstream.on('error', (error) => {
    response.statusCode = 502;
    response.end(`Production preview is unavailable on localhost:${PREVIEW_PORT}: ${error.message}`);
  });
  request.pipe(upstream);
});

server.listen(PROXY_PORT, 'localhost', () => {
  console.log(`Isolated preview proxy: http://localhost:${PROXY_PORT}`);
  console.log('CSP blocks the DesignArena tracker, remote rrweb loader, and external fonts.');
});
