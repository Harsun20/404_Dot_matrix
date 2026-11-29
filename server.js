const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const port = Number(process.env.PORT || 4173);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon'
};

function sendFile(res, file, status = 200) {
  fs.readFile(file, (error, contents) => {
    if (error) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('The page could not be loaded.');
      return;
    }
    res.writeHead(status, {
      'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(contents);
  });
}

const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/' || pathname === '/index.html' || pathname.endsWith('/home.html')) {
    sendFile(res, path.join(root, 'home.html'));
    return;
  }
  if (pathname.endsWith('/styles.css') || pathname.endsWith('/game.js')) {
    sendFile(res, path.join(root, path.basename(pathname)));
    return;
  }
  if (pathname.endsWith('/assets/fonts/youmurdererbb_reg.ttf')) {
    sendFile(res, path.join(root, 'assets', 'fonts', 'youmurdererbb_reg.ttf'));
    return;
  }
  if (pathname.endsWith('/assets/fonts/font%20info.txt')) {
    sendFile(res, path.join(root, 'assets', 'fonts', 'font info.txt'));
    return;
  }
  // Every other path, including nested paths, receives the custom document
  // with an actual HTTP 404 status. There is no redirect or SPA fallback.
  sendFile(res, path.join(root, '404.html'), 404);
});

if (require.main === module) {
  server.listen(port, () => {
    console.log(`Blubie's 404 is listening at http://localhost:${port}`);
  });
}

module.exports = server;
