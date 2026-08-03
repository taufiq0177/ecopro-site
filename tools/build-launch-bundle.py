#!/usr/bin/env python3
"""Build the folder ETC drags into Cloudflare Pages.

Why this exists rather than "just send them the folder": the working directory
carries drafts/ and source/, which hold internal notes about the client and the
original full size photographs. Both are gitignored, so they are invisible in
GitHub and very visible in a zip. This produces a directory containing only what
belongs on a public web server.

It also performs the three launch edits, so nobody has to hand edit HTML on the
day: the noindex tag goes, the draft banner goes, and the Open Graph tags are
repointed from the GitHub Pages preview to kebunabi.com. Those must be absolute
URLs or the WhatsApp link preview breaks.

Run from the repo root:  python3 tools/build-launch-bundle.py
"""

import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
LIVE = "https://kebunabi.com/"


def fail(msg):
    print("FAILED: " + msg)
    sys.exit(1)


def main():
    html = (ROOT / "index.html").read_text()

    # 1. noindex. Leaving this in means the site is never listed by Google at all.
    html, n = re.subn(r'[ \t]*<meta name="robots" content="noindex, nofollow">\n', "", html)
    if n != 1:
        fail("expected exactly 1 robots meta tag, found %d" % n)

    # 2. the draft banner element and the rule that styles it
    html, n = re.subn(r'[ \t]*<div class="draftbar".*?</div>\n', "", html, flags=re.S)
    if n != 1:
        fail("expected exactly 1 draftbar element, found %d" % n)
    html, n = re.subn(r'[ \t]*\.draftbar\{[^}]*\}\n', "", html)
    if n != 1:
        fail("expected exactly 1 .draftbar CSS rule, found %d" % n)

    # 3. Open Graph, preview host to the real one
    html, n = re.subn(r'https://taufiq0177\.github\.io/ecopro-site/', LIVE, html)
    if n < 2:
        fail("expected at least 2 preview URLs to repoint, found %d" % n)

    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()
    (DIST / "index.html").write_text(html)
    shutil.copytree(ROOT / "assets", DIST / "assets")

    # Refuse to ship anything that should not be on a public server.
    leaked = [p for p in DIST.rglob("*") if p.is_file()
              and ("draft" in p.parts or "source" in p.parts)]
    if leaked:
        fail("internal files reached dist: %s" % leaked)

    out = (DIST / "index.html").read_text()
    for bad, label in [("noindex", "robots noindex"),
                       ("draftbar", "draft banner"),
                       ("taufiq0177.github.io", "preview URL")]:
        if bad in out:
            fail("%s survived into dist" % label)
    if out.count(LIVE) < 2:
        fail("Open Graph URLs did not repoint")

    photos = len(list((DIST / "assets" / "gallery").glob("*.jpg")))
    if photos != 42:
        fail("expected 42 gallery photographs, found %d" % photos)

    zip_path = ROOT / "kebunabi-site"
    if zip_path.with_suffix(".zip").exists():
        zip_path.with_suffix(".zip").unlink()
    shutil.make_archive(str(zip_path), "zip", root_dir=DIST)

    size = subprocess.run(["du", "-sh", str(DIST)], capture_output=True, text=True).stdout.split()[0]
    print("dist/ built  %s  %d photographs" % (size, photos))
    print("zip          %s" % zip_path.with_suffix(".zip"))
    print("checks       noindex removed, banner removed, og tags point at %s" % LIVE)


if __name__ == "__main__":
    main()
