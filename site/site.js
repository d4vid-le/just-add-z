// The front page of justaddz.com: the explainer (YouTube loads only after a click), the five steps,
// the copy button, and Cubi in 3D (three.js and the model load only when that part of the page is near).
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// The explainer video: a cover until someone presses play, so the page asks YouTube for nothing before that.
for (const a of $$('a[data-yt]')) {
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // a new tab: let it open YouTube
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(a.dataset.yt)}?autoplay=1&rel=0`;
    f.title = a.dataset.title || 'Video';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    a.replaceWith(f);
    f.focus();
  });
}

// The five steps: tabs like the studio's own, with arrow keys. Without JavaScript all five stay visible.
const tabs = $$('.steps-nav [role="tab"]');
if (tabs.length) {
  const show = (tab, focus) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    }
    if (focus) tab.focus();
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t, false));
    t.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) { e.preventDefault(); show(tabs[(i + k + tabs.length) % tabs.length], true); }
      else if (e.key === 'Home') { e.preventDefault(); show(tabs[0], true); }
      else if (e.key === 'End') { e.preventDefault(); show(tabs[tabs.length - 1], true); }
    });
  });
  for (const t of tabs) {
    const panel = document.getElementById(t.getAttribute('aria-controls'));
    if (panel) { panel.hidden = t.getAttribute('aria-selected') !== 'true'; panel.tabIndex = 0; }
  }
}

// The install command: copy it in one click.
for (const b of $$('[data-copy]')) {
  const label = $('[data-label]', b);
  let timer = 0;
  b.addEventListener('click', async () => {
    const node = $(b.dataset.copy);
    const text = node.textContent.trim();
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch { /* no clipboard: select it instead */ }
    if (!ok) {
      const r = document.createRange();
      r.selectNodeContents(node);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      if (ok) s.removeAllRanges();
    }
    const key = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? 'Cmd+C' : 'Ctrl+C';
    b.classList.toggle('done', ok);
    label.textContent = ok ? 'Copied' : `Selected: press ${key}`;
    clearTimeout(timer);
    timer = setTimeout(() => { b.classList.remove('done'); label.textContent = 'Copy'; }, 2200);
  });
}

// Cubi in 3D. On a slow or data-saving connection it waits for a click; otherwise it loads as the part comes near.
const vp = $('#cubi-vp');
if (vp) {
  const msg = $('[data-msg]', vp);
  const status = $('.vp-status', vp);
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    msg.textContent = 'Loading Cubi…';
    import('./cubi.js')
      .then((m) => m.start(vp))
      .catch(() => {
        status.hidden = false;
        status.innerHTML = '<span>Cubi could not load in this browser.</span><a href="studio/?demo">Open the studio demo instead</a>';
      });
  };
  const c = navigator.connection;
  const light = c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''));
  if (light || !('IntersectionObserver' in window)) {
    msg.textContent = 'Cubi in 3D is about 6 MB.';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'vp-load';
    b.textContent = 'Load Cubi';
    b.addEventListener('click', start, { once: true });
    status.append(b);
  } else {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
    }, { rootMargin: '600px 0px' });
    io.observe(vp);
  }
}
