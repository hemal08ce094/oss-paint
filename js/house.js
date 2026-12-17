import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { on, paintPart, state } from './state.js';

const PLASTER = '#F4F2EC';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Plaster that can be repainted: colour B spreads over colour A from a point,
// with a ragged, vertically streaked edge like a loaded roller.
function paintable() {
  const u = {
    uA: { value: new THREE.Color(PLASTER) }, uB: { value: new THREE.Color(PLASTER) },
    uO: { value: new THREE.Vector3() }, uR: { value: 40 }, uWet: { value: 0 },
  };
  const m = new THREE.MeshStandardMaterial({ roughness: .82, metalness: 0, envMapIntensity: .55 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vP; uniform vec3 uA, uB, uO; uniform float uR, uWet;
        float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float hz = vP.x + vP.z * .83;
        float ragged = vn(vec2(hz * 5., vP.y * .7)) * .9 + vn(vec2(hz * 17., vP.y * 2.)) * .35;
        float dist = distance(vP, uO) + ragged;
        float on = 1. - smoothstep(uR - .12, uR, dist);
        float grain = (vn(vec2(hz * 9., vP.y * 9.)) - .5) * .035;
        diffuseColor.rgb = mix(uA, uB, on) * (1. + grain);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .28, on * uWet);`);
  };
  m.userData.u = u;
  return m;
}

const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();

function roundedPath(Cls, x0, y0, x1, y1, r) {
  const p = new Cls();
  if (!r) { p.moveTo(x0, y0); p.lineTo(x1, y0); p.lineTo(x1, y1); p.lineTo(x0, y1); p.closePath(); return p; }
  p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0);
  p.lineTo(x1, y1 - r); p.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2);
  p.lineTo(x0 + r, y1); p.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI);
  p.lineTo(x0, y0 + r); p.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5);
  return p;
}

// A wall in the XY plane with openings, extruded backwards from z = 0.
function wall(x0, y0, x1, y1, holes = [], t = .28, r = 0) {
  const s = roundedPath(THREE.Shape, x0, y0, x1, y1, r);
  holes.forEach(([a, b, c, d, hr = 0]) => s.holes.push(roundedPath(THREE.Path, a, b, c, d, hr)));
  const g = new THREE.ExtrudeGeometry(s, { depth: t - .04, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 14 });
  return g.translate(0, 0, -t + .02);
}

// Lit room behind the glass, drawn once so the windows have something in them.
function roomTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const a = g.createLinearGradient(0, 0, 0, 256);
  a.addColorStop(0, '#FFE3AE'); a.addColorStop(.6, '#F2B565'); a.addColorStop(1, '#8E5426');
  g.fillStyle = a; g.fillRect(0, 0, 512, 256);
  g.fillStyle = 'rgba(255,248,226,.75)';
  for (let i = 0; i < 9; i++) g.fillRect(i * 10, 0, 5, 256), g.fillRect(422 + i * 10, 0, 5, 256);
  g.fillStyle = '#6A3D20'; g.fillRect(150, 178, 190, 46); g.fillRect(160, 150, 170, 30);
  g.fillStyle = '#4C2C18'; g.fillRect(372, 96, 5, 132);
  g.fillStyle = '#FFF6DC'; g.beginPath(); g.moveTo(352, 98); g.lineTo(397, 98); g.lineTo(386, 62); g.lineTo(363, 62); g.fill();
  g.fillStyle = '#B9703A'; g.fillRect(196, 62, 92, 60);
  g.fillStyle = '#FFE9BF'; g.fillRect(203, 69, 78, 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createHouse(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .5;

  const cam = new THREE.PerspectiveCamera(24, 1, .1, 120);
  const house = new THREE.Group();
  scene.add(house);

  /* ---------------------------------------------------------- the building */
  const mats = { ground: paintable(), upper: paintable(), tower: paintable(), door: paintable() };
  const trim = new THREE.MeshStandardMaterial({ color: '#E9E7E0', roughness: .8, envMapIntensity: .5 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1C2322', roughness: .5, metalness: .3 });
  const wood = new THREE.MeshStandardMaterial({ color: '#9A6238', roughness: .6 });
  const plinth = new THREE.MeshStandardMaterial({ color: state.colour.back2, roughness: .95, envMapIntensity: .3 });
  const tex = roomTexture();
  const room = new THREE.MeshBasicMaterial({ map: tex });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#BFD6DA', roughness: .04, metalness: 0, transparent: true, opacity: .2, envMapIntensity: 2.2 });

  const picks = [];
  const add = (geos, mat, part) => {
    const g = mergeGeometries(geos.map(x => { const n = x.index ? x.toNonIndexed() : x; return n; }), false);
    const m = new THREE.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    m.userData.part = part;
    house.add(m);
    picks.push(m);
    return m;
  };
  const side = (g, x) => g.rotateY(Math.PI / 2).translate(x, 0, 0);

  // ground floor: x -5..3.4, front at z 2.6
  add([
    wall(-5, 0, 3.4, 3.1, [[-4.3, .45, -.9, 2.65], [.15, .02, 1.45, 2.6], [2.1, .9, 2.85, 2.5]]).translate(0, 0, 2.6),
    side(wall(-2.6, 0, 3, 3.1, [[-1.8, .9, 1.6, 2.5]]), 3.4),
    box(.28, 3.1, 5.6, -4.86, 1.55, -.2),
    box(8.4, 3.1, .28, -.8, 1.55, -2.86),
  ], mats.ground, 'ground');

  // upper floor: a rounded frame that slides out over the drive
  add([
    wall(-1.7, 3.12, 6.4, 6.3, [[-1.25, 3.55, 5.95, 5.88, .42]], 1.5, .62).translate(0, 0, 3.9),
    box(7.5, .3, 5.6, 2.35, 3.27, -.3),
    box(7.5, .3, 5.6, 2.35, 6.15, -.3),
    side(wall(-2.5, 3.3, 3, 6.15, [[-1.5, 3.9, 1.7, 5.6, .3]]), 6.28),
    box(.28, 2.8, 5.4, -1.5, 4.7, -.3),
    box(7.6, 2.8, .28, 2.4, 4.7, -2.9),
  ], mats.upper, 'upper');

  // tower and the blade wall that carries the overhang
  add([
    wall(-3.95, 0, -1.85, 8, [[-3.2, 4.2, -2.6, 7.2, .28]], .28).translate(0, 0, 1.5),
    side(wall(-1.5, 0, 2.4, 8), -1.85),
    box(.28, 8, 3.9, -3.81, 4, -.45),
    box(2.1, 8, .28, -2.9, 4, -2.26),
    box(2.1, .2, 3.9, -2.9, 7.9, -.45),
    box(.34, 3.1, 3.4, 5.75, 1.55, .9),
  ], mats.tower, 'tower');

  // front door and the low garden walls
  add([
    box(1.26, 2.54, .1, .8, 1.29, 2.42),
    box(3.6, 1, .3, -6.9, .5, 4.6),
    box(.3, 1, 3.4, -8.55, .5, 2.95),
    box(2.2, .62, .3, -3.6, .31, 5.3),
  ], mats.door, 'door');

  const plain = (geos, mat, cast = true) => {
    const m = new THREE.Mesh(mergeGeometries(geos.map(g => (g.index ? g.toNonIndexed() : g))), mat);
    m.castShadow = cast; m.receiveShadow = true; house.add(m); return m;
  };
  plain([box(8.7, .16, 6, -.8, 3.14, -.15), box(2.4, .14, 4.2, -2.9, 8.06, -.45), box(1.9, .1, .9, .8, 2.82, 3.05)], trim);
  plain([box(17.4, .3, 12.4, -.7, -.16, .6)], plinth);
  plain([box(1.9, .12, 1, .8, .05, 3.2), box(2.3, .06, 2.7, .8, .03, 4.9)], trim);
  // timber soffit and deck of the loggia
  plain([box(7.1, .05, 1.7, 2.35, 3.58, 3.1), box(7.1, .05, 1.7, 2.35, 5.86, 3.1)], wood);

  const bars = [];
  for (let i = 0; i <= 3; i++) bars.push(box(.06, 2.2, .08, -4.3 + i * 1.133, 1.55, 2.4));
  bars.push(box(3.4, .06, .08, -2.6, .48, 2.4), box(3.4, .06, .08, -2.6, 2.62, 2.4));
  for (let i = 0; i <= 5; i++) bars.push(box(.07, 2.32, .09, -1.2 + i * 1.42, 4.72, 2.35));
  bars.push(box(.07, 1.6, .06, 2.47, 1.7, 2.4), box(.04, .5, .07, 1.2, 1.3, 2.5));
  for (let i = 0; i <= 2; i++) bars.push(box(.06, 1.7, .06, 6.12, 4.75, -1.7 + i * 1.6));
  plain(bars, dark);

  const pane = (w, h, x, y, z, ry = 0, off = .7) => {
    const g = new THREE.PlaneGeometry(w, h);
    const back = new THREE.Mesh(g, room), front = new THREE.Mesh(g, glass);
    [back, front].forEach(m => { m.position.set(x, y, z); m.rotation.y = ry; house.add(m); });
    back.translateZ(-off); back.scale.set(1.08, 1.06, 1);
  };
  pane(3.4, 2.2, -2.6, 1.55, 2.4);
  pane(.75, 1.6, 2.47, 1.7, 2.4, 0, .3);
  pane(7.2, 2.33, 2.35, 4.72, 2.35);
  pane(.6, 3, -2.9, 5.7, 1.3, 0, .3);
  pane(3.4, 1.6, 3.2, 1.7, .1, Math.PI / 2, .4);
  pane(3.2, 1.7, 6.1, 4.75, -.1, Math.PI / 2, .5);

  // railing
  const rail = [box(7.1, .05, .05, 2.35, 4.5, 3.75)];
  for (let i = 0; i <= 34; i++) rail.push(box(.02, .9, .02, -1.15 + i * .206, 4.06, 3.75));
  plain(rail, dark, false);

  /* ------------------------------------------------------------- planting */
  const leaf = new THREE.MeshStandardMaterial({ color: '#4B6B4A', roughness: .9, flatShading: true, envMapIntensity: .5 });
  const bark = new THREE.MeshStandardMaterial({ color: '#6A5140', roughness: .9 });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blob = (r, x, y, z) => {
    const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position;
    const k = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join();
      if (!k.has(key)) k.set(key, .86 + rnd() * .26);
      const s = k.get(key); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
    }
    g.computeVertexNormals();
    return g.translate(x, y, z);
  };
  const green = [];
  for (let i = 0; i < 8; i++) green.push(blob(.42 + rnd() * .22, -8.1 + i * .42, .85 + rnd() * .25, 4 - rnd() * .5));
  for (let i = 0; i < 5; i++) green.push(blob(.26 + rnd() * .12, -4.5 + i * .44, .55, 4.95));
  green.push(blob(1.35, -7.1, 4.3, .6), blob(1.05, -6.1, 5, .2), blob(1, -7.7, 5.3, .1), blob(.8, -6.7, 6, .4));
  green.push(blob(.55, 7.1, .4, 3.4), blob(.4, 7.4, .3, 2.6), blob(.45, 7.3, .35, 4.2));
  plain(green, leaf);
  plain([new THREE.CylinderGeometry(.11, .17, 3.8, 8).translate(-6.95, 1.9, .5)], bark);

  /* --------------------------------------------------------------- lights */
  const key = new THREE.DirectionalLight('#FFEBD0', 3.1);
  key.position.set(-9, 14, 15);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 13, bottom: -9, near: 2, far: 46 });
  key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 5;
  const sky = new THREE.HemisphereLight('#FFFFFF', '#555555', .9);
  scene.add(key, sky);
  const lamp = new THREE.PointLight('#FFC27A', 14, 7, 1.6); lamp.position.set(2.4, 4.8, 3); house.add(lamp);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ opacity: .32 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.31; floor.receiveShadow = true;
  scene.add(floor);

  /* ------------------------------------------------------ camera + drawing */
  const look = new THREE.Vector3();
  let W = 0, H = 0;
  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width; H = r.height;
    const small = W < 760;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    // Fit the house to the plate: by width on tall frames, by height on wide ones.
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const d = Math.max(small ? 8.6 / (half * cam.aspect) : 10.4 / (half * cam.aspect), small ? 15 : 6.7 / half);
    const dir = new THREE.Vector3(.5, .13, 1).normalize();
    look.set(small ? -.2 : -.5, small ? 2.4 : 4.15, 0);
    cam.position.copy(dir.multiplyScalar(d)).add(look);
    cam.lookAt(look);
    cam.updateProjectionMatrix();
    wake();
  }

  let turn = 0, turnTo = 0, tilt = 0, tiltTo = 0, drag = null, live = true, raf = 0, awakeUntil = 0;
  const jobs = new Map();
  const wake = (ms = 400) => {
    awakeUntil = Math.max(awakeUntil, performance.now() + ms);
    if (!raf && live) raf = requestAnimationFrame(frame);
  };
  const ease = t => 1 - (1 - t) ** 2.4;
  function frame(now) {
    raf = 0;
    if (!live) return;
    turn += (turnTo - turn) * .09; tilt += (tiltTo - tilt) * .09;
    house.rotation.y = turn; house.rotation.x = tilt;
    for (const [mat, job] of jobs) {
      const t = Math.min(1, (now - job.t0) / job.ms);
      mat.userData.u.uR.value = ease(t) * job.max;
      mat.userData.u.uWet.value = t < .75 ? 1 : 1 - (t - .75) / .25;
      if (t >= 1) jobs.delete(mat);
    }
    renderer.render(scene, cam);
    const moving = jobs.size || Math.abs(turnTo - turn) > .0004 || Math.abs(tiltTo - tilt) > .0004;
    if (moving || now < awakeUntil) raf = requestAnimationFrame(frame);
  }

  const seeds = { ground: [-1, 1.5, 2.6], upper: [2, 5, 3.9], tower: [-2.9, 6, 1.5], door: [.8, 1.2, 2.5] };
  function spread(id, hex, origin) {
    const m = mats[id], u = m.userData.u;
    u.uA.value.copy(u.uB.value);
    u.uB.value.set(hex);
    u.uO.value.copy(origin || new THREE.Vector3(...seeds[id]));
    if (REDUCED) { u.uR.value = 60; u.uWet.value = 0; jobs.delete(m); } else {
      u.uR.value = 0;
      jobs.set(m, { t0: performance.now(), ms: 1500, max: 15 });
    }
    wake(1700);
  }
  on('paint', ({ id, colour, origin }) => spread(id, colour.hex, origin));
  on('reset', () => Object.keys(mats).forEach(id => spread(id, PLASTER)));
  on('colour', c => { sky.groundColor.set(c.back2); plinth.color.set(c.back2); wake(); });
  sky.groundColor.set(state.colour.back2);
  Object.entries(state.painted).forEach(([id, c]) => spread(id, c.hex));

  /* ---------------------------------------------------------- pointer input */
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  const pick = e => {
    const r = canvas.getBoundingClientRect();
    v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v2, cam);
    return ray.intersectObjects(picks, false)[0];
  };
  let base = 0;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, base, moved: false }; });
  addEventListener('pointermove', e => {
    if (!live) return;
    if (drag) {
      const dx = e.clientX - drag.x;
      if (Math.hypot(dx, e.clientY - drag.y) > 7) drag.moved = true;
      base = THREE.MathUtils.clamp(drag.base + dx * .0042, -.75, .55);
    }
    if (e.pointerType === 'mouse' && !REDUCED) {
      turnTo = base + (e.clientX / innerWidth - .5) * .1;
      tiltTo = (e.clientY / innerHeight - .5) * .025;
      if (e.target === canvas && !drag) canvas.style.cursor = pick(e) ? 'pointer' : 'grab';
    } else turnTo = base;
    wake();
  }, { passive: true });
  addEventListener('pointerup', e => {
    if (drag && !drag.moved && e.target === canvas) {
      const hit = pick(e);
      if (hit) { paintPart(hit.object.userData.part, state.colour, house.worldToLocal(hit.point.clone())); navigator.vibrate?.(12); }
    }
    drag = null;
  });
  addEventListener('pointercancel', () => { drag = null; });

  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();
  return {
    setLive(v) { if (v === live) return; live = v; if (v) wake(); },
    wake,
  };
}
