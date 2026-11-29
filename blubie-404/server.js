// Local preview that behaves like Netlify: real files are served, everything else gets 404.html with status 404.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, 'public'), port = Number(process.env.PORT || 4173);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml' };
const send = (res, file, status = 200) => fs.readFile(file, (err, data) => {
  if (err) { res.writeHead(500); return res.end('Error'); }
  res.writeHead(status, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(data);
});
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, p);
  if (file.startsWith(root + path.sep) && p !== '/404.html' && fs.existsSync(file) && fs.statSync(file).isFile()) return send(res, file);
  send(res, path.join(root, '404.html'), 404);
});
if (require.main === module) server.listen(port, () => console.log(`Blubie's 404 at http://localhost:${port}`));
module.exports = server;
