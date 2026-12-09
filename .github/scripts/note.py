#!/usr/bin/env python3
"""Runs a command and puts what it printed on the workflow run's page: a note, or an error when it failed.

The page takes short notes only, so it gets the end of the output, and before that each failed test with its reason.

    python3 .github/scripts/note.py "<title>" <command> [arguments...]
"""
import subprocess
import sys

title, cmd = sys.argv[1], sys.argv[2:]
try:
    r = subprocess.run(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=600)
    code, said = r.returncode, r.stdout
except (OSError, subprocess.SubprocessError) as e:
    code, said = 127, f"{type(e).__name__}: {e}"
print(said, flush=True)
def note(kind, heading, text):
    text = text.strip()[-1700:].replace("%", "%25").replace(CR, "").replace(NL, "%0A")
    print(f"::{kind} title={heading}::{text}", flush=True)


NL, CR = chr(10), chr(13)
lines = said.replace(CR, "").split(NL)
failed = [i for i, line in enumerate(lines) if line.startswith("(fail)")]
part, parts = "", []
for i in failed:
    block = NL.join(line[:260] for line in lines[i:i + 7] if line.strip()) + NL
    if len(part) + len(block) > 1600 and part:
        parts.append(part)
        part = ""
    part += block
if part:
    parts.append(part)
for k, text in enumerate(parts[:8], 1):
    note("error", f"{title}: failed tests, part {k} of {len(parts)}", text)
note("notice" if code == 0 else "error", f"{title} (exit code {code})", said)
sys.exit(code)
