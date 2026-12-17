// One page for all six services: service.html?s=interior
import { on, savedColour, setColour } from './state.js';
import { SERVICES, table, watchPrices } from './market.js';
import { money, num } from './money.js';
import { shelf } from './products.js';
import { add, items, refresh, remove } from './cart.js';

const $ = s => document.querySelector(s);
const slug = new URLSearchParams(location.search).get('s'), svc = Object.hasOwn(SERVICES, slug) ? SERVICES[slug] : null;
setColour(savedColour());

Object.entries(SERVICES).filter(([k]) => k !== slug).forEach(([k, s]) => {
  const li = document.createElement('li'), a = document.createElement('a');
  a.href = `service.html?s=${k}`; a.textContent = s.title; li.append(a); $('#more').append(li);
});

if (svc) start();
else {
  $('#title').textContent = 'That page is not here';
  $('#line').textContent = 'Pick one of our services below.';
  $('#cmp').hidden = $('#products').hidden = $('#photo').hidden = true;
}

function start() {
  document.title = `${svc.title} prices | OSS`;
  $('#title').textContent = svc.title; $('#line').textContent = svc.line;
  $('#cmpTitle').textContent = svc.shop ? 'What shops charge' : 'What others charge';
  const img = $('#photo');
  img.srcset = `img/${svc.photo}-m.webp 900w, img/${svc.photo}.webp 1800w`; img.src = `img/${svc.photo}.webp`; img.style.objectPosition = svc.pos;

  const own = { interior: 'interior', exterior: 'exterior', waterproofing: 'waterproofing', 'wood-metal': 'wood' }[slug];
  $('#products').hidden = slug === 'tools';
  const products = slug === 'tools' ? () => {} : shelf($('#shelf'), own);
  $('#jump').hidden = !own;
  if (own) $('#productsTitle').textContent = { interior: 'Interior paint products', exterior: 'Exterior paint products', wood: 'Wood finish products', waterproofing: 'Waterproofing products' }[own];
  if (slug === 'paint') { $('#cmp').hidden = true; watchPrices(products); return; }

  const q = svc.ask;
  let pick = q?.start, rows = [];
  const all = () => table[slug];
  const price = r => (q?.kind === 'choice' ? r.price[pick] : q ? r.rate.map(p => p * pick) : r.rate);
  const key = r => (svc.shop ? `${slug}/${r.id}` : slug);
  const inCart = r => items().find(i => i.key === key(r) && i.row === r.id);
  const detail = r => (svc.shop ? r.size : q.kind === 'choice' ? pick : `${num(pick)} ${q.unit}`);
  const item = r => ({ key: key(r), row: r.id, title: svc.title, name: r.name, by: r.by, detail: detail(r), price: price(r), shop: !!svc.shop });
  const label = r => (svc.shop ? r.name || r.by : `${r.by}, ${r.name || svc.title}`);

  function toggle(r) {
    const had = items().find(i => i.key === key(r));
    if (inCart(r)) { remove(key(r)); $('#status').textContent = `${label(r)} removed from your cart.`; return; }
    add(item(r));
    $('#status').textContent = had && had.row !== r.id ? `Changed to ${label(r)} in your cart.` : `${label(r)} is in your cart.`;
  }

  // Builds the list again when the prices, the size of home or the sheet change.
  function build() {
    const focus = document.activeElement?.closest?.('.cmp-row')?.dataset.id, box = $('#rows');
    const list = all().filter(r => price(r));
    if (!svc.shop) list.sort((a, b) => price(a)[0] - price(b)[0]);
    box.textContent = '';
    rows = list.map(r => {
      const li = document.createElement('li'); li.className = 'cmp-row'; li.dataset.id = r.id;
      li.innerHTML = '<div><h3></h3><p></p><a target="_blank" rel="noopener nofollow"></a></div><div class="cmp-price"><div class="cmp-bar" aria-hidden="true"><i></i></div><strong></strong><small></small></div><button class="btn btn-ink" type="button"></button>';
      // different products on one scale would say nothing, so shops get no bar
      if (svc.shop) li.querySelector('.cmp-bar').remove();
      li.querySelector('h3').textContent = svc.shop ? r.name || r.by : r.by;
      const bits = svc.shop ? [r.details, [r.size, `sold by ${r.by}`].filter(Boolean).join(', ')] : [r.name, r.details];
      li.querySelector('p').textContent = bits.filter(Boolean).map(t => t.replace(/\.$/, '') + '.').join(' ');
      const a = li.querySelector('a');
      if (r.url) {
        a.href = r.url; a.textContent = `See it on ${new URL(r.url).hostname.replace('www.', '')}`;
        a.setAttribute('aria-label', `${a.textContent}, opens in a new tab`);
      } else a.remove();
      li.querySelector('button').addEventListener('click', () => toggle(r));
      box.append(li);
      return [r, li];
    });
    $('#none').hidden = rows.length > 0; $('#note').hidden = !rows.length;
    if (focus) box.querySelector(`[data-id="${CSS.escape(focus)}"] button`)?.focus({ preventScroll: true });
    draw();
  }
  function draw() {
    const most = Math.max(...rows.map(([r]) => { const p = price(r); return p[1] ?? p[0]; }));
    rows.forEach(([r, li]) => {
      const p = price(r), bar = li.querySelector('i'), b = li.querySelector('button'), added = !!inCart(r);
      bar?.style.setProperty('--a', `${(p[0] / most) * 97}%`);
      bar?.style.setProperty('--b', `${p[1] == null ? 100 : (p[1] / most) * 100}%`);
      bar?.parentNode.classList.toggle('is-open', p[1] == null);
      li.querySelector('strong').textContent = money(p);
      const each = q?.kind === 'amount' ? `${money(r.rate)} per ${q.one}` : r.litres ? `₹${num(Math.round(r.rate[0] / r.litres))} per litre` : '';
      li.querySelector('small').textContent = [each, r.gst, r.checked && `Read ${r.checked}`].filter(Boolean).join('. ') + '.';
      li.classList.toggle('is-in', added);
      b.textContent = added ? 'Remove from cart' : 'Add to cart';
      b.setAttribute('aria-label', `${b.textContent}: ${label(r)}`);
    });
  }
  // The cart follows a new size, or a price that was changed in the sheet.
  const follow = () => {
    all().forEach(r => { const i = price(r) && inCart(r); if (i && (i.detail !== detail(r) || String(i.price) !== String(price(r)))) refresh(item(r)); });
  };

  const sizes = () => [...new Set(all().flatMap(r => Object.keys(r.price)))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  function options() {
    const form = $('#ask'), list = sizes();
    if (!list.includes(pick)) pick = list.includes(q.start) ? q.start : list[0];
    form.innerHTML = '<fieldset class="cmp-ask"><legend></legend><div class="options"></div></fieldset>';
    form.querySelector('legend').textContent = q.label;
    list.forEach(v => {
      const l = document.createElement('label'); l.innerHTML = '<input type="radio" name="pick"><span></span>';
      const i = l.querySelector('input'); i.value = v; i.checked = v === pick; l.querySelector('span').textContent = v;
      i.addEventListener('change', () => { pick = v; build(); follow(); });
      form.querySelector('.options').append(l);
    });
    form.hidden = !list.length;
  }
  if (q) {
    const form = $('#ask');
    form.addEventListener('submit', e => e.preventDefault());
    const had = items().find(i => i.key === slug);
    if (q.kind === 'choice') { if (had) pick = had.detail; options(); }
    else {
      const saved = had && parseInt(had.detail.replace(/\D/g, ''), 10);
      if (saved >= q.min && saved <= q.max) pick = saved;
      form.innerHTML = '<div class="cmp-ask"><label class="amount" for="amount"></label><div class="amount-in"><input id="amount" type="number" inputmode="numeric" aria-describedby="amountHint amountErr"><span></span></div><p class="amount-hint" id="amountHint"></p><p class="err" id="amountErr" role="alert"></p></div>';
      form.querySelector('label').textContent = q.label; form.querySelector('span').textContent = q.unit; $('#amountHint').textContent = q.hint || '';
      const i = form.querySelector('input'); Object.assign(i, { min: q.min, max: q.max, step: 1, value: pick });
      i.addEventListener('input', () => {
        const v = Math.round(+i.value), ok = v >= q.min && v <= q.max;
        $('#amountErr').textContent = ok ? '' : `Enter a number from ${q.min} to ${num(q.max)}.`;
        ok ? i.removeAttribute('aria-invalid') : i.setAttribute('aria-invalid', 'true');
        if (ok) { pick = v; draw(); }
      });
      i.addEventListener('change', () => { if (!i.hasAttribute('aria-invalid')) follow(); });
    }
  }
  on('cart', draw);
  build();
  watchPrices(() => { if (q?.kind === 'choice') options(); build(); follow(); products(); });
}
