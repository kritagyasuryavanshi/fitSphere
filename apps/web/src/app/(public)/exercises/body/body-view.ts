import { AmbientLight, CanvasTexture, Color, DirectionalLight, HemisphereLight, type Material, type Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Mesh as Solid, Raycaster, Scene, Vector2, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The 3D body, loaded only on /exercises/body. The model has one named node per muscle (scripts/build-body.mjs).

/** One muscle by its gym name, such as "Side delt"; several parts of the model can share it. `group` is the muscle name the exercise list uses, or null when no exercise there targets it. */
export type BodyMuscle = {
  label: string;
  group: string | null;
  /** Set when another muscle's exercises train this part: rows, listed under middle back, work the mid traps. */
  trainedBy?: string;
};
export type BodyView = {
  /** Lights a group, and brightest the one named muscle in it, if given. */
  select: (group: string | null, label: string | null) => void;
  face: (side: 'front' | 'back') => void;
  /** Every muscle of the model. */
  muscles: BodyMuscle[];
  /** The layer where this muscle lies on top. */
  layerOf: (group: string | null, label: string | null) => number;
  /** Is any of this muscle left when the outer muscles are taken away down to this layer? */
  shows: (group: string | null, label: string | null, layer: number) => boolean;
  /** 0 shows everything; 1 and 2 take the outer muscles away. */
  peel: (level: number) => void;
  dispose: () => void;
};

const HEIGHT = 1.75;
const AIM = 0.79;
const colours: Record<string, string> = { muscle: '#a8452c', skin: '#d6a77f', hair: '#3a3532', bone: '#e9e4da' };
const TENDON = '#efebe4';
const LIT = '#ff8a5c';
const PICKED = '#d4f000'; // volt
const MATE = '#8f9c1c'; // the rest of the picked muscle's group

/** Muscle and skin shading from what the build baked in: closeness of other parts, tendon, and the fibre direction. */
function bodyMaterial(part: string) {
  const glow = { value: new Color(colours[part]) };
  const material = new MeshStandardMaterial({ color: '#ffffff', roughness: part === 'muscle' ? 0.5 : 0.7 });
  const fibres = part === 'muscle';
  material.onBeforeCompile = (s) => {
    s.uniforms.belly = glow;
    s.uniforms.tendon = { value: new Color(TENDON) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 _shade; varying vec4 vShade; ${fibres ? 'attribute vec4 _fibre; varying vec3 vFibre;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvShade = _shade; ${fibres ? 'vFibre = _fibre.xyz;' : ''}`);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 belly; uniform vec3 tendon; varying vec4 vShade;
        ${fibres ? 'varying vec3 vFibre;' : ''}
        float hash3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        float noise3(vec3 p) {
          vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float pale = ${fibres ? 'smoothstep(.25, .8, vShade.g)' : '0.'};
        float strand = .5, n1 = .5, n2 = .5, fade1 = 0., fade2 = 0.;
        ${
          fibres
            ? `// Bundles about 1 cm and strands about 4 mm wide; each fades out before it is too fine for the screen.
        float px = length(fwidth(vFibre));
        n1 = noise3(vFibre * 110. + 40.); fade1 = 1. - smoothstep(.003, .008, px);
        n2 = noise3(vFibre * 300. + 90.); fade2 = 1. - smoothstep(.0012, .003, px);
        strand = mix(.5, n1, fade1) * .55 + mix(.5, n2, fade2) * .45;`
            : ''
        }
        float open = smoothstep(.2, .95, vShade.r);
        vec3 base = mix(belly * (.62 + .76 * strand), tendon * (.9 + .2 * strand), pale);
        // Grooves go dark and warm, not grey.
        diffuseColor.rgb = base * mix(vec3(.2, .1, .08), vec3(1.), open);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        ${
          fibres
            ? `// The strands also catch the light.
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1);
        // Slopes of the plain noise: a slope of the faded value would be a slope of a slope, which phones may not support.
        vec2 slope = (vec2(dFdx(n1), dFdy(n1)) * fade1 * .55 + vec2(dFdx(n2), dFdy(n2)) * fade2 * .45) * .0022 * (1. - .6 * pale);
        vec3 grad = sign(det) * (slope.x * r1 + slope.y * r2);
        normal = normalize(abs(det) * normal - grad);`
            : ''
        }`,
      );
  };
  material.customProgramCacheKey = () => (fibres ? 'muscle' : 'plain');
  return { material, glow };
}

/** A soft round shadow on the floor. */
function floorShadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const fade = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  fade.addColorStop(0, 'rgba(20,16,14,.5)');
  fade.addColorStop(1, 'rgba(20,16,14,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  const plane = new Solid(new PlaneGeometry(1, 0.7), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }));
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.002;
  return plane;
}

export async function createBodyView(host: HTMLElement, onPick: (muscle: BodyMuscle) => void, onAlive: (alive: boolean) => void, signal: AbortSignal): Promise<BodyView | null> {
  if (signal.aborted) return null;
  const file = await fetch('/models/body.glb', { signal });
  if (!file.ok) throw new Error(`Body model: ${file.status}`);
  const data = await file.arrayBuffer();
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data, '');
  if (signal.aborted) return null;

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  host.append(canvas);

  const scene = new Scene();
  const key = new DirectionalLight('#fff4ea', 2.1);
  key.position.set(1.8, 2.2, 1.6);
  const fill = new DirectionalLight('#e8f0ff', 0.35);
  fill.position.set(-2.4, 0.4, 1.4);
  const rim = new DirectionalLight('#ffffff', 1.4);
  rim.position.set(-1.6, 1.6, -2.2);
  const camera = new PerspectiveCamera(28, 1, 0.1, 20);
  // The lights hang on the camera, so the side in view is always lit.
  camera.add(key, fill, rim);
  const shadow = floorShadow();
  scene.add(camera, new AmbientLight('#ffffff', 0.25), new HemisphereLight('#ffffff', '#a08c80', 0.75), gltf.scene, shadow);

  // One material per muscle, so each can light up alone. They share one shader program.
  const parts: { muscle: BodyMuscle; glow: { value: Color }; material: MeshStandardMaterial }[] = [];
  const muscleOf = new Map<Mesh, BodyMuscle>();
  // `inside` parts stay hidden while the outer layer is on.
  const levels = new Map<Mesh, { level: number; inside: boolean }>();
  const meshes: Mesh[] = [];
  const materials: Material[] = [];
  gltf.scene.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    const look = bodyMaterial((mesh.material as Material).name);
    mesh.material = look.material;
    materials.push(look.material);
    meshes.push(mesh);
    const { label, group = null, trainedBy, level, inside = false } = mesh.userData as { label?: string; group?: string | null; trainedBy?: string; level?: number; inside?: boolean };
    levels.set(mesh, { level: level ?? 0, inside });
    if (!label) return;
    const muscle = { label, group, trainedBy };
    muscleOf.set(mesh, muscle);
    parts.push({ muscle, ...look });
  });

  // The name of the muscle under the pointer.
  const tag = document.createElement('div');
  tag.setAttribute('aria-hidden', 'true');
  tag.className = 'pointer-events-none absolute left-0 top-0 z-10 whitespace-nowrap rounded-pill bg-ink px-3 py-1.5 text-[13px] font-semibold text-paper';
  tag.hidden = true;
  host.append(tag);

  let picked: { group: string | null; label: string | null } = { group: null, label: null };
  let hovered: BodyMuscle | null = null;
  let queued = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const target = new Color();
  const colourOf = (m: BodyMuscle) => {
    if (m.label === picked.label) return PICKED;
    if (m.label === hovered?.label) return LIT;
    if (picked.group && m.group === picked.group) return picked.label ? MATE : PICKED;
    if (picked.group && !picked.label && m.trainedBy === picked.group) return MATE;
    return colours.muscle!;
  };
  const render = () => {
    let moving = false;
    for (const { muscle, glow, material } of parts) {
      target.set(colourOf(muscle));
      const left = Math.abs(glow.value.r - target.r) + Math.abs(glow.value.g - target.g) + Math.abs(glow.value.b - target.b);
      const step = calm || left < 0.01 ? 1 : 0.25;
      glow.value.lerp(target, step);
      material.emissive.copy(glow.value).multiplyScalar(muscle.label === hovered?.label ? 0.18 : 0);
      if (step < 1) moving = true;
    }
    renderer.render(scene, camera);
    if (moving) draw();
  };
  const draw = () => {
    queued ||= requestAnimationFrame(() => {
      queued = 0;
      render();
    });
  };

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  // No zoom: the wheel and a pinch keep scrolling and zooming the page.
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * 0.36;
  controls.maxPolarAngle = Math.PI * 0.56;
  // Aim a little low, so the feet clear the Front and Back buttons.
  controls.target.set(0, AIM, 0);
  // A sideways swipe turns the body; an up or down swipe still scrolls the page.
  canvas.style.touchAction = 'pan-y pinch-zoom';
  controls.addEventListener('change', draw);

  let distance = 4;
  const face = (side: 'front' | 'back') => {
    camera.position.set(0, AIM, side === 'front' ? distance : -distance);
    controls.update();
    draw();
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Far enough for the whole body: its height, or its width with the arms out on a narrow screen.
    const half = Math.tan(((camera.fov / 2) * Math.PI) / 180);
    distance = Math.max((HEIGHT * 0.57) / half, 0.42 / (half * camera.aspect)) + 0.2;
    camera.position.sub(controls.target).setLength(distance).add(controls.target);
    draw();
  };
  face('front');
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(host);

  const ray = new Raycaster();
  const muscleAt = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const hit = ray.intersectObjects(meshes.filter((m) => m.visible), false)[0];
    return (hit && muscleOf.get(hit.object as Mesh)) ?? null;
  };

  let aim = 0;
  const light = (m: BodyMuscle | null, e?: PointerEvent) => {
    cancelAnimationFrame(aim);
    if (e && m) {
      const r = host.getBoundingClientRect();
      tag.textContent = m.label;
      tag.hidden = false;
      const x = Math.min(Math.max(e.clientX - r.left - tag.offsetWidth / 2, 8), r.width - tag.offsetWidth - 8);
      tag.style.transform = `translate(${x}px, ${Math.max(e.clientY - r.top - 48, 8)}px)`;
    } else tag.hidden = true;
    if (m?.label === hovered?.label) return;
    hovered = m;
    canvas.style.cursor = m ? 'pointer' : 'grab';
    draw();
  };

  // A still press picks; once the pointer has moved away it is a drag, even if it comes back.
  let down: { id: number; x: number; y: number; moved: boolean; on: BodyMuscle | null } | null = null;
  const onDown = (e: PointerEvent) => {
    // The muscle is read at the press: a shaky finger turns the body a little before it lifts.
    down = e.isPrimary && e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, on: muscleAt(e) } : null;
    // A finger cannot hover, so a press lights the muscle.
    if (down) light(down.on, e);
  };
  const onUp = (e: PointerEvent) => {
    const m = down?.id === e.pointerId && !down.moved ? down.on : null;
    down = null;
    if (m) onPick(m);
    if (e.pointerType !== 'mouse') light(null);
  };
  const onMove = (e: PointerEvent) => {
    if (down) {
      if (down.id !== e.pointerId || Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 8) return;
      down.moved = true;
      light(null);
    } else if (e.pointerType === 'mouse' && !e.buttons) {
      // Finding the muscle is slow, so at most once per frame.
      cancelAnimationFrame(aim);
      aim = requestAnimationFrame(() => light(muscleAt(e), e));
    }
  };
  const onLeave = () => {
    down = null;
    light(null);
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointercancel', onLeave);

  // A phone can take the graphics memory back at any time, and may never return it.
  canvas.addEventListener('webglcontextlost', () => onAlive(false));
  canvas.addEventListener('webglcontextrestored', () => {
    draw();
    onAlive(true);
  });

  const dispose = () => {
    cancelAnimationFrame(queued);
    cancelAnimationFrame(aim);
    observer.disconnect();
    controls.dispose();
    for (const m of meshes) m.geometry.dispose();
    for (const m of materials) m.dispose();
    shadow.geometry.dispose();
    shadow.material.map?.dispose();
    shadow.material.dispose();
    renderer.dispose();
    tag.remove();
    canvas.remove();
  };

  const peel = (at: number) => {
    for (const [mesh, { level, inside }] of levels) mesh.visible = level >= at && !(inside && at === 0);
  };
  peel(0);

  // Draw once now: a phone that cannot run the shader must say so, not show an empty box.
  let broken = false;
  renderer.debug.onShaderError = () => {
    broken = true;
  };
  try {
    render();
  } catch {
    broken = true;
  }
  if (broken) {
    dispose();
    throw new Error('The 3D body cannot be drawn on this device');
  }

  const meshesOf = (group: string | null, label: string | null) => [...muscleOf].filter(([, m]) => (label ? m.label === label : group && m.group === group)).map(([mesh]) => levels.get(mesh)!);

  return {
    muscles: [...muscleOf.values()],
    select(group, label) {
      picked = { group, label };
      draw();
    },
    face,
    layerOf(group, label) {
      const own = meshesOf(group, label);
      return own.length ? Math.min(...own.map((m) => m.level)) : 0;
    },
    shows: (group, label, layer) => meshesOf(group, label).some((m) => m.level >= layer && !(m.inside && layer === 0)),
    peel(level) {
      peel(level);
      light(null);
      draw();
    },
    dispose,
  };
}
