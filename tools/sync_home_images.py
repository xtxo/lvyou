#!/usr/bin/env python3
"""Sync the built-in homepage image allowlist and transport embedded in HTML."""
from argparse import ArgumentParser
import hashlib,json,re
from pathlib import Path

DIR=Path(__file__).resolve().parents[1]
p=ArgumentParser(description=__doc__)
p.add_argument('--check',action='store_true')
args=p.parse_args()
main=DIR/'site/index.html'
text=main.read_text('utf-8')
paths=['images/earth.webp','images/night.webp','images/clouds.webp']
cover=re.findall(r'<img data-home-source="(assets/[a-z0-9-]+\.webp)" ',text)
assert len(cover)==len(set(cover))==10
manifest={}
for name in paths+cover:
    data=(DIR/'site'/name).read_bytes()
    assert data.startswith(b'RIFF') and data[8:12]==b'WEBP'
    sha=hashlib.sha256(data).hexdigest()
    manifest[name]=[sha[:16]+'-'+name.rsplit('/',1)[-1],len(data)]
script=(DIR/'tools/home-image-transport.js').read_text('utf-8')
assert script.count('__LVYOU_HOME_IMAGE_MANIFEST__')==1 and '</script' not in script.lower()
s=script.replace('__LVYOU_HOME_IMAGE_MANIFEST__',json.dumps(manifest,separators=(',',':')))
pattern=r'(<script data-inline="home-image-transport">).*?(</script>)'
assert len(re.findall(pattern,text,re.S))==1
new=re.sub(pattern,lambda m:m[1]+'\n'+s.rstrip()+'\n'+m[2],text,count=1,flags=re.S)
if new!=text:
    if args.check:raise SystemExit('Run python3 tools/sync_home_images.py')
    main.write_text(new,'utf-8')
for source,(file,bytecount) in manifest.items():
    print(source,file,bytecount)
