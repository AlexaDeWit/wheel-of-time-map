// Many things that stay on the graphics card, which picks each frame what to draw and in which shape. The page
// sends a thing once, when it is made, and then only one row of numbers a frame for each slot of things.
import {
  InstancedBufferGeometry, IndirectStorageBufferAttribute, Mesh, StorageBufferAttribute, type BufferGeometry, type ComputeNode, type Node, type WebGPURenderer,
} from 'three/webgpu';
import { Fn, If, atomicAdd, atomicLoad, atomicStore, instanceIndex, min, storage, uint, uniform } from 'three/tsl';
import type { V4 } from './shader';

/** One thing: its own numbers, and those of its slot. */
export interface Thing { own: V4[]; slot: V4[] }
type Index = Node<'uint'>;

export interface Setup {
  slots: number;
  /** Things in each slot, and how many groups of four numbers each thing and each slot has. */
  perSlot: number; own: number; slot: number;
  /** The shapes to pick from. */
  shapes: BufferGeometry[];
  /** The most to draw of one shape. Beyond it things go missing at random, so keep well below: see counted(). */
  room: number;
  /** The shape to draw a thing in, or -1 for none. Runs in a compute shader, for things in slots in use. */
  pick(thing: Thing): Node<'int'>;
}

/** Everything the card picks for itself, which three.js can't count. */
export const pickers = new Set<Picked>();

export class Picked {
  /** Drawn when last counted. */
  triangles = 0;
  /** Numbers of each thing and each slot. After a change, call sent() or flush(). */
  readonly things: Float32Array; readonly rows: Float32Array;
  /** One for each shape, without a material: give it one that reads thing(). */
  readonly meshes: Mesh<InstancedBufferGeometry>[];
  private readonly buffers: StorageBufferAttribute[];
  private readonly thingBuffer: StorageBufferAttribute; private readonly rowBuffer: StorageBufferAttribute;
  private readonly passes: ComputeNode[];
  private readonly picks: StorageBufferAttribute; private readonly counts: StorageBufferAttribute; private readonly args: IndirectStorageBufferAttribute;
  private readonly free: number[];

  constructor(private readonly o: Setup) {
    const { slots, perSlot, own, slot, shapes, room } = o, n = slots * perSlot;
    this.things = new Float32Array(n * own * 4);
    this.rows = new Float32Array(slots * slot * 4);
    this.thingBuffer = new StorageBufferAttribute(this.things, 4);
    this.rowBuffer = new StorageBufferAttribute(this.rows, 4);
    this.picks = new StorageBufferAttribute(new Uint32Array(shapes.length * room), 1);
    const counts = this.counts = new StorageBufferAttribute(new Uint32Array(shapes.length), 1);
    // For each shape: corners, copies, first corner, first copy.
    this.args = new IndirectStorageBufferAttribute(new Uint32Array(shapes.flatMap((s) => [s.attributes.position.count, 0, 0, 0])), 1);
    this.buffers = [this.thingBuffer, this.rowBuffer, this.picks, counts, this.args];
    this.free = Array.from({ length: slots }, (_, i) => slots - 1 - i);

    const count = storage(counts, 'uint', shapes.length).toAtomic() as any, out = storage(this.picks, 'uint', shapes.length * room) as any, args = storage(this.args, 'uint', shapes.length * 4) as any;
    this.passes = [
      Fn(() => { atomicStore(count.element(instanceIndex), uint(0)); })().compute(shapes.length),
      Fn(() => {
        const t = this.read(instanceIndex as unknown as Index);
        If(t.slot[0].w.greaterThan(0), () => {
          const shape = (o.pick(t) as any).toVar();
          If(shape.greaterThanEqual(0), () => {
            const at = (atomicAdd(count.element(uint(shape)), uint(1)) as any).toVar();
            If(at.lessThan(uint(room)), () => { out.element(uint(shape).mul(room).add(at)).assign(instanceIndex); });
          });
        });
      })().compute(n),
      Fn(() => { args.element(instanceIndex.mul(4).add(1)).assign((min as any)(atomicLoad(count.element(instanceIndex)), uint(room))); })().compute(shapes.length),
    ] as unknown as ComputeNode[];

    pickers.add(this);
    this.meshes = shapes.map((shape, k) => {
      const g = new InstancedBufferGeometry();
      for (const name of ['position', 'normal', 'aBand']) if (shape.attributes[name]) g.setAttribute(name, shape.attributes[name]);
      g.setIndirect(this.args, k * 16);
      g.instanceCount = 1; // the card knows better
      const mesh = new Mesh(g);
      mesh.userData.first = k * room;
      mesh.frustumCulled = mesh.matrixAutoUpdate = false;
      return mesh;
    });
  }
  private read(i: Index): Thing {
    const { slots, perSlot, own, slot } = this.o, things = storage(this.thingBuffer, 'vec4', slots * perSlot * own).toReadOnly() as any, rows = storage(this.rowBuffer, 'vec4', slots * slot).toReadOnly() as any;
    const row = (i as any).div(uint(perSlot)).toVar(), at = (i as any).toVar();
    return { own: Array.from({ length: own }, (_, k) => things.element(at.mul(own).add(k)).toVar()), slot: Array.from({ length: slot }, (_, k) => rows.element(row.mul(slot).add(k)).toVar()) };
  }
  /** For the materials of `meshes`: the thing being drawn. */
  thing(): Thing {
    const { shapes, room } = this.o, first = uniform(0, 'uint').onObjectUpdate(({ object }: any) => object.userData.first) as any;
    return this.read((storage(this.picks, 'uint', shapes.length * room).toReadOnly() as any).element(first.add(instanceIndex)));
  }
  /** A slot for new things, or -1 when all are taken. Its row must have a number above 0 as its fourth to be drawn. */
  take(): number { return this.free.pop() ?? -1; }
  give(slot: number) { this.rows.fill(0, slot * this.o.slot * 4, (slot + 1) * this.o.slot * 4); this.free.push(slot); }
  /** The things of this slot have changed. */
  sent(slot: number) { const n = this.o.perSlot * this.o.own * 4; this.thingBuffer.addUpdateRange(slot * n, n); this.thingBuffer.needsUpdate = true; }
  /** Sends the rows and lets the card pick. Once a frame. */
  flush(renderer: WebGPURenderer) {
    for (const m of this.meshes) m.visible = true;
    this.rowBuffer.needsUpdate = true;
    renderer.compute(this.passes);
  }
  /** Draws nothing until the next flush(). */
  rest() { for (const m of this.meshes) m.visible = false; this.triangles = 0; }
  /** How many of each shape the card picked last, also beyond `room`. Takes a frame or more to come back. */
  async counted(renderer: WebGPURenderer): Promise<number[]> {
    const each = [...new Uint32Array(await renderer.getArrayBufferAsync(this.counts) as ArrayBuffer)];
    if (this.meshes[0].visible) this.triangles = each.reduce((n, k, i) => n + (Math.min(k, this.o.room) * this.o.shapes[i].attributes.position.count) / 3, 0);
    return each;
  }
  dispose(renderer: WebGPURenderer) {
    pickers.delete(this);
    for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); }
    for (const p of this.passes) p.dispose();
    for (const b of this.buffers) (renderer as any)._attributes?.delete(b); // three frees a storage buffer in no other way
  }
}
