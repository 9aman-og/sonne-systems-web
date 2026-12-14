"""Validate public metadata, protected archives and the EOS-WM release offline."""
from base64 import b64decode
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import PurePosixPath
import re
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree as ET
from zipfile import ZipFile


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.ids, self.links, self.canonical, self.protected = set(), [], [], set()
        self.meta = {}
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical.append(a.get("href"))
        if tag == "meta":
            self.meta[a.get("property") or a.get("name")] = a.get("content", "")
        for attr in ("src", "href", "poster", "data-film", "data-paper"):
            if a.get(attr):
                self.links.append(a[attr])
        if a.get("data-paper"):
            self.protected.add(a["data-paper"])


def validate(root):
    errors, pages = [], {}
    origin = "https://sonnesystems.com"
    robots = RobotFileParser()
    robots.parse((root / "robots.txt").read_text().splitlines())
    urls = ET.parse(root / "sitemap.xml").findall(".//{*}url")
    for node in urls:
        url = node.findtext("{*}loc")
        path = urlsplit(url).path
        file = root / path.lstrip("/")
        if path.endswith("/"):
            file /= "index.html"
        if path in pages or not robots.can_fetch("*", url):
            errors.append(f"indexing: duplicate or blocked page {path}")
        source = file.read_text(encoding="utf8")
        page = pages[path] = Page(source)
        if page.canonical != [url] or page.meta.get("og:url") != url:
            errors.append(f"indexing: mismatched canonical or social URL for {path}")
        if "noindex" in page.meta.get("robots", "") or not page.meta.get("description"):
            errors.append(f"indexing: check robots and description for {path}")
        if re.search(r"rexzen|rex-wm|2πarc|small studio", source, re.I):
            errors.append(f"branding: retired name in {path}")
        schema = re.findall(r'<script type="application/ld\+json">(.*?)</script>', source, re.S)
        if not any(j.get("url") == url for obj in schema for j in json.loads(obj)["@graph"]):
            errors.append(f"indexing: missing graph for {path}")
        page.links.extend(image.text for image in node.findall("{*}image/{*}loc"))
    # Connect uses fragment routes rendered by network.js.
    pages["/lyfe/connect.html"].ids.update({"explore", "following", "films", "saved", "profile"})
    for path, page in pages.items():
        for link in page.links:
            u = urlsplit(urljoin(origin + path, link))
            if u.netloc != "sonnesystems.com":
                continue
            local = root / u.path.lstrip("/")
            if not local.exists():
                errors.append(f"link: {path} references missing {link}")
            elif u.path in pages and u.fragment and u.fragment not in pages[u.path].ids:
                errors.append(f"link: {path} references missing anchor {link}")

    archive = pages["/papers.html"].protected
    files = {"/" + p.relative_to(root).as_posix() for p in (root / "papers").rglob("*")
             if p.is_file() and p.name.endswith((".enc", ".encrypted.json"))}
    if archive != files or len(archive) < 19:
        errors.append("papers: check protected file inventory and archive links")
    for entry in files:
        if entry.endswith(".json"):
            obj = json.loads((root / entry[1:]).read_text(encoding="utf8"))
            if (obj["algorithm"] != "AES-256-GCM" or obj["kdf"] != "PBKDF2-SHA256"
                    or not entry.endswith("/" + obj["id"] + ".encrypted.json")
                    or len(b64decode(obj["iv"], validate=True)) != 12
                    or len(b64decode(obj["ciphertext"], validate=True)) < 17):
                errors.append(f"papers: invalid encrypted metadata for {entry}")

    release = root / "releases/eos-wm"
    with ZipFile(release / "eos-wm-0.1.0.zip") as z:
        names = z.namelist()
        prefix = names[0].split("/")[0] + "/"
        if len(names) != len(set(names)) or any(
            not n.startswith(prefix) or ".." in PurePosixPath(n).parts or "\\" in n
            for n in names
        ):
            errors.append("release: invalid archive paths")
        checks = (release / "SHA256SUMS.txt").read_bytes()
        if z.read(prefix + "SHA256SUMS").splitlines() != checks.splitlines():
            errors.append("release: checksum files disagree")
        for line in checks.decode().splitlines():
            digest, name = line.split("  ", 1)
            if sha256(z.read(prefix + name)).hexdigest() != digest:
                errors.append(f"release: incorrect checksum for {name}")
    return errors
