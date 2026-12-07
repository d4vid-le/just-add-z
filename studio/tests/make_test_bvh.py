"""Writes two small test motions for Just Add Z's .bvh import. Both are the same march in place that
drifts forward: high knees, the left arm raised and waving, the right arm pointing forward, the chest twisting.

1. "kimodo march test.bvh": laid out the way NVIDIA Kimodo writes .bvh (kimodo/exports/bvh.py, read 2026-12-02):
   a "Root" joint at the origin, "Hips" under it with a rest offset AND position channels that give the
   place outright, rotations in Z Y X order, no End Sites, centimetres, Y up, facing +Z, and the 77-joint
   SOMA tree with its own names and rest offsets.
2. "classic march test.bvh": the common motion-capture layout: ROOT Hips at OFFSET 0 0 0 (so the rest pose has
   its legs under the floor), Mixamo-like names, End Sites, Z X Y order.

Usage: python make_test_bvh.py <output folder>
Check: drop each file on Cubi, the starter robot. It marches level, the standing foot on the floor, and
drifts 30 cm forward; the last frame is not the first.
"""
import math
import os
import sys

FRAMES, FPS = 60, 30

# --- 1. the SOMA tree: name, parent, rest offset in cm (left side; the right side is mirrored) ---------------
SOMA_MID = [
    ("Hips", "Root", (0.0, 100.0, 0.0)),
    ("Spine1", "Hips", (-0.013727, 5.003763, -0.053727)),
    ("Spine2", "Spine1", (0.0, 7.125301, -0.029825)),
    ("Chest", "Spine2", (0.0, 7.550063, -0.815971)),
    ("Neck1", "Chest", (-0.181677, 26.311295, -0.553348)),
    ("Neck2", "Neck1", (0.0, 7.709397, 2.302585)),
    ("Head", "Neck2", (0.0, 6.128916, 1.953709)),
    ("HeadEnd", "Head", (0.003598, 16.065403, -1.835379)),
    ("Jaw", "Head", (0.002637, 0.475592, 3.094941)),
]
SOMA_EYE = (3.206381, 5.380205, 7.586883)
SOMA_ARM = [
    ("Shoulder", "Chest", (1.621652, 23.237164, 5.113413)),
    ("Arm", "Shoulder", (14.919846, 0.0, -5.502326)),
    ("ForeArm", "Arm", (28.739307, 0.0, -0.002588)),
    ("Hand", "ForeArm", (27.093981, 0.0, 0.002609)),
    ("HandThumb1", "Hand", (2.276482, -1.392045, 3.191413)),
    ("HandThumb2", "HandThumb1", (4.012836, -1.828127, 1.641654)),
    ("HandThumb3", "HandThumb2", (2.798515, 0.0, 0.0)),
    ("HandThumbEnd", "HandThumb3", (3.180793, 0.0, 0.0)),
    ("HandIndex1", "Hand", (3.247555, -0.531998, 2.296169)),
    ("HandIndex2", "HandIndex1", (6.364578, 0.01206, 0.1786)),
    ("HandIndex3", "HandIndex2", (3.662364, 0.0, 0.0)),
    ("HandIndex4", "HandIndex3", (2.329242, 0.0, 0.0)),
    ("HandIndexEnd", "HandIndex4", (2.759615, -0.180537, -0.113024)),
    ("HandMiddle1", "Hand", (3.163495, 0.240981, 1.000332)),
    ("HandMiddle2", "HandMiddle1", (6.19078, -0.259278, -1.002548)),
    ("HandMiddle3", "HandMiddle2", (4.35652, 0.0, 0.0)),
    ("HandMiddle4", "HandMiddle3", (2.996877, 0.0, 0.0)),
    ("HandMiddleEnd", "HandMiddle4", (2.304287, -0.294569, -0.031741)),
    ("HandRing1", "Hand", (2.882643, -0.053652, -0.322543)),
    ("HandRing2", "HandRing1", (5.854541, -0.486202, -1.373841)),
    ("HandRing3", "HandRing2", (4.350578, 0.0, 0.0)),
    ("HandRing4", "HandRing3", (2.651321, 0.0, 0.0)),
    ("HandRingEnd", "HandRing4", (1.936105, 0.077687, 0.0)),
    ("HandPinky1", "Hand", (2.8655, -0.310005, -1.600378)),
    ("HandPinky2", "HandPinky1", (5.087849, -1.331141, -1.77123)),
    ("HandPinky3", "HandPinky2", (3.070974, 0.0, 0.0)),
    ("HandPinky4", "HandPinky3", (1.549672, 0.0, 0.0)),
    ("HandPinkyEnd", "HandPinky4", (1.944893, -0.157802, 0.057219)),
]
SOMA_LEG = [
    ("Leg", "Hips", (10.043214, -8.434526, 2.595655)),
    ("Shin", "Leg", (0.0, -43.221752, -0.802913)),
    ("Foot", "Shin", (0.0, -42.155094, -3.481523)),
    ("ToeBase", "Foot", (0.0, -5.059472, 13.231529)),
    ("ToeEnd", "ToeBase", (-0.009607, -1.647619, 6.513017)),
]


def soma():
    joints = [("Root", None, (0.0, 0.0, 0.0))] + list(SOMA_MID)
    joints.append(("LeftEye", "Head", SOMA_EYE))
    joints.append(("RightEye", "Head", (-SOMA_EYE[0], SOMA_EYE[1], SOMA_EYE[2])))
    for side, sx in (("Left", 1), ("Right", -1)):
        for n, p, o in SOMA_ARM:
            joints.append((side + n, p if p == "Chest" else side + p, (sx * o[0], o[1], o[2])))
    for side, sx in (("Left", 1), ("Right", -1)):
        for n, p, o in SOMA_LEG:
            joints.append((side + n, p if p == "Hips" else side + p, (sx * o[0], o[1], o[2])))
    return joints


# --- 2. the classic tree ---------------------------------------------------------------------------------
CLASSIC = [
    ("Hips", None, (0, 0, 0)),
    ("Spine", "Hips", (0, 10, 0)), ("Spine1", "Spine", (0, 12, 0)), ("Spine2", "Spine1", (0, 12, 0)),
    ("Neck", "Spine2", (0, 16, 0)), ("Head", "Neck", (0, 10, 0)),
    ("LeftShoulder", "Spine2", (4, 12, 0)), ("LeftArm", "LeftShoulder", (14, 0, 0)),
    ("LeftForeArm", "LeftArm", (28, 0, 0)), ("LeftHand", "LeftForeArm", (26, 0, 0)),
    ("RightShoulder", "Spine2", (-4, 12, 0)), ("RightArm", "RightShoulder", (-14, 0, 0)),
    ("RightForeArm", "RightArm", (-28, 0, 0)), ("RightHand", "RightForeArm", (-26, 0, 0)),
    ("LeftUpLeg", "Hips", (9, -4, 0)), ("LeftLeg", "LeftUpLeg", (0, -44, 0)),
    ("LeftFoot", "LeftLeg", (0, -42, 0)), ("LeftToeBase", "LeftFoot", (0, -6, 12)),
    ("RightUpLeg", "Hips", (-9, -4, 0)), ("RightLeg", "RightUpLeg", (0, -44, 0)),
    ("RightFoot", "RightLeg", (0, -42, 0)), ("RightToeBase", "RightFoot", (0, -6, 12)),
]
CLASSIC_END = {"Head": (0, 18, 0), "LeftHand": (8, 0, 0), "RightHand": (-8, 0, 0), "LeftToeBase": (0, 0, 6), "RightToeBase": (0, 0, 6)}


def march(f, names):
    """Rotations in degrees about X, Y, Z for the named parts, and the hips' place in cm above its standing height."""
    ph = 2 * math.pi * f / 30
    up = max(0.0, math.sin(ph))
    up2 = max(0.0, math.sin(ph + math.pi))
    rot = {
        names["l_thigh"]: (-60 * up, 0, 0), names["l_shin"]: (70 * up, 0, 0),
        names["r_thigh"]: (-60 * up2, 0, 0), names["r_shin"]: (70 * up2, 0, 0),
        names["l_arm"]: (0, 0, 40 + 30 * math.sin(ph)),   # raised, waving up and down
        names["r_arm"]: (0, 80, 0),                       # pointing forward
        names["chest"]: (0, 20 * math.sin(ph), 0),        # twist
    }
    place = (5 * math.sin(ph), 0.0, 30.0 * f / (FRAMES - 1))  # sway, level, 30 cm forward over the clip
    return rot, place


def write(path, joints, ends, order, pos_joints, stand, names):
    kids, off = {}, {}
    for n, p, o in joints:
        kids.setdefault(p, []).append(n)
        off[n] = o
    seq, out = [], ["HIERARCHY"]
    rot_names = " ".join(a + "rotation" for a in order)

    def node(name, depth):
        pad = "  " * depth
        out.append(f"{pad}{'ROOT' if depth == 0 else 'JOINT'} {name}")
        out.append(pad + "{")
        o = off[name]
        out.append(f"{pad}  OFFSET {o[0]:.6f} {o[1]:.6f} {o[2]:.6f}")
        if name in pos_joints:
            out.append(f"{pad}  CHANNELS 6 Xposition Yposition Zposition {rot_names}")
        else:
            out.append(f"{pad}  CHANNELS 3 {rot_names}")
        seq.append(name)
        for k in kids.get(name, []):
            node(k, depth + 1)
        if name in ends:
            e = ends[name]
            out.extend([pad + "  End Site", pad + "  {", f"{pad}    OFFSET {e[0]:.6f} {e[1]:.6f} {e[2]:.6f}", pad + "  }"])
        out.append(pad + "}")

    node(joints[0][0], 0)
    out += ["MOTION", f"Frames: {FRAMES}", f"Frame Time: {1 / FPS:.6f}"]
    axis = {"X": 0, "Y": 1, "Z": 2}
    for f in range(FRAMES):
        rot, place = march(f, names)
        row = []
        for n in seq:
            if n in pos_joints:
                row += [place[0], stand + place[1], place[2]] if n == names["hips"] else [0.0, 0.0, 0.0]
            r = rot.get(n, (0.0, 0.0, 0.0))
            row += [r[axis[a]] for a in order]
        out.append(" ".join(f"{v:.6f}" for v in row))
    with open(path, "w", encoding="ascii", newline="\n") as fh:
        fh.write("\n".join(out) + "\n")
    print("wrote", path, len(seq), "joints", FRAMES, "frames")


folder = sys.argv[1]
write(os.path.join(folder, "kimodo march test.bvh"), soma(), {}, "ZYX", {"Root", "Hips"}, 100.0,
      {"hips": "Hips", "l_thigh": "LeftLeg", "l_shin": "LeftShin", "r_thigh": "RightLeg", "r_shin": "RightShin",
       "l_arm": "LeftArm", "r_arm": "RightArm", "chest": "Chest"})
write(os.path.join(folder, "classic march test.bvh"), CLASSIC, CLASSIC_END, "ZXY", {"Hips"}, 96.0,
      {"hips": "Hips", "l_thigh": "LeftUpLeg", "l_shin": "LeftLeg", "r_thigh": "RightUpLeg", "r_shin": "RightLeg",
       "l_arm": "LeftArm", "r_arm": "RightArm", "chest": "Spine2"})
