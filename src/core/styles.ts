import type { StylePack } from '../contracts';

const packs = import.meta.glob<{ default: StylePack }>('../styles/*/index.ts');
const idOf = (path: string) => path.split('/').at(-2)!;

const textured = new Set<StylePack>(); // packs whose textures are already loaded

/** The pack shown when the address doesn't name one. The style piece changes this line. */
export const DEFAULT_STYLE = 'neutral';
export const styleIds = Object.keys(packs).map(idOf);

/** An unknown id gives the default pack. */
export async function loadStyle(id: string | null): Promise<StylePack> {
  const find = (want: string | null) => Object.keys(packs).find((p) => idOf(p) === want);
  const path = find(id) ?? find(DEFAULT_STYLE)!;
  const style = (await packs[path]()).default;
  if (style.textures && !textured.has(style)) {
    for (const [name, value] of Object.entries(await style.textures())) {
      if (style.uniforms[name]) style.uniforms[name].value = value;
      else style.uniforms[name] = { value };
    }
    textured.add(style);
  }
  return style;
}

/** Puts the pack's CSS properties and label font on the page. */
export function applyCss(style: StylePack, root: HTMLElement) {
  for (const [k, v] of Object.entries(style.css)) root.style.setProperty(k, v);
  root.style.setProperty('--label-font', style.labelFont.family);
  const { family, url } = style.labelFont;
  if (!url) return;
  const face = new FontFace(family.split(',')[0].replace(/['"]/g, '').trim(), `url(${JSON.stringify(url)})`);
  face.load().then((f) => document.fonts.add(f), (e) => console.warn('Label font did not load', e));
}
