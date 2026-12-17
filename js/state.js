// The chosen colour drives the whole page: the painted walls, buttons, buckets and the quote.
export const COLOURS = [
  { id: 'chilli',   name: 'Chilli',       hex: '#CB3F26', back: '#0F4A4F', back2: '#1C6E70' },
  { id: 'marigold', name: 'Marigold',     hex: '#F2AB1D', back: '#23407A', back2: '#3C62A6' },
  { id: 'peacock',  name: 'Peacock',      hex: '#0E7F86', back: '#7A2E1E', back2: '#A84A30' },
  { id: 'leaf',     name: 'Curry leaf',   hex: '#659A4D', back: '#5B2444', back2: '#834062' },
  { id: 'monsoon',  name: 'Monsoon',      hex: '#4778B5', back: '#7C3A14', back2: '#A85A26' },
  { id: 'rose',     name: 'Rose clay',    hex: '#CF8172', back: '#1D4B3C', back2: '#34705B' },
  { id: 'lime',     name: 'Lime wash',    hex: '#EFE6C8', back: '#6E2A2A', back2: '#994343' },
  { id: 'slate',    name: 'Wet slate',    hex: '#3B4449', back: '#8F4310', back2: '#B4611F' },
];

export const PARTS = [
  { id: 'tower',  scene: 'outside', name: 'Main walls', lead: true },
  { id: 'wing',   scene: 'outside', name: 'Side wing' },
  { id: 'trim',   scene: 'outside', name: 'Arches and trim' },
  { id: 'accent', scene: 'inside',  name: 'Accent wall', lead: true },
  { id: 'room',   scene: 'inside',  name: 'Walls and ceiling' },
];

export const bus = new EventTarget();
export const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
export const on = (type, fn) => bus.addEventListener(type, e => fn(e.detail));

export const state = {
  colour: COLOURS[0],
  painted: {},        // part id -> colour, only what the visitor painted
  estimate: null,
};

const lum = hex => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
};
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + .05) / (y + .05);
};

const INK = '#12201F', WHITE = '#FFFFFF';
// The colour follows the visitor to the service pages for this visit only.
export function savedColour() {
  try { return COLOURS.find(c => c.id === sessionStorage.getItem('oss-colour')) || COLOURS[0]; } catch { return COLOURS[0]; }
}
export function setColour(colour) {
  state.colour = colour;
  try { sessionStorage.setItem('oss-colour', colour.id); } catch { /* storage blocked */ }
  const s = document.documentElement.style;
  s.setProperty('--paint', colour.hex);
  s.setProperty('--on-paint', contrast(colour.hex, WHITE) >= 4.5 ? WHITE : INK);
  s.setProperty('--back', colour.back);
  s.setProperty('--back-2', colour.back2);
  emit('colour', colour);
}

export function paintPart(id, colour = state.colour, origin = null) {
  state.painted[id] = colour;
  emit('paint', { id, colour, origin });
}
export function resetHouse() {
  state.painted = {};
  emit('reset');
}
