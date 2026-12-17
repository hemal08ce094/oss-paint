import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { emit, on, paintPart, state } from './state.js';
import { FLOORS, LETTER_O, LETTER_S, WINDOWS, trace } from './mark.js';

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

// An outline (rounded polygon) with openings, extruded back from zFront.
function block(points, holes, depth, zFront) {
  const s = trace(new THREE.Shape(), points);
  holes.forEach(h => s.holes.push(trace(new THREE.Path(), h)));
  return new THREE.ExtrudeGeometry(s, { depth: depth - .08, bevelEnabled: true, bevelSize: .04, bevelOffset: -.04, bevelThickness: .04, bevelSegments: 3, curveSegments: 16 })
    .translate(0, 0, zFront - depth + .04);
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

  /* ------------------------------------- O, the S-shaped house, and S */
  const mats = { top: paintable(), middle: paintable(), ground: paintable(), door: paintable(), o: paintable(), s: paintable() };
  const trim = new THREE.MeshStandardMaterial({ color: '#E9E7E0', roughness: .8, envMapIntensity: .5 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1C2322', roughness: .5, metalness: .3 });
  const wood = new THREE.MeshStandardMaterial({ color: '#9A6238', roughness: .6 });
  const plinth = new THREE.MeshStandardMaterial({ color: state.colour.back2, roughness: .95, envMapIntensity: .3 });
  const room = new THREE.MeshBasicMaterial({ map: roomTexture() });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#BFD6DA', roughness: .04, metalness: 0, transparent: true, opacity: .2, envMapIntensity: 2.2 });

  const picks = [];
  const add = (geos, mat, part, parent = house) => {
    const m = new THREE.Mesh(mergeGeometries(geos.map(g => (g.index ? g.toNonIndexed() : g)), false), mat);
    m.castShadow = m.receiveShadow = true;
    m.userData.part = part;
    parent.add(m); picks.push(m);
    return m;
  };
  const plain = (geos, mat, cast = true, parent = building) => {
    const m = new THREE.Mesh(mergeGeometries(geos.map(g => (g.index ? g.toNonIndexed() : g))), mat);
    m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
  };

  const building = new THREE.Group(), letterO = new THREE.Group(), letterS = new THREE.Group();
  house.add(building, letterO, letterS);
  add([block(LETTER_O.outline, [LETTER_O.hole], 2.4, 1.2)], mats.o, 'o', letterO);
  add([block(LETTER_S, [], 2.4, 1.2)], mats.s, 's', letterS);

  // three floors, each stepping to the other side: together they draw the S
  const F = 2, D = 4.4;
  add([block(FLOORS.top.outline, FLOORS.top.windows, D, F)], mats.top, 'top', building);
  add([block(FLOORS.middle.outline, FLOORS.middle.windows, D, F)], mats.middle, 'middle', building);
  add([block(FLOORS.ground.outline, FLOORS.ground.windows, D, F)], mats.ground, 'ground', building);
  add([
    box(1.02, 1.82, .12, .1, .93, F - .35),
    box(1.5, .6, .3, -2.35, .3, F + 2.3), box(.3, .6, 1.9, -3.05, .3, F + 1.5),
    box(1.3, .6, .3, 2.45, .3, F + 2.3), box(.3, .6, 1.9, 3.05, .3, F + 1.5),
  ], mats.door, 'door', building);

  const pane = (x0, y0, x1, y1, back = 1.1, bars = 0) => {
    const w = x1 - x0, h = y1 - y0, g = new THREE.PlaneGeometry(w, h), x = (x0 + x1) / 2, y = (y0 + y1) / 2;
    const b = new THREE.Mesh(g, room), f = new THREE.Mesh(g, glass);
    b.position.set(x, y, F - back); f.position.set(x, y, F - .42);
    building.add(b, f);
    const frame = [box(w, .05, .07, x, y0 + .05, F - .4), box(w, .05, .07, x, y1 - .05, F - .4)];
    for (let i = 0; i <= bars + 1; i++) frame.push(box(.06, h, .08, x0 + (w * i) / (bars + 1), y, F - .4));
    plain(frame, dark);
  };
  WINDOWS.forEach(([x0, y0, x1, y1, bars, back]) => pane(x0, y0, x1, y1, back, bars));
  // the same lit rooms seen from the side
  [[8.85, 2.6, .9], [5.05, 2.6, .9], [1.25, 2.6, .9]].forEach(([y, w, h]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), room); m.rotation.y = Math.PI / 2; m.position.set(3.01, y, -.2); building.add(m);
    const bars = [box(.05, .06, w + .1, 3.02, y - h / 2, -.2), box(.05, .06, w + .1, 3.02, y + h / 2, -.2)];
    for (let i = 0; i <= 3; i++) bars.push(box(.05, h, .06, 3.02, y, -.2 - w / 2 + (w * i) / 3));
    plain(bars, dark, false);
  });

  // terraces live in the two gaps of the S
  const rail = (x0, x1, y) => {
    const g = [box(x1 - x0, .05, .05, (x0 + x1) / 2, y + .62, F - .14)], n = Math.round((x1 - x0) / .2);
    for (let i = 0; i <= n; i++) g.push(box(.022, .62, .022, x0 + ((x1 - x0) * i) / n, y + .31, F - .14));
    return g;
  };
  plain([...rail(-1, 2.5, 6.24), ...rail(-2.5, 1, 2.44)], dark, false);
  plain([box(3.7, .05, D - .5, .85, 6.23, F - D / 2), box(3.7, .05, D - .5, -.85, 2.43, F - D / 2)], wood);
  plain([box(1.5, .1, .9, .1, 2.02, F + .35), box(1.5, .14, .8, .1, .06, F + .3), box(1.9, .06, 2.4, .1, .03, F + 1.5)], trim);
  plain([box(.06, .3, .05, .46, .95, F - .26)], dark);

  /* ------------------------------------------------------------- planting */
  const leaf = new THREE.MeshStandardMaterial({ color: '#4B6B4A', roughness: .9, flatShading: true, envMapIntensity: .5 });
  const bark = new THREE.MeshStandardMaterial({ color: '#6A5140', roughness: .9 });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blob = (r, x, y, z) => {
    const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position, k = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join();
      if (!k.has(key)) k.set(key, .86 + rnd() * .26);
      const s = k.get(key); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
    }
    g.computeVertexNormals();
    return g.translate(x, y, z);
  };
  const green = [];
  [-2.8, -2.4, -2, 2.1, 2.5, 2.9].forEach(x => green.push(blob(.3 + rnd() * .1, x, .68, F + 1.75)));
  green.push(blob(.36, 1.9, 6.75, 1.1), blob(.26, 2.35, 6.6, 1.2), blob(.4, -2, 3.0, 1), blob(.28, -1.5, 2.8, 1.15));
  plain(green, leaf);

  const site = new THREE.Group(); house.add(site);
  const slab = plain([new THREE.BoxGeometry(1, .3, 1)], plinth, true, site); slab.position.y = -.15;

  // Phones get narrower letters, so the house keeps a size you can tap.
  function arrange(small) {
    const k = small ? .7 : 1, gap = small ? .75 : 1.25, w = 5.8 * k, x = 3 + gap + w / 2;
    letterO.scale.x = letterS.scale.x = k;
    letterO.position.x = -x; letterS.position.x = x;
    slab.scale.set(2 * x + w + (small ? 1.2 : 3), 1, small ? 9 : 11);
    slab.position.z = .8;
    return 2 * x + w;
  }

  /* --------------------------------------------------------------- lights */
  const key = new THREE.DirectionalLight('#FFEBD0', 3.1);
  key.position.set(-7, 15, 16);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 14, bottom: -10, near: 2, far: 50 });
  key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 5;
  const sky = new THREE.HemisphereLight('#FFFFFF', '#555555', .9);
  scene.add(key, sky);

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
    const wide = arrange(small);
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    // Keep the three letters between the menu and the controls at the bottom.
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const top = 78, foot = small ? 330 : 245, free = Math.max(160, H - top - foot);
    const unit = Math.min((W * (small ? .92 : .9)) / (wide + .6), free / 10.5);
    const d = H / unit / (2 * half) + 2;
    const mid = top + free / 2;
    look.set(0, 5 - (H / 2 - mid) / unit, 0);
    const dir = new THREE.Vector3(.13, .075, 1).normalize();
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

  const seeds = { top: [3, 8.8, 2], middle: [-3, 5, 2], ground: [-3, 1.2, 2], door: [0, 1, 2], o: [-2.9, 9, 1.2], s: [2.9, 1, 1.2] };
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
      base = THREE.MathUtils.clamp(drag.base + dx * .003, -.42, .42);
    }
    if (e.pointerType === 'mouse' && !REDUCED) {
      turnTo = base + (e.clientX / innerWidth - .5) * .07;
      tiltTo = (e.clientY / innerHeight - .5) * .025;
      if (e.target === canvas && !drag) canvas.style.cursor = pick(e) ? 'pointer' : 'grab';
    } else turnTo = base;
    wake();
  }, { passive: true });
  addEventListener('pointerup', e => {
    if (drag && !drag.moved && e.target === canvas) {
      const hit = pick(e);
      if (hit) {
        const id = hit.object.userData.part, at = hit.object.worldToLocal(hit.point.clone());
        // the two plain letters take paint for fun; only house walls go into the quote
        if (id === 'o' || id === 's') emit('paint', { id, colour: state.colour, origin: at, demo: true });
        else paintPart(id, state.colour, at);
        navigator.vibrate?.(12);
      }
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
