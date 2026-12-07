# -*- coding: utf-8 -*-
"""Modelos locales propios de FreeSilience: no dependen de Ollama ni de ningún otro programa o servicio.

  motor_local/      el ejecutable de llama.cpp (código abierto), descargado una vez; después funciona sin internet
  modelos_locales/  los modelos (.gguf), de FreeSilience: traídos de Ollama, descargados de Hugging Face o añadidos a mano

FreeSilience arranca el ejecutable solo cuando hace falta, con un modelo cada vez, y lo para tras 5 minutos sin uso.
"""
import json, os, platform, random, re, shutil, socket, subprocess, sys, tarfile, threading, time, urllib.error, urllib.request, zipfile
from pathlib import Path

import prov

AQUI = Path(__file__).resolve().parent
DIR_BIN = Path(os.environ.get("PILOTO_MOTOR_LOCAL") or AQUI / "motor_local")
DIR_MOD = Path(os.environ.get("PILOTO_MODELOS_LOCALES") or AQUI / "modelos_locales")
DATOS = Path(os.environ.get("PILOTO_DATOS") or AQUI / "datos")
F_VER = DIR_BIN / "version.json"
REPO_API = os.environ.get("PILOTO_LLAMA_API", "https://api.github.com/repos/ggml-org/llama.cpp/releases?per_page=8")
HF = os.environ.get("PILOTO_HF", "https://huggingface.co")
CTX = 16384                                              # ventana fija
REPOSO_S = 300                                           # 5 min sin uso: se descarga (como Ollama)
WIN = os.name == "nt"

_cv = threading.Condition()
_S = {"proc": None, "modelo": None, "ctx": 0, "puerto": 0, "activos": 0, "ultimo": 0.0, "log": None}
TAREA = None                                             # la pone modelos.py: TAREA(tid, estado, progreso, mensaje)


def _tarea(tid, estado, progreso=None, mensaje=""):
    if TAREA and tid:
        TAREA(tid, estado, progreso, mensaje)


# ------------------------------------------------------------------ ejecutable
def version():
    try:
        v = json.loads(F_VER.read_text(encoding="utf-8"))
    except Exception:
        return None
    if Path(v.get("exe", "")).is_file():
        return v
    nombre = "llama-server.exe" if WIN else "llama-server"   # carpeta copiada a otro sitio u otro PC: se busca dentro
    exe = next((p for p in sorted(DIR_BIN.glob("bin_*/**/" + nombre)) if p.is_file()), None)
    if not exe:
        return None
    v["exe"] = str(exe)
    try:
        F_VER.write_text(json.dumps(v), encoding="utf-8")
    except OSError:
        pass
    return v


def _hay_nvidia():
    return bool(shutil.which("nvidia-smi")) or (WIN and Path(os.environ.get("SystemRoot", r"C:\Windows"),
                                                           "System32", "nvidia-smi.exe").exists())


def variantes():
    """Paquetes de llama.cpp que sirven en este equipo, del mejor al más compatible."""
    arm = platform.machine().lower() in ("arm64", "aarch64")
    if WIN:
        a = "arm64" if arm else "x64"
        v = ([f"win-cuda-12", f"win-cuda-13"] if _hay_nvidia() and not arm else []) + [f"win-vulkan-{a}", f"win-cpu-{a}"]
    elif sys.platform == "darwin":
        v = ["macos-arm64" if arm else "macos-x64"]
    else:
        v = ["ubuntu-vulkan-arm64" if arm else "ubuntu-vulkan-x64", "ubuntu-arm64" if arm else "ubuntu-x64"]
    return v


def _elige(assets, variante):
    """(paquete, [extras]) de una publicación para esa variante, o None."""
    for a in assets:
        n = a["name"]
        if n.startswith("llama-") and f"-bin-{variante}" in n and n.endswith((".zip", ".tar.gz")):
            if "cuda" in variante and not n.endswith("-x64.zip"):
                continue
            extras = []
            m = re.search(r"-bin-(win-cuda-[\d.]+-x64)\.zip$", n)
            if m:                                        # las bibliotecas de CUDA van en un paquete aparte
                extras = [x for x in assets if x["name"] == f"cudart-llama-bin-{m.group(1)}.zip"]
                if not extras:
                    continue
            return a, extras
    return None


def _bajar(url, destino, al_progreso=None, cab=None):
    """Descarga con reanudación (.parte). al_progreso(hecho, total)."""
    destino = Path(destino)
    parte = destino.with_name(destino.name + ".parte")
    hecho = parte.stat().st_size if parte.exists() else 0
    h = {"User-Agent": "FreeSilience", **(cab or {})}
    if hecho:
        h["Range"] = f"bytes={hecho}-"
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=60)
    except urllib.error.HTTPError as e:
        if e.code != 416:
            raise
        parte.unlink(missing_ok=True)
        return _bajar(url, destino, al_progreso, cab)
    with r:
        if hecho and r.status != 206:                    # el servidor no reanuda: se empieza de cero
            hecho = 0
        total = hecho + int(r.headers.get("Content-Length") or 0)
        with open(parte, "ab" if hecho else "wb") as f:
            t = 0
            while True:
                b = r.read(1 << 20)
                if not b:
                    break
                f.write(b)
                hecho += len(b)
                if al_progreso and time.time() - t > 0.5:
                    t = time.time()
                    al_progreso(hecho, total)
    if total and hecho < total:
        raise RuntimeError("la descarga se ha cortado; vuelve a pulsar y continúa donde iba")
    os.replace(parte, destino)


def _extraer(paquete, carpeta):
    carpeta.mkdir(parents=True, exist_ok=True)
    base = carpeta.resolve()
    if paquete.name.endswith(".zip"):
        with zipfile.ZipFile(paquete) as z:
            for m in z.infolist():
                if base not in (carpeta / m.filename).resolve().parents and (carpeta / m.filename).resolve() != base:
                    raise RuntimeError("paquete con rutas no válidas")
            z.extractall(carpeta)
    else:
        with tarfile.open(paquete) as t:
            for m in t.getmembers():
                if base not in (carpeta / m.name).resolve().parents and (carpeta / m.name).resolve() != base:
                    raise RuntimeError("paquete con rutas no válidas")
            t.extractall(carpeta, filter="data")


def instalar(tid=None, variante=None):
    """Descarga llama.cpp (publicación oficial) y lo deja en motor_local/. Solo hace falta una vez."""
    try:
        _tarea(tid, "descargando", None, "buscando la última versión")
        pubs = json.loads(urllib.request.urlopen(urllib.request.Request(REPO_API, headers={"User-Agent": "FreeSilience"}),
                                                 timeout=30).read())
        elegido = None
        for v in ([variante] if variante else variantes()):
            for p in pubs:
                e = _elige(p.get("assets") or [], v)
                if e:
                    elegido = (p["tag_name"], v, e)
                    break
            if elegido:
                break
        if not elegido:
            raise RuntimeError("no hay un paquete de llama.cpp para este equipo")
        tag, v, (paq, extras) = elegido
        parar()
        tmp = DIR_BIN / "descarga"
        tmp.mkdir(parents=True, exist_ok=True)
        todos = [paq] + extras
        total = sum(a["size"] for a in todos)
        antes = 0
        for a in todos:
            _bajar(a["browser_download_url"], tmp / a["name"],
                   lambda h, t, antes=antes: _tarea(tid, "descargando", (antes + h) / total, f"{a['name']}"))
            antes += a["size"]
        _tarea(tid, "instalando", None, "descomprimiendo")
        nuevo = DIR_BIN / ("bin_" + re.sub(r"[^\w.-]", "_", f"{tag}_{v}"))
        shutil.rmtree(nuevo, ignore_errors=True)
        for a in todos:
            _extraer(tmp / a["name"], nuevo)
        nombre = "llama-server.exe" if WIN else "llama-server"
        exe = next((p for p in nuevo.rglob(nombre) if p.is_file()), None)
        if not exe:
            raise RuntimeError("el paquete no trae llama-server")
        if not WIN:
            os.chmod(exe, 0o755)
        if exe.parent != nuevo:                          # las bibliotecas tienen que estar junto al ejecutable
            for f in nuevo.iterdir():
                if f.is_file() and f.suffix.lower() in (".dll", ".so", ".dylib"):
                    shutil.copy2(f, exe.parent / f.name)
        F_VER.write_text(json.dumps({"tag": tag, "variante": v, "exe": str(exe), "fecha": time.strftime("%Y/%m/%d")}),
                         encoding="utf-8")
        shutil.rmtree(tmp, ignore_errors=True)
        for d in DIR_BIN.glob("bin_*"):
            if d != nuevo:
                shutil.rmtree(d, ignore_errors=True)
        _tarea(tid, "hecho", 1.0, f"llama.cpp {tag} ({v})")
        return True
    except Exception as e:
        _tarea(tid, "error", None, f"{type(e).__name__}: {str(e)[:220]}")
        return False


# ------------------------------------------------------------------ modelos
def _es_gguf(p):
    try:
        with open(p, "rb") as f:
            return f.read(4) == b"GGUF"
    except OSError:
        return False


def _limpio(n):
    return re.sub(r"[^\w.+-]", "-", n).strip("-.") or "modelo"


def _enlaces():
    try:
        return json.loads((DIR_MOD / "enlaces.json").read_text(encoding="utf-8"))
    except Exception:
        return {}


def _guardar_enlaces(e):
    DIR_MOD.mkdir(parents=True, exist_ok=True)
    (DIR_MOD / "enlaces.json").write_text(json.dumps(e, ensure_ascii=False, indent=1), encoding="utf-8")


def modelos():
    """{nombre: {ruta, gb, vision, mmproj, fuera}}: lo que hay en modelos_locales/ y lo que FreeSilience usa donde está."""
    out = {}
    if DIR_MOD.is_dir():
        for p in sorted(DIR_MOD.glob("*.gguf")):
            if p.name.endswith((".mmproj.gguf", ".draft.gguf", ".lora.gguf")):
                continue
            pr = p.with_name(p.stem + ".mmproj.gguf")
            out[p.stem] = {"ruta": str(p), "gb": round(p.stat().st_size / 1e9, 1), "vision": pr.exists(),
                           "mmproj": str(pr) if pr.exists() else "", "fuera": False}
    for n, e in _enlaces().items():                      # modelos de otro disco: se usan en su sitio, sin copiarlos
        p = Path(e.get("ruta", ""))
        if n not in out and p.is_file():
            pr = e.get("mmproj") if e.get("mmproj") and Path(e["mmproj"]).is_file() else ""
            out[n] = {"ruta": str(p), "gb": round(p.stat().st_size / 1e9, 1), "vision": bool(pr), "mmproj": pr, "fuera": True}
    return dict(sorted(out.items(), key=lambda x: x[0].lower()))


def _enlazar(origen, destino):
    """Deja `origen` en `destino` sin ocupar el doble si están en el mismo disco (enlace duro); si no, lo copia."""
    destino.parent.mkdir(parents=True, exist_ok=True)
    if destino.exists():
        if destino.stat().st_size == Path(origen).stat().st_size:
            return
        destino.unlink()
    try:
        os.link(origen, destino)
    except OSError:
        tmp = destino.with_name(destino.name + ".parte")
        shutil.copyfile(origen, tmp)
        os.replace(tmp, destino)


def _dir_ollama():
    cands = [os.environ.get("OLLAMA_MODELS")]
    if WIN:                                              # la variable puede estar definida después de abrir FreeSilience
        try:
            import winreg
            for raiz, sub in ((winreg.HKEY_CURRENT_USER, "Environment"),
                              (winreg.HKEY_LOCAL_MACHINE, r"SYSTEM\CurrentControlSet\Control\Session Manager\Environment")):
                try:
                    with winreg.OpenKey(raiz, sub) as k:
                        cands.append(os.path.expandvars(winreg.QueryValueEx(k, "OLLAMA_MODELS")[0]))
                except OSError:
                    pass
        except ImportError:
            pass
    cands.append(Path.home() / ".ollama" / "models")
    if not WIN and sys.platform != "darwin":
        cands.append("/usr/share/ollama/.ollama/models")
    for c in cands:
        if c and (Path(c) / "manifests").is_dir():
            return Path(c)
    return None


def en_ollama():
    """Modelos que Ollama tiene en el disco (se leen sus ficheros; no hace falta que Ollama esté abierto ni instalado)."""
    d = _dir_ollama()
    out = []
    if not d:
        return out
    for mf in sorted((d / "manifests").rglob("*")):
        if not mf.is_file():
            continue
        try:
            capas = json.loads(mf.read_text(encoding="utf-8")).get("layers") or []
        except Exception:
            continue
        rel = mf.relative_to(d / "manifests").parts
        if len(rel) < 3:
            continue
        nombre = ("" if rel[-3] == "library" else rel[-3] + "/") + rel[-2] + ":" + rel[-1]

        def blob(tipo):
            c = next((x for x in capas if x.get("mediaType", "").endswith(tipo)), None)
            p = d / "blobs" / c["digest"].replace(":", "-") if c and c.get("digest") else None
            return p if p and p.is_file() else None
        m = blob(".image.model")
        if not m or not _es_gguf(m):
            continue
        dest = _limpio(nombre.replace("/", "-").replace(":", "-"))
        out.append({"nombre": nombre, "destino": dest, "gb": round(m.stat().st_size / 1e9, 1), "ruta": str(m),
                    "proyector": str(blob(".image.projector") or ""), "traido": (DIR_MOD / (dest + ".gguf")).exists()})
    return out


def traer_de_ollama(tid=None, nombres=None):
    try:
        lista = [m for m in en_ollama() if not nombres or m["nombre"] in nombres]
        if not lista:
            raise RuntimeError("no hay modelos de Ollama en este ordenador")
        for i, m in enumerate(lista):
            _tarea(tid, "importando", i / len(lista), m["nombre"])
            _enlazar(m["ruta"], DIR_MOD / (m["destino"] + ".gguf"))
            if m["proyector"]:
                _enlazar(m["proyector"], DIR_MOD / (m["destino"] + ".mmproj.gguf"))
        _tarea(tid, "hecho", 1.0, f"{len(lista)} modelos de Ollama ya son de FreeSilience")
        return True
    except Exception as e:
        _tarea(tid, "error", None, f"{type(e).__name__}: {str(e)[:220]}")
        return False


def _mismo_disco(a, b):
    try:
        b.mkdir(parents=True, exist_ok=True)
        return os.stat(a).st_dev == os.stat(b).st_dev
    except OSError:
        return False


def _carpetas_gguf():
    """Carpetas donde otros programas guardan modelos GGUF (LM Studio y sus apps, Jan, GPT4All…)."""
    h = Path.home()
    c = [("LM Studio", h / ".lmstudio" / "models"), ("LM Studio", h / ".cache" / "lm-studio" / "models"),
         ("Jan", h / "jan" / "models"), ("Jan", Path(os.environ.get("APPDATA", h)) / "Jan" / "data" / "models"),
         ("GPT4All", Path(os.environ.get("LOCALAPPDATA", h)) / "nomic.ai" / "GPT4All")]
    try:
        d = json.loads((h / ".lmstudio" / "settings.json").read_text(encoding="utf-8")).get("downloadsFolder")
        if d:
            c.insert(0, ("LM Studio", Path(d)))
    except Exception:
        pass
    visto, out = set(), []
    for n, p in c:
        if p.is_dir() and str(p).lower() not in visto:
            visto.add(str(p).lower())
            out.append((n, p))
    return out


def en_disco():
    """Modelos GGUF que hay en el equipo descargados con otros programas."""
    mios = modelos()
    rutas = {os.path.normcase(m["ruta"]) for m in mios.values()}
    tam = {(k, os.path.getsize(m["ruta"])) for k, m in mios.items()}
    out = []
    for origen, base in _carpetas_gguf():
        for p in sorted(base.rglob("*.gguf")):
            n = p.name.lower()
            try:
                t = p.stat().st_size
            except OSError:
                continue
            if "mmproj" in n or "embed" in n or t < 150e6 or re.search(r"-0000[2-9]-of-", n):
                continue
            pr = next((x for x in p.parent.glob("*mmproj*.gguf")), None)
            dest = _limpio(p.stem)
            out.append({"nombre": p.stem, "destino": dest, "origen": origen, "gb": round(t / 1e9, 1), "ruta": str(p),
                        "proyector": str(pr or ""), "traido": os.path.normcase(str(p)) in rutas or (dest, t) in tam})
    return out


def traer_de_disco(tid=None, rutas=None):
    """Pone en FreeSilience los modelos de otros programas: enlace si están en el mismo disco; si no, se usan donde están."""
    try:
        lista = [m for m in en_disco() if (not rutas or m["ruta"] in rutas) and not m["traido"]]
        enl = _enlaces()
        for i, m in enumerate(lista):
            _tarea(tid, "importando", i / max(1, len(lista)), m["nombre"])
            if _mismo_disco(m["ruta"], DIR_MOD):
                _enlazar(m["ruta"], DIR_MOD / (m["destino"] + ".gguf"))
                if m["proyector"]:
                    _enlazar(m["proyector"], DIR_MOD / (m["destino"] + ".mmproj.gguf"))
            else:
                enl[m["destino"]] = {"ruta": m["ruta"], "mmproj": m["proyector"], "origen": m["origen"]}
        _guardar_enlaces(enl)
        _tarea(tid, "hecho", 1.0, f"{len(lista)} modelos añadidos a FreeSilience")
        return True
    except Exception as e:
        _tarea(tid, "error", None, f"{type(e).__name__}: {str(e)[:220]}")
        return False


# ------------------------------------------------------------------ buscador
def _get(url, cab=None, t=20):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "FreeSilience", **(cab or {})}), timeout=t).read()


def buscar(q, limite=14):
    """Busca modelos descargables en Hugging Face (GGUF) y en la biblioteca de Ollama. [] si no hay red."""
    import html
    import urllib.parse
    q = (q or "").strip()
    out, hilos = {"hf": [], "ollama": []}, []

    def hf():
        try:
            u = f"{HF}/api/models?filter=gguf&sort=downloads&direction=-1&limit={limite}" + \
                (("&search=" + urllib.parse.quote(q)) if q else "")
            for m in json.loads(_get(u)):
                if m.get("private") or m.get("gated") or (m.get("pipeline_tag") or "text-generation") not in (
                        "text-generation", "image-text-to-text", "conversational", "text2text-generation", "any-to-any"):
                    continue
                out["hf"].append({"fuente": "hf", "id": m["id"], "nombre": m["id"].split("/")[-1].replace("-GGUF", "").replace("-gguf", ""),
                                  "autor": m["id"].split("/")[0], "descargas": m.get("downloads") or 0, "desc": "", "etiquetas": []})
        except Exception:
            pass

    def oll():
        try:
            h = _get("https://ollama.com/search?q=" + urllib.parse.quote(q)).decode("utf-8", "replace")
            for b in h.split('href="/library/')[1:limite + 1]:
                n = b.split('"', 1)[0]
                b = b.split("</a>", 1)[0]
                if not re.fullmatch(r"[\w.-]+", n):
                    continue
                if q and not any(w in (n + " " + b).lower() for w in q.lower().split()):
                    continue
                d = re.search(r"<p[^>]*>(.*?)</p>", b, re.S)
                desc = html.unescape(re.sub(r"<[^>]+>", "", d.group(1))).strip() if d else ""
                dl = re.search(r'title="([\d,.]+) downloads"', b)
                et = list(dict.fromkeys(re.findall(r">(vision|tools|thinking|cloud|embedding)</span>", b)))
                tam = [x for x in dict.fromkeys(re.findall(r">(\d+(?:\.\d+)?[bm])</span>", b))]
                if "embedding" in et or ("cloud" in et and not tam):
                    continue                             # solo en la nube de Ollama: no hay nada que descargar
                out["ollama"].append({"fuente": "ollama", "id": n, "nombre": n, "autor": "Ollama", "desc": desc[:200],
                                      "descargas": int(re.sub(r"\D", "", dl.group(1))) if dl else 0,
                                      "etiquetas": [x for x in et if x != "cloud"], "tamanos": tam[:8]})
        except Exception:
            pass
    for f in (hf, oll):
        t = threading.Thread(target=f, daemon=True)
        t.start()
        hilos.append(t)
    for t in hilos:
        t.join(25)
    return out["ollama"] + out["hf"]


def descargar_registro(tid, nombre):
    """Baja un modelo de la biblioteca de Ollama directamente de su registro (no hace falta tener Ollama)."""
    try:
        nombre = nombre.strip().lower()
        mod, _, tag = nombre.partition(":")
        esp = mod if "/" in mod else "library/" + mod
        base = f"https://registry.ollama.ai/v2/{esp}"
        _tarea(tid, "descargando", None, "consultando " + nombre)
        try:
            man = json.loads(_get(f"{base}/manifests/{tag or 'latest'}",
                                  {"Accept": "application/vnd.docker.distribution.manifest.v2+json"}))
        except urllib.error.HTTPError as e:
            if e.code == 404:
                raise RuntimeError("ese modelo no se puede descargar así: prueba eligiendo un tamaño o búscalo en Hugging Face")
            raise
        capas = man.get("layers") or []
        m = next((c for c in capas if c.get("mediaType", "").endswith(".image.model")), None)
        if not m:
            raise RuntimeError("ese modelo solo funciona en la nube de Ollama o no se puede descargar")
        dest = DIR_MOD / (_limpio(f"{mod.replace('/', '-')}-{tag or 'latest'}") + ".gguf")
        DIR_MOD.mkdir(parents=True, exist_ok=True)
        if not dest.exists():
            _bajar(f"{base}/blobs/{m['digest']}", dest,
                   lambda h, t: _tarea(tid, "descargando", h / t if t else None, f"{nombre} · {h / 1e9:.1f} de {t / 1e9:.1f} GB"))
        pr = next((c for c in capas if c.get("mediaType", "").endswith(".image.projector")), None)
        if pr and not dest.with_name(dest.stem + ".mmproj.gguf").exists():
            _bajar(f"{base}/blobs/{pr['digest']}", dest.with_name(dest.stem + ".mmproj.gguf"),
                   lambda h, t: _tarea(tid, "descargando", None, "proyector de imágenes"))
        if not _es_gguf(dest):
            dest.unlink(missing_ok=True)
            raise RuntimeError("ese modelo usa un formato propio de Ollama que no se puede usar fuera")
        _tarea(tid, "hecho", 1.0, f"{dest.stem} listo en FreeSilience")
        return dest.stem
    except Exception as e:
        _tarea(tid, "error", None, f"{type(e).__name__}: {str(e)[:220]}")
        return None


def anadir(ruta, nombre=None):
    p = Path(str(ruta).strip().strip('"')).expanduser()
    if not p.is_file() or not _es_gguf(p):
        raise ValueError("Ese archivo no es un modelo GGUF.")
    dest = DIR_MOD / (_limpio(nombre or p.stem) + ".gguf")
    _enlazar(p, dest)
    return dest.stem


def descargar_hf(tid, repo, archivo=None, cuant="Q4_K_M", nombre=None):
    """Baja un GGUF de Hugging Face a modelos_locales/. Sin `archivo` elige el de la cuantización pedida."""
    try:
        repo = repo.strip().strip("/")
        repo = re.sub(r"^(https?://)?(hf\.co|huggingface\.co)/", "", repo)
        if ":" in repo:
            repo, cuant = repo.split(":", 1)
        _tarea(tid, "descargando", None, "consultando " + repo)
        info = json.loads(urllib.request.urlopen(urllib.request.Request(f"{HF}/api/models/{repo}",
                                                                        headers={"User-Agent": "FreeSilience"}), timeout=30).read())
        fs = [s["rfilename"] for s in info.get("siblings") or [] if s.get("rfilename", "").lower().endswith(".gguf")]
        ggufs = [f for f in fs if "mmproj" not in f.lower() and not re.search(r"-0000[2-9]-of-", f)]
        ggufs.sort(key=lambda f: bool(re.search(r"-\d{5}-of-", f)))        # primero los que vienen en un solo archivo
        if not ggufs:
            raise RuntimeError("ese repositorio no tiene archivos GGUF")
        if archivo:
            el = next((f for f in ggufs if f == archivo or f.endswith("/" + archivo)), None)
            if not el:
                raise RuntimeError("ese archivo no está en el repositorio")
        else:
            el = next((f for f in ggufs if cuant.lower() in f.lower()), None) or \
                next((f for f in ggufs if "q4" in f.lower()), None) or ggufs[0]
        if re.search(r"-00001-of-", el):
            raise RuntimeError("ese modelo viene troceado en varios archivos; elige otro repositorio")
        dest = DIR_MOD / (_limpio(nombre or Path(el).stem) + ".gguf")
        DIR_MOD.mkdir(parents=True, exist_ok=True)
        if not dest.exists():
            _bajar(f"{HF}/{repo}/resolve/main/{el}", dest,
                   lambda h, t: _tarea(tid, "descargando", h / t if t else None, f"{Path(el).name} · {h / 1e9:.1f} de {t / 1e9:.1f} GB"))
        pr = [f for f in fs if "mmproj" in f.lower()]
        if pr:                                           # modelo que ve imágenes: su proyector
            p = next((f for f in pr if "f16" in f.lower()), pr[0])
            pd = dest.with_name(dest.stem + ".mmproj.gguf")
            if not pd.exists():
                _bajar(f"{HF}/{repo}/resolve/main/{p}", pd, lambda h, t: _tarea(tid, "descargando", None, "proyector de imágenes"))
        if not _es_gguf(dest):
            dest.unlink(missing_ok=True)
            raise RuntimeError("lo descargado no es un modelo GGUF")
        _tarea(tid, "hecho", 1.0, f"{dest.stem} listo en FreeSilience")
        return dest.stem
    except Exception as e:
        _tarea(tid, "error", None, f"{type(e).__name__}: {str(e)[:220]}")
        return None


def borrar(nombre):
    m = modelos().get(nombre)
    if not m:
        raise ValueError("ese modelo no está en FreeSilience")
    if _S["modelo"] == nombre:
        parar()
    if m["fuera"]:                                       # está en la carpeta de otro programa: solo se deja de usar
        e = _enlaces()
        e.pop(nombre, None)
        _guardar_enlaces(e)
        return {"ok": True}
    p = Path(m["ruta"])
    p.unlink(missing_ok=True)
    p.with_name(p.stem + ".mmproj.gguf").unlink(missing_ok=True)
    return {"ok": True}


# ------------------------------------------------------------------ lo que aguanta este equipo
def memoria():
    """RAM en GB (para la página de Modelos)."""
    try:
        if WIN:
            import ctypes

            class M(ctypes.Structure):
                _fields_ = [("n", ctypes.c_ulong), ("c", ctypes.c_ulong), ("tf", ctypes.c_ulonglong), ("lf", ctypes.c_ulonglong),
                            ("a", ctypes.c_ulonglong), ("b", ctypes.c_ulonglong), ("d", ctypes.c_ulonglong),
                            ("e", ctypes.c_ulonglong), ("f", ctypes.c_ulonglong)]
            m = M()
            m.n = ctypes.sizeof(M)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m))
            return {"ram": round(m.tf / 1024 ** 3, 1), "ram_libre": round(m.lf / 1024 ** 3, 1)}
    except Exception:
        pass
    return {"ram": 0, "ram_libre": 0}


# ------------------------------------------------------------------ proceso (llama-server con opciones por defecto)
def _vivo():
    return _S["proc"] is not None and _S["proc"].poll() is None


def _parar_ya():
    p = _S["proc"]
    if p is not None:
        try:
            p.terminate()
            p.wait(8)
        except Exception:
            try:
                p.kill()
            except Exception:
                pass
        if _S["log"]:
            try:
                _S["log"].close()
            except Exception:
                pass
    _S.update(proc=None, modelo=None, ctx=0, puerto=0, log=None)


def parar():
    with _cv:
        _parar_ya()


def cortar():
    if _vivo():
        _S["proc"].kill()
        return True
    return False


def _arrancar(nombre):
    v = version()
    if not v:
        raise RuntimeError("Falta el motor local (llama.cpp). Instálalo en Modelos.")
    m = modelos().get(nombre)
    if not m:
        raise RuntimeError(f"El modelo «{nombre}» no está en FreeSilience. Descárgalo en Modelos.")
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        puerto = s.getsockname()[1]
    orden = [v["exe"], "-m", m["ruta"], "--host", "127.0.0.1", "--port", str(puerto), "-c", str(CTX), "-ngl", "99", "--jinja", "--no-webui"]
    if m["mmproj"]:
        orden += ["--mmproj", m["mmproj"]]
    DATOS.mkdir(parents=True, exist_ok=True)
    log = open(DATOS / "local_servidor.log", "w", encoding="utf-8", errors="replace")
    p = subprocess.Popen(orden, stdout=log, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, cwd=str(Path(v["exe"]).parent),
                         creationflags=0x08000000 if WIN else 0)
    _S.update(proc=p, modelo=nombre, ctx=CTX, puerto=puerto, log=log, ultimo=time.time())
    fin = time.time() + 300
    while time.time() < fin:
        if p.poll() is not None:
            _parar_ya()
            raise RuntimeError("El motor local no ha podido cargar el modelo (mira datos/local_servidor.log).")
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{puerto}/health", timeout=2) as r:
                if r.status == 200:
                    return
        except Exception:
            pass
        time.sleep(0.25)
    _parar_ya()
    raise RuntimeError("El motor local tarda demasiado en cargar el modelo.")


def ventana(nombre):
    return CTX


def _vigia():
    while True:
        time.sleep(30)
        with _cv:
            if _vivo() and not _S["activos"] and time.time() - _S["ultimo"] > REPOSO_S:
                _parar_ya()


_vigia_on = []


def llamar(p, modelo, mensajes, herramientas, al_texto, cancel, temperatura):
    if cancel is not None and cancel.is_set():
        raise prov.Cancelado()
    with _cv:
        if not _vigia_on:
            _vigia_on.append(1)
            threading.Thread(target=_vigia, daemon=True).start()
        if not (_vivo() and _S["modelo"] == modelo):
            while _S["activos"]:
                _cv.wait(1)
            _parar_ya()
            _arrancar(modelo)
        _S["activos"] += 1
        puerto = _S["puerto"]
    try:
        falso = {"nombre": p.get("nombre", "local"), "tipo": "openai", "base": f"http://127.0.0.1:{puerto}/v1", "clave": "x"}
        return prov._openai(falso, modelo, mensajes, herramientas, al_texto, cancel, temperatura)
    finally:
        with _cv:
            _S["activos"] -= 1
            _S["ultimo"] = time.time()
            _cv.notify_all()


def estado():
    v = version()
    return {"motor": ({"tag": v["tag"], "variante": v["variante"]} if v else None),
            "modelos": [{"nombre": k, **{a: b for a, b in x.items() if a not in ("ruta", "mmproj")}, "cabe": True}
                        for k, x in modelos().items()],
            "equipo": {**memoria(), "maximo": 0},
            "disco": [{k: m[k] for k in ("nombre", "destino", "origen", "gb", "traido")} for m in en_disco()],
            "cargado": _S["modelo"] if _vivo() else None, "ventana": _S["ctx"] if _vivo() else 0,
            "ollama": [{k: m[k] for k in ("nombre", "destino", "gb", "traido")} for m in en_ollama()],
            "carpeta": str(DIR_MOD)}
