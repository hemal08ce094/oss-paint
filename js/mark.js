// Geometry of the OSS mark, shared by the 3D hero and img/logo.svg.
// Units: 10 high. A point is [x, y, corner radius].
const R = 1.5, r = .3;

// Walks a closed polygon and rounds each corner. Works on three.js paths.
export function trace(path, pts) {
  const n = pts.length;
  pts.forEach(([x, y, rad = 0], i) => {
    const [px, py] = pts[(i + n - 1) % n], [nx, ny] = pts[(i + 1) % n];
    const a = Math.hypot(px - x, py - y), b = Math.hypot(nx - x, ny - y);
    const ax = x + ((px - x) / a) * rad, ay = y + ((py - y) / a) * rad;
    const bx = x + ((nx - x) / b) * rad, by = y + ((ny - y) / b) * rad;
    i ? path.lineTo(ax, ay) : path.moveTo(ax, ay);
    // cubic handles at .55 of the radius give a circular corner
    if (rad) path.bezierCurveTo(ax + (x - ax) * .55, ay + (y - ay) * .55, bx + (x - bx) * .55, by + (y - by) * .55, bx, by);
  });
  path.closePath();
  return path;
}

const rect = (x0, y0, x1, y1, c = 0) => [[x0, y0, c], [x1, y0, c], [x1, y1, c], [x0, y1, c]];

export const LETTER_O = {
  outline: rect(-2.9, 0, 2.9, 10, R + .3),
  hole: rect(-.95, 2.2, .95, 7.8, .75),
};
export const LETTER_S = [
  [-2.9, 0, R], [2.9, 0, R], [2.9, 6.2, R], [-.95, 6.2, r], [-.95, 7.6, r], [.95, 7.6, r], [.95, 6.9, r], [2.9, 6.9, r],
  [2.9, 10, R], [-2.9, 10, R], [-2.9, 3.8, R], [.95, 3.8, r], [.95, 2.4, r], [-.95, 2.4, r], [-.95, 3.1, r], [-2.9, 3.1, r],
];

// The middle S is a house: [x0, y0, x1, y1, bars, how deep the room sits]
export const WINDOWS = [
  [-1.9, 8.1, 2.45, 9.5, 2, 1.3],
  [-2.5, 6.45, -1.5, 7.5, 0, .9],
  [-2.45, 4.3, 1.9, 5.7, 2, 1.3],
  [1.5, 2.65, 2.5, 3.6, 0, .9],
  [-2.5, .55, -.75, 1.85, 1, 1.1],
  [.95, .55, 2.5, 1.85, 1, 1.1],
];
const win = i => rect(...WINDOWS[i].slice(0, 4), .16);
const DOOR = [[-.42, .03], [.62, .03], [.62, 1.85], [-.42, 1.85]];
export const FLOORS = {
  top: { outline: [[-3, 6.2], [-1, 6.2], [-1, 7.6, r], [3, 7.6, r], [3, 10, R], [-3, 10, R]], windows: [win(0), win(1)] },
  middle: { outline: [[1, 2.4], [3, 2.4], [3, 6.2, R], [-3, 6.2], [-3, 3.8, R], [1, 3.8, r]], windows: [win(2), win(3)] },
  ground: { outline: [[-3, 0], [3, 0], [3, 2.4], [-3, 2.4, r]], windows: [win(4), win(5), DOOR] },
};

// SVG version, y down, three letters side by side.
// At 28px windows blur the S, so the small version keeps only the door.
export function markSVG(small) {
  const out = [];
  const pen = dx => ({
    p(x, y) { return `${+(x + dx).toFixed(2)} ${+(10 - y).toFixed(2)}`; },
    moveTo(x, y) { out.push('M' + this.p(x, y)); }, lineTo(x, y) { out.push('L' + this.p(x, y)); },
    bezierCurveTo(a, b, c, d, e, f) { out.push('C' + [this.p(a, b), this.p(c, d), this.p(e, f)].join(' ')); }, closePath() { out.push('Z'); },
  });
  trace(pen(2.9), LETTER_O.outline); trace(pen(2.9), LETTER_O.hole);
  Object.values(FLOORS).forEach((f, i) => { trace(pen(9.6), f.outline); (small ? (i === 2 ? [DOOR] : []) : f.windows).forEach(w => trace(pen(9.6), w)); });
  trace(pen(16.3), LETTER_S);
  return out.join('');
}
