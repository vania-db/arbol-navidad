import * as THREE from '../vendor/three.module.js';
import { TREE_COLORS, BAUBLE_COLORS } from './data.js';

const col = (c) => BAUBLE_COLORS[c] || TREE_COLORS[c] || c;
const RIB = { gold: '#d9a93f', red: '#d6283a', green: '#1f9d6b', beige: '#eadcbc', white: '#ffffff', silver: '#c9ced2' };
const SZ = { s: 0.8, m: 1, l: 1.3 };
const rAt = (y) => Math.max(0.2, 1.55 - 0.4 * (y - 0.15));

function rng(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function mat(f, color) {
  const m = new THREE.MeshPhysicalMaterial({ color });
  if (f === 'glossy' || f === 'smooth') { m.roughness = 0.2; m.clearcoat = 1; }
  else if (f === 'matte') m.roughness = 0.9;
  else if (f === 'metal') { m.metalness = 1; m.roughness = 0.25; }
  else if (f === 'holo') { m.iridescence = 1; m.metalness = 0.6; m.roughness = 0.2; }
  else if (f === 'faceted') { m.flatShading = true; m.roughness = 0.25; m.metalness = 0.3; }
  return m;
}
function pattern(kind, color) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff8e8';
  if (kind === 'stripes') for (let i = 0; i < 64; i += 16) x.fillRect(i, 0, 7, 64);
  else for (let i = 8; i < 64; i += 16) for (let j = 8; j < 64; j += 16) { x.beginPath(); x.arc(i, j, 3.5, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function polyShape(n, r1, r2) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  return s;
}
const extrude = (shape, d = 0.05, m) => { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return new THREE.Mesh(g, m); };
const sph = (r, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })); m.position.set(x, y, z); return m; };

function makeTopper(kind) {
  const m = new THREE.MeshStandardMaterial({ color: '#e8b84a', emissive: '#7a4a08', metalness: 0.6, roughness: 0.3 });
  const g = new THREE.Group();
  if (kind === 'diamond') { const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), m); d.scale.y = 1.7; g.add(d); }
  else if (kind === 'heart') { const s = new THREE.Shape(); s.moveTo(0, -0.14); s.bezierCurveTo(-0.24, 0.02, -0.16, 0.24, 0, 0.12); s.bezierCurveTo(0.16, 0.24, 0.24, 0.02, 0, -0.14); g.add(extrude(s, 0.07, m)); }
  else if (kind === 'moon') {
    const s = new THREE.Shape(); const o = []; for (let t = 0.9; t <= Math.PI * 2 - 0.9; t += 0.1) o.push([0.2 * Math.cos(t), 0.2 * Math.sin(t)]);
    o.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p));
    for (let f = -1.35; f <= 1.35; f += 0.1) s.lineTo(0.09 + 0.16 * Math.cos(f), 0.16 * Math.sin(f));
    g.add(extrude(s, 0.07, m));
  } else if (kind === 'flower') { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), m); p.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0); g.add(p); } g.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), new THREE.MeshStandardMaterial({ color: '#d6283a', emissive: '#5a0a12' }))); }
  else g.add(extrude(polyShape(5, 0.24, 0.11), 0.07, m));
  return g;
}

export function makePlush(kind) {
  const g = new THREE.Group(), brown = kind === 'snowman' ? '#f4f1ea' : '#b58a5c';
  g.add(sph(0.2, brown, 0, 0.2, 0), sph(0.15, brown, 0, 0.47, 0.02));
  if (kind === 'snowman') {
    const n = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 10), new THREE.MeshStandardMaterial({ color: '#e8742a' })); n.rotation.x = Math.PI / 2; n.position.set(0, 0.47, 0.18); g.add(n);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 16), new THREE.MeshStandardMaterial({ color: '#1f9d6b' })); hat.position.y = 0.66; g.add(hat);
  } else {
    g.add(sph(0.05, brown, -0.12, 0.6, 0), sph(0.05, brown, 0.12, 0.6, 0), sph(0.06, '#e9d3b0', 0, 0.44, 0.14), sph(0.03, kind === 'reindeer' ? '#d6283a' : '#2b1a10', 0, 0.45, 0.2));
    if (kind === 'reindeer') [-1, 1].forEach((s) => { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), new THREE.MeshStandardMaterial({ color: '#6b4a2a' })); a.position.set(0.1 * s, 0.68, 0); a.rotation.z = -0.4 * s; g.add(a); });
  }
  [-0.08, 0.08].forEach((x) => g.add(sph(0.02, '#111', x, 0.5, 0.13)));
  const sc = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 20), new THREE.MeshStandardMaterial({ color: '#d6283a' })); sc.rotation.x = Math.PI / 2; sc.position.y = 0.33; g.add(sc);
  return g;
}

function line(g, y, c) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 6), new THREE.MeshBasicMaterial({ color: RIB[c] || RIB.gold })); s.position.y = y + 0.1; g.add(s); }

export function makeObject(type, o = {}) {
  const g = new THREE.Group(), c = col(o.color), k = SZ[o.size] || 1;
  if (type === 'gift') {
    const d = { cube: [0.4, 0.4, 0.4], tall: [0.3, 0.55, 0.3], flat: [0.5, 0.2, 0.5], hatbox: [0.4, 0.3, 0.4] }[o.shape] || [0.4, 0.4, 0.4];
    const m = o.material === 'stripes' || o.material === 'dots' ? new THREE.MeshStandardMaterial({ map: pattern(o.material, c), roughness: 0.6 }) : mat(o.material, c);
    const b = new THREE.Mesh(o.shape === 'hatbox' ? new THREE.CylinderGeometry(0.22, 0.22, d[1], 32) : new THREE.BoxGeometry(...d), m); b.position.y = d[1] / 2; g.add(b);
    if (RIB[o.ribbon]) {
      const rm = new THREE.MeshStandardMaterial({ color: RIB[o.ribbon], metalness: 0.5, roughness: 0.3 });
      [[d[0] + 0.01, d[1] + 0.01, 0.06], [0.06, d[1] + 0.01, d[2] + 0.01]].forEach((s) => { const r = new THREE.Mesh(new THREE.BoxGeometry(...s), rm); r.position.y = d[1] / 2; g.add(r); });
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 8, 16), rm); bow.position.y = d[1] + 0.05; bow.rotation.x = Math.PI / 2; g.add(bow);
    }
    return g;
  }
  if (type === 'envelope') {
    const pc = o.paper === 'kraft' ? '#b99a6b' : c, pm = mat(o.paper === 'kraft' ? 'matte' : o.paper, pc);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.02), pm); g.add(b);
    const f = new THREE.Shape(); f.moveTo(-0.18, 0.12); f.lineTo(0.18, 0.12); f.lineTo(0, -0.02);
    const fl = extrude(f, 0.012, pm); fl.position.z = 0.016; g.add(fl);
    const sc = { heart: '#d6283a', star: '#d9a93f', wax: '#8a1020', snow: '#f6efe0' }[o.seal] || '#d6283a';
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.015, 20), new THREE.MeshStandardMaterial({ color: sc, roughness: 0.4 })); s.rotation.x = Math.PI / 2; s.position.set(0, -0.02, 0.04); g.add(s);
    line(g, 0.12, o.string); g.scale.setScalar(k); return g;
  }
  if (type === 'boot') {
    const lm = o.pattern === 'plain' ? mat('matte', c) : new THREE.MeshStandardMaterial({ map: pattern(o.pattern, c), roughness: 0.8 });
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), lm); leg.position.y = 0.06; g.add(leg);
    const ft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.16), lm); ft.position.set(0.06, -0.13, 0); g.add(ft);
    const cf = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.06, 0.19), mat('matte', { white: '#fffaf0', beige: '#e3d3b0', red: '#d6283a' }[o.cuff] || '#fffaf0')); cf.position.y = 0.2; g.add(cf);
    if (RIB[o.bell]) { const bl = sph(0.03, RIB[o.bell], 0, 0.2, 0.1); bl.material = new THREE.MeshStandardMaterial({ color: RIB[o.bell], metalness: 1, roughness: 0.2 }); g.add(bl); }
    line(g, 0.23, 'gold'); g.scale.setScalar(k); return g;
  }
  if (type === 'bauble') {
    const r = 0.11 * k, geo = o.finish === 'faceted' ? new THREE.IcosahedronGeometry(r, 1) : new THREE.SphereGeometry(r, 24, 20);
    g.add(new THREE.Mesh(geo, mat(o.finish, c)));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.035, 12), new THREE.MeshStandardMaterial({ color: RIB[o.cap] || RIB.gold, metalness: 1, roughness: 0.25 })); cap.position.y = r + 0.01; g.add(cap);
    if (o.ribbon === 'bow') { const bw = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 12), new THREE.MeshStandardMaterial({ color: '#d6283a' })); bw.position.y = r + 0.05; g.add(bw); }
    if (o.ribbon !== 'none') line(g, r + 0.03, 'gold');
    return g;
  }
  const n = Number(o.points) || 5, gl = { low: 0.2, mid: 0.6, high: 1.1 }[o.glow] ?? 0.6;
  const st = extrude(polyShape(n, 0.14 * k, 0.065 * k), 0.04, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: gl, roughness: 0.3 })); g.add(st);
  if (o.tail !== 'none') { const t = new THREE.Mesh(new THREE.CylinderGeometry(o.tail === 'ribbon' ? 0.02 : 0.004, 0.004, 0.2, 6), new THREE.MeshBasicMaterial({ color: o.tail === 'ribbon' ? '#d6283a' : RIB.gold })); t.position.y = 0.14 * k + 0.1; g.add(t); }
  return g;
}

function slot(k, type) {
  const a = k * 2.4;
  if (type === 'gift') { const r = 1.85 + 0.3 * (k % 2); return [new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), a]; }
  const y = 0.8 + ((k * 0.37) % 1.7), r = rAt(y) + 0.15;
  return [new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), a];
}

export function createScene(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.toneMapping = THREE.ACESFilmicToneMapping;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  cam.position.set(0, 2.7, 7.6); cam.lookAt(0, 1.5, 0);
  const envS = new THREE.Scene();
  envS.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x6d7a68, side: THREE.BackSide })));
  [[5, 8, 5], [-6, 4, -3], [0, -2, 8]].forEach((p) => { const l = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ color: 0xfff2d6, side: THREE.DoubleSide })); l.position.set(...p); l.lookAt(0, 0, 0); envS.add(l); });
  S.environment = new THREE.PMREMGenerator(R).fromScene(envS).texture;
  S.add(new THREE.HemisphereLight(0xfff0d8, 0x0b2a1d, 0.8));
  const key = new THREE.DirectionalLight(0xfff2d6, 2); key.position.set(4, 6, 5); S.add(key);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.2, 64), new THREE.MeshStandardMaterial({ color: '#e9dcc0', roughness: 0.9 })); floor.position.y = -0.1; S.add(floor);
  [[3.3, 0xd6283a], [2.95, 0x1f9d6b]].forEach(([r, c]) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 8, 160), new THREE.MeshBasicMaterial({ color: c })); t.rotation.x = Math.PI / 2; t.position.y = 0.01; S.add(t); });
  const snow = new THREE.BufferGeometry(), sp = new Float32Array(250 * 3);
  for (let i = 0; i < sp.length; i += 3) { sp[i] = (Math.random() - 0.5) * 9; sp[i + 1] = Math.random() * 6; sp[i + 2] = (Math.random() - 0.5) * 9; }
  snow.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  S.add(new THREE.Points(snow, new THREE.PointsMaterial({ color: 0xf6efe0, size: 0.045, transparent: true, opacity: 0.8 })));

  const world = new THREE.Group(), items = new THREE.Group(); S.add(world); world.add(items);
  let tree = null, twinkle = [], preview = null, plush = null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setTree(cfg, seed) {
    if (tree) world.remove(tree);
    tree = new THREE.Group(); twinkle = [];
    const rnd = rng(seed + JSON.stringify(cfg)), tm = mat(cfg.finish, TREE_COLORS[cfg.color] || '#1f5a43');
    for (let i = 0; i < 6; i++) {
      const rb = 1.5 - 0.22 * i, y0 = 0.15 + i * 0.45;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(rb * 0.62, rb, 0.55, 48), tm); t.position.y = y0 + 0.275; tree.add(t);
      for (let j = 0; j < 4; j++) {
        const a = rnd() * 6.283, cc = cfg.baubleColors[Math.floor(rnd() * cfg.baubleColors.length)];
        const geo = cfg.baubleStyle === 'faceted' ? new THREE.IcosahedronGeometry(0.085, 1) : new THREE.SphereGeometry(0.085, 16, 14);
        const b = new THREE.Mesh(geo, mat(cfg.baubleStyle, col(cc))); b.position.set(Math.cos(a) * (rb + 0.01), y0 + 0.06, Math.sin(a) * (rb + 0.01)); tree.add(b);
      }
    }
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.3, 16), new THREE.MeshStandardMaterial({ color: '#4a2d1b' })); tr.position.y = 0.05; tree.add(tr);
    if (cfg.lights !== 'off') for (let i = 0; i < 70; i++) {
      const t = i / 69, y = 0.25 + t * 2.55, a = t * Math.PI * 12;
      const lc = cfg.lights === 'festive' ? [0xff3b4e, 0x3bff9b, 0xffe9b0][i % 3] : 0xffd98a;
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), new THREE.MeshBasicMaterial({ color: lc }));
      l.position.set(Math.cos(a) * (rAt(y) + 0.04), y, Math.sin(a) * (rAt(y) + 0.04)); tree.add(l); twinkle.push(l);
    }
    const tp = makeTopper(cfg.topper); tp.position.y = 3.18; tree.add(tp);
    world.add(tree);
  }
  function place(obj, k, type) {
    const w = new THREE.Group(); w.add(obj); const [p, a] = slot(k, type);
    w.position.copy(p); w.rotation.y = Math.PI / 2 - a; return w;
  }
  function setLetters(list) {
    items.clear();
    list.forEach((l, k) => items.add(place(makeObject(l.object_type, l.object_config), k, l.object_type)));
  }
  function setPreview(type, opts) {
    if (preview) { items.remove(preview); preview = null; }
    if (type) { preview = place(makeObject(type, opts), items.children.length, type); items.add(preview); }
  }
  function showPlush(kind) {
    if (plush) { S.remove(plush); plush = null; }
    if (kind) { plush = makePlush(kind); plush.scale.setScalar(3); S.add(plush); }
  }
  function resize() {
    const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h;
    const desk = w > 800; cam.setViewOffset(w, h, desk ? Math.min(210, w * 0.15) : 0, desk ? 0 : h * 0.16, w, h); cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  let last = performance.now(), t = 0;
  R.setAnimationLoop((now) => {
    const dt = Math.min((now - last) / 1000, 0.1); last = now; t += dt;
    if (!reduce) {
      world.rotation.y = t * 0.22;
      twinkle.forEach((m, i) => m.scale.setScalar(0.8 + 0.4 * Math.sin(t * 3 + i)));
      const p = snow.attributes.position; for (let i = 1; i < p.array.length; i += 3) { p.array[i] -= dt * 0.4; if (p.array[i] < 0) p.array[i] = 6; } p.needsUpdate = true;
      if (preview) preview.scale.setScalar(1 + 0.08 * Math.sin(t * 5));
      if (plush) { plush.rotation.y = t; plush.position.set(0, 1.1 + 0.08 * Math.sin(t * 2), 3.2); }
    } else if (plush) plush.position.set(0, 1.1, 3.2);
    R.render(S, cam);
  });
  return { setTree, setLetters, setPreview, showPlush };
}
