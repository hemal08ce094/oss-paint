// The two photographs a visitor can paint. Each paintable part is one image:
// the wall's own light and shadow in grey, its outline in the alpha channel.
// The chosen colour is multiplied with that grey, so shadows stay where the photo has them.
import { PARTS, emit, on, paintPart, state } from './state.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 760px)').matches ? '-m' : '';
const url = p => `img/${p.scene}-${p.id}${small}.webp`;
const reach = new Map();   // part id -> small alpha map, to tell which wall was tapped

async function load(p) {
  const img = new Image(); img.src = url(p);
  await img.decode();
  const w = 300, h = Math.round(w * img.naturalHeight / img.naturalWidth);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  let sx = 0, sy = 0, n = 0;
  const at = new Uint8Array(w * h);
  for (let i = 0; i < at.length; i++) if (d[i * 4 + 3] > 110) { at[i] = 1; sx += i % w; sy += (i / w) | 0; n++; }
  reach.set(p.id, { w, h, at, mid: [sx / n / w, sy / n / h] });
}
function partAt(scene, x, y) {
  let best = null, near = 64;
  PARTS.filter(p => p.scene === scene && reach.has(p.id)).forEach(p => {
    const m = reach.get(p.id), cx = Math.round(x * m.w), cy = Math.round(y * m.h);
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
      const q = i * i + j * j;
      if (q < near && m.at[(cy + j) * m.w + cx + i]) { near = q; best = p.id; }
    }
  });
  return best;
}

// The middle of the part of a wall that is in view, clear of the menu, the title and the controls.
function middle(id, pic) {
  const m = reach.get(id), r = pic.getBoundingClientRect(), b = pic.parentElement.getBoundingClientRect();
  const mark = pic.parentElement.querySelector('.hero-mark')?.getBoundingClientRect(), tall = innerHeight >= innerWidth;
  const open = (x, y) => {
    const px = r.left + x / m.w * r.width, py = r.top + y / m.h * r.height;
    if (px < b.left + 24 || px > b.right - 24 || py < b.top + 80 || py > b.bottom - (tall ? 262 : 30)) return false;
    if (!tall && py > b.bottom - 270 && (px < b.left + 290 || px > b.right - 430)) return false;
    return !(mark && px < mark.right + 20 && py < mark.bottom + 20);
  };
  let sx = 0, sy = 0; const ok = [];
  for (let y = 0; y < m.h; y += 2) for (let x = 0; x < m.w; x += 2) if (m.at[y * m.w + x] && open(x, y)) { ok.push([x, y]); sx += x; sy += y; }
  if (!ok.length) return null;
  sx /= ok.length; sy /= ok.length;
  // the average can fall in a window, so take the closest spot that has wall all round it
  const solid = ([x, y]) => [[-5, 0], [5, 0], [0, -5], [0, 5]].every(([i, j]) => m.at[(y + j) * m.w + x + i]);
  const from = ok.filter(solid), best = (from.length ? from : ok).reduce((p, q) => ((q[0] - sx) ** 2 + (q[1] - sy) ** 2 < (p[0] - sx) ** 2 + (p[1] - sy) ** 2 ? q : p));
  return [best[0] / m.w, best[1] / m.h];
}

export function startScenes() {
  const pics = new Map([...document.querySelectorAll('[data-pic]')].map(el => [el.dataset.pic, el]));
  const ready = PARTS.map(load);

  pics.forEach((pic, scene) => {
    const find = e => { const r = pic.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    const box = pic.parentElement;
    box.addEventListener('click', e => { const o = find(e), id = partAt(scene, ...o); if (id) paintPart(id, state.colour, o); });
    if (matchMedia('(hover: hover)').matches) box.addEventListener('pointermove', e => { box.style.cursor = partAt(scene, ...find(e)) ? 'pointer' : ''; });
  });

  const spots = new Map();
  const spot = () => PARTS.forEach(p => {
    const pic = pics.get(p.scene), at = reach.has(p.id) && middle(p.id, pic);
    let s = spots.get(p.id);
    if (!at) { s?.remove(); spots.delete(p.id); return; }
    if (!s) { s = document.createElement('span'); s.className = 'spot'; spots.set(p.id, s); pic.parentElement.append(s); }
    const r = pic.getBoundingClientRect(), b = pic.parentElement.getBoundingClientRect();
    s.style.left = `${r.left - b.left + at[0] * r.width}px`; s.style.top = `${r.top - b.top + at[1] * r.height}px`;
    s.classList.toggle('is-off', !!pic.querySelector(`[data-coat="${p.id}"]`));
  });
  // wait for the opening movement, so the dots land where the walls end up
  Promise.allSettled(ready).then(() => setTimeout(spot, REDUCED ? 0 : 1900));
  let later; addEventListener('resize', () => { clearTimeout(later); later = setTimeout(spot, 250); });

  on('paint', async ({ id, colour, origin, demo }) => {
    spots.get(id)?.classList.add('is-off');
    if (!demo && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(12);
    const p = PARTS.find(q => q.id === id), pic = pics.get(p.scene);
    await ready[PARTS.indexOf(p)].catch(() => {});
    const coat = document.createElement('span');
    coat.className = 'coat'; coat.dataset.coat = id;
    coat.style.setProperty('--m', `url("${new URL(url(p), document.baseURI)}")`);
    coat.style.backgroundColor = colour.hex;
    const old = pic.querySelectorAll(`[data-coat="${id}"]`);
    pic.append(coat);
    const [x, y] = origin || (reach.has(id) && middle(id, pic)) || reach.get(id)?.mid || [.5, .5], at = `at ${x * 100}% ${y * 100}%`;
    const done = () => old.forEach(o => o.remove());
    if (REDUCED) return done();
    coat.animate([{ clipPath: `circle(0% ${at})` }, { clipPath: `circle(85% ${at})` }], { duration: 1500, easing: 'cubic-bezier(.35,.1,.3,1)' }).finished.then(done, done);
    const wet = document.createElement('span'); wet.className = 'wet';
    wet.style.cssText = `--m:${coat.style.getPropertyValue('--m')};--x:${x * 100}%;--y:${y * 100}%`; pic.append(wet);
    // 85% of a clip circle is measured against the diagonal over root two
    const far = .85 * Math.hypot(pic.offsetWidth, pic.offsetHeight) / Math.SQRT2;
    wet.animate([{ '--r': '0px' }, { '--r': `${far}px` }], { duration: 1500, easing: 'cubic-bezier(.35,.1,.3,1)' }).finished.then(() => wet.remove(), () => wet.remove());
  });
  on('reset', () => spots.forEach(s => s.classList.remove('is-off')));
  on('reset', () => document.querySelectorAll('.coat').forEach(c => {
    if (REDUCED) return c.remove();
    c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }).finished.then(() => c.remove(), () => c.remove());
  }));

  // One wall paints itself the first time each photo is seen, so the page explains itself.
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    const p = PARTS.find(q => q.scene === e.target.firstElementChild.dataset.pic && q.lead);
    setTimeout(() => { if (!state.painted[p.id] && !document.querySelector(`[data-coat="${p.id}"]`)) emit('paint', { id: p.id, colour: state.colour, demo: true }); }, REDUCED ? 0 : 900);
  }), { threshold: .35 });
  pics.forEach(p => seen.observe(p.parentElement));
}
