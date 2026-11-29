'use strict';

// Local preview that matches Netlify: real files are served normally;
// every unknown path returns public/404.html with an actual 404 status.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC_DIR = path.join(__dirname, 'public');
const NOT_FOUND_PAGE = path.join(PUBLIC_DIR, '404.html');
const PORT = Number(process.env.PORT) || 4173;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon'
};

function send(res, file, status, method) {
  fs.readFile(file, (error, contents) => {
    if (error) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('The page could not be loaded.');
      return;
    }

    const isFont = file.startsWith(path.join(PUBLIC_DIR, 'assets') + path.sep);
    res.writeHead(status, {
      'Content-Type': MIME_TYPES[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': isFont ? 'public, max-age=31536000, immutable' : 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(method === 'HEAD' ? undefined : contents);
  });
}

function resolveFile(requestUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestUrl, 'http://localhost').pathname);
  } catch (_) {
    return null;
  }
  if (pathname.includes('\0')) return null;
  if (pathname.endsWith('/')) pathname += 'index.html';

  const file = path.resolve(PUBLIC_DIR, '.' + pathname);
  if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + path.sep)) return null;
  return file;
}

const server = http.createServer((req, res) => {
  const file = resolveFile(req.url);
  const isRealFile = file && file !== NOT_FOUND_PAGE &&
    fs.existsSync(file) && fs.statSync(file).isFile();

  if (isRealFile) send(res, file, 200, req.method);
  else send(res, NOT_FOUND_PAGE, 404, req.method);
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`Blubie's file nook: http://localhost:${PORT}`));
}

module.exports = server;
