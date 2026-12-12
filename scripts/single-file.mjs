// Builds preview/occa-preview.html: the built home page as ONE self-contained file
// (CSS, fonts and images inlined), for sharing a private preview.
// Run after `npm run build`. Not used by the real deployment.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const b64 = (p) => fs.readFileSync(p).toString('base64');
const mime = { '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

html = html.replace(/<link rel="stylesheet" href="([^"]+)"\s*\/?>/g, (_, href) => {
  let css = fs.readFileSync(path.join(dist, href), 'utf8');
  // keep only latin and latin-ext font faces, woff2 only
  css = css.replace(/@font-face\{[^}]*\}/g, (face) => (/(cyrillic|greek|vietnamese)/.test(face) ? '' : face));
  css = css.replace(/,url\([^)]+\.woff\) format\("woff"\)/g, '');
  css = css.replace(/url\((\/_astro\/[^)]+\.woff2)\)/g, (_, u) => `url(data:font/woff2;base64,${b64(path.join(dist, u))})`);
  return `<style>${css}</style>`;
});
html = html.replace(/(src|href)="(\/(?:images\/[^"]+|favicon\.svg))"/g, (_, attr, u) => {
  const p = path.join(dist, u);
  return fs.existsSync(p) ? `${attr}="data:${mime[path.extname(p)]};base64,${b64(p)}"` : `${attr}="${u}"`;
});
html = html.replace(/href="\/#/g, 'href="#').replace(/href="\/"/g, 'href="#main"');
html = html.replace('</title>', '</title><meta name="claude:search" content="Private preview of the OCCA team website, a dark one-page site for a Conrad Challenge entry. It explains a retrofit device that counts people in a room and controls the AC, with bar charts of two energy tests, product specs, market, competition and team.">');
fs.mkdirSync('preview', { recursive: true });
fs.writeFileSync('preview/occa-preview.html', html);
console.log('preview/occa-preview.html', (html.length / 1024).toFixed(0), 'KB');
