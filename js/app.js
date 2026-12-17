// Works without the 3D or motion libraries: colours, menu, calculator, quote form.
import { COLOURS, PARTS, contrast, on, paintPart, resetHouse, setColour, state } from './state.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------------------------------------------------------------- colours */
const chips = $('#chips');
COLOURS.forEach((c, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.style.setProperty('--c', c.hex);
  b.setAttribute('role', 'radio'); b.setAttribute('aria-label', c.name);
  b.addEventListener('click', () => setColour(c));
  b.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const n = (i + d + COLOURS.length) % COLOURS.length;
    setColour(COLOURS[n]); chips.children[n].focus();
  });
  chips.append(b);
});
on('colour', c => {
  $('#colourName').textContent = c.name;
  $('meta[name="theme-color"]').content = c.back;
  [...chips.children].forEach((b, i) => {
    const sel = COLOURS[i] === c;
    b.setAttribute('aria-checked', sel); b.tabIndex = sel ? 0 : -1;
  });
});

const parts = $('#parts');
PARTS.forEach(p => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = p.name; b.dataset.part = p.id;
  b.setAttribute('aria-label', `Paint ${p.name.toLowerCase()}`);
  b.addEventListener('click', () => paintPart(p.id));
  parts.append(b);
});
const strip = document.createElement('button');
strip.type = 'button'; strip.textContent = 'Back to white'; strip.hidden = true;
strip.addEventListener('click', () => { resetHouse(); $('#trayHint').textContent = 'Tap a wall to paint it'; });
parts.append(strip);

on('paint', ({ id, colour, demo }) => {
  if (demo) return;
  strip.hidden = false;
  $('#trayHint').textContent = `on ${PARTS.find(p => p.id === id).name.toLowerCase()}`;
  const b = $(`[data-part="${id}"]`); b.style.setProperty('--c', colour.hex); b.classList.add('is-painted');
  drawJob();
});
on('reset', () => {
  strip.hidden = true;
  $$('[data-part]').forEach(b => b.classList.remove('is-painted'));
  drawJob();
});

/* ------------------------------------------------------------------- menu */
const menu = $('#menu'), menuBtn = $('#menuBtn');
function toggleMenu(open) {
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? 'Close' : 'Menu';
  document.body.classList.toggle('is-locked', open);
  $('#main').inert = open;
  window.lenis?.[open ? 'stop' : 'start']();
  if (open) $('a', menu).focus();
}
menuBtn.addEventListener('click', () => toggleMenu(menu.hidden));
menu.addEventListener('click', e => { if (e.target.closest('a')) toggleMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { toggleMenu(false); menuBtn.focus(); } });
matchMedia('(min-width: 961px)').addEventListener('change', e => { if (e.matches && !menu.hidden) toggleMenu(false); });

/* ------------------------------------------------------------- calculator */
const FT = .3048, COVER = 10, DOOR = 1.9, WINDOW = 1.5, PACKS = [20, 10, 4, 1];
const RANGE = { ft: { L: [6, 50, 14], W: [6, 50, 12], H: [7, 16, 10], step: 1 }, m: { L: [2, 15, 4.3], W: [2, 15, 3.7], H: [2.1, 5, 3], step: .1 } };
const counts = { coats: 2, doors: 1, windows: 1 };
let unit = 'ft';

const steppers = $('#steppers');
[['coats', 'Coats', 1, 4], ['doors', 'Doors', 0, 12], ['windows', 'Windows', 0, 20]].forEach(([id, label, min, max]) => {
  const d = document.createElement('div');
  d.className = 'stepper'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', label);
  d.innerHTML = `<span>${label}</span><button type="button" aria-label="Fewer ${label.toLowerCase()}">&minus;</button><output aria-live="polite"></output><button type="button" aria-label="More ${label.toLowerCase()}">+</button>`;
  const [minus, plus] = $$('button', d), out = $('output', d);
  const show = () => { out.textContent = counts[id]; minus.disabled = counts[id] <= min; plus.disabled = counts[id] >= max; };
  minus.onclick = () => { counts[id]--; show(); calculate(); };
  plus.onclick = () => { counts[id]++; show(); calculate(); };
  show(); steppers.append(d);
});

function setUnit(u, convert) {
  ['L', 'W', 'H'].forEach(k => {
    const r = $('#r' + k), [min, max, def] = RANGE[u][k];
    let v = convert ? (u === 'm' ? r.value * FT : r.value / FT) : def;
    Object.assign(r, { min, max, step: RANGE[u].step });
    r.value = v;
  });
  unit = u; calculate();
}
function packs(litres) {
  let left = Math.ceil(litres - 1e-9); const out = [];
  PACKS.forEach((p, i) => {
    let n = Math.floor(left / p); left -= n * p;
    // three or more 1 litre tins cost more shelf than one 4 litre tin
    if (p === 4 && left >= 3) { n++; left = 0; }
    if (p === 10 && left > 8) { n++; left = 0; }
    if (n) out.push([p, n]);
  });
  return out;
}
function calculate() {
  const v = k => { const n = +$('#r' + k).value; $('#o' + k).textContent = `${unit === 'm' ? n.toFixed(1) : n} ${unit}`; return unit === 'ft' ? n * FT : n; };
  const L = v('L'), W = v('W'), H = v('H');
  let area = Math.max(0, 2 * (L + W) * H - counts.doors * DOOR - counts.windows * WINDOW);
  if ($('#ceiling').checked) area += L * W;
  const litres = Math.max(1, Math.ceil((area * counts.coats) / COVER * 2) / 2);
  const mix = packs(litres);
  $('#litres').textContent = litres;
  $('#mix').textContent = 'Buy ' + mix.map(([p, n]) => `${n} × ${p} L`).join(' + ') + ` for ${Math.round(unit === 'ft' ? area / FT / FT : area)} sq ${unit} in ${counts.coats} ${counts.coats === 1 ? 'coat' : 'coats'}`;
  const tins = $('#tins'); tins.textContent = '';
  const all = mix.flatMap(([p, n]) => Array(n).fill(p));
  all.slice(0, 7).forEach(p => {
    const t = document.createElement('span'); t.className = 'tin'; t.dataset.l = p;
    t.innerHTML = `<i></i><b>${p} L</b>`; tins.append(t);
  });
  if (all.length > 7) { const m = document.createElement('span'); m.className = 'tin-more'; m.textContent = `+${all.length - 7} more`; tins.append(m); }
  calculate.last = { litres, mix: mix.map(([p, n]) => `${n}x${p}L`).join(' + '), text: `${litres} L, ${counts.coats} ${counts.coats === 1 ? 'coat' : 'coats'}, room ${$('#oL').textContent} x ${$('#oW').textContent} x ${$('#oH').textContent}${$('#ceiling').checked ? ', with ceiling' : ''}` };
  $('#useEstimate').textContent = 'Add this to my quote';
}
$$('input[type=range]').forEach(r => r.addEventListener('input', calculate));
$$('[name=unit]').forEach(r => r.addEventListener('change', () => setUnit(r.value, true)));
$('#ceiling').addEventListener('change', calculate);
$('#useEstimate').addEventListener('click', () => { state.estimate = calculate.last; drawJob(); goTo('#quote'); });
setUnit('ft');

const goTo = sel => (window.lenis ? window.lenis.scrollTo(sel, { duration: 1.3, offset: -76 }) : $(sel).scrollIntoView());

/* ------------------------------------------------------- what we carry over */
function drawJob() {
  const ul = $('#jobList'); ul.textContent = '';
  const row = (label, hex, remove) => {
    const li = document.createElement('li');
    if (hex) { const s = document.createElement('i'); s.style.background = hex; li.append(s); }
    const t = document.createElement('span'); t.textContent = label; li.append(t);
    if (remove) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Remove';
      b.setAttribute('aria-label', `Remove ${label}`); b.onclick = remove; li.append(b);
    }
    ul.append(li);
  };
  const painted = Object.entries(state.painted);
  painted.forEach(([id, c]) => row(`${c.name}, ${PARTS.find(p => p.id === id).name.toLowerCase()}`, c.hex));
  if (state.estimate) row(state.estimate.text, null, () => { state.estimate = null; drawJob(); });
  if (!painted.length && !state.estimate) row('Paint the house or use the calculator and it shows up here.');
}

/* ------------------------------------------------------------------- form */
const NEEDS = {
  home: ['Interior painting', 'Exterior painting', 'Waterproofing', 'Wood or metal finish', 'Help choosing colours'],
  business: ['Contract painting', 'Bulk paint supply', 'Waterproofing', 'Repeat maintenance', 'Site survey'],
  direct: ['Interior paint', 'Exterior paint', 'Primer or putty', 'Wood or metal finish', 'Brushes and tools'],
};
const SIZES = {
  home: ['Not sure yet', 'One room', 'A few rooms', 'Whole home', 'Outside only'],
  business: ['Not sure yet', 'One unit or shop', 'One floor', 'Whole building', 'Several sites'],
  direct: ['Not sure yet', 'Under 5 litres', '5 to 20 litres', 'More than 20 litres'],
};
const TYPE = { home: 'B2C', business: 'B2B', direct: 'D2C' };
const form = $('#lead'), fields = form.elements, steps = $$('.step'), next = $('#next'), back = $('#back');
const endpoint = (window.OSS_CONFIG?.leadEndpoint || '').trim();
const opened = Date.now();
let at = 1, sending = false, leadId = newId();

function newId() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return 'OSS-' + [...crypto.getRandomValues(new Uint8Array(7))].map(n => abc[n % abc.length]).join('');
}
$('#notOpen').hidden = !!endpoint;

function chooseSegment(seg) {
  fields.segment.value = seg;
  const box = $('#needs'); box.textContent = '';
  NEEDS[seg].forEach(n => {
    const l = document.createElement('label');
    l.innerHTML = '<input type="checkbox" name="needs"><span></span>';
    $('input', l).value = n; $('span', l).textContent = n; box.append(l);
  });
  $('#size').replaceChildren(...SIZES[seg].map(s => new Option(s)));
  $('#companyField').hidden = seg !== 'business';
  err('segment');
}
$$('[name=segment]').forEach(r => r.addEventListener('change', () => chooseSegment(r.value)));
$$('[data-segment]').forEach(b => b.addEventListener('click', () => {
  if (!form.hidden) { chooseSegment(b.dataset.segment); show(2, false); }
  goTo('#quote');
}));

function show(n, focus = true) {
  at = n;
  steps.forEach(s => { s.hidden = +s.dataset.step !== n; });
  $('#progress').textContent = `Step ${n} of 3`;
  $('#bar').style.transform = `scaleX(${n / 3})`;
  back.hidden = n === 1;
  next.textContent = n === 3 ? 'Send my request' : 'Next';
  next.disabled = n === 3 && !endpoint;
  $('#sendError').hidden = true;
  if (focus) $('input:checked, input, select', steps[n - 1])?.focus({ preventScroll: true });
}
function err(name, msg = '') {
  $('#err-' + name).textContent = msg;
  const f = fields[name];
  if (f && f.setAttribute) msg ? f.setAttribute('aria-invalid', 'true') : f.removeAttribute('aria-invalid');
  return !msg;
}
const CHECK = {
  1: () => [['segment', fields.segment.value ? '' : 'Pick one to carry on.']],
  2: () => [['needs', $$('[name=needs]:checked').length ? '' : 'Pick at least one.']],
  3: () => {
    const digits = fields.phone.value.replace(/\D/g, '').length, mail = fields.email.value.trim();
    return [
      ['name', fields.name.value.trim().length > 1 ? '' : 'Add your name.'],
      ['phone', digits >= 7 && digits <= 15 && /^[\d\s()+.-]+$/.test(fields.phone.value.trim()) ? '' : 'Add a phone number we can call, for example +44 20 7946 0000.'],
      ['city', fields.city.value.trim().length > 1 ? '' : 'Add your city or area.'],
      ['email', !mail || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail) ? '' : 'That email address looks incomplete.'],
      ['consent', fields.consent.checked ? '' : 'Tick this so we can contact you.'],
    ];
  },
};

function valid(n) {
  const bad = CHECK[n]().filter(([k, m]) => !err(k, m));
  if (bad.length) { const f = fields[bad[0][0]]; (f?.focus ? f : f?.[0])?.focus(); }
  return !bad.length;
}
form.addEventListener('input', e => { const n = e.target.name; if (n && $('#err-' + n)?.textContent) err(n); });
back.addEventListener('click', () => show(at - 1));

function payload() {
  const val = n => fields[n].value.trim();
  const q = new URLSearchParams(location.search);
  return {
    id: leadId, type: TYPE[fields.segment.value],
    name: val('name'), phone: val('phone'), email: val('email'), company: fields.segment.value === 'business' ? val('company') : '', city: val('city'),
    needs: $$('[name=needs]:checked').map(i => i.value).join(', '), size: val('size'), when: val('when'), message: val('message'),
    colours: Object.entries(state.painted).map(([id, c]) => `${PARTS.find(p => p.id === id).name}: ${c.name} ${c.hex}`).join('; '),
    estimate: state.estimate ? `${state.estimate.text} (${state.estimate.mix})` : '',
    consent: fields.consent.checked,
    source: q.get('utm_source') || (document.referrer ? new URL(document.referrer).hostname : 'direct'),
    website: val('website'), seconds: Math.round((Date.now() - opened) / 1000),
  };
}
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (sending || !valid(at)) return;
  if (at < 3) return show(at + 1);
  if (!endpoint) return;
  const fail = m => { $('#sendError').textContent = m; $('#sendError').hidden = false; };
  if (!navigator.onLine) return fail('You are offline. Your answers are still here, so send again once you are connected.');
  sending = true; next.disabled = back.disabled = true; next.textContent = 'Sending'; form.setAttribute('aria-busy', 'true');
  $('#sendError').hidden = true;
  try {
    const stop = AbortSignal.timeout ? AbortSignal.timeout(25000) : undefined;
    // text/plain keeps this a simple request; Apps Script cannot answer a CORS preflight
    const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload()), signal: stop });
    const j = await r.json();
    if (!r.ok || !j.ok) throw new Error(j.error || 'rejected');
    $('#doneText').textContent = `Your request is in, under reference ${leadId}. We will call or email you about the quote.`;
    form.hidden = true; $('#done').hidden = false; $('#done').focus({ preventScroll: true });
    leadId = newId();
  } catch {
    // the same id is sent on a retry, so the sheet never gets the lead twice
    fail('That did not go through. Your answers are still here, so please send it again.');
  } finally {
    sending = false; next.disabled = back.disabled = false; next.textContent = 'Send my request'; form.removeAttribute('aria-busy');
  }
});
$('#again').addEventListener('click', () => { form.reset(); $('#done').hidden = true; form.hidden = false; show(1); });

setColour(COLOURS[0]);
drawJob(); show(1, false);
