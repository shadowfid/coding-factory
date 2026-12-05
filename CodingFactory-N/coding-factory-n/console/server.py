#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Serveur local de la console Coding Factory.

Sert la page de console et diffuse en temps reel les evenements ecrits par les
hooks du plugin dans .coding-factory/live/events.jsonl.

Bibliotheque standard uniquement, aucune dependance a installer.
N'ecoute que sur 127.0.0.1 : la console n'est pas exposee au reseau.

Usage :
    python3 server.py [--project /chemin/du/projet] [--port 4319]

Puis ouvrir http://127.0.0.1:4319
"""

from __future__ import annotations

import argparse
import http.server
import json
import os
import socketserver
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))


class Console(http.server.SimpleHTTPRequestHandler):
    project = os.getcwd()

    def log_message(self, fmt, *args):
        pass  # silence : les logs HTTP polluent le terminal sans rien apporter

    @property
    def events_file(self) -> str:
        return os.path.join(self.project, ".coding-factory", "live", "events.jsonl")

    def do_GET(self):
        if self.path.startswith("/events"):
            return self.stream_events()
        if self.path.startswith("/status"):
            return self.send_json({
                "project": self.project,
                "eventsFile": self.events_file,
                "exists": os.path.exists(self.events_file),
                "size": os.path.getsize(self.events_file) if os.path.exists(self.events_file) else 0,
            })
        if self.path in ("/", "/index.html"):
            return self.send_file(os.path.join(HERE, "console.html"), "text/html; charset=utf-8")
        self.send_error(404)

    def send_json(self, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_file(self, path, ctype):
        if not os.path.exists(path):
            return self.send_error(404, "console.html introuvable a cote de server.py")
        with open(path, "rb") as f:
            body = f.read()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def stream_events(self):
        """Server-Sent Events : rejoue l'historique, puis suit le fichier."""
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Connection", "keep-alive")
        self.end_headers()

        path = self.events_file
        pos = 0
        try:
            # 1. rejouer ce qui existe deja, pour ne pas ouvrir sur un ecran vide
            if os.path.exists(path):
                with open(path, "r", encoding="utf-8") as f:
                    for line in f:
                        self.push(line)
                    pos = f.tell()

            self.push_raw("event: ready\ndata: {}\n\n")

            # 2. suivre le fichier
            last_ping = time.time()
            while True:
                if os.path.exists(path):
                    size = os.path.getsize(path)
                    if size < pos:          # fichier tronque ou recree
                        pos = 0
                    if size > pos:
                        with open(path, "r", encoding="utf-8") as f:
                            f.seek(pos)
                            for line in f:
                                self.push(line)
                            pos = f.tell()
                if time.time() - last_ping > 15:
                    self.push_raw(": ping\n\n")   # garde la connexion ouverte
                    last_ping = time.time()
                time.sleep(0.35)
        except (BrokenPipeError, ConnectionResetError):
            pass  # l'onglet a ete ferme

    def push(self, line: str):
        line = line.strip()
        if not line:
            return
        try:
            json.loads(line)          # on ne diffuse que du JSON valide
        except ValueError:
            return
        self.push_raw("data: " + line + "\n\n")

    def push_raw(self, chunk: str):
        self.wfile.write(chunk.encode("utf-8"))
        self.wfile.flush()


class Threaded(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", default=os.getcwd(),
                    help="racine du projet observe (defaut : repertoire courant)")
    ap.add_argument("--port", type=int, default=4319)
    args = ap.parse_args()

    Console.project = os.path.abspath(args.project)
    watched = os.path.join(Console.project, ".coding-factory", "live", "events.jsonl")

    print(f"Console Coding Factory")
    print(f"  projet   : {Console.project}")
    print(f"  fichier  : {watched}")
    print(f"  etat     : {'present' if os.path.exists(watched) else 'pas encore cree — il apparaitra au premier evenement'}")
    print(f"  console  : http://127.0.0.1:{args.port}")
    print(f"  (Ctrl+C pour arreter)")

    with Threaded(("127.0.0.1", args.port), Console) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\narret")


if __name__ == "__main__":
    main()
