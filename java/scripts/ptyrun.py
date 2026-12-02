#!/usr/bin/env python3
"""Run a GnuCOBOL screen-mode program under a pseudo terminal and render the
final screen (via pyte) to plain text, one line per terminal row with trailing
blanks removed. Used by generate-golden.sh for the screen-mode goldens."""
import fcntl
import os
import pty
import re
import select
import struct
import sys
import termios
import time

import pyte

REP = re.compile(rb"(.)\x1b\[(\d+)b")  # ncurses "repeat char" (unsupported by pyte)


def render(raw, rows, cols):
    raw = REP.sub(lambda m: m.group(1) * (int(m.group(2)) + 1), raw)
    screen = pyte.Screen(cols, rows)
    pyte.ByteStream(screen).feed(raw)
    return "\n".join(line.rstrip() for line in screen.display).rstrip("\n") + "\n"


def run(argv, steps, rows=24, cols=80, env_extra=None, settle=0.6):
    pid, fd = pty.fork()
    if pid == 0:
        env = dict(os.environ, TERM="xterm", COB_EXIT_WAIT="N", **(env_extra or {}))
        os.execvpe(argv[0], argv, env)
    fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))
    raw = b""

    def drain(seconds):
        nonlocal raw
        end = time.time() + seconds
        while time.time() < end:
            ready, _, _ = select.select([fd], [], [], 0.05)
            if ready:
                try:
                    data = os.read(fd, 65536)
                except OSError:
                    return
                if not data:
                    return
                raw += data

    drain(settle)
    snaps = []
    for step in steps:
        if step == "<snap>":
            snaps.append(render(raw, rows, cols))
        else:
            os.write(fd, step.encode())
            drain(settle)
    drain(settle)
    status = 0
    try:
        wait_status = os.waitpid(pid, 0)[1]
        status = os.WEXITSTATUS(wait_status) if os.WIFEXITED(wait_status) else 1
    except ChildProcessError:
        pass
    if status != 0:
        raise SystemExit(f"{argv[0]} exited with status {status}")
    snaps.append(render(raw, rows, cols))
    return snaps


if __name__ == "__main__":
    # usage: ptyrun.py ROWSxCOLS ENV(K=V,..|-) STEPS(json list) -- program args...
    import json
    size, env, steps = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
    rows, cols = (int(v) for v in size.split("x"))
    env_extra = dict(kv.split("=", 1) for kv in env.split(",")) if env != "-" else None
    argv = sys.argv[sys.argv.index("--") + 1:]
    print("=====\n".join(run(argv, steps, rows, cols, env_extra)), end="")
