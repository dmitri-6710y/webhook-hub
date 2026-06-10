const http = require('http');
const PORT = 5001;

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url.startsWith('/deliver')) {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      console.log('\n[Mock] Received delivery:');
      console.log('Headers:', JSON.stringify(req.headers, null, 2));
      console.log('Body:', body);
      
      const urlParams = new URL(req.url, `http://localhost:${PORT}`);
      const fail = urlParams.searchParams.get('fail');
      
      if (fail === '1') {
        console.log('[Mock] Returning 500 (simulated failure)');
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Simulated failure' }));
      } else {
        console.log('[Mock] Returning 200 OK');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok' }));
      }
    });
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(PORT, () => {
  console.log(`Mock subscriber listening on http://localhost:${PORT}/deliver`);
});