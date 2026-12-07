# -*- coding: utf-8 -*-
"""Abre FreeSilience: arranca el servidor local y lo muestra en una ventana (pywebview) o en el navegador."""
import os, socket, sys, threading, time, webbrowser
from pathlib import Path

APP = Path(__file__).resolve().parent / "app"
sys.path.insert(0, str(APP))


def puerto_libre():
    for p in [int(os.environ.get("PILOTO_PUERTO", "8890"))] + list(range(18890, 19290, 4)):
        with socket.socket() as s:
            try:
                s.bind(("127.0.0.1", p))
                return p
            except OSError:
                continue
    raise SystemExit("No hay ningún puerto libre")


os.environ["PILOTO_PUERTO"] = str(puerto_libre())
import app  # noqa: E402

threading.Thread(target=app.main, daemon=True).start()
url = f"http://127.0.0.1:{app.PUERTO}/"
for _ in range(50):
    try:
        socket.create_connection(("127.0.0.1", app.PUERTO), 0.2).close()
        break
    except OSError:
        time.sleep(0.1)
try:
    import webview
    webview.create_window("FreeSilience", url, width=1280, height=820)
    webview.start()
except ImportError:
    webbrowser.open(url)
    print(f"FreeSilience abierto en {url} (Ctrl+C para cerrar)")
    try:
        while True:
            time.sleep(3600)
    except KeyboardInterrupt:
        pass
finally:
    try:
        app.LOC.parar()
    except Exception:
        pass
