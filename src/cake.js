// 3D-торт: геометрия строится из выбранных параметров
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {by, SP, FL, CO} from './data.js';
import {spring, near, quality, weak} from './motion.js';

const TAU = Math.PI * 2, CUT = .3, HALF = .56;       // центр и половина угла разреза
export const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const inCut = a => Math.abs(Math.atan2(Math.sin(a - CUT), Math.cos(a - CUT))) < HALF + .06;

function crumbs() {                                  // пористая текстура бисквита
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d'), r = rnd(7);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = r() > .4 ? `rgba(70,30,10,${.06 + r() * .16})` : `rgba(255,255,255,${r() * .6})`;
    g.beginPath(); g.ellipse(r() * 512, r() * 128, 1 + r() * 3.4, 1 + r() * 2, r() * 3, 0, TAU); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const profile = (R, h, b = .09) => { const p = [[R - .02, 0], [R, .03]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push([R - b + Math.cos(a) * b, h - b + Math.sin(a) * b]); } p.push([R * .5, h], [0.0001, h]); return p.map(q => new THREE.Vector2(...q)); };

export function dripGeo(R, h, cut, seed, detail = 420) {                // глазурь: шапка плюс подтёки разной длины
  const r = rnd(seed), from = cut ? CUT + HALF : 0, len = cut ? TAU - HALF * 2 : TAU, N = Math.round(detail * len / TAU), n = Math.round(R * 12 * len / TAU), D = [];
  for (let i = 0; i < n; i++) D.push([(i + .5 + (r() - .5) * .35) / n * len, len / n * (.36 + r() * .1), h * (.14 + r() * .42)]);
  const rows = 16, pos = [], idx = [], t = .035;
  const top = [[0, .03], [R * .6, .03], [R - .1, .03], [R - .03, .012], [R + .02, -.03], [R + t, -.09]];
  for (let i = 0; i <= N; i++) {
    const a = i / N * len; let L = .13; for (const [c, w, l] of D) { const u = Math.abs(a - c) / w; if (u < 1) L = Math.max(L, .11 + l * Math.pow(1 - u ** 4, .5)); }
    const s = Math.sin(a + from), c = Math.cos(a + from);
    for (const [x, y] of top) pos.push(x * s, h + y, x * c);
    for (let k = 1; k <= rows; k++) { const v = k / rows, y = h - .09 - (L - .09) * v, x = R + (t + .012 * v) * Math.sqrt(Math.max(0, 1 - v ** 7)) - .004; pos.push(x * s, y, x * c); }
  }
  const q = top.length + rows; for (let i = 0; i < N; i++) for (let k = 0; k < q - 1; k++) { const A = i * q + k, B = A + q; idx.push(A, A + 1, B, B, A + 1, B + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function createCake(host, onTouch) {
  const renderer = new THREE.WebGLRenderer({antialias: !weak, alpha: true});
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = weak ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
  const el = renderer.domElement; host.append(el);

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, .1, 60);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5; pm.dispose();
  const sun = new THREE.DirectionalLight('#fff1dc', 2.1); sun.position.set(-4, 7, 6); sun.castShadow = true; sun.shadow.autoUpdate = false;                       // тень пересчитываем, только когда торт меняется
  sun.shadow.mapSize.set(weak ? 1024 : 2048, weak ? 1024 : 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .025;
  Object.assign(sun.shadow.camera, {left: -4, right: 4, top: 5, bottom: -3});
  const rim = new THREE.DirectionalLight('#dfe6ff', .3); rim.position.set(5, 3, -6);
  const low = new THREE.DirectionalLight('#ffd9e4', .45); low.position.set(1, -6, 4);   // чтобы снизу не было темно
  scene.add(sun, rim, low);

  const controls = new OrbitControls(camera, el);
  Object.assign(controls, {enableDamping: true, enablePan: false, minPolarAngle: .08, maxPolarAngle: 2, rotateSpeed: .9});
  let auto = !calm.matches && !weak, dragging = false;

  const crumb = crumbs(), std = (color, o = {}) => new (o.clearcoat && !weak ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({color, roughness: .55, ...(weak ? {...o, clearcoat: undefined, clearcoatRoughness: undefined} : o)});
  const M = {
    coat: std('#fff', {roughness: .5, clearcoat: .25, clearcoatRoughness: .5, side: THREE.DoubleSide}), pipe: std('#fff', {roughness: .5}),
    drip: std('#4f2415', {roughness: .2, clearcoat: 1, clearcoatRoughness: .12, side: THREE.DoubleSide}), cream: std('#fff3dc'),
    plate: std('#fff', {roughness: .18, clearcoat: 1, side: THREE.DoubleSide}), gold: std('#e2ac45', {metalness: 1, roughness: .25}),
    rasp: std('#d4163f', {roughness: .32, clearcoat: .5}), blue: std('#3a4596', {roughness: .5}), leaf: std('#4d9150', {roughness: .5, side: THREE.DoubleSide}),
    roseA: std('#ff7f73', {roughness: .5, side: THREE.DoubleSide}), roseB: std('#fff6ea', {roughness: .5, side: THREE.DoubleSide}), sign: std('#ffffff', {roughness: .3})
  };
  const ball = new THREE.SphereGeometry(1, 20, 14), drupe = new THREE.SphereGeometry(1, 10, 8);
  const petal = new THREE.SphereGeometry(1, 14, 10, 0, 2.3, .55, 1.25);
  const leafG = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.5, .5, 0, 1.3); s.quadraticCurveTo(-.5, .5, 0, 0);
    const g = new THREE.ShapeGeometry(s, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * .5 - p.getY(i) ** 2 * .12); g.computeVertexNormals(); return g; })();
  const shared = new Set([ball, drupe, petal, leafG]);

  let cake = new THREE.Group(), size = {H: 3, W: 3}, dist = 10, zoom = 1, goal = null, dirty = true, offY = null;
  scene.add(cake);

  const mesh = (g, m, parent = cake) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; parent.add(x); return x; };
  function many(g, m, list) {                        // list: [x,y,z, sx,sy,sz, rx,ry,rz]
    if (!list.length) return; const im = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D();
    list.forEach((v, i) => { o.position.set(v[0], v[1], v[2]); o.scale.set(v[3], v[4] ?? v[3], v[5] ?? v[3]); o.rotation.set(v[6] || 0, v[7] || 0, v[8] || 0, 'YXZ'); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; cake.add(im);
  }
  function sign(text, y, R) {                           // топпер с надписью, читается с обеих сторон
    const c = document.createElement('canvas'), g = c.getContext('2d'), F = "600 92px Commissioner, 'Segoe UI', sans-serif"; g.font = F;
    const w = Math.max(300, g.measureText(text).width + 130), h = 180; c.width = w; c.height = h; g.font = F;
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#20276f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 5);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const W = w / 400, H = h / 400, G = new THREE.Group(); G.position.set(0, y, -.06); cake.add(G);
    const cap = (W, H, d) => { const r = H / 2, s = new THREE.Shape(); s.absarc(W / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2); s.absarc(-W / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5); return d ? new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false, curveSegments: 24}) : new THREE.ShapeGeometry(s, 24); };
    mesh(cap(W + .06, H + .06, .05), M.gold, G).position.set(0, .72, -.025);
    const f = cap(W, H), p = f.attributes.position, uv = f.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + .5, p.getY(i) / H + .5);
    const mt = new THREE.MeshStandardMaterial({map: tex, roughness: .4}); mt.userData.own = true;
    mesh(f, mt, G).position.set(0, .72, .027); const b = mesh(f, mt, G); b.position.set(0, .72, -.027); b.rotation.y = Math.PI;
    const leg = Math.min(W * .22, R * .5); for (const x of [-leg, leg]) mesh(new THREE.CylinderGeometry(.016, .016, .8, 10), M.gold, G).position.set(x, .22, 0);
  }

  function build(s) {
    scene.remove(cake); cake.traverse(o => { if (o.geometry && !shared.has(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material?.userData.own) { o.material.map?.dispose(); o.material.dispose(); } });
    cake = new THREE.Group(); scene.add(cake);
    const n = s.tiers, h = [0, 1.45, 1.15, .98][n], R0 = 1.12 + Math.min(s.guests, 60) / 60 * .75, has = k => s.decor.includes(k), co = by(CO, s.coat), T = [];
    M.coat.color.set(co.c); M.pipe.color.set(co.c).lerp(new THREE.Color('#fff'), s.coat === 'dark' ? .08 : .45); M.drip.color.set(s.coat === 'dark' ? '#d98f3e' : '#4a2012');
    for (let i = 0; i < n; i++) T.push({R: R0 * (1 - i * (n === 3 ? .285 : .33)), y: i * h, cut: i === n - 1});

    // подставка
    const P = R0 + .38, stand = [[0, -.1], [P - .1, -.1], [P, -.03], [P + .03, .03], [P - .02, .035], [P - .1, -.015], [0, -.015]].map(q => new THREE.Vector2(...q));
    mesh(new THREE.LatheGeometry(stand, 96), M.plate);
    mesh(new THREE.LatheGeometry([[0, -.86], [.78, -.86], [.8, -.82], [.6, -.74], [.24, -.6], [.17, -.42], [.26, -.2], [.5, -.09]].map(q => new THREE.Vector2(...q)), 72), M.plate);

    const pipe = [], beads = [], red = [], blue = [], leaf = [], pA = [], pB = [], rd = rnd(41);
    T.forEach((t, i) => {
      const from = t.cut ? CUT + HALF : 0, len = t.cut ? TAU - HALF * 2 : TAU, pr = profile(t.R, h);
      mesh(new THREE.LatheGeometry(pr, 128, from, len), M.coat).position.y = t.y;
      if (t.cut) {                                   // срез: видны бисквиты и начинки
        const sh = new THREE.Shape([new THREE.Vector2(0, 0), ...pr]);
        const L = [[s.sponge, .23], [s.fill, .11], [s.sponge, .23], [s.fill, .11], [s.sponge, .23]], gap = .012, inner = h - .09, sum = L.reduce((a, b) => a + b[1], 0), rr = t.R - .07;
        const mats = [by(SP, s.sponge).c, by(FL, s.fill).c].map((c, k) => { const m = std(c, k ? {roughness: .22, clearcoat: .8} : {roughness: .9, map: crumb}); m.userData.own = false; return m; });
        for (const a of [CUT + HALF, CUT - HALF]) {
          const g = new THREE.Group(); g.rotation.y = a - Math.PI / 2; g.position.y = t.y; cake.add(g);
          mesh(new THREE.ShapeGeometry(sh), M.coat, g);
          mesh(new THREE.BoxGeometry(rr, inner, .012), M.cream, g).position.set(rr / 2, .01 + inner / 2, 0);
          let y = .01; L.forEach(([, q], k) => { const H = q / sum * inner; mesh(new THREE.BoxGeometry(rr, H - gap * 2, k % 2 ? .05 : .03), mats[k % 2], g).position.set(rr / 2, y + H / 2, 0); y += H; });
        }
      }
      const k = Math.round(TAU * t.R / .135); for (let j = 0; j < k; j++) { const a = j / k * TAU; if (!t.cut || !inCut(a)) pipe.push([Math.sin(a) * (t.R + .015), t.y + .055, Math.cos(a) * (t.R + .015), .078, .07, .078]); }
      if (has('drip')) mesh(dripGeo(t.R, h, t.cut, 11 + i * 5, 300), M.drip).position.y = t.y;
      if (has('bead')) for (let j = 0; j < 130 * t.R; j++) { const a = rd() * TAU, v = rd() ** 2, z = .016 + rd() * .02; if (!t.cut || !inCut(a)) beads.push([Math.sin(a) * (t.R + .008), t.y + .15 + v * h * .5, Math.cos(a) * (t.R + .008), z]); }

      // декор: венок наверху и букетики на уступах
      const lift = has('drip') ? .03 : 0, Y = t.y + h + lift, berry = has('berry'), rose = has('flower'); if (!berry && !rose) return;
      const spots = [], r = t.cut ? t.R * .74 : (t.R + T[i + 1].R) / 2, step = (rose ? .36 : .27) / r;
      if (t.cut) { const free = TAU - 2 * (HALF + .16 / r + .05), c = Math.max(4, Math.floor(free / step)); for (let j = 0; j <= c; j++) spots.push(CUT + HALF + .16 / r + .05 + free * j / c); }
      else for (const c of [CUT - .95, CUT + 1.15, CUT + 2.7, CUT + 4.1]) for (let j = -1; j <= 1; j++) spots.push(c + j * step + i);
      spots.forEach((a, j) => {
        const rj = r + (t.cut ? (j % 2 ? -.05 : .04) : 0), x = Math.sin(a) * rj, z = Math.cos(a) * rj;
        if (rose && (!berry || j % 3 === 1 || (t.cut && j % 2 === 0))) {
          const q = t.cut ? .19 : .18, list = (j + i) % 2 ? pB : pA;
          for (let p = 0; p < 13; p++) { const f = p / 12, pa = p * 2.4 + j, op = .12 + f * .75; list.push([x + Math.sin(pa) * q * f * .42, Y + q * (.62 - f * .3), z + Math.cos(pa) * q * f * .42, q * (.42 + f * .4), q * (.75 - f * .12), q * (.42 + f * .4), op * .55, pa - 1.15, 0]); }
          for (const d of [-.9, 1]) leaf.push([x + Math.sin(a + d) * .1, Y + .02, z + Math.cos(a + d) * .1, .19, .19, .19, 1.25, a + d, 0]);
        } else if (j % 3 === 2) blue.push([x, Y + .085, z, .095, .088, .095], [x + Math.sin(a + 1.8) * .13, Y + .065, z + Math.cos(a + 1.8) * .13, .072]);
        else {
          const q = .125, tilt = rd() * 6; for (let u = 0; u < 6; u++) { const ph = .12 + u * .36, m = Math.max(1, Math.round(9 * Math.sin(ph))); for (let v = 0; v < m; v++) { const w = v / m * TAU + u * .5 + tilt; red.push([x + Math.sin(ph) * Math.sin(w) * q * .8, Y + .12 + Math.cos(ph) * q * 1.05, z + Math.sin(ph) * Math.cos(w) * q * .8, .046]); } }
          red.push([x, Y + .11, z, q * .8, q, q * .8]); if (j % 4 === 0) leaf.push([x, Y + .03, z, .17, .17, .17, 1.1, a + 2.2, 0]);
        }
      });
    });
    many(ball, M.pipe, pipe); many(drupe, M.gold, beads); many(drupe, M.rasp, red); many(ball, M.blue, blue); many(leafG, M.leaf, leaf); many(petal, M.roseA, pA); many(petal, M.roseB, pB);
    const text = s.text.trim(), top = n * h; if (text) sign(text, top, T[n - 1].R);
    size = {top: top + (text ? 1 : .25), W: P * 2 + .1}; size.H = size.top + .86;
    if (!calm.matches && !weak && scale > .995) scale = .965; cake.position.y = offY ?? -(size.top - .86) / 2; cake.scale.setScalar(scale); fit(); sun.shadow.needsUpdate = dirty = true;
  }

  function fit() {
    const t = Math.tan(camera.fov * Math.PI / 360), d = Math.hypot(size.H, size.W * .55) / 2;
    dist = Math.max(d / t, size.W / 2 / t / camera.aspect) * .98 + size.W * .1; dirty = true;
  }
  function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fit(); if (shown) paint(); }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  const sph = new THREE.Spherical(1, 1.28, .12); camera.position.setFromSpherical(sph).multiplyScalar(12);
  const stop = () => { goal = null; auto = false; dragging = true; onTouch(); };
  controls.addEventListener('start', stop); controls.addEventListener('end', () => { dragging = false; }); controls.addEventListener('change', () => { dirty = true; });
  el.addEventListener('wheel', e => { if (document.documentElement.scrollHeight <= innerHeight + 2 || e.ctrlKey) { e.preventDefault(); api.zoom(e.deltaY > 0 ? -.08 : .08); } }, {passive: false});
  controls.enableZoom = false;
  // щипок двумя пальцами
  const fingers = new Map(); let pinch = 0;
  const span = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  el.addEventListener('pointerdown', e => { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) pinch = span(); });
  addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2 && pinch) { const d = span(); api.zoom((d - pinch) / 260); pinch = d; } });
  for (const x of ['pointerup', 'pointercancel']) addEventListener(x, e => { fingers.delete(e.pointerId); pinch = 0; });

  let shown = 0, last = performance.now(), seen = true, vT = 0, vP = 0, vD = 0, vY = 0, vS = 0, scale = 1;
  const Q = quality(renderer);
  const io = new IntersectionObserver(l => { const on = l[l.length - 1].isIntersecting; if (on && !seen) { last = performance.now(); requestAnimationFrame(frame); } seen = on; }); io.observe(host);   // вне экрана не рисуем
  function paint() { sph.radius = shown; camera.position.setFromSpherical(sph); camera.lookAt(0, 0, 0); renderer.render(scene, camera); dirty = false; }
  function frame(now) {
    if (!seen) return; requestAnimationFrame(frame);
    if (auto && !goal && !dragging && now - last < 7) return;          // медленному вращению хватает 120 кадров
    const gap = (now - last) / 1000, dt = Math.min(.1, gap), still = calm.matches; last = now;
    controls.dampingFactor = 1 - Math.exp(-dt * 9); controls.update(dt); sph.setFromVector3(camera.position);
    if (goal) {
      const to = sph.theta + near(goal.theta - sph.theta);
      if (still) { sph.theta = to; sph.phi = goal.phi; goal = null; } else { [sph.theta, vT] = spring(sph.theta, vT, to, 5.5, dt); [sph.phi, vP] = spring(sph.phi, vP, goal.phi, 5.5, dt); if (Math.abs(to - sph.theta) + Math.abs(goal.phi - sph.phi) < .0008 && Math.abs(vT) < .004) goal = null; }
      dirty = true;
    } else { vT += ((auto && !dragging && !Q.slow ? -.115 : 0) - vT) * (1 - Math.exp(-dt * (dragging ? 30 : 2))); vP = 0; if (Math.abs(vT) > .001) { sph.theta += vT * dt; dirty = true; } else vT = 0; }
    const want = dist / zoom; if (!shown || still) { if (shown !== want) dirty = true; shown = want; vD = 0; } else if (Math.abs(want - shown) > .002 || Math.abs(vD) > .002) { [shown, vD] = spring(shown, vD, want, 7, dt); dirty = true; }
    const y = -(size.top - .86) / 2; if (still || weak || offY === null) { if (offY !== y) { offY = y; sun.shadow.needsUpdate = dirty = true; } } else if (Math.abs(y - offY) + Math.abs(vY) > .001) { [offY, vY] = spring(offY, vY, y, 8, dt); sun.shadow.needsUpdate = dirty = true; }
    if (Math.abs(scale - 1) + Math.abs(vS) > .0005) { [scale, vS] = spring(scale, vS, 1, 11, dt); sun.shadow.needsUpdate = dirty = true; } else scale = 1;
    cake.position.y = offY; cake.scale.setScalar(scale);
    if (!dirty) { if (Q.rest()) paint(); return; }
    Q.move(gap); paint();
  }
  requestAnimationFrame(frame);

  const api = {
    photo(w, h) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fit(); goal = null; vT = 0; offY = -(size.top - .86) / 2; cake.position.y = offY; cake.scale.setScalar(1); shown = dist; sph.set(dist, 1.26, .25); sun.shadow.needsUpdate = true; paint(); return el.toDataURL('image/webp', .9); },   // снимки для главной, см. photos.mjs
    bench(n = 40) { const g = renderer.getContext(), p = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { renderer.render(scene, camera); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); } return (performance.now() - t) / n; },   // мс на кадр
    build,
    look(theta, phi) { auto = false; goal = {theta, phi}; },
    turn(dx, dy) { const c = goal || new THREE.Spherical().setFromVector3(camera.position); goal = {theta: c.theta + dx, phi: Math.max(.1, Math.min(2, c.phi + dy))}; auto = false; onTouch(); },
    zoom(d) { zoom = Math.max(.75, Math.min(2.2, zoom + d)); dirty = true; },
    show() { zoom = 1; goal = {theta: .12, phi: 1.22}; auto = !calm.matches && !weak; },
    reset() { zoom = 1; goal = {theta: .12, phi: 1.28}; },
    angle: () => { const c = new THREE.Spherical().setFromVector3(camera.position); return [c.theta, c.phi]; }
  };
  return api;
}
