// What index.html needs before any code has come: the style's colours, and which files are on their way and how large they are.
import { gzipSync } from 'node:zlib';
import { css } from '../src/styles/woven/css.ts'; // the style of DEFAULT_STYLE in src/core/styles.ts

const PAGE = 'index.html';
/** A plugin for Vite. Puts the list into the page as `#files`: `first` are needed to start, and `later` are all others that this page may ask for.
 *  A page opened from disk holds all its code itself, and goes without the `list`. */
export const opening = ({ list = true } = {}) => ({
  name: 'opening',
  transformIndexHtml: {
    order: 'post',
    handler(html, { filename, bundle }) {
      if (!filename.replaceAll('\\', '/').endsWith(`/${PAGE}`)) return html;
      const tags = [{ tag: 'style', children: `:root{${Object.entries(css).map(([k, v]) => `${k}:${v}`).join(';')}}`, injectTo: 'head-prepend' }];
      const entry = list && Object.values(bundle ?? {}).find((c) => c.type === 'chunk' && c.isEntry && c.facadeModuleId?.endsWith(`/${PAGE}`));
      if (entry) {
        const all = new Set(), first = new Set();
        const look = (name, into, lazy) => {
          if (into.has(name)) return;
          into.add(name);
          const c = bundle[name];
          for (const n of c?.imports ?? []) look(n, into, lazy);
          if (lazy) for (const n of c?.dynamicImports ?? []) look(n, into, lazy);
          for (const n of [...(c?.viteMetadata?.importedCss ?? []), ...(c?.viteMetadata?.importedAssets ?? [])]) into.add(n);
        };
        look(entry.fileName, first, false);
        look(entry.fileName, all, true);
        // The two that the code asks for as soon as it runs. Asked for together with it, they cost no second trip.
        const soon = Object.values(bundle).filter((c) => c.type === 'chunk' && /\/src\/styles\/woven\/index\.ts$|\/world\/skeleton\/globe\.json$/.test(c.facadeModuleId ?? ''));
        for (const c of soon) look(c.fileName, first, false);
        const sizes = (names) => Object.fromEntries([...names].filter((n) => bundle[n]).map((n) => [n, gzipSync(bundle[n].code ?? bundle[n].source).length]));
        const later = [...all].filter((n) => !first.has(n));
        const others = Object.keys(bundle).filter((n) => n.startsWith('assets/') && !all.has(n) && !first.has(n));
        tags.push(...soon.map((c) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `./${c.fileName}` }, injectTo: 'head' })),
          { tag: 'script', attrs: { type: 'application/json', id: 'files' }, children: JSON.stringify({ first: sizes(first), later: sizes(later), others }), injectTo: 'head' });
      }
      // A style sheet in the head would hold back the bar, and the script below it, until it has come.
      const sheets = list ? html.match(/<link rel="stylesheet"[^>]*>/g) ?? [] : [];
      for (const s of sheets) html = html.replace(s, '');
      return { html: html.replace('</body>', () => `${sheets.join('')}</body>`), tags };
    },
  },
});
