// What both galleries share: a meadow under the style's own sky, and a camera that goes round what stands on it.
import { ColorManagement, Color, Frustum, Mesh, PerspectiveCamera, PlaneGeometry, Scene, Vector3, WebGPURenderer } from 'three/webgpu';
import { sightOf } from '../core/view';
import { cameraProjectionMatrix, int, normalize, positionGeometry, varying, vec3, vec4 } from 'three/tsl';
import { Biome, type Quality, type StylePack } from '../contracts';
import { columnOf, countRight, sideBySide, farthest, modelAt, sceneUniforms, sight, styledMaterial, surface, toClip, unview } from '../core/shader';

export const FT = 1 / 6000;
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', into?: HTMLElement): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.textContent = text; into?.append(e); return e; };

/** Null if this browser can't draw it, which it then says on the page. `closest` is how near one may come, in feet. */
export async function openStage(root: HTMLElement, style: StylePack, quality: Quality, closest = 4) {
  const card = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
  if (!card) { const p = el('p', 'This browser can’t draw the gallery. It needs WebGPU, as in a recent Chrome, Edge or Safari.', root); p.className = 'fatal'; return null; }
  const renderer = new WebGPURenderer({ antialias: card.info?.architecture !== 'swiftshader', reversedDepthBuffer: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = ColorManagement.workingColorSpace;
  await renderer.init();
  countRight(renderer);
  sideBySide(renderer);
  renderer.info.autoReset = false;
  root.append(renderer.domElement);

  const scene = new Scene(), camera = new PerspectiveCamera(55, 1, 0.5 * FT, 60);
  sceneUniforms.uExaggeration.value = 1;
  const meadow = new Mesh(new PlaneGeometry(30, 30, 80, 80).rotateX(-Math.PI / 2).translate(0, -0.1 * FT, 0)), green = new Color(style.biomeColor[Biome.Grassland]), at = modelAt(positionGeometry), here = varying(at);
  meadow.material = styledMaterial({ clip: toClip(at), color: () => { const { miles, dir } = sight(here); return vec4(style.shade.haze(style.shade.terrain(surface(here, miles, { biomeA: int(Biome.Grassland), baseColor: vec3(green.r, green.g, green.b), shore: here.x.mul(0).add(40) })).rgb, miles, dir), 1); } });
  meadow.frustumCulled = false;
  const sky = new Mesh(new PlaneGeometry(2, 2)), p = positionGeometry.xy;
  const dir = varying(unview(vec3(p.x.div(columnOf(cameraProjectionMatrix, 0).x), p.y.div(columnOf(cameraProjectionMatrix, 1).y), -1)));
  sky.material = styledMaterial({ depthWrite: false, clip: farthest(p), color: () => vec4(style.shade.sky(normalize(dir)), 1) });
  sky.frustumCulled = false; sky.renderOrder = 1000;
  scene.add(meadow, sky);

  // ---------- Looking round ----------
  /** Radians, and feet from `middle`, which is in feet too. */
  const view = { yaw: 0.5, pitch: 0.2, back: 120, /** For pictures: the camera goes wherever it is told, even under the ground, and looks straight at the middle. */ free: false }, middle = new Vector3();
  const canvas = renderer.domElement, fingers = new Map<number, [number, number]>();
  let pinch = 0;
  canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; };
  canvas.onpointerup = canvas.onpointercancel = (e) => { fingers.delete(e.pointerId); pinch = 0; };
  const slide = (dx: number, dy: number) => { const k = (view.back * 1.04) / canvas.clientHeight, c = Math.cos(view.yaw), s = Math.sin(view.yaw); middle.x += (-dx * c - dy * s) * k; middle.z += (dx * s - dy * c) * k; };
  canvas.onpointermove = (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const dx = e.clientX - was[0], dy = e.clientY - was[1];
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()], wide = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoom(pinch / wide);
      pinch = wide; slide(dx / 2, dy / 2);
    } else if (e.buttons & 2 || e.shiftKey) slide(dx, dy);
    else { view.yaw -= dx * 0.006; view.pitch = Math.min(1.5, Math.max(-0.1, view.pitch + dy * 0.005)); }
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  const zoom = (by: number) => { view.back = Math.min(20_000, Math.max(closest, view.back * by)); };
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  addEventListener('keydown', (e) => { const k = e.key; if (k === 'ArrowLeft') view.yaw -= 0.1; else if (k === 'ArrowRight') view.yaw += 0.1; else if (k === '+') zoom(0.9); else if (k === '-') zoom(1.1); });

  const resize = () => { renderer.setPixelRatio(quality.pixelRatio); renderer.setSize(root.clientWidth, root.clientHeight); camera.aspect = root.clientWidth / Math.max(1, root.clientHeight); };
  addEventListener('resize', resize);
  resize();

  const frustum = new Frustum(), v = new Vector3(), begun = performance.now();
  /** Before each frame: puts the camera where `view` says. */
  const look = (t: number, lowest = 1.5): Frustum => {
    const flat = Math.cos(view.pitch) * view.back, side = root.clientWidth > 640 && !view.free ? 0.16 : 0;
    camera.position.set(middle.x + Math.sin(view.yaw) * flat, Math.max(view.free ? -Infinity : lowest, middle.y + Math.sin(view.pitch) * view.back), middle.z + Math.cos(view.yaw) * flat).multiplyScalar(FT);
    camera.lookAt(v.copy(middle).multiplyScalar(FT));
    camera.near = Math.max(view.free ? 0.1 : 0.4, view.back * 0.02) * FT;
    camera.setViewOffset(root.clientWidth, root.clientHeight, -root.clientWidth * side, side || view.free ? 0 : root.clientHeight * 0.2, root.clientWidth, root.clientHeight); // the panel covers part of the page
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    sceneUniforms.uTime.value = (t - begun) / 1000;
    style.update?.({ dt: 0.016, time: (t - begun) / 1000, altitudeMiles: camera.position.y });
    return sightOf(camera, frustum);
  };
  /** Names on the ground, which `tags` holds as elements in the same order. */
  const label = (list: readonly { x: number; z: number }[], tags: HTMLElement) => list.forEach((tag, i) => { const e = tags.children[i] as HTMLElement; v.set(tag.x, 0, tag.z).multiplyScalar(FT).project(camera); e.style.left = `${(v.x + 1) * 50}%`; e.style.top = `${(1 - v.y) * 50}%`; e.hidden = v.z > 1 || v.z < 0; });
  return { renderer, scene, camera, view, middle, zoom, look, label };
}
