import { createServer } from 'node:http';
import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs';
import { resolve, relative, isAbsolute, extname, sep } from 'node:path';

const rootArg = process.argv[2] ?? 'out';
const port = Number(process.argv[3] ?? 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port');
if (!existsSync(resolve(rootArg, 'index.html'))) throw new Error('Run npm run build first');
const root = realpathSync(rootArg);
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.webmanifest':'application/manifest+json', '.ttf':'font/ttf', '.woff':'font/woff', '.woff2':'font/woff2', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon', '.txt':'text/plain; charset=utf-8', '.pdf':'application/pdf' };
const inside = p => { const r=relative(root,p); return r !== '..' && !r.startsWith('..'+sep) && !isAbsolute(r); };
const server = createServer((req,res) => {
  const send = (code,msg) => {res.writeHead(code, {'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:msg);};
  if (!['GET','HEAD'].includes(req.method)) return send(405,'Method not allowed');
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
    let path = resolve(root,'.'+pathname);
    if (!inside(path)) return send(403,'Forbidden');
    if (!existsSync(path)) return send(404,'Not found');
    if (statSync(path).isDirectory()) path=resolve(path,'index.html');
    if (!existsSync(path)) return send(404,'Not found');
    path=realpathSync(path);
    if (!inside(path) || !statSync(path).isFile()) return send(403,'Forbidden');
    res.writeHead(200, {'Content-Type':mime[extname(path)]??'application/octet-stream', 'Content-Length':statSync(path).size, 'Cache-Control':'no-cache', 'X-Content-Type-Options':'nosniff'});
    if (req.method==='HEAD') return res.end();
    createReadStream(path).on('error',()=>res.destroy()).pipe(res);
  } catch { if (!res.headersSent) send(400,'Bad request'); else res.destroy(); }
});
server.on('error', error => { console.error(error.message); process.exitCode=1; });
server.listen(port,'127.0.0.1',()=>console.log(`Brief static release: http://127.0.0.1:${port}/ (Ctrl+C to stop)`));
