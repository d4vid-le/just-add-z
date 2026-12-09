---
name: check-work
description: Check your own work in Just Add Z before the person sees it. Use this every time you used the studio tool (mcp__just-add-z__studio) to add, make, fit or change an animation (Mixamo, Kimodo, a .bvh or .fbx motion, a walk, idle, attack, wave, any clip), to give a character bones, or to get a character ready to show, export, film, put in a video or use in a game, and you are about to say it is done, show a screenshot, export or record. Use it even when the result looks fine and nobody asked for a check. It catches a hand or wrist sunk into the body, feet that are tilted, floating, under the floor or through each other, a cape, long coat, skirt or tail that passes through a leg, a character facing the wrong way, and a motion that is not what the words asked for.
---

# Check your work in Just Add Z

A motion can look fine in one screenshot from the front and still be wrong on every frame.
The person sees it at once. You do not, unless you look the right way. Two things that
really happened with this mod:

- A robot was shown with an idle, a walk and a wave. On every frame both hands were sunk
  into the thighs and both feet stood on their heels with the toes 35 degrees in the air.
  It had been judged from the front, at one moment, by eye.
- A check once answered zero for every measure and was read as a pass. It had measured the
  clip standing still. Zeros for a motion that moves mean the check did not run.

So the rule is short: **do not show, export, film or call done a character whose check says
"fix", or whose check picture you have not read.**

## The steps

### 1. Write down what was asked, before you look at the result

One line, from the person's own words: the action, which arm or leg does it, where it goes
(on the spot, forward), which way it faces, how long, and whether it must loop. You will
hold the result against this line in step 4. Writing it first stops you from bending the
request to fit what came out.

### 2. Run the check

`motion_check` with no arguments checks every clip on the character. `{clips: ["walk"]}`
checks the ones you name. The `motion` command and a `load` of an animation already run it
on the new clip: their answer carries it under `check`, so read it there.

Run it again after anything that changes a clip or the body: a new take, a file loaded
again, new bones, `face`, `transform`, `in_place`, `decimate`.

### 3. Read the answer, then read the picture

Each clip comes back with:

- `verdict`: "fix" or "clean". Clean means clean by the numbers, no more.
- `problems`: always faults. A hand or wrist inside the body, feet through each other, a
  foot under the floor, a foot that is not flat, a character that floats, and skin that
  hangs below the waist (a cape, a long coat, a skirt, a tail) passing through a leg.
- `notes`: faults unless the motion asks for them. A foot held off the floor is right for a
  kick and wrong for an idle. Both feet in the air is right for a jump. An end that does not
  meet the start is fine for a salute and wrong for a walk that must loop. For each note,
  find the words in the request that explain it. If there are none, treat it as a problem.
- `does`: what the motion is, in plain words: seconds, travel, facing, how high each hand
  goes and when, whether it can loop.
- `look_at`: the frames worth seeing, with the reason.
- `picture`: a PNG. **Read it with the Read tool, for every clip, also the clean ones.**

The picture has six frames in columns. A red label marks a frame with a problem, a blue
label a frame that shows the action. Each column has three views:

| Row | What to check there |
| --- | --- |
| From its front | Hands and arms clear of the hips and legs. Feet apart, not crossed. The pose reads as the action that was asked for. |
| From its right side | Hands not sunk into the belly, chest or thigh. The body does not lean or bend in a way nobody asked for. A cape, coat or tail hangs behind the legs, not through them. |
| Feet, close up | Soles lie on the orange floor line: not tilted, not above it, not below it. In a walk a foot rolls from heel to toe, so look at the foot that carries the weight. |

Red dots are points of a hand or wrist that are inside the body. Any cluster of red dots is
a fault, whatever the verdict says.

Blue dots are points of a cape, a long coat, a skirt or a tail that are inside a leg. The
check finds such skin by itself: skin that hangs lower than the middle of the thigh and
belongs to the hips or the trunk, not to a leg. The answer's `body.hanging` says how many
of its points are tested; when it is missing, the character has no such skin, or its coat
is tied to the thighs and moves with them. A cluster of blue dots is a leg through the cloth.

The numbers and the picture cover different things. The numbers see every frame but only
what they measure. The picture shows six frames but everything in them: a twisted arm, a
head turned the wrong way, a weapon through a leg. Use both.

### 4. Hold the result against the request

Take your line from step 1 and go through it word by word.

| The request said | Look at |
| --- | --- |
| which arm or leg ("right hand") | `does`: which hand goes high, and the picture. Left and right are the character's own. |
| the action ("salute", "wave", "punch") | the blue-label frames: would someone name this action without being told? |
| "walks forward", "in place" | `does`: "Travels … forward" or "on the spot". A game usually wants `in_place`. |
| facing | `does`: "Starts facing the front". A note says when it does not. |
| a loop | `does`: "it can loop". If not, it jumps each time it repeats. |
| a length | `does`: the seconds. |
| a mood or style ("tired", "proud") | the picture only: posture, how high the head and arms are. |

A motion that is clean but is not what was asked for is still not done. Kimodo in
particular can answer "salute" with an arm reaching forward, or "guard" with arms that hold
a rifle that is not there.

### 5. Fix what failed, and check again

| What failed | Try, in this order |
| --- | --- |
| Hand or wrist inside the body | 1. If the clip came inside the model's own file, the studio never fitted it: load the motion's source file (.bvh or .fbx) onto the character again, so it is fitted. 2. Kimodo: another `seed`, or words that place the arms ("arms held away from the body"). 3. Mixamo: another clip, or more Character Arm-Space on the Mixamo page before the download. |
| A standing foot not flat | Load the source motion again so it is fitted. Still tilted on every clip: the bones were made on a body that was not standing flat and facing the front. `face` the model to the front and make the bones again. |
| A foot never flat in a step, feet through each other, a hand that jumps | Another take or another clip. |
| A cape, coat, skirt or tail through a leg | The studio has no cloth that swings: this skin is stiff and follows the hips or the chest, so a leg that swings back or lifts goes through it. 1. A motion that keeps the legs under the body: shorter steps, a slower walk, an idle (Kimodo: say "small slow steps", or another `seed`; Mixamo: another clip). The frames in `look_at` show which leg and when. 2. If the person has the model from before it had bones, make the bones again with the other engine (`set_engine {rig}`, then `rig`): one engine may tie a coat's skirt to the thighs, so it moves with the legs, where another left it on the hips. Tripo's bones cost money: ask first. 3. Still there: stop and tell the person. A cape or long coat that hangs free needs cloth physics in the game engine, or a model with a shorter coat. Say which motions are clean and which are not, and let them choose. |
| A foot under the floor, or the character floats | Load the source motion again. Check that the model was not moved off the floor (`transform`). |
| Not facing the front | `face` if the model itself is turned (every clip has the note). If one motion starts turned: another seed, with "facing forward" in the words. |
| Must loop, and does not | A clip made to loop (most Mixamo walks and idles), or another take. |
| Not the action that was asked for | Other words: say what the body does ("raises the right hand to the forehead and holds it"), not only the name of the action. Another seed. |

After each fix, run the check again and read the new picture. Remove takes that failed
(`remove_clip`), so a bad clip does not end up in an export.

Three tries on one problem are enough. If it is still there, stop and tell the person what
is wrong and what you tried. A running motion whose arms cross a wide chest or thick armour
is a known limit: the fitting makes it better and does not always clear it. Say so and
offer a motion with the arms apart.

### 6. Say what you found

Tell the person in a line or two, in plain words, before or with the result:

- what is clean, checked how: "Walk and Idle are clean: hands clear of the body, feet flat,
  checked on every frame and in the pictures."
- what is not: "Run still puts the left hand into the chest on 7 of 150 frames (frame 61)."
- what differs from the request: "You asked for a loop; this salute plays once."
- what you could not check.

Never write "looks good" for a motion you did not check. Never leave out a fault because
the rest is fine.

## When the check cannot help

- **Creatures** (spiders and other bodies that are not two-legged): the check refuses them.
  Look yourself: `seek` to a few frames across the clip, `view` from the front and from a
  side, `screenshot`, read the PNG. Check that every foot reaches the floor and no leg
  passes through another or through the body.
- **Zeros everywhere for a motion that moves**: the check did not measure it. Run it again,
  and if the zeros stay, look yourself as for a creature and say that the check failed.
- **A weapon, long hair, a cape against the arms or the back**: the check knows hands,
  wrists and feet, and skin that hangs below the waist against the legs. Anything else
  through the body shows only in the picture: a weapon through a leg, hair through a
  shoulder, an arm through a cape.
- **A coat or skirt that is tied to the thighs**: it moves with the legs, so the check has
  nothing to test and `body.hanging` is missing. Look at the picture from the front: the
  cloth can stretch between the legs when they step apart.

Each `screenshot` is a new file in the person's exports folder. The check pictures go to a
`work` folder inside it and replace each other, so prefer them, and take screenshots only
when you need a view they do not give.

## The same habit for the rest of the studio

- **Bones** (`rig`): `get_state` gives `humanoid`, the main bones found, of 22. Then put a
  simple motion on the character and run the check: bad bones show as bad motions.
- **A model from a picture** (`generate`): `screenshot` from the front, a side and the back,
  and hold them against the picture it was made from: missing parts, merged legs, a face on
  the back of the head.
- **Effects**: `fx_check` after `fx_make` or `fx_import`, and look at the sheet.
- **Exports**: check the path in the answer, and that the clips in the file are the clean
  ones, by the names the person expects.
