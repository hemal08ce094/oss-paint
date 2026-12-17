// One page for all six services: service.html?s=interior
import { on, savedColour, setColour } from './state.js';
import { CHECKED, SERVICES, money } from './market.js';
import { add, items, remove } from './cart.js';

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
  $('#cmp').hidden = true; $('#object').hidden = true;
}

function start() {
  document.title = `${svc.title} prices | OSS`;
  $('#title').textContent = svc.title; $('#line').textContent = svc.line;
  $('#cmpTitle').textContent = svc.shop ? 'What shops charge' : 'What others charge';
  $('#note').textContent = `Sample prices in AED, published by each company on its own website and read on ${CHECKED}. They can change. OSS is not connected to these companies. Add one to your cart and OSS will contact you with its own price.`;
  const canvas = $('#object'); canvas.dataset.object = svc.object;
  import('./objects.js').then(m => m.drawObjects([canvas])).catch(() => { canvas.hidden = true; });

  let pick = svc.ask?.start;
  if (svc.ask) ask(v => { pick = v; draw(); });


  const low = r => (r.price ? r.price[pick] : r.rate)[0];
  const rows = (svc.shop ? svc.rows : [...svc.rows].sort((a, b) => low(a) - low(b))).map(r => {
    const li = document.createElement('li'); li.className = 'cmp-row';
    li.innerHTML = '<div><h3></h3><p></p><a target="_blank" rel="noopener nofollow"></a></div><div class="cmp-price"><div class="cmp-bar" aria-hidden="true"><i></i></div><strong></strong><small></small></div><button class="btn btn-ink" type="button"></button>';
    // different products on one scale would say nothing, so shops get no bar
    if (svc.shop) li.querySelector('.cmp-bar').remove();
    li.querySelector('h3').textContent = r.name || r.by;
    li.querySelector('p').textContent = r.name ? `${r.use ? r.use + '. ' : ''}${r.size}, sold by ${r.by}.` : r.note;
    const a = li.querySelector('a');
    a.href = r.url; a.textContent = `See it on ${new URL(r.url).hostname.replace('www.', '')}`;
    a.setAttribute('aria-label', `${a.textContent}, opens in a new tab`);
    li.querySelector('button').addEventListener('click', () => toggle(r));
    $('#rows').append(li);
    return [r, li];
  });

  const key = r => (svc.shop ? `${slug}/${r.id}` : slug);
  const inCart = r => items().find(i => i.key === key(r) && i.row === r.id);
  const price = r => (svc.ask?.kind === 'choice' ? r.price[pick] : svc.ask ? r.rate.map(p => p * pick) : r.rate);
  const detail = r => {
    if (svc.shop) return r.size;
    if (svc.ask.kind === 'choice') return svc.ask.options.find(o => o[0] === pick)[1];
    return `${pick.toLocaleString('en')} ${pick === 1 ? svc.ask.one : svc.ask.unit}`;
  };
  const item = r => ({ key: key(r), row: r.id, title: svc.title, name: r.name || '', by: r.by, detail: detail(r), price: price(r), shop: !!svc.shop });

  function toggle(r) {
    const had = items().find(i => i.key === key(r));
    if (inCart(r)) { remove(key(r)); $('#status').textContent = `${r.name || r.by} removed from your cart.`; return; }
    add(item(r));
    $('#status').textContent = had && had.row !== r.id ? `Changed from ${had.by} to ${r.by} in your cart.` : `${r.name || r.by} is in your cart.`;
  }

  function draw() {
    const most = Math.max(...svc.rows.map(r => { const p = price(r); return p[1] ?? p[0]; }));
    rows.forEach(([r, li]) => {
      const p = price(r), bar = li.querySelector('i'), b = li.querySelector('button'), added = inCart(r);
      bar?.style.setProperty('--a', `${(p[0] / most) * 97}%`);
      bar?.style.setProperty('--b', `${p[1] == null ? 100 : (p[1] / most) * 100}%`);
      bar?.parentNode.classList.toggle('is-open', p[1] == null);
      li.querySelector('strong').textContent = money(p);
      li.querySelector('small').textContent = (svc.ask?.kind === 'amount' ? `${money(r.rate)} per ${svc.ask.one}. ` : r.litres ? `AED ${(r.rate[0] / r.litres).toFixed(2)} per litre. ` : '') + r.vat;
      li.classList.toggle('is-in', !!added);
      b.textContent = added ? 'Remove from cart' : 'Add to cart';
      b.setAttribute('aria-label', `${b.textContent}: ${r.name || r.by}`);
    });
  }
  on('cart', draw);
  draw();

  function ask(change) {
    const q = svc.ask, form = $('#ask');
    form.addEventListener('submit', e => e.preventDefault());
    // a changed size also updates the matching item in the cart
    const moved = v => { change(v); const r = svc.rows.find(inCart); if (r) add(item(r)); };
    if (q.kind === 'choice') {
      form.innerHTML = '<fieldset class="cmp-ask"><legend></legend><div class="options"></div></fieldset>';
      form.querySelector('legend').textContent = q.label;
      q.options.forEach(([v, t]) => {
        const l = document.createElement('label'); l.innerHTML = '<input type="radio" name="pick"><span></span>';
        const i = l.querySelector('input'); i.value = v; i.checked = v === q.start; l.querySelector('span').textContent = t;
        i.addEventListener('change', () => moved(v));
        form.querySelector('.options').append(l);
      });
    } else {
      form.innerHTML = '<div class="cmp-ask"><label class="amount" for="amount"></label><div class="amount-in"><input id="amount" type="number" inputmode="numeric" aria-describedby="amountErr"><span></span></div><p class="err" id="amountErr" role="alert"></p></div>';
      form.querySelector('label').textContent = q.label; form.querySelector('span').textContent = q.unit;
      const i = form.querySelector('input'); Object.assign(i, { min: q.min, max: q.max, step: q.step, value: q.start });
      i.addEventListener('input', () => {
        const v = Math.round(+i.value), ok = v >= q.min && v <= q.max;
        $('#amountErr').textContent = ok ? '' : `Enter a number from ${q.min} to ${q.max.toLocaleString('en')}.`;
        ok ? i.removeAttribute('aria-invalid') : i.setAttribute('aria-invalid', 'true');
        if (ok) change(v);
      });
      i.addEventListener('change', () => { if (!i.hasAttribute('aria-invalid')) moved(Math.round(+i.value)); });
    }
  }
}
