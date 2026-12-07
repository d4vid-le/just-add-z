// The Effects workspace: a skill is a list of layers, each a flipbook sheet
// (made here, or brought in from a picture, frames or a video) shown on the
// character in the 3D view. Saves sheets the way games use them.
import {
  PRESETS, RAMPS, presetById, defaultParams, presetLoops, renderSheet, checkSheet, fixSheet, unmult,
  framesToSheet, videoFrames, gridFromName, sheetJson, canvasFrom, gridFor,
} from './fxgen.js';
import { FxView, ANCHORS, DESTINATIONS } from './fxview.js';
import { runJob } from './pipeline.js';

const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// How often the skill plays again: seconds (0 = once), or -1 / 'animation' = each time the animation starts.
const repeatOf = v => (v === 'animation' || +v < 0 ? -1 : clamp(+v || 0, 0, 20));
const stemOf = s => String(s || 'effect').replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9 _()-]+/g, '_').trim() || 'effect';
const ANCHOR_IDS = ANCHORS.map(a => a[0]);
const VIDEO = /\.(mp4|webm|m4v)$/i;

function loadImage(url) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Could not read that picture.'));
    img.src = url;
  });
}

function layerFor(presetId, base = {}) {
  const p = presetById(presetId) || PRESETS[0];
  return {
    id: uid(), name: p.name, preset: p.id, params: defaultParams(p), frames: 16, cell: 256, seed: 1 + Math.floor(Math.random() * 900),
    color: 'color', ramp: p.ramp, loop: null, gain: 1, fps: 24,
    anchor: base.anchor || 'front', style: p.style || 'one', size: base.size ?? 0.9, count: 6, spread: 0.15, rise: 0, start: base.start ?? 0,
    speed: 1, hold: 1.5, facing: p.facing || (p.base ? 'upright' : 'camera'), blend: p.blend || 'add', hidden: false,
  };
}

export function createFx({ viewer, toast, render, saveBlob, upload }) {
  const fxv = new FxView(viewer);
  const sheets = new Map();   // layer id -> sheet { canvas, cols, rows, frames, fps, loop }
  const s = {
    layers: [layerFor('fire-puff', { anchor: 'rightHand', size: 0.6 })], sel: 0, playing: false, repeat: 2.5, solo: false,
    thumb: null, sheetInfo: null, check: null, alpha: false, name: 'skill', saved: [],
    video: null, prompt: '', // video: { running, step, progress } while Wan 2.2 works, or { error }
  };
  s.layers[0].style = 'burst'; s.layers[0].count = 5; s.layers[0].spread = 0.12; s.layers[0].rise = 0.3;
  let thumbTimer = null, buildTimer = null, shown = false;

  const cur = () => s.layers[s.sel] || null;

  function build(L) {
    let sheet;
    if (L.image) {
      const src = sheets.get(L.id);
      if (!src) return null;
      sheet = { ...src, fps: L.fps, loop: L.loop == null ? !!L.image.loop : !!L.loop };
    } else {
      sheet = renderSheet(L);
    }
    sheets.set(L.id, sheet);
    fxv.setSheet(L.id, sheet);
    return sheet;
  }
  function apply() {
    fxv.repeat = s.repeat;
    fxv.setLayers(s.layers);
    if (s.playing) fxv.play();
  }
  function thumbSoon() {
    clearTimeout(thumbTimer);
    thumbTimer = setTimeout(async () => {
      const L = cur(), sheet = L && sheets.get(L.id);
      if (!sheet) { s.thumb = null; s.sheetInfo = null; render(); return; }
      const c = sheet.canvas, k = Math.min(1, 320 / Math.max(c.width, c.height));
      const t = document.createElement('canvas');
      t.width = Math.max(1, Math.round(c.width * k)); t.height = Math.max(1, Math.round(c.height * k));
      t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
      const blob = await new Promise(r => t.toBlob(r, 'image/png'));
      try {
        const r = await fetch('/api/cache?name=sheet.png', { method: 'POST', headers: { 'X-Studio': '1' }, body: blob });
        const j = await r.json();
        if (r.ok) s.thumb = j.url;
      } catch { s.thumb = null; }
      s.sheetInfo = { w: c.width, h: c.height, cols: sheet.cols, rows: sheet.rows, frames: sheet.frames, loop: sheet.loop, fps: sheet.fps };
      render();
    }, 250);
  }
  function rebuild(L = cur(), soon = true) {
    if (!L) return;
    const go = () => {
      try { build(L); } catch (e) { toast(e.message || String(e), { kind: 'err' }); }
      apply();
      if (L === cur()) { s.check = null; thumbSoon(); }
      render();
    };
    if (!soon) return go();
    clearTimeout(buildTimer);
    buildTimer = setTimeout(go, 40);
  }
  function rebuildAll() {
    for (const L of s.layers) { try { build(L); } catch (e) { toast(e.message, { kind: 'err' }); } }
    apply();
    thumbSoon();
  }

  // ---------- layer edits ----------
  function setPreset(L, id) {
    const p = presetById(id);
    if (!p) throw new Error(`Unknown effect "${id}". Effects: ${PRESETS.map(x => x.id).join(', ')}`);
    Object.assign(L, { preset: p.id, name: p.name, params: defaultParams(p), ramp: p.ramp, loop: null, style: p.style || 'one',
      facing: p.facing || (p.base ? 'upright' : 'camera'), blend: p.blend || 'add', image: undefined });
  }
  function setField(L, key, value) {
    const num = v => (isFinite(+v) ? +v : 0);
    switch (key) {
      case 'preset': setPreset(L, value); break;
      case 'frames': L.frames = clamp(Math.round(num(value)), 4, 64); break;
      case 'cell': L.cell = [128, 192, 208, 256, 320, 384, 512].includes(+value) ? +value : 256; break;
      case 'seed': L.seed = Math.round(num(value)) || 1; break;
      case 'color': L.color = value === 'heat' ? 'heat' : 'color'; break;
      case 'ramp': if (!RAMPS[value]) throw new Error(`Colours: ${Object.keys(RAMPS).join(', ')}`); L.ramp = value; break;
      case 'loop': L.loop = value === null || value === 'auto' ? null : value === true || value === 'true' || value === 'on'; break;
      case 'gain': L.gain = clamp(num(value), 0.2, 3); break;
      case 'fps': L.fps = clamp(Math.round(num(value)), 6, 60); break;
      case 'anchor': if (!ANCHOR_IDS.includes(value)) throw new Error(`Places: ${ANCHOR_IDS.join(', ')}`); L.anchor = value; break;
      case 'to': case 'flyTo':
        if (value && !DESTINATIONS.some(d => d[0] === value)) throw new Error(`Flies to: ${DESTINATIONS.filter(d => d[0]).map(d => d[0]).join(', ')}, or nothing`);
        L.to = value || undefined; break;
      case 'style': L.style = ['one', 'burst', 'stream'].includes(value) ? value : 'one'; break;
      case 'size': L.size = clamp(num(value), 0.05, 6); break;
      case 'count': L.count = clamp(Math.round(num(value)), 1, 60); break;
      case 'spread': L.spread = clamp(num(value), 0, 3); break;
      case 'rise': L.rise = clamp(num(value), -2, 4); break;
      case 'start': L.start = clamp(num(value), 0, 10); break;
      case 'speed': L.speed = clamp(num(value), 0.1, 4); break;
      case 'hold': L.hold = clamp(num(value), 0.2, 10); break;
      case 'facing': L.facing = ['camera', 'upright', 'ground'].includes(value) ? value : 'camera'; break;
      case 'blend': L.blend = value === 'smoke' ? 'smoke' : 'add'; break;
      case 'hidden': L.hidden = !!value; break;
      case 'name': L.name = String(value).slice(0, 40); break;
      case 'tint': L.tint = /^#[0-9a-f]{6}$/i.test(value) ? value : undefined; break;
      case 'opacity': L.opacity = clamp(num(value), 0, 1); break;
      default: throw new Error('Unknown setting: ' + key);
    }
  }
  const SHEET_KEYS = new Set(['preset', 'frames', 'cell', 'seed', 'color', 'ramp', 'loop', 'gain', 'fps']);

  function editLayer(L, changes) {
    let sheet = false;
    if (changes.preset) { setField(L, 'preset', changes.preset); sheet = true; }
    for (const [k, v] of Object.entries(changes)) {
      if (k === 'preset' || k === 'id') continue;
      if (k === 'params') {
        const p = presetById(L.preset);
        for (const [pk, pv] of Object.entries(v || {})) {
          if (!p || !p.params.some(x => x[0] === pk)) throw new Error(`${L.name} has no "${pk}". It has: ${(p ? p.params.map(x => x[0]) : []).join(', ')}`);
          L.params[pk] = clamp(+pv, 0, 1);
        }
        sheet = true;
        continue;
      }
      setField(L, k, v);
      if (SHEET_KEYS.has(k)) sheet = true;
    }
    return sheet;
  }

  // ---------- importing ----------
  async function addImported(canvas, name, cols, rows, extra = {}) {
    const L = layerFor('fire-puff', { anchor: cur() ? cur().anchor : 'front' });
    const frames = extra.frames || cols * rows;
    Object.assign(L, { name: stemOf(name).slice(0, 40), preset: null, params: {}, image: { name, cols, rows, frames, loop: !!extra.loop },
      style: 'one', facing: extra.base ? 'upright' : 'camera', blend: 'add', loop: extra.loop ? true : null, fps: extra.fps || 24 });
    sheets.set(L.id, { canvas, cols, rows, frames, fps: L.fps, loop: !!extra.loop });
    s.layers.push(L);
    s.sel = s.layers.length - 1;
    build(L);
    apply();
    s.check = summarize(checkSheet(canvas, cols, rows));
    thumbSoon();
    if (!s.playing) play();
    render();
    return L;
  }
  // A picture the studio drew itself (an effect from the list, or a fixed copy of one): its frames sit
  // where the effect puts them, so the check does not ask for centred frames and the fix does not move them.
  const drawn = L => !L.image || !!L.image.drawn;
  function summarize(c) {
    return { verdict: c.verdict, problems: c.problems, notes: c.notes, cutOff: c.cutOff, offCenter: c.offCenter, empty: c.empty, holes: c.holes, size: [c.width, c.height], grid: [c.cols, c.rows], cell: c.cell, greyEdges: c.greyEdges };
  }
  async function importSheet(url, name, cols, rows) {
    const img = await loadImage(url);
    const g = cols && rows ? { cols: +cols, rows: +rows } : gridFromName(name) || guessGrid(img);
    return addImported(canvasFrom(img), name, g.cols, g.rows);
  }
  function guessGrid(img) {
    const w = img.naturalWidth, h = img.naturalHeight;
    for (const n of [4, 6, 8, 5, 3, 2]) if (Math.abs(w / n - h / n) < 2 && w % n < 3) return { cols: n, rows: n };
    return { cols: 4, rows: 4 };
  }
  async function importFrames(items, opts = {}) {
    const L0 = cur();
    const frames = clamp(Math.round(opts.frames || (L0 ? L0.frames : 16)), 4, 64);
    const cell = [128, 192, 208, 256, 320, 384, 512].includes(+opts.cell) ? +opts.cell : 256;
    let srcs = [];
    const vids = items.filter(i => VIDEO.test(i.name || i.url));
    if (vids.length) {
      const v = await videoFrames(vids[0].url, { count: frames, start: opts.start || 0, end: opts.end ?? null });
      srcs = v.frames;
    } else {
      const sorted = [...items].sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { numeric: true }));
      for (const it of sorted.slice(0, 400)) srcs.push(await loadImage(it.url));
    }
    if (!srcs.length) throw new Error('No frames found.');
    const out = framesToSheet(srcs, { frames, cell, black: opts.black ?? 0.06 });
    const name = `${stemOf(vids[0] ? vids[0].name : items[0].name)}-${out.cols}x${out.rows}`;
    return addImported(out.canvas, name, out.cols, out.rows, { frames, loop: !!opts.loop });
  }

  // ---------- saving ----------
  async function saveCanvas(canvas, name) {
    const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
    return saveBlob(blob, name, 'fx');
  }
  async function saveLayer(L, nameIn) {
    const sheet = sheets.get(L.id) || build(L);
    if (!sheet) throw new Error('This layer has no picture yet.');
    const base = stemOf(nameIn || `${L.image ? L.name : 'vfx-' + L.preset}-${sheet.cols}x${sheet.rows}`);
    const png = await saveCanvas(sheet.canvas, base + '.png');
    const pngBase = png.name.replace(/\.png$/i, '');
    const meta = sheetJson(pngBase, sheet, L.image ? { source: L.image.name } : { preset: L.preset, params: L.params, seed: L.seed, color: L.color, ramp: L.ramp, gain: L.gain });
    const json = await saveBlob(new Blob([JSON.stringify(meta, null, 1)], { type: 'application/json' }), pngBase + '.json', 'fx');
    const out = { png: png.path, json: json.path, name: png.name, size: png.size, grid: `${sheet.cols}x${sheet.rows}`, frames: sheet.frames, cell: Math.floor(sheet.canvas.width / sheet.cols) };
    if (s.alpha) out.alpha = (await saveCanvas(unmult(sheet.canvas), pngBase + '-alpha.png')).path;
    s.saved = [out, ...s.saved].slice(0, 6);
    return out;
  }
  async function saveSkill(nameIn) {
    const name = stemOf(nameIn || s.name || 'skill');
    const layers = [];
    for (const L of s.layers) {
      const saved = await saveLayer(L, `${name}-${stemOf(L.name).toLowerCase().replace(/\s+/g, '-')}-${(sheets.get(L.id) || {}).cols || 4}x${(sheets.get(L.id) || {}).rows || 4}`);
      const { id, image, hidden, ...rest } = L;
      layers.push({ ...rest, sheet: saved.name, json: saved.json.split(/[\\/]/).pop() });
    }
    // Timed to an animation: the layers' start times are seconds into that animation.
    const timing = s.repeat < 0 ? { repeat: 'animation', animation: viewer.current ? viewer.current.clip.name : null } : { repeat: s.repeat };
    const doc = { name, version: 1, ...timing, made: new Date().toISOString(), layers };
    const json = await saveBlob(new Blob([JSON.stringify(doc, null, 1)], { type: 'application/json' }), `${name}.skill.json`, 'fx');
    return { skill: json.path, layers: layers.map(l => l.sheet) };
  }

  // ---------- play ----------
  function play() { s.playing = true; apply(); fxv.play(); }
  function stop() { s.playing = false; fxv.stop(); }

  // ---------- AI video (Wan 2.2 on this PC) ----------
  // The fullest frame of a sheet, on black, as the picture the video starts from.
  function peakFrame(sheet) {
    const cw = sheet.canvas.width / sheet.cols, ch = sheet.canvas.height / sheet.rows;
    const probe = document.createElement('canvas');
    probe.width = sheet.cols * 16; probe.height = sheet.rows * 16;
    const g = probe.getContext('2d', { willReadFrequently: true });
    g.drawImage(sheet.canvas, 0, 0, probe.width, probe.height);
    const px = g.getImageData(0, 0, probe.width, probe.height).data;
    let best = 0, bestSum = -1;
    for (let i = 0; i < (sheet.frames || sheet.cols * sheet.rows); i++) {
      const cx = (i % sheet.cols) * 16, cy = Math.floor(i / sheet.cols) * 16;
      let sum = 0;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const o = ((cy + y) * probe.width + cx + x) * 4; sum += px[o] + px[o + 1] + px[o + 2]; }
      if (sum > bestSum) { bestSum = sum; best = i; }
    }
    const out = document.createElement('canvas');
    out.width = out.height = 704; // the size Wan works at here
    const o = out.getContext('2d');
    o.fillStyle = '#000'; o.fillRect(0, 0, 704, 704);
    o.imageSmoothingQuality = 'high';
    o.drawImage(sheet.canvas, (best % sheet.cols) * cw, Math.floor(best / sheet.cols) * ch, cw, ch, 0, 0, 704, 704);
    return out;
  }
  async function makeVideo(opts = {}) {
    if (s.video && s.video.running) throw new Error('A video is already being made.');
    if (opts.prompt != null) s.prompt = String(opts.prompt).slice(0, 400);
    let image = opts.image, name = opts.name ? stemOf(opts.name) : null;
    s.video = { running: true, step: 'Starting…', progress: 0 };
    render();
    try {
      if (!image) {
        const L = cur(), sheet = L && (sheets.get(L.id) || build(L));
        if (!sheet) throw new Error('This layer has no picture yet.');
        const blob = await new Promise(r => peakFrame(sheet).toBlob(r, 'image/png'));
        name = name || stemOf(L.name);
        image = (await upload(blob, `${name}-start.png`)).path;
      }
      const r = await runJob('video', { engine: 'wan', image, prompt: s.prompt, frames: opts.length || 49, name: `${name || 'effect'}-wan` },
        j => { s.video = { running: true, step: j.step || '', progress: j.progress || 0 }; render(); });
      s.video = { running: true, step: 'Cutting it into frames', progress: 99 };
      render();
      const T = await importFrames([{ url: '/inbox/' + encodeURIComponent(r.result.file), name: r.result.file }],
        { frames: opts.frames || 36, cell: opts.cell || 256, loop: !!opts.loop });
      s.video = null;
      render();
      toast(`New layer from a ${r.result.frames}-frame video, made free on this PC. Check it, then save it.`);
      return { layer: s.layers.indexOf(T), name: T.name, video: r.result.path, check: s.check };
    } catch (e) {
      s.video = { running: false, error: e.message || String(e) };
      render();
      throw e;
    }
  }

  // Called when the Effects tab is first shown: draws the sheets and starts the preview.
  function ensure() {
    if (shown) return;
    shown = true;
    rebuildAll();
    play();
  }
  // Leaving the Effects tab: the character comes back and the effects pause.
  function leave() {
    if (s.solo) { s.solo = false; fxv.setSolo(null); }
    fxv.stop();
  }
  function enter() {
    if (!shown) return ensure();
    if (s.playing) { apply(); fxv.play(); }
  }

  // ---------- public ----------
  function view() {
    return {
      layers: s.layers.map(L => ({ ...L })), sel: s.sel, playing: s.playing, repeat: s.repeat, solo: s.solo,
      thumb: s.thumb, sheetInfo: s.sheetInfo, check: s.check, alpha: s.alpha, name: s.name, saved: s.saved, video: s.video, prompt: s.prompt,
    };
  }

  async function act(a) {
    const L = cur();
    switch (a.type) {
      case 'fxOpen': ensure(); break;
      case 'fxSel': s.sel = clamp(+a.index, 0, s.layers.length - 1); s.check = null; thumbSoon(); break;
      case 'fxAdd': {
        const N = layerFor(a.preset || (L && L.preset) || 'impact', { anchor: L ? L.anchor : 'front', start: L ? L.start : 0 });
        s.layers.push(N); s.sel = s.layers.length - 1; rebuild(N, false); break;
      }
      case 'fxDup': if (L) { const N = { ...JSON.parse(JSON.stringify(L)), id: uid() }; if (L.image) sheets.set(N.id, sheets.get(L.id)); s.layers.splice(s.sel + 1, 0, N); s.sel++; rebuild(N, false); } break;
      case 'fxDel':
        if (s.layers.length <= 1) throw new Error('A skill needs at least one layer.');
        s.layers.splice(clamp(+a.index, 0, s.layers.length - 1), 1);
        s.sel = clamp(s.sel, 0, s.layers.length - 1);
        apply(); thumbSoon(); break;
      case 'fxHide': { const T = s.layers[+a.index]; if (T) { T.hidden = !T.hidden; apply(); } break; }
      case 'fxPreset': if (L) { setPreset(L, a.value); sheets.delete(L.id); rebuild(L, false); } break;
      case 'fxParam': if (L && !L.image) { L.params[a.key] = clamp(+a.value, 0, 1); rebuild(L); } break;
      case 'fxSet': if (L) { const sheet = editLayer(L, { [a.key]: a.value }); if (sheet) rebuild(L); else apply(); } break;
      case 'fxSeed': if (L && !L.image) { L.seed = 1 + Math.floor(Math.random() * 9000); rebuild(L, false); } break;
      case 'fxPlay': play(); break;
      case 'fxStop': stop(); break;
      case 'fxRepeat': s.repeat = repeatOf(a.value); fxv.repeat = s.repeat; if (s.playing) fxv.play(); break;
      case 'fxSolo': s.solo = !s.solo; fxv.setSolo(s.solo && L ? L.id : null); s.playing = true; break;
      case 'fxAlpha': s.alpha = !s.alpha; break;
      case 'fxName': s.name = stemOf(a.value).slice(0, 40); break;
      case 'fxSave': { const r = await saveLayer(L); toast(`Saved ${r.name} (${r.grid}, ${r.frames} frames)`, { action: { label: 'Show in folder', act: { type: 'reveal', path: r.png } } }); return r; }
      case 'fxSaveSkill': { const r = await saveSkill(); toast(`Saved the skill: ${r.layers.length} picture${r.layers.length > 1 ? 's' : ''} and ${r.skill.split(/[\\/]/).pop()}`, { action: { label: 'Show in folder', act: { type: 'reveal', path: r.skill } } }); return r; }
      case 'fxCheck': { const sheet = L && sheets.get(L.id); if (!sheet) throw new Error('No picture to check.'); s.check = summarize(checkSheet(sheet.canvas, sheet.cols, sheet.rows, { centred: !drawn(L) })); return s.check; }
      case 'fxFix': {
        const sheet = L && sheets.get(L.id);
        if (!sheet) throw new Error('No picture to fix.');
        const own = drawn(L);
        const fixed = fixSheet(sheet.canvas, sheet.cols, sheet.rows, { center: !own, keepBase: L.facing === 'upright' || checkSheet(sheet.canvas, sheet.cols, sheet.rows).standing });
        const saved = await saveCanvas(fixed, `${stemOf(L.image ? L.image.name : 'vfx-' + L.preset)}-fixed.png`);
        sheets.set(L.id, { ...sheet, canvas: fixed });
        if (!L.image) Object.assign(L, { image: { name: saved.name, cols: sheet.cols, rows: sheet.rows, frames: sheet.frames, loop: sheet.loop, drawn: true }, name: stemOf(saved.name) });
        build(L); apply();
        s.check = summarize(checkSheet(fixed, sheet.cols, sheet.rows, { centred: !own }));
        thumbSoon();
        toast(`Saved a fixed copy: ${saved.name}. The original is unchanged.`, { action: { label: 'Show in folder', act: { type: 'reveal', path: saved.path } } });
        return { path: saved.path, check: s.check };
      }
      case 'fxSheetUrl': return importSheet(a.url, a.name, a.cols, a.rows);
      case 'fxFramesUrls': return importFrames(a.items || [], a);
      case 'fxVideo': return makeVideo(a);
      case 'fxPrompt': s.prompt = String(a.value || '').slice(0, 400); return null;
      default: throw new Error('Unknown effects action ' + a.type);
    }
    render();
    return null;
  }

  // Uploads picked or dropped files, then imports them (works in the toolbox window too).
  async function files(kind, list, upload) {
    if (kind === 'fxsheet' || kind === 'fxvideo') {
      const f = list[0];
      const up = await upload(f);
      return act(kind === 'fxsheet' ? { type: 'fxSheetUrl', url: up.url, name: f.name } : { type: 'fxVideo', image: up.path, name: f.name });
    }
    const items = [];
    for (const f of list) { const up = await upload(f); items.push({ url: up.url, name: f.name }); }
    return act({ type: 'fxFramesUrls', items });
  }

  // Commands Claude sends through the studio tool.
  const handlers = {
    fx_presets: () => ({
      effects: PRESETS.map(p => ({ id: p.id, name: p.name, group: p.group, loops: p.loop, colour: p.ramp, params: p.params.map(([k, l, d]) => ({ key: k, label: l, default: d })) })),
      colours: Object.keys(RAMPS), places: ANCHOR_IDS, to: DESTINATIONS.filter(d => d[0]).map(d => d[0]), styles: ['one', 'burst', 'stream'], facing: ['camera', 'upright', 'ground'],
      repeat: 'seconds (0 = once), or "animation": layers start with the animation, their start times are seconds into it',
    }),
    fx_state: () => ({ ...view(), thumb: undefined }),
    fx_make: async a => {
      ensure();
      let T = cur();
      if (a.layer != null) T = s.layers[clamp(+a.layer, 0, s.layers.length - 1)];
      if (a.new || !T) { T = layerFor(a.preset || 'fire-puff'); s.layers.push(T); }
      s.sel = s.layers.indexOf(T);
      const { new: _n, layer: _l, ...changes } = a;
      editLayer(T, changes);
      rebuild(T, false);
      if (!s.playing) play();
      const sheet = sheets.get(T.id);
      return { layer: s.sel, name: T.name, grid: sheet ? `${sheet.cols}x${sheet.rows}` : null, frames: sheet && sheet.frames, loop: sheet && sheet.loop };
    },
    fx_layers: async a => {
      ensure();
      const list = Array.isArray(a.layers) ? a.layers : [];
      if (!list.length) throw new Error('layers: a list of {preset, params, anchor, style, size, start, ...}');
      const made = list.slice(0, 12).map(x => { const T = layerFor(x.preset || 'fire-puff'); editLayer(T, x); return T; });
      s.layers = made; s.sel = 0;
      if (a.repeat != null) s.repeat = repeatOf(a.repeat);
      if (a.name) s.name = stemOf(a.name);
      rebuildAll(); play(); render();
      return { layers: made.map(T => T.name), repeat: s.repeat };
    },
    fx_play: () => { ensure(); play(); render(); return { playing: true }; },
    fx_stop: () => { stop(); render(); return { playing: false }; },
    fx_solo: a => { ensure(); s.solo = a.on !== false; fxv.setSolo(s.solo && cur() ? cur().id : null); s.playing = true; render(); return { solo: s.solo }; },
    fx_save: async a => { ensure(); if (a.alpha != null) s.alpha = !!a.alpha; const T = a.layer != null ? s.layers[+a.layer] : cur(); if (!T) throw new Error('No layer.'); return saveLayer(T, a.name); },
    fx_save_skill: async a => { ensure(); if (a.alpha != null) s.alpha = !!a.alpha; return saveSkill(a.name); },
    fx_import: async a => { ensure(); if (!a.url) throw new Error('Give a path to a sheet picture.'); const T = await importSheet(a.url, a.name, a.cols, a.rows); return { layer: s.layers.indexOf(T), check: s.check }; },
    fx_frames: async a => { ensure(); if (!a.items || !a.items.length) throw new Error('Give paths: pictures in order, or one video.'); const T = await importFrames(a.items, a); return { layer: s.layers.indexOf(T), check: s.check }; },
    fx_video: async a => { ensure(); return makeVideo({ ...a, image: a.image || a.path || null }); },
    fx_check: () => act({ type: 'fxCheck' }),
    fx_fix: () => act({ type: 'fxFix' }),
    fx_copy: async a => {
      const r = await fetch('/api/copy-out', { method: 'POST', headers: { 'X-Studio': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ path: a.path, dir: a.dir }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Copy failed');
      return j;
    },
  };

  return { view, act, files, handlers, ensure, enter, leave, fxv, isFx: t => typeof t === 'string' && t.startsWith('fx') };
}

export { gridFor };
