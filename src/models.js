// Модели сделаны в Blender (папка blender/), здесь они загружаются и подгоняются под выбранный торт
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {gunzipSync} from 'three/examples/jsm/libs/fflate.module.js';

const cache = {};
async function open(name) {
  const r = await fetch(name + '.bin'); if (!r.ok) throw new Error('модель ' + name + ': ' + r.status);
  let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2);
  if (h[0] === 0x1f && h[1] === 0x8b) b = window.DecompressionStream ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : gunzipSync(new Uint8Array(b)).buffer;
  return (await new GLTFLoader().parseAsync(b, '')).scene;
}
// сеть могла моргнуть: пробуем ещё дважды, а неудачу не запоминаем
export const load = name => cache[name] ||= (async () => { for (let i = 0; ; i++) try { return await open(name); } catch (e) { if (i === 2) { delete cache[name]; throw e; } await new Promise(r => setTimeout(r, 700 * (i + 1))); } })();

// деталь из файла → обычная геометрия, которую можно менять
export function plain(o) {
  o.updateWorldMatrix(true, false); const g = o.geometry, n = new THREE.BufferGeometry(), v = new THREE.Vector3(), N = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), c = g.attributes.position.count, P = new Float32Array(c * 3), Q = new Float32Array(c * 3);
  for (let i = 0; i < c; i++) { v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(N).normalize().toArray(Q, i * 3); }
  n.setAttribute('position', new THREE.BufferAttribute(P, 3)); n.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); for (const k of ['color', 'uv']) if (g.attributes[k]) n.setAttribute(k, g.attributes[k]); n.setIndex(g.index); return n;
}
// ярус нужного радиуса и высоты: середина тянется, а скругления, бортики и толщина глазури остаются прежними
export function fit(g, R, h, {R0 = 1.5, H0 = 1.2, edge = .2} = {}) {
  const n = g.clone(), p = n.attributes.position; for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), k = r < 1e-5 ? 1 : (r > R0 - edge ? r + R - R0 : r * (R - edge) / (R0 - edge)) / r;
    p.setXYZ(i, x * k, h ? (y > H0 - .2 ? y + h - H0 : y * (h - .2) / (H0 - .2)) : y, z * k);
  } return n;
}
