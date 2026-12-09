"""Measures how much graphics memory each free engine of Just Add Z uses on this PC.

It runs every engine that is set up once, the way the studio runs it, and writes down the most
graphics memory in use during the run (nvidia-smi, four times a second) and how long it took.
Then it tries the same runs "on a smaller card": a second program fills the graphics memory
until only as much is free as an 8, 12 or 16 GB card would have beside Windows (that size
minus 1.5 GB), and each engine runs again, the smallest card first. An engine that ran well on
a smaller card is not run again on a larger one, unless --every is given. A run that ends with
an error, or is stopped at the time limit, is written down as such. This stands in for a small
card and is not one: Windows can still move an engine's memory into the PC's own ("shared"
memory, also written down), and a real small card sits in a PC with less of that.
Nothing is downloaded and nothing leaves this PC.

    python measure_memory.py --out <folder for the results> --picture <a character picture.png>
        [--views front.png,left.png,back.png,right.png] [--cards 8,12,16] [--every] [--minutes 75]
        [--only pixal3d,trellis,views,draft,wan,wan-small,skintokens,kimodo,kimodo-cpu]

Results: <out>/results.jsonl (one line for each run) and <out>/summary.md. Stop the studio's
own engines first: a model another program keeps on the card is counted as "in use" too.
Python standard library only; the filling program uses the PyTorch that ComfyUI came with.
"""
import argparse
import json
import os
import struct
import subprocess
import sys
import threading
import time
import uuid
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
WIN = os.name == "nt"
NOWIN = subprocess.CREATE_NO_WINDOW if WIN else 0
DESKTOP_MB = 1536   # what Windows and its programs are taken to use on the smaller card
PORT = "8197"       # this tool's own ComfyUI, away from the studio's (8188)

PS_SAMPLER = r"""
while ($true) {
  $o = @{}
  foreach ($c in (Get-Counter '\GPU Process Memory(*)\Dedicated Usage','\GPU Process Memory(*)\Shared Usage' -ErrorAction SilentlyContinue).CounterSamples) {
    if ($c.InstanceName -match 'pid_(\d+)_') {
      $p = $matches[1]
      if (-not $o.ContainsKey($p)) { $o[$p] = @(0.0, 0.0) }
      if ($c.Path -like '*dedicated usage') { $o[$p][0] += $c.CookedValue } else { $o[$p][1] += $c.CookedValue }
    }
  }
  $line = ($o.GetEnumerator() | Where-Object { ($_.Value[0] + $_.Value[1]) -gt 50MB } | ForEach-Object { '{0}:{1}:{2}' -f $_.Key, [int]($_.Value[0] / 1MB), [int]($_.Value[1] / 1MB) }) -join ','
  [Console]::Out.WriteLine('s,' + $line)
  [Console]::Out.Flush()
}
"""

BALLAST = r"""
import sys, time, torch
blocks = []
for _ in range(int(sys.argv[1]) // 256):
    blocks.append(torch.empty(256 * 1024 * 1024, dtype=torch.uint8, device='cuda'))
print('ready', flush=True)
while True:  # touched now and then, so Windows keeps it on the card
    for b in blocks:
        b[::65536].sum().item()
    time.sleep(2)
"""


def smi(query):
    r = subprocess.run(["nvidia-smi", f"--query-gpu={query}", "--format=csv,noheader,nounits"], capture_output=True,
                       text=True, timeout=20, creationflags=NOWIN)
    return [int(x) for x in r.stdout.strip().splitlines()[0].split(",")]


class Total:
    """The card's memory in use, read four times a second."""

    def __init__(self):
        self.peak = self.last = 0
        self.proc = subprocess.Popen(["nvidia-smi", "--query-gpu=memory.used", "--format=csv,noheader,nounits", "-lms", "250"],
                                     stdout=subprocess.PIPE, text=True, creationflags=NOWIN)
        threading.Thread(target=self._read, daemon=True).start()

    def _read(self):
        for line in self.proc.stdout:
            try:
                v = int(line.strip())
            except ValueError:
                continue
            self.last = v
            self.peak = max(self.peak, v)

    def reset(self):
        self.peak = self.last

    def stop(self):
        self.proc.kill()


class PerProcess:
    """Each program's own share (Windows counters, about once a second): on the card, and spilled into shared memory."""

    def __init__(self):
        self.seen = {}
        self.now = {}
        self.proc = None
        if WIN:
            self.proc = subprocess.Popen(["powershell", "-NoProfile", "-NonInteractive", "-Command", PS_SAMPLER],
                                         stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, creationflags=NOWIN)
            threading.Thread(target=self._read, daemon=True).start()

    def _read(self):
        for line in self.proc.stdout:
            if not line.startswith("s,"):
                continue
            now = {}
            for part in line.strip()[2:].split(","):
                try:
                    pid, ded, shared = (int(x) for x in part.split(":"))
                except ValueError:
                    continue
                now[pid] = (ded, shared)
                s = self.seen.setdefault(pid, {"first": ded, "max": ded, "min": ded, "shared": shared})
                s["max"], s["min"], s["shared"] = max(s["max"], ded), min(s["min"], ded), max(s["shared"], shared)
            self.now = now

    def reset(self):
        self.seen = {pid: {"first": d, "max": d, "min": d, "shared": s} for pid, (d, s) in self.now.items()}

    def report(self, names):
        """Programs whose share grew by 300 MB or more during the run, and the ones named."""
        out = []
        for pid, s in sorted(self.seen.items(), key=lambda kv: -kv[1]["max"]):
            if pid in names or s["max"] - s["first"] >= 300 or s["shared"] >= 300:
                out.append({"pid": pid, "what": names.get(pid, ""), "on_card_peak_mb": s["max"], "on_card_low_mb": s["min"],
                            "at_start_mb": s["first"], "shared_peak_mb": s["shared"]})
        return out[:6]

    def stop(self):
        if self.proc:
            self.proc.kill()


def test_png(path, size=704):
    """A plain effect picture for Wan 2.2: an orange glow on black."""
    rows = []
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            d = ((x - size / 2) ** 2 + (y - size / 2) ** 2) ** 0.5 / (size * 0.3)
            g = max(0.0, 1 - d) ** 2
            row += bytes((int(255 * g), int(150 * g * g), int(40 * g * g * g)))
        rows.append(bytes(row))
    raw = zlib.compress(b"".join(rows), 6)

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)) + chunk(b"IDAT", raw) + chunk(b"IEND", b""))
    return path


def main():
    ap = argparse.ArgumentParser(description="Graphics memory of the free engines, measured")
    ap.add_argument("--studio", default=os.path.dirname(HERE), help="the studio folder (with local.py)")
    ap.add_argument("--out", required=True)
    ap.add_argument("--picture", required=True, help="a picture of one character, for the model engines")
    ap.add_argument("--views", default="", help="front,left,back,right pictures of one figure, for Pixal3D's four views")
    ap.add_argument("--model", default="", help="a .glb without bones for SkinTokens (default: the model made here)")
    ap.add_argument("--cards", default="8,12,16")
    ap.add_argument("--minutes", type=float, default=75, help="start no new run after this long")
    ap.add_argument("--limit", type=float, default=420, help="seconds a run on a smaller card may take before it is stopped")
    ap.add_argument("--only", default="")
    ap.add_argument("--every", action="store_true", help="run every engine on every card size, also one that ran well on a smaller card")
    a = ap.parse_args()

    out = os.path.abspath(a.out)
    inbox = os.path.join(out, "inbox")
    os.makedirs(inbox, exist_ok=True)
    os.environ["STUDIO_DATA"] = out
    os.environ["STUDIO_COMFY_URL"] = "http://127.0.0.1:" + PORT
    sys.path.insert(0, os.path.abspath(a.studio))
    import local  # noqa: E402  (after the settings above)

    started = time.time()
    results = os.path.join(out, "results.jsonl")
    only = {x.strip() for x in a.only.split(",") if x.strip()}
    views = dict(zip(("front", "left", "back", "right"), [v for v in a.views.split(",") if v]))
    state = {"floor": 0, "comfy": None, "ballast": None, "names": {}}
    total, procs = Total(), PerProcess()
    time.sleep(3)

    def say(*x):
        print(time.strftime("%H:%M:%S"), *x, flush=True)

    def comfy_start():
        py, base = local._comfy_python(), local._p(local.COMFY_DIR)
        log = open(os.path.join(out, "comfyui.log"), "ab")
        p = subprocess.Popen([py, "-s", os.path.join(base, "ComfyUI", "main.py"), "--windows-standalone-build", "--listen", "127.0.0.1",
                              "--port", PORT, "--extra-model-paths-config", local._p("extra_model_paths.yaml"), "--disable-auto-launch"],
                             cwd=base, stdout=log, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL,
                             creationflags=(NOWIN | subprocess.CREATE_NEW_PROCESS_GROUP) if WIN else 0)
        log.close()
        t = time.time()
        while not local.comfy_running():
            if p.poll() is not None or time.time() - t > 240:
                raise RuntimeError("ComfyUI did not start; see " + os.path.join(out, "comfyui.log"))
            time.sleep(1.5)
        state["comfy"] = p
        state["names"][p.pid] = "ComfyUI"
        say("ComfyUI up, pid", p.pid)

    def stop(key):
        p = state.get(key)
        if p and p.poll() is None:
            local._kill(p)
            time.sleep(4)
        state[key] = None

    def ballast_start(card_gb):
        free = smi("memory.free")[0]
        mb = free - (card_gb * 1024 - DESKTOP_MB) - 350
        if mb < 256:
            return 0
        p = subprocess.Popen([local._comfy_python(), "-s", "-c", BALLAST, str(mb)], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                             text=True, creationflags=NOWIN)
        line = p.stdout.readline()
        if "ready" not in line:
            raise RuntimeError("could not fill the graphics memory")
        state["ballast"] = p
        state["names"][p.pid] = "filler"
        time.sleep(3)
        return mb

    def run(name, kind, fn, args, card=None, limit=1500):
        if only and name not in only:
            return None, None
        if time.time() - started > a.minutes * 60:
            say("out of time, not run:", name, card or "")
            return None, None
        job = {"id": uuid.uuid4().hex, "cancel": False}
        local.comfy_free()
        time.sleep(3)
        used, free = smi("memory.used,memory.free")
        total.reset()
        procs.reset()
        timer = threading.Timer(limit, lambda: job.__setitem__("cancel", True))
        timer.start()
        t0 = time.time()
        res, err = None, None
        try:
            res = local.run(fn, job, dict(args), inbox, lambda **kw: job.update(kw))
        except Exception as e:  # an engine that fails is a result too
            err = ("Stopped at the time limit of %d s. " % limit if job["cancel"] else "") + str(e)[-700:]
        timer.cancel()
        secs = round(time.time() - t0, 1)
        time.sleep(1.5)
        rec = {"run": name, "kind": kind, "card_gb": card or 24, "ok": err is None, "seconds": secs, "error": err,
               "free_at_start_mb": free, "used_at_start_mb": used, "floor_mb": state["floor"], "peak_used_mb": total.peak,
               "engine_peak_mb": total.peak - state["floor"], "programs": procs.report(state["names"]),
               "result": {k: v for k, v in (res or {}).items() if k in ("file", "path", "on", "texture", "faces", "frames", "size", "humanoid", "seconds")}}
        with open(results, "a", encoding="utf-8") as f:
            f.write(json.dumps(rec) + "\n")
        say(name, card or 24, "GB:", "ok" if rec["ok"] else "FAILED", secs, "s, engine peak", rec["engine_peak_mb"], "MB", (err or "")[:200])
        return rec, res

    glow = test_png(os.path.join(out, "glow.png"))
    text = "A person walks forward at a relaxed steady pace, arms swinging loosely at the sides"
    comfy_runs = [
        ("pixal3d", "3D model, Pixal3D, one picture, standard detail", local.generate, {"engine": "pixal3d", "images": [a.picture], "name": "memtest pixal3d", "seed": 7}),
        ("trellis", "3D model, TRELLIS.2, one picture, standard detail", local.generate, {"engine": "trellis", "images": [a.picture], "name": "memtest trellis", "seed": 7}),
        ("views", "3D model, Pixal3D, four views, standard detail", local.generate, {"engine": "pixal3d", "views": views, "name": "memtest views", "seed": 7}),
        ("draft", "3D model, Pixal3D, one picture, draft detail", local.generate, {"engine": "pixal3d", "images": [a.picture], "name": "memtest draft", "seed": 7, "texture": 1024, "faces": 60000}),
        ("wan", "Effect video, Wan 2.2, 704 px, 49 frames", local.video, {"image": glow, "prompt": "the fire swirls up and fades away", "name": "memtest wan", "seed": 7}),
        ("wan-small", "Effect video, Wan 2.2, 480 px, 33 frames", local.video, {"image": glow, "prompt": "the fire swirls up and fades away", "name": "memtest wan small", "seed": 7, "size": 480, "frames": 33}),
    ]
    comfy_runs = [r for r in comfy_runs if (r[0] != "views" or len(views) >= 2) and local.has({"draft": "pixal3d", "wan": "video", "wan-small": "video"}.get(r[0], r[0]))]
    base, made = {}, {"model": a.model}

    def rig_run(card=None, limit=1500):
        if not local.has("skintokens") or not made["model"]:
            return None, None
        return run("skintokens", "Bones, SkinTokens", local.rig, {"path": made["model"], "name": "memtest"}, card, limit)

    def motion_run(card=None, limit=1500, cpu=False):
        if not (local.has("kimodo") and local.has("llama")):
            return None, None
        free_mb = local._gpu_free_mb
        # With less than about 19 GB free the studio itself has Llama 3 read the words on the processor.
        own_choice = not cpu and free_mb() < getattr(local, "KIMODO_GPU_MB", 19000)
        if cpu:
            local._gpu_free_mb = lambda: 0  # as on a card with less than 19 GB free: Llama 3 reads the words on the processor
        try:
            return run("kimodo-cpu" if cpu else "kimodo", "Motion from words, Kimodo" + (", Llama 3 on the processor" if cpu else ", Llama 3 on the processor (the studio's own choice)" if own_choice else ", Llama 3 on the card"),
                       local.motion, {"text": text, "duration": 5, "seed": 5, "name": "memtest walk"}, card, limit)
        finally:
            local._gpu_free_mb = free_mb

    try:
        # ---- the whole card
        state["floor"] = smi("memory.used")[0]
        say("card:", smi("memory.total")[0], "MB; in use before anything runs:", state["floor"], "MB")
        if comfy_runs and (not only or only & {r[0] for r in comfy_runs}):
            comfy_start()
            for name, kind, fn, args in comfy_runs:
                rec, res = run(name, kind, fn, args)
                if rec:
                    base[name] = rec
                if rec and rec["ok"] and name == "pixal3d" and not made["model"]:
                    made["model"] = res["path"]
            stop("comfy")
            state["floor"] = smi("memory.used")[0]
        for name, r in (("skintokens", rig_run()), ("kimodo", motion_run()), ("kimodo-cpu", motion_run(cpu=True))):
            if r[0]:
                base[name] = r[0]

        # ---- smaller cards: the smallest first; what runs well there is not run again on a larger one
        fits = {}
        order = ["pixal3d", "skintokens", "kimodo", "wan", "trellis", "views", "draft", "wan-small"]
        for card in sorted(int(c) for c in a.cards.split(",") if c.strip()):
            todo = [n for n in order if n in base and base[n]["ok"] and n not in fits]
            if "draft" in todo and "pixal3d" in fits:
                todo.remove("draft")
            if "wan-small" in todo and "wan" in fits:
                todo.remove("wan-small")
            if not todo or time.time() - started > a.minutes * 60:
                break
            filled = ballast_start(card)
            state["floor"] = smi("memory.used")[0]
            say(f"--- as a {card} GB card: filled {filled} MB, free now {smi('memory.free')[0]} MB")

            def well(name, rec):
                if not a.every and rec and rec["ok"] and rec["seconds"] <= max(3 * base[name]["seconds"], base[name]["seconds"] + 90):
                    fits[name] = card

            for name in ("skintokens", "kimodo"):
                if name in todo:
                    rec, _ = rig_run(card, a.limit) if name == "skintokens" else motion_run(card, a.limit)
                    well(name, rec)
            mine = [r for r in comfy_runs if r[0] in todo]
            if mine:
                comfy_start()
                for name, kind, fn, args in mine:
                    rec, _ = run(name, kind, fn, args, card, a.limit)
                    well(name, rec)
                stop("comfy")
            stop("ballast")
    finally:
        stop("comfy")
        stop("ballast")
        total.stop()
        procs.stop()

    # ---- the summary
    rows = []
    try:
        with open(results, "r", encoding="utf-8") as f:
            rows = [json.loads(line) for line in f if line.strip()]
    except OSError:
        pass
    # "In PC memory": what Windows let the engine's own program keep in shared memory, which is the
    # PC's memory used as graphics memory when the card is full. It is slower than the card's own.
    lines = ["| Run | Card | Result | Time | Engine's peak | Free at start | In PC memory |", "| --- | --- | --- | --- | --- | --- | --- |"]
    for r in rows:
        shared = max([p.get("shared_peak_mb", 0) for p in r.get("programs") or [] if p.get("what") != "filler"] or [0])
        lines.append(f"| {r['kind']} | {r['card_gb']} GB | {'ran' if r['ok'] else 'failed'} | {r['seconds']} s | {r['engine_peak_mb'] / 1024:.1f} GB | {r['free_at_start_mb'] / 1024:.1f} GB | {shared / 1024:.1f} GB |")
    with open(os.path.join(out, "summary.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    say("done:", os.path.join(out, "summary.md"))


if __name__ == "__main__":
    main()
