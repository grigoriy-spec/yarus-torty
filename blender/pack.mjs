// node blender/pack.mjs → сжатые модели для сайта в src/models/
import fs from 'fs'; import zlib from 'zlib'; import {NodeIO} from '@gltf-transform/core'; import {KHRONOS_EXTENSIONS} from '@gltf-transform/extensions'; import {quantize, weld, prune, dedup} from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS), dir = import.meta.dirname; fs.mkdirSync(dir + '/../src/models', {recursive: true});
for (const n of ['cake', 'shop']) {
  const d = await io.read(`${dir}/out/${n}.glb`); for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const uv = p.getAttribute('TEXCOORD_0'); if (uv && !['wood', 'plaster', 'sponge'].includes(p.getMaterial()?.getName())) p.setAttribute('TEXCOORD_0', null); }
  await d.transform(weld(), quantize({quantizePosition: n === 'shop' ? 15 : 14, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 12, quantizationVolume: 'mesh'}), dedup({propertyTypes: ['Accessor']}), prune({keepAttributes: true, keepLeaves: true}));
  const b = zlib.gzipSync(await io.writeBinary(d), {level: 9}); fs.writeFileSync(`${dir}/../src/models/${n}.bin`, b); console.log(n, Math.round(b.length / 1024), 'КБ');
}
