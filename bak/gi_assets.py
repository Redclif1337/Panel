# gi_assets.py — иконки Genshin для интерфейса TABLO
# Раздаёт: иконки оружий (по слагу из JSONов, напр. amos-bow),
# портреты/сплэши персонажей (по слагу, напр. arlecchino).
# Иконки ТИПОВ оружия (5 шт: sword/claymore/polearm/catalyst/bow)
# переехали в assets/img/type-*.png — отдаются статикой, агент не нужен.
# Цепочка источников: диск-кэш → genshin.dev → genshin.jmp.blue
# → Enka (/ui/<ФАЙЛ>.png для UI_*-имен). Первый успех кэшируется.
# Подключение в agent.py:
#   import gi_assets
#   gi_assets.register(app)
import json, os, re, urllib.request

_UA = 'TABLO-agent/1.0'
_GSDEV = 'https://api.genshin.dev'
_JMP = 'https://genshin.jmp.blue'
_ENKA = ['https://enka.network/ui', 'https://enka.moe/ui']

_ROOT = None

def _root():
    global _ROOT
    if _ROOT is not None:
        return _ROOT
    here = os.path.dirname(os.path.abspath(__file__))
    cfg = {}
    try:
        with open(os.path.join(here, 'config.json'), encoding='utf-8') as f:
            cfg = json.load(f)
    except Exception:
        pass
    base = None
    for key in ('cache_dir', 'cache', 'asset_cache', 'assetCache'):
        if cfg.get(key):
            base = cfg[key]
            break
    if not base:
        # assets/data/gi_cache — рядом с enka_cache и остальными данными
        base = os.path.join(os.path.dirname(os.path.dirname(here)),
                            'assets', 'data', 'gi_cache')
    _ROOT = base
    os.makedirs(_ROOT, exist_ok=True)
    return _ROOT

def _http(url, timeout=15):
    req = urllib.request.Request(url, headers={'User-Agent': _UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read(), (r.headers.get('Content-Type') or 'image/png')

def _cached(kind, name):
    root = _root()
    for ext in ('png', 'webp', 'jpg', 'jpeg'):
        p = os.path.join(root, '%s_%s.%s' % (kind, name, ext))
        if os.path.isfile(p):
            with open(p, 'rb') as f:
                return f.read(), ext
    return None, None

def _save(kind, name, data, ct):
    ext = 'png'
    if 'webp' in ct or data[:4] == b'RIFF':
        ext = 'webp'
    elif 'jpeg' in ct or 'jpg' in ct:
        ext = 'jpg'
    with open(os.path.join(_root(), '%s_%s.%s' % (kind, name, ext)), 'wb') as f:
        f.write(data)
    return ext

def _urls(name, kind, icon):
    seg = icon if icon and icon != 'icon' else 'icon'
    coll = {'weapon': 'weapons', 'character': 'characters'}.get(kind, 'characters')
    out = []
    if name.startswith('UI_'):
        for base in _ENKA:
            out.append(base + '/' + name + '.png')
            out.append(base + '/' + name + '.webp')
    else:
        out.append(_GSDEV + '/' + coll + '/' + name + '/' + seg)
        out.append(_JMP + '/' + coll + '/' + name + '/' + seg)
    return out

def _handle(name, kind, icon):
    if not re.fullmatch(r'[A-Za-z0-9_-]{1,80}', name or ''):
        return None, 400, 'text/plain'
    data, ext = _cached(kind, name)
    if data:
        mime = {'png': 'image/png', 'webp': 'image/webp',
                'jpg': 'image/jpeg', 'jpeg': 'image/jpeg'}[ext]
        return data, 200, mime
    for url in _urls(name, kind, icon):
        try:
            data, ct = _http(url)
        except Exception:
            continue
        if data:
            _save(kind, name, data, ct)
            mime = ct.split(';')[0] if ct.startswith('image/') else 'image/png'
            return data, 200, mime
    return None, 404, 'text/plain'

def register(app):
    from flask import Response

    def view():
        from flask import request
        data, code, ct = _handle(
            request.args.get('name', ''),
            request.args.get('kind', 'weapon'),
            request.args.get('icon', 'icon'))
        if data is None:
            return Response('not found' if code == 404 else 'bad name',
                            status=code, mimetype='text/plain')
        return Response(data, status=200, content_type=ct)

    app.add_url_rule('/api/gi/asset', 'gi_asset', view)
