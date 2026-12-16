#!/usr/bin/env python3
"""Keep the no-round-trip homepage styles in sync with their canonical CSS files."""
from pathlib import Path
import argparse, re, sys

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true',help='exit nonzero if the generated styles are out of date')
    args = parser.parse_args()
    site = Path(__file__).resolve().parents[1]/'site'
    page = site/'index.html'
    text = page.read_text(encoding='utf-8')
    result = text
    for name in ('home-v1.css', 'cloud-flight-v4.css', 'xiangshan-feature.css'):
        css = (site/'assets'/name).read_text(encoding='utf-8')
        if '</style' in css.lower() or 'url(' in css.lower():
            raise SystemExit('Unsafe inline CSS or relative URL requires review: '+name)
        target = f'<style data-inline="{name}">'
        if text.count(target)!=1:
            raise SystemExit(f'Expected a single {target}')
        result = re.sub(re.escape(target)+r'.*?</style>', lambda m: target+'\n'+css.rstrip()+'\n</style>',result, flags=re.S)
    if result==text:
        return 0
    if args.check:
        sys.exit('Run python3 tools/sync_home_styles.py to refresh the homepage')
    page.write_text(result,encoding='utf-8')
    return 0

if __name__=='__main__':
    sys.exit(main())
