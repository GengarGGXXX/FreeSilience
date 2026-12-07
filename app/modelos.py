# -*- coding: utf-8 -*-
"""Modelos y componentes a la carta: nada viene instalado; cada usuario descarga lo que quiera.
- RAG gratuitos (embeddings y reordenadores ONNX vía fastembed, CPU, sin GPU).
- Modelos de lenguaje locales vía Ollama (catálogo + cualquier nombre de Ollama o GGUF de Hugging Face).
- Cualquier repositorio de Hugging Face (descarga a la carpeta modelos/hf) y archivos GGUF locales.
- Paquete del motor (solo si el motor está en este PC).
- Componentes Python opcionales (fastembed, pypdf, huggingface_hub)."""
import importlib, json, os, re, shutil, subprocess, sys, threading, time, urllib.request
from pathlib import Path

import prov
import local as LOC

AQUI = Path(__file__).resolve().parent
MODELOS = AQUI / "modelos"
FE_CACHE = MODELOS / "fastembed"
HF_DIR = MODELOS / "hf"
F_INST = MODELOS / "instalados.json"
MOTOR_LOCAL = False
MOTOR_CACHE = MODELOS / "motor"
OLLAMA = os.environ.get("OLLAMA_HOST", "http://localhost:11434").rstrip("/")
if not OLLAMA.startswith("http"):
    OLLAMA = "http://" + OLLAMA

CATALOGO = [
    # --- RAG (búsqueda semántica gratuita, local) ---
    {"id": "emb-multi", "grupo": "RAG", "tipo": "embedding", "repo": "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
     "nombre": "MiniLM multilingüe", "desc": "Búsqueda por significado en más de 50 idiomas. Ligero y rápido.",
     "gb": 0.22, "recomendado": True},
    {"id": "emb-potion", "grupo": "RAG", "tipo": "embedding", "repo": "minishlab/potion-multilingual-128M",
     "nombre": "Potion multilingüe", "desc": "El más rápido; algo menos preciso.", "gb": 0.51},
    {"id": "emb-e5", "grupo": "RAG", "tipo": "embedding", "repo": "intfloat/multilingual-e5-large",
     "nombre": "E5 grande multilingüe", "desc": "Más preciso, pero más lento y pesado.", "gb": 2.24},
    {"id": "emb-qwen3", "grupo": "RAG", "tipo": "embedding", "repo": "Qwen/Qwen3-Embedding-0.6B-Q",
     "nombre": "Qwen3 Embedding 0.6B", "desc": "Muy preciso y admite fragmentos largos.", "gb": 1.12},
    {"id": "emb-en", "grupo": "RAG", "tipo": "embedding", "repo": "BAAI/bge-small-en-v1.5",
     "nombre": "BGE pequeño", "desc": "Solo para textos en inglés. El más pequeño.", "gb": 0.07},
    {"id": "rr-m3", "grupo": "RAG", "tipo": "reranker", "repo": "BAAI/bge-reranker-v2-m3-int8",
     "nombre": "Reordenador BGE v2 M3", "desc": "Ordena los resultados por relevancia, en cualquier idioma.",
     "gb": 0.57, "recomendado": True},
    {"id": "rr-jina", "grupo": "RAG", "tipo": "reranker", "repo": "jinaai/jina-reranker-v2-base-multilingual",
     "nombre": "Reordenador Jina v2", "desc": "Alternativa multilingüe, más pesada.", "gb": 1.11},
    {"id": "rr-mini", "grupo": "RAG", "tipo": "reranker", "repo": "Xenova/ms-marco-MiniLM-L-6-v2",
     "nombre": "Reordenador MiniLM", "desc": "Solo para textos en inglés. El más pequeño.", "gb": 0.08},
    # --- modelos de lenguaje locales, propios de FreeSilience (GGUF de Hugging Face; no necesitan Ollama ni nada más) ---
    {"id": "loc-qwen3-1.7b", "grupo": "Modelos locales", "tipo": "local", "repo": "Qwen/Qwen3-1.7B-GGUF", "cuant": "Q8_0",
     "archivo": "qwen3-1.7b", "nombre": "Qwen3 1.7B", "desc": "Muy ligero: PC sin gráfica y con 8 GB de memoria. Sabe usar herramientas.", "gb": 1.8},
    {"id": "loc-qwen3-4b", "grupo": "Modelos locales", "tipo": "local", "repo": "Qwen/Qwen3-4B-GGUF",
     "archivo": "qwen3-4b", "nombre": "Qwen3 4B", "desc": "Ligero y capaz: 12-16 GB de memoria o gráfica de 4 GB. Sirve para agentes.", "gb": 2.5},
    {"id": "loc-nomic-embed", "grupo": "Modelos locales", "tipo": "local", "repo": "nomic-ai/nomic-embed-text-v1.5-GGUF", "cuant": "Q8_0",
     "archivo": "nomic-embed-text", "nombre": "nomic-embed-text 1.5", "desc": "Pequeño (0,15 GB): modelo de embeddings para búsquedas por significado.", "gb": 0.15},
    {"id": "loc-llama32-3b", "grupo": "Modelos locales", "tipo": "local", "repo": "bartowski/Llama-3.2-3B-Instruct-GGUF",
     "archivo": "llama-3.2-3b", "nombre": "Llama 3.2 3B", "desc": "Ligero: funciona en casi cualquier PC.", "gb": 2.0},
    {"id": "loc-gemma3-4b", "grupo": "Modelos locales", "tipo": "local", "repo": "ggml-org/gemma-3-4b-it-GGUF",
     "archivo": "gemma-3-4b", "nombre": "Gemma 3 4B", "desc": "Ligero y entiende imágenes.", "gb": 3.3, "vision": True},
    {"id": "loc-qwen3-8b", "grupo": "Modelos locales", "tipo": "local", "repo": "Qwen/Qwen3-8B-GGUF",
     "archivo": "qwen3-8b", "nombre": "Qwen3 8B",
     "desc": "Uso general. Sabe usar herramientas, así que sirve para los agentes.", "gb": 5.0, "recomendado": True},
    {"id": "loc-qwen25-coder-7b", "grupo": "Modelos locales", "tipo": "local", "repo": "bartowski/Qwen2.5-Coder-7B-Instruct-GGUF",
     "archivo": "qwen2.5-coder-7b", "nombre": "Qwen2.5 Coder 7B", "desc": "Especializado en programación.", "gb": 4.7},
    {"id": "loc-deepseek-r1-8b", "grupo": "Modelos locales", "tipo": "local", "repo": "unsloth/DeepSeek-R1-Distill-Llama-8B-GGUF",
     "archivo": "deepseek-r1-8b", "nombre": "DeepSeek-R1 8B", "desc": "Razona paso a paso antes de responder.", "gb": 4.9},
    {"id": "loc-gpt-oss-20b", "grupo": "Modelos locales", "tipo": "local", "repo": "ggml-org/gpt-oss-20b-GGUF",
     "cuant": "mxfp4", "archivo": "gpt-oss-20b", "nombre": "gpt-oss 20B",
     "desc": "El más capaz de la lista. Necesita unos 16 GB de memoria.", "gb": 12.1},
    # --- modelos grandes ---
    {"id": "loc-qwen38-27b", "grupo": "Modelos locales", "tipo": "local", "repo": "bartowski/Qwen3.8-27B-GGUF",
     "archivo": "qwen3.8-27b", "nombre": "Qwen 3.8 27B",
     "desc": "Uso general y agentes, de los más capaces en local. Unos 16 GB; en gráficas menores se baja una versión más comprimida.",
     "gb": 16.6},
    {"id": "loc-nemotron35-bolt-e4b", "grupo": "Modelos locales", "tipo": "local", "repo": "unsloth/NVIDIA-Nemotron-3.5-Bolt-E4B-GGUF",
     "cuant": "UD-Q4_K_XL", "archivo": "nemotron-3.5-bolt-e4b", "nombre": "Nemotron 3.5 Bolt E4B (NVIDIA)",
     "desc": "Pequeño y rápido (unos 4 GB activos), español, herramientas y matemáticas; base Gemma 4. Bueno para tareas sueltas y agentes ligeros.",
     "gb": 4.7},
    {"id": "loc-inkling2-mini", "grupo": "Modelos locales", "tipo": "local", "repo": "bartowski/thinkingmachines_Inkling-2-Mini-GGUF",
     "archivo": "inkling-2-mini", "nombre": "Inkling 2 Mini (26B)",
     "desc": "De Thinking Machines (20/11/2026), entiende imágenes. Arquitectura nueva: actualiza antes el motor local. "
             "Unos 15-18 GB según la versión.", "gb": 17.5, "vision": True},
]
COMPONENTES = {"fastembed": "fastembed", "pypdf": "pypdf", "huggingface_hub": "huggingface_hub"}

TAREAS = {}           # id -> {estado, progreso, mensaje}
_lock = threading.Lock()


def _leer_inst():
    try:
        return json.loads(F_INST.read_text(encoding="utf-8"))
    except Exception:
        return {}


def _marcar(clave, valor):
    with _lock:
        MODELOS.mkdir(parents=True, exist_ok=True)
        d = _leer_inst()
        if valor is None:
            d.pop(clave, None)
        else:
            d[clave] = valor
        F_INST.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")


def componente_ok(nombre):
    try:
        importlib.import_module(nombre)
        return True
    except Exception:
        return False


def _tam(carpeta):
    t = 0
    for r, _, fs in os.walk(carpeta):
        for f in fs:
            try:
                t += os.path.getsize(os.path.join(r, f))
            except OSError:
                pass
    return t


def _tarea(tid, estado, progreso=None, mensaje=""):
    TAREAS[tid] = {"estado": estado, "progreso": progreso, "mensaje": mensaje, "t": time.time()}


LOC.TAREA = _tarea
_EN_MARCHA = ("descargando", "instalando", "importando", "en cola")


def _hilo(tid, f, *a):
    if TAREAS.get(tid, {}).get("estado") in _EN_MARCHA:
        return {"tarea": tid}
    _tarea(tid, "en cola", None, "")
    threading.Thread(target=f, args=(tid,) + a, daemon=True).start()
    return {"tarea": tid}


def local_accion(b):
    """Modelos propios de FreeSilience. b = {accion: instalar_motor | traer_ollama | descargar | anadir | borrar | parar, ...}"""
    a = b.get("accion")
    if a == "instalar_motor":
        return _hilo("loc:motor", LOC.instalar, b.get("variante") or None)
    if a == "traer_ollama":
        return _hilo("loc:ollama", LOC.traer_de_ollama, b.get("nombres") or None)
    if a == "traer_disco":
        return _hilo("loc:disco", LOC.traer_de_disco, b.get("rutas") or None)
    if a == "buscar":
        return {"resultados": LOC.buscar(b.get("q") or "")}
    if a == "descargar_ollama":
        if not re.fullmatch(r"[\w./-]+(:[\w.-]+)?", (b.get("nombre") or "").strip()):
            raise ValueError("Nombre de modelo no válido.")
        return _hilo("x:" + str(time.time()), LOC.descargar_registro, b["nombre"])
    if a == "descargar":
        if not (b.get("repo") or "").strip():
            raise ValueError("Escribe el repositorio de Hugging Face (usuario/repositorio).")
        return _hilo("x:" + str(time.time()), LOC.descargar_hf, b["repo"], (b.get("archivo") or "").strip() or None,
                     (b.get("cuant") or "Q4_K_M").strip(), (b.get("nombre") or "").strip() or None)
    if a == "anadir":
        return {"ok": True, "nombre": LOC.anadir(b.get("ruta") or "", (b.get("nombre") or "").strip() or None)}
    if a == "borrar":
        return LOC.borrar(b.get("nombre") or "")
    if a == "parar":
        LOC.parar()
        return {"ok": True}
    raise ValueError("acción no válida")


# ------------------------------------------------------------------ Ollama
def ollama_modelos():
    try:
        d = prov.http_json(OLLAMA + "/api/tags", timeout=3)
        return {m["name"]: m.get("size", 0) for m in d.get("models", [])}
    except Exception:
        return None


def _pull_ollama(tid, nombre):
    try:
        req = urllib.request.Request(OLLAMA + "/api/pull", json.dumps({"model": nombre, "stream": True}).encode(),
                                     {"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=24 * 3600) as r:
            for ln in r:
                ev = json.loads(ln or b"{}")
                if ev.get("error"):
                    raise RuntimeError(ev["error"])
                tot, hecho = ev.get("total"), ev.get("completed")
                _tarea(tid, "descargando", (hecho / tot) if tot and hecho else None, ev.get("status", ""))
        _tarea(tid, "hecho", 1.0, "instalado en Ollama")
    except Exception as e:
        _tarea(tid, "error", None, f"{type(e).__name__}: {str(e)[:200]}")


def ollama_crear_desde_gguf(tid, nombre, ruta_gguf):
    try:
        exe = shutil.which("ollama")
        if not exe:
            raise RuntimeError("no se encuentra el programa ollama")
        mf = MODELOS / f"Modelfile_{nombre.replace(':', '_').replace('/', '_')}"
        MODELOS.mkdir(parents=True, exist_ok=True)
        mf.write_text(f'FROM "{ruta_gguf}"\n', encoding="utf-8")
        _tarea(tid, "importando", None, "creando el modelo en Ollama")
        r = subprocess.run([exe, "create", nombre, "-f", str(mf)], capture_output=True, text=True, timeout=3600)
        if r.returncode != 0:
            raise RuntimeError((r.stderr or r.stdout)[-300:])
        _tarea(tid, "hecho", 1.0, f"disponible en Ollama como {nombre}")
    except Exception as e:
        _tarea(tid, "error", None, f"{type(e).__name__}: {str(e)[:200]}")


# ------------------------------------------------------------------ RAG (fastembed) y Hugging Face
_SIN_RED = [False]


def hf_sin_red(si):
    """Pone Hugging Face en modo sin conexión (o lo quita). El motor trabaja sin red, para no quedarse esperando a
    internet con modelos que ya tiene; las descargas del catálogo la vuelven a abrir mientras duran."""
    for k in ("HF_HUB_OFFLINE", "TRANSFORMERS_OFFLINE"):
        if si:
            os.environ[k] = "1"
        else:
            os.environ.pop(k, None)
    try:
        import huggingface_hub
        huggingface_hub.constants.HF_HUB_OFFLINE = bool(si)
        try:
            from huggingface_hub.utils import reset_sessions
            reset_sessions()
        except Exception:
            pass
    except Exception:
        pass
    try:
        import transformers.utils.hub as _th
        _th._is_offline_mode = bool(si)
    except Exception:
        pass


class _con_red:
    def __enter__(self):
        _SIN_RED[0] = os.environ.get("HF_HUB_OFFLINE") == "1"
        if _SIN_RED[0]:
            hf_sin_red(False)

    def __exit__(self, *a):
        if _SIN_RED[0]:
            hf_sin_red(True)


def _descargar_fastembed(tid, item):
    with _con_red():
        return _descargar_fastembed_(tid, item)


def _descargar_fastembed_(tid, item):
    try:
        if not componente_ok("fastembed"):
            raise RuntimeError("falta el componente fastembed (instálalo en esta misma pantalla)")
        FE_CACHE.mkdir(parents=True, exist_ok=True)
        fin = threading.Event()

        def vigilar():
            base = _tam(FE_CACHE)
            while not fin.is_set():
                hecho = _tam(FE_CACHE) - base
                _tarea(tid, "descargando", min(0.99, hecho / (item.get("gb", 1) * 1e9)), f"{hecho / 1e6:.0f} MB")
                fin.wait(1.0)
        threading.Thread(target=vigilar, daemon=True).start()
        try:
            if item["tipo"] == "embedding":
                from fastembed import TextEmbedding
                m = TextEmbedding(item["repo"], cache_dir=str(FE_CACHE))
                list(m.embed(["prueba"]))
            else:
                from fastembed.rerank.cross_encoder import TextCrossEncoder
                m = TextCrossEncoder(item["repo"], cache_dir=str(FE_CACHE))
                list(m.rerank("prueba", ["prueba"]))
        finally:
            fin.set()
        _marcar(item["id"], {"tipo": item["tipo"], "repo": item["repo"]})
        _tarea(tid, "hecho", 1.0, "listo")
    except Exception as e:
        _tarea(tid, "error", None, f"{type(e).__name__}: {str(e)[:200]}")


def _descargar_hf(tid, repo, destino, patrones=None, gb=None, marca=None):
    with _con_red():
        return _descargar_hf_(tid, repo, destino, patrones, gb, marca)


def _descargar_hf_(tid, repo, destino, patrones=None, gb=None, marca=None):
    try:
        if not componente_ok("huggingface_hub"):
            raise RuntimeError("falta el componente huggingface_hub (instálalo en esta misma pantalla)")
        from huggingface_hub import snapshot_download
        destino.mkdir(parents=True, exist_ok=True)
        fin = threading.Event()

        def vigilar():
            base = _tam(destino)
            while not fin.is_set():
                hecho = _tam(destino) - base
                _tarea(tid, "descargando", min(0.99, hecho / (gb * 1e9)) if gb else None, f"{hecho / 1e6:.0f} MB")
                fin.wait(1.0)
        threading.Thread(target=vigilar, daemon=True).start()
        try:
            for k in range(6):
                try:
                    ruta = snapshot_download(repo, cache_dir=str(destino), allow_patterns=patrones, max_workers=4)
                    break
                except Exception:
                    if k == 5:
                        raise
                    time.sleep(5)
        finally:
            fin.set()
        if marca:
            _marcar(marca, {"tipo": "hf", "repo": repo, "ruta": ruta})
        _tarea(tid, "hecho", 1.0, f"descargado en {ruta}")
    except Exception as e:
        _tarea(tid, "error", None, f"{type(e).__name__}: {str(e)[:200]}")


def _pip(tid, paquete):
    try:
        _tarea(tid, "instalando", None, f"pip install {paquete}")
        r = subprocess.run([sys.executable, "-m", "pip", "install", "--disable-pip-version-check", "-q", paquete],
                           capture_output=True, text=True, timeout=1800)
        if r.returncode != 0:
            raise RuntimeError((r.stderr or r.stdout)[-300:])
        importlib.invalidate_caches()
        _tarea(tid, "hecho", 1.0, "instalado")
    except Exception as e:
        _tarea(tid, "error", None, f"{type(e).__name__}: {str(e)[:200]}")


# ------------------------------------------------------------------ API pública
def estado():
    inst = _leer_inst()
    oll = ollama_modelos()
    loc = LOC.estado()
    mios = {m["nombre"] for m in loc["modelos"]}
    items = []
    for it in CATALOGO:
        x = dict(it)
        if it["tipo"] == "local":
            x["instalado"] = it["archivo"] in mios
        elif it["tipo"] == "motor":
            x["instalado"] = it["id"] in inst or _motor_presente(it["repo"])
        else:
            x["instalado"] = it["id"] in inst
        x["tarea"] = TAREAS.get("cat:" + it["id"])
        items.append(x)
    extra = [{"id": k, **v} for k, v in inst.items() if not any(c["id"] == k for c in CATALOGO)]
    return {"catalogo": items, "otros": extra, "ollama": ("activo" if oll is not None else "no detectado"),
            "ollama_modelos": sorted(oll or {}), "componentes": {k: componente_ok(k) for k in COMPONENTES},
            "motor_local": MOTOR_LOCAL, "tareas": TAREAS, "local": loc}


def _motor_presente(repo):
    d = MOTOR_CACHE / ("models--" + repo.replace("/", "--")) / "snapshots"
    return d.exists() and any(d.iterdir())


def descargar(item_id):
    it = next((c for c in CATALOGO if c["id"] == item_id), None)
    if not it:
        raise ValueError("modelo desconocido")
    tid = "cat:" + item_id
    if TAREAS.get(tid, {}).get("estado") in ("descargando", "instalando", "importando", "en cola"):
        return {"tarea": tid}
    _tarea(tid, "en cola", None, "")
    if it["tipo"] == "local":
        f = _descargar_local, (tid, it)
    elif it["tipo"] == "motor":
        f = _descargar_hf, (tid, it["repo"], MOTOR_CACHE, it["patrones"], it["gb"], it["id"])
    else:
        f = _descargar_fastembed, (tid, it)
    threading.Thread(target=f[0], args=f[1], daemon=True).start()
    return {"tarea": tid}


def _descargar_local(tid, it):
    if not LOC.version():                               # la primera vez también hace falta el ejecutable
        if not LOC.instalar("loc:motor"):
            return _tarea(tid, "error", None, "no se pudo instalar el motor local: " + TAREAS["loc:motor"]["mensaje"])
    LOC.descargar_hf(tid, it["repo"], None, it.get("cuant", "Q4_K_M"), it["archivo"])


def descargar_cualquiera(b):
    """b = {tipo: ollama|hf|gguf|embedding|reranker, nombre/repo/ruta}"""
    tipo, tid = b.get("tipo"), "x:" + str(time.time())
    _tarea(tid, "en cola", None, "")
    if tipo == "ollama":                      # nombre de Ollama o «hf.co/usuario/repo:Q4_K_M» (cualquier GGUF de HF)
        if ollama_modelos() is None:
            raise ValueError("Ollama no está abierto. Instálalo desde https://ollama.com/download y ábrelo")
        threading.Thread(target=_pull_ollama, args=(tid, b["nombre"].strip()), daemon=True).start()
    elif tipo == "hf":
        repo = b["repo"].strip()
        pat = [p.strip() for p in (b.get("patrones") or "").split(",") if p.strip()] or None
        threading.Thread(target=_descargar_hf, args=(tid, repo, HF_DIR, pat, None, "hf:" + repo), daemon=True).start()
    elif tipo == "gguf":
        n = LOC.anadir(b["ruta"], (b.get("nombre") or "").strip() or None)      # pasa a ser un modelo propio de FreeSilience
        _tarea(tid, "hecho", 1.0, f"{n} listo en FreeSilience")
    elif tipo in ("embedding", "reranker"):
        repo = b["repo"].strip()
        it = {"id": f"{tipo}:{repo}", "tipo": tipo, "repo": repo, "gb": 1.0}
        threading.Thread(target=_descargar_fastembed, args=(tid, it), daemon=True).start()
    else:
        raise ValueError("tipo no válido")
    return {"tarea": tid}


def instalar_componente(nombre):
    if nombre not in COMPONENTES:
        raise ValueError("componente desconocido")
    tid = "pip:" + nombre
    _tarea(tid, "en cola", None, "")
    threading.Thread(target=_pip, args=(tid, COMPONENTES[nombre]), daemon=True).start()
    return {"tarea": tid}


def _recomendados(tid):
    try:
        for i, comp in enumerate(["huggingface_hub", "fastembed", "pypdf"]):
            if not componente_ok(comp):
                _tarea(tid, "instalando", i / 6, f"componente {comp}")
                _pip("pip:" + comp, COMPONENTES[comp])
                if TAREAS["pip:" + comp]["estado"] == "error":
                    raise RuntimeError(TAREAS["pip:" + comp]["mensaje"])
        for j, it in enumerate([c for c in CATALOGO if c.get("recomendado") and c["tipo"] in ("embedding", "reranker")]):
            if it["id"] in _leer_inst():
                continue
            _tarea(tid, "descargando", (3 + j) / 6, it["nombre"])
            _descargar_fastembed("cat:" + it["id"], it)
            if TAREAS["cat:" + it["id"]]["estado"] == "error":
                raise RuntimeError(TAREAS["cat:" + it["id"]]["mensaje"])
        _tarea(tid, "hecho", 1.0, "componentes y RAG recomendados instalados")
    except Exception as e:
        _tarea(tid, "error", None, f"{type(e).__name__}: {str(e)[:200]}")


def instalar_recomendados():
    tid = "recomendados"
    if TAREAS.get(tid, {}).get("estado") in ("instalando", "descargando", "en cola"):
        return {"tarea": tid}
    _tarea(tid, "en cola", 0, "")
    threading.Thread(target=_recomendados, args=(tid,), daemon=True).start()
    return {"tarea": tid}


def borrar(item_id):
    it = next((c for c in CATALOGO if c["id"] == item_id), None)
    if it and it["tipo"] == "local":
        return LOC.borrar(it["archivo"])
    inst = _leer_inst().get(item_id) or {}
    if inst.get("tipo") in ("embedding", "reranker") and FE_CACHE.exists():
        clave = inst["repo"].split("/")[-1].lower()
        for d in FE_CACHE.iterdir():
            n = d.name.lower()
            if d.is_dir() and n.startswith("models--") and clave in n:
                shutil.rmtree(d, ignore_errors=True)
    if inst.get("tipo") == "hf" and inst.get("ruta") and HF_DIR in Path(inst["ruta"]).parents:
        shutil.rmtree(Path(inst["ruta"]).parents[1], ignore_errors=True)
    _marcar(item_id, None)
    return {"ok": True}


def rag_instalados():
    """(repo de embeddings, repo de reordenador) instalados, prefiriendo los recomendados y luego el orden del catálogo."""
    inst = _leer_inst()
    def primero(tipo):
        orden = [c["id"] for c in CATALOGO if c["tipo"] == tipo] + [k for k in inst if k.startswith(tipo + ":")]
        for k in orden:
            if k in inst and inst[k].get("tipo") == tipo:
                return inst[k]["repo"]
        return None
    return primero("embedding"), primero("reranker")


def supported_fastembed():
    try:
        from fastembed import TextEmbedding
        from fastembed.rerank.cross_encoder import TextCrossEncoder
        return {"embedding": [m["model"] for m in TextEmbedding.list_supported_models()],
                "reranker": [m["model"] for m in TextCrossEncoder.list_supported_models()]}
    except Exception:
        return {"embedding": [], "reranker": []}
