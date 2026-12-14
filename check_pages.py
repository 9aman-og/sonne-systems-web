from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit,urljoin
import re,json,subprocess
r=Path(__file__).resolve().parent
pages=[f for f in r.rglob("*.html") if "assets/sonne-home/work.js" in f.read_text()]
miss=[]
class Check(HTMLParser):
    def handle_starttag(self,el,attrs):
        for k,v in attrs:
            if k not in ('src','href','poster','data-paper') or not v: continue
            u=urlsplit(urljoin('/'+str(p.relative_to(r)),v))
            if u.scheme or u.netloc: continue
            file=r/u.path.lstrip('/')
            if file.is_dir(): file=file/'index.html'
            if not file.is_file(): miss.append((str(p),v,'file'))
            elif u.fragment and not u.fragment.startswith('/') and file.suffix=='.html' and f'id="{u.fragment}"' not in file.read_text():
                miss.append((str(p),v,'fragment'))
for p in pages:
    html=p.read_text()
    Check().feed(html)
    assert len(re.findall(r'<h1\b',html))==1,p
    for ld in re.findall('<script type="application/ld[+]json">(.*?)</script>',html):json.loads(ld)
    assert 'Eternal' not in html
    assert 'sonnesystems.com//' not in html
    if p.name=='index.html' and p.parent==r:assert not any(x in html.lower() for x in ('food','water','shelter','mars','rexzen'))
print(len(pages),'complete pages, missing references',miss)
assert not miss
for a in (r/'assets/sonne-home').glob('*.js'):subprocess.run(['node','--check',str(a)],check=True)
for f in (r/'assets/sonne-home').glob('*.css'):
    s=f.read_text()
    assert s.count('{')==s.count('}')
    for url in re.findall(r'url\(([^)]+)\)',s): assert (f.parent/url).exists(),url
for f in (r/'papers').glob('*.enc'): assert f.read_bytes().startswith(b'SSE1')
assert (r/'CNAME').read_text().strip()=='sonnesystems.com'
print("Validated scripts, stylesheets, encrypted envelopes and domain.")
