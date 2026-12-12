// Page motion. Everything here is progressive: with no JavaScript or no WebGL,
// the page still shows the device photo and every number in full.
const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');

// ---------- 3D scenes (loaded after first paint) ----------
function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

if (webglOK()) {
  const heroCanvas = document.querySelector<HTMLCanvasElement>('.hero-canvas');
  const hero = document.querySelector<HTMLElement>('.hero');
  const tour = document.querySelector<HTMLElement>('.tour');
  const start = () => {
    if (heroCanvas && hero) {
      import('./hero3d').then(({ mountHero }) => {
        mountHero(heroCanvas, hero, reduced);
        hero.classList.add('has-3d');
      }).catch((e) => console.warn('3D hero unavailable', e));
    }
    if (tour) {
      const io = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        io.disconnect();
        import('./tour3d').then(({ mountTour }) => {
          mountTour(tour, tour.querySelector('.tour-canvas')!, tour.querySelector('.tour-labels')!, [...tour.querySelectorAll<HTMLElement>('.tour-step')], reduced);
          tour.classList.add('has-3d');
        }).catch((e) => console.warn('3D tour unavailable', e));
      }, { rootMargin: '600px' });
      io.observe(tour);
    }
  };
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
}

// ---------- reveal on scroll ----------
const revealSel = '.block .head, .card, .callout, .chart-card, .spec, .member, .road li, .headline, .liveview figure, .limits, .compare, .stat';
const revealEls = [...document.querySelectorAll<HTMLElement>(revealSel)];
revealEls.forEach((el) => {
  el.classList.add('reveal');
  const sibs = el.parentElement ? [...el.parentElement.children].filter((c) => c.matches(revealSel)) : [];
  el.style.setProperty('--d', `${Math.min(sibs.indexOf(el), 6) * 70}ms`);
});

// ---------- count-up numbers ----------
const countSel = '.stat .num, .callout .num, .headline .big, .chart-card .saving';
const fmt = (n: number, dec: number, grouped: boolean) =>
  grouped ? n.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : n.toFixed(dec);
function countUp(el: HTMLElement) {
  if (reduced || el.dataset.counted) return;
  el.dataset.counted = '1';
  const original = el.textContent || '';
  const parts = [...original.matchAll(/\d[\d,]*(?:\.\d+)?/g)];
  if (!parts.length) return;
  const nums = parts.map((m) => ({ v: parseFloat(m[0].replace(/,/g, '')), dec: (m[0].split('.')[1] || '').length, grouped: m[0].includes(',') }));
  const t0 = performance.now(), dur = 1100;
  const tick = (now: number) => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    let i = 0;
    el.textContent = original.replace(/\d[\d,]*(?:\.\d+)?/g, () => { const n = nums[i++]; return fmt(n.v * e, n.dec, n.grouped); });
    if (k < 1) requestAnimationFrame(tick); else el.textContent = original;
  };
  requestAnimationFrame(tick);
}

const io = new IntersectionObserver((entries) => {
  for (const en of entries) {
    if (!en.isIntersecting) continue;
    const el = en.target as HTMLElement;
    el.classList.add('in');
    el.querySelectorAll<HTMLElement>(countSel).forEach(countUp);
    if (el.matches(countSel)) countUp(el);
    io.unobserve(el);
  }
}, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
revealEls.forEach((el) => io.observe(el));

// ---------- scroll progress bar ----------
const bar = document.querySelector<HTMLElement>('.progress');
if (bar) {
  const upd = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? window.scrollY / h : 0})`;
  };
  window.addEventListener('scroll', upd, { passive: true });
  upd();
}
