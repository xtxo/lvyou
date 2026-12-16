#!/usr/bin/env python3
"""Render the small, same-art Earth that the HTML can paint before WebGL.
Requires Pillow with WebP support. Run with --check to validate generated markup.
"""
from argparse import ArgumentParser
import base64
from io import BytesIO
import math
from pathlib import Path
import re
from PIL import Image

SIZE = 148
INLINE_MAX = 2650
ROOT = Path(__file__).resolve().parents[1]
def smooth(a,b,x):
    q=min(1,max(0,(x-a)/(b-a)))
    return q*q*(3-2*q)

def encoded():
    texture=Image.open(ROOT/"site/images/earth.webp").convert("RGB")
    tw,th=texture.size
    atlas=texture.load()
    globe=Image.new("RGB",(SIZE,SIZE),(8,25,52))
    result=globe.load()
    sin,cos,atan2,asin=math.sin,math.cos,math.atan2,math.asin
    lat,lon=math.radians(16.8),math.radians(109)
    sl,cl=sin(lat),cos(lat)
    norm=math.sqrt(.65**2+.57**2+.085**2)
    for j in range(SIZE):
        y=1-(2*j+1)/SIZE
        for i in range(SIZE):
            x=(2*i+1)/SIZE-1
            rr=x*x+y*y
            if rr>1:
                continue
            z=math.sqrt(1-rr)
            u=(.5+(atan2(x,z*cl-y*sl)+lon)/(math.pi*2))%1
            v=.5-asin(max(-1,min(1,y*cl+z*sl)))/math.pi
            d=tuple(v/255 for v in atlas[int(u*tw),min(th-1,int(v*th))])
            sun=(-.65*x+.57*y+.085*z)/norm
            light=smooth(-.24,.38,sun)
            sea=smooth(.01,.12,d[2]-d[1])*.82
            rim=1-z;halo=.5+.5*light
            colors=[]
            for n in range(3):
                morning=(d[n]*(.9,1.,1.11)[n]*(1-sea)+(.025,.18,.43)[n]*sea)*(.56+max(0,sun)*.64)
                night=(.007,.028,.125)[n]+d[n]*(.08,.16,.24)[n]
                val=night*(1-light)+morning*light+halo*((.10,.47,1.19)[n]*rim**2.9+(.76,1.13,1.26)[n]*rim**13)
                colors.append(round(max(0,min(1,val))*255))
            result[i,j]=tuple(colors)
    buf=BytesIO()
    globe.save(buf,"WEBP",quality=56,method=6)
    return buf.getvalue()

def main():
    p=ArgumentParser(description=__doc__)
    p.add_argument("--check",action="store_true")
    a=p.parse_args()
    binary=encoded()
    if len(binary)>INLINE_MAX:raise SystemExit(f"Budget exceeded: {len(binary)} > {INLINE_MAX}")
    fn=ROOT/"site/index.html"
    old=fn.read_text("utf-8")
    pattern=r'(?<=class="globe-poster" src="data:image/webp;base64,)[A-Za-z0-9+/=]*'
    new,n=re.subn(pattern,base64.b64encode(binary).decode("ascii"),old)
    if n!=1:raise SystemExit("Expected exactly one globe poster slot")
    if new!=old:
        if a.check:raise SystemExit("Poster is not current: run python3 tools/first_globe_poster.py")
        fn.write_text(new,"utf-8")
    print(f"{SIZE}x{SIZE} day poster: {len(binary)} bytes (inline, no request)")

if __name__=="__main__":
    main()
