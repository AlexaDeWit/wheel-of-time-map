import { BufferAttribute, BufferGeometry, Line, LineBasicMaterial } from 'three';
import { FEET_PER_MILE, type Ctx, type Line as MapLine } from '../contracts';
import { Anchors } from './anchors';

/** One-pixel lines at their recorded elevations. A stand-in until rivers and roads have real shapes. */
export function drapedLines(ctx: Ctx, types: MapLine['type'][], colour: string) {
  const material = new LineBasicMaterial({ color: colour });
  const anchors = new Anchors();
  const lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
  const objects = ctx.world.lines.filter((l) => types.includes(l.type)).map((l) => {
    const [x0, y0] = l.points[0];
    const at = l.points.flatMap(([x, y, h]) => [x - x0 - Math.round((x - x0) / lap) * lap, h / FEET_PER_MILE, y0 - y]);
    const object = new Line(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3)), material);
    object.frustumCulled = false;
    anchors.add(object, [x0, y0], () => 0, false);
    ctx.scene.add(object);
    return object;
  });
  return {
    update() {
      anchors.update(ctx.space);
      for (const o of objects) {
        o.scale.y = ctx.space.exaggeration;
        o.position.y = ctx.camera.position.y * 0.003; // lift clear of the coarse ground
      }
    },
    color(c: string) { material.color.set(c); },
    dispose() { for (const o of objects) { o.removeFromParent(); o.geometry.dispose(); } material.dispose(); anchors.clear(); },
  };
}
