// Zero-dependency dev server. Usage: node serve.mjs [--open]
// Besides serving files it lets the debug tools save screenshots, replays and tuning into this folder.
import http from 'node:http'; import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'; import { extname, join, normalize, sep } from 'node:path'; import { fileURLToPath } from 'node:url'; import { exec } from 'node:child_process'; import { answer, memory, STUN } from './server/signal.js';
const ROOT = fileURLToPath(new URL('.', import.meta.url)), PORT = +process.env.PORT || 5190, HOME = `http://localhost:${PORT}`, TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.json':'application/json', '.woff2':'font/woff2' };
const rooms = { origins:[HOME], room:memory(), ice:() => STUN }; // online play between two windows on this computer
const open = () => process.argv.includes('--open') && exec(process.platform === 'win32' ? `start "" ${HOME}/` : `open ${HOME}/`);
http.createServer(async (req, res) => {
  const url = new URL(req.url, HOME), send = (c, b = '', t = 'text/plain') => res.writeHead(c, { 'content-type':t, 'cache-control':'no-store' }).end(b);
  if (req.headers.host !== `localhost:${PORT}`) return send(403);
  try {
    if (url.pathname === '/signal' && req.method === 'POST') { const parts = []; let n = 0; for await (const c of req) { n += c.length; if (n > 1e5) return send(413); parts.push(c); } const r = await answer(new Request(HOME + '/signal', { method:'POST', headers:{ origin:req.headers.origin ?? '' }, body:Buffer.concat(parts) }), rooms); return send(r.status, await r.text(), 'application/json'); }
    if (req.method === 'POST') { // only from our own page, only into these places
      const to = url.pathname.match(/^\/save\/(?:(shots)\/([\w-]{1,60}\.png)|(replays)\/([\w-]{1,60}\.json)|(tuning\.json))$/); if (!to || req.headers.origin !== HOME) return send(403);
      const parts = []; let n = 0; for await (const c of req) { n += c.length; if (n > 2e7) return send(413); parts.push(c); }
      const dir = to[1] ?? to[3]; if (dir) await mkdir(join(ROOT, dir), { recursive:true }); await writeFile(dir ? join(ROOT, dir, to[2] ?? to[4]) : join(ROOT, 'tuning.json'), Buffer.concat(parts)); return send(200, 'saved');
    }
    if (url.pathname === '/replays') return send(200, JSON.stringify((await readdir(join(ROOT, 'replays')).catch(() => [])).filter(f => f.endsWith('.json'))), TYPES['.json']);
    const p = decodeURIComponent(url.pathname), file = normalize(join(ROOT, p === '/' ? 'index.html' : p)); if (!file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) return send(404);
    send(200, await readFile(file), TYPES[extname(file)] ?? 'application/octet-stream');
  } catch { send(url.pathname === '/tuning.json' ? 200 : 404, url.pathname === '/tuning.json' ? '{}' : 'not found', TYPES['.json']); }
}).on('error', e => { if (e.code === 'EADDRINUSE') { console.log('Already running at ' + HOME); open(); } else throw e; }).listen(PORT, 'localhost', () => { console.log('Raze Wars is at ' + HOME + '  (Ctrl+C to stop)'); open(); });
