// Builds public/models/body.glb for /exercises/body from the Z-Anatomy FBX files (CC BY-SA 4.0).
// Run once, only when the model changes. In an empty folder outside the repo:
//   npm i three @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer three-mesh-bvh
//   copy this file there, then: node build-body.mjs MuscularSystem100.fbx "Regions of human body100.fbx" SkeletalSystem100.fbx body.glb
// Source: github.com/LluisV/Z-Anatomy, branch PC-Version, Resources/Models/FBX.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';

globalThis.window = globalThis;
globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) };
const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
const [musclesFile, skinFile, bonesFile, out] = process.argv.slice(2);

// Exercise-list muscle -> model names. The first match wins. "body" shows but cannot be picked.
const groups = [
  ['chest', /pectoralis_major/],
  ['shoulders', /deltoid_muscle|^Infraspinatus|^Teres_minor/],
  // The source swaps the trapezius names: its "ascending" part is the upper one (checked by height).
  ['traps', /^Ascending_part_of_trapezius/],
  ['middle back', /part_of_trapezius|^Rhomboid/],
  ['lats', /^Latissimus|^Teres_major/],
  ['lower back', /^(Iliocostalis_(lumborum|thoracis)|Longissimus_thoracis|Spinalis_thoracis|Multifidus_lumborum)/],
  ['biceps', /biceps_brachii|^Brachialis/],
  ['triceps', /triceps_brachii|^Anconeus/],
  ['forearms', /^(Brachioradialis|Palmaris_longus)|carpi_(radialis|ulnaris)|pronator_teres|flexor_digitorum_superficialis|Flexor_digitorum_profundus|^Extensor_digitorum[lr]|^Extensor_digiti_minimi|Abductor_pollicis_longus|Extensor_pollicis|Flexor_pollicis_longus/],
  ['abdominals', /^(Rectus_abdominis|External_abdominal_oblique)/],
  ['glutes', /^Gluteus_maximus/],
  ['abductors', /^Gluteus_medius|^Tensor_fasciae/],
  ['adductors', /^(Adductor_(longus|magnus|brevis)|Gracilis|Pectineus)/],
  ['quadriceps', /^(Rectus_femoris|Vastus)/],
  ['hamstrings', /biceps_femoris|^Semitendinosus|^Semimembranosus/],
  ['calves', /gastrocnemius|^Soleus|^Calcaneal_tendon/],
  ['neck', /^(Sternocleidomastoid|Splenius|Scalenus|Levator_scapulae|Semispinalis_capitis|Sternohyoid|Omohyoid)/],
  ['body', /^(Sartorius|Tibialis_anterior|Extensor_digitorum_longus|Fibularis_(longus|brevis)|Serratus_anterior|Iliotibial_tract|Iliacus|Psoas_major|Plantaris|Popliteus|Mylohyoid|Anterior_belly_of_digastric|Posterior_belly_of_digastric|Superficial_part_of_masseter|Coracobrachialis|Obturator|Quadratus_femoris|Linea_alba)/],
];
const skip = /bursa|sheath|fascia[l_]?(?!e_lata)|retinaculum|septum/i;
// Flat tendon sheets that hide the abs and the lower back.
const dropTendon = /^(External_abdominal_oblique|Latissimus)/;

function load(file) {
  const b = readFileSync(file);
  const root = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '');
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((o) => o.isMesh && meshes.push(o));
  return meshes;
}

/** World-space positions of the triangles that keep(materialName, a, b, c) accepts. */
function triangles(mesh, keep) {
  const pos = mesh.geometry.attributes.position;
  const index = mesh.geometry.index;
  const mats = [].concat(mesh.material);
  const total = index ? index.count : pos.count;
  const ranges = mesh.geometry.groups.length ? mesh.geometry.groups : [{ start: 0, count: total, materialIndex: 0 }];
  const res = [];
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  // One side is a mirror of the other, which turns its triangles inside out.
  const order = mesh.matrixWorld.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];
  for (const r of ranges)
    for (let i = r.start; i + 2 < r.start + r.count; i += 3) {
      v.forEach((p, k) => p.fromBufferAttribute(pos, index ? index.getX(i + k) : i + k).applyMatrix4(mesh.matrixWorld));
      if (keep(mats[r.materialIndex]?.name ?? '', ...v)) for (const k of order) res.push(v[k].x, v[k].y, v[k].z);
    }
  return res;
}

await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;

// How far each muscle belly is pushed out, in cm, so neighbours meet in clear grooves like a trained body.
const bulk = { chest: 0.5, shoulders: 0.55, biceps: 0.5, triceps: 0.5, quadriceps: 0.5, hamstrings: 0.4, calves: 0.4, glutes: 0.4, lats: 0.35, traps: 0.3, abdominals: 0.3, adductors: 0.2, forearms: 0.15, 'middle back': 0.2 };

// Fan muscles: their fibres run to one end, the far point in this direction (x is outward). The rest run along their length.
const fans = [
  [/pectoralis_major/, [1, 0.1, 0]],
  [/^Latissimus|^Teres_major/, [0.6, 1, 0]],
  [/deltoid_muscle/, [0.2, -1, 0]],
  [/part_of_trapezius/, [1, 0.3, 0]],
  [/^Gluteus/, [1, -0.5, 0]],
  [/^Infraspinatus|^Teres_minor/, [1, 0.4, 0]],
];
// The outer abdominal wall runs down and in.
const fixed = [[/^External_abdominal_oblique/, [-0.7, -1, 0]], [/^Serratus/, [0.5, 0.35, -0.8]]];

/** For each vertex, a point that stays the same along a fibre. The page draws its stripes from it. */
function fibres(name, pos) {
  const n = pos.length / 3, at = (i) => new THREE.Vector3().fromArray(pos, i * 3);
  const mid = new THREE.Vector3();
  for (let i = 0; i < n; i++) mid.add(at(i));
  mid.divideScalar(n);
  const side = Math.sign(mid.x) || 1;
  const turn = (d) => new THREE.Vector3(d[0] * side, d[1], d[2]).normalize();
  const out = new Float32Array(pos.length);
  const fan = fans.find(([re]) => re.test(name));
  if (fan) {
    const d = turn(fan[1]);
    const far = Array.from({ length: n }, (_, i) => at(i)).sort((a, b) => b.dot(d) - a.dot(d)).slice(0, Math.ceil(n * 0.02));
    const end = far.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(far.length).addScaledVector(d, 1.5);
    // Direction from the end, times a typical length, so stripes are as wide as on the other muscles.
    for (let i = 0; i < n; i++) at(i).sub(end).normalize().multiplyScalar(mid.distanceTo(end)).toArray(out, i * 3);
    return out;
  }
  const own = fixed.find(([re]) => re.test(name));
  const axis = own ? turn(own[1]) : new THREE.Vector3(0.1, 1, 0.1);
  if (!own) {
    // The long axis: power iteration on the covariance of the points.
    for (let k = 0; k < 12; k++) {
      const next = new THREE.Vector3();
      for (let i = 0; i < n; i++) { const p = at(i).sub(mid); next.addScaledVector(p, p.dot(axis)); }
      axis.copy(next.normalize());
    }
  }
  for (let i = 0; i < n; i++) { const p = at(i).sub(mid); p.addScaledVector(axis, -p.dot(axis)).toArray(out, i * 3); }
  return out;
}

/** Welds and simplifies to at most `cap` triangles. pale: per corner, 1 for tendon. Returns smooth indexed geometry with `pale` and `fibre`. */
function finish(flat, cap, { name = '', pale, out = 0 } = {}) {
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3));
  // Weld on position alone, then give each vertex the mean paleness of its corners.
  const corners = flat.length / 3;
  g = mergeVertices(g, 0.01);
  const pos = g.attributes.position.array, idx0 = new Uint32Array(g.index.array), n = pos.length / 3;
  let weight = new Float32Array(n);
  if (pale) {
    const count = new Float32Array(n);
    for (let c = 0; c < corners; c++) { weight[idx0[c]] += pale[c]; count[idx0[c]]++; }
    for (let i = 0; i < n; i++) weight[i] /= count[i] || 1;
    // Blur, so muscle fades into tendon.
    for (let k = 0; k < 3; k++) {
      const sum = Float32Array.from(weight), num = new Float32Array(n).fill(1);
      for (let t = 0; t < idx0.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
        const i = idx0[t + a], j = idx0[t + b];
        sum[i] += weight[j]; num[i]++; sum[j] += weight[i]; num[j]++;
      }
      weight = sum.map((x, i) => x / num[i]);
    }
  }
  g.computeVertexNormals();
  if (out) for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] += g.attributes.normal.array[i * 3 + k] * out * (1 - weight[i]);
  const [idx] = MeshoptSimplifier.simplify(idx0, pos, 3, Math.min(idx0.length, cap * 3), 0.004);
  g.setAttribute('pale', new THREE.BufferAttribute(weight, 1));
  g.setAttribute('fibre', new THREE.BufferAttribute(name ? fibres(name, pos) : new Float32Array(n * 3), 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  g = g.toNonIndexed(); // drops the vertices simplify no longer uses
  return mergeVertices(g, 1e-4);
}

// The outer belly wall lies over the abs: leave it out where the abs are right behind it.
const muscles = load(musclesFile);
const bvh = (flat) => new MeshBVH(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(flat, 3)));
const abs = bvh(muscles.filter((m) => /^Rectus_abdominis/.test(m.name)).flatMap((m) => triangles(m, () => true)));
const back = new THREE.Vector3(0, 0, -1);
const hidesAbs = (a, b, c) => {
  const mid = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
  if (mid.z < 2) return false;
  mid.z += 3;
  return !!abs.raycastFirst(new THREE.Ray(mid, back), THREE.DoubleSide);
};

const parts = []; // [node, material, geometry]
for (const m of muscles) {
  if (skip.test(m.name)) continue;
  const name = groups.find(([, re]) => re.test(m.name))?.[0];
  if (!name) continue;
  const isTendon = (mat) => mat === 'Tendon' || mat.startsWith('Ligament');
  const flat = [], pale = [];
  for (const tendon of [false, true]) {
    if (tendon && dropTendon.test(m.name)) continue;
    const t = triangles(m, (mat, a, b, c) => isTendon(mat) === tendon && !(/^External_abdominal_oblique/.test(m.name) && hidesAbs(a, b, c)));
    for (const x of t) flat.push(x);
    for (let i = 0; i < t.length / 3; i++) pale.push(tendon ? 1 : 0);
  }
  if (flat.length) parts.push([name, 'muscle', finish(flat, /^Rectus_abdominis/.test(m.name) ? 5000 : 1500, { name: m.name, pale, out: bulk[name] ?? 0 })]);
}
for (const [name] of groups) if (!parts.some(([n]) => n === name)) throw new Error(`No model part for ${name}`);

// Skin on the head, hands and feet; bones everywhere else, so the gaps between muscles look right.
const bare = (a, b, c) => {
  const y = (a.y + b.y + c.y) / 3, x = Math.abs(a.x + b.x + c.x) / 3;
  return y > 151 || y < 9 || (x > 22 && y < 86);
};
const skin = [], hair = [], bones = [];
for (const m of load(skinFile)) {
  // No long hair: a dark scalp reads as a short cut. The neck shows its muscles.
  if (/j$|Cross_Section|Nail|Perionyx|Hairs_of_head|Eyelash|_neck|Sternocleidomastoid|Carotid|Submandibular/.test(m.name)) continue;
  const scalp = (a, b, c) => /Hairs|^(Parietal|Occipital)_region/.test(m.name) || (/^Frontal_region/.test(m.name) && (a.y + b.y + c.y) / 3 > 167.6) || (/^Temporal_region/.test(m.name) && (a.z + b.z + c.z) / 3 < 3.2);
  // "Skin-in" is the inner face of each patch.
  for (const x of triangles(m, (mat, a, b, c) => mat !== 'Skin-in' && bare(a, b, c) && scalp(a, b, c))) hair.push(x);
  for (const x of triangles(m, (mat, a, b, c) => mat !== 'Skin-in' && bare(a, b, c) && !scalp(a, b, c))) skin.push(x);
}
// Only bone and cartilage: the file also holds coloured patches where muscles attach.
for (const m of load(bonesFile)) for (const x of triangles(m, (mat, a, b, c) => /^(Bone|Cartilage)/.test(mat) && !bare(a, b, c))) bones.push(x);
parts.push(['skin', 'skin', finish(skin, 26_000)], ['skin', 'hair', finish(hair, 5_000)], ['skin', 'bone', finish(bones, 24_000)]);

// The skin file has no eyeballs, and its nostrils are open holes: a dark ball sits behind them.
parts.push(['skin', 'hair', finish(new THREE.SphereGeometry(1, 16, 12).translate(0, 155.9, 8).toNonIndexed().attributes.position.array, 300)]);
for (const x of [-3.1, 3.1]) {
  const ball = (r, cap) => new THREE.SphereGeometry(r, 24, 16, 0, Math.PI * 2, 0, cap).rotateX(Math.PI / 2).translate(x, 159, 6.95).toNonIndexed().attributes.position.array;
  parts.push(['skin', 'bone', finish(ball(1.2, Math.PI), 800)], ['skin', 'hair', finish(ball(1.23, 0.58), 300)]);
}

// Shade where other parts are close (ambient occlusion): this is what makes the grooves between muscles read.
const all = new MeshBVH(mergeGeometries(parts.map(([, , g]) => { const c = new THREE.BufferGeometry(); c.setAttribute('position', g.attributes.position); c.setIndex(g.index); return c; })));
const RAYS = Array.from({ length: 40 }, (_, i) => {
  const y = 1 - (2 * i + 1) / 40, a = i * 2.39996, r = Math.sqrt(1 - y * y);
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
});
const REACH = 5; // cm
function openness(g) {
  const p = g.attributes.position, nor = g.attributes.normal, res = new Float32Array(p.count);
  const ray = new THREE.Ray(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(nor, i);
    ray.origin.fromBufferAttribute(p, i).addScaledVector(n, 0.08);
    let open = 0, total = 0;
    for (const d of RAYS) {
      const w = d.dot(n);
      if (w <= 0.05) continue;
      ray.direction.copy(d);
      const hit = all.raycastFirst(ray, THREE.DoubleSide, 0, REACH);
      open += w * (hit ? hit.distance / REACH : 1);
      total += w;
    }
    res[i] = total ? open / total : 1;
  }
  return res;
}

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene();
let tris = 0;
for (const node of [...groups.map(([n]) => n), 'skin']) {
  const mesh = doc.createMesh(node);
  for (const mat of new Set(parts.filter(([n]) => n === node).map(([, m]) => m))) {
    const geos = parts.filter(([n, m]) => n === node && m === mat).map(([, , g]) => g);
    const g = geos.length > 1 ? mergeGeometries(geos) : geos[0];
    tris += g.index.count / 3;
    const acc = (type, arr, norm = false) => doc.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buffer);
    const open = openness(g), shade = new Uint8Array(open.length * 4);
    for (let i = 0; i < open.length; i++) shade.set([open[i] * 255, g.attributes.pale.array[i] * 255, 0, 255], i * 4);
    const prim = doc.createPrimitive().setMaterial(doc.createMaterial(mat))
      .setIndices(acc('SCALAR', new Uint32Array(g.index.array)))
      .setAttribute('POSITION', acc('VEC3', new Float32Array(g.attributes.position.array.map((x) => x / 100)))) // cm to m
      .setAttribute('NORMAL', acc('VEC3', new Float32Array(g.attributes.normal.array)))
      .setAttribute('_SHADE', acc('VEC4', shade, true));
    if (mat === 'muscle') {
      // Metres, as 16-bit fractions; the fourth number only pads.
      const f = g.attributes.fibre.array, packed = new Int16Array(open.length * 4);
      for (let i = 0; i < open.length; i++) for (let k = 0; k < 3; k++) packed[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, f[i * 3 + k] / 100)) * 32767);
      prim.setAttribute('_FIBRE', acc('VEC4', packed, true));
    }
    mesh.addPrimitive(prim);
  }
  scene.addChild(doc.createNode(node).setMesh(mesh));
}

await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await io.write(out, doc);
console.log('triangles', tris, 'KB', Math.round(readFileSync(out).length / 1024));
