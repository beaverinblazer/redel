"""The Markdown files hold no link that leads nowhere, and name no file that is not there."""

import posixpath
import re
import subprocess
from pathlib import Path, PurePosixPath

REPO = Path(__file__).resolve().parents[2]

# Files the docs name that are not in the repository, and what makes them real all the same.
ELSEWHERE = {
    "sw.js": "the build makes it",
}
SOURCE = r"(?:ts|tsx|css|html|py|sh|json|toml|yml|md|txt|xml|svg|png|webp|webmanifest)"


def _git(*args: str, given: str | None = None) -> list[str]:
    done = subprocess.run(["git", *args], cwd=REPO, input=given, capture_output=True, text=True)
    return [line for line in done.stdout.split("\0") if line]


# Asked of git, not of the disk, so that a file only this computer has does not count.
FILES = {
    path
    for path in _git("ls-files", "-z", "--cached", "--others", "--exclude-standard")
    if (REPO / path).exists()
}
FOLDERS = {f"{folder}/" for path in FILES for folder in PurePosixPath(path).parents}
PAGES = {p: (REPO / p).read_text(encoding="utf-8") for p in sorted(FILES) if p.endswith(".md")}


def _without_blocks(text: str) -> str:
    return re.sub(r"^ *```.*?^ *```", "", text, flags=re.M | re.S)


def _links(text: str) -> list[str]:
    """Where links and pictures lead, those to other sites left out."""
    prose = re.sub(r"`[^`]*`", "", _without_blocks(text))
    inline = r"\]\(<?([^)\s>]+)"
    referred = r"^ *\[[^]]+\]: *<?([^\s>]+)"
    html = r"(?:src|href)=[\"']([^\"']+)"
    found = re.findall(f"{inline}|{referred}|{html}", prose, re.M)
    return [link for link in map("".join, found) if not re.match(r"[a-z]+:", link)]


def _anchors(text: str) -> set[str]:
    """The anchors GitHub gives the headings."""
    headings = re.findall(r"^#+ (.+)$", _without_blocks(text), re.M)
    plain = [re.sub(r"\[([^]]*)\]\([^)]*\)", r"\1", h) for h in headings]
    return {re.sub(r"\s", "-", re.sub(r"[^\w\s-]", "", h.strip().lower())) for h in plain}


def _names(text: str) -> list[str]:
    """What stands between backticks and reads as a file, or as a folder of the repository."""
    quoted = [q.removeprefix("./") for q in re.findall(r"`([^`\s]+)`", _without_blocks(text))]
    top = "|".join(sorted({re.escape(f.split("/")[0]) for f in FOLDERS if f != "./"}))
    kinds = rf"[\w.@/-]+\.{SOURCE}(?::\d+)?|(?:{top}|exam-materials)/[\w./-]*"
    return [re.sub(r":\d+$", "", q) for q in quoted if re.fullmatch(kinds, q)]


def _there(name: str) -> bool:
    """A path from the root, or the end of one (`rules.ts`); what git ignores is kept elsewhere."""
    if name in ELSEWHERE or name in FILES or f"{name.rstrip('/')}/" in FOLDERS:
        return True
    if any(path.endswith(f"/{name}") for path in FILES):
        return True
    # With a slash too: a folder that no build has made yet is ignored only as a folder.
    asked = f"{name}\0{name.rstrip('/')}/"
    return bool(_git("check-ignore", "-z", "--no-index", "--stdin", given=asked))


def test_links_anchors_and_names_are_found_in_a_text() -> None:
    text = (
        '# It\'s `new`: a/b\n[a](b.md#c) ![p](p.png) <img src="i.webp"> [w](https://x.test)\n'
        "[t](t.md \"title\") <img src='j.webp'> [r][r]\n\n[r]: r.md\n"
        "`[no](code)`\n```\n# no\n[no](block) `app/no.ts`\n```\n"
        "See `tools/x.py`, `./README.md`, `rules.ts:12`, `app/src/`, `kooli-s`, `u01/<id>.json`."
    )
    assert _links(text) == ["b.md#c", "p.png", "i.webp", "t.md", "j.webp", "r.md"]
    assert _anchors(text) == {"its-new-ab"}
    assert _names(text) == ["tools/x.py", "README.md", "rules.ts", "app/src/"]


def test_a_file_that_is_gone_is_not_there_and_one_kept_out_of_git_is() -> None:
    assert not _there("docs/gone.md")
    assert not _there("gone.ts")
    assert not _there("app/src/gone/")
    assert _there("app/src/srs/rules.ts")
    assert _there("rules.ts")
    assert _there("app/dist/")
    assert _there("app/dist")
    assert _there("exam-materials/harno/")


def test_every_link_in_the_markdown_files_leads_to_a_file_and_to_a_heading_in_it() -> None:
    broken = []
    for page, text in PAGES.items():
        for link in _links(text):
            path, _, anchor = link.partition("#")
            beside = f"{posixpath.dirname(page)}/{path}".lstrip("/")
            name = posixpath.normpath(beside) if path else page
            if name not in FILES and f"{name}/" not in FOLDERS:
                broken.append(f"{page}: {link}")
            elif anchor and anchor not in _anchors(PAGES.get(name, "")):
                broken.append(f"{page}: {link} (no such heading)")
    assert broken == []
    # Otherwise it would look at nothing.
    assert len(_links(PAGES["README.md"])) > 5


def test_every_file_and_folder_the_markdown_files_name_is_there() -> None:
    gone = [f"{page}: {n}" for page, text in PAGES.items() for n in _names(text) if not _there(n)]
    assert gone == []
