// The browser demo: the studio page with no server behind it. It turns itself on when the page is
// served by GitHub Pages (github.io or justaddz.com), or when the address has ?demo in it; in the installed studio this file does nothing.
//
// The studio page talks to its own local server (server.py) under /api/. In the demo every one of
// those calls is answered right here, in the page, and none is sent anywhere:
//
//   works in the page alone            Cubi, opening or dropping a model (.glb .gltf .fbx .obj), Mixamo .fbx
//                                      and .bvh animations and their fitting, creature motions, fewer triangles,
//                                      smaller textures, the Edges / UVs / Stats views, the motion check,
//                                      skill effects (presets, your own sheets and frames), screenshots,
//                                      turntable videos, export to GLB, FBX and USDZ. Saved files are downloads.
//   needs server.py (not in the demo)  every AI engine (models from pictures, bones, motions from words, effect
//                                      videos, the picture maker, Tripo), the automatic pipeline, Claude's studio
//                                      tool and its pane, the exports folder ("Show in folder", copying into a
//                                      game's folder, the list of saved files), the toolbox in its own window.
(() => {
  const asked = new URLSearchParams(location.search).has('demo');
  if (!asked && !/(^|\.)(github\.io|justaddz\.com)$/i.test(location.hostname)) return;
  window.STUDIO_DEMO = true;
  document.documentElement.classList.add('demo');

  const REPO = 'https://github.com/lurkar/just-add-z';
  const NOT_HERE = 'Not in the browser demo: this needs Just Add Z installed on your PC.';
  const real = window.fetch.bind(window);
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const none = () => new Response(null, { status: 204 });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const blobOf = body => (body instanceof Blob ? body : new Blob([body || '']));
  let thumb = null;

  async function answer(path, q, init) {
    const post = String(init.method || 'GET').toUpperCase() === 'POST';
    switch (path) {
      case '/api/upload': // a file opened or dropped: it stays in this tab's memory
        return json({ ok: true, url: URL.createObjectURL(blobOf(init.body)), name: q.get('name') || 'file', path: null });
      case '/api/cache': // the small picture of an effect sheet in the toolbox
        if (thumb) URL.revokeObjectURL(thumb);
        thumb = URL.createObjectURL(blobOf(init.body));
        return json({ ok: true, url: thumb });
      case '/api/save': // no exports folder: the page then hands the file to the browser as a download
        return json({ error: NOT_HERE }, 503);
      case '/api/files': return json({ files: [] });
      case '/api/settings': return post ? json({ error: NOT_HERE }, 400) : json({ copy_to: '' });
      case '/api/engine/status': return json({ demo: true, tripo: { key: false }, local: null });
      case '/api/poll': // Claude's link: nobody is on the other end
        await wait(25000);
        return none();
      case '/api/relay': // the toolbox in its own window: not in the demo
        if (post) return none();
        await wait(25000);
        return json({ seq: 0, msgs: [] });
      case '/api/state': case '/api/result': case '/api/focus': case '/api/preview': case '/api/bye': case '/api/relay-bye':
        return none();
      default:
        return json({ ok: false, error: NOT_HERE }, 400);
    }
  }

  window.fetch = (input, init) => {
    let url;
    try { url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href); } catch { return real(input, init); }
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return real(input, init);
    return answer(url.pathname, url.searchParams, init || {});
  };
  const beacon = navigator.sendBeacon ? navigator.sendBeacon.bind(navigator) : null;
  navigator.sendBeacon = (url, data) => (String(url).startsWith('/api/') ? true : beacon ? beacon(url, data) : false);

  document.addEventListener('DOMContentLoaded', () => {
    document.title = 'Just Add Z · browser demo';
    const chip = document.createElement('a');
    chip.id = 'demoChip';
    chip.href = REPO;
    chip.target = '_blank';
    chip.rel = 'noopener';
    chip.textContent = 'Browser demo · no AI engines · get the full studio';
    chip.title = 'Just Add Z on GitHub: the full studio, with the free AI engines on your own PC';
    const right = document.querySelector('.hdr-right');
    if (right) right.prepend(chip);
  });
})();
