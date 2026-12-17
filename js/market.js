// Turns price rows into what the service pages show, and keeps them in step with the sheet.
import { GUIDE, PRICES } from './prices.js';
import { endpoint } from './lead.js';

export const SERVICES = {
  interior: { title: 'Interior painting', photo: 'sv-interior', pos: '50% 45%', line: 'One room or the whole home, with furniture moved and covered.',
    ask: { kind: 'choice', label: 'Size of home', start: '2 BHK' } },
  exterior: { title: 'Exterior painting', photo: 'sv-exterior', pos: '50% 45%', line: 'Weatherproof coats for walls that take sun and monsoon every year.',
    ask: { kind: 'amount', label: 'Outside wall area', unit: 'sq ft', one: 'sq ft', start: 1500, min: 50, max: 100000, step: 50 } },
  waterproofing: { title: 'Waterproofing', photo: 'sv-waterproofing', pos: '50% 32%', line: 'Terraces, bathrooms and outside walls, sealed before the monsoon finds them.',
    ask: { kind: 'amount', label: 'Terrace area', unit: 'sq ft', one: 'sq ft', start: 800, min: 20, max: 100000, step: 20 } },
  'wood-metal': { title: 'Wood and metal finishes', photo: 'sv-wood-metal', pos: '50% 52%', line: 'Doors, windows, grilles and gates, sanded back and coated.',
    ask: { kind: 'amount', label: 'Area to finish', hint: 'A standard door, both sides, is about 42 sq ft.', unit: 'sq ft', one: 'sq ft', start: 42, min: 5, max: 20000, step: 1 } },
  paint: { title: 'Paint supply', photo: 'sv-paint', pos: '50% 62%', shop: true, line: 'A single tin for a touch-up or a bulk order for a site.' },
  tools: { title: 'Tools and sundries', photo: 'sv-tools', pos: '50% 78%', shop: true, line: 'Brushes, rollers, trays and tape to go with it.' },
};

// The four product groups, with the service name each one has in the sheet.
export const GROUPS = {
  interior: { label: 'Interior paint', sheet: 'Interior paint products', photo: 'sv-interior', pos: '50% 40%' },
  exterior: { label: 'Exterior paint', sheet: 'Exterior paint products', photo: 'sv-exterior', pos: '30% 50%' },
  wood: { label: 'Wood finish', sheet: 'Wood finish products', photo: 'sv-wood-metal', pos: '50% 45%' },
  waterproofing: { label: 'Waterproofing', sheet: 'Waterproofing products', photo: 'sv-waterproofing', pos: '50% 20%' },
};

const text = (v, max) => String(v ?? '').trim().slice(0, max);
const slugOf = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const price = v => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[₹,\s]/g, '')); return Number.isFinite(n) && n > 0 && n < 1e8 ? n : null; };
const link = v => { try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };

// A row somebody is halfway through typing is left out instead of breaking the page.
function read(rows) {
  const out = Object.fromEntries(Object.keys(SERVICES).map(k => [k, []]));
  rows.forEach(r => {
    const [service, by, name, details, size] = [0, 1, 2, 3, 4].map(i => text(r[i], i === 3 ? 240 : 90));
    const group = Object.keys(GROUPS).find(k => GROUPS[k].sheet.toLowerCase() === service.toLowerCase());
    const slug = group ? 'paint' : Object.keys(SERVICES).find(k => SERVICES[k].title.toLowerCase() === service.toLowerCase());
    let lo = price(r[5]), top = price(r[6]);
    if (!slug || (slug === 'paint' && (!group || !name)) || !by || !lo) return;
    const svc = SERVICES[slug], list = out[slug];
    // a product has one price, so its highest price can stay empty
    if (svc.shop) top = top && top > lo ? top : lo;
    const p = top ? [lo, top].sort((a, b) => a - b) : [lo];
    const base = { by, name, details, gst: text(r[7], 40), url: link(r[8]), checked: text(r[9], 20) };
    if (svc.ask?.kind === 'choice') {
      if (!size) return;
      const id = slugOf(`${by} ${name}`), same = list.find(x => x.id === id);
      same ? (same.price[size] = p) : list.push({ ...base, id, price: { [size]: p } });
    } else {
      const id = slugOf(`${by} ${name} ${svc.shop ? size : ''}`);
      if (!list.some(x => x.id === id)) list.push({ ...base, id, group, size, litres: +(/^([\d.]+)\s*l(itres?)?$/i.exec(size)?.[1] || 0), rate: p });
    }
  });
  return out;
}

function readGuide(rows) {
  return rows.map(r => ({ grade: text(r[0], 30), paint: text(r[1], 90), cost: [[2, 3], [4, 5]].flatMap(p => p.map(i => price(r[i])).sort((a, b) => a - b)) }))
    .filter(g => g.grade && g.cost.every(Boolean));
}

const KEY = 'oss-prices';
let live = null;
try { live = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage blocked */ }
const kept = endpoint && live ? live : {};
export let table = read(Array.isArray(kept.prices) ? kept.prices : PRICES);
export let guide = readGuide(Array.isArray(kept.guide) ? kept.guide : GUIDE);

// Asks the sheet for its prices on load and each time the visitor comes back to the page.
export function watchPrices(change) {
  if (!endpoint) return;
  let busy = false, was = JSON.stringify(live);
  const pull = async () => {
    if (busy || document.hidden) return;
    busy = true;
    try {
      const r = await fetch(`${endpoint}?prices=1&t=${Date.now()}`, { signal: AbortSignal.timeout?.(20000) });
      const j = await r.json(), now = JSON.stringify({ prices: j.prices, guide: j.guide });
      if (!j.ok || !Array.isArray(j.prices) || now === was) return;
      was = now; table = read(j.prices);
      if (Array.isArray(j.guide)) guide = readGuide(j.guide);
      try { localStorage.setItem(KEY, now); } catch { /* storage blocked */ }
      change();
    } catch { /* keep the prices already on screen */ } finally { busy = false; }
  };
  pull();
  document.addEventListener('visibilitychange', pull);
  setInterval(pull, 60000);
}
