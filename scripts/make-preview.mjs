// Copies the build into preview/ with relative paths, so it can be opened from any
// folder or uploaded as a private preview. Run after `npm run build`.
// Not used by the real deployment.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist'), out = path.resolve('preview');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(dist, out, { recursive: true });
for (const f of fs.readdirSync(path.join(out, '_astro'))) if (f.endsWith('.woff')) fs.rmSync(path.join(out, '_astro', f));
fs.rmSync(path.join(out, '404.html'), { force: true });
fs.rmSync(path.join(out, 'robots.txt'), { force: true });

let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
html = html
  .replaceAll('"/_astro/', '"./_astro/')
  .replaceAll('"/images/', '"./images/')
  .replaceAll('"/favicon.svg"', '"./favicon.svg"')
  .replaceAll('href="/#', 'href="#')
  .replaceAll('href="/"', 'href="#main"')
  .replace('</title>', '</title><meta name="claude:search" content="Private preview of the OCCA team website, a light, statement-style one-page site for a Conrad Challenge entry with a 3D model of the device that turns and opens up as you scroll. It explains a retrofit device that counts people in a room and controls the AC, with charts of two energy tests, product specs, market, competition and team.">');
fs.writeFileSync(path.join(out, 'index.html'), html);
for (const f of fs.readdirSync(path.join(out, '_astro'))) {
  if (f.endsWith('.js')) {
    // Vite's preload helper prefixes "/" to "_astro/x.js"; make it relative to the page
    const p = path.join(out, '_astro', f);
    fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace('function(e){return`/`+e}', 'function(e){return`../`+e}'));
    continue;
  }
  if (!f.endsWith('.css')) continue;
  const p = path.join(out, '_astro', f);
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/url\(\/_astro\//g, 'url(./'));
}
// some hosts reserve names starting with "_": rename the asset folder
fs.renameSync(path.join(out, '_astro'), path.join(out, 'assets'));
for (const f of fs.readdirSync(path.join(out, 'assets'))) {
  if (!f.endsWith('.js')) continue;
  const p = path.join(out, 'assets', f);
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replaceAll('"_astro/', '"assets/'));
}
fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(path.join(out, 'index.html'), 'utf8').replaceAll('"./_astro/', '"./assets/'));
// the preview host does not serve .glb files: embed the part models as a data URL
const glb = path.join(out, 'models', 'parts.glb');
if (fs.existsSync(glb)) {
  const b64 = fs.readFileSync(glb).toString('base64');
  fs.writeFileSync(path.join(out, 'assets', 'parts-data.js'), `window.OCCA_PARTS_URL='data:model/gltf-binary;base64,${b64}';`);
  fs.rmSync(path.join(out, 'models'), { recursive: true });
  const ip = path.join(out, 'index.html');
  fs.writeFileSync(ip, fs.readFileSync(ip, 'utf8').replace('</head>', '<script src="./assets/parts-data.js"></script></head>'));
}
const list = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : list.push(path.relative(out, p)); } })(out);
console.log(JSON.stringify(list));
