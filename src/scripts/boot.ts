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

// ---------- chart bars grow when they come into view ----------
const charts = [...document.querySelectorAll<HTMLElement>('.chart-card')];
const io = new IntersectionObserver((entries) => {
  for (const en of entries) {
    if (!en.isIntersecting) continue;
    en.target.classList.add('in');
    io.unobserve(en.target);
  }
}, { threshold: 0.3 });
charts.forEach((el) => io.observe(el));
