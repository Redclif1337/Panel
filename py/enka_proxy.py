# enka_proxy.py — прокси Enka.Network с дисковым кэшем для TABLO agent v6.0
# Профиль UID — сырой JSON Enka. Справочники — из репозитория EnkaNetwork/API-docs:
# локаль — store/loc.json (единый файл всех языков, фронт разворачивает {ru:{...}}),
# дампы персонажей — store/gi/<файл>.json (gi = Genshin Impact).
# Сборки — сохранённые билды аккаунта Enka (профиль на сайте, НЕ UID игры),
# двухшаговый запрос: /api/profile/<handle>/hoyos/ → /hoyos/<hash>/builds/.
import json, os, re, time, urllib.request, urllib.error, urllib.parse

def _find_root():
    """Корень проекта: ближайшая папка выше, где есть assets/."""
    d = os.path.dirname(os.path.abspath(__file__))
    for _ in range(4):
        if os.path.isdir(os.path.join(d, "assets")):
            return d
        parent = os.path.dirname(d)
        if parent == d:
            break
        d = parent
    return os.path.dirname(d)

DATA_DIR = os.path.join(_find_root(), "assets", "data")

CACHE = os.path.join(DATA_DIR, "enka_cache")
PROFILE_TTL = 300          # профиль игрока: 5 минут
DUMP_TTL = 86400           # справочники: сутки
ASSET_TTL = 86400 * 30     # иконки: месяц

ENKA = "https://enka.network"
REPO = "EnkaNetwork/API-docs"
GH_BRANCHES = ("master", "main")

class EnkaError(Exception):
    def __init__(self, msg, code=502):
        super().__init__(msg)
        self.code = code

def _path(*parts):
    p = os.path.join(CACHE, *parts)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    return p

def _cached(name, ttl):
    p = _path(name)
    if not os.path.isfile(p):
        return None
    if time.time() - os.path.getmtime(p) > ttl:
        try: os.remove(p)
        except OSError: pass
        return None
    return p

def _get(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": "TABLO-agent/6.0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        if e.code == 424:
            raise EnkaError("Витрина закрыта: в игре включи «Показывать детали персонажей» в профиле", code=404)
        if e.code == 404:
            raise EnkaError("Не найдено на сервере (HTTP 404): %s" % url, code=404)
        raise EnkaError("HTTP %s: %s" % (e.code, url), code=502)
    except Exception as e:
        raise EnkaError("Сеть недоступна: %s" % e)

def _get_json(url, headers=None, timeout=30):
    """То же _get, но с возможностью передать заголовки (нужен для ключа Enka)."""
    hdrs = {"User-Agent": "TABLO-agent/6.0"}
    if headers:
        hdrs.update(headers)
    req = urllib.request.Request(url, headers=hdrs)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise EnkaError("Не найдено на сервере (HTTP 404): %s" % url, code=404)
        raise EnkaError("HTTP %s: %s" % (e.code, url), code=502)
    except Exception as e:
        raise EnkaError("Сеть недоступна: %s" % e)

def _gh(store_path, timeout=60):
    """Качаем файл из репозитория, пробуя обе ветки."""
    last = None
    for br in GH_BRANCHES:
        try:
            return _get("https://raw.githubusercontent.com/%s/%s/%s"
                        % (REPO, br, store_path), timeout)
        except EnkaError as e:
            last = e
    raise last or EnkaError("GitHub недоступен")

def _gh_dir(store_dir):
    """Список файлов каталога через GitHub API (обе ветки); None если нет."""
    for br in GH_BRANCHES:
        try:
            raw = _get("https://api.github.com/repos/%s/contents/%s?ref=%s"
                       % (REPO, store_dir, br), timeout=30)
            return json.loads(raw.decode("utf-8"))
        except Exception:
            continue
    return None

def profile(uid, refresh=False):
    if not re.fullmatch(r"\d{6,12}", uid or ""):
        raise EnkaError("UID выглядит неправильно", code=400)
    name = "profile_%s.json" % uid
    hit = None if refresh else _cached(name, PROFILE_TTL)
    if hit is None:
        raw = _get(ENKA + "/api/uid/%s/" % uid)
        try:
            json.loads(raw.decode("utf-8"))
        except Exception:
            raise EnkaError("Enka вернула не-JSON — проверь UID и сеть", code=502)
        with open(_path(name), "wb") as f:
            f.write(raw)
        hit = _cached(name, PROFILE_TTL)
    with open(hit, encoding="utf-8") as f:
        return json.load(f)

def loc():
    """Единый лок-файл всех языков: store/loc.json. Отдаём целиком —
    фронт сам разворачивает нужный язык ({ru:{хеш:строка}})."""
    name = "loc_all.json"
    hit = _cached(name, DUMP_TTL)
    if hit is None:
        raw = _gh("store/loc.json", timeout=60)
        with open(_path(name), "wb") as f:
            f.write(raw)
        hit = _cached(name, DUMP_TTL)
    with open(hit, encoding="utf-8") as f:
        return json.load(f)

def dump(fname):
    """Дампы Genshin Impact: store/gi/<имя>.json (avatars.json и др.).
    Если прямого файла нет — ищем по каталогу как страховку."""
    fname = (fname or "avatars").lower()
    name = "dump_%s.json" % fname
    hit = _cached(name, DUMP_TTL)
    if hit is not None:
        with open(hit, encoding="utf-8") as f:
            return json.load(f)
    target = None
    listing = _gh_dir("store/gi")
    if listing:
        for it in listing:
            n = (it.get("name") or "").lower()
            if n == "%s.json" % fname or n.startswith(fname) and n.endswith(".json"):
                target = it.get("path")
                break
    if not target:
        target = "store/gi/%s.json" % fname
    raw = _gh(target, timeout=180)
    with open(_path(name), "wb") as f:
        f.write(raw)
    hit = _cached(name, DUMP_TTL)
    with open(hit, encoding="utf-8") as f:
        return json.load(f)

def asset(rel):
    """Иконка из https://enka.network/ui/<rel>; возвращает локальный путь."""
    rel = (rel or "").replace("\\", "/").strip("/")
    if ".." in rel or not re.fullmatch(r"[\w./-]+", rel):
        raise EnkaError("плохой путь ассета", code=400)
    name = "img_" + rel.replace("/", "_")
    hit = _cached(name, ASSET_TTL)
    if hit is None:
        raw = _get(ENKA + "/ui/" + rel, timeout=60)
        with open(_path(name), "wb") as f:
            f.write(raw)
        hit = _cached(name, ASSET_TTL)
    return hit

BUILDS_TTL = 300  # сборки: 5 минут (меняются только вручную в редакторе Enka)

def builds(refresh=False, uid=None):
    """Сохранённые сборки аккаунта Enka (профиль на сайте, НЕ UID игры).
    Правильные эндпоинты (домен enka.network):
      GET /api/profile/<username>/hoyos/               — список игровых аккаунтов
      GET /api/profile/<username>/hoyos/<hash>/builds/ — сборки аккаунта
    Хойо для UID игры выбираем по полю uid; если не нашли — берём первый."""
    cfg_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "config.local.json")
    try:
        with open(cfg_path, encoding="utf-8") as f:
            cfg = json.load(f)
    except Exception:
        raise EnkaError("нет config.local.json рядом с enka_proxy.py", code=500)
    enka = cfg.get("enka") or {}
    handle = (enka.get("handle") or "").strip()
    key = (enka.get("key") or "").strip()
    if not handle:
        raise EnkaError("в config.local.json нет enka.handle", code=500)
    headers = {"X-Enka-Key": key} if key else {}
    base = ENKA + "/api/profile/" + urllib.parse.quote(handle)
    # шаг 1: список хойо (не кэшируем — маленький и быстрый)
    raw = _get_json(base + "/hoyos/", headers=headers, timeout=30)
    try:
        hoyos = json.loads(raw.decode("utf-8"))
    except Exception:
        raise EnkaError("Enka вернула не-JSON на /hoyos/", code=502)
    if not isinstance(hoyos, dict) or not hoyos:
        raise EnkaError("у профиля нет публичных игровых аккаунтов (hoyos пуст)", code=404)
    hash_ = None
    if uid:
        for h, meta in hoyos.items():
            if str((meta or {}).get("uid") or "") == str(uid):
                hash_ = h
                break
    if not hash_:
        hash_ = next(iter(hoyos))
    # шаг 2: сборки выбранного хойо
    name = "builds_%s_%s.json" % (handle.lower(), hash_)
    hit = None if refresh else _cached(name, BUILDS_TTL)
    if hit is None:
        raw = _get_json(base + "/hoyos/%s/builds/" % urllib.parse.quote(hash_),
                        headers=headers, timeout=30)
        try:
            json.loads(raw.decode("utf-8"))
        except Exception:
            raise EnkaError("Enka вернула не-JSON на /builds/", code=502)
        with open(_path(name), "wb") as f:
            f.write(raw)
        hit = _cached(name, BUILDS_TTL)
    with open(hit, encoding="utf-8") as f:
        data = json.load(f)
    return {"ok": True, "hoyo": hash_, "builds": data}
