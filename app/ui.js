/* FreeSilience · interfaz (núcleo y conversación). Las páginas de gestión están en ui_paginas.js */
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

// ------------------------------------------------------------------ iconos
const ICONOS = {
  plus: '<path d="M12 5v14M5 12h14"/>', up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  stop: '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none"/>',
  clip: '<path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  chev: '<path d="M6 9l6 6 6-6"/>', check: '<path d="M20 6L9 17l-5-5"/>', x: '<path d="M18 6L6 18M6 6l12 12"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  redo: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  like: '<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>',
  dislike: '<path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  code: '<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',
  bot: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
  more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
  trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  plug: '<path d="M12 22v-5M9 8V2M15 8V2M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  term: '<path d="M4 17l6-6-6-6M12 19h8"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  layers: '<path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>',
  db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  zap: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01"/>',
  panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  arrow: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
};
const ic = (n, s = 16, cls = '') => `<svg class="ic ${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ICONOS.chat}</svg>`;
const ICONOS_AGENTE = ['chat', 'code', 'bot', 'search', 'eye', 'users', 'globe', 'file', 'term', 'star', 'zap', 'shield'];
const avatar = (a, g) => `<span class="avatar ${g ? 'g' : ''}">${a && ICONOS[a.icono] ? ic(a.icono, g ? 18 : 14) : esc((a && a.icono) || '') || ic('chat', g ? 18 : 14)}</span>`;

// ------------------------------------------------------------------ utilidades
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
async function api(r, body) {
  const o = { method: body !== undefined ? 'POST' : 'GET', headers: {} };
  if (body !== undefined) { o.headers['Content-Type'] = 'application/json'; o.headers['X-Piloto'] = '1'; o.body = JSON.stringify(body); }
  try {
    const x = await fetch(r, o); let j;
    try { j = await x.json(); } catch (e) { j = { error: 'El piloto devolvió una respuesta que no se puede leer.' }; }
    if (!x.ok && !(j && j.error)) j = { error: 'Error ' + x.status };
    return j;
  } catch (e) { return { error: 'No se puede conectar con el piloto. Comprueba que la ventana del programa sigue abierta.' }; }
}
// Seguimiento de un trabajo: si el piloto está ocupado y tarda en contestar, se insiste un rato antes de darlo por caído.
async function apiSeguir(r) {
  for (let i = 0; ; i++) {
    let x; try { x = await fetch(r); } catch (e) { x = null; }
    if (x) { try { const j = await x.json(); if (!x.ok && !(j && j.error)) return { error: 'Error ' + x.status }; return j; } catch (e) { return { error: 'El piloto devolvió una respuesta que no se puede leer.' }; } }
    if (i >= 80) return { error: 'No se puede conectar con el piloto. Comprueba que la ventana del programa sigue abierta.' };
    await new Promise(z => setTimeout(z, 1500));
  }
}
const nf = new Intl.NumberFormat('es-ES');
function tok(n) { n = n || 0; return n >= 10000 ? nf.format(Math.round(n / 1000)) + ' k' : n >= 1000 ? nf.format(Math.round(n / 100) / 10) + ' k' : nf.format(n); }
function aviso(msg, error) { const d = document.createElement('div'); d.className = 'aviso' + (error ? ' ko' : ''); msg = String(msg || ''); d.textContent = msg.charAt(0).toUpperCase() + msg.slice(1); $('#avisos').appendChild(d); setTimeout(() => d.remove(), error ? 6000 : 2600); }
function nombreModelo(m) { return (m || '').split('/').pop(); }

// diálogos
function dialogo({ titulo, html = '', botones = [], ancho, alAbrir }) {
  return new Promise(res => {
    const v = $('#velo');
    v.innerHTML = `<div class="dlg ${ancho ? 'ancho' : ''}" role="dialog" aria-modal="true"><h2>${esc(titulo)}</h2>${html}<div class="fila">${botones.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${esc(b.t)}</button>`).join('')}</div></div>`;
    v.style.display = 'flex';
    const cerrar = val => { v.style.display = 'none'; v.innerHTML = ''; document.removeEventListener('keydown', tecla); res(val); };
    const tecla = e => { if (e.key === 'Escape') cerrar(null); if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON') { const p = botones.findIndex(b => b.pri); if (p >= 0) { e.preventDefault(); $$('.dlg .fila .btn', v)[p].click(); } } };
    document.addEventListener('keydown', tecla);
    v.onclick = e => { if (e.target === v) cerrar(null); };
    $$('.dlg .fila .btn', v).forEach(b => b.onclick = () => { const def = botones[+b.dataset.i]; const r = def.valor ? def.valor(v) : def.v; if (r !== undefined && r !== false) cerrar(r); else if (def.v === null) cerrar(null); });
    const f = $('.dlg input,.dlg textarea,.dlg select', v), bs = $$('.dlg .fila .btn', v); (f || (bs[bs.length - 1].classList.contains('pel') ? bs[0] : bs[bs.length - 1])).focus(); if (f && f.select) f.select();
    if (alAbrir) alAbrir(v, cerrar);
  });
}
const confirmar = (titulo, texto, ok = 'Aceptar', peligro) => dialogo({ titulo, html: `<p>${esc(texto)}</p>`, botones: [{ t: 'Cancelar', v: null }, { t: ok, cls: peligro ? 'pel' : 'pri', v: true, pri: true }] });
const pedirTexto = (titulo, etiqueta, valor = '', ok = 'Guardar', ayuda = '') => dialogo({
  titulo, html: `<label class="campo"><span>${esc(etiqueta)}</span><input class="in" id="dlgIn" value="${esc(valor)}">${ayuda ? `<small>${esc(ayuda)}</small>` : ''}</label>`,
  botones: [{ t: 'Cancelar', v: null }, { t: ok, cls: 'pri', pri: true, valor: v => $('#dlgIn', v).value.trim() || false }]
});

// menú emergente
let menuAbierto = null;
function cerrarMenu() { if (!menuAbierto) return; menuAbierto.el.remove(); menuAbierto.marca.classList.remove('abierto', 'menu-abierto'); menuAbierto = null; }
function menu(boton, html, opciones = {}) {
  const mismo = menuAbierto && menuAbierto.boton === boton; cerrarMenu(); if (mismo) return null;
  const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu'); m.innerHTML = html;
  if (opciones.ancho) m.style.width = opciones.ancho + 'px';
  document.body.appendChild(m);
  const r = boton.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 10)) + 'px';
  if (opciones.arriba || (r.bottom + h + 8 > innerHeight && r.top > innerHeight / 2)) { m.style.bottom = (innerHeight - r.top + 6) + 'px'; m.style.maxHeight = Math.max(160, r.top - 16) + 'px'; }
  else { m.style.top = (r.bottom + 6) + 'px'; m.style.maxHeight = Math.max(160, innerHeight - r.bottom - 16) + 'px'; }
  const it = boton.closest('.item'), marca = it || boton; marca.classList.add(it ? 'menu-abierto' : 'abierto');
  menuAbierto = { el: m, boton, marca };
  const b = $('input', m); if (b) b.focus();
  return m;
}
document.addEventListener('mousedown', e => { if (menuAbierto && !menuAbierto.el.contains(e.target) && !(menuAbierto.boton && menuAbierto.boton.contains(e.target))) cerrarMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarMenu(); });
const mi = (act, icono, titulo, desc, sel, extra = '') => `<button class="mi ${extra.includes('pel') ? 'pel' : ''}" role="menuitem" data-act="${act}" ${extra.replace('pel', '')}>${icono ? ic(icono, 16) : ''}<span class="tx"><b>${esc(titulo)}</b>${desc ? `<span>${esc(desc)}</span>` : ''}</span>${sel ? ic('check', 16, 'ok') : ''}</button>`;

// ------------------------------------------------------------------ markdown
function mdLinea(t) {
  const g = []; const guarda = h => { g.push(h); return '\u0000' + (g.length - 1) + '\u0000'; };
  t = t.replace(/`([^`\n]+)`/g, (m, c) => guarda('<code>' + esc(c) + '</code>'));
  t = esc(t);
  t = t.replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, (m, a, u) => guarda(`<a href="${u}" target="_blank" rel="noopener noreferrer">${a}</a>`));
  t = t.replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;:!?])/g, (m, p, u) => p + guarda(`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`));
  t = t.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*\w])\*([^*\s][^*\n]*?)\*(?![*\w])/g, '$1<em>$2</em>').replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
  return t.replace(/\u0000(\d+)\u0000/g, (m, i) => g[+i]);
}
function md(src) {
  const L = String(src || '').replace(/\r/g, '').split('\n'); const out = []; let i = 0;
  const esLista = l => /^\s*([-*+]|\d+[.)])\s+/.test(l);
  const esBloque = l => /^(```|#{1,6}\s|>|\s*([-*+]|\d+[.)])\s+|\|)/.test(l) || /^\s*([-*_])\1{2,}\s*$/.test(l);
  while (i < L.length) {
    const l = L[i];
    if (/^\s*```/.test(l)) {
      const lang = l.replace(/^\s*```/, '').trim(); const b = []; i++;
      while (i < L.length && !/^\s*```\s*$/.test(L[i])) b.push(L[i++]); i++;
      out.push(`<div class="bloque"><div class="cab"><span>${esc(lang || 'código')}</span><button class="tbtn" data-act="copiarCodigo">${ic('copy', 13)}Copiar</button></div><pre><code>${esc(b.join('\n'))}</code></pre></div>`); continue;
    }
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,6})\s+(.*)$/))) { const n = Math.min(4, m[1].length); out.push(`<h${n}>${mdLinea(m[2].replace(/\s+#+\s*$/, ''))}</h${n}>`); i++; continue; }
    if (/^\s*([-*_])\1{2,}\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
    if (/^>/.test(l)) { const b = []; while (i < L.length && /^>/.test(L[i])) b.push(L[i++].replace(/^>\s?/, '')); out.push('<blockquote>' + md(b.join('\n')) + '</blockquote>'); continue; }
    if (/^\s*\|.*\|\s*$/.test(l) && i + 1 < L.length && /^\s*\|[\s:|-]+\|\s*$/.test(L[i + 1])) {
      const fila = x => x.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      let h = '<table><thead><tr>' + fila(l).map(c => '<th>' + mdLinea(c) + '</th>').join('') + '</tr></thead><tbody>'; i += 2;
      while (i < L.length && /^\s*\|.*\|\s*$/.test(L[i])) h += '<tr>' + fila(L[i++]).map(c => '<td>' + mdLinea(c) + '</td>').join('') + '</tr>';
      out.push(h + '</tbody></table>'); continue;
    }
    if (esLista(l)) {
      const pila = []; let h = '';
      while (i < L.length && (esLista(L[i]) || (/^\s{2,}\S/.test(L[i]) && pila.length))) {
        const mm = L[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
        if (!mm) { h += ' ' + mdLinea(L[i].trim()); i++; continue; }
        const nivel = Math.floor(mm[1].replace(/\t/g, '  ').length / 2), tipo = /\d/.test(mm[2]) ? 'ol' : 'ul';
        while (pila.length > nivel + 1) h += '</li></' + pila.pop() + '>';
        if (pila.length < nivel + 1) { while (pila.length < nivel + 1) { h += '<' + tipo + '>'; pila.push(tipo); } } else h += '</li>';
        h += '<li>' + mdLinea(mm[3].replace(/^\[ \]\s/, '☐ ').replace(/^\[x\]\s/i, '☑ ')); i++;
      }
      while (pila.length) h += '</li></' + pila.pop() + '>';
      out.push(h); continue;
    }
    const p = [l]; i++;
    while (i < L.length && L[i].trim() && !esBloque(L[i])) p.push(L[i++]);
    out.push('<p>' + p.map(mdLinea).join('<br>') + '</p>');
  }
  return out.join('');
}

// ------------------------------------------------------------------ estado
const S = { cfg: null, agentes: [], flujos: [], proys: [], convs: [], conv: null, convData: null, proy: null, vista: 'chat', pend: [], trabajo: null, modelos: null, est: {}, busca: '' };
const sel = Object.assign({ quien: 'agente:chat', prov: '', mod: '', modo: '', mem: 'auto' }, JSON.parse(localStorage.getItem('piloto_sel2') || '{}'));
const guardarSel = () => localStorage.setItem('piloto_sel2', JSON.stringify(sel));
const agentePorId = id => S.agentes.find(a => a.id === id);
const quien = () => { const [tipo, id] = sel.quien.split(':'); return tipo === 'flujo' ? { tipo, flujo: S.flujos.find(f => f.id === id) } : { tipo: 'agente', agente: agentePorId(id) || S.agentes[0] }; };
const proyecto = () => S.proys.find(p => p.id === S.proy);
const carpetas = () => [...((proyecto() || {}).carpetas || []), ...(S.cfg.carpetas || [])];
const NOMBRE_EST = { directo: '', completo: 'todo el contenido', motor: 'motor completo', motor_memoria: 'memoria del motor', rag_hibrido: 'búsqueda semántica', rag_bm25: 'búsqueda por palabras' };
const MODOS = { '': ['Según el agente', 'Usa los permisos con los que está configurado el agente.', 'sliders'], solo_lectura: ['Solo lectura', 'Puede leer y buscar, pero no cambia nada.', 'lock'], supervisado: ['Preguntar antes de actuar', 'Te pide permiso para escribir archivos o ejecutar comandos.', 'shield'], autonomo: ['Autónomo', 'Trabaja sin preguntar, dentro de las carpetas enlazadas.', 'zap'], aislado: ['Espacio aislado', 'Trabaja sin preguntar sobre una copia de la carpeta; tú revisas los cambios y aceptas los que quieras.', 'layers'] };
const MODO_CORTO = { solo_lectura: 'Solo lectura', supervisado: 'Con permiso', autonomo: 'Autónomo', aislado: 'Aislado' };
const MEMS = { auto: ['Automática', 'Si la conversación o los documentos no caben, elige lo relevante.', 'db'], global: ['Todo el proyecto', 'Además recuerda las conversaciones anteriores de este proyecto.', 'layers'], off: ['Desactivada', 'Envía solo esta conversación, tal cual.', 'x'] };

async function cargarBase() {
  [S.cfg, S.agentes, S.flujos, S.proys] = await Promise.all([api('/api/config'), api('/api/agentes'), api('/api/flujos'), api('/api/proyectos')]);
  if (S.cfg.error) { $('#chat').innerHTML = `<div class="col"><div class="error">${ic('alert', 18)}<div class="tx">${esc(S.cfg.error)}</div></div></div>`; return false; }
  if (!Array.isArray(S.agentes)) S.agentes = []; if (!Array.isArray(S.flujos)) S.flujos = []; if (!Array.isArray(S.proys)) S.proys = [];
  if (S.proy && !proyecto()) S.proy = null;
  return true;
}
async function cargarModelos(refrescar) {
  const r = await api('/api/modelos_todos' + (refrescar ? '?refrescar=1' : '')); S.modelos = Array.isArray(r) ? r : [];
  const mio = S.modelos.find(p => p.proveedor === sel.prov);
  const vale = mio && sel.mod && (sel.manual || mio.modelos.includes(sel.mod) || mio.estado !== 'ok');   // si el proveedor está apagado, se respeta
  const propio = S.modelos.find(p => p.propio);           // lo que se usaba por Ollama pasa al motor propio de FreeSilience si el modelo ya está en él
  if (propio && mio && mio.local && !mio.propio && sel.mod) { const eq = sel.mod.replace(/[:\/]/g, '-'); if (propio.modelos.includes(eq)) { sel.prov = propio.proveedor; sel.mod = eq; guardarSel(); pintarChips(); if (S.vista === 'chat' && !S.conv && !S.trabajo) pintarBienvenida(); return; } }
  if (!vale) { const p = S.modelos.find(p => p.propio && p.modelos.length) || S.modelos.find(p => p.modelos.length && !p.cuenta) || S.modelos.find(p => p.modelos.length); sel.prov = p ? p.proveedor : ''; sel.mod = p ? p.modelos[0] : ''; sel.manual = false; guardarSel(); }
  pintarChips(); if (S.vista === 'chat' && !S.conv && !S.trabajo) pintarBienvenida();
}
const hayModelos = () => (S.modelos || []).some(p => p.modelos.length);
async function iniciar() {
  $('#btnNueva').innerHTML = ic('plus', 16) + 'Nueva conversación'; $('#icBusca').innerHTML = ic('search', 15);
  pintarTema();
  if (!await cargarBase()) return;
  pintarPie(); pintarTop(); pintarChips(); await cargarConvs(); pintarBienvenida();
  cargarModelos(); estado(); setInterval(estado, 6000);
  $('#txt').focus();
}
async function estado() { const e = await api('/api/estado'); if (!e.error) { const antes = S.est || {}; S.est = e; pintarTop(); if (antes.agentes_en_marcha !== e.agentes_en_marcha || antes.agentes_esperando !== e.agentes_esperando || antes.consola !== e.consola) pintarPie(); } }

// ------------------------------------------------------------------ lateral
function pintarTema() { $('#btnTema').innerHTML = ic(document.documentElement.dataset.tema === 'oscuro' ? 'sun' : 'moon', 16); }
function pintarPie() {
  const it = (v, i, t, x = '') => `<div class="item ${S.vista === v ? 'sel' : ''}" data-act="ir" data-v="${v}" role="button" tabindex="0">${ic(i, 16)}<span class="tit">${t}</span>${x}</div>`;
  const e = S.est || {}, n = e.agentes_en_marcha || 0, esp = e.agentes_esperando || 0;
  $('#pie').innerHTML = it('consola', 'term', 'Consola') + it('tablero', 'grid', 'Tablero de agentes', n ? `<span class="cuenta ${esp ? 'esp' : ''}" title="${esp ? esp + ' esperan tu permiso' : n + ' en marcha'}">${n}</span>` : '') + it('agentes', 'users', 'Agentes y flujos') + it('modelos', 'download', 'Modelos') + it('aprendizaje', 'chart', 'Aprendizaje') + it('ajustes', 'sliders', 'Ajustes');
}
function grupoFecha(ts) { const d = new Date(ts * 1000), h = new Date(); h.setHours(0, 0, 0, 0); const dif = (h - new Date(d).setHours(0, 0, 0, 0)) / 864e5; return dif <= 0 ? 'Hoy' : dif === 1 ? 'Ayer' : dif < 7 ? 'Esta semana' : dif < 31 ? 'Este mes' : 'Anteriores'; }
async function cargarConvs() {
  const L = await api('/api/conversaciones?proyecto=' + (S.busca ? '*' : (S.proy || '')));
  S.convs = Array.isArray(L) ? L : []; pintarLista();
}
function pintarLista() {
  const q = S.busca.toLowerCase(); let h = '';
  if (!q) {
    h += `<div class="side-h"><span>Proyectos</span><button class="ibtn" data-act="nuevoProyecto" title="Crear un proyecto">${ic('plus', 14)}</button></div>`;
    h += S.proys.map(p => `<div class="item ${S.proy === p.id ? 'sel' : ''}" data-act="elegirProy" data-id="${p.id}" role="button" tabindex="0">${ic('folder', 15)}<span class="tit">${esc(p.nombre)}</span><button class="ibtn mas" data-act="ir" data-v="proyecto" data-id="${p.id}" title="Configurar el proyecto">${ic('sliders', 14)}</button></div>`).join('')
      || `<div class="side-vacio">Agrupa conversaciones, carpetas y documentos de un mismo trabajo.</div>`;
  }
  const lista = q ? S.convs.filter(c => (c.titulo || '').toLowerCase().includes(q)) : S.convs; const p = proyecto();
  h += `<div class="side-h"><span>${q ? 'Resultados' : p ? esc(p.nombre) : 'Conversaciones'}</span>${p && !q ? `<button class="ibtn" data-act="elegirProy" data-id="" title="Salir del proyecto">${ic('x', 14)}</button>` : ''}</div>`;
  if (!lista.length) h += `<div class="side-vacio">${q ? 'Ninguna conversación coincide.' : p ? 'Este proyecto aún no tiene conversaciones.' : 'Tus conversaciones aparecerán aquí.'}</div>`;
  let g = '';
  for (const c of lista) {
    const gf = grupoFecha(c.modificada); if (gf !== g && !q && lista.length > 6) { g = gf; h += `<div class="side-h" style="padding-top:8px;font-weight:400">${g}</div>`; }
    h += `<div class="item ${S.conv === c.id ? 'sel' : ''}" data-act="abrirConv" data-id="${c.id}" role="button" tabindex="0" title="${esc(c.titulo)}${c.origen ? ' · traída de ' + esc(c.origen) : ''}"><span class="tit">${esc(c.titulo || 'Sin título')}</span><button class="ibtn mas" data-act="menuConv" data-id="${c.id}" title="Más opciones">${ic('more', 15)}</button></div>`;
  }
  $('#lista').innerHTML = h;
}
function pintarTop() {
  const e = S.est || {}; let pills = '';
  const m = String(e.motor || '');
  if (m === 'listo') pills += `<button class="pill ok" data-act="ir" data-v="ajustes" data-tab="contexto" title="El motor de contexto está activo"><span class="dot"></span>Motor activo</button>`;
  else if (m === 'sin cargar' && e.motor_local) pills += `<button class="pill" data-act="ir" data-v="ajustes" data-tab="contexto" title="El motor de contexto se carga solo la primera vez que hace falta, para no ocupar memoria mientras tanto"><span class="dot"></span>Motor en reposo</button>`;
  else if (m.startsWith('cargando')) pills += `<span class="pill carga" title="${esc(m)}"><span class="dot"></span>Cargando el motor</span>`;
  else if (m === 'remoto') pills += `<button class="pill ok" data-act="ir" data-v="ajustes" data-tab="contexto"><span class="dot"></span>Motor remoto</button>`;
  else if (m.startsWith('no disponible')) pills += `<button class="pill alerta" data-act="ir" data-v="ajustes" data-tab="contexto" title="${esc(m)}">${ic('alert', 13)}Motor no disponible</button>`;
  if (e.admin) pills += `<span class="pill alerta" title="FreeSilience se abrió como administrador: las órdenes de los agentes y de la consola tienen todos los privilegios. Las que dañarían Windows siguen bloqueadas.">${ic('alert', 13)}Administrador</span>`;
  const titulos = { agentes: 'Agentes y flujos', modelos: 'Modelos', aprendizaje: 'Aprendizaje', ajustes: 'Ajustes', proyecto: 'Proyecto' };
  const t = S.vista === 'chat' ? (S.convData && S.conv ? S.convData.titulo : 'Nueva conversación') : titulos[S.vista];
  const p = proyecto();
  $('#top').innerHTML = `<button class="ibtn" data-act="lateral" title="Mostrar u ocultar el panel lateral">${ic('panel', 17)}</button>
    ${S.vista !== 'chat' ? `<button class="btn s" data-act="ir" data-v="chat">${ic('arrow', 14)}Volver a la conversación</button>` : `<span class="titulo">${esc(t)}</span>${p ? `<button class="pill" data-act="ir" data-v="proyecto" data-id="${p.id}">${ic('folder', 13)}${esc(p.nombre)}</button>` : ''}`}
    <span class="sp"></span>${pills}`;
}

// ------------------------------------------------------------------ redactor
function pintarChips() {
  const q = quien(), a = q.agente, conHerr = q.tipo === 'flujo' || (a && ((a.herramientas || []).length || a.mcp));
  const nombreQ = q.tipo === 'flujo' ? (q.flujo ? q.flujo.nombre : 'Flujo') : (a ? a.nombre : 'Agente');
  const propio = q.tipo === 'agente' && a && a.modelo && a.proveedor, modoEf = sel.modo || (a && a.modo) || 'supervisado';
  const modTxt = propio ? nombreModelo(a.modelo) : sel.mod ? nombreModelo(sel.mod) : 'Elegir modelo';
  const env = S.trabajo ? `<button class="enviar parar" data-act="parar" title="Detener">${ic('stop', 18)}</button>` : `<button class="enviar" data-act="enviar" title="Enviar (Enter)" id="btnEnv">${ic('up', 18)}</button>`;
  $('#chips').innerHTML = `<button class="ibtn" data-act="adjuntar" title="Adjuntar archivos o imágenes" ${q.tipo === 'flujo' ? 'disabled style="opacity:.35"' : ''}>${ic('clip', 17)}</button>
    <button class="chip" data-act="menuQuien" title="Quién responde">${q.tipo === 'flujo' ? ic('layers', 15) : ic(ICONOS[a && a.icono] ? a.icono : 'chat', 15)}<span class="n">${esc(nombreQ)}</span>${ic('chev', 13, 'chev')}</button>
    <button class="chip ${!propio && !sel.mod ? 'falta' : ''}" data-act="menuModelo" title="${propio ? 'Este agente usa siempre su propio modelo' : 'Modelo'}"><span class="n">${esc(modTxt)}</span>${ic('chev', 13, 'chev')}</button>
    ${conHerr ? `<button class="chip" data-act="menuModo" title="Permisos del agente">${ic(MODOS[modoEf][2], 15)}<span class="n">${MODO_CORTO[modoEf]}</span>${ic('chev', 13, 'chev')}</button>` : ''}
    ${q.tipo === 'agente' ? `<button class="chip" data-act="menuMem" title="Memoria y contexto">${ic('db', 15)}<span class="n">${sel.mem === 'auto' ? 'Memoria' : MEMS[sel.mem][0]}</span>${ic('chev', 13, 'chev')}</button>` : ''}
    <span class="sp"></span>${env}`;
  $('#txt').placeholder = q.tipo === 'flujo' ? 'Describe el encargo para el flujo…' : a && (a.herramientas || []).length ? `Pide algo a ${a.nombre}…` : 'Escribe un mensaje…';
  const usaArchivos = q.tipo === 'agente' && a && (a.herramientas || []).some(h => ['listar', 'leer', 'escribir', 'editar', 'ejecutar', 'buscar', 'glob', 'borrar'].includes(h));
  $('#avisoCaja').innerHTML = usaArchivos && S.cfg && !carpetas().length ? `<div class="aviso-caja">${ic('folder', 17)}<span class="tx"><b>${esc(a.nombre)}</b> necesita una carpeta en la que trabajar. Solo podrá tocar lo que haya dentro.</span><button class="btn s pri" data-act="enlazarCarpeta">Elegir carpeta</button></div>` : '';
  const cs = S.cfg ? carpetas() : [];
  $('#bajo').textContent = usaArchivos && cs.length ? 'Carpeta de trabajo: ' + cs[0] + (cs.length > 1 ? ` y ${cs.length - 1} más` : '') : 'FreeSilience funciona en tu PC. Las respuestas de un modelo pueden contener errores.';
}
function menuQuien(b) {
  let h = '<div class="mh">Agentes</div>' + S.agentes.map(a => mi('elegirQuien', ICONOS[a.icono] ? a.icono : 'chat', a.nombre, descAgente(a), sel.quien === 'agente:' + a.id, `data-q="agente:${esc(a.id)}"`)).join('');
  if (S.flujos.length) h += '<hr><div class="mh">Flujos (varios agentes en cadena)</div>' + S.flujos.map(f => mi('elegirQuien', 'layers', f.nombre, (f.pasos || []).map(p => (agentePorId(p.agente) || {}).nombre || '?').join(' → '), sel.quien === 'flujo:' + f.id, `data-q="flujo:${esc(f.id)}"`)).join('');
  h += '<hr>' + mi('ir', 'sliders', 'Crear o editar agentes…', '', false, 'data-v="agentes"');
  menu(b, h, { arriba: true, ancho: 330 });
}
function descAgente(a) {
  const h = a.herramientas || []; const p = [];
  if (h.some(x => ['escribir', 'editar'].includes(x))) p.push('edita archivos'); else if (h.some(x => ['leer', 'listar'].includes(x))) p.push('lee archivos');
  if (h.includes('ejecutar')) p.push('ejecuta comandos'); if (h.includes('web')) p.push('consulta la web'); if (h.includes('delegar') && (a.equipo || []).length) p.push('coordina a ' + a.equipo.length + ' agentes');
  if (a.mcp) p.push('conectores');
  const t = p.length ? p.join(', ') : 'conversación'; return t[0].toUpperCase() + t.slice(1) + (a.modo === 'autonomo' ? '. Autónomo' : '');
}
function menuModelo(b) {
  const q = quien(); if (q.agente && q.agente.modelo && q.agente.proveedor && q.tipo === 'agente') { aviso(`${q.agente.nombre} usa siempre ${nombreModelo(q.agente.modelo)}. Puedes cambiarlo en Agentes y flujos.`); return; }
  const m = menu(b, `<div class="mbus">${ic('search', 15)}<input placeholder="Buscar modelo" id="mBus" autocomplete="off"></div><div id="mLista"></div>`, { arriba: true, ancho: 340 });
  if (!m) return;
  const pinta = () => {
    const f = ($('#mBus', m).value || '').toLowerCase(); let h = '';
    if (!S.modelos) h = '<div class="mnota">Buscando modelos…</div>';
    const con = (S.modelos || []).filter(p => p.modelos.length), sin = (S.modelos || []).filter(p => !p.modelos.length);
    for (const p of con) {
      const ms = p.modelos.filter(x => x.toLowerCase().includes(f)); if (!ms.length) continue;
      h += `<div class="mh">${esc(p.proveedor)}</div>` + ms.slice(0, 80).map(x => mi('elegirModelo', '', nombreModelo(x), x !== nombreModelo(x) ? x : '', sel.prov === p.proveedor && sel.mod === x, `data-p="${esc(p.proveedor)}" data-m="${esc(x)}"`)).join('');
    }
    if (S.modelos && f && !h) h = '<div class="mnota">Ningún modelo coincide.</div>';
    if (S.modelos && !con.length && !f) h = '<div class="mnota">Todavía no hay ningún modelo disponible.</div>';
    if (!f) {
      const nube = sin.filter(p => !p.local), loc = sin.filter(p => p.local);
      if (nube.length) h += `<hr><div class="mnota" style="padding-top:6px">En la nube, sin conectar: ${esc(nube.map(p => p.proveedor).join(', '))}. <a href="#" data-act="ir" data-v="ajustes" data-tab="proveedores">Añadir una clave</a></div>`;
      if (loc.length) h += `<div class="mnota">En este PC, sin modelos: ${esc(loc.map(p => p.proveedor).join(', '))}. <a href="#" data-act="ir" data-v="modelos">Descargar un modelo</a></div>`;
    }
    h += '<hr>' + mi('modeloManual', 'edit', 'Escribir el nombre de un modelo…') + mi('refrescarModelos', 'redo', 'Actualizar la lista');
    $('#mLista', m).innerHTML = h;
  };
  pinta(); $('#mBus', m).oninput = pinta;
}
const menuModo = b => menu(b, '<div class="mh">Permisos en esta conversación</div>' + Object.entries(MODOS).map(([k, v]) => mi('elegirModo', v[2], v[0], v[1], sel.modo === k, `data-k="${k}"`)).join(''), { arriba: true, ancho: 330 });
const menuMem = b => menu(b, '<div class="mh">Memoria y contexto</div>' + Object.entries(MEMS).map(([k, v]) => mi('elegirMem', v[2], v[0], v[1], sel.mem === k, `data-k="${k}"`)).join('') + '<hr>' + mi('ir', 'chart', 'Ver qué aprende FreeSilience de cada modelo…', '', false, 'data-v="aprendizaje"'), { arriba: true, ancho: 340 });

// adjuntos
const leerB64 = f => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = ko; r.readAsDataURL(f); });
async function subir(files, proyectoId) {
  for (const f of files) {
    if (f.size > 60 * 1024 * 1024) { aviso(`«${f.name}» supera el máximo de 60 MB.`, true); continue; }
    const tmp = { nombre: f.name, subiendo: true }; if (!proyectoId) { S.pend.push(tmp); pintarPend(); }
    const r = await api('/api/subir', { nombre: f.name, b64: await leerB64(f), proyecto: proyectoId || undefined });
    if (r.error) { aviso(`No se pudo adjuntar «${f.name}»: ${r.error}`, true); S.pend = S.pend.filter(x => x !== tmp); }
    else if (!proyectoId) { Object.assign(tmp, r, { subiendo: false }); if (r.tipo === 'binario') aviso(`«${f.name}» no tiene texto que se pueda leer; el modelo solo verá su nombre.`); }
    pintarPend();
  }
}
const adjHtml = (a, i) => `<span class="adj" title="${esc(a.nombre)}">${a.subiendo ? '<span class="giro"></span>' : a.tipo === 'imagen' ? `<img src="/api/adjunto?ruta=${encodeURIComponent(a.ruta)}" alt="">` : ic('file', 15)}<span class="n">${esc(a.nombre)}</span>${a.tokens >= 500 ? `<small>${tok(a.tokens)} tokens</small>` : ''}${i !== undefined ? `<button class="ibtn" data-act="quitarAdj" data-i="${i}" title="Quitar">${ic('x', 13)}</button>` : ''}</span>`;
function pintarPend() { $('#pend').innerHTML = S.pend.map(adjHtml).join(''); }
function ajustarTxt() { const t = $('#txt'); t.style.height = 'auto'; t.style.height = Math.min(240, t.scrollHeight) + 'px'; }

// ------------------------------------------------------------------ conversación
function pintarBienvenida() {
  const p = proyecto(); let h;
  if (S.modelos && !hayModelos()) {
    h = `<div class="hola"><h1>Conecta un modelo para empezar</h1><div class="sub">FreeSilience funciona con el modelo que tú elijas. Solo hace falta una de estas dos opciones.</div>
      <div class="pasos">
        <div class="p">${ic('bot', 22)}<div class="tx"><b>Usar un modelo en este PC, gratis</b><span>Descarga un modelo local. No sale nada de tu ordenador.</span></div><button class="btn pri" data-act="ir" data-v="modelos">Ver modelos locales</button></div>
        ${S.cfg && S.cfg.nube ? `<div class="p">${ic('globe', 22)}<div class="tx"><b>Usar un modelo en la nube</b><span>Pega tu clave de OpenAI, Claude, Gemini, DeepSeek u OpenRouter.</span></div><button class="btn" data-act="ir" data-v="ajustes" data-tab="proveedores">Añadir una clave</button></div>`
          : `<div class="p">${ic('globe', 22)}<div class="tx"><b>Servicios en la nube: apagados</b><span>Para usar modelos de pago (por ejemplo DeepSeek V4.1 Flash), actívalos en Ajustes.</span></div><button class="btn" data-act="ir" data-v="ajustes" data-tab="proveedores">Ir a Ajustes</button></div>`}
      </div></div>`;
  } else {
    const idea = (q, i, t, d, txt) => `<button class="idea" data-act="idea" data-q="${q}" data-t="${esc(txt)}">${ic(i, 18)}<div><b>${t}</b><span>${d}</span></div></button>`;
    h = `<div class="hola"><h1>${p ? esc(p.nombre) : '¿Qué hacemos hoy?'}</h1><div class="sub">${p ? `${(p.carpetas || []).length} ${(p.carpetas || []).length === 1 ? 'carpeta enlazada' : 'carpetas enlazadas'} y ${(p.conocimiento || []).length} ${(p.conocimiento || []).length === 1 ? 'documento' : 'documentos'}. <a href="#" data-act="ir" data-v="proyecto" data-id="${p.id}">Configurar el proyecto</a>` : 'Escribe abajo o empieza por una de estas tareas.'}</div>
      <div class="ideas">
        ${idea('agente:chat', 'file', 'Preguntar sobre un documento', 'Adjunta un PDF, Word o Excel y pregunta lo que necesites.', '')}
        ${idea('agente:codigo', 'code', 'Trabajar en una carpeta de código', 'Lee el proyecto, hace cambios y ejecuta las pruebas.', '')}
        ${idea('agente:investigador', 'search', 'Investigar un tema', 'Busca en la web, contrasta fuentes y resume.', '')}
        ${idea('agente:autonomo', 'zap', 'Automatizar una tarea en tu PC', 'Organiza archivos o prepara documentos sin supervisión.', '')}
      </div></div>`;
  }
  $('#chat').innerHTML = h;
}
async function abrirConv(id) {
  if (S.trabajo) { aviso('Espera a que termine la respuesta o detenla antes de cambiar de conversación.'); return; }
  const c = await api('/api/conversacion/' + id); if (c.error || !c.id) { aviso('No se pudo abrir la conversación.', true); return; }
  S.conv = id; S.convData = c; if ((c.proyecto || null) !== S.proy) { S.proy = c.proyecto || null; if (!proyecto()) S.proy = null; await cargarConvs(); }
  const u = [...c.turnos].reverse().find(t => t.rol === 'assistant');
  if (u && u.modelo && u.modelo.includes('::')) { const [p, m] = u.modelo.split('::'); if (S.cfg.proveedores.some(x => x.nombre === p)) { sel.prov = p; sel.mod = m; } }
  if (u && u.agente && agentePorId(u.agente) && !c.titulo.startsWith('Flujo ·')) sel.quien = 'agente:' + u.agente;
  guardarSel(); ir('chat', {}, true); pintarConv(); pintarLista(); pintarChips(); pintarTop();
}
function pintarConv() {
  const c = S.convData, ch = $('#chat'); const col = document.createElement('div'); col.className = 'col';
  const n = c.turnos.length;
  const esFlujo = c.turnos.some(t => t.paso);
  c.turnos.forEach((t, i) => col.appendChild(t.rol === 'user' ? elUser(t, i, esFlujo) : elAsis(t, i, i === n - 1)));
  if (n && c.turnos[n - 1].rol === 'user' && !S.trabajo) { const d = document.createElement('div'); d.className = 'msg'; d.innerHTML = `<div class="error">${ic('alert', 18)}<div class="tx">Este mensaje se quedó sin respuesta.</div><button class="btn s" data-act="regenerar">Reintentar</button></div>`; col.appendChild(d); }
  ch.innerHTML = ''; ch.appendChild(col); ch.scrollTop = ch.scrollHeight;
}
function elUser(t, i, sinEditar) {
  const d = document.createElement('div'); d.className = 'msg u'; d.dataset.i = i;
  d.innerHTML = (t.texto ? `<div class="bur">${esc(t.texto)}</div>` : '') + ((t.adjuntos || []).length ? `<div class="adjs">${t.adjuntos.map(a => adjHtml(a)).join('')}</div>` : '') +
    (i !== undefined ? `<div class="acc"><button class="ibtn" data-act="copiarMsg" data-i="${i}" title="Copiar">${ic('copy', 14)}</button>${sinEditar ? '' : `<button class="ibtn" data-act="editarMsg" data-i="${i}" title="Editar y volver a enviar">${ic('edit', 14)}</button>`}</div>` : '');
  return d;
}
const VERBO = { listar: 'Listó', leer: 'Leyó', escribir: 'Escribió', editar: 'Editó', borrar: 'Borró', buscar: 'Buscó', glob: 'Buscó archivos', ejecutar: 'Ejecutó', web: 'Consultó', tareas: 'Actualizó el plan', delegar: 'Encargó una tarea a' };
const VERBO_VIVO = { listar: 'Listando', leer: 'Leyendo', escribir: 'Escribiendo', editar: 'Editando', borrar: 'Borrando', buscar: 'Buscando', glob: 'Buscando archivos', ejecutar: 'Ejecutando', web: 'Consultando', tareas: 'Actualizando el plan', delegar: 'Encargando una tarea a' };
const ICO_H = { listar: 'folder', leer: 'file', escribir: 'edit', editar: 'edit', borrar: 'trash', buscar: 'search', glob: 'search', ejecutar: 'term', web: 'globe', tareas: 'list', delegar: 'users' };
function fraseAccion(nombre, args, vivo) {
  args = args || {}; const v = (vivo ? VERBO_VIVO : VERBO)[nombre]; const obj = args.ruta || args.comando || args.patron || args.url || (args.agente && ((agentePorId(args.agente) || {}).nombre || args.agente)) || '';
  if (v) return esc(v) + (obj && nombre !== 'tareas' ? ` <code>${esc(String(obj).slice(0, 90))}</code>` : '');
  const [con, h] = nombre.includes('__') ? nombre.split('__') : ['', nombre]; return `${vivo ? 'Usando' : 'Usó'} ${esc(h)}${con ? ` <span style="color:var(--tx3)">del conector ${esc(con)}</span>` : ''}`;
}
function elAccion(x, vivo) {
  const d = document.createElement('details'); d.className = 'act';
  const mal = /^(ERROR|BLOQUEADO)/.test(x.resultado || '');
  d.innerHTML = `<summary>${ic(ICO_H[x.herramienta] || 'plug', 14)}<span class="txt">${x.agente && x.subagente ? `<b>${esc(x.agente)}</b> · ` : ''}<span class="fr">${fraseAccion(x.herramienta, x.args, vivo)}</span></span><span class="st ${vivo ? '' : mal ? 'ko' : 'ok'}">${vivo ? '<span class="giro"></span>' : ic(mal ? 'x' : 'check', 14)}</span></summary><pre></pre>`;
  $('pre', d).textContent = (Object.keys(x.args || {}).length ? JSON.stringify(x.args, null, 1) + '\n\n' : '') + (x.resultado || '');
  return d;
}
function planHtml(L) {
  if (!L || !L.length) return '';
  return `<div class="plan"><div class="t">Plan</div>${L.map(x => `<div class="li ${esc(x.estado)}"><span class="m">${x.estado === 'hecha' ? ic('check', 11) : ''}</span><span>${esc(x.tarea)}</span></div>`).join('')}</div>`;
}
function medidor(t) {
  const k = t.tokens || {};
  if (k.pago && k.coste_base > 0 && k.coste < k.coste_base * 0.95) {      // modelos de pago: lo que importa es el coste
    const ah = Math.round(100 - 100 * k.coste / k.coste_base), pc = Math.max(3, 100 - ah);
    const det = [k.sin_seleccion > k.enviados ? `envió ${nf.format(k.enviados)} de ${nf.format(k.sin_seleccion)} tokens (${NOMBRE_EST[t.estrategia] || 'selección'})` : '',
      k.cache_lectura ? `${nf.format(k.cache_lectura)} tokens leídos de la caché del proveedor, más baratos` : '',
      k.herr_antes > k.herr_despues ? `salidas de herramientas compactadas de ${nf.format(k.herr_antes)} a ${nf.format(k.herr_despues)} tokens` : '',
      t.estilo === 'conciso' ? 'respuesta en estilo conciso' : ''].filter(Boolean).join('; ');
    return `<button class="medidor" data-act="ir" data-v="aprendizaje" title="Coste estimado frente a enviarlo todo sin optimizar: ${ah} % menos. ${esc(det ? det[0].toUpperCase() + det.slice(1) + '.' : '')}"><span class="barra"><i style="width:${pc}%"></i></span>${ah} % menos coste</button>`;
  }
  if (!k.enviados || !t.estrategia || t.estrategia === 'directo' || !(k.sin_seleccion > k.enviados)) return '';
  const pc = Math.max(3, Math.round(100 * k.enviados / k.sin_seleccion)), ah = Math.round(100 - 100 * k.enviados / k.sin_seleccion);
  return `<button class="medidor" data-act="ir" data-v="aprendizaje" title="FreeSilience envió al modelo ${nf.format(k.enviados)} de ${nf.format(k.sin_seleccion)} tokens (${ah} % menos) usando ${NOMBRE_EST[t.estrategia] || t.estrategia}${t.segunda_lectura ? ', con una segunda lectura' : ''}."><span class="barra"><i style="width:${pc}%"></i></span>${tok(k.enviados)} de ${tok(k.sin_seleccion)} tokens</button>`;
}
function elAsis(t, i, ultimo) {
  const d = document.createElement('div'); d.className = 'msg a'; const a = agentePorId(t.agente);
  d.innerHTML = `<div class="quien">${avatar(a)}<span>${esc(a ? a.nombre : 'FreeSilience')}</span>${t.paso ? `<span class="eti">Paso ${t.paso}</span>` : ''}</div>`;
  if ((t.traza || []).length) {
    const g = document.createElement('details'); g.className = 'grupo';
    const fallos = t.traza.filter(x => /^(ERROR|BLOQUEADO)/.test(x.resultado || '')).length;
    g.innerHTML = `<summary>${ic('list', 14)}${t.traza.length} ${t.traza.length === 1 ? 'acción' : 'acciones'}${fallos ? ` (${fallos} con error)` : ''}${ic('chev', 13, 'chev')}</summary><div class="acts"></div>`;
    t.traza.forEach(x => $('.acts', g).appendChild(elAccion(x))); d.appendChild(g);
  }
  d.insertAdjacentHTML('beforeend', planHtml(t.tareas) + `<div class="cuerpo">${md(t.texto) || '<span class="nota">Sin texto en la respuesta.</span>'}</div>
    <div class="pie"><button class="ibtn" data-act="copiarMsg" data-i="${i}" title="Copiar">${ic('copy', 15)}</button>
    <button class="ibtn ${t.valor === true ? 'on' : ''}" data-act="valorar" data-i="${i}" data-v="1" title="Buena respuesta">${ic('like', 15)}</button>
    <button class="ibtn ${t.valor === false ? 'on' : ''}" data-act="valorar" data-i="${i}" data-v="0" title="Mala respuesta">${ic('dislike', 15)}</button>
    ${ultimo && !t.paso ? `<button class="ibtn" data-act="regenerar" title="Volver a generar">${ic('redo', 15)}</button>` : ''}
    <span class="sp"></span>${medidor(t)}<span class="nota" style="margin:0 0 0 6px">${esc(nombreModelo((t.modelo || '').split('::')[1]))}</span></div>`);
  return d;
}

// envío
function comunes() { const q = quien(); return { agente: q.agente ? q.agente.id : undefined, modo_agente: sel.modo || undefined, proveedor: sel.prov, modelo: sel.mod, memoria: sel.mem, proyecto: S.proy }; }
function puedeEnviar() {
  const q = quien(), propio = q.tipo === 'agente' && q.agente && q.agente.modelo && q.agente.proveedor;
  if (!propio && !sel.mod) { aviso('Elige primero un modelo.'); const b = $('[data-act="menuModelo"]'); if (b) menuModelo(b); return false; }
  if (S.pend.some(a => a.subiendo)) { aviso('Espera a que terminen de subirse los archivos.'); return false; }
  return true;
}
const ORDENES = /^\/(parar|guiar|aparte|estado|ayuda)\b\s*([\s\S]*)$/i;
async function orden(t) {
  const m = t.match(ORDENES), c = m[1].toLowerCase(), resto = m[2].trim(), vivo = S.trabajo && S.trabajo !== 'x';
  const limpia = () => { $('#txt').value = ''; ajustarTxt(); };
  if (c === 'ayuda') { limpia(); return aviso('Órdenes: /guiar <indicación> cambia el rumbo de la respuesta en marcha sin pararla · /aparte <pregunta> pregunta rápida que no entra en la conversación · /parar detiene la respuesta · /estado muestra qué está haciendo FreeSilience'); }
  if (c === 'parar') { limpia(); if (!vivo) return aviso('No hay nada en marcha.'); await api('/api/cancelar', { trabajo: S.trabajo }); return; }
  if (c === 'guiar') { if (!resto) return aviso('Escribe la indicación: /guiar …', true); if (!vivo) return aviso('No hay ninguna respuesta en marcha: escríbelo como un mensaje normal.', true);
    const r = await api('/api/guiar', { trabajo: S.trabajo, texto: resto }); if (!r.error) limpia(); return aviso(r.error || 'Indicación enviada: el agente la tendrá en cuenta en su siguiente paso.', !!r.error); }
  if (c === 'estado') { limpia(); const [e, rc] = await Promise.all([api('/api/estado'), api('/api/recursos')]);
    return aviso(`${vivo ? 'Respondiendo ahora · ' : ''}Agentes en marcha: ${e.agentes_en_marcha || 0}${e.agentes_esperando ? ` (${e.agentes_esperando} esperan tu permiso)` : ''} · RAM ${rc.ram_pct ?? '–'} %${rc.vram_pct != null ? ` · GPU ${rc.vram_pct} %` : ''} · Motor de contexto: ${e.motor || '–'}`); }
  if (c === 'aparte') { if (!resto) return aviso('Escribe la pregunta: /aparte …', true); if (!puedeEnviar()) return;
    const r = await api('/api/aparte', { ...comunes(), conv: S.conv, pregunta: resto }); if (r.error) return aviso(r.error, true); limpia();
    if (!$('#chat .col')) prepararChat(); const d = document.createElement('div'); d.className = 'nota aparte'; d.setAttribute('role', 'status');
    d.innerHTML = `<b>Aparte</b> <span class="m">(no se guarda en la conversación)</span><div class="q"></div><div class="r">…</div><button type="button" class="btn">Cerrar</button>`;
    d.querySelector('.q').textContent = resto; d.querySelector('button').onclick = () => d.remove(); $('#chat .col').appendChild(d); d.scrollIntoView({ block: 'nearest' });
    let n = 0, txt = '';
    for (let i = 0; i < 900; i++) { const t = await api('/api/trabajo/' + r.trabajo + '?desde=' + n); if (t.error) break; n = t.n;
      for (const e of t.eventos) { if (e.t === 'texto') txt += e.d; if (e.t === 'final') txt = e.texto; if (e.t === 'error') txt = 'Error: ' + e.msg; }
      d.querySelector('.r').innerHTML = md(txt || '…'); if (t.estado !== 'en curso' && t.estado !== 'en cola') break; await new Promise(z => setTimeout(z, 400)); }
    return; }
}
async function enviar() {
  { const t0 = $('#txt').value.trim(); if (ORDENES.test(t0)) return orden(t0); }
  if (S.trabajo) return; const t = $('#txt').value.trim(); if (!t && !S.pend.length) return; if (!puedeEnviar()) return;
  const q = quien(); let r;
  if (q.tipo === 'flujo' && !q.flujo) { aviso('Ese flujo ya no existe.', true); return; }
  if (q.tipo === 'flujo' && !t) return;
  S.trabajo = 'x'; pintarChips();                      // ocupado desde ya: evita envíos dobles
  if (q.tipo === 'flujo') {
    S.conv = null; S.convData = null; prepararChat(); $('#chat .col').appendChild(elUser({ texto: t }));
    r = await api('/api/flujo', { ...comunes(), flujo: q.flujo.id, entrada: t });
  } else {
    const adj = S.pend; if (!S.conv || !$('#chat .col')) prepararChat();
    $$('#chat [data-act="regenerar"]').forEach(x => x.closest('.error') ? x.closest('.msg').remove() : x.remove());
    $('#chat .col').appendChild(elUser({ texto: t, adjuntos: adj }));
    r = await api('/api/chat', { ...comunes(), conv: S.conv, mensaje: t, adjuntos: adj });
    if (!r.error) { S.pend = []; pintarPend(); }
  }
  if (r.error) { S.trabajo = null; pintarChips(); aviso(r.error, true); if (!S.conv || !S.convData) pintarBienvenida(); else pintarConv(); return; }
  $('#txt').value = ''; ajustarTxt(); seguir(r.trabajo);
}
function prepararChat() { $('#chat').innerHTML = '<div class="col"></div>'; }
async function regenerar() {
  if (S.trabajo || !S.conv || !puedeEnviar()) return;
  const c = S.convData; while (c.turnos.length && c.turnos[c.turnos.length - 1].rol === 'assistant') c.turnos.pop();
  S.trabajo = 'x'; pintarChips(); pintarConv();
  const r = await api('/api/chat', { ...comunes(), conv: S.conv, regenerar: true }); if (r.error) { S.trabajo = null; pintarChips(); aviso(r.error, true); return recargarConv(); } seguir(r.trabajo);
}
async function reenviarEditado(i, texto) {
  if (S.trabajo || !puedeEnviar()) return; const c = S.convData; const adj = c.turnos[i].adjuntos || [];
  c.turnos = c.turnos.slice(0, i); S.trabajo = 'x'; pintarChips(); pintarConv(); $('#chat .col').appendChild(elUser({ texto, adjuntos: adj }));
  const r = await api('/api/chat', { ...comunes(), conv: S.conv, mensaje: texto, editar_desde: i }); if (r.error) { S.trabajo = null; pintarChips(); aviso(r.error, true); return recargarConv(); } seguir(r.trabajo);
}
async function recargarConv() { if (!S.conv) return; const c = await api('/api/conversacion/' + S.conv); if (!c.error && c.id) { S.convData = c; if (S.vista === 'chat') pintarConv(); pintarTop(); } }

function difHtml(t) { return '<pre class="dif">' + String(t).split('\n').map(l => `<span class="${l.startsWith('+') && !l.startsWith('+++') ? 'p' : l.startsWith('-') && !l.startsWith('---') ? 'q' : 'n'}">${esc(l) || ' '}</span>`).join('') + '</pre>'; }
function permisoHtml(e) {
  const a = e.args || {}, d = e.desc || ''; let titulo = 'FreeSilience pide permiso', cuerpo = '';
  if (d.startsWith('ejecutar')) { titulo = 'Ejecutar un comando'; cuerpo = `<pre>${esc(a.comando || '')}</pre>`; }
  else if (d.startsWith('editar')) { titulo = 'Editar ' + (a.ruta || ''); cuerpo = `<pre class="dif"><span class="q">${esc(a.viejo || '')}</span><span class="p">${esc(a.nuevo || '')}</span></pre>`; }
  else if (d.startsWith('escribir')) { titulo = 'Escribir ' + (a.ruta || ''); cuerpo = a.dif ? difHtml(a.dif) : `<pre>${esc(a.inicio || '')}${(a.bytes || 0) > 600 ? '\n…' : ''}</pre>`; }
  else if (d.startsWith('borrar')) { titulo = 'Borrar ' + (a.ruta || ''); cuerpo = '<div class="ayuda" style="margin:6px 0 10px">Se moverá a la papelera de FreeSilience; se puede recuperar.</div>'; }
  else { titulo = 'Usar ' + d; cuerpo = `<pre>${esc(JSON.stringify(a, null, 1))}</pre>`; }
  return `<div class="t">${ic('shield', 17)}${esc(titulo)}</div>${cuerpo}<div class="fila"><button class="btn pri s" data-r="si">Permitir</button><button class="btn s" data-r="todo">Permitir todo en esta tarea</button><button class="btn s" data-r="no">Rechazar</button></div>`;
}
async function seguir(id) {
  S.trabajo = id; pintarChips();
  const ch = $('#chat'), col = $('#chat .col'); const q = quien(), ag = q.agente;
  const b = document.createElement('div'); b.className = 'msg a';
  b.innerHTML = `<div class="quien">${q.tipo === 'flujo' ? `<span class="avatar">${ic('layers', 14)}</span><span>${esc(q.flujo.nombre)}</span>` : avatar(ag) + `<span>${esc(ag ? ag.nombre : 'FreeSilience')}</span>`}</div><div class="cont"></div><div class="cuerpo"></div><div class="nota espera"><span class="giro"></span><span>Pensando…</span></div>`;
  col.appendChild(b); ch.scrollTop = ch.scrollHeight;
  const cont = $('.cont', b), espera = $('.espera', b); let cuerpo = $('.cuerpo', b);
  let txt = '', n = 0, fin = null, acts = null, accion = null, error = false, pintaPend = false;
  const pegado = () => ch.scrollHeight - ch.scrollTop - ch.clientHeight < 160;
  const abajo = p => { if (p) ch.scrollTop = ch.scrollHeight; };
  const estadoEspera = t => { espera.style.display = t ? '' : 'none'; if (t) espera.lastChild.textContent = t; };
  const pintaTxt = () => { pintaPend = false; const p = pegado(); cuerpo.innerHTML = md(txt); cuerpo.classList.toggle('cursor', !!txt); abajo(p); };
  const fijaTxt = () => { if (txt.trim()) { const c = document.createElement('div'); c.className = 'cuerpo'; c.innerHTML = md(txt); cont.appendChild(c); } txt = ''; cuerpo.innerHTML = ''; cuerpo.classList.remove('cursor'); acts = null; };
  const lista = () => { if (!acts) { acts = document.createElement('div'); acts.className = 'acts'; cont.appendChild(acts); } return acts; };
  while (true) {
    const r = await apiSeguir('/api/trabajo/' + id + '?desde=' + n);
    if (r.error) { cont.insertAdjacentHTML('beforeend', `<div class="error">${ic('alert', 18)}<div class="tx">${esc(r.error)}</div></div>`); error = true; break; }
    n = r.n; const p = pegado();
    for (const e of r.eventos) {
      if (e.t === 'conv') { if (S.conv !== e.conv) { S.conv = e.conv; S.convData = { id: e.conv, titulo: e.titulo, turnos: [] }; cargarConvs(); pintarTop(); } }
      else if (e.t === 'contexto') { if (e.estrategia !== 'directo') estadoEspera(`Leyendo ${tok(e.enviados)} de ${tok(e.sin_seleccion)} tokens…`); }
      else if (e.t === 'info') { if (/^seleccionando/.test(e.msg)) estadoEspera('Eligiendo el contexto relevante…'); else cont.insertAdjacentHTML('beforeend', `<div class="nota">${esc(e.msg[0].toUpperCase() + e.msg.slice(1))}</div>`); }
      else if (e.t === 'texto') { txt += e.d; estadoEspera(''); if (!pintaPend) { pintaPend = true; requestAnimationFrame(pintaTxt); } }
      else if (e.t === 'corte') { const a = acts; fijaTxt(); acts = null; void a; }
      else if (e.t === 'herramienta') { if (txt.trim()) fijaTxt(); accion = elAccion({ herramienta: e.nombre, args: e.args, agente: e.agente, subagente: ag && e.agente !== ag.nombre }, true); accion._h = e.nombre; accion._a = e.args; lista().appendChild(accion); estadoEspera('Trabajando…'); }
      else if (e.t === 'resultado') { if (accion) { const mal = /^(ERROR|BLOQUEADO)/.test(e.resultado); $('pre', accion).textContent += e.resultado; const st = $('.st', accion); st.className = 'st ' + (mal ? 'ko' : 'ok'); st.innerHTML = ic(mal ? 'x' : 'check', 14); $('.fr', accion).innerHTML = fraseAccion(accion._h, accion._a); } }
      else if (e.t === 'aprobar') {
        const d = document.createElement('div'); d.className = 'permiso'; d.innerHTML = permisoHtml(e); d.dataset.id = e.id; cont.appendChild(d); acts = null; estadoEspera('');
        $$('button', d).forEach(x => x.onclick = () => { const v = x.dataset.r; api('/api/aprobar', { trabajo: id, id: e.id, ok: v !== 'no', siempre: v === 'todo' }); d.className = 'permiso resuelto'; d.innerHTML = `${ic(v === 'no' ? 'x' : 'check', 14)} ${esc($('.t', d).textContent)}: ${v === 'no' ? 'rechazado' : v === 'todo' ? 'permitido, y también el resto de la tarea' : 'permitido'}`; estadoEspera('Trabajando…'); });
      }
      else if (e.t === 'equipo') { if (txt.trim()) fijaTxt(); cont.insertAdjacentHTML('beforeend', `<div class="nota">${ic('grid', 14)}${e.agentes.length} agentes trabajando a la vez</div><div class="equipo equipo-viva" data-grupo="${esc(e.grupo)}"></div>`); acts = null; estadoEspera('Coordinando al equipo…'); tbArrancar(); }
      else if (e.t === 'tareas') { const v = $('.plan', cont); const h = planHtml(e.lista); if (v) v.outerHTML = h; else { cont.insertAdjacentHTML('beforeend', h); acts = null; } }
      else if (e.t === 'paso') { fijaTxt(); cont.insertAdjacentHTML('beforeend', `<div class="paso-h"><span class="n">${e.n}</span>${esc(e.agente)}</div>`); estadoEspera('Trabajando…'); }
      else if (e.t === 'paso_fin') { if (!txt.trim()) txt = e.texto; fijaTxt(); }
      else if (e.t === 'reiniciar_texto') { txt = ''; cuerpo.innerHTML = ''; estadoEspera('Releyendo con más contexto…'); }
      else if (e.t === 'final') { if (q.tipo !== 'flujo') { txt = e.texto; pintaTxt(); } }
      else if (e.t === 'error') { error = true; $$('.permiso:not(.resuelto)', cont).forEach(x => x.remove()); cont.insertAdjacentHTML('beforeend', e.msg === 'detenido por el usuario' ? `<div class="nota">${ic('stop', 14)}Detenido.</div>` : `<div class="error">${ic('alert', 18)}<div class="tx">${esc(e.msg)}${e.detalle ? `<details class="avz"><summary>Ver el detalle técnico</summary><div><code>${esc(e.detalle)}</code></div></details>` : ''}</div></div>`); }
      else if (e.t === 'fin') { fin = e; if (window.fsFin) setTimeout(window.fsFin, 400); if (e.cambios && window.fsCambios) window.fsCambios(e.conv, e.cambios); }
    }
    abajo(p);
    if (r.estado !== 'en curso' && !r.eventos.length) break;
    await new Promise(z => setTimeout(z, r.eventos.length ? 120 : 300));
  }
  estadoEspera(''); cuerpo.classList.remove('cursor'); S.trabajo = null; pintarChips();
  $$('.act .st .giro', cont).forEach(g => { g.parentNode.className = 'st'; g.parentNode.innerHTML = ic('x', 14); });
  if (error && S.conv && q.tipo === 'agente') cont.insertAdjacentHTML('beforeend', `<button class="btn s" data-act="regenerar" style="margin-top:4px">${ic('redo', 14)}Reintentar</button>`);
  if (fin && fin.conv && S.conv === fin.conv && !error) await recargarConv(); else if (S.conv && error) { const c = await api('/api/conversacion/' + S.conv); if (!c.error && c.id) S.convData = c; }
  cargarConvs(); pintarTop(); if (S.vista === 'chat') $('#txt').focus();
}

// ------------------------------------------------------------------ navegación
function ir(v, datos = {}, silencioso) {
  cerrarMenu(); S.vista = v; S.pagDatos = datos;
  $('#vista-chat').style.display = v === 'chat' ? 'flex' : 'none'; $('#vista-pagina').style.display = v === 'chat' ? 'none' : 'block';
  clearInterval(S.tick);
  pintarPie(); pintarTop();
  if (v !== 'chat') { $('#vista-pagina').scrollTop = 0; PAGINAS[v](datos); }
  else if (!silencioso) { pintarChips(); if (!S.trabajo) { if (S.conv && S.convData) pintarConv(); else pintarBienvenida(); } $('#txt').focus(); }
  if (estrecho()) $('#app').classList.add('sin-side');
}
async function pedirCarpeta() {
  const r = await api('/api/elegir_carpeta', {});
  if (!r.error) return r.ruta || null;
  const p = await pedirTexto('Enlazar una carpeta', 'Ruta de la carpeta', '', 'Enlazar', 'No se pudo abrir el selector de carpetas. Escribe la ruta completa, por ejemplo C:\\Trabajo\\MiProyecto');
  return p || null;
}

// ------------------------------------------------------------------ acciones
const ACT = {
  tema() { const t = document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro'; document.documentElement.dataset.tema = t; localStorage.setItem('piloto_tema', t); pintarTema(); },
  lateral() { $('#app').classList.toggle('sin-side'); },
  nueva() { if (S.trabajo) { aviso('Espera a que termine la respuesta o detenla.'); return; } S.conv = null; S.convData = null; S.pend = []; pintarPend(); ir('chat'); pintarLista(); },
  ir(el, e) { e.preventDefault(); ir(el.dataset.v, { id: el.dataset.id, tab: el.dataset.tab }); },
  async elegirProy(el) { if (S.trabajo) { aviso('Espera a que termine la respuesta o detenla.'); return; } const id = el.dataset.id || null; S.proy = S.proy === id ? null : id; S.conv = null; S.convData = null; await cargarConvs(); ir('chat'); },
  async nuevoProyecto() { const n = await pedirTexto('Nuevo proyecto', 'Nombre del proyecto', '', 'Crear proyecto'); if (!n) return; const r = await api('/api/proyecto', { nombre: n }); if (r.error) return aviso(r.error, true); S.proys.push(r); S.proy = r.id; S.conv = null; S.convData = null; await cargarConvs(); ir('proyecto', { id: r.id }); },
  abrirConv(el) { abrirConv(el.dataset.id); },
  menuConv(el, e) {
    e.stopPropagation(); const id = el.dataset.id, c = S.convs.find(x => x.id === id);
    let h = mi('renombrarConv', 'edit', 'Cambiar el nombre', '', false, `data-id="${id}"`);
    const dest = [{ id: '', nombre: 'Sin proyecto' }, ...S.proys].filter(p => (p.id || null) !== (c.proyecto || null));
    if (S.proys.length) h += '<hr><div class="mh">Mover a</div>' + dest.map(p => mi('moverConv', 'folder', p.nombre, '', false, `data-id="${id}" data-p="${p.id}"`)).join('');
    h += '<hr>' + mi('borrarConv', 'trash', 'Eliminar', '', false, `data-id="${id}" pel`);
    menu(el, h);
  },
  renombrarConv(el) {
    cerrarMenu(); const it = $(`#lista .item[data-id="${el.dataset.id}"][data-act="abrirConv"]`), c = S.convs.find(x => x.id === el.dataset.id); if (!it) return;
    it.innerHTML = `<input class="ren" value="${esc(c.titulo)}">`; const inp = $('input', it); inp.focus(); inp.select(); let hecho = false;
    const fin = async ok => { if (hecho) return; hecho = true; const v = inp.value.trim(); if (ok && v && v !== c.titulo) { await api('/api/renombrar', { conv: c.id, titulo: v }); if (S.conv === c.id && S.convData) S.convData.titulo = v; } await cargarConvs(); pintarTop(); };
    inp.onclick = e => e.stopPropagation(); inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); if (e.key === 'Escape') fin(false); }; inp.onblur = () => fin(true);
  },
  async moverConv(el) { cerrarMenu(); const c = S.convs.find(x => x.id === el.dataset.id); await api('/api/renombrar', { conv: c.id, titulo: c.titulo, proyecto: el.dataset.p || null }); aviso('Conversación movida.'); if (S.conv === c.id) { S.proy = el.dataset.p || null; pintarTop(); } cargarConvs(); },
  async borrarConv(el) {
    cerrarMenu(); const c = S.convs.find(x => x.id === el.dataset.id);
    if (!await confirmar('Eliminar la conversación', `«${c.titulo}» se borrará de este PC y no se podrá recuperar.`, 'Eliminar', true)) return;
    await api('/api/borrar', { conv: c.id }); if (S.conv === c.id) { S.conv = null; S.convData = null; if (S.vista === 'chat') pintarBienvenida(); pintarTop(); } cargarConvs();
  },
  adjuntar() { $('#fich').click(); },
  quitarAdj(el) { S.pend.splice(+el.dataset.i, 1); pintarPend(); },
  menuQuien, menuModelo, menuModo, menuMem,
  elegirQuien(el) { sel.quien = el.dataset.q; guardarSel(); cerrarMenu(); pintarChips(); $('#txt').focus(); },
  elegirModelo(el) { sel.prov = el.dataset.p; sel.mod = el.dataset.m; sel.manual = false; guardarSel(); cerrarMenu(); pintarChips(); (S.vista === 'consola' && $('#consTxt') || $('#txt')).focus(); },
  async modeloManual() {
    cerrarMenu(); const provs = S.cfg.proveedores;
    const r = await dialogo({ titulo: 'Usar otro modelo', html: `<label class="campo"><span>Proveedor</span><select class="in" id="mmP">${provs.map(p => `<option ${p.nombre === sel.prov ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label><label class="campo"><span>Nombre exacto del modelo</span><input class="in" id="mmM" placeholder="por ejemplo gpt-5 o qwen3:8b"><small>Úsalo si el modelo no aparece en la lista.</small></label>`, botones: [{ t: 'Cancelar', v: null }, { t: 'Usar este modelo', cls: 'pri', pri: true, valor: v => $('#mmM', v).value.trim() ? { p: $('#mmP', v).value, m: $('#mmM', v).value.trim() } : false }] });
    if (r) { sel.prov = r.p; sel.mod = r.m; sel.manual = true; guardarSel(); pintarChips(); }
  },
  async refrescarModelos() { cerrarMenu(); aviso('Actualizando la lista de modelos…'); await cargarModelos(true); },
  async elegirModo(el) {
    const k = el.dataset.k; cerrarMenu();
    if (k === 'autonomo' && !localStorage.getItem('piloto_auto_ok')) {
      if (!await confirmar('Trabajar en modo autónomo', 'El agente escribirá archivos y ejecutará comandos sin pedirte permiso, solo dentro de las carpetas enlazadas. Los comandos que cambian el sistema operativo siguen bloqueados y puedes detenerlo cuando quieras.', 'Activar modo autónomo')) return;
      localStorage.setItem('piloto_auto_ok', '1');
    }
    sel.modo = k; guardarSel(); pintarChips();
  },
  elegirMem(el) { sel.mem = el.dataset.k; guardarSel(); cerrarMenu(); pintarChips(); },
  enviar, parar() { if (S.trabajo && S.trabajo !== 'x') api('/api/cancelar', { trabajo: S.trabajo }); }, regenerar,
  idea(el) { sel.quien = agentePorId(el.dataset.q.split(':')[1]) ? el.dataset.q : sel.quien; guardarSel(); pintarChips(); if (el.dataset.q === 'agente:chat') $('#fich').click(); $('#txt').focus(); },
  async enlazarCarpeta() {
    const ruta = await pedirCarpeta(); if (!ruta) return; const p = proyecto(); let r;
    if (p) { r = await api('/api/proyecto', { id: p.id, carpetas: [...(p.carpetas || []), ruta] }); if (!r.error) Object.assign(p, r); }
    else { r = await api('/api/config', { ...S.cfg, carpetas: [...(S.cfg.carpetas || []), ruta] }); if (!r.error) S.cfg = await api('/api/config'); }
    if (r.error) return aviso(r.error, true); aviso('Carpeta enlazada.'); pintarChips();
  },
  copiarCodigo(el) { navigator.clipboard.writeText($('code', el.closest('.bloque')).textContent); const h = el.innerHTML; el.innerHTML = ic('check', 13) + 'Copiado'; setTimeout(() => el.innerHTML = h, 1400); },
  copiarMsg(el) { const t = S.convData && S.convData.turnos[+el.dataset.i]; if (t) { navigator.clipboard.writeText(t.texto || ''); aviso('Copiado.'); } },
  async valorar(el) {
    const pos = el.dataset.v === '1'; const r = await api('/api/valorar', { conv: S.conv, idx: +el.dataset.i, positivo: pos }); if (r.error) return aviso(r.error, true);
    $$('[data-act="valorar"]', el.parentNode).forEach(x => x.classList.remove('on')); el.classList.add('on'); const t = S.convData.turnos[+el.dataset.i]; if (t) t.valor = pos;
    aviso(pos ? 'Gracias. FreeSilience lo tendrá en cuenta con este modelo.' : 'Anotado. FreeSilience probará otra forma de preparar el contexto.');
  },
  editarMsg(el) {
    if (S.trabajo) return; const i = +el.dataset.i, t = S.convData.turnos[i], d = el.closest('.msg');
    d.innerHTML = `<div class="editor"><textarea></textarea><div class="fila"><button class="btn s" data-x="no">Cancelar</button><button class="btn s pri" data-x="si">Enviar de nuevo</button></div></div>`;
    const ta = $('textarea', d); ta.value = t.texto || ''; ta.focus();
    $('[data-x="no"]', d).onclick = () => pintarConv();
    $('[data-x="si"]', d).onclick = () => { const v = ta.value.trim(); if (v) reenviarEditado(i, v); };
  },
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const f = ACT[el.dataset.act]; if (!f) return;
  if (el.tagName === 'A') e.preventDefault();
  f(el, e);
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.item[role="button"]')) { e.preventDefault(); e.target.click(); } });
$('#txt').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); enviar(); } });
$('#txt').addEventListener('input', ajustarTxt);
$('#txt').addEventListener('paste', e => { const fs = [...(e.clipboardData.files || [])]; if (fs.length) { e.preventDefault(); subir(fs.map((f, i) => f.name && f.name !== 'image.png' ? f : new File([f], `captura_${Date.now()}_${i}.png`, { type: f.type }))); } });
$('#fich').addEventListener('change', e => { subir([...e.target.files]); e.target.value = ''; });
let tBusca; $('#busca').addEventListener('input', e => { clearTimeout(tBusca); tBusca = setTimeout(() => { S.busca = e.target.value.trim(); cargarConvs(); }, 180); });
let arrastre = 0;
addEventListener('dragenter', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files') && S.vista === 'chat') { arrastre++; $('#soltar').style.display = 'flex'; } });
addEventListener('dragleave', () => { if (--arrastre <= 0) { arrastre = 0; $('#soltar').style.display = 'none'; } });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); arrastre = 0; $('#soltar').style.display = 'none'; if (S.vista === 'chat' && e.dataTransfer.files.length && quien().tipo === 'agente') subir([...e.dataTransfer.files]); });
const estrecho = () => innerWidth < 900;
let eraEstrecho = estrecho(); if (eraEstrecho) $('#app').classList.add('sin-side');
addEventListener('resize', () => { const e = estrecho(); if (e !== eraEstrecho) { eraEstrecho = e; $('#app').classList.toggle('sin-side', e); } });
$('#main').addEventListener('click', e => { if (estrecho() && !$('#app').classList.contains('sin-side') && !e.target.closest('[data-act="lateral"]')) $('#app').classList.add('sin-side'); });
const PAGINAS = {};
