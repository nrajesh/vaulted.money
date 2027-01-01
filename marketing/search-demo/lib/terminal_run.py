#!/usr/bin/env python3
"""Runs a command as if in a terminal window, so it may ask a question.

    python3 lib/terminal_run.py sh -c 'vaulted skip "Sudsworth Cleaning"'

What it prints goes to standard output; what arrives on standard input is typed
into it. Used by the `cli` step of make.cjs.
"""
import fcntl, os, pty, select, struct, sys, termios

pid, terminal = pty.fork()
if pid == 0:
    os.execvp(sys.argv[1], sys.argv[1:])
fcntl.ioctl(terminal, termios.TIOCSWINSZ, struct.pack("HHHH", 50, 200, 0, 0))  # wide: no wrapped tables
sources = [terminal, 0]
while True:
    for source in select.select(sources, [], [])[0]:
        try:
            data = os.read(source, 4096)
        except OSError:  # the command has finished
            data = b""
        if source == 0:
            os.write(terminal, data) if data else sources.remove(0)
        elif data:
            os.write(1, data)
        else:
            sys.exit(os.waitstatus_to_exitcode(os.waitpid(pid, 0)[1]))
