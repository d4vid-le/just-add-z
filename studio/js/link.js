// Messages between the 3D window and the toolbox window, passed through the
// local server so the two can even live in different browsers (for example
// the 3D view in Claude's browser pane and the toolbox in a Chrome window on
// a second screen).
const H = { 'X-Studio': '1', 'Content-Type': 'application/json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

export function openLink(sendCh, recvCh, onMessage) {
  let since = -1, chain = Promise.resolve(), stateTimer = null, pendingState = null, resolveReady;
  const ready = new Promise(r => { resolveReady = r; });

  (async () => {
    for (;;) {
      try {
        const r = await fetch(`/api/relay?ch=${encodeURIComponent(recvCh)}&since=${since}`, { cache: 'no-store' });
        if (!r.ok) throw new Error('relay ' + r.status);
        const j = await r.json();
        const first = since < 0;
        since = j.seq;
        if (first) resolveReady();
        else for (const m of j.msgs) { try { onMessage(m); } catch (e) { console.error(e); } }
      } catch {
        await sleep(2000);
      }
    }
  })();

  const send = msg => {
    chain = chain.then(() => fetch(`/api/relay?ch=${encodeURIComponent(sendCh)}`, { method: 'POST', headers: H, body: JSON.stringify(msg) })).catch(() => {});
    return chain;
  };

  return {
    ready,
    send,
    // Many state updates in a row collapse into the newest one.
    sendState(state) {
      pendingState = state;
      if (stateTimer) return;
      stateTimer = setTimeout(() => { stateTimer = null; const s = pendingState; pendingState = null; send({ type: 'state', state: s }); }, 40);
    },
    bye(type = 'bye') {
      try { navigator.sendBeacon(`/api/relay-bye?ch=${encodeURIComponent(sendCh)}&type=${type}`); } catch { /* ignore */ }
    },
  };
}
