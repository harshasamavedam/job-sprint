"""Make the downloads: dist/job-sprint.html (one offline file) and dist/job-sprint.zip.

    python build.py        or        uv run --no-project build.py
"""
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
APP = ["index.html", "style.css", "plan.js", "app.js", "sw.js", "icon.svg", "manifest.webmanifest"]
DOCS = ["README.md", "CONTEXT.md", "build.py", "docs/today.jpg"]


def read(name: str) -> str:
    return (ROOT / name).read_text(encoding="utf-8")


def main() -> None:
    DIST.mkdir(exist_ok=True)
    html = read("index.html")
    html = re.sub(r'<link rel="(?:icon|manifest)"[^>]*>\n', "", html)
    html = html.replace('<link rel="stylesheet" href="style.css">', f"<style>\n{read('style.css')}</style>")
    for name in ("plan.js", "app.js"):
        code = read(name)
        assert "</script" not in code.lower(), f"{name} would close the script tag early"
        html = html.replace(f'<script src="{name}"></script>', f"<script>\n{code}</script>")
    assert not re.search(r'<script src=|<link ', html), "something was not inlined"
    (DIST / "job-sprint.html").write_text(html, encoding="utf-8", newline="\n")
    with zipfile.ZipFile(DIST / "job-sprint.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for name in APP + DOCS:
            z.write(ROOT / name, f"job-sprint/{name}")
    for f in sorted(DIST.iterdir()):
        print(f"{f.name}: {f.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
