/* FreeSilience · idioma de la interfaz. La interfaz se escribe en español; en los demás idiomas se traduce al vuelo lo que aparece
   en pantalla (textos, títulos, marcadores de posición y avisos) con el diccionario i18n_<idioma>.json (inglés, chino…).
   Nunca toca lo que escribe el usuario ni las respuestas de los modelos. */
'use strict';
(() => {
  let lang = '';
  try { lang = localStorage.getItem('fs_idioma') || ''; } catch (e) {}
  if (!lang) { const n = (navigator.language || 'es').toLowerCase(); lang = n.startsWith('es') ? 'es' : n.startsWith('zh') ? 'zh' : 'en'; }
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  window.AINT_IDIOMA = lang;
  window.cambiarIdioma = l => { try { localStorage.setItem('fs_idioma', l); } catch (e) {}
    fetch('/api/asistente/guardar', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Piloto': '1' }, body: JSON.stringify({ idioma: l }) })
      .finally(() => location.reload()); };
  if (lang === 'es') { window.tr = s => s; return; }
  let D = {};
  for (const l of [lang, 'en']) {                       // si falta el diccionario de ese idioma, inglés
    try { const x = new XMLHttpRequest(); x.open('GET', '/i18n_' + l + '.json', false); x.send(); if (x.status === 200) { D = JSON.parse(x.responseText); break; } } catch (e) {} }
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const largas = Object.keys(D).filter(k => k.length >= 6).sort((a, b) => b.length - a.length);
  const RX = largas.length ? new RegExp('(?<![\\p{L}\\p{N}])(?:' + largas.map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'gu') : null;   // palabras enteras
  const ES = /[a-záéíóúñ]/i;
  const tr = s => {
    if (!s || !ES.test(s)) return s;
    const t = s.trim();
    if (D[t]) return s.replace(t, D[t]);
    return RX ? s.replace(RX, m => D[m] || m) : s;
  };
  window.tr = tr;
  const NO = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA', 'KBD', 'SAMP']);
  const fueraAtr = el => !el || (el.closest && el.closest('.cuerpo,.msg.u,.tx-usuario,[contenteditable="true"],[data-sin-traducir],#xasis'));
  const fuera = el => fueraAtr(el) || (el.closest && el.closest('pre,code,textarea'));      // contenido; los atributos de un textarea sí se traducen
  const ATR = ['placeholder', 'title', 'aria-label'];
  const hecho = new WeakMap(), hechoA = new WeakMap();  // lo ya traducido no se vuelve a traducir (evita bucles)
  const atr = (el, a) => { const v = el.getAttribute(a); if (!v) return; const m = hechoA.get(el) || {}; if (m[a] === v) return;
    const w = tr(v); m[a] = w; hechoA.set(el, m); if (w !== v) el.setAttribute(a, w); };
  function nodo(n) {
    if (n.nodeType === 3) { if (hecho.get(n) === n.nodeValue) return; const p = n.parentElement; if (p && !NO.has(p.tagName) && !fuera(p)) { const v = tr(n.nodeValue); hecho.set(n, v); if (v !== n.nodeValue) n.nodeValue = v; } return; }
    if (n.nodeType !== 1 || fueraAtr(n)) return;
    for (const a of ATR) atr(n, a);
    if (n.tagName === 'INPUT' && /^(button|submit)$/i.test(n.type) && n.value) n.value = tr(n.value);
    if (NO.has(n.tagName) || fuera(n)) return;
    for (let c = n.firstChild; c; c = c.nextSibling) nodo(c);
  }
  const obs = new MutationObserver(ms => { for (const m of ms) {
    if (m.type === 'characterData') nodo(m.target);
    else if (m.type === 'attributes') { const v = m.target.getAttribute(m.attributeName); if (v && !fueraAtr(m.target)) atr(m.target, m.attributeName); }
    else m.addedNodes.forEach(nodo); } });
  const arrancar = () => { document.title = tr(document.title); nodo(document.body);
    obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR }); };
  if (document.body) arrancar(); else document.addEventListener('DOMContentLoaded', arrancar);
  for (const f of ['alert', 'confirm', 'prompt']) { const o = window[f].bind(window); window[f] = (m, ...r) => o(tr(String(m ?? '')), ...r); }
})();
