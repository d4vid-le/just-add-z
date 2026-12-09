#!/usr/bin/env python3
"""Runs a command and puts the end of what it printed on the workflow run's page: a note, or an error when it failed.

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
tail = said.strip()[-1700:].replace("%", "%25").replace("\r", "").replace("\n", "%0A")
print(f"::{'notice' if code == 0 else 'error'} title={title} (exit code {code})::{tail}", flush=True)
sys.exit(code)
