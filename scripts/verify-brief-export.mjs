import { existsSync, readFileSync, statSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { checkOnestFile } from './brief-font-check.mjs';

// Run after npm run build. Static-output smoke check, not a browser/PWA test.
const out = resolve(process.argv[2] ?? 'out');
let failed = false;
const check = (ok, message) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${message}`); if (!ok) failed = true; };
const file = path => { const full=join(out,path); return existsSync(full) && statSync(full).isFile() && statSync(full).size>0; };
const paths = ['index.html','~offline/index.html','manifest.webmanifest','sw.js','fonts/onest-regular.ttf','fonts/onest-medium.ttf','fonts/onest-OFL.txt','icon-192x192.png','icon-512x512.png'];
for (const path of paths) check(file(path),path);
for (const [path,weight] of [['fonts/onest-regular.ttf',400],['fonts/onest-medium.ttf',500]]) {
  if (file(path)) { try { const info=checkOnestFile(join(out,path),weight); check(true,`Onest static ${info.weight}; ${info.glyphsChecked} glyphs verified`); } catch (error) { check(false,error.message); } }
}
if(file('manifest.webmanifest')) {
  try { const manifest=JSON.parse(readFileSync(join(out,'manifest.webmanifest'),'utf8'));
    check(manifest.name==='21·11 Brief' && manifest.start_url==='/' && manifest.theme_color==='#EAECE3','manifest identity/start URL/theme');
    for (const icon of manifest.icons ?? []) check(typeof icon.src==='string' && icon.src.startsWith('/') && file(icon.src.slice(1)),`manifest icon: ${icon.src}`);
  } catch (error) { check(false,`manifest JSON: ${error.message}`); }
}
if (file('sw.js')) {
  const rootScripts = readdirSync(out).filter(name=>/^(?:sw|workbox-[\w-]+|precache-manifest[\w.-]*)\.js$/.test(name) && file(name));
  const worker = rootScripts.map(name=>readFileSync(join(out,name),'utf8')).join('\n');
  for (const asset of ['onest-regular.ttf','onest-medium.ttf','~offline']) {
    // A string match is only evidence of inclusion in worker source, not a cache hit.
    if (!worker.includes(asset)) console.warn(`WARN ${asset}: not found in worker text; verify precache in browser.`);
    else console.log(`INFO ${asset}: referenced by worker source; verify offline in browser.`);
  }
}
if (!failed) console.log('Static export smoke check passed. Test Service Worker, offline reload and both PDF variants in the browser.');
process.exitCode=failed?1:0;
