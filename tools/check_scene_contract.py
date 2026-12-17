#!/usr/bin/env python3
"""Offline scene admission gate. Read source as data; never import or run a proposed scene."""
import argparse
import json
import re
import sys
from collections import Counter
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
REG = 'site/scene-spec/registry.json'
WORKER = 'services/lvyou-visits/worker.mjs'
ASSETS = 'site/assets/'
PASSPORT = ASSETS + 'travel-passport.js'
PAGES = {'world': 'guide.js', 'song': 'path.js', 'era': 'scene-loader.js'}
OTHER = {'index.html', 'image-pilot/index.html', 'scene-spec/index.html', 'submit/index.html'}


class ContractError(ValueError):
    pass


def need(ok, message):
    if not ok:
        raise ContractError(message)


def exact(items, expected, name):
    counts = Counter(iter(items))
    need(all(v == 1 for v in counts.values()), name + ': duplicate ID')
    need(counts.keys() == set(expected), name + ': missing/unknown IDs ' + str(sorted(counts.keys() ^ set(expected))))


def unique(pairs):
    need(len(dict(pairs)) == len(pairs), 'duplicate JSON/JS key')
    return dict(pairs)


def registry(text):
    src = json.loads(text, object_pairs_hook=unique)
    rows = src['stations']
    need(src['version'] == 2 and isinstance(rows, list), 'registry version or stations')
    stations = {r['id']: r for r in rows}
    need(len(stations) == len(rows), 'duplicate sceneId')
    need(len({r['entry'] for r in rows}) == len(rows), 'duplicate entry')
    for key, row in stations.items():
        need(2 <= len(key) <= 48 and re.fullmatch('[a-z][a-z0-9]*(?:-[a-z0-9]+)*', key), 'invalid sceneId')
        kind = row['kind']
        route = {'scene': '/song/', 'base': '/world/', 'era': '/era/?site=' + key,
                 'portal': '/world/?site=' + key}
        need(kind in route and row['entry'] == route[kind], 'invalid route for ' + key)
        need((key == 'base') == (kind == 'base') and (key == 'song') == (kind == 'scene'), 'wrong shell owner')
        need(('external' in row) == (kind == 'portal') and ('file' in row) == (kind == 'era'), 'mixed ownership')
        if kind == 'portal':
            dest = urlsplit(row['external'])
            need(dest.scheme == 'https' and dest.hostname and not dest.username and not dest.password
                 and dest.hostname not in ('lvyou.app', 'www.lvyou.app'), 'not a third-party HTTPS portal')
        if kind == 'era':
            need(re.fullmatch('[a-z][a-z0-9-]*[.]js', row['file']), 'scene module must be a local basename')
    need({'base', 'song'} <= stations.keys(), 'missing base/song')
    need(not stations.keys() & set(src['landmarks']), 'landmarks cannot issue station stamps')
    exact(src['landmarks'], {'post', 'tide', 'echo'}, 'landmarks')
    return stations


# Only parse literal lists/dicts in named registries. If they become computed
# expressions, update this parser deliberately; never evaluate JavaScript here.
TOKEN = re.compile(r"""//[^\n]*|/\*.*?\*/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|[\w$]+|\S""", re.S)


def tokens(text):
    return [t for t in TOKEN.findall(text) if not t.startswith(('//', '/*'))]


def literal(text, name):
    ts = tokens(text)
    start = next((i+3 for i, v in enumerate(ts) if v == 'const' and ts[i+1:i+3] == [name, '=']), None)
    need(start is not None, 'missing registry ' + name)
    if ts[start:start+4] == ['Object', '.', 'freeze', '(']:
        start += 4
    stream = iter(ts[start:])

    def parse(token):
        if token not in ('[', '{'):
            need(token[0] in '"\'' or token in ('true', 'false'), 'expected literal in ' + name)
            return token[1:-1] if token[0] in '"\'' else token == 'true'
        result = []
        end = ']' if token == '[' else '}'
        key = next(stream)
        while key != end:
            if token == '{':
                need(next(stream) == ':', 'expected literal property in ' + name)
                result.append((key.strip('"\''), parse(next(stream))))
            else:
                result.append(parse(key))
            key = next(stream)
            if key != end:
                need(key == ',', 'expected comma in ' + name)
                key = next(stream)
        return unique(result) if token == '{' else result

    return parse(next(stream))


def code(text):
    # Keep literal delimiters for module URLs; ignore comments and template bodies.
    source = ''.join("'" + t[1:-1] + "'" if t[0] in "'\"`" and re.fullmatch(r'[\w./?:= -]*', t[1:-1])
                     else "''" if t[0] in "'\"`" else t for t in tokens(text))
    return re.sub(r"([.]js)[?]v=[a-zA-Z0-9_.-]+'", r"\1'", source)


class Page(HTMLParser):
    void = set('area base br col embed hr img input link meta param source track wbr'.split())

    def __init__(self, text):
        super().__init__()
        self.nodes, self.stack, self.all_nodes = [], [], []
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, attrs):
        need(len(self.stack) < 100, 'HTML nesting limit')
        a = dict(attrs)
        if any(k.startswith('data-lv-') or k == 'data-place' for k in a):
            need(len(a) == len(attrs), 'duplicate HTML attribute')
        hidden = (self.stack and self.stack[-1]['off']) or tag in ('template', 'noscript', 'dialog') or (
            'hidden' in a or 'inert' in a or a.get('aria-hidden') == 'true'
            or re.search(r'display\s*:\s*none|visibility\s*:\s*hidden', a.get('style', ''), re.I))
        node = dict(tag=tag, a=a, off=bool(hidden), text='', parents=list(self.stack))
        self.all_nodes.append(node)
        if not hidden:
            self.nodes.append(node)
        if tag not in self.void:
            self.stack.append(node)

    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1, -1, -1):
            if self.stack[i]['tag'] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        if self.stack and not self.stack[-1]['off']:
            for node in self.stack:
                node['text'] += data

    def one(self, attr, tag, where=None):
        found = [n for n in self.nodes if attr in n['a']]
        need(len(found) == 1 and found[0]['tag'] == tag, attr + ': missing, hidden, duplicate or wrong tag')
        n = found[0]
        need(not where or any(p is where for p in n['parents']), attr + ': must be in the shared header')
        need('disabled' not in n['a'] and n['a'].get('aria-disabled') != 'true', attr + ': disabled')
        return n


def local(folder, href):
    need(href and not re.search(r'[\\\s#]', href) and not href.startswith('//')
         and not urlsplit(href).scheme, 'expected a local link: ' + str(href))
    return urljoin('/' + folder + '/' if folder else '/', href)


def shell(read, folder):
    page = Page(read('site/' + folder + '/index.html'))
    header = page.one('data-lv-route', 'header')
    need(header['a']['data-lv-route'] == folder, 'wrong scene shell')
    need(not any(n['tag'] in ('base', 'iframe', 'embed', 'object') for n in page.all_nodes), 'unexpected base / embedded content')
    brand = page.one('data-lv-brand', 'a', header)
    need('网上旅游' in brand['text'] and any(n['tag'] == 'img' and any(p is brand for p in n['parents'])
         and local(folder, n['a'].get('src')) == '/assets/mark.svg' for n in page.nodes), 'missing official mark or 网上旅游')
    need(any(n['tag'] == 'small' and n['text'].strip() == 'LVYOU.APP'
             and any(p is brand for p in n['parents']) for n in page.nodes),
         folder + ': missing visible LVYOU.APP wordmark')
    # The slot itself starts hidden until a number is issued. An off-screen
    # template, modal, inert block or the world external portal's slot is
    # not a substitute for the actual HUD of a hosted scene.
    def active_slot(n):
        a, parents = n['a'], n['parents']
        if n['tag'] != 'p' or a.get('data-lv-number') != 'active' or not parents:
            return False
        if any(p['off'] for p in parents) or 'inert' in a or a.get('aria-hidden') == 'true':
            return False
        if 'style' in a:
            return False
        parent = parents[-1]
        if folder == 'song':
            return parent['tag'] == 'main' and a.get('id') == 'song-pass-number'
        return parent['a'].get('id') == ('arrival' if folder == 'world' else 'tag')

    need(sum(active_slot(n) for n in page.all_nodes) == 1, folder + ': missing or misplaced active passport slot')
    for attr, label, path in [('data-lv-home', '首页', '/'), ('data-lv-base', '基地', '/world/')]:
        if folder == 'world' and label == '基地':
            mark = page.one(attr, 'span')
            need(mark['a'].get('aria-current') == 'page' and label in mark['text'], 'base: current state')
            continue
        link = page.one(attr, 'a', header)
        a = link['a']
        need(any(p['tag'] == 'nav' for p in link['parents']) and label in link['text']
             and label in a.get('aria-label', link['text']) and a.get('target', '_self') == '_self'
             and 'download' not in a and 'onclick' not in a, attr + ': independent navigation link')
        suffix = '?return=' + ('time' if folder == 'era' else 'song')
        allowed = {path, path + '?flight=cloud'}
        if label == '基地':
            allowed |= {path + suffix, path + suffix + '&flight=cloud'}
        need(local(folder, a.get('href')) in allowed, attr + ': wrong destination')
    for action in (['journal', 'studio'] if folder == 'world' else ['passport']):
        page.one('data-lv-' + action, 'button', header)
    styles = [local(folder, n['a']['href']).split('?')[0] for n in page.nodes
              if n['tag'] == 'link' and n['a'].get('rel') == 'stylesheet']
    need('/assets/traveler-nav.css' in styles, 'shared navigation style')
    scripts = [local(folder, n['a']['src']).split('?')[0] for n in page.nodes if n['tag'] == 'script'
               and 'src' in n['a'] and 'defer' in n['a'] and n['a'].get('type', '') in ('', 'text/javascript')]
    for src in ['/assets/travel-passport.js', '/' + folder + '/' + PAGES[folder]]:
        need(scripts.count(src) == 1, folder + ': missing or duplicate script ' + src)
    if folder == 'era':
        need('/assets/time-stops.js' in scripts, 'missing time-stops')
    return page


def check(read, stable=None):
    stations = registry(read(REG))
    if stable:
        for key, prev in registry(stable).items():
            need(key in stations and all(stations[key][f] == prev[f] for f in ('kind', 'entry')),
                 'retired/renamed/reassigned ID ' + key)
    eras = {k: r['file'] for k, r in stations.items() if r['kind'] == 'era'}
    exact(literal(read(WORKER), 'SCENES'), stations, 'worker')
    exact(literal(read(PASSPORT), 'labels'), stations, 'passport')
    exact(literal(read(PASSPORT), 'era'), eras, 'passport era')
    exact(literal(read(PASSPORT), 'landmarkLabels'), ['post', 'tide', 'echo'], 'collectibles')
    sites = literal(read(ASSETS + 'time-stops.js'), 'sites')
    exact([s['id'] for s in sites], eras, 'time-stops')
    for s in sites:
        need(s['file'] == eras[s['id']] and s['fallback'], s['id'] + ': module or fallback')
        need('exportfunctionbuild(' in code(read('site/era/' + s['file'])), s['id'] + ': missing scene builder')
    home = Page(read('site/index.html'))
    cards = [n['a'] for n in home.nodes if n['tag'] == 'a' and 'data-place' in n['a']]
    exact([a['data-place'] for a in cards], stations.keys() - {'base'}, 'home')
    for a in cards:
        need(local('', a['href']) == stations[a['data-place']]['entry'], 'card/sceneId mismatch')
    guide = literal(read('site/world/guide.js'), 'places')
    exact(guide, stations.keys() - {'base'}, 'base')
    for k, p in guide.items():
        if stations[k]['kind'] == 'portal':
            need(p.get('url') == stations[k]['external'] and not p.get('local'), 'portal destination ' + k)
        elif k == 'song':
            need(p.get('local') and local('world', p['url']) == '/song/?flight=cloud', 'song route')
        else:
            need('url' not in p, 'unexpected custom route ' + k)
    for file in ('mark.svg', 'traveler-nav.css'):
        need(read(ASSETS + file).strip(), 'missing ' + file)
    for folder in PAGES:
        page = shell(read, folder)
        if folder == 'world':
            scene_buttons = [n['a']['data-site'] for n in page.nodes if n['tag'] == 'button' and 'data-site' in n['a']]
            exact(scene_buttons, [k for k, r in stations.items() if r['kind'] == 'portal'], 'base portal buttons')
            direct = [n for n in page.all_nodes if n['a'].get('id') == 'launch']
            need(len(direct) == 1 and direct[0]['tag'] == 'a', 'missing direct launch control')
            exits = [n['a'] for n in page.all_nodes if n['a'].get('id') == 'go' and n['tag'] == 'a']
            need(len(exits) == 1 and exits[0].get('target') == '_blank' and
                 {'noopener', 'noreferrer'} <= set(exits[0].get('rel', '').split()), 'unsafe external exit')
    hooks = {
        ASSETS + 'community-works.js': ["u.protocol==='https:'", "a.rel='noopener noreferrer'", "a.target='_blank'", 'textContent:value'],
        PASSPORT: ['window.lvPassport=Object.freeze({arrive,', 'observer.disconnect();arrive(scene)', '.includes(epoch)'],
        ASSETS + 'traveler-avatar.js': ["from'./traveler-model.js'", 'createFigure(T,world,id)', 'exportfunctioncreateTraveler('],
        ASSETS + 'traveler-model.js': ['createFigure(', 'loadLook(', 'saveLook('],
        ASSETS + 'traveler-studio.js': ['openStudio('],
        ASSETS + 'traveler-journal.js': ['openJournal(', 'lvPassport', 'landmarks'],
        'site/era/scene-loader.js': ["import('../assets/traveler-avatar.js'", 'createTraveler(T,world,{id:info.id})',
                                     'traveler.walk(', 'traveler.frame(', 'document.body.dataset.era=info.id'],
        'site/song/path.js': ["import('../assets/traveler-avatar.js'", "createFigure(T,scene,'song')", 'createStride('],
        'site/world/guide.js': ["import('./harbor-world.js'", "import('../assets/traveler-studio.js'",
                                "import('../assets/traveler-journal.js'", 'onArrive:reached', 'lvPassport?.arrive(id)',
                                "launch.rel='noopener noreferrer'", "launch.target='_blank'"],
        'site/world/harbor-world.js': ["from'../assets/traveler-avatar.js'", "createFigure(T,scene,'base')",
                                       "onArrive?.(initial||'base')", 'lvPassport?.discover(']
    }
    for file, signatures in hooks.items():
        source = code(read(file))
        for part in signatures:
            need(part in source, file + ': missing active hook ' + part)
    return len(eras)


def self_test(read):
    # The real tree is the positive fixture. Mutate just one obligation each
    # time in memory; a missing mutation is a stale test, not a success.
    song, era, world = ['site/' + f + '/index.html' for f in ('song', 'era', 'world')]
    cases = [
        (song, 'data-lv-brand', 'data-removed-brand', 'data-lv-brand'),
        (song, '<small>LVYOU.APP</small>', '', 'wordmark'),
        (song, 'data-lv-number="active"', '', 'active passport slot'),
        (world, 'data-lv-number="active"', 'data-lv-number="other"', 'active passport slot'),
        (era, '<p data-lv-number="active" hidden></p>',
              '<template><p data-lv-number="active" hidden></p></template>', 'active passport slot'),
        (era, 'assets/mark.svg" alt=', 'assets/other.svg" alt=', 'official mark'),
        (song, 'data-lv-base', 'data-missing', 'data-lv-base'),
        (era, 'data-lv-home', 'hidden data-lv-home', 'data-lv-home'),
        (era, 'data-lv-home href="../"', 'data-lv-home href="../world/"', 'wrong destination'),
        (song, 'data-lv-base href="../world/', 'data-lv-base href="https://example.org/', 'local link'),
        (world, 'data-lv-base aria-current="page"', 'data-lv-base', 'current state'),
        (world, 'data-lv-journal', 'data-removed-journal', 'data-lv-journal'),
        (world, 'id="go" class="cta" rel="noopener noreferrer"', 'id="go"', 'unsafe external exit'),
        (world, 'data-site="nanning"', 'data-site="xian"', 'base portal buttons'),
        (era, 'traveler-nav.css', 'other-nav.css', 'navigation style'),
        (world, 'data-lv-studio', 'data-removed-studio', 'data-lv-studio'),
        (song, 'travel-passport.js', 'not-passport.js', 'travel-passport.js'),
        ('site/era/scene-loader.js', 'createTraveler(T,world,', '/*createTraveler(T,world,*/mock(T,world,', 'createTraveler'),
        ('site/song/path.js', '../assets/traveler-avatar.js', '../assets/other.js', 'traveler-avatar'),
        ('site/world/guide.js', 'lvPassport?.arrive(id)', 'noRecord(id)', 'arrive'),
        ('site/index.html', 'data-place="xian"', 'data-place="new-port"', 'unknown IDs'),
        (WORKER, "'xian'", "'new-port'", 'unknown IDs'),
        (WORKER, "'xian'", "'xian','xian'", 'duplicate ID'),
        (PASSPORT, "xian:", "missing:", 'unknown IDs'),
        (ASSETS + 'time-stops.js', "id:'garden'", "id:'xian'", 'duplicate ID'),
        (REG, '"id":"future"', '"id":"future--"', 'invalid sceneId'),
        (REG, '"id":"xian"', '"id":"garden"', 'duplicate sceneId'),
        (REG, 'https://nanningol.com/', 'https://example.com/', 'portal destination')
    ]
    for path, old, new, expected in cases:
        before = read(path)
        need(old in before, 'fixture missing in ' + path + ': ' + old)
        after = before.replace(old, new, 1)
        try:
            check(lambda f: after if f == path else read(f))
        except ContractError as err:
            need(expected in str(err), 'unexpected rejection ' + old + ': ' + str(err))
        else:
            raise ContractError('bad fixture accepted: ' + old)
    stable = json.loads(read(REG))
    stable['stations'].append({'id':'old-town','kind':'era','entry':'/era/?site=old-town','file':'old.js'})
    try:
        check(read, json.dumps(stable))
    except ContractError as err:
        need('retired/renamed/reassigned' in str(err), str(err))
    else:
        raise ContractError('retired ID accepted')
    return len(cases) + 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--stable', type=Path, help='previous trusted registry to enforce immutable station IDs')
    parser.add_argument('--self-test', action='store_true')
    args = parser.parse_args()
    root = args.root.resolve()

    @lru_cache(None)
    def read(file):
        path = root / file
        need(path.resolve() == path and path.is_relative_to(root) and path.is_file()
             and path.stat().st_size <= 2_000_000, 'missing/oversize/non-regular file: ' + file)
        return path.read_text(encoding='utf-8')

    try:
        pages = {p.relative_to(root / 'site').as_posix() for p in (root / 'site').rglob('*')
                 if p.suffix.lower() in ('.html', '.htm')}
        exact(pages, OTHER | {f + '/index.html' for f in PAGES}, 'HTML routes (declare new shells explicitly)')
        count = check(read, args.stable.read_text(encoding='utf-8') if args.stable else None)
        tests = self_test(read) if args.self_test else 0
    except (ValueError, TypeError, AttributeError, OSError, LookupError, StopIteration, RecursionError) as error:
        sys.exit('SCENE CONTRACT FAILED: ' + str(error))
    print(f'OK: base + song + {count} era scenes; dual navigation, avatar, passport, portal boundaries; {tests} rejection fixtures')


if __name__ == '__main__':
    main()
