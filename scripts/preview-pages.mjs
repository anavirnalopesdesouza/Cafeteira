import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const root = resolve('dist-pages');
const base = process.env.VITE_BASE_PATH || '/Cafeteira/';
const types = {'.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg', '.png':'image/png'};
createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const file = resolve(root, pathname.slice(base.length) || 'index.html');
  if (!pathname.startsWith(base) || !file.startsWith(root + sep)) { response.writeHead(404).end(); return; }
  try { response.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream'}).end(await readFile(file)); }
  catch { response.writeHead(404).end(); }
}).listen(4173, '127.0.0.1', () => console.log(`Pages preview: http://127.0.0.1:4173${base}`));
