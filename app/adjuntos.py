# -*- coding: utf-8 -*-
"""Adjuntos: guardar, detectar tipo y extraer texto (txt/código/csv/json/html, PDF, Word, Excel, PowerPoint)."""
import base64, html, json, mimetypes, os, re, subprocess, sys, tempfile, uuid, zipfile
from pathlib import Path

IMAGEN = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp"}
TEXTO = {".txt", ".md", ".py", ".js", ".ts", ".tsx", ".jsx", ".json", ".csv", ".tsv", ".html", ".htm", ".css", ".xml",
         ".yml", ".yaml", ".toml", ".ini", ".cfg", ".log", ".sql", ".c", ".h", ".cpp", ".hpp", ".cs", ".java", ".kt",
         ".go", ".rs", ".rb", ".php", ".sh", ".bat", ".ps1", ".r", ".m", ".tex", ".bib", ".srt", ".vue", ".svelte",
         ".swift", ".dart", ".lua", ".pl", ".scala", ".ipynb", ".env.example", ".gitignore", ".dockerfile"}
MAX_BYTES = 60 * 1024 * 1024
PDF_MAX_PAG = 300                                       # páginas que se leen de un PDF; si tiene más, se avisa


def nombre_seguro(n):
    n = re.sub(r"[^\w.\- ]", "_", Path(n or "archivo").name).strip() or "archivo"
    return n[:120]


def guardar(carpeta, nombre, b64):
    datos = base64.b64decode(b64)
    if len(datos) > MAX_BYTES:
        raise ValueError("archivo demasiado grande (máx. 60 MB)")
    carpeta.mkdir(parents=True, exist_ok=True)
    aid = uuid.uuid4().hex[:10]
    f = carpeta / f"{aid}_{nombre_seguro(nombre)}"
    f.write_bytes(datos)
    return describir(f, aid, nombre_seguro(nombre))


def describir(f, aid=None, nombre=None):
    ext = f.suffix.lower()
    info = {"id": aid or uuid.uuid4().hex[:10], "nombre": nombre or f.name, "ruta": str(f), "bytes": f.stat().st_size}
    if ext in IMAGEN:
        info.update(tipo="imagen", mime=IMAGEN[ext])
    else:
        t = extraer_texto(f)
        info.update(tipo="texto" if t is not None else "binario", mime=mimetypes.guess_type(f.name)[0] or "",
                    tokens=(len(t) // 4 if t else 0))
        if t is not None:
            f.with_name(f.name + ".txt_extraido").write_text(t, encoding="utf-8")
    return info


def texto_guardado(info):
    f = Path(info["ruta"])
    g = f.with_name(f.name + ".txt_extraido")
    if g.exists():
        return g.read_text(encoding="utf-8", errors="replace")
    return extraer_texto(f)


def imagen_b64(info):
    return base64.b64encode(Path(info["ruta"]).read_bytes()).decode()


def _xml_texto(x):
    x = re.sub(r"</(w:p|a:p|row|si)>", "\n", x)
    x = re.sub(r"<(w:tab|w:br)[^>]*/>", "\t", x)
    return html.unescape(re.sub(r"<[^>]+>", "", x))


def extraer_texto(f):
    t = _extraer(f)
    if t and Path(f).suffix.lower() in (".pdf", ".docx", ".pptx", ".html", ".htm"):
        t = re.sub(r"[ \t]+\n", "\n", re.sub(r"\n{3,}", "\n\n", t))
    return t


def _pagina(p):
    try:
        return p.extract_text() or ""
    except Exception:                                    # una página dañada no impide leer las demás
        return ""


def _extraer(f):
    f = Path(f)
    ext = f.suffix.lower()
    try:
        if ext in TEXTO or ext == "":
            b = f.read_bytes()[:20_000_000]
            if b"\x00" in b[:4000]:
                return None
            t = b.decode("utf-8", errors="replace")
            if ext in (".html", ".htm"):
                t = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", t)
                t = html.unescape(re.sub(r"<[^>]+>", " ", t))
                t = re.sub(r"[ \t]+", " ", t)
            if ext == ".ipynb":
                import json
                nb = json.loads(t)
                t = "\n\n".join("".join(c.get("source", [])) for c in nb.get("cells", []))
            return t
        if ext == ".pdf":
            try:
                from pypdf import PdfReader
            except ImportError:
                return "[PDF: instala el componente 'pypdf' (Modelos y componentes) para leer su texto]"
            r = PdfReader(str(f))
            if r.is_encrypted and not r.decrypt(""):
                return "[PDF protegido con contraseña: quítale la protección para poder leerlo]"
            total = len(r.pages)
            lee = min(total, PDF_MAX_PAG)
            pags = [_pagina(p) for p in r.pages[:lee]]
            vacias = sum(1 for t in pags if len("".join(t.split())) < 40)
            if pags and vacias / len(pags) > 0.3:        # escaneado (o en buena parte): OCR local de las páginas sin texto
                if vacias == len(pags):
                    return "[PDF escaneado sin texto: el OCR de escaneos es una función de Silience Pro]"
            aviso = (f"\n\n[Aviso: este PDF tiene {total} páginas y no se han leído las últimas {total - lee}. "
                     f"Divide el archivo para leerlas.]" if total > lee else "")
            return "\n\n".join(f"[página {i + 1}]\n" + t for i, t in enumerate(pags)) + aviso
        if ext == ".docx":
            with zipfile.ZipFile(f) as z:
                return _xml_texto(z.read("word/document.xml").decode("utf-8", "replace"))
        if ext == ".pptx":
            with zipfile.ZipFile(f) as z:
                ns = sorted((n for n in z.namelist() if re.fullmatch(r"ppt/slides/slide\d+\.xml", n)),
                            key=lambda n: int(re.findall(r"\d+", n)[-1]))
                return "\n\n".join(f"[diapositiva {i + 1}]\n" + _xml_texto(z.read(n).decode("utf-8", "replace"))
                                   for i, n in enumerate(ns))
        if ext in (".xlsx", ".xlsm"):
            with zipfile.ZipFile(f) as z:
                comp = []
                if "xl/sharedStrings.xml" in z.namelist():
                    comp = [html.unescape(re.sub(r"<[^>]+>", "", s)) for s in
                            re.findall(r"<si>(.*?)</si>", z.read("xl/sharedStrings.xml").decode("utf-8", "replace"), re.S)]
                out = []
                for n in sorted(x for x in z.namelist() if re.fullmatch(r"xl/worksheets/sheet\d+\.xml", x)):
                    out.append(f"[hoja {n.split('/')[-1][:-4]}]")
                    for fila in re.findall(r"<row[^>]*>(.*?)</row>", z.read(n).decode("utf-8", "replace"), re.S):
                        celdas = []
                        for attrs, v in re.findall(r"<c([^>]*)>(?:.*?<v>(.*?)</v>)?.*?</c>", fila, re.S):
                            if 't="s"' in attrs and v.isdigit() and int(v) < len(comp):
                                v = comp[int(v)]
                            celdas.append(html.unescape(v or ""))
                        out.append("\t".join(celdas))
                return "\n".join(out)
    except Exception as e:
        return f"[no se pudo extraer el texto: {type(e).__name__}]"
    return None
