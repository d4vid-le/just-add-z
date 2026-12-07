// Test helper, run in the studio page: checks creature clips by numbers. For every clip it
// reports how close the body comes to the ground (lowest body point, over all frames) and,
// for attacks, how far each planted back foot drifts from where it stands at rest.
// Usage: const { creatureCheck } = await import('/tests/creature-check.js');
//        creatureCheck(['walk', 'idle', 'bite', 'spit']);
import { findCreature } from '/js/creature.js';

export function creatureCheck(clips) {
  const v = window.studio.viewer, model = v.model;
  v.play(clips[0], 0); v.setPlaying(false); v.seekFrame(0);
  model.updateMatrixWorld(true);
  const cr = findCreature(model);
  if (!cr || !cr.ok) return { error: cr ? cr.reason : 'no creature' };
  const legBones = new Set(cr.legs.flatMap(l => l.bones));
  let mesh;
  model.traverse(o => { if (o.isSkinnedMesh && !mesh) mesh = o; });
  const g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, sk = mesh.skeleton.bones;
  const body = [];
  for (let i = 0; i < g.attributes.position.count; i += 2) {
    let best = -1, bw = 0;
    for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
    if (!legBones.has(sk[best])) body.push(i);
  }
  const p = mesh.position.clone(), out = { clear: +cr.clear.toFixed(3), clips: {} };
  for (const name of clips) {
    v.play(name, 0); v.setPlaying(false);
    const info = v.timeInfo(), feet = {};
    let low = Infinity, at = -1;
    for (let f = 0; f <= info.frames; f++) {
      v.seekFrame(f); model.updateMatrixWorld(true);
      for (const i of body) { mesh.getVertexPosition(i, p); mesh.localToWorld(p); if (p.y < low) { low = p.y; at = f; } }
      for (const leg of cr.legs) {
        if (leg.order < 2) continue;
        const leaf = leg.bones[leg.bones.length - 1], d = leaf.localToWorld(p.copy(leg.tipLocal)).distanceTo(leg.restTip);
        const key = leg.side[0] + leg.order;
        if (!feet[key] || d > feet[key][0]) feet[key] = [+d.toFixed(3), f];
      }
    }
    out.clips[name] = { frames: info.frames, lowestBody: +(low - cr.ground).toFixed(3), atFrame: at, backFootDrift: feet };
  }
  return out;
}
