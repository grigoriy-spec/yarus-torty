// 3D-здание кондитерской: кирпичный фасад, витрина с тортами, маркиза, вывеска, улица вокруг
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader.js';
import {LOGO, CAKE, TI} from './generated.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {profile, dripGeo, rnd} from './cake.js';
import {spring, smooth, near, quality, weak} from './motion.js';
import {SP, FL, rub} from './data.js';

const TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion: reduce)');
const W = 6.4, D = 4.6, H = 4.6, F = D / 2;                    // ширина, глубина, высота, плоскость фасада

// ---------- текстуры ----------
function canvas(w, h, draw, {repeat, color = true} = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
const grain = (g, w, h, n, r, a = .1) => { for (let i = 0; i < n; i++) { g.fillStyle = r() > .5 ? `rgba(255,255,255,${r() * a})` : `rgba(40,10,30,${r() * a})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); } };
function bricks(base, joint, bump) {                          // крашеный кирпич, плитка 1×1 м
  return canvas(1024, 1024, (g, w, h) => {
    const r = rnd(31), rows = 12, cols = 4, bw = w / cols, bh = h / rows; g.fillStyle = bump ? '#444' : joint; g.fillRect(0, 0, w, h);
    for (let y = 0; y < rows; y++) for (let x = -1; x <= cols; x++) {
      const seed = rnd(1 + y * 97 + ((x + cols) % cols) * 13), v = (seed(), seed()), X = (x + (y % 2 ? .5 : 0)) * bw + 5, Y = y * bh + 5;
      if (bump) { const q = 190 + v * 50 | 0; g.fillStyle = `rgb(${q},${q},${q})`; } else { const c = new THREE.Color(base); c.offsetHSL((v - .5) * .012, (v - .5) * .1, (v - .5) * .055); g.fillStyle = '#' + c.getHexString(); }
      g.beginPath(); g.roundRect(X, Y, bw - 10, bh - 10, 7); g.fill();
    }
    grain(g, w, h, 5000, r, bump ? .25 : .09);
  }, {repeat: [.75, .75], color: !bump});
}
const wood = (a, b) => canvas(512, 512, (g, w, h) => { const r = rnd(5); g.fillStyle = a; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { g.strokeStyle = b; g.globalAlpha = .08 + r() * .22; g.lineWidth = 1 + r() * 3; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + r() * 16 - 8, w * .6, y + r() * 16 - 8, w, y); g.stroke(); } }, {repeat: [1, 1]});

// собираем по частям и отдаём браузеру время, чтобы страница не подвисала
let slice = 0; const rest = async () => { if (performance.now() - slice > 6) { await new Promise(r => setTimeout(r)); slice = performance.now(); } };

export async function createShop(host, onReady) {
  await rest();
  const renderer = new THREE.WebGLRenderer({antialias: !weak, alpha: true});
  const Q = quality(renderer); renderer.shadowMap.enabled = true; renderer.shadowMap.type = weak ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .95;
  const el = renderer.domElement; host.append(el);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 80);
  await rest(); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .36; pm.dispose();
  const sun = new THREE.DirectionalLight('#ffe7cf', 1.9); sun.position.set(-6, 9, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, {left: -7, right: 7, top: 7, bottom: -5, far: 30});
  const sky = new THREE.HemisphereLight('#a9bbff', '#5b3a55', .6), back = new THREE.DirectionalLight('#b7c4ff', .8); back.position.set(6, 5, -8);
  const lamp = new THREE.PointLight('#ffc983', 16, 6, 1.6); lamp.position.set(-.7, 2.75, .7);
  const lamp2 = new THREE.PointLight('#ffc983', 6, 4, 1.7); lamp2.position.set(1.9, 2.6, .9); scene.add(sun, sky, back);

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: .7, ...o}), gloss = (color, {clearcoat = .7, ...o} = {}) => weak ? new THREE.MeshStandardMaterial({color, roughness: .3, ...o}) : new THREE.MeshPhysicalMaterial({color, roughness: .3, clearcoat, ...o});
  await rest(); const bA = bricks('#f3a7bd', '#e2bcc6'); await rest(); const bB = bricks('', '', true); await rest(); const bC = bricks('#b5564f', '#d8c3b6'); await rest();
  const M = {
    brick: mat('#fff', {map: bA, bumpMap: weak ? null : bB, bumpScale: 2.2, roughness: .85}), chim: mat('#fff', {map: bC, roughness: .9}), steel: mat('#d5d9e6', {metalness: .9, roughness: .3}),
    plaster: mat('#fff', {side: THREE.BackSide, roughness: .85, map: canvas(256, 1024, (g, w, h) => {      // стена зала: розовые панели, рейка, кремовый верх
      const y = m => h - m / H * h; g.fillStyle = '#ffeed6'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7ddc0'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 26, y(1.08)); g.fillStyle = '#ee9db4'; g.fillRect(0, y(1.02), w, h); g.strokeStyle = '#d97f9a'; g.lineWidth = 4; for (let i = 0; i < 2; i++) g.strokeRect(i * 128 + 16, y(.9), 96, y(.28) - y(.9)); g.fillStyle = '#fffaf3'; g.fillRect(0, y(1.08), w, y(1.0) - y(1.08)); g.fillRect(0, y(.24), w, h);
    }, {repeat: [1, 1 / H]})}),
    trim: mat('#fdf4ee', {roughness: .55}), stone: mat('#8f93ad', {roughness: .9}), navy: gloss('#1d2678', {roughness: .38}), rose: gloss('#d92c60', {roughness: .4}),
    gold: new THREE.MeshStandardMaterial({color: '#f0b848', metalness: 1, roughness: .26, emissive: '#7a4a00', emissiveIntensity: .35}), brass: mat('#c9973c', {metalness: 1, roughness: .3}), dark: mat('#23263c', {roughness: .5, metalness: .5}),
    glass: new THREE.MeshStandardMaterial({color: '#dfe9ff', transparent: true, opacity: .16, roughness: .03, metalness: .1, envMapIntensity: 2.6, depthWrite: false, side: THREE.DoubleSide}),
    wood: mat('#fff', {map: wood('#b9793f', '#5d3212'), roughness: .55}), wall: mat('#ffeccb', {roughness: .9}), glow: mat('#fff3d8', {emissive: '#ffcf85', emissiveIntensity: 2.4}),
    red: mat('#e02f64', {roughness: .92, side: THREE.DoubleSide}), white: mat('#fffaf5', {roughness: .92, side: THREE.DoubleSide}), leaf: mat('#4f9150', {roughness: .75, side: THREE.DoubleSide}), leaf2: mat('#6fae58', {roughness: .75, side: THREE.DoubleSide}),
    pot: mat('#d9763f', {roughness: .85}), soil: mat('#3d2a22'), china: gloss('#ffffff', {roughness: .2}), roof: mat('#5a5f7c', {roughness: .95}),
    pave: mat('#fff', {map: canvas(1024, 1024, (g, w, h) => { const r = rnd(77); g.fillStyle = '#6c7090'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 150 + r() * 26; g.fillStyle = `rgb(${v},${v + 2},${v + 22})`; g.beginPath(); g.roundRect(x * 256 + 5, y * 256 + 5, 246, 246, 10); g.fill(); } grain(g, w, h, 9000, r, .13); }, {repeat: [.42, .42]}), roughness: .92}),
    tile: mat('#fff', {map: canvas(256, 256, g => { g.fillStyle = '#fff6ec'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e79bb1'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); }, {repeat: [7, 5]}), roughness: .35})
  };
  const tints = {}, tint = (c, o = {}, k = c + JSON.stringify(o)) => tints[k] ||= gloss(c, o);   // одинаковые цвета делят материал
  await rest();
  const world = new THREE.Group(), lid = new THREE.Group(), leaf = new THREE.Group(); scene.add(world); world.add(lamp, lamp2, lid); lid.add(leaf); let root = world;   // lid снимается, leaf — створка двери
  const add = (g, m, x = 0, y = 0, z = 0, p = root, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
  const box = (w, h, d, m, x, y, z, p, r = .02) => add(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  const cyl = (a, b, h, m, x, y, z, p, n = 24) => add(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z, p);
  const lathe = (pts, m, x, y, z, p) => add(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), 40), m, x, y, z, p);
  const group = (x, y, z, ry = 0, p = root) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
  function many(g, m, list, p = root) { const im = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D(); list.forEach((v, i) => { o.position.set(v[0], v[1], v[2]); o.scale.setScalar(v[3]); o.rotation.set(v[4] || 0, v[5] || 0, v[6] || 0, 'YXZ'); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; p.add(im); }
  const rect = (s, x, y, w, h) => { s.moveTo(x, y); s.lineTo(x + w, y); s.lineTo(x + w, y + h); s.lineTo(x, y + h); s.closePath(); return s; };

  // ---------- земля ----------
  { const s = new THREE.Shape(), w = 4.7, d = 4.35, r = .7; s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d);
    const g = new THREE.ExtrudeGeometry(s, {depth: .28, bevelSize: .06, bevelThickness: .06, bevelSegments: 3}); g.rotateX(-Math.PI / 2); add(g, [M.pave, M.stone], 0, -.34, -.55 + .9); }

  // ---------- стены ----------
  const T = .24, win = [-2.75, .92, 3.75, 1.95], door = [1.5, .14, 1.2, 2.75];
  const wall = (w, holes, x, z, ry) => { const s = rect(new THREE.Shape(), -w / 2, 0, w, H); for (const q of holes) s.holes.push(rect(new THREE.Path(), ...q)); const o = add(new THREE.ExtrudeGeometry(s, {depth: T, bevelEnabled: false}), M.brick, x, 0, z), i = add(new THREE.ShapeGeometry(s), M.plaster, x, 0, z); o.rotation.y = i.rotation.y = ry; i.translateZ(-.008); };
  const sideWin = [-.6, 1.25, 1.3, 1.5];
  root = lid; wall(W, [win, door], 0, F - T, 0); root = world; await rest(); wall(W, [[-2.35, .14, 1.05, 2.25], [.5, 1.4, 1.5, 1.1]], 0, -F + T, Math.PI);
  wall(D - .02, [sideWin], W / 2 - T, 0, Math.PI / 2); wall(D - .02, [sideWin], -W / 2 + T, 0, -Math.PI / 2);
  box(W - .4, .06, D - .4, M.tile, 0, .1, 0, world, 0); box(W - .44, .1, D - .44, M.roof, 0, 4.2, 0, lid, 0); box(W - .5, .05, D - .5, M.wall, 0, 3.35, 0, lid, 0);
  for (const [w, d, x, z] of [[W + .1, .07, 0, F + .02], [W + .1, .07, 0, -F - .02], [.07, D + .1, W / 2 + .02, 0], [.07, D + .1, -W / 2 - .02, 0]]) {
    if (z === F + .02) { box(4.62, .5, .08, M.stone, -.85, .25, z, lid); box(.46, .5, .08, M.stone, 2.97, .25, z, lid); } else if (z < 0) { box(2.35, .5, .08, M.stone, -2.03, .25, z); box(.8, .5, .08, M.stone, 2.8, .25, z); box(1.12, .5, .08, M.stone, -.3, .25, z); } else box(w, .5, d, M.stone, x, .25, z);
  }
  // карниз с сухариками и парапет
  root = lid; await rest();
  for (const [y, h, o] of [[4.32, .1, .07], [4.5, .16, .2], [4.62, .1, .27]]) box(W + o * 2, h, D + o * 2, M.trim, 0, y, 0, root, .03);
  { const cap = new THREE.Shape(); rect(cap, -W / 2 - .27, -F - .27, W + .54, D + .54); cap.holes.push(rect(new THREE.Path(), -W / 2 + .22, -F + .22, W - .44, D - .44)); const g = new THREE.ExtrudeGeometry(cap, {depth: .22, bevelEnabled: false}); g.rotateX(-Math.PI / 2); add(g, M.trim, 0, 4.66, 0); box(W - .4, .03, D - .4, M.roof, 0, 4.685, 0, root, 0); }
  { const g = new RoundedBoxGeometry(1, 1, 1, 1, .08); g.scale(.12, .11, .12); const L = []; for (let i = 0; i <= 24; i++) { const x = -W / 2 + .05 + i * (W - .1) / 24; L.push([x, 4.4, F + .1, 1], [x, 4.4, -F - .1, 1]); } for (let i = 1; i < 18; i++) { const z = -F + i * D / 18; L.push([W / 2 + .1, 4.4, z, 1], [-W / 2 - .1, 4.4, z, 1]); } many(g, M.trim, L); }
  // светлые угловые камни
  root = world; await rest();
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (let i = 0; i < 12; i++) { const l = i % 2 ? .34 : .5; box(l, .27, .05, M.trim, x * (W / 2 - l / 2 + .03), .66 + i * .31, z * (F + .015), z > 0 ? lid : world, .015); box(.05, .27, i % 2 ? .5 : .34, M.trim, x * (W / 2 + .015), .66 + i * .31, z * (F - (i % 2 ? .25 : .17) + .03), world, .015); }

  // ---------- окна и двери ----------
  function frame([x, y, w, h], m, cols, rows, p, sill = true) {
    const b = .1, cx = x + w / 2, cy = y + h / 2; box(w + .1, b, .38, m, cx, y + h, -.1, p); box(w + .1, b, .38, m, cx, y, -.1, p); box(b, h, .38, m, x, cy, -.1, p); box(b, h, .38, m, x + w, cy, -.1, p);
    for (let i = 1; i < cols; i++) box(.05, h, .08, m, x + w * i / cols, cy, -.06, p, .01); for (const v of rows) box(w, .05, .08, m, cx, y + h * v, -.06, p, .01);
    add(new THREE.PlaneGeometry(w, h), M.glass, cx, cy, -.05, p, false); if (sill) box(w + .34, .09, .42, M.trim, cx, y - .08, .06, p, .02);
  }
  await rest(); const front = group(0, 0, F, 0, lid), rear = group(0, 0, -F, Math.PI); frame(win, M.trim, 3, [.78], front); frame([.5, 1.4, 1.5, 1.1], M.trim, 2, [], rear);
  for (const s of [1, -1]) { const g = group(s * W / 2, 0, 0, s * Math.PI / 2); frame(sideWin, M.trim, 2, [.5], g); box(1.62, .16, .12, M.trim, .05, 2.86, .04, g, .02); }
  function leafDoor(p, x, y, w, h, glass, L) {                   // дверь: филёнки, стекло, ручка
    box(.09, h, .3, M.trim, x - w / 2, y + h / 2, -.05, p); box(.09, h, .3, M.trim, x + w / 2, y + h / 2, -.05, p); box(w + .18, .1, .3, M.trim, x, y + h, -.05, p);
    const iw = w - .1, d = .08, z = -.08; if (L) { L.position.set(x + iw / 2, 0, F + z); p = group(-x - iw / 2, 0, -z, 0, L); } if (!glass) { box(iw, h - .05, d, M.navy, x, y + h / 2, z, p); box(iw * .7, .8, .03, M.navy, x, y + .6, z + .05, p, .012); box(iw * .7, .75, .03, M.navy, x, y + 1.6, z + .05, p, .012); }
    else { box(.17, h - .05, d, M.navy, x - iw / 2 + .085, y + h / 2, z, p); box(.17, h - .05, d, M.navy, x + iw / 2 - .085, y + h / 2, z, p); box(iw, .18, d, M.navy, x, y + h - .13, z, p); box(iw, .72, d, M.navy, x, y + .38, z, p); box(iw - .5, .4, .04, M.navy, x, y + .4, z + .045, p, .015); add(new THREE.PlaneGeometry(iw - .3, h - .9), M.glass, x, y + 1.62, z, p, false); }
    const hx = x - iw / 2 + .09; cyl(.018, .018, .5, M.brass, hx, y + 1.15, z + .13, p); for (const q of [-.2, .2]) { const c = cyl(.014, .014, .1, M.brass, hx, y + 1.15 + q, z + .08, p); c.rotation.x = Math.PI / 2; }
  }
  leafDoor(front, door[0] + .6, .14, 1.1, 2.7, true, leaf); leafDoor(rear, -2.35 + .525, .14, .97, 2.2, false);
  box(1.6, .13, .62, M.stone, 2.1, .06, F + .3); box(1.3, .09, .4, M.stone, 1.82, .045, -F - .22);
  add(new THREE.BoxGeometry(1.02, .015, .42), mat('#fff', {map: canvas(512, 210, (g, w, h) => { g.fillStyle = '#7b2747'; g.fillRect(0, 0, w, h); grain(g, w, h, 5000, rnd(3), .3); g.strokeStyle = '#ffd9a0'; g.lineWidth = 8; g.strokeRect(18, 18, w - 36, h - 36); g.fillStyle = '#ffe3b8'; g.font = "600 64px Commissioner,sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Заходите!', w / 2, h / 2 + 4); }), roughness: 1}), 2.1, .135, F + .32);
  box(4.1, .34, .07, M.rose, -.87, .7, F + .05, lid, .02); await rest();

  // ---------- таблички с иконками Tabler ----------
  const plate = (w, h, px, draw, m = {}) => { const t = canvas(w * px, h * px, (g, W, H) => { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, W, H); }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat('#fff', {map: t, roughness: .5, ...m})); };
  const ti = (g, n, x, y, s, c) => { g.save(); g.fillStyle = c; g.font = `${s}px "tabler-icons"`; g.fillText(TI[n], x, y); g.restore(); }, txt = (g, s, x, y, z, c, w = 600, f = 'Commissioner,sans-serif') => { g.fillStyle = c; g.font = `${w} ${z}px ${f}`; g.fillText(s, x, y); };
  { const o = plate(.62, .4, 600, (g, w, h) => { g.fillStyle = '#fffaf3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d92c60'; g.lineWidth = 10; g.strokeRect(13, 13, w - 26, h - 26); txt(g, 'Открыто', w / 2, h * .34, 72, '#1d2678'); ti(g, 'clock', w * .2, h * .69, 58, '#d92c60'); txt(g, '10:00–20:00', w * .59, h * .7, 43, '#1d2678', 500); }); o.position.set(2.1, 1.95, F - .04); lid.add(o); leaf.updateWorldMatrix(true, true); leaf.attach(o); const b = o.clone(); b.rotation.y = Math.PI; b.position.z -= .004; leaf.add(b); }
  { const g = group(2.97, 2.35, F + .03, 0, lid); box(.36, .36, .035, M.navy, 0, 0, 0, g, .015); const o = plate(.32, .32, 600, (c, w, h) => { c.fillStyle = '#1d2678'; c.fillRect(0, 0, w, h); txt(c, '7', w / 2, h * .42, 120, '#fff', 400, "'Yeseva One',serif"); txt(c, 'Бисквитный пер.', w / 2, h * .84, 21, '#fff'); }); o.position.z = .019; g.add(o); }
  { // меловой штендер
    const g = group(1.0, 0, 3.75, -.22), art = (c, w, h) => { c.fillStyle = '#27302f'; c.fillRect(0, 0, w, h); grain(c, w, h, 3000, rnd(9), .12); ti(c, 'cake', w / 2, h * .25, 170, '#ffd24d'); txt(c, 'Торты', w / 2, h * .52, 84, '#fff', 400, "'Yeseva One',serif"); txt(c, 'на заказ', w / 2, h * .66, 54, '#ffc2d4'); ti(c, 'heart', w * .3, h * .85, 52, '#ff7aa8'); ti(c, 'gift', w * .5, h * .85, 52, '#59d8e6'); ti(c, 'heart', w * .7, h * .85, 52, '#ff7aa8'); };
    for (const s of [1, -1]) { const q = new THREE.Group(); q.position.set(0, .56, s * .16); q.rotation.set(-s * .2, 0, 0); g.add(q); box(.74, 1.12, .05, M.wood, 0, 0, 0, q, .015); const o = plate(.62, .96, 500, art); o.position.z = s * .027; if (s < 0) o.rotation.y = Math.PI; o.receiveShadow = true; q.add(o); } }

  // ---------- вывеска ----------
  const loader = new SVGLoader(), sign = group(-.05, 3.79, F + .08, 0, lid); await rest();
  box(3.7, .82, .14, M.navy, 0, 0, 0, sign, .06); box(3.8, .92, .08, M.brass, 0, 0, -.04, sign, .04);
  { const shapes = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${LOGO}"/></svg>`).paths.flatMap(p => SVGLoader.createShapes(p)), g = new THREE.ExtrudeGeometry(shapes, {depth: 9, bevelSize: .9, bevelThickness: 1.4, bevelSegments: 3, curveSegments: 14}); g.computeBoundingBox(); const b = g.boundingBox.clone(), k = .0062; g.translate(-b.min.x, -(b.max.y + b.min.y) / 2, 0); g.scale(k, k, k); const w = (b.max.x - b.min.x) * k, all = w + .72; add(g, M.gold, -all / 2 + .72, 0, .075, sign);
    const icon = group(-all / 2 + .27, .01, .13, 0, sign), s = .6 / 24;   // значок cake из Tabler, согнутый из трубки
    for (const d of CAKE) for (const path of loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths) for (const sub of path.subPaths) { const pts = sub.getPoints(14).map(p => new THREE.Vector3((p.x - 12) * s, (12 - p.y) * s, 0)).filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > .002); if (pts.length > 1) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .1), pts.length * 3, .021, 10), M.gold, 0, 0, 0, icon); } }
  for (const x of [-1.25, 0, 1.25]) { const c = new THREE.CatmullRomCurve3([[x, .56, -.04], [x, .72, .16], [x, .72, .4], [x, .6, .5]].map(q => new THREE.Vector3(...q))); add(new THREE.TubeGeometry(c, 20, .018, 8), M.dark, 0, 0, 0, sign); const o = lathe([[.03, .09], [.05, .07], [.13, 0], [.12, 0], [.04, .06]], M.dark, x, .5, .52, sign); o.material.side = THREE.DoubleSide; add(new THREE.SphereGeometry(.05, 14, 10), M.glow, x, .52, .52, sign, false); }

  // ---------- маркиза ----------
  await rest(); root = lid;
  { const n = 14, w = 6.1 / n, z0 = F + .02, Y = t => 3.24 - .4 * t - .07 * Math.sin(t * Math.PI), Z = t => z0 + 1.05 * t;
    for (let i = 0; i < n; i++) { const x = -3.05 + i * w, m = i % 2 ? M.white : M.red, g = new THREE.PlaneGeometry(w, 1, 1, 12), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const t = .5 - p.getY(j); p.setXYZ(j, x + w / 2 + p.getX(j), Y(t), Z(t)); } g.computeVertexNormals(); add(g, m);
      const s = new THREE.Shape(); s.moveTo(0, .02); s.lineTo(w, .02); s.lineTo(w, -.14); s.absarc(w / 2, -.14, w / 2, 0, Math.PI, true); s.lineTo(0, .02); add(new THREE.ExtrudeGeometry(s, {depth: .012, bevelEnabled: false, curveSegments: 14}), m, x, Y(1), Z(1)); }
    for (const x of [-3.05, 3.05]) { const s = new THREE.Shape(); s.moveTo(-z0, 3.24); for (let k = 1; k <= 12; k++) s.lineTo(-Z(k / 12), Y(k / 12)); s.lineTo(-Z(1), Y(1) - .14); s.lineTo(-z0, Y(1) - .14); const o = add(new THREE.ShapeGeometry(s), M.red, x, 0, 0); o.rotation.y = Math.PI / 2; }
    const bar = cyl(.025, .025, 6.1, M.brass, 0, Y(1) + .01, Z(1) - .02); bar.rotation.z = Math.PI / 2; box(6.2, .1, .1, M.trim, 0, 3.27, z0 + .02); }

  // ---------- внутри ----------
  box(4.3, .07, .72, M.wood, -.87, .93, 1.7, world, .02); box(4.2, .85, .66, M.wall, -.87, .5, 1.7, world, 0); box(3.55, .045, .42, M.wood, -.87, 1.86, 1.62, world, .015); for (const x of [-2.5, -.87, .76]) for (const z of [1.44, 1.8]) cyl(.014, .014, .92, M.brass, x, 1.41, z);
  root = lid; for (const x of [-2.1, -.87, .4, 2.1]) { cyl(.008, .008, .55, M.dark, x, 3.05, .55); lathe([[.02, .16], [.07, .13], [.17, 0], [.16, 0], [.05, .12]], M.brass, x, 2.66, .55).castShadow = false; add(new THREE.SphereGeometry(.06, 16, 12), M.glow, x, 2.69, .55, root, false); }
  root = world; await rest();
  function treat(x, y, z, R, h, coat, drip, tiers = 1, seed = 5) {   // торт на подставке
    const g = group(x, y, z), c = tint(coat, {roughness: .5, clearcoat: .2}), d = tint(drip, {roughness: .2, side: THREE.DoubleSide}); lathe([[0, 0], [R * .7, 0], [R * .66, .02], [.035, .05], [.03, .12], [R + .06, .15], [R + .07, .17], [0, .165]], M.china, 0, 0, 0, g);
    let Y = .17, r = R; for (let i = 0; i < tiers; i++) { add(new THREE.LatheGeometry(profile(r, h, .025), 48), c, 0, Y, 0, g); const k = .22, dg = dripGeo(r / k, h / k, false, seed + i, 150); dg.scale(k, k, k); add(dg, d, 0, Y, 0, g); Y += h; if (i < tiers - 1) r *= .64; }
    const n = Math.max(5, Math.round(r * 36)); for (let i = 0; i < n; i++) add(new THREE.SphereGeometry(.032, 12, 8), tint('#d4163f'), Math.sin(i / n * TAU) * r * .7, Y + .032, Math.cos(i / n * TAU) * r * .7, g);
  }
  treat(-2.3, .965, 1.72, .24, .24, '#9cc8ee', '#fffaf3', 1, 3); treat(-1.45, .965, 1.7, .27, .2, '#fff0d8', '#4a2012', 2, 8); treat(-.5, .965, 1.72, .25, .26, '#f6a9ba', '#d92c60', 1, 12); treat(.4, .965, 1.7, .25, .22, '#c8b1ea', '#fffaf3', 1, 21);
  treat(-2.2, 1.883, 1.62, .17, .17, '#f6a9ba', '#4a2012', 1, 31); treat(-1.35, 1.883, 1.62, .18, .18, '#a9dcc4', '#fffaf3', 1, 17); treat(-.45, 1.883, 1.62, .18, .17, '#5a2c1d', '#e2a04c', 1, 44); treat(.4, 1.883, 1.62, .17, .18, '#fff0d8', '#d92c60', 1, 52);

  await rest();
  { // стеклянный прилавок с тортами
    const x = -.3, z = -.45, w = 2.6; box(w, .5, .6, M.rose, x, .42, z, world, .03); box(w - .1, .12, .5, M.dark, x, .19, z); box(w + .06, .05, .66, M.trim, x, .69, z); box(w + .06, .05, .66, M.wood, x, 1.255, z);
    for (const i of [-1, 1]) for (const j of [-1, 1]) cyl(.014, .014, .54, M.brass, x + i * w / 2, .97, z + j * .3); box(w - .1, .02, .04, M.glow, x, 1.222, z + .24, world, 0).castShadow = false;
    add(new THREE.PlaneGeometry(w, .54), M.glass, x, .97, z + .31, world, false); for (const i of [-1, 1]) add(new THREE.PlaneGeometry(.6, .54), M.glass, x + i * w / 2, .97, z, world, false).rotation.y = Math.PI / 2;
    [['#fff0d8', '#d92c60'], ['#5a2c1d', '#e2a04c'], ['#a9dcc4', '#fffaf3'], ['#f6a9ba', '#4a2012'], ['#c8b1ea', '#fffaf3'], ['#9cc8ee', '#d92c60']].forEach((c, i) => { treat(x - 1.05 + i * .42, .715, z, .14, .15, c[0], c[1], 1, 61 + i); });
    box(.3, .05, .3, M.dark, .7, 1.31, z); const g = group(.7, 1.42, z - .03); g.rotation.x = -.3; box(.34, .22, .03, M.dark, 0, .03, 0, g); box(.3, .18, .01, tint('#59d8e6', {emissive: '#2aa7c4', emissiveIntensity: .5}), 0, .03, -.018, g, 0);   // касса
    treat(-1.25, 1.28, z, .16, .15, '#fffaf3', '#d92c60', 1, 80); for (let i = 0; i < 6; i++) cup(-.75 + (i % 3) * .11, 1.28, z - .06 + (i > 2 ? .12 : 0));
  }
  function cup(x, y, z, s = 1, p = root) { lathe([[0, 0], [.025 * s, 0], [.042 * s, .07 * s], [.037 * s, .07 * s], [.022 * s, .01], [0, .01]], M.china, x, y, z, p); }
  await rest();
  { // кухня: рабочий стол, миксер, кофемашина, печь
    const z = -1.79; box(3.2, .82, .48, M.trim, -.45, .54, z, world, .02); box(3.26, .06, .54, M.wood, -.45, .98, z + .01); for (let i = 0; i < 5; i++) { box(.56, .66, .03, M.navy, -1.73 + i * .64, .55, z + .245, world, .012); cyl(.01, .01, .2, M.brass, -1.52 + i * .64, .72, z + .28); }
    const m = group(-1.3, 1.01, z + .02, .25); box(.34, .05, .22, M.rose, .04, .025, 0, m); box(.1, .34, .12, M.rose, -.09, .2, 0, m, .04); box(.36, .12, .13, M.rose, .04, .4, 0, m, .05); lathe([[.03, 0], [.08, .02], [.115, .16], [.11, .16], [.07, .03], [0, .025]], M.steel, .13, .05, 0, m); cyl(.012, .012, .16, M.steel, .13, .3, 0, m);
    const c = group(.45, 1.01, z); box(.46, .36, .34, M.steel, 0, .18, 0, c, .04); box(.48, .06, .38, M.dark, 0, .39, 0, c); box(.36, .15, .06, M.dark, 0, .2, .16, c); for (const x of [-.09, .09]) { cyl(.022, .022, .07, M.brass, x, .2, .22, c); cup(x, .015, .22, .8, c); } box(.4, .02, .16, M.dark, 0, .008, .22, c, 0); for (let i = 0; i < 4; i++) cup(-.15 + i * .1, .42, 0, 1, c);
    const o = group(-2.5, 0, -1.72); box(.78, 2.05, .62, M.dark, 0, 1.16, 0, o, .03); for (const y of [.72, 1.45]) { box(.64, .56, .03, M.steel, 0, y, .31, o); box(.5, .36, .02, mat('#ff9a3c', {emissive: '#ff7a1c', emissiveIntensity: .75}), 0, y - .03, .325, o); const h = cyl(.014, .014, .52, M.brass, 0, y + .22, .37, o); h.rotation.z = Math.PI / 2; for (let i = 0; i < 3; i++) { const b = add(new THREE.SphereGeometry(.07, 14, 10), tint('#d98f3e', {roughness: .5}), -.15 + i * .15, y - .12, .335, o); b.scale.set(1, .75, .25); } }
    for (let i = 0; i < 4; i++) { const g = tint(['#fff', '#fff', '#ffd24d', '#fff'][i]); cyl(.026, .026, .012, M.dark, -.24 + i * .16, 1.98, .315, o).rotation.x = Math.PI / 2; }
    box(.52, .025, .3, M.steel, -.55, 1.025, z); for (let i = 0; i < 8; i++) { const x = -.73 + (i % 4) * .12, q = z - .07 + (i > 3 ? .14 : 0); cyl(.045, .033, .06, M.wood, x, 1.07, q, world, 14); add(new THREE.SphereGeometry(.05, 14, 10), tint(i % 2 ? '#f6a9ba' : '#fff3df', {roughness: .5}), x, 1.115, q); add(new THREE.SphereGeometry(.018, 10, 8), tint('#d4163f'), x, 1.17, q); }   // капкейки
  }
  await rest();
  { // полки с банками и коробками, меню над ними
    const z = -1.92, col = ['#9cc8ee', '#f6a9ba', '#ffd24d', '#a9dcc4', '#c8b1ea', '#6b3a24', '#f59e1b'], q = rnd(47); for (const y of [1.62, 2.06]) { box(1.5, .04, .26, M.wood, .38, y, z); for (const x of [-.2, .96]) box(.03, .14, .22, M.brass, x, y - .08, z);
      for (let i = 0; i < 7; i++) { const x = -.25 + i * .21, c = tint(col[Math.floor(q() * 7)], {roughness: .5}); if ((i + (y > 2)) % 3) { cyl(.065, .065, .17, c, x, y + .105, z); cyl(.07, .07, .035, M.wood, x, y + .21, z); } else { box(.17, .13, .17, c, x, y + .086, z, world, .012); box(.175, .134, .03, M.trim, x, y + .086, z, world, .004); } } }
    const o = plate(1.72, .8, 560, (g, w, h) => { g.fillStyle = '#27302f'; g.fillRect(0, 0, w, h); grain(g, w, h, 5000, rnd(4), .1); txt(g, 'Меню', w / 2, 58, 72, '#ffd24d', 400, "'Yeseva One',serif"); ti(g, 'cake', w / 2 - 150, 58, 60, '#ff7aa8'); ti(g, 'cookie', w / 2 + 150, 58, 60, '#ff7aa8');
      [[SP, 'Бисквит, за кг'], [FL, 'Начинка, за кг']].forEach(([l, n], k) => { const x = k * w / 2 + 40, e = x + w / 2 - 80; g.textAlign = 'left'; txt(g, n, x, 132, 38, '#ffc2d4'); l.forEach((v, i) => { g.textAlign = 'left'; txt(g, v.n, x, 190 + i * 52, 34, '#fff', 500); g.textAlign = 'right'; txt(g, v.p ? '+' + rub(v.p) : 'в цене', e, 190 + i * 52, 32, '#ffd24d', 500); }); }); }, {roughness: .9});
    o.position.set(.38, 2.8, -2.0); world.add(o); box(1.82, .9, .04, M.wood, .38, 2.8, -2.03);
    // часы над чёрным ходом показывают время визита
    const c = group(1.82, 2.86, -2.03), t = new Date(); const d = cyl(.22, .22, .04, M.brass, 0, 0, 0, c, 40); d.rotation.x = Math.PI / 2; const f = cyl(.195, .195, .045, M.china, 0, 0, .002, c, 40); f.rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; add(new THREE.BoxGeometry(.012, i % 3 ? .02 : .04, .004), M.navy, Math.sin(a) * .165, Math.cos(a) * .165, .028, c).rotation.z = -a; } for (const [a, l, w] of [[(t.getHours() % 12 + t.getMinutes() / 60) / 12 * TAU, .1, .016], [t.getMinutes() / 60 * TAU, .15, .01]]) add(new THREE.BoxGeometry(w, l, .004), M.navy, Math.sin(a) * l / 2, Math.cos(a) * l / 2, .032, c).rotation.z = -a;
  }
  await rest();
  { // столик на двоих
    const x = -2.2, z = .42; cyl(.85, .85, .012, mat('#d9466f', {roughness: 1}), x + .1, .137, z, world, 56).castShadow = false; cyl(.72, .72, .014, mat('#ffe3d2', {roughness: 1}), x + .1, .138, z, world, 56).castShadow = false;
    lathe([[0, 0], [.22, 0], [.22, .025], [.04, .05], [.03, .66], [.12, .7], [0, .7]], M.dark, x, .14, z); cyl(.36, .36, .035, M.china, x, .86, z, world, 48);
    const chair = (x, z, a) => { const g = group(x, .13, z, a); cyl(.2, .19, .05, tint('#d92c60', {roughness: .6}), 0, .47, 0, g, 32); for (const i of [-1, 1]) for (const j of [-1, 1]) { const l = cyl(.012, .016, .46, M.brass, i * .13, .23, j * .13, g, 10); l.rotation.set(j * .08, 0, -i * .08); } const b = add(new THREE.TorusGeometry(.19, .016, 10, 28, Math.PI), M.brass, 0, .62, -.17, g); b.scale.y = 1.5; for (const i of [-.19, .19]) cyl(.016, .016, .16, M.brass, i, .55, -.17, g, 10); for (const i of [-.07, .07]) cyl(.009, .009, .4, M.brass, i, .67, -.17, g, 8); };
    chair(x + .62, z + .1, -Math.PI / 2 - .1); chair(x - .05, z - .66, .05);
    const plateAt = (px, pz) => lathe([[0, 0], [.07, 0], [.11, .018], [.105, .02], [.065, .008], [0, .008]], M.china, px, .878, pz); plateAt(x + .14, z + .1); plateAt(x - .1, z - .14);
    for (const [px, pz, a, c] of [[x + .14, z + .1, .4, '#f6a9ba'], [x - .1, z - .14, 2.6, '#5a2c1d']]) { const q = group(px, .888, pz, a), W = new THREE.Shape(); W.moveTo(-.07, 0); W.absarc(-.07, 0, .14, -.36, .36, false); W.closePath();   // кусочек торта: коржи, крем, глазурь
      ['#e8b878', '#fff3df', '#e8b878', c].forEach((k, i) => { const g = new THREE.ExtrudeGeometry(W, {depth: i === 1 ? .012 : .026, bevelEnabled: false, curveSegments: 10}); g.rotateX(-Math.PI / 2); add(g, tint(k, {roughness: .55}), 0, [0, .026, .038, .064][i], 0, q); }); add(new THREE.SphereGeometry(.018, 12, 8), tint('#d4163f'), .025, .105, 0, q); }
    cup(x + .2, .878, z - .14, 1.1); cup(x - .08, .878, z + .2, 1.1); for (const [px, pz] of [[x + .2, z - .14], [x - .08, z + .2]]) cyl(.038, .034, .004, tint('#5b3019'), px, .945, pz);
    lathe([[0, 0], [.03, 0], [.04, .05], [.02, .11], [.026, .13]], tint('#9cc8ee'), x - .2, .878, z - .02); for (let i = 0; i < 5; i++) { const a = i * 1.26; add(new THREE.SphereGeometry(.022, 12, 8), tint(i % 2 ? '#ff86ae' : '#ffd24d', {roughness: .6}), x - .2 + Math.sin(a) * .03, 1.03 + (i % 2) * .025, z - .02 + Math.cos(a) * .03); }
  }
  { // консоль под правым окном: коробки с тортами на выдачу и цветок
    const x = 2.7, z = -.05; box(.42, .05, 1.25, M.wood, x, .93, z); for (const i of [-.55, .55]) for (const j of [-.16, .16]) cyl(.014, .014, .78, M.brass, x + j, .52, z + i); box(.36, .03, 1.15, M.wood, x, .38, z);
    const pack = (y, dz, w, h, c, k) => { box(w, h, w, tint(c, {roughness: .55}), x, y + h / 2, z + dz, world, .012); box(w + .006, h + .006, .035, tint(k), x, y + h / 2, z + dz, world, .003); box(.035, h + .006, w + .006, tint(k), x, y + h / 2, z + dz, world, .003); for (const q of [-1, 1]) { const o = add(new THREE.TorusGeometry(.035, .01, 8, 18), tint(k), x, y + h + .025, z + dz + q * .035); o.rotation.y = Math.PI / 2; o.scale.y = .65; } };
    pack(.955, -.35, .32, .24, '#f6a9ba', '#fffaf3'); pack(.955, .05, .28, .2, '#9cc8ee', '#ffd24d'); pack(.395, -.3, .3, .26, '#ffd24d', '#d92c60'); pack(.395, .22, .32, .22, '#c8b1ea', '#fffaf3');
    lathe([[0, 0], [.07, 0], [.095, .16], [.08, .16], [.075, .14], [0, .14]], M.pot, x, .955, z + .45); const L = [], q = rnd(12); for (let i = 0; i < 46; i++) L.push([x, 1.1, z + .45, .2 + q() * .16, .25 + q() * .75, q() * TAU, 0]); many(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.2, .5, 0, 1); s.quadraticCurveTo(-.2, .5, 0, 0); return s; })(), 5), M.leaf2, L);
  }
  for (const [x, z, a, n, c, b, t] of [[-2.94, -1.0, 1, 'coffee', '#ffd24d', '#1d2678', 'Кофе'], [2.94, -1.25, -1, 'heart', '#d92c60', '#ffe3d2', 'С любовью'], [2.94, 1.3, -1, 'cake', '#fff', '#d92c60', 'Ярус']]) {   // постеры со значками Tabler
    const g = group(x, 1.95, z, a * Math.PI / 2); box(.54, .72, .03, M.wood, 0, 0, 0, g, .01); const o = plate(.47, .65, 500, (k, w, h) => { k.fillStyle = b; k.fillRect(0, 0, w, h); ti(k, n, w / 2, h * .42, 165, c); txt(k, t, w / 2, h * .82, 40, c, 400, "'Yeseva One',serif"); }); o.position.z = .017; g.add(o); }
  await rest();

  // ---------- улица ----------
  const leafG = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.45, .5, 0, 1.1); s.quadraticCurveTo(-.45, .5, 0, 0); return new THREE.ShapeGeometry(s, 5); })(), bloom = new THREE.IcosahedronGeometry(1, 1);
  function bush(x, z, seed) {                                 // шар-топиарий с цветами в кадке
    const g = group(x, 0, z), r = rnd(seed), A = [], B = [], C = [], Y = [], R = .44, cy = 1.32; lathe([[0, 0], [.24, 0], [.33, .5], [.37, .5], [.37, .58], [.31, .58], [.3, .52], [0, .52]], M.pot, 0, 0, 0, g); cyl(.3, .3, .02, M.soil, 0, .53, 0, g); cyl(.035, .045, .5, M.wood, 0, .76, 0, g); add(new THREE.SphereGeometry(R * .9, 24, 16), M.leaf, 0, cy, 0, g);
    for (let i = 0; i < 900; i++) { const u = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - u * u), k = R * (.88 + r() * .14); (i % 3 ? A : B).push([Math.sin(a) * q * k, cy + u * k, Math.cos(a) * q * k, .1 + r() * .05, Math.acos(u) - .5 + r(), a, 0]); }
    for (let i = 0; i < 34; i++) { const u = r() * 1.8 - .8, a = r() * TAU, q = Math.sqrt(Math.max(0, 1 - u * u)), k = R * 1.05; (i % 3 ? C : Y).push([Math.sin(a) * q * k, cy + u * k, Math.cos(a) * q * k, .042]); }
    many(leafG, M.leaf, A, g); many(leafG, M.leaf2, B, g); many(bloom, mat('#ff86ae'), C, g); many(bloom, mat('#ffd24d'), Y, g);
  }
  bush(-3.55, 2.95, 5); await rest(); bush(3.2, 2.98, 19); await rest();
  { // плющ на левой стене
    const r = rnd(88), A = [], B = []; for (let v = 0; v < 6; v++) { let y = .1, z = -2 + v * .19; const top = 2.4 + r() * 1.7; while (y < top) { y += .07; z += (r() - .47) * .1; for (let k = 0; k < 3; k++) (r() > .5 ? A : B).push([-W / 2 - .05 - r() * .07, y + r() * .1, z + (r() - .5) * .3, .13 + r() * .07, 2.2 + r() * .7, -Math.PI / 2 + (r() - .5), (r() - .5) * 1.6]); } } many(leafG, M.leaf, A); many(leafG, M.leaf2, B); }
  { // скамейка у витрины
    const g = group(-1.3, 0, 2.95); for (let i = 0; i < 4; i++) box(1.7, .045, .1, M.wood, 0, .46, -.17 + i * .115, g, .012); for (let i = 0; i < 2; i++) box(1.7, .1, .04, M.wood, 0, .66 + i * .14, -.25, g, .012); for (const x of [-.7, .7]) { box(.05, .46, .05, M.dark, x, .23, .16, g); box(.05, .86, .05, M.dark, x, .43, -.21, g); box(.05, .05, .42, M.dark, x, .42, -.02, g); } }
  { // фонарь
    const g = group(-4.15, 0, 3.75); lathe([[0, 0], [.19, 0], [.19, .08], [.1, .16], [.06, .4], [.045, 2.6], [.07, 2.66], [0, 2.7]], M.dark, 0, 0, 0, g); cyl(.17, .11, .34, M.glow, 0, 2.88, 0, g, 6); lathe([[.22, 3.05], [.12, 3.17], [.03, 3.24], [.03, 3.32], [0, 3.33]], M.dark, 0, 0, 0, g); const l = new THREE.PointLight('#ffc983', 5, 4.5, 1.6); l.position.set(0, 2.7, .3); if (!weak) g.add(l); }
  // бра у чёрного хода, водосток, крыша
  { const g = group(1.05, 2.1, -F - .05, Math.PI); box(.12, .22, .06, M.dark, 0, 0, 0, g); add(new THREE.SphereGeometry(.09, 16, 12), M.glow, 0, .02, .13, g, false); }
  { const x = W / 2 - .28, z = -F - .1; cyl(.055, .055, 4.1, M.dark, x, 2.25, z); for (const y of [.8, 2.2, 3.6]) cyl(.075, .075, .05, M.brass, x, y, z); }
  root = lid; { box(.75, 1.3, .6, M.chim, 2.1, 5.2, -1.3, root, 0); box(.88, .12, .73, M.trim, 2.1, 5.88, -1.3); for (const q of [-.17, .17]) cyl(.1, .12, .26, M.pot, 2.1 + q, 6.05, -1.3); box(1.15, .65, .8, M.trim, -1.7, 5.05, -.9, root, .05); const fan = cyl(.27, .27, .03, M.dark, -1.7, 5.06, -.49); fan.rotation.x = Math.PI / 2; for (const r of [.1, .18, .25]) add(new THREE.TorusGeometry(r, .008, 6, 32), M.trim, -1.7, 5.06, -.47); box(1.5, .25, 1, M.trim, .1, 4.8, .5, root, .03); const s = add(new THREE.BoxGeometry(1.34, .03, .84), gloss('#8fb8e8', {emissive: '#ffcf85', emissiveIntensity: .25}), .1, 4.93, .5); s.castShadow = false; }
  root = world; { box(.7, .95, .55, mat('#4f9150'), -.55, .5, -F - .5, world, .05); box(.76, .08, .62, mat('#3f7a43'), -.55, 1, -F - .5); for (const x of [-.8, -.3]) { const w = cyl(.07, .07, .05, M.dark, x, .07, -F - .75); w.rotation.z = Math.PI / 2; } }
  await rest();

  // ---------- склейка: сотни мелких деталей превращаются в несколько десятков больших ----------
  async function bake(top, skip) {
    top.updateWorldMatrix(true, true); const inv = top.matrixWorld.clone().invert(), sets = new Map();
    (function walk(o) { for (const k of o.children) { if (k === skip) continue; if (k.isMesh && !k.isInstancedMesh && !Array.isArray(k.material)) { const id = k.material.uuid + k.castShadow + k.receiveShadow; sets.has(id) ? sets.get(id).push(k) : sets.set(id, [k]); } walk(k); } })(top);
    for (const list of sets.values()) { if (list.length < 2) continue; await rest();
      const G = list.map(m => { const src = m.geometry, g = new THREE.BufferGeometry(), n = src.attributes.position.count; g.setAttribute('position', src.attributes.position.clone()); g.setAttribute('normal', src.attributes.normal.clone()); g.setAttribute('uv', src.attributes.uv ? src.attributes.uv.clone() : new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(src.index ? [...src.index.array] : [...Array(n).keys()]); return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); });
      const o = new THREE.Mesh(mergeGeometries(G), list[0].material); o.castShadow = list[0].castShadow; o.receiveShadow = list[0].receiveShadow; for (const m of list) { m.removeFromParent(); m.geometry.dispose(); } top.add(o); }
  }
  await bake(leaf); await bake(lid, leaf); await bake(world, lid);
  const G0 = -2.65; world.position.y = G0;

  // ---------- камера и управление ----------
  // walk: 0 — снаружи, 1 — внутри; up: 0 — здание собрано, 1 — крыша и фасад сняты
  const controls = new OrbitControls(camera, el); Object.assign(controls, {enableDamping: true, enablePan: false, enableZoom: false, minPolarAngle: .45, maxPolarAngle: 1.62, rotateSpeed: .8});
  const HOME = {theta: -.42, phi: 1.36}, OPEN = {theta: -.3, phi: 1.02}, sph = new THREE.Spherical(1, HOME.phi, HOME.theta - (calm.matches ? 0 : 1)); camera.position.setFromSpherical(sph).multiplyScalar(20);
  const V = (x, y, z) => new THREE.Vector3(x, y + G0, z), SPOTS = [[V(1.75, 1.65, 1.15), V(-.9, 1.12, -1.3)], [V(-.25, 1.62, .78), V(-.3, 1.0, -1)], [V(1.65, 1.62, -1.2), V(-2.4, 1.15, -1.1)], [V(-2.72, 1.62, 1.22), V(.2, .85, -.9)]].map(([p, t]) => { const d = t.clone().sub(p).normalize(); return {p, yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y)}; });
  const gate = new THREE.Spherical().setFromVector3(V(2.1, 1.65, 6.3)), door0 = V(2.1, 1.5, 2.3), P = new THREE.Vector3(), L = new THREE.Vector3(), eye = {p: SPOTS[0].p.clone(), v: new THREE.Vector3(), yaw: SPOTS[0].yaw, pitch: SPOTS[0].pitch, vy: 0, vp: 0, ty: SPOTS[0].yaw, tp: SPOTS[0].pitch, to: SPOTS[0].p};
  let mode = 'out', walk = 0, up = 0, open = 0, vo = 0, goal = {...HOME}, vT = 0, vP = 0, vD = 0, vZ = 0, zoom = 1, near1 = 1, dist = 20, shown = 0, dirty = true, seen = false, last = 0, w0 = 1, turning = false;
  const lens = (f, a) => { camera.fov = f; camera.aspect = a; camera.updateProjectionMatrix(); };
  controls.addEventListener('start', () => { goal = null; vT = vP = 0; }); controls.addEventListener('change', () => { dirty = true; });
  function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w * 1.08, h, false); w0 = w * 1.08 / h; const t = Math.tan(15 * Math.PI / 180); dist = Math.max(4.1 / t, 5.75 / t / (w / h)) + 2.6; if (!shown) shown = dist; paint(); }
  function paint() {
    const out = 30, a = smooth(walk / .6), b = smooth((walk - .42) / .58);
    if (walk === 0) { sph.radius = shown; camera.position.setFromSpherical(sph); L.set(0, 0, 0); }
    else {                                                     // подлёт к двери по дуге, затем прямо в зал
      const g = gate; P.setFromSphericalCoords(shown + (g.radius - shown) * a, sph.phi + (g.phi - sph.phi) * a, sph.theta + near(g.theta - sph.theta) * a); camera.position.copy(P.lerp(eye.p, b));
      const c = Math.cos(eye.pitch) * 3; L.set(0, 0, 0).lerp(door0, a).lerp(P.set(eye.p.x - Math.sin(eye.yaw) * c, eye.p.y + Math.sin(eye.pitch) * 3, eye.p.z - Math.cos(eye.yaw) * c), b);
    }
    lens(out + (64 / near1 - out) * b, w0); camera.lookAt(L); renderer.render(scene, camera); dirty = false;
  }
  function tick(now) {
    if (!seen) return; requestAnimationFrame(tick); const gap = (now - last) / 1000, dt = Math.min(.1, gap), still = calm.matches; last = now;
    // крыша с фасадом и проход внутрь: каждое движение можно развернуть на полпути
    const wantUp = mode === 'open' && walk === 0 ? 1 : 0, wantIn = mode === 'in' && up < .3 ? 1 : 0;
    if (up !== wantUp) { up = still ? wantUp : up < wantUp ? Math.min(1, up + dt / 1.7) : Math.max(0, up - dt / 1.5); lid.position.y = smooth(up) * 9; lid.visible = up < 1; host.classList.toggle('lift', up > 0 && up < 1); renderer.shadowMap.needsUpdate = dirty = true; }
    if (walk !== wantIn && (wantIn || open > .75 || walk < .9 || still)) { walk = still ? wantIn : walk < wantIn ? Math.min(1, walk + dt / 3.6) : Math.max(0, walk - dt / 3); dirty = true; if (walk === 1) { Object.assign(sph, HOME); goal = null; vT = vP = 0; } }
    const wide = wantIn ? (walk > .12 && walk < 1 ? 1 : 0) : walk > .3 ? 1 : 0; if (Math.abs(open - wide) + Math.abs(vo) > .001) { if (still) open = wide; else [open, vo] = spring(open, vo, wide, 5, dt); leaf.rotation.y = -1.45 * open; dirty = true; }
    controls.enabled = walk === 0;
    if (walk === 0) {
      controls.dampingFactor = 1 - Math.exp(-dt * 9); controls.update(dt); sph.setFromVector3(camera.position);
      if (goal) { const to = sph.theta + near(goal.theta - sph.theta); if (still) { sph.theta = to; sph.phi = goal.phi; goal = null; } else { const w = turning ? 5.5 : 2.2; [sph.theta, vT] = spring(sph.theta, vT, to, w, dt); [sph.phi, vP] = spring(sph.phi, vP, goal.phi, w, dt); if (Math.abs(to - sph.theta) + Math.abs(goal.phi - sph.phi) < .0008 && Math.abs(vT) < .004) goal = null; } dirty = true; }
      const want = dist / zoom * (mode === 'open' ? 1.06 : 1); if (Math.abs(want - shown) + Math.abs(vD) > .003) { if (still) shown = want; else [shown, vD] = spring(shown, vD, want, 6, dt); dirty = true; }
    } else {
      const e = eye; if (Math.abs(near(e.ty - e.yaw)) + Math.abs(e.tp - e.pitch) + Math.abs(e.vy) + Math.abs(e.vp) > .0004) { const w = grab ? 22 : 7; [e.yaw, e.vy] = spring(e.yaw, e.vy, e.ty, w, dt); [e.pitch, e.vp] = spring(e.pitch, e.vp, e.tp, w, dt); dirty = true; }
      if (e.p.distanceTo(e.to) + e.v.length() > .001) { for (const k of 'xyz') [e.p[k], e.v[k]] = still ? [e.to[k], 0] : spring(e.p[k], e.v[k], e.to[k], 2.6, dt); dirty = true; }
      const z = Math.min(1.8, zoom); if (Math.abs(near1 - z) + Math.abs(vZ) > .001) { [near1, vZ] = spring(near1, vZ, z, 7, dt); dirty = true; }
    }
    if (!dirty) { if (Q.rest()) paint(); return; }
    Q.move(gap); paint();
  }
  // внутри тянем сам зал: он едет за пальцем
  let grab = null; const tilt = v => Math.max(-.75, Math.min(.6, v));
  el.addEventListener('pointerdown', e => { if (walk < 1 || e.button) return; grab = {id: e.pointerId, x: e.clientX, y: e.clientY, vx: 0, vy: 0, t: e.timeStamp}; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!grab || e.pointerId !== grab.id) return; const k = camera.fov / 64 * .0042, dx = (e.clientX - grab.x) * k, dy = (e.clientY - grab.y) * k, t = Math.max(1, e.timeStamp - grab.t); eye.ty += dx; eye.tp = tilt(eye.tp + dy); Object.assign(grab, {x: e.clientX, y: e.clientY, vx: grab.vx * .6 + dx / t * .4, vy: grab.vy * .6 + dy / t * .4, t: e.timeStamp}); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { if (!grab || e.pointerId !== grab.id) return; if (e.timeStamp - grab.t < 60) { const f = v => Math.max(-.35, Math.min(.35, v * 130)); eye.ty += f(grab.vx); eye.tp = tilt(eye.tp + f(grab.vy)); } grab = null; });
  const stand = i => { const s = SPOTS[i]; eye.to = s.p; eye.ty = eye.yaw + near(s.yaw - eye.yaw); eye.tp = s.pitch; zoom = 1; dirty = true; };

  // шейдеры и текстуры готовим заранее, чтобы первый кадр не дёргал страницу
  try { await renderer.compileAsync(scene, camera); } catch {}
  { const T = new Set(); scene.traverse(o => { for (const m of [o.material].flat()) for (const k of ['map', 'bumpMap']) if (m?.[k]) T.add(m[k]); }); for (const t of T) { await rest(); renderer.initTexture(t); } }
  await rest(); renderer.shadowMap.needsUpdate = true; resize(); new ResizeObserver(resize).observe(host);
  new IntersectionObserver(l => { const on = l[l.length - 1].isIntersecting; if (on && !seen) { last = performance.now(); dirty = true; requestAnimationFrame(tick); } seen = on; }).observe(host);
  onReady?.();
  return {
    bench(n = 40) { const g = renderer.getContext(), p = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { renderer.render(scene, camera); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); } return (performance.now() - t) / n; },   // мс на кадр
    info: () => ({...renderer.info.render}), state: () => ({mode, walk, up, open, ratio: Q.ratio, slow: Q.slow}),
    mode(m) { if (m === mode) return; if (m === 'in' && walk === 0) { const s = SPOTS[0]; eye.p.copy(s.p); eye.to = s.p; eye.v.set(0, 0, 0); eye.yaw = eye.ty = s.yaw; eye.pitch = eye.tp = s.pitch; eye.vy = eye.vp = 0; near1 = 1; } mode = m; zoom = 1; turning = false; if (m !== 'in') goal = {...(m === 'open' ? OPEN : HOME)}; dirty = true; },
    spot: stand,
    turn(dx, dy) { if (mode === 'in') { eye.ty -= dx; eye.tp = tilt(eye.tp - dy); return; } const c = goal && turning ? goal : new THREE.Spherical().setFromVector3(camera.position); turning = true; goal = {theta: c.theta + dx, phi: Math.max(.45, Math.min(1.62, c.phi + dy))}; },
    zoom(d) { zoom = Math.max(mode === 'in' ? .9 : .8, Math.min(2.4, zoom + d)); dirty = true; }, reset() { if (mode === 'in') return stand(SPOTS.findIndex(s => s.p === eye.to)); zoom = 1; turning = true; goal = {...(mode === 'open' ? OPEN : HOME)}; dirty = true; },
    angle: () => { const c = new THREE.Spherical().setFromVector3(camera.position); return [c.theta, c.phi]; }
  };
}
