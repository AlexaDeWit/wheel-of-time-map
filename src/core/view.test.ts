import { BufferGeometry, Mesh, PerspectiveCamera, Scene, Sphere, Vector3 } from 'three/webgpu';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { XY } from '../contracts';
import table from '../../world/skeleton/globe.json';
import meta from '../../world/skeleton/meta.json';
import { bent, Globe, useGlobe } from './globe';
import { bentBall, skipUnseen } from './view';

const g = new Globe({ ...meta, tiles: {}, spots: [], release: 0, minZoom: 0, maxZoom: 4 } as any, table);
beforeAll(() => useGlobe(g));
afterAll(() => useGlobe(null));

/** Looks from miles up over the scene's middle, which lies at `over`, and tells whether a ball is drawn. */
function drawn(over: XY, up: number, pitch: number, heading: number, at: Vector3, r: number, eye: XY = [0, 0]) {
  const camera = new PerspectiveCamera(60, 1, 0.01, 24_000), scene = new Scene(), mesh = new Mesh(new BufferGeometry());
  camera.position.set(eye[0], up, eye[1]);
  camera.rotation.set((pitch * Math.PI) / 180, (-heading * Math.PI) / 180, 0, 'YXZ');
  camera.updateMatrixWorld();
  g.settle(over, camera.position);
  mesh.geometry.boundingSphere = new Sphere(new Vector3(), r);
  mesh.position.copy(at);
  scene.add(mesh);
  skipUnseen(scene, camera);
  const first = mesh.layers.test(camera.layers);
  skipUnseen(scene, camera);
  expect(mesh.layers.test(camera.layers)).toBe(first);
  return { first, camera };
}

it('puts a ball round everything it held before the globe bent it', () => {
  for (const over of [[0, 0], [-1320, -454], [3000, -2500], [-12000, -1500], [4900, -5000]] as XY[]) {
    g.settle(over, { x: 0, y: 3, z: 0 });
    for (const far of [0, 40, 900, 3000]) for (const r of [0.1, 5, 20, 400]) {
      const c = new Vector3(far, 0, -far / 2), ball = bentBall(new Sphere(c, r), new Sphere());
      for (let a = 0; a < 6.3; a += 0.2) for (const k of [0.5, 1]) {
        const p = bent(new Vector3(c.x + Math.cos(a) * r * k, 0, c.z + Math.sin(a) * r * k));
        expect(p.distanceTo(ball.center), `${over} ${far} ${r}`).toBeLessThanOrEqual(ball.radius);
      }
    }
  }
});

it('draws what the globe brings into view, and leaves out what is behind the eye or the world', () => {
  const north = (miles: number) => new Vector3(0, 0, -miles);
  expect(drawn([0, 0], 0.03, 0, 0, north(5), 0.1).first).toBe(true);
  expect(drawn([0, 0], 0.03, 0, 180, north(5), 0.1).first).toBe(false);
  expect(drawn([0, 0], 0.03, 0, 0, north(900), 50).first).toBe(false); // far below the horizon
  // From orbit, looking straight down: a place 3,000 miles off on the sheet lies well inside the picture on the globe.
  expect(drawn([0, 0], 9000, -90, 0, new Vector3(-3000, 0, 0), 50).first).toBe(true);
  expect(drawn([0, 0], 9000, -90, 0, new Vector3(0, 0, 7500), 50).first).toBe(false); // on the other side
});

it('never leaves out a ball whose middle is on screen', () => {
  for (const [over, up, pitch, step] of [[[-20, 30], 0.5, -5, 1], [[-400, -300], 30, -40, 10], [[0, -900], 2500, -60, 400], [[500, 0], 9000, -80, 400]] as [XY, number, number, number][]) {
    for (const eye of [[0, 0], [7, -12]] as XY[]) {
      let looked = 0;
      for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
        const at = new Vector3(eye[0] + i * step, 0, eye[1] + j * step), { first, camera } = drawn(over, up, pitch, 0, at, step / 400, eye), p = bent(at.clone());
        const v = p.clone().sub(camera.position), screen = p.project(camera);
        if (Math.abs(screen.x) < 1 && Math.abs(screen.y) < 1 && screen.z > 0 && screen.z < 1 && !g.behind(v, 1)) { looked++; expect(first, `${over} ${at.x} ${at.z}`).toBe(true); }
      }
      expect(looked, `${over}`).toBeGreaterThan(20);
    }
  }
});
