// Many things that stay on the graphics card, which picks each frame what to draw and in which shape. The page
// sends a thing once, when it is made, and then only one row of numbers a frame for each slot of things.
import {
  InstancedBufferGeometry, IndirectStorageBufferAttribute, Mesh, StorageBufferAttribute, type BufferGeometry, type ComputeNode, type Node, type WebGPURenderer,
} from 'three/webgpu';
import { Fn, If, Loop, atomicAdd, atomicLoad, atomicStore, instanceIndex, int, storage, uint, uniform } from 'three/tsl';
import type { V4 } from './shader';

/** One thing: its own numbers, and those of its slot. */
export interface Thing { own: V4[]; slot: V4[] }
type Index = Node<'uint'>;

export interface Setup {
  slots: number;
  /** Things in each slot, and how many groups of four numbers each thing and each slot has. */
  perSlot: number; own: number; slot: number;
  /** The shapes to pick from, and room for how many: with more than are here, add() brings the others. */
  shapes: BufferGeometry[]; most?: number;
  /** The shape to draw a thing in, or -1 for none. Runs in a compute shader, for things in slots in use. */
  pick(thing: Thing): Node<'int'>;
}

/** Everything the card picks for itself, which three.js can't count. */
export const pickers = new Set<Picked>();

export class Picked {
  /** Drawn when last counted. */
  triangles = 0;
  /** The things, until they are on the card: after that the page keeps no copy of these many megabytes. */
  things: Float32Array | null;
  /** Numbers of each slot, sent by flush(). */
  readonly rows: Float32Array;
  /** One for each shape, without a material: give it one that reads thing(). */
  readonly meshes: Mesh<InstancedBufferGeometry>[] = [];
  private readonly shapes: BufferGeometry[] = []; private readonly most: number;
  private readonly buffers: StorageBufferAttribute[];
  private readonly thingBuffer: StorageBufferAttribute; private readonly rowBuffer: StorageBufferAttribute;
  private readonly passes: ComputeNode[];
  private readonly picks: StorageBufferAttribute; private readonly chosen: StorageBufferAttribute; private readonly starts: StorageBufferAttribute; private readonly counts: StorageBufferAttribute; private readonly args: IndirectStorageBufferAttribute;
  private readonly free: number[];
  private resting = true;
  private device: GPUDevice | undefined; private held: GPUBuffer | undefined;

  constructor(private readonly o: Setup) {
    const { slots, perSlot, own, slot, shapes } = o, n = slots * perSlot, most = this.most = o.most ?? shapes.length;
    this.things = new Float32Array(n * own * 4);
    this.rows = new Float32Array(slots * slot * 4);
    this.thingBuffer = new StorageBufferAttribute(this.things!, 4);
    this.rowBuffer = new StorageBufferAttribute(this.rows, 4);
    // The things picked, shape by shape, each list right after the one before. So they take the same room however many shapes there are.
    this.picks = new StorageBufferAttribute(new Uint32Array(n), 1);
    const chosen = this.chosen = new StorageBufferAttribute(new Int32Array(n), 1); // the shape of each thing this frame, or -1
    this.starts = new StorageBufferAttribute(new Uint32Array(most + 1), 1); // where each shape's list starts
    const counts = this.counts = new StorageBufferAttribute(new Uint32Array(most), 1);
    // For each shape: corners, copies, first corner, first copy.
    this.args = new IndirectStorageBufferAttribute(new Uint32Array(most * 4), 1);
    this.buffers = [this.thingBuffer, this.rowBuffer, this.picks, chosen, this.starts, counts, this.args];
    this.free = Array.from({ length: slots }, (_, i) => slots - 1 - i);

    const count = storage(counts, 'uint', most).toAtomic() as any, out = storage(this.picks, 'uint', n) as any, shapeOf = storage(chosen, 'int', n) as any, next = storage(this.starts, 'uint', most + 1).toAtomic() as any, args = storage(this.args, 'uint', most * 4) as any;
    this.passes = [
      Fn(() => { atomicStore(count.element(instanceIndex), uint(0)); })().compute(most),
      Fn(() => {
        const { at: i, slot } = this.slotOf(instanceIndex as unknown as Index), shape = int(-1).toVar();
        If(slot[0].w.greaterThan(0), () => { shape.assign(o.pick({ slot, own: this.ownOf(i) })); });
        If(shape.greaterThanEqual(0), () => { atomicAdd(count.element(uint(shape)), uint(1)); });
        shapeOf.element(instanceIndex).assign(shape);
      })().compute(n),
      // One after the other: where each list starts. Each start is put a place late, and filling the lists moves it on
      // to the end of its own, which is the start of the next. So afterwards every start is in its place.
      Fn(() => {
        const sum = uint(0).toVar();
        atomicStore(next.element(uint(0)), uint(0));
        Loop({ start: uint(0), end: uint(most), type: 'uint', condition: '<' } as any, ({ i }: any) => {
          const many = (atomicLoad(count.element(i)) as any).toVar();
          atomicStore(next.element(i.add(1)), sum);
          args.element(i.mul(4).add(1)).assign(many);
          sum.addAssign(many);
        });
      })().compute(1, [1]),
      Fn(() => {
        const shape = shapeOf.element(instanceIndex).toVar();
        If(shape.greaterThanEqual(0), () => { out.element(atomicAdd(next.element(uint(shape).add(1)), uint(1))).assign(instanceIndex); });
      })().compute(n),
    ] as unknown as ComputeNode[];

    pickers.add(this);
    for (const shape of shapes) this.add(shape);
  }
  /** One more shape to pick from. Its number is that of its mesh in `meshes`. */
  add(shape: BufferGeometry): Mesh<InstancedBufferGeometry> {
    const k = this.meshes.length;
    if (k >= this.most) throw new Error('No room for another shape');
    const mesh = this.meshOf(shape, k);
    this.shapes.push(shape); this.meshes.push(mesh);
    return mesh;
  }
  /** Puts another shape in the place of one that nothing uses any more. Gives its new mesh. */
  replace(k: number, shape: BufferGeometry): Mesh<InstancedBufferGeometry> {
    const old = this.meshes[k];
    old.removeFromParent(); old.geometry.dispose();
    this.shapes[k] = shape;
    return (this.meshes[k] = this.meshOf(shape, k));
  }
  private meshOf(shape: BufferGeometry, k: number): Mesh<InstancedBufferGeometry> {
    const g = new InstancedBufferGeometry();
    for (const name of ['position', 'normal', 'aBand', 'aFrom', 'aDye']) if (shape.attributes[name]) g.setAttribute(name, shape.attributes[name]);
    this.args.array[k * 4] = shape.attributes.position.count;
    this.args.addUpdateRange(k * 4, 1); // this number alone, as the card writes the others
    this.args.needsUpdate = true;
    g.setIndirect(this.args, k * 16);
    g.instanceCount = 1; // the card knows better
    const mesh = new Mesh(g);
    mesh.userData.shape = k;
    mesh.frustumCulled = mesh.matrixAutoUpdate = false;
    return mesh;
  }
  private slotOf(i: Index): { at: any; slot: V4[] } {
    const { slots, perSlot, slot } = this.o, rows = storage(this.rowBuffer, 'vec4', slots * slot).toReadOnly() as any;
    const at = (i as any).toVar(), row = at.div(uint(perSlot)).toVar();
    return { at, slot: Array.from({ length: slot }, (_, k) => rows.element(row.mul(slot).add(k)).toVar()) };
  }
  private ownOf(at: any): V4[] {
    const { slots, perSlot, own } = this.o, things = storage(this.thingBuffer, 'vec4', slots * perSlot * own).toReadOnly() as any;
    return Array.from({ length: own }, (_, k) => things.element(at.mul(own).add(k)).toVar());
  }
  /** For the materials of `meshes`: the thing being drawn. */
  thing(): Thing {
    const shape = uniform(0, 'uint').onObjectUpdate(({ object }: any) => object.userData.shape) as any;
    const first = (storage(this.starts, 'uint', this.most + 1).toReadOnly() as any).element(shape);
    const { at, slot } = this.slotOf((storage(this.picks, 'uint', this.o.slots * this.o.perSlot).toReadOnly() as any).element(first.add(instanceIndex)));
    return { own: this.ownOf(at), slot };
  }
  /** A slot for new things, or -1 when all are taken. Its row must have a number above 0 as its fourth to be drawn. */
  take(): number { return this.free.pop() ?? -1; }
  give(slot: number) { this.rows.fill(0, slot * this.o.slot * 4, (slot + 1) * this.o.slot * 4); this.free.push(slot); }
  /** Sends all things of a slot. */
  send(slot: number, data: Float32Array<ArrayBuffer>) {
    const at = slot * this.o.perSlot * this.o.own * 4;
    if (this.things) this.things.set(data, at);
    else this.device!.queue.writeBuffer(this.held!, at * 4, data);
  }
  /** Sends the rows and lets the card pick. Once a frame. */
  flush(renderer: WebGPURenderer) {
    this.resting = false;
    for (const m of this.meshes) m.visible = true;
    this.rowBuffer.needsUpdate = true;
    renderer.compute(this.passes);
    if (!this.things) return;
    const backend = renderer.backend as any; // three has no way to send part of a buffer without a copy of it all
    this.device = backend?.device;
    this.held = this.device && backend.get(this.thingBuffer).buffer;
    if (!this.held) return;
    this.things = null;
    this.thingBuffer.array = new Float32Array(0);
    this.picks.array = new Uint32Array(0); // only the card ever reads or writes these
    this.chosen.array = new Int32Array(0);
  }
  /** After flush(): leaves out the shapes that no slot in use can need. Each costs a draw call even if the card picks it for nothing. */
  only(may: (shape: number) => boolean) { this.meshes.forEach((m, k) => { m.visible = may(k); }); }
  /** Draws nothing until the next flush(). */
  rest() { this.resting = true; for (const m of this.meshes) m.visible = false; this.triangles = 0; }
  /** How many of each shape the card picked last. Takes a frame or more to come back. */
  async counted(renderer: WebGPURenderer): Promise<number[]> {
    const each = [...new Uint32Array(await renderer.getArrayBufferAsync(this.counts) as ArrayBuffer)];
    if (this.resting) return each.fill(0); // these are from before
    this.triangles = this.shapes.reduce((n, s, i) => n + (each[i] * s.attributes.position.count) / 3, 0);
    return each;
  }
  dispose(renderer: WebGPURenderer) {
    pickers.delete(this);
    for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); }
    for (const p of this.passes) p.dispose();
    for (const b of this.buffers) (renderer as any)._attributes?.delete(b); // three frees a storage buffer in no other way
  }
}
