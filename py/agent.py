
# TABLO agent v6.5
# Статика + метрики ПК + медиаплеер (SMTC) + громкость + медиатека (листинг NAS,
# стриминг с Range, дорожки звука и субтитры через ffmpeg, ГЛАВЫ ФАЙЛА)
# + «Чёткость» в стриме (&q=1: deband + шумоподавление + unsharp)
# + кадры для превью бегунка (/api/media/thumb: один JPEG на секунду)
# + ПРОГРЕСС ПРОСМОТРА НА АГЕНТЕ: /api/media/progress GET/POST,
#   файл tablo_progress.json рядом с агентом (переживает чистку кэша,
#   общий для всех браузеров и устройств в сети; запись защищена _ts)
# + Enka.Network: сырой прокси с дисковым кэшем (профиль / локализация / дампы / ассеты)
# + сохранённые сборки аккаунта Enka (config.local.json: handle + ключ)
# + датасет персонажей.
# v6.1: ffprobe запрашивает главы (-show_chapters), meta отдаёт их фронту —
#       плеер находит OP/ED по названиям глав без ручной калибровки.
# v6.2: q=1 в /api/media/stream → -vf deband,hqdn3d,unsharp;
#       /api/media/thumb?p=..&s=<сек> → одиночный JPEG-кадр (превью бегунка).
# v6.3: /api/media/progress — GET отдаёт state, POST пишет state
#       (JSON с полем _ts; запись со старым _ts отклоняется).
# v6.4: /api/gi/asset — иконки Genshin: оружие/персонаж по слагу (id в JSONах).
# v6.5: иконки ТИПОВ оружия переехали в assets/img/type-*.png — отдаются
#       статикой, агент за них больше не отвечает и сеть при старте не трогает.
#       Кэш GI-иконок объединён с enka_cache — отдельной папки больше нет.
import json, os, re, sys, time, shutil, threading, asyncio, datetime, subprocess, urllib.parse, urllib.request, urllib.error, traceback
import psutil
import mimetypes
mimetypes.add_type('text/javascript; charset=utf-8', '.js')
mimetypes.add_type('text/css; charset=utf-8', '.css')

from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

PORT = 8787
_HERE = os.path.dirname(os.path.abspath(__file__))

def _find_root():
    """Корень проекта: ближайшая папка выше, где есть assets/.
    Работает и для py/ в корне, и для assets/py/ — на будущее."""
    d = _HERE
    for _ in range(4):
        if os.path.isdir(os.path.join(d, "assets")):
            return d
        parent = os.path.dirname(d)
        if parent == d:
            break
        d = parent
    return os.path.dirname(_HERE)

ROOT = _find_root()
DATA_DIR = os.path.join(ROOT, "assets", "data")
os.makedirs(DATA_DIR, exist_ok=True)

import enka_proxy

# ---------- конфиг ----------
CONFIG_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "config.json")
CONFIG = {"uid": "737634719",
          "media_root": r"\\Cerberus\home\Home\Download\Media\Home"}
try:
    with open(CONFIG_PATH, encoding="utf-8") as f:
        CONFIG.update(json.load(f))
except Exception:
    pass
GENSHIN_UID = CONFIG.get("uid") or "737634719"
MEDIA_ROOT = CONFIG.get("media_root") or r"\\Cerberus\home\Home\Download\Media\Home"

def _find_tool(cfg_path, name):
    """Путь из конфига проверяем на существование, иначе ищем в PATH и рядом."""
    cands = []
    if cfg_path:
        cands.append(cfg_path)
    found = shutil.which(name)
    if found:
        cands.append(found)
    for d in (r"C:\ffmpeg\bin",
              r"C:\Program Files\ffmpeg\bin",
              os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\WinGet\Links")):
        cands.append(os.path.join(d, name + ".exe"))
    for c in cands:
        if c and os.path.isfile(c):
            return c
    for c in cands:
        if c and os.path.isfile(os.path.join(os.path.dirname(c), name + ".exe")):
            return os.path.join(os.path.dirname(c), name + ".exe")
    return ""

FFMPEG = _find_tool(CONFIG.get("ffmpeg"), "ffmpeg")
FFPROBE = _find_tool(CONFIG.get("ffprobe"), "ffprobe")

CHAR_CACHE = os.path.join(DATA_DIR, "genshin_characters.json")

# ---------- иконки Genshin (v6.4) ----------
# Кэш: assets/data/enka_cache — ОБЩИЙ с Enka-прокси (иконки персонажей img_*,
# профили profile_*, локаль loc_*). GI-иконки пишутся рядом: слаги вроде
# amos-bow.png и UI_*-имена — префиксов у прокси и GI не совпадают, конфликтов нет.
# Цепочка: кэш → genshin.dev → genshin.jmp.blue → Enka и зеркала для UI_*-имен.
# Первый успех сохраняется на диск.
GI_DIR = os.path.join(DATA_DIR, "enka_cache")
os.makedirs(GI_DIR, exist_ok=True)
GI_UA = "TABLO-agent/6.5"
GI_MIRROR = ["https://api.genshin.dev", "https://genshin.jmp.blue"]
GI_ENKA = ["https://enka.network/ui", "https://enka.moe/ui"]
GI_EXTRA_UI = [("https://static.nanoka.cc/gi/UI", ".webp"),
               ("https://gi.yatta.moe/assets/UI", ".webp")]

def _gi_http(url):
    req = urllib.request.Request(url, headers={"User-Agent": GI_UA})
    with urllib.request.urlopen(req, timeout=15) as r:
        return r.read(), (r.headers.get("Content-Type") or "image/png")

def _gi_cached(name):
    for ext in ("png", "webp", "jpg", "jpeg"):
        p = os.path.join(GI_DIR, name + "." + ext)
        if os.path.isfile(p):
            with open(p, "rb") as f:
                return f.read(), ext
    return None, None

def _gi_save(name, data):
    """Сохраняет только настоящие картинки (проверка по магическим байтам).
    Возвращает mime или '', если ответ не картинка (html-заглушка CDN)."""
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        ext, mime = "png", "image/png"
    elif data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        ext, mime = "webp", "image/webp"
    elif data[:2] == b"\xff\xd8":
        ext, mime = "jpg", "image/jpeg"
    else:
        return ""
    with open(os.path.join(GI_DIR, name + "." + ext), "wb") as f:
        f.write(data)
    return mime

def gi_asset(name, kind, icon):
    """Возвращает (data, mime) или (None, причина).
    kind: weapon | character. icon: icon | gacha-splash | side | ..."""
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,120}", name or ""):
        return None, "bad name"
    data, ext = _gi_cached(name)
    if data:
        return data, {"png": "image/png", "webp": "image/webp",
                      "jpg": "image/jpeg", "jpeg": "image/jpeg"}[ext]
    seg = icon if icon in ("icon", "gacha-splash", "gacha-card",
                           "namecard", "side", "crop-gacha") else "icon"
    urls = []
    if name.startswith("UI_"):
        for base in GI_ENKA:
            urls.append(base + "/" + name + ".png")
        for base, ext2 in GI_EXTRA_UI:
            urls.append(base + "/" + name + ext2)
    else:
        coll = "characters" if kind == "character" else "weapons"
        for base in GI_MIRROR:
            urls.append("%s/%s/%s/%s" % (base.rstrip("/"), coll, name, seg))
    for url in urls:
        try:
            data, _ = _gi_http(url)
        except Exception:
            continue
        mime = _gi_save(name, data)
        if mime:
            return data, mime
    return None, "нет в кэше, genshin.dev и на зеркалах"

# ---------- прогресс просмотра (общий на агенте) ----------
# tablo_progress.json лежит рядом с агентом: переживает чистку кэша
# браузера и один на всю сеть. Клиент шлёт state целиком с _ts;
# запись со СТАРЫМ _ts отклоняется (гонка двух устройств не рвёт файл).
PROGRESS_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tablo_progress.json")
_prog_lock = threading.Lock()
_prog_cache = None
_prog_ts = 0

def progress_load():
    global _prog_cache
    with _prog_lock:
        if _prog_cache is None:
            try:
                with open(PROGRESS_PATH, encoding="utf-8") as f:
                    _prog_cache = json.load(f)
            except Exception:
                _prog_cache = {}
        return dict(_prog_cache)

def progress_save(state):
    global _prog_cache, _prog_ts
    ts = 0
    try:
        ts = int(state.get("_ts") or 0)
    except Exception:
        ts = 0
    with _prog_lock:
        if ts and _prog_ts and ts < _prog_ts:
            return False  # устаревшая запись — отклоняем
        _prog_cache = state
        _prog_ts = ts
        tmp = PROGRESS_PATH + ".tmp"
        try:
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(state, f, ensure_ascii=False)
            os.replace(tmp, PROGRESS_PATH)
        except Exception as e:
            sys.stdout.write("[progress] запись не удалась: %s\n" % e)
            sys.stdout.flush()
    return True

# ---------- медиатека ----------
VIDEO_EXT = {".mp4", ".mkv", ".avi", ".webm", ".mov", ".m4v", ".ts", ".wmv", ".flv"}
SUB_EXT = {".srt", ".ass", ".vtt", ".ssa", ".sub"}
COVER_CODECS = {"mjpeg", "png", "bmp", "gif"}

def _nat_key(s):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", s)]

def safe_media_path(rel):
    rel = (rel or "").replace("/", os.sep).strip().strip(os.sep)
    try:
        real = os.path.realpath(os.path.join(MEDIA_ROOT, rel))
        root_real = os.path.realpath(MEDIA_ROOT)
    except Exception:
        return None
    if real == root_real or real.startswith(root_real + os.sep):
        return real
    return None

def _ctype(name):
    e = os.path.splitext(name)[1].lower()
    return {".mp4": "video/mp4", ".m4v": "video/mp4", ".webm": "video/webm",
            ".mkv": "video/x-matroska", ".avi": "video/x-msvideo",
            ".mov": "video/quicktime", ".ts": "video/mp2t",
            ".wmv": "video/x-ms-wmv"}.get(e, "application/octet-stream")

def _ffprobe(real):
    r"""ffprobe всегда получает СЫРОЙ путь.
    file:// добавляем только для локальных дисков: Path.as_uri() на UNC-путях
    (\\server\share) выдаёт file://server/share — ffprobe на этом падает."""
    if not FFPROBE:
        return None
    if not os.path.isfile(real):
        sys.stdout.write("[ffprobe] файла нет на диске: %s\n" % real)
        sys.stdout.flush()
        return None
    targets = [real]
    if not real.startswith("\\\\"):
        try:
            from pathlib import Path
            targets.append(Path(real).as_uri())
        except Exception:
            pass
    last_err = ""
    for target in targets:
        try:
            out = subprocess.run(
                [FFPROBE, "-v", "error", "-print_format", "json",
                 "-show_streams", "-show_format", "-show_chapters", target],
                capture_output=True, timeout=30)
            if out.returncode == 0 and out.stdout:
                try:
                    return json.loads(out.stdout.decode("utf-8", "replace"))
                except Exception as e:
                    last_err = "JSON не разобрался: %s" % e
                    continue
            last_err = (out.stderr.decode("utf-8", "replace") or "").strip()
            if not last_err:
                last_err = "returncode=%d, stdout пуст" % out.returncode
        except subprocess.TimeoutExpired:
            last_err = "таймаут 30 с — файл слишком медленно читается с NAS"
        except Exception as e:
            last_err = "запуск ffprobe не удался: %s" % e
    sys.stdout.write("[ffprobe] НЕ УДАЛОСЬ: %s\n[ffprobe] причина: %s\n" % (real, last_err))
    sys.stdout.flush()
    return None

_meta_cache = {}
_META_TTL = 60.0

def media_meta(real):
    mtime = 0
    try:
        mtime = os.path.getmtime(real)
    except Exception:
        pass
    key = (real, mtime)
    hit = _meta_cache.get(key)
    if hit and time.time() - hit[0] < _META_TTL:
        return hit[1]
    d = _ffprobe(real)
    if d is None:
        return {"ok": False,
                "err": "ffprobe не смог прочитать файл — точная причина в консоли агента"}
    streams = d.get("streams") or []
    fmt = d.get("format") or {}
    audio, subs = [], []
    vcodec = vpix = ""
    vindex = -1
    a_audio = -1
    for st in streams:
        tags = st.get("tags") or {}
        disp = st.get("disposition") or {}
        ct = st.get("codec_type")
        idx = st.get("index", 0)
        if ct == "audio":
            if a_audio < 0:
                a_audio = idx
            audio.append({"index": len(audio), "stream": idx,
                          "lang": tags.get("language") or "und",
                          "title": tags.get("title") or "",
                          "codec": st.get("codec_name") or "",
                          "channels": st.get("channels") or 0})
        elif ct == "subtitle":
            subs.append({"index": len(subs), "stream": idx,
                         "lang": tags.get("language") or "und",
                         "title": tags.get("title") or "",
                         "codec": st.get("codec_name") or ""})
        elif ct == "video" and vindex < 0:
            if disp.get("attached_pic") == 1 or \
               (st.get("codec_name") or "").lower() in COVER_CODECS:
                continue
            vindex = idx
            vcodec = st.get("codec_name") or ""
            vpix = st.get("pix_fmt") or ""
    ext_subs = []
    base = os.path.splitext(real)[0]
    for ext in (".srt", ".ass", ".vtt"):
        if os.path.isfile(base + ext):
            ext_subs.append(os.path.basename(base + ext))
    try:
        stem0 = os.path.splitext(os.path.basename(real))[0]
        for name in os.listdir(os.path.dirname(real)):
            stem, e = os.path.splitext(name)
            if e.lower() in SUB_EXT and stem.startswith(stem0) and name not in ext_subs:
                ext_subs.append(name)
    except Exception:
        pass
    chapters = []
    for ch in (d.get("chapters") or []):
        tags = ch.get("tags") or {}
        try:
            cs = float(ch.get("start_time") or 0)
            ce = float(ch.get("end_time") or 0)
        except (TypeError, ValueError):
            cs = ce = 0.0
        chapters.append({"title": tags.get("title") or ch.get("title") or "",
                         "start": cs, "end": ce})
    out = {"ok": vindex >= 0, "err": None if vindex >= 0 else "видеотрек не найден",
           "duration": float(fmt.get("duration") or 0),
           "vindex": vindex, "vcodec": vcodec, "vpix": vpix,
           "audio_stream": a_audio, "audio": audio, "subs": subs,
           "srt": sorted(ext_subs), "ffmpeg": bool(FFMPEG), "chapters": chapters}
    _meta_cache[key] = (time.time(), out)
    return out

# ---------- громкость (pycaw) ----------
VOL_OK = False
vol_err = ""
try:
    import comtypes
    try:
        from pycaw.pycaw import AudioUtilities, IAudioEndpointVolume
    except ImportError:
        from pycaw.api.endpointvolume import IAudioEndpointVolume
    from comtypes import CLSCTX_ALL
    VOL_OK = True
except Exception as e:
    vol_err = str(e)

_vol_cache = {}

def _make_volume_interface():
    dev = AudioUtilities.GetSpeakers()
    if hasattr(dev, "_get_volume_interface"):
        return dev._get_volume_interface()
    ifc = dev.Activate(IAudioEndpointVolume._iid_, CLSCTX_ALL, None)
    return ifc.QueryInterface(IAudioEndpointVolume)

def get_vol():
    tid = threading.get_ident()
    if tid not in _vol_cache:
        comtypes.CoInitialize()
        _vol_cache[tid] = _make_volume_interface()
    return _vol_cache[tid]

def vol_get():
    try:
        return round(get_vol().GetMasterVolumeLevelScalar() * 100)
    except Exception as e:
        raise RuntimeError(str(e))

def vol_set(v):
    get_vol().SetMasterVolumeLevelScalar(min(max(int(v), 0), 100) / 100.0, None)

def vol_mute():
    get_vol().SetMute(not get_vol().GetMute(), None)

def volume_safe():
    if not VOL_OK:
        return None
    try:
        return vol_get()
    except Exception as e:
        return {"err": str(e)}

# ---------- медиаплеер (SMTC) ----------
wmc = None
BACKEND = None
try:
    import winsdk.windows.media.control as wmc  # type: ignore  # noqa
    BACKEND = "winsdk"
except ImportError:
    try:
        import winrt.windows.media.control as wmc  # noqa
        BACKEND = "winrt"
    except ImportError:
        pass
MEDIA_OK = wmc is not None

media = {"available": MEDIA_OK, "session": False, "title": "", "artist": "",
         "pos": 0.0, "dur": 0.0, "playing": False, "volume": None, "why": ""}
_media_lock = threading.Lock()

def _sec(x):
    try:
        return x.total_seconds()
    except Exception:
        return 0.0

async def _smtc_manager():
    return await wmc.GlobalSystemMediaTransportControlsSessionManager.request_async()

def _pick_best(sessions):
    playing = [s for s in sessions if s.get_playback_info().playback_status == 4]
    return (playing or sessions)[0] if sessions else None

async def media_poll_loop():
    try:
        mgr = await _smtc_manager()
    except Exception as e:
        media["why"] = str(e)
        return
    while True:
        try:
            sessions = list(mgr.get_sessions())
            s = _pick_best(sessions)
            if s:
                props = await s.try_get_media_properties_async()
                tp = s.get_timeline_properties()
                with _media_lock:
                    media["session"] = True
                    media["title"] = props.title or ""
                    media["artist"] = props.artist or ""
                    media["playing"] = s.get_playback_info().playback_status == 4
                    media["pos"] = _sec(tp.position)
                    media["dur"] = _sec(tp.end_time)
            else:
                with _media_lock:
                    media["session"] = False
                    media["title"] = ""; media["artist"] = ""
        except Exception as e:
            media["why"] = str(e)
        await asyncio.sleep(1)

def media_thread():
    if not MEDIA_OK: return
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        loop.run_until_complete(media_poll_loop())
    except Exception as e:
        media["why"] = str(e)

threading.Thread(target=media_thread, daemon=True).start()

async def _media_cmd(action):
    mgr = await _smtc_manager()
    s = _pick_best(list(mgr.get_sessions()))
    if not s: return False
    if action == "play_pause": await s.try_toggle_playback_pause_async()
    elif action == "next": await s.try_skip_next_async()
    elif action == "prev": await s.try_skip_previous_async()
    return True

# ---------- датасет персонажей ----------
def chars_sync():
    try:
        req = urllib.request.Request("https://genshin.dev/api/characters",
                                     headers={"User-Agent": "TABLO-agent/6.0"})
        with urllib.request.urlopen(req, timeout=20) as r:
            slugs = json.loads(r.read().decode("utf-8"))
        out = []
        for s in slugs:
            time.sleep(0.25)
            try:
                req2 = urllib.request.Request("https://genshin.dev/api/characters/%s" % s,
                                              headers={"User-Agent": "TABLO-agent/6.0"})
                with urllib.request.urlopen(req2, timeout=15) as r2:
                    d = json.loads(r2.read().decode("utf-8"))
                out.append({"id": s, "name": d.get("name", s), "element": d.get("element", ""),
                            "rarity": d.get("rarity", 0), "description": d.get("description", ""),
                            "ascension": d.get("ascension_materials") or d.get("ascensions") or []})
            except Exception:
                out.append({"id": s, "name": s, "element": "", "rarity": 0})
        with open(CHAR_CACHE, "w", encoding="utf-8") as f:
            f.write(json.dumps(out, ensure_ascii=False))
        return {"ok": True, "count": len(out)}
    except Exception as e:
        return {"ok": False, "err": "Скачивание не удалось: %s" % e}

def chars_cached():
    try:
        with open(CHAR_CACHE, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return []

# ---------- HTTP ----------
_last_net = [time.time(), None]

def _pump_stderr(pipe, tag):
    try:
        for line in iter(pipe.readline, b""):
            try:
                sys.stdout.write("[ffmpeg/%s] %s" % (tag, line.decode("utf-8", "replace")))
                sys.stdout.flush()
            except Exception:
                pass
    except Exception:
        pass
    finally:
        try:
            pipe.close()
        except Exception:
            pass

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def log_message(self, fmt, *args):
        sys.stdout.write("[%s] %s\n" % (datetime.datetime.now().strftime("%H:%M:%S"),
                                        fmt % args))

    def _json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _serve_asset(self, p):
        ext = os.path.splitext(p)[1].lower()
        ctype = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg"}.get(ext, "application/octet-stream")
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "public, max-age=2592000")
        self.end_headers()
        try:
            with open(p, "rb") as f:
                shutil.copyfileobj(f, self.wfile)
        except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
            pass

    def _serve_video(self, real):
        size = os.path.getsize(real)
        rng = self.headers.get("Range")
        start, end, code = 0, size - 1, 200
        if rng:
            m = re.match(r"bytes=(\d*)-(\d*)$", rng.strip())
            if m and (m.group(1) or m.group(2)):
                if m.group(1):
                    start = int(m.group(1))
                    if m.group(2):
                        end = int(m.group(2))
                else:
                    start = max(0, size - int(m.group(2)))
                if start >= size:
                    self.send_response(416)
                    self.send_header("Content-Range", "bytes */%d" % size)
                    self.end_headers()
                    return
                end = min(end, size - 1)
                code = 206
        self.send_response(code)
        self.send_header("Content-Type", _ctype(real))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1))
        if code == 206:
            self.send_header("Content-Range", "bytes %d-%d/%d" % (start, end, size))
        self.end_headers()
        try:
            with open(real, "rb") as f:
                f.seek(start)
                remaining = end - start + 1
                while remaining > 0:
                    chunk = f.read(min(262144, remaining))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
        except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
            pass

    def _serve_stream(self, real, atrack, start, sharp=False):
        try:
            if not FFMPEG:
                return self._json({"ok": False, "err": "ffmpeg не найден"}, code=500)
            meta = media_meta(real)
            vindex = None
            a_index = -1
            has_audio = True
            if meta.get("ok"):
                vindex = meta["vindex"]
                a_streams = meta.get("audio") or []
                has_audio = len(a_streams) > 0
                if atrack < 0 or atrack >= len(a_streams):
                    a_index = meta.get("audio_stream", -1)
                else:
                    a_index = a_streams[atrack]["stream"]
            else:
                sys.stdout.write("[ffmpeg/stream] ffprobe не дал метаданных — стрим по умолчанию\n")
                sys.stdout.flush()
            self.send_response(200)
            self.send_header("Content-Type", "video/mp4")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            cmd = [FFMPEG, "-hide_banner", "-loglevel", "warning", "-nostdin"]
            if start > 0:
                cmd += ["-ss", str(start)]
            cmd += ["-i", real, "-map", ("0:%d" % vindex) if vindex is not None else "0:v:0"]
            if has_audio:
                cmd += ["-map", ("0:%d" % a_index) if a_index >= 0 else "0:a:0?"]
            else:
                cmd += ["-an"]
            if sharp:
                cmd += ["-vf", "deband,hqdn3d=2:1:4:3,unsharp=5:5:0.8:5:5:0.0"]
            cmd += ["-c:v", "libx264", "-preset", "ultrafast", "-tune", "zerolatency",
                    "-crf", "23", "-g", "30", "-bf", "0", "-pix_fmt", "yuv420p"]
            if has_audio:
                cmd += ["-c:a", "aac", "-b:a", "192k", "-ac", "2"]
            cmd += ["-movflags", "frag_keyframe+empty_moov+default_base_moof",
                    "-f", "mp4", "pipe:1"]
            sys.stdout.write("[ffmpeg/stream] CMD: %s\n" % " ".join(cmd))
            sys.stdout.flush()
            try:
                proc = subprocess.Popen(cmd, stdout=subprocess.PIPE,
                                        stderr=subprocess.PIPE, stdin=subprocess.DEVNULL)
            except Exception as e:
                sys.stdout.write("[ffmpeg/stream] запуск не удался: %s\n" % e)
                sys.stdout.flush()
                return
            threading.Thread(target=_pump_stderr, args=(proc.stderr, "stream"),
                             daemon=True).start()
            try:
                while True:
                    chunk = proc.stdout.read(262144)
                    if not chunk:
                        break
                    self.wfile.write(chunk)
            except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
                pass
            finally:
                try:
                    proc.kill()
                except Exception:
                    pass
        except Exception:
            sys.stdout.write("[ffmpeg/stream] ИСКЛЮЧЕНИЕ:\n")
            sys.stdout.write(traceback.format_exc())
            sys.stdout.flush()

    def _serve_sub(self, real, sub_index, srt_name):
        try:
            if not FFMPEG:
                return self._json({"ok": False, "err": "ffmpeg не найден"}, code=500)
            cmd = [FFMPEG, "-hide_banner", "-loglevel", "warning", "-nostdin"]
            if srt_name:
                sp = os.path.join(os.path.dirname(real), srt_name)
                if not os.path.isfile(sp):
                    return self._json({"ok": False, "err": "файл субтитров не найден"}, code=404)
                cmd += ["-i", sp]
            else:
                s_streams = media_meta(real).get("subs") or []
                if sub_index < 0 or sub_index >= len(s_streams):
                    return self._json({"ok": False, "err": "нет такой дорожки субтитров"}, code=404)
                cmd += ["-i", real, "-map", "0:%d" % s_streams[sub_index]["stream"]]
            cmd += ["-f", "webvtt", "pipe:1"]
            self.send_response(200)
            self.send_header("Content-Type", "text/vtt; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            try:
                proc = subprocess.Popen(cmd, stdout=subprocess.PIPE,
                                        stderr=subprocess.PIPE, stdin=subprocess.DEVNULL)
            except Exception:
                return
            threading.Thread(target=_pump_stderr, args=(proc.stderr, "sub"),
                             daemon=True).start()
            try:
                while True:
                    chunk = proc.stdout.read(65536)
                    if not chunk:
                        break
                    self.wfile.write(chunk)
            except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
                pass
            finally:
                try:
                    proc.kill()
                except Exception:
                    pass
        except Exception:
            sys.stdout.write("[ffmpeg/sub] ИСКЛЮЧЕНИЕ:\n")
            sys.stdout.write(traceback.format_exc())
            sys.stdout.flush()

    def _serve_thumb(self, real, sec):
        try:
            if not FFMPEG:
                return self._json({"ok": False, "err": "ffmpeg не найден"}, code=500)
            self.send_response(200)
            self.send_header("Content-Type", "image/jpeg")
            self.send_header("Cache-Control", "max-age=86400")
            self.end_headers()
            cmd = [FFMPEG, "-hide_banner", "-loglevel", "error", "-nostdin",
                   "-ss", "%.2f" % max(0.0, float(sec)), "-i", real,
                   "-frames:v", "1", "-vf", "scale=352:-2",
                   "-q:v", "5", "-f", "mjpeg", "pipe:1"]
            proc = subprocess.Popen(cmd, stdout=subprocess.PIPE,
                                    stderr=subprocess.PIPE, stdin=subprocess.DEVNULL,
                                    creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            try:
                while True:
                    chunk = proc.stdout.read(65536)
                    if not chunk:
                        break
                    self.wfile.write(chunk)
            except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
                pass
            finally:
                try:
                    proc.kill()
                except Exception:
                    pass
        except Exception:
            sys.stdout.write("[ffmpeg/thumb] ИСКЛЮЧЕНИЕ:\n")
            sys.stdout.write(traceback.format_exc())
            sys.stdout.flush()

    def do_GET(self):
        try:
            path = urllib.parse.urlparse(self.path).path
            if path == "/api/system":
                cpu = psutil.cpu_percent(interval=None)
                mem = psutil.virtual_memory().percent
                net_c = psutil.net_io_counters()
                now = time.time()
                if _last_net[1] is None:
                    net = 0.0
                else:
                    dt = now - _last_net[0]
                    net = 0.0 if dt <= 0 else \
                        ((net_c.bytes_sent + net_c.bytes_recv) - _last_net[1]) / dt / 1024
                _last_net[0], _last_net[1] = now, net_c.bytes_sent + net_c.bytes_recv
                return self._json({"agent": True, "cpu": cpu, "mem": mem,
                                   "net": round(max(0.0, net), 1),
                                   "vol_ok": VOL_OK, "vol_err": vol_err,
                                   "media_ok": MEDIA_OK, "backend": BACKEND,
                                   "uptime": round(time.time() - psutil.boot_time()),
                                   "ffmpeg": bool(FFMPEG),
                                   "time": datetime.datetime.now().isoformat()})
            if path == "/api/media":
                with _media_lock:
                    snap = dict(media)
                snap["volume"] = volume_safe()
                return self._json(snap)
            if path == "/api/media/tree":
                q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                rel = (q.get("p") or [""])[0]
                real = safe_media_path(rel)
                if real is None or not os.path.isdir(real):
                    return self._json({"ok": False,
                                       "err": "папка недоступна: %s" % MEDIA_ROOT,
                                       "root": MEDIA_ROOT}, code=404)
                dirs, files = [], []
                try:
                    for name in os.listdir(real):
                        full = os.path.join(real, name)
                        if os.path.isdir(full):
                            dirs.append(name)
                        elif os.path.splitext(name)[1].lower() in VIDEO_EXT:
                            files.append(name)
                except Exception as e:
                    return self._json({"ok": False, "err": str(e),
                                       "root": MEDIA_ROOT}, code=500)
                dirs.sort(key=_nat_key)
                files.sort(key=_nat_key)
                return self._json({"ok": True, "path": rel, "root": MEDIA_ROOT,
                                   "dirs": dirs, "files": files})
            if path == "/api/media/file":
                q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                rel = (q.get("p") or [""])[0]
                real = safe_media_path(rel)
                if real is None or not os.path.isfile(real):
                    return self._json({"ok": False, "err": "файл не найден"}, code=404)
                return self._serve_video(real)
            if path == "/api/media/meta":
                q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                rel = (q.get("p") or [""])[0]
                real = safe_media_path(rel)
                if real is None or not os.path.isfile(real):
                    return self._json({"ok": False, "err": "файл не найден"}, code=404)
                return self._json(media_meta(real))
            if path == "/api/media/stream":
                q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                rel = (q.get("p") or [""])[0]
                real = safe_media_path(rel)
                if real is None or not os.path.isfile(real):
                    return self._json({"ok": False, "err": "файл не найден"}, code=404)
                try:
                    a = int((q.get("a") or ["0"])[0])
                except ValueError:
                    a = 0
                try:
                    s = int(float((q.get("s") or ["0"])[0]))
                except ValueError:
                    s = 0
                sharp = (q.get("q") or ["0"])[0] in ("1", "true", "on")
                return self._serve_stream(real, a, max(0, s), sharp)
            if path == "/api/media/thumb":
                q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                rel = (q.get("p") or [""])[0]
                real = safe_media_path(rel)
                if real is None or not os.path.isfile(real):
                    return self._json({"ok": False, "err": "файл не найден"}, code=404)
                try:
                    s = float((q.get("s") or ["0"])[0])
                except ValueError:
                    s = 0.0
                return self._serve_thumb(real, max(0.0, s))
            if path == "/api/media/progress":
                return self._json({"ok": True, "state": progress_load()})
            if path == "/api/media/sub":
                q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                rel = (q.get("p") or [""])[0]
                real = safe_media_path(rel)
                if real is None or not os.path.isfile(real):
                    return self._json({"ok": False, "err": "файл не найден"}, code=404)
                srt_name = (q.get("f") or [""])[0]
                if srt_name:
                    if "/" in srt_name or "\\" in srt_name or ".." in srt_name:
                        return self._json({"ok": False, "err": "плохое имя"}, code=400)
                    return self._serve_sub(real, 0, srt_name)
                try:
                    i = int((q.get("i") or ["0"])[0])
                except ValueError:
                    i = 0
                return self._serve_sub(real, i, "")
            if path == "/api/gi/asset":
                q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                name = (q.get("name") or [""])[0]
                kind = (q.get("kind") or ["weapon"])[0]
                icon = (q.get("icon") or ["icon"])[0]
                try:
                    data, mime = gi_asset(name, kind, icon)
                except Exception as e:
                    return self._json({"ok": False, "err": str(e)}, code=500)
                if data is None:
                    return self._json({"ok": False, "err": mime}, code=404)
                self.send_response(200)
                self.send_header("Content-Type", mime)
                self.send_header("Cache-Control", "public, max-age=604800")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                try:
                    self.wfile.write(data)
                except (ConnectionAbortedError, ConnectionResetError, BrokenPipeError):
                    pass
                return
            if path == "/api/enka/profile":
                q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                uid = (q.get("uid") or [GENSHIN_UID])[0].strip()
                refresh = (q.get("refresh") or ["0"])[0] == "1"
                try:
                    return self._json(enka_proxy.profile(uid, refresh))
                except enka_proxy.EnkaError as e:
                    return self._json({"ok": False, "err": str(e)}, code=e.code)
                except Exception as e:
                    return self._json({"ok": False, "err": "Enka: %s" % e}, code=502)
            if path == "/api/enka/loc":
                try:
                    return self._json(enka_proxy.loc())
                except enka_proxy.EnkaError as e:
                    return self._json({"ok": False, "err": str(e)}, code=e.code)
                except Exception as e:
                    return self._json({"ok": False, "err": str(e)}, code=500)
            if path == "/api/enka/dump":
                q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                try:
                    return self._json(enka_proxy.dump((q.get("file") or ["avatars"])[0]))
                except enka_proxy.EnkaError as e:
                    return self._json({"ok": False, "err": str(e)}, code=e.code)
                except Exception as e:
                    return self._json({"ok": False, "err": str(e)}, code=500)
            if path == "/api/enka/asset":
                q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                rel = (q.get("path") or [""])[0]
                try:
                    return self._serve_asset(enka_proxy.asset(rel))
                except enka_proxy.EnkaError as e:
                    return self._json({"ok": False, "err": str(e)}, code=e.code)
                except Exception as e:
                    return self._json({"ok": False, "err": str(e)}, code=500)
            if path == "/api/enka/builds":
                q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                refresh = (q.get("refresh") or ["0"])[0] == "1"
                uid = (q.get("uid") or [GENSHIN_UID])[0]
                try:
                    return self._json(enka_proxy.builds(refresh, uid))
                except enka_proxy.EnkaError as e:
                    return self._json({"ok": False, "err": str(e)}, code=e.code)
                except Exception as e:
                    return self._json({"ok": False, "err": str(e)}, code=500)
            if path == "/api/characters":
                return self._json({"ok": True, "count": len(chars_cached()),
                                   "characters": chars_cached()})
            if path == "/api/characters/sync":
                return self._json(chars_sync())
            return super().do_GET()
        except Exception:
            sys.stdout.write(traceback.format_exc())
            sys.stdout.flush()
            return self._json({"ok": False, "err": "internal"}, code=500)

    def do_POST(self):
        try:
            path = urllib.parse.urlparse(self.path).path
            if path == "/api/media/cmd":
                ln = int(self.headers.get("Content-Length") or 0)
                req = json.loads(self.rfile.read(ln).decode("utf-8") or "{}")
                action = req.get("action")
                try:
                    loop = asyncio.new_event_loop()
                    ok = loop.run_until_complete(_media_cmd(action))
                    loop.close()
                except Exception as e:
                    return self._json({"ok": False, "err": str(e)})
                return self._json({"ok": bool(ok), "action": action})
            if path == "/api/media/progress":
                ln = int(self.headers.get("Content-Length") or 0)
                try:
                    req = json.loads(self.rfile.read(ln).decode("utf-8") or "{}")
                except Exception:
                    return self._json({"ok": False, "err": "bad json"}, code=400)
                ok = progress_save(req)
                return self._json({"ok": ok})
            if path == "/api/volume":
                ln = int(self.headers.get("Content-Length") or 0)
                req = json.loads(self.rfile.read(ln).decode("utf-8") or "{}")
                if not VOL_OK:
                    return self._json({"ok": False, "err": vol_err})
                if "set" in req: vol_set(req["set"])
                if req.get("mute") is True: vol_mute()
                return self._json({"ok": True, "volume": vol_get()})
            return self._json({"ok": False, "err": "unknown"}, code=404)
        except Exception:
            traceback.print_exc()
            return self._json({"ok": False, "err": "internal"}, code=500)

def main():
    srv = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    print("TABLO agent v6.5 · порт %s" % PORT)
    print("UID Genshin: %s" % GENSHIN_UID)
    print("Медиатека: %s (доступна: %s)" % (MEDIA_ROOT, os.path.isdir(MEDIA_ROOT)))
    print("Прогресс: %s" % PROGRESS_PATH)
    print("ffmpeg: %s | ffprobe: %s" % (FFMPEG or "НЕ НАЙДЕН", FFPROBE or "НЕ НАЙДЕН"))
    print("Кэш иконок GI: %s (общий с Enka)" % GI_DIR)
    if not os.path.isdir(MEDIA_ROOT):
        print("ВНИМАНИЕ: папка медиатеки не найдена — поправь config.json (media_root)")
    if not VOL_OK: print("pycaw недоступен: %s" % vol_err)
    if not MEDIA_OK: print("SMTC недоступен: pip install winsdk")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass

if __name__ == "__main__":
    main()

