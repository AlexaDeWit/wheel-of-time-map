// A browser may keep index.html for ten minutes, as GitHub Pages tells it to, while world.json is always asked for
// anew. So for a while after a publish an old page can meet a new world.

const KEY = 'fetched-page';

/** True when this page is older than the world it got, and the browser now has the new page: then load it again.
 *  `page` is the script that the world was published with. False where nothing can be gained, so a page never goes round in circles. */
export async function pageIsOld(page: string | undefined, scripts: string[], address: string): Promise<boolean> {
  const own = scripts.filter((s) => s.includes('/assets/'));
  if (!page || !own.length || own.some((s) => s.endsWith(`/${page}`))) return false; // the copy on disk has no script file
  try {
    if (sessionStorage.getItem(KEY) === page) return false;
    const text = await (await fetch(address, { cache: 'reload' })).text(); // puts the answer in place of the kept one
    if (!text.includes(page)) return false; // the server itself is still behind
    sessionStorage.setItem(KEY, page);
    return true;
  } catch { return false; }
}
