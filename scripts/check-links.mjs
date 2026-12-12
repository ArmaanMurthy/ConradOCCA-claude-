// Checks every link and asset in the built site (dist/).
// Internal: files and #anchors must exist. External: must answer 2xx/3xx.
// Fails on any file:// link, the mistake one winner's site shipped with.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
const base = (process.env.BASE_PATH || '/').replace(/\/$/, '');
const pages = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') && pages.push(p); } })(dist);

let bad = 0;
const external = new Set();
const fail = (page, msg) => { bad++; console.error(`✗ ${path.relative(dist, page)}: ${msg}`); };

for (const page of pages) {
  const html = fs.readFileSync(page, 'utf8');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const refs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  for (const ref of refs) {
    if (/^file:/i.test(ref)) { fail(page, `local file link ${ref}`); continue; }
    if (/^(mailto|tel):/.test(ref)) continue;
    if (/^https?:\/\//.test(ref)) { external.add(ref); continue; }
    if (ref.startsWith('#')) { if (ref !== '#' && !ids.has(ref.slice(1))) fail(page, `missing anchor ${ref}`); continue; }
    let p = ref.split('#')[0].split('?')[0];
    if (base && p.startsWith(base)) p = p.slice(base.length);
    const target = p.startsWith('/') ? path.join(dist, p) : path.join(path.dirname(page), p);
    const file = fs.existsSync(target) && fs.statSync(target).isDirectory() ? path.join(target, 'index.html') : target;
    if (!fs.existsSync(file)) { fail(page, `missing file ${ref}`); continue; }
    const hash = ref.split('#')[1];
    if (hash && file.endsWith('.html') && !new RegExp(`\\sid="${hash}"`).test(fs.readFileSync(file, 'utf8'))) fail(page, `missing anchor ${ref}`);
  }
}
for (const url of external) {
  try {
    const r = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    if (r.status >= 400) fail('external', `${r.status} ${url}`);
  } catch (e) { fail('external', `${e.message} ${url}`); }
}
console.log(`${pages.length} pages, ${external.size} external links checked. ${bad ? bad + ' problem(s).' : 'All links OK.'}`);
process.exit(bad ? 1 : 0);
