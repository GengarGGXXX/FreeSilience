# -*- coding: utf-8 -*-
"""FreeSilience · contexto: RAG moderno de referencia, sin memoria persistente.

Cuando la conversación y los documentos no caben:
  - Notas: tras cada respuesta, el modelo apunta en segundo plano los datos del intercambio (como Hermes o Mem0).
    Cuesta unos pocos cientos de tokens por turno y no retrasa la respuesta.
  - Selección: BM25 + embeddings densos (fastembed, opcional) con RRF (k=60) + reordenador (opcional), sobre notas y texto.
Presupuesto fijo de 8000 tokens (top-k clásico), más los últimos turnos literales.
No hay memoria entre conversaciones, ni aprendizaje por modelo, ni ajustes por evidencia: eso es Silience Pro."""
import hashlib, math, re, threading
from collections import Counter, OrderedDict

import modelos as MOD
import prov

NOMBRES = {"directo": "directo (cabe todo)", "rag": "RAG moderno (BM25 + denso + reordenador)", "rag_bm25": "RAG BM25"}
PRESUPUESTO, ULTIMOS = 8000, 6
SIS_NOTAS = ("Write concise notes with the facts, dates, numbers, names, preferences and decisions in this exchange, "
             "one per line. Notes only, no introduction. If there is nothing worth noting, answer NONE.")
MOTOR = {"estado": "no incluido"}                        # el motor de memoria es de Silience Pro


def liberar_motor():
    return False


def ntok(t):
    return max(1, len(t or "") // 4)


def trocear(fuentes, tam=900, solape=120):
    trozos = []
    for i, f in enumerate(fuentes):
        piezas = [f"{m['role']}: {m['content']}" for m in f.get("mensajes") or []] or [f.get("texto") or ""]
        buf, orden = "", 0
        for p in piezas:
            pos, fin = 0, len(p)
            while pos < fin:
                hueco = tam - len(buf)
                if fin - pos <= hueco:
                    buf += p[pos:] + "\n"
                    pos = fin
                else:
                    c = p.rfind(" ", pos, pos + hueco)
                    corte = c - pos if c != -1 else -1
                    corte = corte if corte > hueco // 2 else hueco
                    buf += p[pos:pos + corte]
                    pos += max(0, corte - solape) if (fin - pos) - corte > solape else corte
                if len(buf) >= tam * 0.8:
                    trozos.append({"texto": buf.strip(), "fuente": i, "orden": orden})
                    orden += 1
                    buf = ""
        if buf.strip():
            trozos.append({"texto": buf.strip(), "fuente": i, "orden": orden})
    return trozos


_PAL = re.compile(r"\w+", re.U)
_VACIAS = set("de la que el en y a los del se las por un para con no una su al lo como más pero sus le ya o este sí "
              "the of and to in is it that for on was with as be at by this have from or an are not you i".split())


def _toks(t):
    return [w for w in _PAL.findall(t.lower()) if w not in _VACIAS and len(w) > 1]


def bm25(trozos, pregunta, k1=1.5, b=0.75):
    N = len(trozos) or 1
    largos = [len(_toks(t["texto"])) for t in trozos]
    avg = sum(largos) / N or 1
    q = set(_toks(pregunta))
    if not q:
        return [0.0] * len(trozos)
    tfs = [Counter(w for w in _toks(t["texto"]) if w in q) for t in trozos]
    df = Counter(w for tf in tfs for w in tf)
    out = []
    for tf, L in zip(tfs, largos):
        s = 0.0
        for w in q:
            if tf[w]:
                idf = math.log(1 + (N - df[w] + 0.5) / (df[w] + 0.5))
                s += idf * tf[w] * (k1 + 1) / (tf[w] + k1 * (1 - b + b * L / avg))
        out.append(s)
    return out


class Denso:
    """Embeddings y reordenador gratuitos (fastembed, ONNX en CPU), si se han descargado en Modelos."""
    def __init__(self):
        self.m = self.r = self.repo_m = self.repo_r = None
        self.cache, self.lock = OrderedDict(), threading.Lock()

    def disponible(self):
        e, _ = MOD.rag_instalados()
        return bool(e) and MOD.componente_ok("fastembed")

    def _cargar(self):
        e, r = MOD.rag_instalados()
        if e and e != self.repo_m:
            from fastembed import TextEmbedding
            self.m, self.repo_m = TextEmbedding(e, cache_dir=str(MOD.FE_CACHE)), e
        if r and r != self.repo_r:
            from fastembed.rerank.cross_encoder import TextCrossEncoder
            self.r, self.repo_r = TextCrossEncoder(r, cache_dir=str(MOD.FE_CACHE)), r

    def puntuar(self, trozos, pregunta):
        import numpy as np
        with self.lock:
            self._cargar()
            claves = [hashlib.sha1((self.repo_m + t["texto"]).encode()).hexdigest() for t in trozos]
            falta = [i for i, k in enumerate(claves) if k not in self.cache]
            for i, v in zip(falta, self.m.passage_embed([trozos[i]["texto"] for i in falta], batch_size=64)):
                self.cache[claves[i]] = np.asarray(v, np.float32)
            while len(self.cache) > 50_000:
                self.cache.popitem(last=False)
            q = np.asarray(next(iter(self.m.query_embed([pregunta]))), np.float32)
            M = np.stack([self.cache[k] for k in claves])
            M = M / (np.linalg.norm(M, axis=1, keepdims=True) + 1e-9)
            return (M @ (q / (np.linalg.norm(q) + 1e-9))).tolist()

    def reordenar(self, pregunta, textos):
        with self.lock:
            self._cargar()
            return list(self.r.rerank(pregunta, textos)) if self.r else None


DENSO = Denso()


def seleccionar(fuentes, pregunta, presupuesto, hibrido):
    trozos = trocear(fuentes)
    if not trozos:
        return None
    lex = bm25(trozos, pregunta)
    cand = sorted(range(len(trozos)), key=lambda i: -lex[i])
    if hibrido:
        den = DENSO.puntuar(trozos, pregunta)
        rrf = Counter()
        for orden in (cand, sorted(range(len(trozos)), key=lambda i: -den[i])):
            for pos, i in enumerate(orden):
                rrf[i] += 1 / (60 + pos)
        cand = [i for i, _ in rrf.most_common(100)]
        sc = DENSO.reordenar(pregunta, [trozos[i]["texto"] for i in cand])
        if sc is not None:
            cand = [i for _, i in sorted(zip(sc, cand), key=lambda z: -z[0])]
    elegidos, usado = [], 0
    for i in cand:
        n = ntok(trozos[i]["texto"])
        if usado + n <= presupuesto:
            elegidos.append(i)
            usado += n
    if not elegidos:
        return None
    elegidos.sort(key=lambda i: (trozos[i]["fuente"], trozos[i]["orden"]))
    out, ult = [], None
    for i in elegidos:
        if trozos[i]["fuente"] != ult:
            f = fuentes[trozos[i]["fuente"]]
            out.append(f"\n### {f.get('titulo', 'fuente')} [{f.get('fecha', '')}]")
            ult = trozos[i]["fuente"]
        out.append(trozos[i]["texto"])
    return "\n".join(out).strip()


def _turno_a_msg(t, con_imagenes, adj_texto):
    if t["rol"] != "user":
        return {"role": "assistant", "content": t.get("texto") or ""}
    texto, partes = t.get("texto") or "", []
    for a in t.get("adjuntos") or []:
        if a.get("tipo") == "imagen":
            if con_imagenes:
                try:
                    partes.append({"type": "image", "mime": a["mime"], "b64": adj_texto("img", a)})
                except Exception:
                    texto += f"\n[imagen adjunta no disponible: {a['nombre']}]"
            else:
                texto += f"\n[imagen adjunta: {a['nombre']}]"
        elif a.get("tipo") == "texto" and a.get("en_linea"):
            texto += f"\n\n<archivo nombre=\"{a['nombre']}\">\n{adj_texto('txt', a)}\n</archivo>"
        elif a.get("tipo") == "texto":
            texto += f"\n[documento adjunto: {a['nombre']} — su parte relevante va en el contexto seleccionado]"
    return {"role": "user", "content": [{"type": "text", "text": texto}] + partes} if partes else {"role": "user", "content": texto}


def construir(sistema, turnos, fuentes, adj_texto, ventana, umbral=6000, notas=None):
    """Devuelve {mensajes, estrategia, tokens_enviados, tokens_sin_seleccion}."""
    hist = [_turno_a_msg(t, i >= len(turnos) - 4, adj_texto) for i, t in enumerate(turnos)]
    pregunta = prov.texto_de(hist[-1]["content"]) if hist else ""
    base = [{"role": "system", "content": sistema}] if sistema else []
    tok_h = [ntok(prov.texto_de(m["content"])) for m in hist]
    tok_f = sum(ntok(f.get("texto") or "") for f in fuentes)
    total = sum(tok_h) + tok_f + ntok(sistema)
    res = {"estrategia": "directo", "tokens_sin_seleccion": total}
    if total <= umbral:
        msgs = list(base)
        if fuentes:
            msgs.append({"role": "system", "content": "Documents:\n\n" + "\n\n".join(
                f"### {f.get('titulo', '')}\n{f.get('texto') or ''}" for f in fuentes)})
        res["mensajes"] = msgs + hist
    else:
        presupuesto = min(PRESUPUESTO, int(ventana * 0.35))
        recientes = hist[-ULTIMOS:]
        viejos = [{"titulo": "conversación", "fecha": "", "mensajes": [
            {"role": turnos[i]["rol"], "content": turnos[i].get("texto") or ""} for i in range(len(hist) - len(recientes))]}]
        hibrido = DENSO.disponible()
        todo = fuentes + (viejos if viejos[0]["mensajes"] else [])
        if notas:
            todo = [{"titulo": "notas", "fecha": "", "texto": "\n".join(notas)}] + todo
        sel = seleccionar(todo, pregunta, presupuesto, hibrido)
        res["estrategia"] = "rag" if hibrido else "rag_bm25"
        res["mensajes"] = base + ([{"role": "system", "content": "Relevant excerpts (selected by search):\n\n" + sel}]
                                  if sel else []) + recientes
    res["tokens_enviados"] = sum(ntok(prov.texto_de(m["content"])) for m in res["mensajes"])
    return res
