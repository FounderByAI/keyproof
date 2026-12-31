"""Builds data/layouts.mjs from the keyboard files of Unicode CLDR 43.
python3 tools/build-layouts.py <folder with windows/ and osx/>
"""
import html, json, os, re, sys
KEYS = ['E%02d' % i for i in range(13)] + ['D%02d' % i for i in range(1, 14)] + ['C%02d' % i for i in range(1, 13)] + ['B%02d' % i for i in range(12)]
unescape = lambda t: re.sub(r'\\u\{([0-9A-Fa-f]+)\}', lambda q: chr(int(q[1], 16)), html.unescape(t))
SIDE = re.compile(r'(opt|ctrl|shift|alt)[LR]$')
def fits(combo, state):
    """Does one modifier combination of CLDR, such as cmd+caps?+shift?, cover exactly this state?"""
    need = {SIDE.sub(r'\1', t) for t in combo.split('+') if t and not t.endswith('?')}
    may = need | {SIDE.sub(r'\1', t[:-1]) for t in combo.split('+') if t.endswith('?')}
    return need <= state <= may
def load(path, osx):
    s = open(path, encoding='utf8').read()
    name = html.unescape(re.search(r'<name value="([^"]*)"', s)[1])
    layers = {}
    want = {'base': set(), 'shift': {'shift'}, 'altgr': {'opt'} if osx else {'alt'}}
    if osx: want.update(cmd={'cmd'}, cmdshift={'cmd', 'shift'}, cmdopt={'cmd', 'opt'})
    maps = [((m[1] or '').split() or [''], {i: unescape(t) for i, t in re.findall(r'<map iso="(\w+)" to="([^"]*)"', m[2])})
            for m in re.finditer(r'<keyMap(?: modifiers="([^"]*)")?>(.*?)</keyMap>', s, re.S)]
    for layer, state in want.items():
        for combos, keys in maps:
            if any(fits(c, state) for c in combos): layers[layer] = keys; break
    # Russian on macOS lists the Latin letters for Cmd+Shift only. Cmd alone types the same keys.
    if osx and 'cmd' not in layers and 'cmdshift' in layers: layers['cmd'] = {k: c.lower() if c.isalpha() else layers['base'].get(k, '') for k, c in layers['cmdshift'].items()}
    layers.pop('cmdshift', None)
    # The same character can be typed plainly on one key and be a dead key under Option, as on the US keyboard.
    plain = set(layers.get('altgr', {}).values()) if osx else set()
    dead = {unescape(t)[0] for t in re.findall(r'<transform from="([^"]*)"', s)} - set(',-"\'')
    out = {'id': os.path.basename(path)[:-4].replace('-t-k0-windows', '').replace('-t-k0-osx', ''), 'name': name}
    for layer, keys in layers.items():
        # A dead key waits for the next letter. It is marked with a leading tab.
        out[layer] = [('\t' if keys.get(k) in dead and not (layer != 'altgr' and keys.get(k) in plain) else '') + keys.get(k, '') for k in KEYS]
        while out[layer] and not out[layer][-1]: out[layer].pop()
    return out
def selected(root, platform):
    """Keep the same 47 layouts and public IDs when given a full CLDR checkout."""
    locales = 'ar fr-CA cs da fr de el he hu it nb pl pt-PT pt ru es sv de-CH tr en uk en-GB en-dvorak'.split()
    if platform == 'windows':
        locales.append('es-419')
    for locale in locales:
        filename = f'{locale}-t-k0-{platform}.xml'
        if locale == 'en-dvorak':
            filename = f'en-t-k0-{platform}-dvorak.xml'
        if (platform, locale) == ('windows', 'pl'):
            filename = 'pl-t-k0-windows-extended.xml'  # Polish (Programmers), not Polish (214)
        layout = load(os.path.join(root, platform, filename), platform == 'osx')
        layout['id'] = locale
        yield layout

root = sys.argv[1]
data = {o: sorted(selected(root, o), key=lambda x: x['name']) for o in ('windows', 'osx')}
data['mac'] = data.pop('osx')
with open(os.path.join(os.path.dirname(__file__), '../data/layouts.mjs'), 'w', encoding='utf8') as f:
    f.write('// Built by tools/build-layouts.py from Unicode CLDR 43. See UNICODE-LICENSE.txt.\nexport const keys=' + json.dumps(KEYS) + ';\nexport const layouts={\n')
    for o, ls in data.items():
        f.write(o + ':[\n' + ',\n'.join(json.dumps(l, ensure_ascii=False, separators=(',', ':')) for l in ls) + '\n],\n')
    f.write('};\n')
print({o: [l['name'] for l in ls] for o, ls in data.items()})
