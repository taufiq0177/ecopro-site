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


def git_last_change(path):
    """The date of the last commit touching path, as YYYY-MM-DD, or None.

    Used for the sitemap's lastmod. Returns None rather than guessing if this is
    not a git checkout or the file has never been committed: a wrong lastmod is
    worse than no lastmod, because a crawler trusts it. File modification times
    are not a substitute, since copying or re-cloning resets them to today.
    """
    try:
        out = subprocess.run(
            ["git", "-C", str(ROOT), "log", "-1", "--format=%cs", "--", str(path)],
            capture_output=True, text=True, timeout=10)
    except (OSError, subprocess.SubprocessError):
        return None
    date = out.stdout.strip()
    return date if re.fullmatch(r"\d{4}-\d{2}-\d{2}", date) else None


def main():
    for required in ["index.html", "404.html"]:
        if not (ROOT / required).exists():
            fail("%s is missing from the repo root" % required)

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

    # 4. The three files that make the site legible to a search engine.
    #
    # Cloudflare Pages served the homepage, with a 200, for every address that
    # did not exist. So /robots.txt and /sitemap.xml both answered with the full
    # HTML page, and an unlimited supply of invented URLs all looked like real
    # indexable pages. Dropping a 404.html at the root of the upload is what
    # makes Pages return a real 404 instead.
    shutil.copy2(ROOT / "404.html", DIST / "404.html")

    (DIST / "robots.txt").write_text(
        "User-agent: *\n"
        "Allow: /\n"
        "\n"
        "Sitemap: %ssitemap.xml\n" % LIVE)

    # One <url>, because the site is one page. lastmod is omitted rather than
    # invented when this is not a git checkout; see git_last_change.
    lastmod = git_last_change(ROOT / "index.html")
    sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
               '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
               '  <url>',
               '    <loc>%s</loc>' % LIVE]
    if lastmod:
        sitemap.append('    <lastmod>%s</lastmod>' % lastmod)
    sitemap += ['  </url>', '</urlset>', '']
    (DIST / "sitemap.xml").write_text("\n".join(sitemap))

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
    if out.count('<link rel="canonical" href="%s">' % LIVE) != 1:
        fail("canonical tag missing, duplicated, or still on the preview URL")

    # The activities section is the only part of the page fed from outside the repo.
    # If this URL is ever dropped or duplicated by an edit, the section silently stops
    # working and the page looks fine, so the build refuses instead.
    # Two sections read the sheet now, each from its own tab: activities (gid 443134133) and
    # news (gid 1078219639). Each tab URL must appear exactly once.
    if out.count("output=csv") != 2:
        fail("expected exactly two published sheet URLs (activities and news)")
    for gid, what in [("443134133", "activities"), ("1078219639", "news")]:
        if out.count("pub?gid=%s&single=true&output=csv" % gid) != 1:
            fail("the published %s sheet URL is missing or duplicated" % what)
    if "/spreadsheets/d/e/2PACX-" not in out:
        fail("the activities sheet URL is not a published-to-web link")

    # Posters come from a Drive folder ETC uploads into. A share link points at a viewer
    # PAGE, so the page has to rewrite it into the address that serves the actual bytes.
    # Lose that rewrite and every poster silently stops appearing while the cards still
    # render, which is exactly the kind of half-failure nobody reports.
    if "drive.google.com/thumbnail?id=" not in out:
        fail("the poster link rewrite is missing, so Drive posters would not render")

    # Every link in the section menu has to point at a section that exists. A menu item
    # whose target id was renamed or removed still looks like a working link and simply
    # scrolls nowhere, which is invisible to whoever made the edit.
    nav = re.search(r'<nav class="mainnav".*?</nav>', out, re.S)
    if not nav:
        fail("the section menu is missing from the page")
    anchors = re.findall(r'href="#([\w-]+)"', nav.group(0))
    if len(anchors) < 5:
        fail("the section menu has only %d links, which looks like an accident" % len(anchors))
    ids = set(re.findall(r'\bid="([\w-]+)"', out))
    dead = [a for a in anchors if a not in ids]
    if dead:
        fail("section menu points at ids that do not exist: %s" % ", ".join(dead))

    # The search engine files have to be present, non-empty and actually about
    # this site. An empty robots.txt would be silently accepted by the upload.
    for name, needle in [("404.html", "Ralat 404"),
                         ("robots.txt", "Sitemap: %ssitemap.xml" % LIVE),
                         ("sitemap.xml", "<loc>%s</loc>" % LIVE)]:
        path = DIST / name
        if not path.exists() or path.stat().st_size == 0:
            fail("%s is missing or empty in dist" % name)
        body = path.read_text()
        if needle not in body:
            fail("%s does not contain %r" % (name, needle))
    err = (DIST / "404.html").read_text()
    for bad, label in [("draftbar", "draft banner"),
                       ("taufiq0177.github.io", "preview URL")]:
        if bad in err:
            fail("%s is in 404.html" % label)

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
    print("seo          404.html, robots.txt, sitemap.xml written; lastmod %s"
          % (lastmod or "omitted, not a git checkout"))


if __name__ == "__main__":
    main()
