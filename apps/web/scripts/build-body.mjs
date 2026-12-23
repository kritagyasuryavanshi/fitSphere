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

// Exercise-list muscle -> model names. The first match wins. The rest show their name but have no exercises.
const groups = [
  ['chest', /^\(?(Abdominal|Clavicular|Sternocostal).*pectoralis_major|^Pectoralis_minor/],
  ['shoulders', /deltoid_muscle|^(Infra|Supra)spinatus|^Teres_minor|^Subscapularis/],
  // The source swaps the trapezius names: its "ascending" part is the upper one (checked by height).
  ['traps', /part_of_trapezius/],
  ['middle back', /^Rhomboid/],
  ['lats', /^Latissimus|^Teres_major/],
  ['lower back', /^(Iliocostalis_(lumborum|thoracis)|Longissimus_thoracis|(Semis|S)pinalis_thoracis|Multifidus_(lumborum|thoracis)|Quadratus_lumborum|Rotatores)/],
  ['biceps', /biceps_brachii|^Brachialis/],
  ['triceps', /triceps_brachii|^Anconeus/],
  ['forearms', /^(Brachioradialis|Palmaris_longus|Supinator|Pronator_quadratus|Extensor_indicis)|carpi_(radialis|ulnaris)|pronator_teres|flexor_digitorum_superficialis|Flexor_digitorum_profundus|^Extensor_digitorum[lr]|^Extensor_digiti_minimi|Abductor_pollicis_longus|Extensor_pollicis|Flexor_pollicis_longus/],
  ['abdominals', /^(Rectus_abdominis|(External|Internal)_abdominal_oblique|Transversus_abdominis|Pyramidalis|Linea_alba)/],
  ['glutes', /^Gluteus_maximus/],
  ['abductors', /^Gluteus_(medius|minimus)|^Tensor_fasciae/],
  ['adductors', /^\(?(Adductor_(longus|magnus|brevis|minimus)|Gracilis|Pectineus)/],
  ['quadriceps', /^(Rectus_femoris|Vastus)/],
  ['hamstrings', /biceps_femoris|^Semitendinosus|^Semimembranosus/],
  ['calves', /gastrocnemius|^Soleus|^Calcaneal_tendon|^Plantaris/],
  ['neck', /^(Sternocleidomastoid|Splenius|Scalenus|Levator_scapulae|Semispinalis_c|Longissimus_c|Longus_c)/],
];
// Left out: sheets that wrap other muscles, and muscles inside the eye socket, mouth, throat and pelvis.
const skip = /bursa|sheath|fascia[l_]?(?!e_lata)|retinaculum|septum|Cross_Section|Platysma|_ligament|_arch|aponeurosis_|Palmar_aponeurosis|Plantar_aponeurosis|genioglossus|hyoglossus|palato|tarsus|tendinous_ring|(Inferior|Superior|Medial|Lateral)_rectus_m|(Superior|Inferior)_oblique_m|palpebrae|anal|analis|coccygeus|levator_ani|pharyn|arytenoid|cricothyroid|Diaphragm|Innermost_intercostal|Transversus_thoracis/i;
// Flat tendon sheets that hide the abs and the lower back.
const dropTendon = /^(External_abdominal_oblique|Latissimus)/;
const rename = { Ascending_part_of_trapezius: 'Upper trapezius', Transverse_part_of_trapezius: 'Middle trapezius', Descending_part_of_trapezius: 'Lower trapezius' };

// These belong to one muscle but are trained by the exercises of another: rows, not shrugs, work the mid and lower traps.
const trainedBy = { 'Mid traps': 'middle back', 'Lower traps': 'middle back' };

// Gym names, for beginners: anatomy name -> what people say in the gym. The first match wins.
// Parts that share a gym name light up together, so one name must stay inside one exercise-list muscle.
const gymNames = [
  ['Front delt', /^Clavicular part of deltoid/], ['Side delt', /^Acromial part/], ['Rear delt', /^Scapular spinal part/],
  ['Rotator cuff', /spinatus$|^Teres minor|^Subscapularis/],
  ['Upper chest', /^Clavicular head of pectoralis/], ['Mid chest', /^Sternocostal head/], ['Lower chest', /^Abdominal part of pectoralis/], ['Deep chest', /^Pectoralis minor/],
  ['Upper traps', /^Upper trapezius/], ['Mid traps', /^Middle trapezius/], ['Lower traps', /^Lower trapezius/], ['Rhomboids', /^Rhomboid/],
  ['Lats', /^Latissimus/], ['Teres major', /^Teres major/],
  ['Lower back', /^(Iliocostalis lumborum|Multifidus lumborum|Quadratus lumborum)/],
  ['Spine muscles', /^(Iliocostalis thoracis|Longissimus thoracis|(Semis|S)pinalis thoracis|Multifidus thoracis|Rotatores)/],
  ['Biceps', /biceps brachii/], ['Brachialis (under biceps)', /^Brachialis/], ['Triceps', /triceps brachii/], ['Back of the elbow', /^Anconeus/],
  ['Outer forearm', /^(Brachioradialis|Supinator|Extensor (indicis|digitorum$|digiti minimi|pollicis|carpi)|Abductor pollicis longus)|extensor carpi/],
  ['Inner forearm', /flexor carpi|^Flexor carpi|pronator|^Pronator|^Palmaris longus|flexor digitorum superficialis|^Flexor digitorum profundus|^Flexor pollicis longus/],
  ['Abs', /^(Rectus abdominis|Pyramidalis)/], ['Middle line of the abs', /^Linea alba/], ['Obliques', /abdominal oblique/], ['Deep core', /^Transversus abdominis/],
  ['Glutes', /^Gluteus maximus/], ['Side glutes', /^Gluteus/], ['Front of the hip (TFL)', /^Tensor fasciae/], ['Deep glutes', /^(Piriformis|Quadratus femoris|Obturator)|gemellus/],
  ['Quads', /^(Rectus femoris|Vastus)/], ['Hamstrings', /biceps femoris|^Semi(tendinosus|membranosus)/], ['Inner thigh', /^(Adductor (longus|brevis|magnus|minimus)|Gracilis|Pectineus)/],
  ['Hip flexors', /^(Psoas|Iliacus|Sartorius)/], ['IT band', /^Iliotibial/],
  ['Upper calves', /gastrocnemius|^Plantaris/], ['Lower calves', /^Soleus/], ['Achilles tendon', /^Calcaneal/],
  ['Shins', /^(Tibialis anterior|Extensor digitorum longus|Tendon of extensor digitorum longus|Extensor hallucis longus|Fibularis tertius)/],
  ['Outer shins', /^Fibularis/], ['Behind the knee', /^Popliteus/], ['Deep calves', /^(Tibialis posterior|Flexor digitorum longus|Flexor hallucis longus)/],
  ['Side ribs (serratus)', /^Serratus anterior/], ['Rib muscles', /intercostal|^Levatores|^Serratus posterior/], ['Under the collarbone', /^Subclavius/],
  ['Upper arm (inner)', /^Coracobrachialis/],
  ['Side neck', /^(Sternocleidomastoid|Scalenus|Levator scapulae)/],
  ['Front neck', /^Longus/], ['Throat', /^(Sternohyoid|Sternothyroid|Thyrohyoid|Omohyoid)/], ['Back neck', /^(Splenius|Semispinalis c|Longissimus c)/],
  ['Under the chin', /hyoid|digastric/],
  ['Small neck muscles', /capitis|colli/], ['Small spine muscles', /^Interspinales|intertransversarii/],
  ['Jaw', /masseter|pterygoid|^Temporalis/], ['Forehead', /^(Frontalis|Procerus|Corrugator)/], ['Scalp', /^(Occipitalis|Temporoparietalis|Epicranial)/],
  ['Around the eyes', /orbicularis oculi/], ['Around the mouth', /^(Orbicularis oris|Depressor (anguli|labii)|Mentalis|Levator (anguli|labii|nasolabialis)|Risorius|Bucc?inator)/],
  ['Cheeks', /^Zygomaticus/], ['Nose', /^Nasalis|septi nasi/],
  ['Foot muscles', /of foot|hallucis|^Flexor digitorum brevis|^Extensor digitorum brevis|plantae|^Plantar inter/],
  ['Hand muscles', /of hand|pollicis|^Palmar inter/],
];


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

const area = (f) => {
  let sum = 0;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < f.length; i += 9) sum += b.fromArray(f, i + 3).sub(a.fromArray(f, i)).cross(c.fromArray(f, i + 6).sub(a)).length() / 2;
  return sum;
};

// One entry per named muscle, left and right together.
const parts = new Map(); // label -> { group, mat, geos, level }
const put = (label, mat, geo, group = null) => {
  if (!parts.has(label)) parts.set(label, { group, mat, geos: [], level: 3 });
  parts.get(label).geos.push(geo);
};
for (const m of muscles) {
  if (skip.test(m.name)) continue;
  const group = groups.find(([, re]) => re.test(m.name))?.[0] ?? null;
  const isTendon = (mat) => mat === 'Tendon' || mat.startsWith('Ligament');
  const flat = [], pale = [];
  for (const tendon of [false, true]) {
    if (tendon && dropTendon.test(m.name)) continue;
    const t = triangles(m, (mat, a, b, c) => isTendon(mat) === tendon && !(/^External_abdominal_oblique/.test(m.name) && hidesAbs(a, b, c)));
    for (const x of t) flat.push(x);
    for (let i = 0; i < t.length / 3; i++) pale.push(tendon ? 1 : 0);
  }
  if (!flat.length) continue;
  const raw = m.name.replace(/(?<=[a-z)])[lr]$/, (x, i, all) => (muscles.some((o) => o !== m && o.name === all.slice(0, -1) + (x === 'l' ? 'r' : 'l')) ? '' : x)).replace(/[()]/g, '').replace(/_muscles?[lr]?(?=$|_)/, '');
  const label = rename[raw] ?? raw.replaceAll('_', ' ');
  const cap = Math.round(Math.min(Math.max(area(flat) * 5, 160), /^Rectus_abdominis/.test(m.name) ? 5000 : /intercostal/.test(m.name) ? 5000 : 1600));
  put(label, 'muscle', finish(flat, cap, { name: m.name, pale, out: bulk[group] ?? 0 }), group);
}
for (const [name] of groups) if (![...parts.values()].some((p) => p.group === name)) throw new Error(`No model part for ${name}`);

// Skin and short hair on the head, for the outer view only; bones fill the gaps between muscles.
const skin = [], hair = [], bones = [];
for (const m of load(skinFile)) {
  // No long hair: a dark scalp reads as a short cut. The neck shows its muscles.
  if (/j$|Cross_Section|Hairs_of_head|Eyelash|_neck|Sternocleidomastoid|Carotid|Submandibular/.test(m.name)) continue;
  const scalp = (a, b, c) => /Hairs|^(Parietal|Occipital)_region/.test(m.name) || (/^Frontal_region/.test(m.name) && (a.y + b.y + c.y) / 3 > 167.6) || (/^Temporal_region/.test(m.name) && (a.z + b.z + c.z) / 3 < 3.2);
  // "Skin-in" is the inner face of each patch.
  const keep = (dark) => (mat, a, b, c) => mat !== 'Skin-in' && (a.y + b.y + c.y) / 3 > 151 && scalp(a, b, c) === dark;
  for (const x of triangles(m, keep(true))) hair.push(x);
  for (const x of triangles(m, keep(false))) skin.push(x);
}
// Only bone and cartilage: the file also holds coloured patches where muscles attach.
for (const m of load(bonesFile)) for (const x of triangles(m, (mat) => /^(Bone|Cartilage|Teeth|Tooth|Enamel)/i.test(mat))) bones.push(x);
put('skin', 'skin', finish(skin, 16_000));
put('hair', 'hair', finish(hair, 5_000));
// The nostrils are open holes: a dark ball sits behind them.
put('hair', 'hair', finish(new THREE.SphereGeometry(1, 16, 12).translate(0, 155.9, 8).toNonIndexed().attributes.position.array, 300));
for (const l of ['skin', 'hair']) parts.get(l).level = 0;
put('bone', 'bone', finish(bones, 60_000));
// The source has no eyeballs.
for (const x of [-3.1, 3.1]) {
  const ball = (r, cap) => new THREE.SphereGeometry(r, 24, 16, 0, Math.PI * 2, 0, cap).rotateX(Math.PI / 2).translate(x, 159, 6.95).toNonIndexed().attributes.position.array;
  put('eye', 'bone', finish(ball(1.2, Math.PI), 800));
  put('iris', 'hair', finish(ball(1.23, 0.58), 300));
}
for (const p of parts.values()) p.geo = p.geos.length > 1 ? mergeGeometries(p.geos) : p.geos[0];

const RAYS = Array.from({ length: 40 }, (_, i) => {
  const y = 1 - (2 * i + 1) / 40, a = i * 2.39996, r = Math.sqrt(1 - y * y);
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
});
const treeOf = (list) => new MeshBVH(mergeGeometries(list.map(({ geo }) => { const c = new THREE.BufferGeometry(); c.setAttribute('position', geo.attributes.position); c.setIndex(geo.index); return c; })));
/** Per vertex, how free the space around it is, from 0 (buried) to 1, looking `reach` cm far. */
function openness(g, tree, reach, step = 1) {
  const p = g.attributes.position, nor = g.attributes.normal, res = [];
  const ray = new THREE.Ray(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += step) {
    n.fromBufferAttribute(nor, i);
    ray.origin.fromBufferAttribute(p, i).addScaledVector(n, 0.08);
    let open = 0, total = 0;
    for (const d of RAYS) {
      const w = d.dot(n);
      if (w <= 0.05) continue;
      ray.direction.copy(d);
      const hit = tree.raycastFirst(ray, THREE.DoubleSide, 0, reach);
      open += w * (hit ? hit.distance / reach : 1);
      total += w;
    }
    res.push(total ? open / total : 1);
  }
  return res;
}

// Peel the body like an onion: level 0 is what shows from outside, level 1 what shows once that is gone, level 2 the rest.
// Muscles that must go together, or that the count puts on the wrong level.
const fixedLevel = [[/^(Rectus abdominis|External abdominal|Linea alba)/, 0], [/^(Internal abdominal|Pyramidalis)/, 1], [/^(Transversus abdominis|Internal intercostal|Obturator internus|Pronator quadratus)/, 2], [/^(External intercostal|Brachialis|Soleus|Flexor digitorum longus|Temporalis|Deep part of masseter|Deep head of flexor pollicis)/, 1]];
for (const [label, p] of parts) if (p.mat === 'muscle') p.level = fixedLevel.find(([re]) => re.test(label))?.[1] ?? 2;
for (const level of [0, 1]) {
  const left = [...parts.values()].filter((p) => p.level >= level);
  const tree = treeOf(left);
  for (const [label, p] of parts) {
    if (p.mat !== 'muscle' || p.level !== 2 || fixedLevel.some(([re]) => re.test(label))) continue;
    const o = openness(p.geo, tree, 25, 6);
    if (o.filter((x) => x > 0.4).length / o.length > (level ? 0.1 : 0.14)) p.next = level;
  }
  for (const p of parts.values()) if (p.next !== undefined) { p.level = p.next; delete p.next; }
}
// Out of sight in the outer view: face muscles under the skin, and belly layers that would poke through the abs.
for (const [label, p] of parts) {
  if (p.mat !== 'muscle') continue;
  p.geo.computeBoundingBox();
  const face = p.geo.boundingBox.getCenter(new THREE.Vector3()).y > 151;
  if (face) p.level = Math.max(p.level, 1);
  p.inside = face || /^(Internal abdominal|Transversus abdominis|Pyramidalis)/.test(label);
}
const groupOfName = new Map();
for (const [label, p] of parts) {
  if (p.mat !== 'muscle') continue;
  p.name = gymNames.find(([, re]) => re.test(label))?.[0];
  if (!p.name) throw new Error(`No gym name for ${label}`);
  if (groupOfName.has(p.name) && groupOfName.get(p.name) !== p.group) throw new Error(`${p.name} is in two muscle groups: ${label}`);
  groupOfName.set(p.name, p.group);
}
const trees = [0, 1, 2].map((level) => treeOf([...parts.values()].filter((p) => p.level >= level && !(p.inside && level === 0))));

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene();
let tris = 0;
const materials = {};
for (const [label, { name, group, mat, level, inside, geo: g }] of parts) {
  tris += g.index.count / 3;
  const acc = (type, arr, norm = false) => doc.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buffer);
  // Shade where other parts are close, counting only what is still there when this muscle shows.
  const open = openness(g, trees[level] ?? trees[2], 5), shade = new Uint8Array(open.length * 4);
  for (let i = 0; i < open.length; i++) shade.set([open[i] * 255, g.attributes.pale.array[i] * 255, 0, 255], i * 4);
  const prim = doc.createPrimitive().setMaterial((materials[mat] ??= doc.createMaterial(mat)))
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
  const node = doc.createNode(label).setMesh(doc.createMesh(label).addPrimitive(prim));
  node.setExtras(mat === 'muscle' ? { label: name, group, ...(trainedBy[name] && { trainedBy: trainedBy[name] }), level, ...(inside && { inside }) } : { level });
  scene.addChild(node);
}
for (const n of groupOfName.keys()) console.log(`${n}: ${[...parts].filter(([, p]) => p.name === n).map(([l, p]) => `${l} ${p.level}`).join(', ')}`);

await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await io.write(out, doc);
console.log('triangles', tris, 'KB', Math.round(readFileSync(out).length / 1024));
