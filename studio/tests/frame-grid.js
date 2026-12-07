// Test helper, run in the studio page (the browser console or a test driver): renders frames
// of one animation into a grid picture and saves it to exports/work, to check a motion by eye.
// Usage: const { frameGrid } = await import('/tests/frame-grid.js');
//        await frameGrid({ clip: 'walk', step: 2, cols: 6, view: [1.3, 1.2, 1.5], name: 'spider walk' });
// fx: true also plays the Effects layers, stepped with the frames (time them to the animation).
// extra: frames past the end, the last pose held while effects finish. label: text on every
// frame instead of its number. jpeg: smaller files, for long grids that become a video.
// size: [w, h] draws at that size (sharp frames from a small window), then puts the window back.
// from: the first frame. fx: 'continue' carries on the effects of the last call (long clips in parts).
import * as THREE from 'three';

export async function frameGrid({ clip, step = 2, cols = 6, cell = [360, 270], view = [1.3, 1.2, 1.5], target = [0, 0.25, 0], name = 'frames', maxFrames = 36, fx = false, extra = 0, label = null, jpeg = false, size = null, from = 0 } = {}) {
  const st = window.studio, v = st.viewer;
  v.play(clip, 0);
  v.setPlaying(false);
  const fxv = fx ? st.fx.fxv : null;
  if (fx === true) { v.seekFrame(0); fxv.play(); }
  if (fxv) fxv.playing = true;
  const info = v.timeInfo();
  const list = [];
  for (let f = from; f <= info.frames + extra && list.length < maxFrames; f += step) list.push(f);
  const cam = v.camera, r = v.renderer;
  const before = { size: r.getSize(new THREE.Vector2()), ratio: r.getPixelRatio(), aspect: cam.aspect };
  if (size) { r.setPixelRatio(1); r.setSize(size[0], size[1], false); cam.aspect = size[0] / size[1]; cam.updateProjectionMatrix(); }
  v.orbit.target.set(...target);
  cam.position.set(...view);
  cam.lookAt(v.orbit.target);
  v.orbit.update();
  const [w, h] = cell, rows = Math.ceil(list.length / cols);
  const out = document.createElement('canvas');
  out.width = w * cols; out.height = h * rows;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#26282b'; ctx.fillRect(0, 0, out.width, out.height);
  const bones = v.skel ? v.skel.visible : false;
  if (v.skel) v.skel.visible = false; // the bone lines would hide the motion
  const src = r.domElement, sa = src.width / src.height, ca = w / h;
  const sw = sa > ca ? src.height * ca : src.width, sh = sa > ca ? src.height : src.width / ca;
  const sx = (src.width - sw) / 2, sy = (src.height - sh) / 2;
  list.forEach((f, i) => {
    v.seekFrame(Math.min(f, info.frames));
    if (fxv) fxv.update(i || fx !== true ? step / 30 : 1e-4);
    r.clear(); // the viewer clears by hand (autoClear is off for its corner gizmo)
    r.render(v.scene, cam);
    const x = (i % cols) * w, y = Math.floor(i / cols) * h;
    ctx.drawImage(src, sx, sy, sw, sh, x, y, w, h);
    ctx.fillStyle = '#fff';
    if (label) { ctx.font = `600 ${Math.round(h / 14)}px sans-serif`; ctx.fillText(label, x + h / 20, y + h / 10); }
    else { ctx.font = '16px sans-serif'; ctx.fillText(`${f}`, x + 8, y + 20); }
  });
  if (v.skel) v.skel.visible = bones;
  if (fxv) fxv.playing = false; // frozen until the next part, so the window's own clock does not move it
  if (size) { r.setPixelRatio(before.ratio); r.setSize(before.size.x, before.size.y, false); cam.aspect = before.aspect; cam.updateProjectionMatrix(); }
  const ext = jpeg ? 'jpg' : 'png';
  const blob = await new Promise(res => out.toBlob(res, jpeg ? 'image/jpeg' : 'image/png', 0.92));
  const res = await fetch('/api/save?name=' + encodeURIComponent(`${name}.${ext}`) + '&dir=work', { method: 'POST', headers: { 'X-Studio': '1' }, body: blob });
  return { ...(await res.json()), frames: list.length, cols, rows, cell };
}
