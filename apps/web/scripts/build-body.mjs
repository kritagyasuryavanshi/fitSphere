// Builds public/models/body.glb for /exercises/body from the Z-Anatomy FBX files (CC BY-SA 4.0).
// Run once, only when the model changes. In an empty folder outside the repo:
//   npm i three @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
//   copy this file there, then: node build-body.mjs MuscularSystem100.fbx "Regions of human body100.fbx" SkeletalSystem100.fbx body.glb
// Source: github.com/LluisV/Z-Anatomy, branch PC-Version, Resources/Models/FBX.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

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

/** Welds, simplifies to about `ratio` of the triangles, and returns indexed geometry with smooth normals. */
function finish(flat, ratio) {
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3));
  g = mergeVertices(g, 0.01);
  const src = new Uint32Array(g.index.array);
  const [idx] = MeshoptSimplifier.simplify(src, g.attributes.position.array, 3, Math.floor((src.length * ratio) / 3) * 3, 0.01);
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  g = g.toNonIndexed(); // drops the vertices simplify no longer uses
  return mergeVertices(g, 1e-4);
}

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene();
const mats = Object.fromEntries(['muscle', 'tendon', 'skin', 'bone'].map((n) => [n, doc.createMaterial(n)]));
let tris = 0;
function addNode(name, prims) {
  const mesh = doc.createMesh(name);
  for (const [mat, geos] of prims) {
    if (!geos.length) continue;
    const p = [], n = [], idx = [];
    for (const g of geos) {
      const base = p.length / 3;
      for (const x of g.attributes.position.array) p.push(x / 100); // cm to m
      for (const x of g.attributes.normal.array) n.push(x);
      for (const i of g.index.array) idx.push(base + i);
    }
    tris += idx.length / 3;
    const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buffer);
    mesh.addPrimitive(doc.createPrimitive().setMaterial(mats[mat]).setIndices(acc('SCALAR', new Uint32Array(idx))).setAttribute('POSITION', acc('VEC3', new Float32Array(p))).setAttribute('NORMAL', acc('VEC3', new Float32Array(n))));
  }
  scene.addChild(doc.createNode(name).setMesh(mesh));
}

const byGroup = new Map(groups.map(([n]) => [n, { muscle: [], tendon: [] }]));
for (const m of load(musclesFile)) {
  if (skip.test(m.name)) continue;
  const name = groups.find(([, re]) => re.test(m.name))?.[0];
  if (!name) continue;
  const isTendon = (mat) => mat === 'Tendon' || mat.startsWith('Ligament');
  for (const kind of ['muscle', 'tendon']) {
    if (kind === 'tendon' && dropTendon.test(m.name)) continue;
    const flat = triangles(m, (mat) => isTendon(mat) === (kind === 'tendon'));
    if (!flat.length) continue;
    const n = flat.length / 9;
    byGroup.get(name)[kind].push(finish(flat, Math.min(1, (kind === 'muscle' ? 900 : 250) / n)));
  }
}
for (const [name, k] of byGroup) {
  if (!k.muscle.length) throw new Error(`No model part for ${name}`);
  addNode(name, [['muscle', k.muscle], ['tendon', k.tendon]]);
}

// Skin on the head, hands and feet; bones everywhere else, so the gaps between muscles look right.
const bare = (a, b, c) => {
  const y = (a.y + b.y + c.y) / 3, x = Math.abs(a.x + b.x + c.x) / 3;
  return y > 151 || y < 9 || (x > 22 && y < 86);
};
const skin = [], bones = [];
for (const m of load(skinFile)) {
  if (/j$|Cross_Section|Nail|Perionyx/.test(m.name)) continue;
  // "Skin-in" is the inner face of each patch.
  for (const x of triangles(m, (mat, a, b, c) => mat !== 'Skin-in' && bare(a, b, c))) skin.push(x);
}
// Only bone and cartilage: the file also holds coloured patches where muscles attach.
for (const m of load(bonesFile)) for (const x of triangles(m, (mat, a, b, c) => /^(Bone|Cartilage)/.test(mat) && !bare(a, b, c))) bones.push(x);
addNode('skin', [['skin', [finish(skin, 0.6)]], ['bone', [finish(bones, Math.min(1, 60_000 / (bones.length / 9)))]]]);

await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await io.write(out, doc);
console.log('triangles', tris, 'KB', Math.round(readFileSync(out).length / 1024));
