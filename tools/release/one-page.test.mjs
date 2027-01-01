import { expect, it, vi } from 'vitest';
import { dataScript, onePage, releaseNotes } from './one-page.mjs';

const built = (code) => [
  { fileName: 'index.html', source: '<head>\n  <script type="module" crossorigin src="./assets/a.js"></script>\n  <link rel="stylesheet" crossorigin href="./assets/a.css">\n</head><body><div id="app"></div></body>' },
  { fileName: 'assets/a.js', code }, { fileName: 'assets/a.css', source: 'p { color: inherit }' },
];

it('puts everything into the page', () => {
  const page = onePage(built('say("</script>$&")'));
  expect(page).not.toMatch(/\b(src|href)=/);
  expect(page).toContain('say("<\\/script>$&")');
  expect(page).toContain('p { color: inherit }');
  expect(() => onePage([...built(''), { fileName: 'assets/b.js', code: '' }])).toThrow('one script');
});
it('hands a file over byte for byte, and passes other addresses on', async () => {
  const bytes = Uint8Array.from({ length: 300 }, (_, i) => i % 256), base = 'file:///C:/my%20maps/';
  const real = vi.fn(async () => 'elsewhere'), window = { fetch: real };
  const document = {
    baseURI: `${base}index.html`, createElement: () => ({ remove() {} }),
    head: { append(s) { expect(s.src).toBe(`${base}world/packs/0.ab.png.js`); new Function('mapFile', dataScript('world/packs/0.ab.png', bytes))(window.mapFile); s.onload(); } },
  };
  const shim = /<script>([^]*?)<\/script>/.exec(onePage(built('')))[1];
  new Function('window', 'document', shim)(window, document);
  expect(new Uint8Array(await (await window.fetch(`${base}world/packs/0.ab.png`)).arrayBuffer())).toEqual(bytes);
  expect(await window.fetch('https://example.org/')).toBe('elsewhere');
});
it('lists only what is new', () => {
  const notes = releaseNotes({ release: 4, areas: [{ improved: [{ release: 4, note: 'A bridge.' }, { release: 3, note: 'A road.' }] }], spots: [], news: [{ release: 4, note: 'A sea.', at: [] }, { release: 2, note: 'A hill.', at: [] }] });
  expect(notes).toContain('- A bridge.');
  expect(notes).toContain('- A sea.');
  expect(notes).not.toMatch(/A road|A hill/);
});
