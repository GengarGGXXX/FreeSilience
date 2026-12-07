# -*- coding: utf-8 -*-
"""Proveedores de modelos: API compatible OpenAI (OpenAI, DeepSeek, OpenRouter, LM Studio, Ollama, vLLM…) y Anthropic.
Mensajes internos en formato OpenAI; el contenido de usuario puede ser texto o lista de partes
{"type":"text","text":…} / {"type":"image","mime":…,"b64":…}. Con streaming (texto en directo) y herramientas."""
import json, re, threading, time, urllib.error, urllib.request, uuid

OPC = threading.local()                                  # opciones de la petición en curso (las fija cada chat en su hilo)
PRESUPUESTO = {"bajo": 2048, "medio": 8000, "alto": 24000}


def _razon():
    """"" = como siempre; "no" = sin pensamiento (ahorra); "bajo" | "medio" | "alto" = razonamiento extendido."""
    v = getattr(OPC, "razonar", "") or ""
    return v if v in ("no", "bajo", "medio", "alto") else ""

TIMEOUT = 900


class Cancelado(Exception):
    pass


def _req(url, cuerpo=None, cab=None, metodo=None):
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    return urllib.request.Request(url, datos, {"Content-Type": "application/json", **(cab or {})}, method=metodo)


_CERRADO = {}


def local_cerrado(url):
    """True si la URL es de este equipo y en su puerto no escucha nadie (comprobado en ≤0,4 s)."""
    m = re.match(r"https?://(localhost|127\.0\.0\.1|\[::1\])(?::(\d+))?(?:/|$)", url or "")
    if not m:
        return False
    k = m.group(0)
    if time.time() - _CERRADO.get(k, 0) < 5:             # recién comprobado: no se insiste en cada consulta
        return True
    import socket
    for h in {"localhost": ("127.0.0.1", "::1"), "127.0.0.1": ("127.0.0.1",), "[::1]": ("::1",)}[m.group(1)]:
        try:
            with socket.create_connection((h, int(m.group(2) or 80)), timeout=0.2):
                return False
        except OSError:
            pass
    _CERRADO[k] = time.time()
    return True


def http_json(url, cuerpo=None, cab=None, timeout=60, metodo=None):
    if local_cerrado(url):
        raise urllib.error.URLError(ConnectionRefusedError("no hay ningún programa escuchando en ese puerto de este equipo"))
    with urllib.request.urlopen(_req(url, cuerpo, cab, metodo), timeout=timeout) as f:
        b = f.read()
    return json.loads(b) if b.strip() else {}


def _cab(p):
    if p["tipo"] == "anthropic":
        return {"x-api-key": p.get("clave", ""), "anthropic-version": "2023-06-01"}
    return {"Authorization": "Bearer " + (p.get("clave") or "x")}


def _base(p):
    return (p.get("base") or "").rstrip("/")


def listar_modelos(p, timeout=15):
    if p["tipo"] == "cli":
        return []
    if p["tipo"] == "local":
        import local
        return sorted(local.modelos())
    if p["tipo"] == "anthropic":
        d = http_json(_base(p) + "/v1/models?limit=100", cab=_cab(p), timeout=timeout)
    else:
        d = http_json(_base(p) + "/models", cab=_cab(p), timeout=timeout)
    return sorted({m.get("id") for m in d.get("data", []) if m.get("id")})


# ------------------------------------------------------------------ conversión de mensajes
def _partes_openai(c):
    if isinstance(c, str):
        return c
    out = []
    for x in c:
        if x["type"] == "text":
            out.append({"type": "text", "text": x["text"]})
        elif x["type"] == "image":
            out.append({"type": "image_url", "image_url": {"url": f"data:{x['mime']};base64,{x['b64']}"}})
    return out


def _partes_anthropic(c):
    if isinstance(c, str):
        return c
    out = []
    for x in c:
        if x["type"] == "text":
            out.append({"type": "text", "text": x["text"]})
        elif x["type"] == "image":
            out.append({"type": "image", "source": {"type": "base64", "media_type": x["mime"], "data": x["b64"]}})
    return out


def texto_de(c):
    if isinstance(c, str):
        return c
    return "\n".join(x.get("text", "") for x in c if x.get("type") == "text")


def _a_openai(mensajes):
    out = []
    for m in mensajes:
        n = {"role": m["role"], "content": _partes_openai(m.get("content") or "")}
        # modelos locales que escriben las llamadas como texto (formato Hermes/Qwen): se les devuelve igual
        if m.get("tool_calls") and all(c["id"].startswith("txt_") for c in m["tool_calls"]):
            n["content"] = (texto_de(m.get("content") or "") + "\n" + "\n".join(
                "<tool_call>\n" + json.dumps({"name": c["function"]["name"], "arguments": _json_o_vacio(
                    c["function"].get("arguments"))}, ensure_ascii=False) + "\n</tool_call>" for c in m["tool_calls"])).strip()
            out.append(n)
            continue
        if m["role"] == "tool" and str(m.get("tool_call_id", "")).startswith("txt_"):
            out.append({"role": "user", "content": "<tool_response>\n" + texto_de(m["content"]) + "\n</tool_response>"})
            continue
        if m.get("tool_calls"):
            n["tool_calls"] = m["tool_calls"]
            n["content"] = n["content"] or None
        if m["role"] == "tool":
            n["tool_call_id"] = m["tool_call_id"]
        out.append(n)
    return out


def _a_anthropic(mensajes):
    # cada mensaje de sistema es un bloque aparte: así un prefijo que solo crece sigue acertando en la caché
    sistema = [texto_de(m["content"]) for m in mensajes if m["role"] == "system" and texto_de(m["content"]).strip()]
    msgs = []
    for m in mensajes:
        if m["role"] == "system":
            continue
        if m["role"] == "tool":
            bl = {"type": "tool_result", "tool_use_id": m["tool_call_id"], "content": texto_de(m["content"]) or "(vacío)"}
            if msgs and msgs[-1]["role"] == "user" and isinstance(msgs[-1]["content"], list) and \
                    all(b.get("type") == "tool_result" for b in msgs[-1]["content"]):
                msgs[-1]["content"].append(bl)         # varios resultados seguidos van en el mismo turno
            else:
                msgs.append({"role": "user", "content": [bl]})
            continue
        if m.get("tool_calls"):
            bl = ([{"type": "text", "text": texto_de(m["content"])}] if texto_de(m.get("content") or "") else []) + [
                {"type": "tool_use", "id": c["id"], "name": c["function"]["name"],
                 "input": _json_o_vacio(c["function"].get("arguments"))} for c in m["tool_calls"]]
            msgs.append({"role": "assistant", "content": bl})
            continue
        c = _partes_anthropic(m.get("content") or "")
        if not c:
            c = "(vacío)"
        if msgs and msgs[-1]["role"] == m["role"]:      # Anthropic exige alternancia user/assistant
            prev = msgs[-1]["content"]
            prev = [{"type": "text", "text": prev}] if isinstance(prev, str) else prev
            add = [{"type": "text", "text": c}] if isinstance(c, str) else c
            msgs[-1]["content"] = prev + add
        else:
            msgs.append({"role": m["role"], "content": c})
    if msgs and msgs[0]["role"] != "user":
        msgs.insert(0, {"role": "user", "content": "(inicio)"})
    return sistema, msgs


def _json_suelto(t):
    """Primer objeto JSON de un texto, tolerando llaves dobles ({{…}}) de algunas plantillas de modelos locales."""
    i = t.find("{")
    if i < 0:
        return None
    t = t[i:].strip()
    for cand in (t, t.replace("{{", "{", 1), re.sub(r"\}\}\s*$", "}", t.replace("{{", "{", 1))):
        try:
            d, _ = json.JSONDecoder().raw_decode(cand)
            if isinstance(d, dict):
                return d
        except Exception:
            continue
    return None


def _json_o_vacio(s):
    try:
        v = json.loads(s or "{}")
        return v if isinstance(v, dict) else {}
    except Exception:
        return {}


# ------------------------------------------------------------------ llamada con streaming
def _sse(resp, cancel):
    for ln in resp:
        if cancel is not None and cancel.is_set():
            raise Cancelado()
        ln = ln.decode("utf-8", "replace").strip()
        if not ln.startswith("data:"):
            continue
        d = ln[5:].strip()
        if d == "[DONE]":
            return
        try:
            yield json.loads(d)
        except Exception:
            continue


def llamar(p, modelo, mensajes, herramientas=None, al_texto=None, cancel=None, max_tokens=8000, temperatura=None,
           cache=None):
    """Devuelve (texto, llamadas_a_herramientas, uso). uso = {entrada, salida, cache_lectura, cache_escritura}; «entrada»
    incluye lo leído y lo escrito en caché. al_texto(delta) recibe el texto en directo. cache = {"ttl_1h": bool} activa
    las marcas de caché (solo las necesita Anthropic; el resto cachea el prefijo automáticamente)."""
    if p["tipo"] == "cli":                              # cuenta del usuario a través del programa oficial, sin clave
        raise ValueError("Las cuentas de Claude Code / Codex son una función de Silience Pro.")
    if p["tipo"] == "local":                            # modelo propio de FreeSilience: sin Ollama ni ningún otro programa
        import local
        return local.llamar(p, modelo, mensajes, herramientas, al_texto, cancel, temperatura)
    if p["tipo"] == "anthropic":
        return _anthropic(p, modelo, mensajes, herramientas, al_texto, cancel, max_tokens, temperatura, cache)
    return _openai(p, modelo, mensajes, herramientas, al_texto, cancel, temperatura)


# ------------------------------------------------------------------ Ollama (API propia)
class ContextoLleno(RuntimeError):
    """Lo enviado no cabe en la ventana del modelo: hay que resumir el historial y repetir."""


class SinMemoria(RuntimeError):
    """El modelo local no cabe en la memoria de la gráfica con la ventana pedida (ya se ha anotado un tope menor)."""


def _sin_memoria(msg):
    return bool(re.search(r"out[ -]of[ -]memory|cudaMalloc|failed to allocate|insufficient memory|not enough memory", msg or "", re.I))



def _uso_openai(u):
    u = u or {}
    det = u.get("prompt_tokens_details") or {}
    lec = det.get("cached_tokens") or u.get("prompt_cache_hit_tokens") or u.get("cached_tokens") or 0
    return {"entrada": u.get("prompt_tokens", 0), "salida": u.get("completion_tokens", 0), "cache_lectura": lec,
            "cache_escritura": det.get("cache_write_tokens") or 0}


def _openai(p, modelo, mensajes, herramientas, al_texto, cancel, temperatura):
    cuerpo = {"model": modelo, "messages": _a_openai(mensajes), "stream": True,
              "stream_options": {"include_usage": True}}
    if herramientas:
        cuerpo["tools"] = herramientas
    if temperatura is not None:
        cuerpo["temperature"] = temperatura
    nv = _razon()
    if nv and re.search(r"//(localhost|127\.0\.0\.1)", _base(p)):   # motor local (llama.cpp): plantilla con o sin pensamiento
        cuerpo["chat_template_kwargs"] = {"enable_thinking": nv != "no"}
    elif nv in PRESUPUESTO:
        cuerpo["reasoning_effort"] = {"bajo": "low", "medio": "medium", "alto": "high"}[nv]
    if getattr(OPC, "max_salida", 0):
        cuerpo["max_tokens"] = OPC.max_salida
    url = _base(p) + "/chat/completions"
    resp = None
    for intento in range(4):
        try:
            resp = urllib.request.urlopen(_req(url, cuerpo, _cab(p)), timeout=TIMEOUT)
            break
        except urllib.error.HTTPError as e:
            if e.code not in (400, 422) or intento == 3:
                raise
            msg = e.read()[:2000].decode("utf-8", "replace").lower()
            if "reasoning_effort" in cuerpo and "reason" in msg:
                cuerpo.pop("reasoning_effort")           # el modelo no razona: se pide sin esa opción
            elif "chat_template_kwargs" in cuerpo and ("template" in msg or "kwargs" in msg):
                cuerpo.pop("chat_template_kwargs")
            elif "stream_options" in cuerpo:
                cuerpo.pop("stream_options")             # algunos servidores no aceptan stream_options
            elif "tools" in cuerpo and "tool" in msg:
                cuerpo.pop("tools")                      # el modelo no admite herramientas: responde sin ellas
                if al_texto:
                    al_texto("[este modelo no admite herramientas; responde sin ellas]\n\n")
            else:
                raise urllib.error.HTTPError(e.url, e.code, msg[:400], e.headers, None)
    texto, calls, uso, oculto = [], {}, {"entrada": 0, "salida": 0, "cache_lectura": 0, "cache_escritura": 0}, False
    with resp:
        ctype = resp.headers.get("Content-Type", "")
        if "text/event-stream" not in ctype:            # el servidor ignoró stream: respuesta normal
            d = json.loads(resp.read())
            m = d["choices"][0]["message"]
            u = d.get("usage") or {}
            t = m.get("content") or ""
            if al_texto and t:
                al_texto(t)
            return t, m.get("tool_calls") or [], _uso_openai(u)
        for ev in _sse(resp, cancel):
            if ev.get("usage"):
                uso = _uso_openai(ev["usage"])
            for ch in ev.get("choices") or []:
                dl = ch.get("delta") or {}
                if dl.get("content"):
                    texto.append(dl["content"])
                    if "<tool_call" in dl["content"] or (len(texto) > 1 and "<tool_call" in texto[-2] + dl["content"]):
                        oculto = True                    # modelo local que escribe la llamada como texto: no se muestra
                    if al_texto and not oculto:
                        al_texto(dl["content"])
                for tc in dl.get("tool_calls") or []:
                    k = tc.get("index", len(calls))
                    c = calls.setdefault(k, {"id": "", "type": "function", "function": {"name": "", "arguments": ""}})
                    if tc.get("id"):
                        c["id"] = tc["id"]
                    f = tc.get("function") or {}
                    if f.get("name"):
                        c["function"]["name"] += f["name"]
                    if f.get("arguments"):
                        c["function"]["arguments"] += f["arguments"]
    lista = [calls[k] for k in sorted(calls)]
    txt = "".join(texto)
    if herramientas and not lista and "<tool_call>" in txt:      # formato Hermes/Qwen sin interpretar por el servidor
        for bloque in re.findall(r"<tool_call>(.*?)(?:</tool_call>|(?=<tool_call>)|$)", txt, re.S):
            d = _json_suelto(bloque)
            if d and d.get("name"):
                lista.append({"id": "", "type": "function", "function": {
                    "name": d["name"], "arguments": json.dumps(d.get("arguments") or d.get("parameters") or {},
                                                               ensure_ascii=False)}})
        txt = re.sub(r"<tool_call>.*?(</tool_call>|$)", "", txt, flags=re.S).strip()
    de_texto = bool(lista) and not calls
    for i, c in enumerate(lista):
        c["id"] = c["id"] or (f"txt_{uuid.uuid4().hex[:8]}" if de_texto else f"call_{i}")
    if not txt and not lista and not uso.get("salida"):
        raise RuntimeError("El modelo cerró la respuesta sin devolver nada. Si es un modelo local, puede que se haya "
                           "quedado sin memoria: prueba con uno más pequeño.")
    return txt, lista, uso


def _anthropic(p, modelo, mensajes, herramientas, al_texto, cancel, max_tokens, temperatura, cache=None):
    sistema, msgs = _a_anthropic(mensajes)
    cuerpo = {"model": modelo, "max_tokens": max_tokens, "messages": msgs, "stream": True}
    if sistema:
        cuerpo["system"] = [{"type": "text", "text": t} for t in sistema]
    if temperatura is not None:
        cuerpo["temperature"] = temperatura
    nv = _razon()
    if nv in PRESUPUESTO and not herramientas:          # con herramientas el pensamiento obliga a reenviar sus bloques: solo chat
        cuerpo["thinking"] = {"type": "enabled", "budget_tokens": PRESUPUESTO[nv]}
        cuerpo["max_tokens"] = max(max_tokens, PRESUPUESTO[nv] + 4000)
        cuerpo.pop("temperature", None)
    if herramientas:
        cuerpo["tools"] = [{"name": h["function"]["name"], "description": h["function"].get("description", ""),
                            "input_schema": h["function"]["parameters"]} for h in herramientas]
    resp = urllib.request.urlopen(_req(_base(p) + "/v1/messages", cuerpo, _cab(p)), timeout=TIMEOUT)
    texto, bloques, uso = [], {}, {"entrada": 0, "salida": 0, "cache_lectura": 0, "cache_escritura": 0}
    with resp:
        for ev in _sse(resp, cancel):
            t = ev.get("type")
            if t == "message_start":
                u = ev.get("message", {}).get("usage", {})
                uso["cache_lectura"] = u.get("cache_read_input_tokens", 0) or 0
                uso["cache_escritura"] = u.get("cache_creation_input_tokens", 0) or 0
                uso["entrada"] = (u.get("input_tokens", 0) or 0) + uso["cache_lectura"] + uso["cache_escritura"]
            elif t == "content_block_start":
                b = ev["content_block"]
                bloques[ev["index"]] = {"tipo": b["type"], "id": b.get("id"), "name": b.get("name"), "json": ""}
            elif t == "content_block_delta":
                dl = ev["delta"]
                if dl.get("type") == "text_delta":
                    texto.append(dl["text"])
                    if al_texto:
                        al_texto(dl["text"])
                elif dl.get("type") == "input_json_delta":
                    bloques[ev["index"]]["json"] += dl.get("partial_json", "")
            elif t == "message_delta":
                uso["salida"] = ev.get("usage", {}).get("output_tokens", uso["salida"])
            elif t == "error":
                raise RuntimeError(str(ev.get("error"))[:300])
    calls = [{"id": b["id"], "type": "function", "function": {"name": b["name"], "arguments": b["json"] or "{}"}}
             for _, b in sorted(bloques.items()) if b["tipo"] == "tool_use"]
    return "".join(texto), calls, uso
