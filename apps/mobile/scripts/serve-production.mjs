import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const output = new URL('../dist/mobile/browser/', import.meta.url).pathname;
const mime = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

createServer(async (request, response) => {
  let pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  const locale = pathname.match(/^\/(es)(?=\/|$)/)?.[1] ?? 'en';
  pathname = pathname.replace(/^\/es(?=\/|$)/, '');
  const root = locale === 'es' ? join(output, 'es') : output;
  const relative = normalize(pathname).replace(/^([/\\]|\.\.(?:[/\\]|$))+/g, '');
  let file = join(root, relative || 'index.html');
  try {
    if (!(await stat(file)).isFile()) file = join(root, 'index.html');
  } catch {
    file = join(root, 'index.html');
  }
  try {
    response.writeHead(200, {
      'content-type': mime[extname(file)] ?? 'application/octet-stream',
      'cache-control': 'no-cache',
    });
    response.end(await readFile(file));
  } catch {
    response.writeHead(404);
    response.end('Not found');
  }
}).listen(4201, '127.0.0.1', () => console.log('Production app: http://127.0.0.1:4201'));
