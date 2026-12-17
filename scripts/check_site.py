#!/usr/bin/env python3
"""Validate the static portfolio: files, content JSON, links, routes and JS syntax."""

from __future__ import annotations

import html
import json
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parent.parent
REQUIRED_ROUTES = ("home", "projects", "lab", "featured", "timeline", "notes", "contact")
REQUIRED_FILES = (
    "index.html",
    "css/style.css",
    "js/main.js",
    "data/projects.json",
    "data/timeline.json",
    "data/notes.json",
    "assets/favicon.svg",
    "assets/og-image.png",
    "assets/featured.html",
    "assets/sandbox.html",
    "sitemap.xml",
    "robots.txt",
    "README.md",
    "scripts/check_site.py",
    ".github/workflows/validate.yml",
    ".nojekyll",
)
REQUIRED_META = (
    "description",
    "og:title",
    "og:description",
    "og:image",
    "og:url",
    "twitter:card",
    "twitter:title",
    "twitter:image",
)
THUMB_EXTENSIONS = {".svg", ".png", ".webp", ".jpg", ".jpeg"}
DYNAMIC_JS_IDS = {"life-announce"}
EXTRA_REQUIRED_IDS = {"main", "projects-error", "timeline-error", "notes-error"}

errors: list[str] = []


def fail(message: str) -> None:
    errors.append(message)


def require(condition: bool, message: str) -> None:
    if not condition:
        fail(message)


def is_text(value: object) -> bool:
    return isinstance(value, str) and bool(value.strip())


def is_text_list(value: object) -> bool:
    return isinstance(value, list) and bool(value) and all(is_text(item) for item in value)


def read_text(rel: str) -> str:
    try:
        return (ROOT / rel).read_text(encoding="utf-8")
    except OSError as exc:
        fail(f"cannot read {rel}: {exc}")
        return ""


def load_json(rel: str):
    text = read_text(rel)
    if not text:
        return None
    try:
        return json.loads(text)
    except json.JSONDecodeError as exc:
        fail(f"{rel}: invalid JSON ({exc.msg} at line {exc.lineno}, column {exc.colno})")
        return None


def local_reference_path(value: str) -> Path | None:
    parsed = urlsplit(value)
    if parsed.scheme or parsed.netloc or not parsed.path:
        return None
    raw = parsed.path.lstrip("/")
    if not raw:
        return None
    target = (ROOT / raw).resolve()
    try:
        target.relative_to(ROOT.resolve())
    except ValueError:
        fail(f"local reference escapes the site root: {value}")
        return None
    return target


def check_local_asset(value: str, context: str) -> Path | None:
    target = local_reference_path(value)
    if target is None:
        if not urlsplit(value).scheme:
            fail(f"{context}: expected a local file reference, got {value!r}")
        return None
    if not target.is_file():
        fail(f"{context}: missing local file {value}")
        return None
    return target


def unique_problems(items: list[str], context: str) -> None:
    seen: set[str] = set()
    for item in items:
        if item in seen:
            fail(f"{context}: duplicate id {item!r}")
        seen.add(item)


class IndexParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.lang = ""
        self.ids: list[str] = []
        self.sections: list[dict[str, str]] = []
        self.anchors: list[dict[str, str]] = []
        self.hrefs: list[tuple[str, str]] = []
        self.srcs: list[tuple[str, str]] = []
        self.links: list[dict[str, str]] = []
        self.metas: dict[str, str] = {}
        self.json_ld: list[str] = []
        self._json_chunks: list[str] = []
        self._in_json_ld = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        data = {key: (value or "") for key, value in attrs}
        if tag == "html":
            self.lang = data.get("lang", "")
        if "id" in data:
            self.ids.append(data["id"])
        if tag == "section":
            self.sections.append(data)
        if tag == "a":
            self.anchors.append(data)
            if "href" in data:
                self.hrefs.append((tag, data["href"]))
        if tag == "link":
            self.links.append(data)
            if "href" in data:
                self.hrefs.append((tag, data["href"]))
        if tag in ("script", "img", "iframe", "source") and "src" in data:
            self.srcs.append((tag, data["src"]))
        if tag == "meta":
            key = data.get("name") or data.get("property")
            if key:
                self.metas[key] = data.get("content", "")
        if tag == "script":
            self._in_json_ld = data.get("type", "").lower() == "application/ld+json"
            self._json_chunks = []

    def handle_endtag(self, tag: str) -> None:
        if tag == "script" and self._in_json_ld:
            self.json_ld.append("".join(self._json_chunks).strip())
            self._json_ld = False
            self._in_json_ld = False

    def handle_data(self, data: str) -> None:
        if self._in_json_ld:
            self._json_chunks.append(data)


def validate_projects(projects: object) -> tuple[int, list[tuple[str, str]]]:
    if not isinstance(projects, list) or not projects:
        fail("data/projects.json: expected a non-empty array")
        return 0, []
    valid_count = 0
    ids: list[str] = []
    sandbox_refs: list[tuple[str, str]] = []

    for index, project in enumerate(projects):
        prefix = f"data/projects.json[{index}]"
        if not isinstance(project, dict):
            fail(f"{prefix}: expected an object")
            continue
        valid_count += 1
        ids.append(str(project.get("id", "")))

        for field in (
            "id", "index", "title", "kicker", "year", "summary", "description",
            "thumb", "thumb_alt", "demo_url", "repo_url", "repo_label",
        ):
            require(is_text(project.get(field)), f"{prefix}: {field} must be a non-empty string")

        for field in ("tags", "details"):
            require(is_text_list(project.get(field)), f"{prefix}: {field} must be a non-empty array of strings")

        for field in ("external", "featured"):
            require(isinstance(project.get(field), bool), f"{prefix}: {field} must be a boolean")

        thumb = project.get("thumb")
        if is_text(thumb):
            context = f"{prefix}.thumb"
            if thumb.startswith("#") or urlsplit(thumb).scheme:
                fail(f"{context}: must be a local image path")
            else:
                path = check_local_asset(thumb, context)
                if path:
                    require(path.suffix.lower() in THUMB_EXTENSIONS, f"{context}: unexpected image type {path.suffix}")
                    require(path.stat().st_size > 100, f"{context}: image looks empty ({thumb})")

        repo_url = project.get("repo_url")
        if is_text(repo_url):
            parsed = urlsplit(repo_url)
            require(parsed.scheme == "https" and bool(parsed.netloc), f"{prefix}: repo_url must be an absolute https URL")

        demo_url = project.get("demo_url")
        if is_text(demo_url):
            context = f"{prefix}.demo_url"
            if demo_url.startswith("#"):
                route = demo_url[1:]
                require(route in REQUIRED_ROUTES, f"{context}: unknown route {demo_url}")
            elif urlsplit(demo_url).scheme in ("http", "https"):
                pass
            else:
                path = check_local_asset(demo_url, context)
                parsed = urlsplit(demo_url)
                if path and path.name == "sandbox.html":
                    key = parse_qs(parsed.query).get("project", [None])[0]
                    if key:
                        sandbox_refs.append((context, key))

    unique_problems(ids, "data/projects.json")
    return valid_count, sandbox_refs


def validate_timeline(items: object) -> int:
    if not isinstance(items, list) or not items:
        fail("data/timeline.json: expected a non-empty array")
        return 0
    ids: list[str] = []
    count = 0

    for index, item in enumerate(items):
        prefix = f"data/timeline.json[{index}]"
        if not isinstance(item, dict):
            fail(f"{prefix}: expected an object")
            continue
        count += 1
        ids.append(str(item.get("id", "")))
        for field in ("id", "date", "sort", "place", "role", "summary", "url", "link_label"):
            require(is_text(item.get(field)), f"{prefix}: {field} must be a non-empty string")
        require(is_text_list(item.get("details")), f"{prefix}: details must be a non-empty array of strings")

        sort_value = item.get("sort")
        if is_text(sort_value):
            try:
                date.fromisoformat(sort_value)
            except ValueError:
                fail(f"{prefix}: sort must be an ISO date (YYYY-MM-DD), got {sort_value!r}")

        url = item.get("url")
        if is_text(url):
            parsed = urlsplit(url)
            require(parsed.scheme == "https" and bool(parsed.netloc), f"{prefix}: url must be an absolute https URL")

    unique_problems(ids, "data/timeline.json")
    return count


def validate_notes(items: object) -> int:
    if not isinstance(items, list) or not items:
        fail("data/notes.json: expected a non-empty array")
        return 0
    ids: list[str] = []
    count = 0

    for index, item in enumerate(items):
        prefix = f"data/notes.json[{index}]"
        if not isinstance(item, dict):
            fail(f"{prefix}: expected an object")
            continue
        count += 1
        ids.append(str(item.get("id", "")))
        for field in ("id", "title", "date", "excerpt", "link", "link_label"):
            require(is_text(item.get(field)), f"{prefix}: {field} must be a non-empty string")
        require(is_text_list(item.get("body")), f"{prefix}: body must be a non-empty array of strings")

        link = item.get("link")
        if is_text(link):
            parsed = urlsplit(link)
            require(parsed.scheme == "https" and bool(parsed.netloc), f"{prefix}: link must be an absolute https URL")

    unique_problems(ids, "data/notes.json")
    return count


def validate_index(index_html: str, main_js: str) -> tuple[str | None, list[str]]:
    parser = IndexParser()
    parser.feed(index_html)
    parser.close()

    require(parser.lang.lower().startswith("en"), "index.html: <html lang> should be English (en)")
    unique_problems(parser.ids, "index.html")
    ids = set(parser.ids)

    section_routes = {
        section.get("id"): section.get("data-route")
        for section in parser.sections
        if section.get("data-route")
    }
    for route in REQUIRED_ROUTES:
        require(section_routes.get(route) == route, f"index.html: missing section with id/data-route {route!r}")

    viewport = parser.metas.get("viewport", "")
    require("width=device-width" in viewport, "index.html: viewport meta should include width=device-width")
    lowered_viewport = viewport.lower()
    require(
        "user-scalable=no" not in lowered_viewport and "user-scalable=0" not in lowered_viewport,
        "index.html: viewport must not disable zoom",
    )
    require("maximum-scale=1" not in lowered_viewport, "index.html: viewport should not cap zoom at 1")

    require(bool(re.search(r"<title>\s*\S.+?</title>", index_html, re.S | re.I)), "index.html: missing non-empty <title>")
    for meta in REQUIRED_META:
        require(is_text(parser.metas.get(meta)), f"index.html: missing meta {meta!r}")

    canonical = next(
        (link.get("href", "") for link in parser.links if "canonical" in link.get("rel", "").split()),
        "",
    )
    require(is_text(canonical), "index.html: missing canonical link")
    require(any("icon" in link.get("rel", "").split() for link in parser.links), "index.html: missing favicon link")

    for anchor in parser.anchors:
        if anchor.get("target") == "_blank":
            rel = set(anchor.get("rel", "").split())
            require("noopener" in rel, f"index.html: target=_blank link without rel=noopener: {anchor.get('href', '')}")

    for tag, ref in parser.hrefs + parser.srcs:
        ref = html.unescape(ref).strip()
        if not ref or ref.startswith("#"):
            if ref.startswith("#") and len(ref) > 1:
                require(ref[1:] in ids, f"index.html: fragment link {ref} has no matching id")
            continue
        parsed = urlsplit(ref)
        if parsed.scheme in ("http", "https", "mailto", "data", "tel"):
            continue
        if parsed.scheme:
            fail(f"index.html: unsupported URL scheme in <{tag}> reference {ref!r}")
            continue
        target = local_reference_path(ref)
        if target is not None:
            require(target.exists(), f"index.html: missing local target for <{tag}> {ref!r}")

    for json_block in parser.json_ld:
        try:
            data = json.loads(json_block)
        except json.JSONDecodeError as exc:
            fail(f"index.html: invalid JSON-LD ({exc.msg})")
            continue
        nodes = data if isinstance(data, list) else [data]
        require(
            any(isinstance(node, dict) and node.get("@type") == "Person" for node in nodes),
            "index.html: JSON-LD should include a Person node",
        )

    selected_ids = set(re.findall(r'\$\("#([A-Za-z0-9_-]+)"', main_js)) - DYNAMIC_JS_IDS
    for required_id in sorted(selected_ids | EXTRA_REQUIRED_IDS):
        require(required_id in ids, f"index.html: required id #{required_id} referenced by JavaScript is missing")

    routes_match = re.search(r"const ROUTES = \{(.*?)\n\};", main_js, re.S)
    if not routes_match:
        fail("js/main.js: could not locate the ROUTES object")
    else:
        route_block = routes_match.group(1)
        keys = re.findall(r"^\s{2}([a-z][a-z0-9]*):\s*\{", route_block, re.M)
        require(set(keys) == set(REQUIRED_ROUTES), f"js/main.js: ROUTES keys {keys} do not match {list(REQUIRED_ROUTES)}")
        for route in REQUIRED_ROUTES:
            block = re.search(rf"\b{route}:\s*\{{[^}}]*\}}", route_block, re.S)
            require(block is not None, f"js/main.js: ROUTES is missing {route!r}")
            if block:
                for prop in ("index", "title", "description"):
                    require(
                        re.search(rf"\b{prop}:\s*\"[^\"]+\"", block.group(0)) is not None,
                        f"js/main.js: ROUTES.{route}.{prop} is missing or empty",
                    )

    return canonical or None, parser.links


def validate_og_image() -> None:
    path = ROOT / "assets/og-image.png"
    if not path.is_file():
        return
    data = path.read_bytes()
    if len(data) < 24 or data[:8] != b"\x89PNG\r\n\x1a\n":
        fail("assets/og-image.png: not a valid PNG file")
        return
    width, height = struct.unpack(">II", data[16:24])
    require((width, height) == (1200, 630), f"assets/og-image.png: expected 1200x630, got {width}x{height}")


def validate_seo(canonical: str | None) -> None:
    sitemap_locs: list[str] = []
    sitemap_path = ROOT / "sitemap.xml"
    if sitemap_path.is_file():
        try:
            tree = ET.parse(sitemap_path)
            namespace = {"sitemap": "http://www.sitemaps.org/schemas/sitemap/0.9"}
            loc_elements = tree.getroot().findall("sitemap:url/sitemap:loc", namespace)
            sitemap_locs = [(element.text or "").strip() for element in loc_elements if (element.text or "").strip()]
            require(bool(sitemap_locs), "sitemap.xml: no <url><loc> entries found")
            if canonical:
                require(canonical in sitemap_locs, f"sitemap.xml: canonical URL {canonical} is not listed")
        except ET.ParseError as exc:
            fail(f"sitemap.xml: invalid XML ({exc})")

    robots_path = ROOT / "robots.txt"
    if robots_path.is_file():
        robots = robots_path.read_text(encoding="utf-8")
        sitemap_refs = re.findall(r"(?im)^\s*sitemap:\s*(\S+)\s*$", robots)
        if canonical and sitemap_locs:
            expected = canonical.rstrip("/") + "/sitemap.xml"
            require(expected in sitemap_refs, f"robots.txt: expected 'Sitemap: {expected}'")
        require("allow: /" in robots.lower(), "robots.txt: should allow crawling with 'Allow: /'")
        require(re.search(r"(?im)^\s*disallow:\s*/\s*$", robots) is None, "robots.txt: must not disallow the whole site")


def extract_sandbox_projects(sandbox_html: str) -> set[str]:
    block_match = re.search(r"const PROJECTS = \{(.*?)\n      \};", sandbox_html, re.S)
    if not block_match:
        return set()
    return set(re.findall(r'"([a-z0-9-]+)":\s*\{', block_match.group(1)))


def validate_standalone_scripts() -> None:
    node = shutil.which("node")
    if not node:
        print("warning: node not found, skipping JavaScript syntax checks", file=sys.stderr)
        return

    sources: list[tuple[str, str]] = [("js/main.js", read_text("js/main.js"))]
    for rel in ("assets/featured.html", "assets/sandbox.html"):
        document = read_text(rel)
        if not document:
            continue
        require('lang="en"' in document, f"{rel}: <html lang=\"en\"> missing")
        require("user-scalable=no" not in document.lower(), f"{rel}: viewport must not disable zoom")
        scripts = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", document, re.S | re.I)
        require(bool(scripts), f"{rel}: expected an inline script")
        for number, script in enumerate(scripts, start=1):
            require(script.strip() != "", f"{rel}: inline script #{number} is empty")
            sources.append((f"{rel}#script-{number}", script))

    with tempfile.TemporaryDirectory(prefix="portfolio-check-") as tmp:
        temp_dir = Path(tmp)
        for number, (label, source) in enumerate(sources):
            temp_file = temp_dir / f"check-{number}.js"
            temp_file.write_text(source, encoding="utf-8")
            process = subprocess.run(
                [node, "--check", str(temp_file)],
                capture_output=True,
                text=True,
                check=False,
            )
            if process.returncode != 0:
                details = (process.stderr or process.stdout).strip().splitlines()
                summary = " | ".join(details[:3])[:500]
                fail(f"JavaScript syntax error in {label}: {summary}")


def main() -> int:
    for rel in REQUIRED_FILES:
        require((ROOT / rel).is_file(), f"missing required file: {rel}")

    projects_data = load_json("data/projects.json")
    timeline_data = load_json("data/timeline.json")
    notes_data = load_json("data/notes.json")

    projects_count, sandbox_refs = validate_projects(projects_data)

    timeline_count = validate_timeline(timeline_data)
    notes_count = validate_notes(notes_data)

    index_html = read_text("index.html")
    main_js = read_text("js/main.js")
    canonical: str | None = None
    if index_html:
        canonical, _ = validate_index(index_html, main_js)

    validate_og_image()
    validate_seo(canonical)

    sandbox_html = read_text("assets/sandbox.html")
    sandbox_projects = extract_sandbox_projects(sandbox_html)
    if sandbox_html:
        expected_sandbox = {"file-reader-mcp", "task-api", "gara-cavalli", "wsl-gns3-switch"}
        for key in sorted(expected_sandbox):
            require(key in sandbox_projects, f"assets/sandbox.html: PROJECTS is missing {key!r}")
        for context, key in sandbox_refs:
            require(key in sandbox_projects, f"{context}: sandbox preview {key!r} is not registered in assets/sandbox.html")

    validate_standalone_scripts()

    if errors:
        print(f"Site validation failed with {len(errors)} problem(s):", file=sys.stderr)
        for message in errors:
            print(f"  - {message}", file=sys.stderr)
        return 1

    print(
        "Site validation passed: "
        f"{len(REQUIRED_ROUTES)} routes, {projects_count} projects, "
        f"{timeline_count} timeline entries, {notes_count} notes, "
        f"{len(sandbox_projects)} sandbox previews."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
