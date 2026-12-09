// Test helper, run in the studio page (the browser console or a test driver): a made-up case for
// the motion check's test of capes, coats, skirts and tails. It hangs a cape on the two-legged
// character on screen: a flat sheet just behind the legs, from the shoulders down to the shins,
// held by the chest bone alone (the way an auto-rig ties a cape to the trunk), runs the studio's
// own motion check, and takes the cape off again.
// Usage: const { capeCheck } = await import('/tests/cape-check.js');
//        await capeCheck(['Walk']);                  // the numbers of each clip
//        await capeCheck(['Walk'], { full: true });  // the whole answer, with its picture as a PNG blob
// Want, for a walk: clothPoints well above 0, clothInLegs above 0, and a problem that names the
// skin that hangs below the waist. Without the cape the same clip has clothPoints 0.
import * as THREE from 'three';
import { motionCheck } from '/js/motioncheck.js';
import { bonesOf, canonicalBones, applyRest } from '/js/retarget.js';

export async function capeCheck(clips = null, { full = false, keep = false } = {}) {
  const v = window.studio.viewer;
  if (!v.model) throw new Error('Load a character first.');
  let body = null;
  v.model.traverse(o => { if (o.isSkinnedMesh && !o.userData.isOutline && !body) body = o; });
  const bones = bonesOf(v.model), names = canonicalBones(bones), by = {};
  for (const [b, c] of names) by[c] = b;
  const chest = by.spine2 || by.spine1 || by.spine;
  for (const k of ['leftupleg', 'rightupleg', 'leftleg', 'rightleg', 'leftfoot', 'leftarm', 'rightarm']) if (!by[k]) throw new Error(`This character has no ${k} bone.`);
  if (!body || !chest) throw new Error('This character has no skin with bones, or no chest bone.');

  // The body at rest, to place the cape by.
  v.setPlaying(false);
  if (v.mixer) v.mixer.stopAllAction();
  applyRest(bones);
  v.model.updateMatrixWorld(true);
  const at = b => b.getWorldPosition(new THREE.Vector3());
  const hipL = at(by.leftupleg), hipR = at(by.rightupleg), mid = hipL.clone().add(hipR).multiplyScalar(0.5);
  const left = hipL.clone().sub(hipR).setY(0).normalize(), front = new THREE.Vector3().crossVectors(left, new THREE.Vector3(0, 1, 0));
  const floor = at(by.leftfoot).y - 0.08 * (mid.y - at(by.leftfoot).y), legLen = mid.y - floor;
  const top = (at(by.leftarm).y + at(by.rightarm).y) / 2, bottom = floor + 0.25 * legLen;
  const wide = Math.max(hipL.distanceTo(hipR) * 2.2, 0.5 * legLen), behind = 0.16 * legLen;
  // The sheet, as the chest bone holds it at rest.
  const COLS = 20, ROWS = 44, pos = [], idx = [], skinIndex = [], skinWeight = [];
  const bone = body.skeleton.bones.indexOf(chest);
  const toBind = chest.matrixWorld.clone().multiply(body.skeleton.boneInverses[bone]).invert();
  for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
    const p = mid.clone().addScaledVector(left, (c / COLS - 0.5) * wide).addScaledVector(front, -behind);
    p.y = top + (bottom - top) * (r / ROWS);
    p.applyMatrix4(toBind);
    pos.push(p.x, p.y, p.z); skinIndex.push(bone, 0, 0, 0); skinWeight.push(1, 0, 0, 0);
  }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const a = r * (COLS + 1) + c, b = a + 1, d = a + COLS + 1, e = d + 1;
    idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  const cape = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ color: 0x7a1f2b, roughness: 0.9, side: THREE.DoubleSide }));
  cape.name = 'test cape';
  cape.frustumCulled = false;
  v.model.add(cape);
  cape.bind(body.skeleton, new THREE.Matrix4());
  v.originals.set(cape, cape.material);
  try {
    const r = await motionCheck(v, clips, { pictures: full });
    if (full) return r;
    return Object.fromEntries(r.clips.map(c => [c.clip, { verdict: c.verdict, clothPoints: c.numbers.clothPoints, clothInLegs: c.numbers.clothInLegs, clothPointsInLegs: c.numbers.clothPointsInLegs, frames: c.numbers.frames, problems: c.problems.filter(t => /hangs below the waist/.test(t)) }]));
  } finally {
    if (!keep) { v.originals.delete(cape); v.model.remove(cape); g.dispose(); cape.material.dispose(); }
  }
}
