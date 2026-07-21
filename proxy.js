const http = require('http');
const https = require('https');
const url = require('url');

const PORT = 8080;

const server = http.createServer((req, res) => {
  console.log(`Proxy request: ${req.url}`);

  // Parse the target URL from the request
  let targetUrl = req.url;
  
  // Handle proxy requests with different formats
  if (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')) {
    // Direct URL provided
  } else if (targetUrl.startsWith('/')) {
    // Assume it's a path without protocol, add http://
    targetUrl = `http://${req.headers.host}${targetUrl}`;
  } else {
    // Plain domain provided
    targetUrl = `http://${targetUrl}`;
  }

  try {
    const parsedUrl = new url.URL(targetUrl);
    const protocol = parsedUrl.protocol === 'https:' ? https : http;

    // Create request options
    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port,
      path: parsedUrl.pathname + parsedUrl.search,
      method: req.method,
      headers: {
        ...req.headers,
        'host': parsedUrl.hostname
      }
    };

    // Remove hop-by-hop headers
    delete options.headers['connection'];
    delete options.headers['keep-alive'];
    delete options.headers['proxy-authenticate'];
    delete options.headers['proxy-authorization'];
    delete options.headers['te'];
    delete options.headers['trailers'];
    delete options.headers['transfer-encoding'];
    delete options.headers['upgrade'];

    // Make the actual request
    const proxyReq = protocol.request(options, (proxyRes) => {
      console.log(`Response status: ${proxyRes.statusCode}`);
      
      // Set response headers
      res.writeHead(proxyRes.statusCode, proxyRes.headers);
      
      // Pipe the response
      proxyRes.pipe(res);
    });

    proxyReq.on('error', (err) => {
      console.error('Proxy request error:', err);
      res.writeHead(502, { 'Content-Type': 'text/plain' });
      res.end(`Bad Gateway: ${err.message}`);
    });

    // Pipe request body if present
    req.pipe(proxyReq);

  } catch (err) {
    console.error('URL parsing error:', err);
    res.writeHead(400, { 'Content-Type': 'text/html' });
    res.end(`
      <html>
        <head><title>Proxy Server</title></head>
        <body>
          <h1>Simple Proxy Server</h1>
          <p>Error: ${err.message}</p>
          <hr>
          <h2>Usage:</h2>
          <p>Access websites using:</p>
          <ul>
            <li>http://localhost:8080/http://example.com</li>
            <li>http://localhost:8080/https://example.com</li>
            <li>http://localhost:8080/example.com</li>
          </ul>
        </body>
      </html>
    `);
  }
});

server.listen(PORT, () => {
  console.log(`Proxy server running on http://localhost:${PORT}`);
  console.log(`To use the proxy, access URLs like:`);
  console.log(`  http://localhost:${PORT}/http://example.com`);
  console.log(`  http://localhost:${PORT}/https://google.com`);
});
