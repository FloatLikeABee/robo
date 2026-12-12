#!/usr/bin/env python3
"""Run Pewdysseus on both loopbacks.

localhost and 127.0.0.1 are different sites. The Dorph modal uses whichever
host the page itself uses, so the session cookie stays first-party.
"""

import os
import socket
import sys
from pathlib import Path

HOME = Path(__file__).resolve().parents[1] / "pewdysseus"
os.chdir(HOME)
sys.path.insert(0, str(HOME))

PORT = int(os.environ.get("APP_PORT", "7011"))


def loopback_sockets(port):
    specs = (
        (socket.AF_INET, "127.0.0.1", None),
        (socket.AF_INET6, "::1", 1),
    )
    socks = []
    for family, host, v6only in specs:
        sock = socket.socket(family, socket.SOCK_STREAM)
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        if v6only is not None:
            sock.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, v6only)
        sock.bind((host, port))
        sock.setblocking(False)
        socks.append(sock)
    return socks


import uvicorn  # noqa: E402

from app import app  # noqa: E402

config = uvicorn.Config(
    app,
    log_level="info",
    timeout_graceful_shutdown=int(os.environ.get("ODYSSEUS_GRACEFUL_SHUTDOWN_TIMEOUT", "900") or 900),
)
uvicorn.Server(config).run(sockets=loopback_sockets(PORT))
