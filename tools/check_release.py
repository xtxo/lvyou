#!/usr/bin/env python3
"""Read-only Chromium-independent comparison of source and public LVYOU output."""
import argparse
import hashlib
import json
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote, urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
BASE = "site/"
CONTROL = {"_headers", "_redirects", "_routes.json"}
QUICK = {"index.html", "world/index.html", "era/index.html", "scene-spec/index.html",
         "submit/index.html", "song/index.html", "assets/time-stops.js", "assets/travel-passport.js"}
BEACON = re.compile(rb'<script type="module" src="https://static\.cloudflareinsights\.com/beacon\.min\.js/[^" >]+"[^<>]+ data-cf-beacon=\'[^\'<>]+\'[^<>]*></script>')
EXPECTED_HOSTS = {"lvyou.app", "www.lvyou.app"}


def git(*args):
    return subprocess.check_output(("git", *args), cwd=ROOT)


def public_path(file):
    url = quote(file, safe="/")
    if url.endswith("/index.html") or url == "index.html":
        url = url[:-len("index.html")]
    return "/" + url


def clean(body, expected, path):
    if body == expected:
        return body
    hits = list(BEACON.finditer(body)) if path.endswith(".html") else []
    if len(hits) == 1:
        a, b = hits[0].span()
        cut = body[:a] + body[b:]
        if cut == expected:
            return cut
        if body[b:b + 1] == b"\n" and body[:a] + body[b + 1:] == expected:
            return expected
    return body


def get(url, cap, no_store=False):
    headers = {"Accept-Encoding": "identity", "User-Agent": "LVYOU read-only release comparison/1"}
    if no_store:
        headers["Accept"] = "application/json"
    with urlopen(Request(url, headers=headers), timeout=14) as response:
        final = urlparse(response.geturl())
        if final.scheme != "https" or final.hostname not in EXPECTED_HOSTS or response.status != 200:
            raise ValueError("unexpected redirect/status")
        if no_store and "application/json" not in response.headers.get("Content-Type", ""):
            raise ValueError("API did not return JSON")
        data = response.read(cap + 1)
        if len(data) > cap:
            raise ValueError("response larger than expected")
        return data


def compare(origin, path, expected):
    try:
        seen = clean(get(origin + public_path(path), len(expected) + 8192), expected, path)
        if seen != expected:
            a, b = hashlib.sha256(expected).hexdigest()[:12], hashlib.sha256(seen).hexdigest()[:12]
            return f"{origin}{public_path(path)} SHA-256 expected={a} seen={b}"
    except Exception as error:
        return f"{origin}{public_path(path)}: {error}"
    return None


def read_api(origin, suffix, key):
    try:
        data = json.loads(get(origin + suffix, 3_000_000, True))
        if not isinstance(data, dict) or key not in data or "error" in data:
            raise ValueError("unexpected response shape")
    except Exception as error:
        return f"{origin}{suffix}: {error}"
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true", help="check all static files on both domains")
    args = parser.parse_args()
    config = json.loads((ROOT / "deploy/cloudflare.json").read_text())
    live = json.loads((ROOT / "deploy/production.json").read_text())
    ref = live["runtimeCommit"]
    origins = config["pages"]["productionOrigins"]
    if not re.fullmatch(r"[0-9a-f]{40}", ref):
        raise ValueError("runtimeCommit must be a full commit SHA")
    if len(origins) != 2 or set(origins) != {"https://" + h for h in EXPECTED_HOSTS}:
        raise ValueError("unexpected production origins")
    if git("diff", "--name-only", ref, "HEAD", "--", "site", "services").strip():
        sys.exit("STOP: HEAD runtime files differ from the recorded production commit")
    files = [x.decode()[len(BASE):] for x in git("ls-tree", "-rz", "--name-only", ref, "site").split(b"\0") if x]
    # For v2 releases check the actual candidate before contacting either
    # production domain. Do not apply a newer contract retrospectively to v1.
    legacy = "673190ffbc03e6c80c77f88f65fff8a50c0e2a47"
    if "scene-spec/registry.json" not in files and ref != legacy:
        sys.exit("STOP: missing scene contract registry in runtime commit")
    if "scene-spec/registry.json" in files:
        if git("diff", "--name-only", ref, "--", "site", "services").strip():
            sys.exit("STOP: working tree differs from recorded runtime")
        checker = ROOT / "tools/check_scene_contract.py"
        if subprocess.run([sys.executable, "-IB", str(checker), "--self-test"], cwd=ROOT).returncode:
            sys.exit("STOP: scene contract failed")
    selected = set(files) - CONTROL if args.all else QUICK
    if not selected or not selected.issubset(set(files)):
        sys.exit("STOP: missing expected source files")
    sources = {name: git("show", f"{ref}:{BASE}{name}") for name in sorted(selected)}
    checks = []
    with ThreadPoolExecutor(max_workers=8) as executor:
        for origin in origins:
            checks.extend(executor.submit(compare, origin, name, data) for name, data in sources.items())
            for suffix, key in [("/api/works", "works"), ("/api/visits", "totals"), ("/api/xiangshan-wishes", "wishes")]:
                checks.append(executor.submit(read_api, origin, suffix, key))
        problems = [r for c in checks if (r := c.result())]
    if problems:
        for problem in problems:
            print("FAIL", problem, file=sys.stderr)
        return 1
    print(f"OK: {len(checks)} read-only checks, runtime {ref}, Pages record {live['pagesDeployment']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
