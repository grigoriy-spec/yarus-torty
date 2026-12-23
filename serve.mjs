// node serve.mjs → http://127.0.0.1:8735
import http from 'http'; import fs from 'fs'; import path from 'path';
const T = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.svg': 'image/svg+xml'};
http.createServer((q, r) => { const f = path.basename(q.url.split('?')[0]) || 'index.html'; fs.readFile(path.join(import.meta.dirname, 'site', f), (e, b) => { r.writeHead(e ? 404 : 200, {'content-type': (T[path.extname(f)] || 'text/plain') + ';charset=utf-8', 'cache-control': 'no-store'}); r.end(b); }); }).listen(8735, '127.0.0.1', () => console.log('http://127.0.0.1:8735'));
