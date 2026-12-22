import { AmbientLight, Color, DirectionalLight, type Material, type Mesh, MeshStandardMaterial, PerspectiveCamera, Raycaster, Scene, Vector2, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MAIN } from '@/components/muscle-map';

// The 3D body, loaded only on /exercises/body. The model has one named node per muscle (scripts/build-body.mjs).

export type BodyView = { select: (muscle: string | null) => void; face: (side: 'front' | 'back') => void; dispose: () => void };

const HEIGHT = 1.75;
const AIM = 0.79;
const colours: Record<string, string> = { muscle: '#a09a94', tendon: '#cfc9bf', skin: '#b5afa8', bone: '#d8d2c6' };

export async function createBodyView(host: HTMLElement, pickable: readonly string[], onPick: (muscle: string) => void, signal: AbortSignal): Promise<BodyView | null> {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/body.glb');
  if (signal.aborted) return null;

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  host.append(canvas);

  const scene = new Scene();
  const key = new DirectionalLight('#ffffff', 2.6);
  key.position.set(2.2, 2.4, 1.2);
  const rim = new DirectionalLight('#ffffff', 1.4);
  rim.position.set(-2, 1, -1.5);
  const camera = new PerspectiveCamera(28, 1, 0.1, 20);
  // The lights hang on the camera, so the side in view is always lit.
  camera.add(key, rim);
  scene.add(camera, new AmbientLight('#ffffff', 0.55), gltf.scene);

  // One material per muscle, so each can light up alone.
  const byMuscle = new Map<string, MeshStandardMaterial>();
  const meshes: Mesh[] = [];
  const muscleOf = new Map<Mesh, string>();
  const materials: Material[] = [];
  for (const node of gltf.scene.children) {
    // GLTFLoader turns spaces in names into underscores.
    const name = node.name.replaceAll('_', ' ');
    node.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const part = (mesh.material as Material).name;
      const material = new MeshStandardMaterial({ color: colours[part], roughness: 0.62 });
      mesh.material = material;
      materials.push(material);
      meshes.push(mesh);
      if (!pickable.includes(name)) return;
      muscleOf.set(mesh, name);
      if (part === 'muscle') byMuscle.set(name, material);
    });
  }

  let selected: string | null = null;
  let hovered: string | null = null;
  let queued = 0;
  const draw = () => {
    queued ||= requestAnimationFrame(() => {
      queued = 0;
      renderer.render(scene, camera);
    });
  };
  const paint = () => {
    for (const [name, m] of byMuscle) {
      m.color = new Color(name === selected ? MAIN : colours.muscle);
      m.emissive = new Color(name === hovered && name !== selected ? '#4a1016' : '#000000');
    }
    draw();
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
  canvas.style.touchAction = 'pan-y';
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
    distance = Math.max((HEIGHT * 0.58) / half, 0.42 / (half * camera.aspect)) + 0.2;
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
    const hit = ray.intersectObjects(meshes, false)[0];
    return (hit && muscleOf.get(hit.object as Mesh)) ?? null;
  };

  let down: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => {
    down = e.isPrimary ? { x: e.clientX, y: e.clientY } : null;
  };
  const onUp = (e: PointerEvent) => {
    // A drag turns the body; only a still press picks a muscle.
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
    down = null;
    const m = muscleAt(e);
    if (m) onPick(m);
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const m = muscleAt(e);
    if (m === hovered) return;
    hovered = m;
    canvas.style.cursor = m ? 'pointer' : 'grab';
    paint();
  };
  const onLeave = () => {
    hovered = null;
    paint();
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);

  return {
    select(muscle) {
      selected = muscle;
      paint();
    },
    face,
    dispose() {
      cancelAnimationFrame(queued);
      observer.disconnect();
      controls.dispose();
      for (const m of meshes) m.geometry.dispose();
      for (const m of materials) m.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
