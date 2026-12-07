// Link to the local server so Claude can drive this window: wait for a
// command, run it, send the result back. Also keeps the server's copy of the
// window state fresh, which the Claude pane reads.

const H = { 'X-Studio': '1', 'Content-Type': 'application/json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

export function startBridge({ handlers, getState, onStatus = () => {}, onUpdate = () => {} }) {
  const client = (crypto.randomUUID && crypto.randomUUID()) || String(Math.random()).slice(2);
  let online = null, timer = null;
  let build = null, told = false; // the server's stamp of the page's files, as this window loaded them

  // The stamp changes when the studio's files do: this window is then running the old ones.
  const checkBuild = r => {
    const b = r.headers.get('X-Studio-Build');
    if (!b) return;
    if (build === null) build = b;
    else if (b !== build && !told) { told = true; onUpdate(); }
  };

  const status = on => { if (on !== online) { online = on; onStatus(on); } };
  const post = (path, body) => fetch(path, { method: 'POST', headers: H, body: JSON.stringify(body ?? {}) });

  async function run(job) {
    let body;
    try {
      const h = handlers[job.cmd];
      if (!h) {
        throw new Error(told
          ? `This window still runs the studio as it was before an update, and does not know "${job.cmd}". Ask the person to press Reload in the Just Add Z window (the scene is not kept: export first), then run the command again.`
          : `Unknown command "${job.cmd}". Known: ${Object.keys(handlers).join(', ')}`);
      }
      const result = await h(job.args || {});
      body = { id: job.id, ok: true, result: result === undefined ? null : result };
    } catch (e) {
      body = { id: job.id, ok: false, error: String((e && e.message) || e) };
    }
    try { await post('/api/result', body); } catch { /* server gone */ }
    push();
  }

  async function loop() {
    for (;;) {
      try {
        const r = await fetch(`/api/poll?client=${client}`, { cache: 'no-store' });
        status(true);
        checkBuild(r);
        if (r.status === 200) run(await r.json());
        else if (r.status !== 204) await sleep(3000);
      } catch {
        // The server is away. Ask again soon: a restarted server waits a moment for this window
        // to come back before it opens a new one.
        status(false);
        await sleep(1000);
      }
    }
  }

  function push() {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try { await post(`/api/state?client=${client}`, getState()); } catch { /* offline */ }
    }, 300);
  }

  let lastFocus = 0;
  const focus = () => { lastFocus = Date.now(); post(`/api/focus?client=${client}`).catch(() => {}); };
  window.addEventListener('focus', focus);
  window.addEventListener('pointerdown', () => { if (Date.now() - lastFocus > 5000) focus(); }, { capture: true, passive: true });
  window.addEventListener('pagehide', () => { try { navigator.sendBeacon(`/api/bye?client=${client}`); } catch { /* ignore */ } });
  if (document.hasFocus()) focus();
  loop();
  setInterval(push, 15000);
  return { push, client };
}
