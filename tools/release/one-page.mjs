// The parts of the download that are plain data in, data out. Tests: one-page.test.mjs.

/** Stands in for fetch() on a page opened from disk: runs the script beside the file, which hands over its bytes. */
function fromDisk() {
  const real = window.fetch, waiting = new Map();
  window.mapFile = (path, text) => {
    const raw = atob(text), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    waiting.get(path)?.(new Response(bytes));
  };
  window.fetch = (url, options) => {
    const folder = new URL('.', document.baseURI).href, asked = String(url);
    if (!asked.startsWith(folder)) return real(url, options);
    const path = decodeURIComponent(asked.slice(folder.length));
    return new Promise((done, fail) => {
      const script = document.createElement('script'), end = () => { waiting.delete(path); script.remove(); };
      waiting.set(path, done);
      script.src = `${asked}.js`;
      script.onload = end;
      script.onerror = () => {
        end();
        fail(new Error(`${path} is missing`));
        if (path !== 'world/world.json') return;
        const p = document.createElement('p');
        p.className = 'fatal';
        p.textContent = 'The map data is missing. Unzip the whole folder first, then open index.html from there.';
        document.getElementById('app').append(p);
      };
      document.head.append(script);
    });
  };
}

/** One file as a script that fromDisk() can load. */
export const dataScript = (path, bytes) => `mapFile(${JSON.stringify(path)},"${Buffer.from(bytes).toString('base64')}")`;

/** Puts the code and styles of a build into its page. `output` is what Vite built: a page, one script and maybe styles. */
export function onePage(output) {
  const pick = (end) => output.filter((f) => f.fileName.endsWith(end)), [html] = pick('.html'), js = pick('.js'), css = pick('.css');
  const other = output.filter((f) => ![html, ...js, ...css].includes(f)).map((f) => f.fileName);
  if (js.length !== 1 || other.length) throw new Error(`Expected one script and its styles, got ${[...js.map((f) => f.fileName), ...other]}`);
  // "</script" inside the code would end it early. In strings, where it can stand, the added backslash changes nothing.
  const code = js[0].code.replace(/<\/(script)/gi, '<\\/$1');
  const page = String(html.source).replace(/\s*<script\b[^>]*\bsrc=[^>]*><\/script>/g, '').replace(/\s*<link\b[^>]*rel="(stylesheet|modulepreload)"[^>]*>/g, '');
  const head = `<style>${css.map((f) => f.source).join('\n')}</style>\n<script>(${fromDisk})()</script>\n</head>`;
  return page.replace('</head>', () => head).replace('</body>', () => `<script type="module">${code}</script>\n</body>`);
}

/** The text of the GitHub release. */
export function releaseNotes({ release, areas, spots, news: notes = [] }) {
  const news = [...[...areas, ...spots].flatMap((a) => a.improved), ...notes].filter((n) => n.release === release).map((n) => `- ${n.note}`);
  return [
    'The map is live at https://alexadewit.github.io/wheel-of-time-map/.',
    '**To keep a copy and open it yourself:** download `wheel-of-time-map.zip`, unzip the whole folder, then open `index.html` in an up-to-date Chrome or Edge. Nothing needs to be installed, and it works without an internet connection.',
    ...(news.length ? [`**New in this release**\n\n${[...new Set(news)].join('\n')}`] : []),
    'This is an unofficial fan project. See the notice and the license in the folder.',
  ].join('\n\n') + '\n';
}
