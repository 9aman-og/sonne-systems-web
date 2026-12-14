"""Keep the public navigation available in every static document."""
from html import escape
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
ASSETS = "/assets/sonne-home/"
BRAND = ('<a class="brand" href="/" aria-label="Sonne Systems home">'
         '<img src="/assets/SonneSystemsCompanyLogo.svg" alt="" width="39" height="39">'
         '<span>Sonne Systems</span></a>')
SECTIONS = [
    ("Home", "sonne-home/orbit.webp", [("Home", "/")]),
    ("Lyfe", "sonne-home/ridge.webp", [
        ("Overview", "/ventures.html"), ("Open Lyfe", "/lyfe/"), ("Aero", "/focus/"),
        ("Open Aero", "/aero/"), ("Lyfe Connect", "/lyfe/connect.html"), ("Aerodeck", "/aerodeck/")]),
    ("Devices", "devices/zen-watch-open.webp", [
        ("All devices", "/devices/"), ("Glasses", "/devices/glasses/"),
        ("Aero Zen", "/devices/zen/"), ("Earphones", "/devices/earphones/"),
        ("Beanie", "/devices/beanie/"), ("View", "/devices/view/"),
        ("Desk Dock", "/devices/dock/"), ("Development", "/devices/development/")]),
    ("Research", "studio/substrate.webp", [
        ("Overview", "/research.html"), ("Papers", "/papers.html"),
        ("EOS-WM", "/research/eos-wm/"), ("EOS-F1", "/research/eos-f1/"),
        ("Neural interfaces", "/research.html#eeg"), ("Model reuse", "/research.html#reuse")]),
    ("Downloads", "sonne-home/wafer.webp", [
        ("All downloads", "/downloads/"), ("Software", "/downloads/#software"),
        ("Models", "/downloads/#models"), ("Hardware", "/downloads/#hardware")]),
    ("Lyfe Store", "store/prints/perihelion.svg", [
        ("Store", "/store/"), ("Posters", "/store/#posters"),
        ("Devices", "/store/#devices"), ("Merchandise", "/store/#merch")]),
    ("Company", "studio/horizon.webp", [
        ("About Sonne", "/about.html"), ("Directory", "/projects/"),
        ("Contact", "/about.html#contact"), ("Privacy", "/lyfe/privacy.html")]),
]


def links(items):
    return "".join(f'<a href="{escape(url)}">{escape(name)}</a>' for name, url in items)


def render():
    previews, rows = [], []
    for index, (name, file, items) in enumerate(SECTIONS):
        src = "/" + file if file.startswith("store/") else "/assets/" + file
        previews.append(f'<img data-scene="{index}" loading="lazy" src="{src}" alt="">')
        if len(items) == 1:
            rows.append(f'<a data-preview="{index}" href="{items[0][1]}">{name}</a>')
        else:
            rows.append(f'<details name="sections" data-preview="{index}"><summary>{name}</summary>'
                        f'<div class="sub-links">{links(items)}</div></details>')
    primary = links([("Lyfe ecosystem", "/ventures.html"), ("Devices", "/devices/"),
                     ("Research", "/research.html"), ("Downloads", "/downloads/")])
    footer = links([("Directory", "/projects/"), ("Lyfe", "/ventures.html"), ("Devices", "/devices/"),
                    ("Research", "/research.html"), ("Papers", "/papers.html"),
                    ("Downloads", "/downloads/"), ("Lyfe Store", "/store/"), ("Company", "/about.html")])
    header = f"""<header class="site-head">{BRAND}
<nav aria-label="Main">{primary}</nav>
<div class="right"><a href="/about.html">Company</a><button class="menu" type="button" aria-label="Open menu" aria-controls="panel" aria-expanded="false" aria-haspopup="dialog"><i></i><i></i></button></div>
</header>
<dialog id="panel" aria-label="Site menu">
<div class="panel-images" aria-hidden="true">{''.join(previews)}</div>
<div class="panel-content"><div class="panel-head">{BRAND}<button type="button" class="dismiss-menu" aria-label="Close menu" autofocus></button></div>
<nav class="sections" aria-label="Site menu">{chr(10).join(rows)}</nav>
</div></dialog>"""
    bottom = f"""<footer class="site-foot">
<div class="sign">{BRAND}<a href="mailto:aman@sonnesystems.com">aman@sonnesystems.com</a></div>
<nav aria-label="Footer">{footer}</nav>
<div class="foot-end"><span>© 2026 Sonne Systems</span><a href="/about.html#credits">Credits</a><a href="#top">Back to top</a></div>
</footer>"""
    return header, bottom


def main():
    head, foot = render()
    for path in ROOT.rglob("*.html"):
        if any(part in path.parts for part in (".git", "node_modules", "altpsi")):
            continue
        source = path.read_text(encoding="utf8")
        if 'class="site-head"' not in source:
            continue
        adjusted = re.sub(r'<header class="site-head">.*?</dialog>', lambda m: head, source, count=1, flags=re.S)
        adjusted = re.sub(r'<footer class="site-foot">.*?</footer>', lambda m: foot, adjusted, count=1, flags=re.S)
        if adjusted != source:
            path.write_text(adjusted, encoding="utf8", newline="\n")


if __name__ == "__main__":
    main()
