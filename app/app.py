# -*- coding: utf-8 -*-
"""FreeSilience · servidor local (solo 127.0.0.1). Chat con modelos locales o en la nube, conversaciones, adjuntos y
RAG moderno. Agentes, memoria, proyectos, consola, tableros y el resto del panel son de Silience Pro: aquí responden 402."""
import json, os, re, sys, threading, time, urllib.error, urllib.parse, uuid
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
import adjuntos as ADJ
import contexto as CX
import local as LOC
import modelos as MOD
import prov

DATOS = Path(os.environ.get("PILOTO_DATOS") or AQUI / "datos")
CONV, ADJD = DATOS / "conversaciones", DATOS / "adjuntos"
for _p in (DATOS, CONV, ADJD):
    _p.mkdir(parents=True, exist_ok=True)
F_CFG = DATOS / "config.json"
PUERTO = int(os.environ.get("PILOTO_PUERTO", "8890"))
HOSTS = {f"127.0.0.1:{PUERTO}", f"localhost:{PUERTO}"}
CONTACTO = "https://www.linkedin.com/in/arturo-hernandez-55aa21429/"
PRO = {"error": "Función de Silience Pro. FreeSilience incluye el chat, los modelos y el RAG básico.",
       "pro": True, "contacto": CONTACTO}
_lock = threading.RLock()

CFG_DEFECTO = {
    "proveedores": [
        {"nombre": "Local (FreeSilience)", "tipo": "local", "base": "", "clave": ""},
        {"nombre": "OpenAI", "tipo": "openai", "base": "https://api.openai.com/v1", "clave": ""},
        {"nombre": "Claude (Anthropic)", "tipo": "anthropic", "base": "https://api.anthropic.com", "clave": ""},
        {"nombre": "Gemini (Google)", "tipo": "openai", "base": "https://generativelanguage.googleapis.com/v1beta/openai", "clave": ""},
        {"nombre": "DeepSeek", "tipo": "openai", "base": "https://api.deepseek.com", "clave": ""},
        {"nombre": "OpenRouter", "tipo": "openai", "base": "https://openrouter.ai/api/v1", "clave": ""},
        {"nombre": "Ollama", "tipo": "openai", "base": "http://localhost:11434/v1", "clave": "ollama"},
        {"nombre": "LM Studio", "tipo": "openai", "base": "http://localhost:1234/v1", "clave": "lm-studio"},
    ],
    "por_defecto": {"proveedor": "Local (FreeSilience)", "modelo": ""},
    "nube": False, "idioma": "", "asistente_hecho": True,
    "memoria": {"umbral_tokens": 6000, "adjunto_en_linea_tokens": 8000},
    "opciones": {}, "razonamiento": {"nivel": "", "revisar": False}, "bloqueo": {"activo": False},
    "plantillas": [], "carpetas": [], "consola": {"activada": False}, "mcp": {}, "red": {"lan": False},
    "motor": {"modo": "off"}, "agente": {}, "edicion": "free",
}
AGENTES = [   # visibles para que se vea lo que hace Silience; solo «Asistente» funciona aquí
    {"id": "chat", "nombre": "Asistente", "icono": "chat", "desc": "Conversación con el modelo elegido.", "herramientas": []},
    {"id": "codigo", "nombre": "Programador", "icono": "code", "pro": True, "herramientas": ["pro"]},
    {"id": "autonomo", "nombre": "Autónomo en mi PC", "icono": "bot", "pro": True, "herramientas": ["pro"]},
    {"id": "investigador", "nombre": "Investigador", "icono": "search", "pro": True, "herramientas": ["pro"]},
    {"id": "revisor", "nombre": "Revisor", "icono": "eye", "pro": True, "herramientas": ["pro"]},
    {"id": "jefe", "nombre": "Coordinador", "icono": "users", "pro": True, "herramientas": ["pro"]},
]


def leer(f, defecto):
    try:
        return json.loads(Path(f).read_text(encoding="utf-8"))
    except Exception:
        return json.loads(json.dumps(defecto))


def escribir(f, obj):
    with _lock:
        tmp = Path(f).with_suffix(".tmp" + uuid.uuid4().hex[:4])
        tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf-8")
        tmp.replace(f)


def cfg():
    return {**CFG_DEFECTO, **leer(F_CFG, {})}


def es_nube(p):
    return p.get("tipo") != "local" and not re.search(r"//(localhost|127\.0\.0\.1|\[::1\])", p.get("base", ""))


def proveedor(nombre):
    for p in cfg()["proveedores"]:
        if p["nombre"] == nombre:
            if es_nube(p) and not cfg().get("nube"):
                raise ValueError(f"{nombre} es un servicio en la nube y están desactivados (Ajustes → Servicios en la nube).")
            return p
    raise ValueError(f"proveedor desconocido: {nombre}")


def ahora():
    return datetime.now().strftime("%Y/%m/%d %H:%M")


def _id_ok(x, n=12):
    if not re.fullmatch(r"[0-9a-f]{%d}" % n, str(x or "")):
        raise ValueError("identificador no válido")
    return x


def conv_leer(cid):
    return leer(CONV / f"{_id_ok(cid)}.json", None)


def conv_guardar(c):
    escribir(CONV / f"{c['id']}.json", c)


def _adj_valido(info):
    p = Path(info.get("ruta", "")).resolve()
    if DATOS.resolve() not in p.parents or not p.is_file():
        raise ValueError("adjunto no válido")
    return info


def adj_texto(clase, a):
    return ADJ.imagen_b64(a) if clase == "img" else (ADJ.texto_guardado(a) or "")


# ------------------------------------------------------------------ trabajos (respuesta en directo)
TRABAJOS = {}


class Trabajo:
    def __init__(self):
        self.id, self.eventos, self.estado = uuid.uuid4().hex[:16], [], "en curso"
        self.cancel, self.lock, self.t = threading.Event(), threading.Lock(), time.time()
        TRABAJOS[self.id] = self
        for k in [k for k, v in TRABAJOS.items() if v.estado != "en curso" and time.time() - v.t > 3600]:
            TRABAJOS.pop(k, None)

    def evento(self, e):
        with self.lock:
            self.eventos.append(e)


def _correr(tr, b):
    try:
        tarea_chat(tr, b)
        tr.estado = "hecho"
    except prov.Cancelado:
        tr.evento({"t": "error", "msg": getattr(tr, "corte", None) or "detenido por el usuario"})
        tr.estado = "detenido"
    except urllib.error.HTTPError as e:
        tr.evento({"t": "error", "msg": {401: "El proveedor ha rechazado la clave de API. Revísala en Ajustes.",
                                         404: "El proveedor no reconoce ese modelo.", 400: "El modelo ha rechazado la petición (¿no cabe en su ventana de contexto?).",
                                         429: "Has alcanzado el límite de uso del proveedor.",
                                         402: "La cuenta del proveedor no tiene saldo."}.get(e.code, f"Error {e.code} del proveedor.")})
        tr.estado = "error"
    except urllib.error.URLError:
        tr.evento({"t": "error", "msg": "No se puede conectar con el proveedor del modelo."})
        tr.estado = "error"
    except Exception as e:
        tr.evento({"t": "error", "msg": f"{type(e).__name__}: {str(e)[:400]}"})
        tr.estado = "error"
    tr.t = time.time()


def tarea_chat(tr, b):
    c = cfg()
    nombre_p, modelo = b.get("proveedor"), b.get("modelo")
    if not nombre_p or not modelo:
        raise ValueError("Elige un modelo antes de enviar.")
    p = proveedor(nombre_p)
    with _lock:
        conv = conv_leer(b["conv"]) if b.get("conv") else None
        if conv is None:
            conv = {"id": uuid.uuid4().hex[:12], "titulo": (b.get("mensaje") or "Conversación")[:60], "proyecto": None,
                    "creada": ahora(), "turnos": []}
        if b.get("editar_desde") is not None:
            i = int(b["editar_desde"])
            if not (0 <= i < len(conv["turnos"])) or conv["turnos"][i]["rol"] != "user":
                raise ValueError("ese mensaje no se puede editar")
            b["adjuntos"] = b.get("adjuntos") or conv["turnos"][i].get("adjuntos") or []
            conv["turnos"] = conv["turnos"][:i]
        if b.get("regenerar"):
            while conv["turnos"] and conv["turnos"][-1]["rol"] == "assistant":
                conv["turnos"].pop()
            if not conv["turnos"]:
                raise ValueError("nada que regenerar")
        else:
            adj = []
            for a in b.get("adjuntos") or []:
                a = dict(_adj_valido(a))
                if a.get("tipo") == "texto":
                    a["en_linea"] = a.get("tokens", 0) <= c["memoria"]["adjunto_en_linea_tokens"]
                adj.append(a)
            conv["turnos"].append({"rol": "user", "texto": b.get("mensaje") or "", "fecha": ahora(), "adjuntos": adj})
        conv_guardar(conv)
    tr.evento({"t": "conv", "conv": conv["id"], "titulo": conv["titulo"]})
    turnos = [t for t in conv["turnos"] if t["rol"] in ("user", "assistant")]
    fuentes = [{"titulo": a["nombre"], "fecha": t.get("fecha", ""), "texto": adj_texto("txt", a)}
               for t in turnos for a in t.get("adjuntos") or [] if a.get("tipo") == "texto" and not a.get("en_linea")]
    ventana = LOC.ventana(modelo) if p["tipo"] == "local" else 100_000
    sel = CX.construir("", turnos, fuentes, adj_texto, ventana, c["memoria"]["umbral_tokens"],
                       [n["texto"] for n in conv.get("notas") or [] if isinstance(n, dict)])
    tr.evento({"t": "contexto", "estrategia": sel["estrategia"], "nombre": CX.NOMBRES.get(sel["estrategia"]),
               "enviados": sel["tokens_enviados"], "sin_seleccion": sel["tokens_sin_seleccion"]})
    prov.OPC.razonar = b["razonar"] if b.get("razonar") is not None else (c.get("razonamiento") or {}).get("nivel", "")
    texto, _, uso = prov.llamar(p, modelo, sel["mensajes"], None, lambda d: tr.evento({"t": "texto", "d": d}), tr.cancel)
    tr.evento({"t": "final", "texto": texto})
    with _lock:
        conv = conv_leer(conv["id"]) or conv
        conv["turnos"].append({"rol": "assistant", "texto": texto, "fecha": ahora(), "agente": "chat",
                               "modelo": f"{nombre_p}::{modelo}", "estrategia": sel["estrategia"],
                               "tokens": {"enviados": sel["tokens_enviados"], "sin_seleccion": sel["tokens_sin_seleccion"], **(uso or {})}})
        conv_guardar(conv)
    tr.evento({"t": "fin", "conv": conv["id"], "idx": len(conv["turnos"]) - 1, "estrategia": sel["estrategia"],
               "tokens": sel["tokens_enviados"]})
    pregunta = (b.get("mensaje") or "")[:6000]
    threading.Thread(target=_apuntar, args=(conv["id"], p, modelo, pregunta, texto[:6000]), daemon=True).start()


def _apuntar(cid, p, modelo, pregunta, respuesta):
    """Notas del intercambio, en segundo plano y después de responder (memoria de la conversación, como Hermes / Mem0)."""
    try:
        prov.OPC.razonar, prov.OPC.max_salida = "no", 300
        t_, _, u_ = prov.llamar(p, modelo, [{"role": "system", "content": CX.SIS_NOTAS},
                                            {"role": "user", "content": f"User: {pregunta}\n\nAssistant: {respuesta}"}],
                                None, None, None, max_tokens=300)
        t_ = (t_ or "").strip()
        if not t_ or t_.upper().startswith("NONE"):
            t_ = ""
        with _lock:
            c_ = conv_leer(cid)
            if c_ is not None:
                if t_:
                    c_.setdefault("notas", []).append({"texto": t_[:2000], "fecha": ahora()})
                g_ = c_.setdefault("gasto_notas", {"entrada": 0, "salida": 0})
                for k_ in g_:
                    g_[k_] += int((u_ or {}).get(k_) or 0)
                conv_guardar(c_)
    except Exception:
        pass


# ------------------------------------------------------------------ modelos
_CACHE_MOD = {"t": 0, "v": None}


def modelos_todos(refrescar=False):
    if _CACHE_MOD["v"] is not None and not refrescar and time.time() - _CACHE_MOD["t"] < 60:
        return _CACHE_MOD["v"]
    provs, out = [p for p in cfg()["proveedores"] if cfg().get("nube") or not es_nube(p)], {}

    def uno(p):
        if p.get("tipo") == "local":
            ms = prov.listar_modelos(p)
            out[p["nombre"]] = {"estado": "ok" if LOC.version() or ms else "sin_motor", "modelos": ms, "local": True, "propio": True}
            return
        local = bool(re.search(r"//(localhost|127\.0\.0\.1)", p.get("base", "")))
        if not local and not p.get("clave"):
            out[p["nombre"]] = {"estado": "sin_clave", "modelos": [], "local": False}
            return
        try:
            ms = prov.listar_modelos(p, 5)
            if "api.deepseek.com" in p.get("base", ""):      # DeepSeek V4.1 Flash, el primero de la lista
                ms = ["deepseek-flash"] + [m for m in ms if m != "deepseek-flash"]
            out[p["nombre"]] = {"estado": "ok", "modelos": ms, "local": local}
        except Exception as e:
            out[p["nombre"]] = {"estado": "apagado" if local else "error", "modelos": [], "local": local, "detalle": type(e).__name__}
    hilos = [threading.Thread(target=uno, args=(p,), daemon=True) for p in provs]
    for h in hilos:
        h.start()
    for h in hilos:
        h.join(8)
    res = [{"proveedor": p["nombre"], **out.get(p["nombre"], {"estado": "error", "modelos": [], "local": False})} for p in provs]
    _CACHE_MOD.update(t=time.time(), v=res)
    return res


def _sin_secretos(c):
    c = json.loads(json.dumps(c))
    for p in c.get("proveedores") or []:
        if p.get("clave"):
            p["clave"] = "•••"
    return c


# ------------------------------------------------------------------ HTTP
ESTATICOS = {"/ui.css": "text/css", "/ui.js": "text/javascript", "/ui_paginas.js": "text/javascript",
             "/ui_i18n.js": "text/javascript",
             "/pro.js": "text/javascript", "/i18n_en.json": "application/json",
             "/i18n_zh.json": "application/json"}


class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def _enviar(self, code, cuerpo, tipo):
        self.send_response(code)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(cuerpo)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(cuerpo)

    def _json(self, code, obj):
        self._enviar(code, json.dumps(obj, ensure_ascii=False).encode(), "application/json; charset=utf-8")

    def _ok(self):
        return (self.headers.get("Host") or "") in HOSTS and self.client_address[0] in ("127.0.0.1", "::1")

    def do_GET(self):
        if not self._ok():
            return self._json(403, {"error": "solo desde este equipo"})
        u = urllib.parse.urlparse(self.path)
        r, q = u.path, urllib.parse.parse_qs(u.query)
        if r in ("/", "/index.html"):
            return self._enviar(200, (AQUI / "ui.html").read_bytes(), "text/html; charset=utf-8")
        if r in ("/piloto.ico", "/favicon.ico"):
            return self._enviar(200, (AQUI / "piloto.ico").read_bytes(), "image/x-icon")
        if r in ESTATICOS:
            return self._enviar(200, (AQUI / r[1:]).read_bytes(), ESTATICOS[r] + "; charset=utf-8")
        try:
            if r == "/api/config":
                return self._json(200, _sin_secretos(cfg()))
            if r == "/api/estado":
                return self._json(200, {"motor": "no incluido", "motor_local": False, "mcp": {}, "admin": False,
                                        "consola": False, "agentes_en_marcha": 0, "agentes_esperando": 0,
                                        "edicion": "free", "contacto": CONTACTO})
            if r == "/api/agentes":
                return self._json(200, AGENTES)
            if r in ("/api/flujos", "/api/proyectos", "/api/plantillas"):
                return self._json(200, [])
            if r == "/api/conversaciones":
                if (q.get("consola") or [""])[0] == "1" or (q.get("proyecto") or [""])[0] not in ("", "*"):
                    return self._json(200, [])
                L = []
                for mt, f in sorted(((f.stat().st_mtime, f) for f in CONV.glob("*.json")), key=lambda x: -x[0])[:500]:
                    c_ = leer(f, None)
                    if c_:
                        L.append({"id": c_["id"], "titulo": c_.get("titulo", ""), "proyecto": None, "modificada": int(mt),
                                  "agente": "chat", "modelo": None})
                return self._json(200, L)
            m = re.fullmatch(r"/api/conversacion/([0-9a-f]{12})", r)
            if m:
                return self._json(200, conv_leer(m.group(1)) or {})
            m = re.fullmatch(r"/api/trabajo/([0-9a-f]{16})", r)
            if m:
                tr = TRABAJOS.get(m.group(1))
                if not tr:
                    return self._json(404, {"error": "trabajo desconocido"})
                desde = int((q.get("desde") or ["0"])[0])
                with tr.lock:
                    ev = tr.eventos[desde:]
                return self._json(200, {"eventos": ev, "n": desde + len(ev), "estado": tr.estado})
            if r == "/api/modelos_todos":
                return self._json(200, modelos_todos((q.get("refrescar") or [""])[0] == "1"))
            m = re.fullmatch(r"/api/lista_modelos/(.+)", r)
            if m:
                try:
                    return self._json(200, prov.listar_modelos(proveedor(urllib.parse.unquote(m.group(1)))))
                except Exception as e:
                    return self._json(200, {"error": f"no se pudo listar ({type(e).__name__})"})
            if r == "/api/modelos_estado":
                return self._json(200, MOD.estado())
            if r == "/api/fastembed_lista":
                return self._json(200, MOD.supported_fastembed())
            if r == "/api/opciones":
                return self._json(200, {"opciones": {}, "razonamiento": cfg().get("razonamiento"), "bloqueo": {"activo": False}})
            if r.startswith("/api/"):
                return self._json(402, PRO)
            return self._json(404, {"error": "no existe"})
        except Exception as e:
            return self._json(400, {"error": f"{type(e).__name__}: {str(e)[:300]}"})

    def do_POST(self):
        if not self._ok() or self.headers.get("X-Piloto") != "1":
            return self._json(403, {"error": "petición no permitida"})
        r = urllib.parse.urlparse(self.path).path
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n > 300 * 1024 * 1024:
                return self._json(413, {"error": "demasiado grande"})
            b = json.loads(self.rfile.read(n) or b"{}")
        except ValueError:
            return self._json(400, {"error": "JSON no válido"})
        try:
            if r == "/api/chat":
                if (b.get("agente") or "chat") != "chat" or b.get("modo_agente") or b.get("proyecto") or b.get("consola"):
                    return self._json(402, PRO)
                tr = Trabajo()
                threading.Thread(target=_correr, args=(tr, b), daemon=True).start()
                return self._json(200, {"trabajo": tr.id})
            if r == "/api/cancelar":
                tr = TRABAJOS.get(b.get("trabajo"))
                if tr:
                    tr.cancel.set()
                return self._json(200, {"ok": True})
            if r == "/api/subir":
                if b.get("proyecto"):
                    return self._json(402, PRO)
                return self._json(200, ADJ.guardar(ADJD / datetime.now().strftime("%Y%m"), b["nombre"], b["b64"]))
            if r == "/api/borrar":
                (CONV / f"{_id_ok(b.get('conv'))}.json").unlink(missing_ok=True)
                return self._json(200, {"ok": True})
            if r == "/api/renombrar":
                if b.get("proyecto"):
                    return self._json(402, PRO)
                with _lock:
                    c_ = conv_leer(b["conv"])
                    c_["titulo"] = str(b.get("titulo") or "")[:120]
                    conv_guardar(c_)
                return self._json(200, {"ok": True})
            if r == "/api/config":                       # solo proveedores, nube, idioma y modelo por defecto
                with _lock:
                    c = leer(F_CFG, {})
                    viejo = {p["nombre"]: p for p in cfg()["proveedores"]}
                    if isinstance(b.get("proveedores"), list):
                        ps = []
                        for p in b["proveedores"]:
                            if isinstance(p, dict) and p.get("nombre") and p.get("tipo") in ("local", "openai", "anthropic"):
                                p = {k: str(p.get(k) or "") for k in ("nombre", "tipo", "base", "clave")}
                                if p["clave"] == "•••":
                                    p["clave"] = (viejo.get(p["nombre"]) or {}).get("clave", "")
                                ps.append(p)
                        c["proveedores"] = ps
                    for k in ("nube", "idioma", "por_defecto"):
                        if k in b:
                            c[k] = b[k]
                    escribir(F_CFG, c)
                _CACHE_MOD["v"] = None
                return self._json(200, {"ok": True})
            if r == "/api/valorar":
                with _lock:
                    c_ = conv_leer(b["conv"])
                    i = int(b.get("idx", -1))
                    if c_ and 0 <= i < len(c_["turnos"]):
                        c_["turnos"][i]["valor"] = b.get("valor")
                        conv_guardar(c_)
                return self._json(200, {"ok": True})
            if r == "/api/local":
                return self._json(200, MOD.local_accion(b))
            if r == "/api/modelos/descargar":
                return self._json(200, MOD.descargar(b["id"]))
            if r == "/api/modelos/cualquiera":
                return self._json(200, MOD.descargar_cualquiera(b))
            if r == "/api/modelos/borrar":
                return self._json(200, MOD.borrar(b["id"]))
            if r == "/api/recomendados":
                return self._json(200, MOD.instalar_recomendados())
            if r == "/api/componentes/instalar" and b.get("nombre") in MOD.COMPONENTES:
                return self._json(200, MOD.instalar_componente(b["nombre"]))
            return self._json(402, PRO)
        except Exception as e:
            return self._json(400, {"error": f"{type(e).__name__}: {str(e)[:300]}"})


def main():
    srv = ThreadingHTTPServer(("127.0.0.1", PUERTO), H)
    print(f"FreeSilience en http://127.0.0.1:{PUERTO}", flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    main()
