#!/usr/bin/env python3
"""gpu.py <command...> : waits for a free GPU slot, then runs the command.
The film camera renders on the GPU and three renders at once are slower than two in a row, so every film on this
machine shares the same slots (default 2; REELSMITH_GPU_SLOTS=1 on a small laptop). Use it in front of any render
when more than one film may be rendering: python3 gpu.py npx remotion render ..."""
import fcntl, os, subprocess, sys, time
d = os.path.join(os.path.expanduser("~"), ".cache", "reelsmith", "gpu"); os.makedirs(d, exist_ok=True)
fs = [open(os.path.join(d, f"slot{i}"), "w") for i in range(max(1, int(os.environ.get("REELSMITH_GPU_SLOTS", "2"))))]
if len(sys.argv) < 2: sys.exit(__doc__)
while True:
    for f in fs:
        try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError: continue
        sys.exit(subprocess.call(sys.argv[1:]))
    time.sleep(1)
