// Makes what moves of each kind of animal away from the page, as the first of a kind takes some tens of milliseconds.
import { living } from '../../kits/beasts/living';
import { beastOf } from '../../kits/beasts/list';

const port = self as unknown as { onmessage: (e: MessageEvent<{ key: string; beast: string; gaits: string[]; bare: string[] }>) => void; postMessage(m: unknown, move?: Transferable[]): void };
port.onmessage = ({ data: { key, beast, gaits, bare } }) => {
  const life = living(beastOf(beast), gaits, bare), skins = [...new Set(life.model.levels)];
  port.postMessage({ key, life }, [life.bones.table.buffer as ArrayBuffer, ...skins.flatMap((s) => [s.pos, s.normal, s.bones, s.shares, s.paint, s.index].map((a) => a.buffer as ArrayBuffer))]);
};
