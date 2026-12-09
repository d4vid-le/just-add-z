// Test helper, run in the studio page (the browser console or a test driver): measures how well
// each animation fits the body of the two-legged character on screen. The measuring itself is
// the studio's own motion check (js/motioncheck.js, the tool's motion_check command): it reads
// the skin frame by frame and tests the hands against the body's real triangles, so it does not
// share the fitting code's own shortcuts.
// Usage: const { fitCheck } = await import('/tests/fit-check.js');
//        await fitCheck();            // every clip
//        await fitCheck(['Idle']);    // some clips
//        await fitCheck(null, true);  // the whole answer: problems, notes and what each clip does
// Per clip, in units of the character's height (0.01 = 1% of its height):
//   handsInBody      frames where part of a hand is inside the hips, trunk, head or a leg (want 0).
//                    Inside means skin of that part lies to its left, right, front and back.
//   handPointsInBody the most hand points inside at once, of handPoints
//   wristsInBody     the same for the half of the forearm nearest the hand
//   clothInLegs      frames where skin that hangs below the waist and is no leg (a cape, a long
//                    coat, a skirt, a tail) is inside a leg (want 0). clothPoints: how many of
//                    its points are tested, 0 when the character has no such skin.
//                    tests/cape-check.js hangs a made-up cape on the character to try this.
//   feetOverlap      how far the feet overlap side to side while beside each other (want 0)
//   underFloor       how far the lowest foot point goes under the floor (want about 0)
//   offFloor         how far the feet stay above the floor at their lowest (want 0)
//   kind             standing (the feet stay where they are) or stepping
//   soleTilt         degrees a foot is off level: standing, the tilt it holds for nine frames in
//                    ten (want about 0); stepping, the flattest moment of its least flat step
//   standingTilt     the largest tilt in any frame with the foot on the floor (a walk rolls from
//                    heel to toe, so it reads high)
//   handJerk         the largest sudden change in a hand's movement between frames (compare clips)
//   loopGap          how far the last frame is from the first
// Measured 2026-12-06 with these limits (LIMITS in js/motioncheck.js): see the numbers kept
// beside each limit there.
import { motionCheck } from '/js/motioncheck.js';

export async function fitCheck(clips, whole = false) {
  const r = await motionCheck(window.studio.viewer, clips || null);
  return whole ? r : Object.fromEntries(r.clips.map(c => [c.clip, c.numbers]));
}
