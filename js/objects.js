import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { on, state } from './state.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, envMapIntensity: .7, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const rbox = (w, h, d, r = .04) => new RoundedBoxGeometry(w, h, d, 3, r);

function stage(renderer) {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .55;
  const key = new THREE.DirectionalLight('#FFF0DC', 2.8);
  key.position.set(-5, 8, 8); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 26 });
  key.shadow.radius = 5; key.shadow.normalBias = .03;
  scene.add(key, new THREE.HemisphereLight('#FFFFFF', '#8A8A80', .8));
  return scene;
}

function tin(r, h, paint, metal, lid = true) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(r, r, h, 48), metal, 0, h / 2));
  g.add(mesh(new THREE.CylinderGeometry(r + .006, r + .006, h * .62, 48, 1, true), paint, 0, h * .47));
  [0.02, h - .02].forEach(y => { const t = mesh(new THREE.TorusGeometry(r, .03, 10, 48), metal, 0, y); t.rotation.x = Math.PI / 2; g.add(t); });
  if (lid) g.add(mesh(new THREE.CylinderGeometry(r * .82, r * .86, .05, 48), metal, 0, h + .01));
  else g.add(mesh(new THREE.CylinderGeometry(r * .93, r * .93, .02, 48), paint, 0, h - .06));
  const arc = mesh(new THREE.TorusGeometry(r * 1.02, .016, 8, 40, Math.PI), metal, 0, h * .8);
  arc.rotation.set(.9, 0, 0); g.add(arc);
  return g;
}

function tube(points, r, mat) {
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .12), 60, r, 10), mat);
}

function roller(paint, metal, grip, s = 1) {
  const g = new THREE.Group();
  const nap = mesh(new THREE.CapsuleGeometry(.36, 2, 8, 32), paint); nap.rotation.z = Math.PI / 2; g.add(nap);
  g.add(tube([[1.36, 0, 0], [1.72, 0, 0], [1.72, -.75, .1], [0, -.95, .2], [0, -1.6, .2]], .05, metal));
  const h = mesh(new THREE.CapsuleGeometry(.15, 1.15, 8, 20), grip, 0, -2.2, .2); g.add(h);
  g.scale.setScalar(s);
  return g;
}

function brush(paint, metal, wood) {
  const g = new THREE.Group();
  const pts = [[0, 0], [.16, .02], [.2, .5], [.13, 1], [.17, 1.5], [.3, 1.9], [.3, 2]].map(p => new THREE.Vector2(...p));
  const h = mesh(new THREE.LatheGeometry(pts, 28), wood, 0, .85); h.scale.z = .55; h.scale.x = 1.15; h.rotation.x = Math.PI; h.position.y = 2.9; g.add(h);
  g.add(mesh(rbox(1.15, .6, .4, .05), metal, 0, .72));
  const bristle = std('#3A2E24', { roughness: 1 });
  for (let i = 0; i < 120; i++) {
    const x = (i % 24) / 23 - .5, z = Math.floor(i / 24) / 4 - .5;
    const l = 1.2 - Math.abs(x) * .25 + ((i * 37) % 11) * .008;
    const b = mesh(new THREE.BoxGeometry(.044, l, .07), bristle, x * 1.04, .45 - l / 2, z * .3); g.add(b);
    g.add(mesh(new THREE.BoxGeometry(.052, l * .5, .08), paint, x * 1.05, .45 - l * .76, z * .32));
  }
  return g;
}

const BUILD = {
  roller({ paint, metal, grip, wall }, root) {
    root.add(mesh(rbox(7, 7, .2), wall, 0, 0, -.5));
    root.add(mesh(rbox(2.45, 4.6, .06, .03), paint, -.3, 1.5, -.4));
    const r = roller(paint, metal, grip); r.position.set(-.3, -.75, -.02); root.add(r);
    root.rotation.set(.02, -.42, 0); return 8.2;
  },
  ladder({ paint, wall, wood, metal }, root) {
    root.add(mesh(rbox(5, 6, .3), wall, 0, .6, -1));
    root.add(mesh(rbox(5.02, 2.9, .32, .03), paint, 0, 2.18, -.99));
    root.add(mesh(rbox(1.3, 1.7, .36), std('#26302F', { roughness: .25 }), 1.15, 1.6, -1));
    root.add(mesh(rbox(1.6, .14, .6), wall, 1.15, .68, -.9));
    const l = new THREE.Group();
    [-.5, .5].forEach(x => l.add(mesh(rbox(.12, 5.4, .16), wood, x, 0, 0)));
    for (let i = 0; i < 9; i++) l.add(mesh(rbox(1, .08, .12, .03), wood, 0, -2.35 + i * .58, 0));
    l.position.set(-1.1, .1, .05); l.rotation.x = -.26; root.add(l);
    const t = tin(.34, .6, paint, metal, false); t.position.set(1, -2.4, .7); root.add(t);
    root.add(mesh(rbox(5.6, .2, 3.4), wall, 0, -2.5, .2));
    root.rotation.set(.1, -.5, 0); return 9;
  },
  drops({ paint }, root) {
    const slab = std('#7C8583', { roughness: .95 });
    root.add(mesh(rbox(6, .3, 6), slab, 0, -.6, 0));
    const coat = paint.clone(); coat.roughness = .18; coat.envMapIntensity = 1.1; coat.userData.paint = true;
    root.add(mesh(rbox(4.6, .1, 6, .05), coat, .7, -.42, 0));
    const water = new THREE.MeshPhysicalMaterial({ color: '#EAF6F7', roughness: .02, transparent: true, opacity: .34, envMapIntensity: 3.4, clearcoat: 1 });
    let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) {
      const R = .07 + r() ** 3 * .34, d = mesh(new THREE.SphereGeometry(R, 28, 18), water, -1.3 + r() * 4, -.37 + R * .34, -2.5 + r() * 5);
      d.scale.y = .62; root.add(d);
    }
    root.rotation.set(.62, -.5, 0); return 8;
  },
  planks({ paint, wood, metal }, root) {
    for (let i = 0; i < 5; i++) {
      const x = -2 + i, raw = wood.clone(); raw.color.offsetHSL(0, 0, ((i * 7) % 5 - 2) * .02);
      root.add(mesh(rbox(.94, 5.4, .24), raw, x, 0, 0));
      const h = [4.3, 3.7, 3.1, 2.3, 1.3][i];
      root.add(mesh(rbox(.95, h, .25), paint, x, 2.71 - h / 2, .005));
    }
    root.add(mesh(rbox(5, .5, .2), wood, 0, -1.9, .18), mesh(rbox(5, .5, .2), paint, 0, 1.9, .2));
    root.add(mesh(new THREE.CylinderGeometry(.16, .16, .1, 24).rotateX(Math.PI / 2), metal, 1.9, -.3, .18));
    root.add(mesh(new THREE.SphereGeometry(.2, 24, 18), metal, 1.9, -.3, .42));
    root.rotation.set(.04, .5, 0); return 8.6;
  },
  tins({ paint, metal, white }, root) {
    const a = tin(1.15, 2.3, white, metal); a.position.set(-.85, -2.1, -.3);
    const b = tin(.8, 1.5, paint, metal, false); b.position.set(1.25, -2.1, .7);
    const c = tin(.78, 1.35, paint, metal); c.position.set(-.8, .25, -.3); c.rotation.y = .6;
    root.add(a, b, c); root.rotation.set(.28, .3, 0); return 7.2;
  },
  brush({ paint, metal, wood }, root) {
    const b = brush(paint, metal, wood); b.rotation.z = .5; b.position.set(.3, -.6, .4); root.add(b);
    const tape = mesh(new THREE.TorusGeometry(.55, .2, 20, 48), std('#E8D9A8', { roughness: .8 }), -1.2, 1.5, 0); tape.scale.z = 1.4; tape.rotation.set(.3, .6, 0); root.add(tape);
    root.rotation.set(.06, -.5, 0); return 7.4;
  },
};

// One renderer draws each object once and hands the picture to its card.
export function drawObjects(canvases) {
  const gl = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: gl, alpha: true, antialias: true, preserveDrawingBuffer: true });
  const scene = stage(renderer), cam = new THREE.PerspectiveCamera(26, 1, .1, 60);
  const floor = mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .2 }), 0, -2.15, 0);
  floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const paint = std(state.colour.hex, { roughness: .42 });
  const mats = {
    paint, metal: std('#C9CDCB', { metalness: .85, roughness: .32 }), grip: std('#1E2827', { roughness: .5 }),
    wood: std('#B9824F', { roughness: .7 }), wall: std('#F1EFE8', { roughness: .9 }), white: std('#FAF9F5'),
  };
  const items = canvases.map(canvas => {
    const root = new THREE.Group(), dist = BUILD[canvas.dataset.object](mats, root);
    root.visible = false; scene.add(root);
    return { canvas, root, dist };
  });
  scene.add(floor);
  function draw() {
    scene.traverse(o => { if (o.material?.userData?.paint) o.material.color.copy(paint.color); });
    items.forEach(({ canvas, root, dist }) => {
      const r = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio, 2);
      const w = Math.round(canvas.offsetWidth * k), h = Math.round(canvas.offsetHeight * k);
      if (!w || !h || !r) return;
      renderer.setSize(w, h, false); cam.aspect = w / h;
      cam.position.set(0, .25, dist * 1.45 * Math.max(1, .82 / cam.aspect)); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
      root.visible = true; floor.visible = canvas.dataset.object === 'tins';
      renderer.render(scene, cam);
      root.visible = false;
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(gl, 0, 0);
    });
  }
  let queued = 0;
  const redraw = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(draw); };
  on('colour', c => { paint.color.set(c.hex); redraw(); });
  new ResizeObserver(redraw).observe(canvases[0]);
  draw();
}

/* ------------------------------- the wall, one layer at a time */
export function createLayers(canvas, fixed) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = stage(renderer), cam = new THREE.PerspectiveCamera(24, 1, .1, 80), root = new THREE.Group();
  scene.add(root);
  const W = 7.4, H = 5;

  const mortar = std('#B9AFA2', { roughness: 1 });
  root.add(mesh(rbox(W, H, .5), mortar, 0, 0, -.32));
  const bw = .92, bh = .34, cols = Math.ceil(W / (bw + .07)), rows = Math.floor(H / (bh + .07));
  const bricks = new THREE.InstancedMesh(rbox(bw, bh, .3, .03), std('#FFFFFF', { roughness: .95 }), cols * rows + rows);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  let n = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) {
    const x = -W / 2 + (c + (r % 2 ? 0 : .5)) * (bw + .07), half = Math.min(1, (W / 2 + x) / (bw / 2), (W / 2 - x) / (bw / 2));
    if (half < .3) continue;
    const j = Math.sin(r * 12.9 + c * 78.2) * 43758.5, f = j - Math.floor(j);
    m4.makeScale(half < 1 ? .52 : 1, 1, 1).setPosition(half < 1 ? x + (x < 0 ? .22 : -.22) : x, -H / 2 + .24 + r * (bh + .07), -.08 + f * .03);
    bricks.setMatrixAt(n, m4); bricks.setColorAt(n++, col.set('#A9583A').offsetHSL((f - .5) * .02, 0, (f - .5) * .09));
  }
  bricks.count = n; bricks.castShadow = bricks.receiveShadow = true; root.add(bricks);

  const mix = k => new THREE.Color('#F4F2EC').lerp(new THREE.Color(state.colour.hex), k);
  const mats = [
    std('#CFC8B8', { roughness: 1 }), std('#FBFAF6', { roughness: .85 }),
    std(mix(.62), { roughness: .8 }), std(mix(1), { roughness: .4 }),
  ];
  const slabs = mats.map((mat, i) => {
    const x0 = -W / 2 + (i + 1) * 1.32, w = W / 2 - x0, g = new THREE.Group();
    g.add(mesh(rbox(w, H - .02 * i, .09, .03), mat, x0 + w / 2, 0, .14 + i * .1));
    root.add(g); return g;
  });
  const kit = { metal: std('#C9CDCB', { metalness: .85, roughness: .3 }), grip: std('#1E2827') };
  const rol = roller(mats[3], kit.metal, kit.grip, .82); root.add(rol);

  let p = 0, shown = 0, raf = 0, w = 0, h = 0;
  const smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  function frame() {
    raf = 0;
    shown += (p - shown) * .16;
    if (Math.abs(p - shown) < .0005) shown = p;
    slabs.forEach((g, i) => {
      const t = smooth((shown * 5 - (i + 1) + .35) / .8);
      g.position.set((1 - t) * 3.4, (1 - t) * .4, (1 - t) * 3.2); g.rotation.y = (1 - t) * -.7;
      g.visible = t > .01; g.scale.setScalar(.82 + t * .18);
    });
    const t = smooth((shown * 5 - 3.9) / .5);
    rol.visible = t > .01;
    rol.position.set(2.2, 3.4 - t * 2.1 - Math.sin(shown * 26) * .5 * t, .95);
    rol.rotation.z = -.04;
    root.rotation.set(.07, .5 - shown * .95, 0);
    renderer.render(scene, cam);
    if (shown !== p) wake();
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function resize() {
    [w, h] = fixed || [canvas.clientWidth, canvas.clientHeight]; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    cam.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(12));
    cam.position.set(0, .3, Math.max((fixed ? 4.2 : 5) / (half * cam.aspect), (fixed ? 3 : 3.7) / half)); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); wake();
  }
  new ResizeObserver(resize).observe(canvas); resize();
  return {
    set(v) { p = v; wake(); },
    snap(v) { p = shown = v; cancelAnimationFrame(raf); frame(); },
    recolour() { mats[2].color.copy(mix(.62)); mats[3].color.copy(mix(1)); wake(); },
  };
}

// Phones scroll past five still pictures instead of one pinned scene.
export function drawLayerStills(canvases) {
  const W = 480, H = 400, gl = document.createElement('canvas');
  const wall = createLayers(gl, [W, H]);
  const draw = () => canvases.forEach((c, i) => {
    wall.snap(i * .2 + .09);
    c.width = gl.width; c.height = gl.height;
    c.getContext('2d').drawImage(gl, 0, 0);
  });
  on('colour', () => { wall.recolour(); draw(); });
  draw();
}
