#!/usr/bin/env python3
"""Controlli base sul sito statico: file referenziati esistenti, niente residui vecchi."""
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
failures = []

index = root / "index.html"
if not index.exists():
    sys.exit("index.html mancante")

html = index.read_text(encoding="utf-8")
refs = re.findall(r'(?:src|href)="([^"]+)"', html)
for ref in refs:
    if ref.startswith(("http://", "https://", "mailto:", "#", "data:")):
        continue
    target = (root / ref.split("?")[0]).resolve()
    if not target.exists():
        failures.append(f"Riferimento rotto in index.html: {ref}")

must_exist = [
    "assets/terminal.css",
    "assets/terminal.js",
    "assets/terminal-core.mjs",
    "assets/scene3d.js",
    "assets/spotify.js",
    "assets/spotify-config.js",
    "assets/app.js",
    "spotify-worker/worker.js",
]
for path in must_exist:
    if not (root / path).exists():
        failures.append(f"File atteso mancante: {path}")

must_not_exist = ["posts", "categories", "tags", "series", "css", "images",
                  "assets/portfolio.js", "assets/portfolio.css"]
for path in must_not_exist:
    if (root / path).exists():
        failures.append(f"Residuo del vecchio sito ancora presente: {path}")

if failures:
    print("\n".join("✗ " + f for f in failures))
    sys.exit(1)
print("OK: riferimenti locali validi, nessun residuo del vecchio sito.")
