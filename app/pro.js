/* FreeSilience · funciones de Silience Pro: se ven (marcadas «Pro») y al pulsarlas explican cómo conseguirlas. */
'use strict';
(function () {
  const CONTACTO = 'https://www.linkedin.com/in/arturo-hernandez-55aa21429/';
  const VISTAS = { consola: 'Consola de todo el equipo', tablero: 'Tablero de agentes', agentes: 'Agentes y flujos',
    aprendizaje: 'Aprendizaje por modelo', proyecto: 'Proyectos' };
  const TABS = { contexto: 'Motor de contexto y memoria', seguridad: 'Carpetas y seguridad', conectores: 'Conectores (MCP)',
    importar: 'Traer conversaciones de otras apps' };
  const ACCIONES = { menuMem: 'Memoria entre conversaciones', menuModo: 'Permisos de agentes', nuevoProyecto: 'Proyectos',
    elegirProy: 'Proyectos', enlazarCarpeta: 'Carpetas de trabajo para agentes' };
  const EXTRA = [['Memoria entre conversaciones', 'db'], ['Agentes que leen, editan y ejecutan', 'bot'], ['Equipos de agentes en paralelo', 'users'],
    ['Tareas programadas', 'zap'], ['Skills (/órdenes)', 'star'], ['Navegador y búsqueda web', 'globe'], ['Imagen y vídeo locales', 'eye'],
    ['Voz y lectura en voz alta', 'chat'], ['OCR de PDF escaneados (300+ págs. en paralelo)', 'file'], ['Acceso desde el móvil', 'shield'],
    ['Comparar modelos', 'layers']];
  const proAgente = id => (((typeof S !== 'undefined' && S) || {}).agentes || []).some(a => a.id === id && a.pro);
  let abierto = null, ultimaAccion = 0;

  function modal(que) {
    if (abierto) return;
    const v = document.createElement('div'); v.id = 'xpro'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
    v.setAttribute('aria-labelledby', 'xproT');
    v.innerHTML = `<div class="c"><div class="sello">Pro</div><h2 id="xproT"></h2>
      <p>Esta función forma parte de <b>Silience Pro</b>. FreeSilience es la edición abierta: chat con modelos locales o en la nube, conversaciones, adjuntos y notas de cada conversación al estilo Hermes / Mem0, que gastan tokens de tu modelo.</p>
      <p>Silience Pro añade su motor de memoria: 90,9 % en LongMemEval sin gastar ni un token para guardarla (mismo modelo; Mastra 80 %, Mem0 72 %), además de agentes, proyectos y todo el panel.</p>
      <div class="b"><button type="button" data-x>Seguir con FreeSilience</button>
      <a class="p" href="${CONTACTO}" target="_blank" rel="noopener noreferrer">Contactar con el desarrollador</a></div></div>`;
    v.querySelector('#xproT').textContent = que ? `«${que}» es de Silience Pro` : 'Función de Silience Pro';
    const cerrar = () => { v.remove(); abierto = null; document.removeEventListener('keydown', tecla, true); };
    const tecla = e => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } };
    v.addEventListener('click', e => { if (e.target === v || e.target.closest('[data-x]')) cerrar(); });
    document.addEventListener('keydown', tecla, true);
    document.body.appendChild(v); abierto = v; v.querySelector('a.p').focus();
  }
  window.proModal = modal;

  function esPro(el) {
    const a = el.dataset.act;
    if (el.dataset.pro !== undefined) return el.dataset.pro || el.textContent.trim();
    if (a === 'ir' && VISTAS[el.dataset.v]) return VISTAS[el.dataset.v];
    if (a === 'ir' && el.dataset.v === 'ajustes' && TABS[el.dataset.tab]) return TABS[el.dataset.tab];
    if (a === 'tabAjustes' && TABS[el.dataset.k]) return TABS[el.dataset.k];
    if (ACCIONES[a]) return ACCIONES[a];
    if (a === 'elegirQuien' && /^flujo:/.test(el.dataset.q || '')) return 'Flujos de agentes';
    if ((a === 'elegirQuien' || a === 'idea') && proAgente((el.dataset.q || '').replace(/^agente:/, ''))) return 'Agente ' + (el.querySelector('.tx b, .t, b')?.textContent || el.textContent).trim().split('\n')[0];
    return null;
  }
  document.addEventListener('click', e => {
    ultimaAccion = Date.now();
    const el = e.target.closest('[data-act],[data-pro]'); if (!el) return;
    const q = esPro(el); if (q === null) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (window.cerrarMenu) cerrarMenu(); modal(q);
  }, true);
  document.addEventListener('keydown', () => { ultimaAccion = Date.now(); }, true);

  const irOrig = window.ir;                               // por si se llega a una página Pro sin pulsar (atajos, enlaces)
  window.ir = function (v, datos = {}, silencioso) {
    if (VISTAS[v]) return modal(VISTAS[v]);
    if (v === 'ajustes' && datos && TABS[datos.tab]) return modal(TABS[datos.tab]);
    return irOrig(v, datos, silencioso);
  };

  const fetchOrig = window.fetch.bind(window);            // cualquier 402 que venga de un gesto del usuario abre la ventana
  window.fetch = async (...a) => { const r = await fetchOrig(...a); if (r.status === 402 && Date.now() - ultimaAccion < 4000) modal(''); return r; };

  const sello = () => '<span class="probadge" aria-label="función Pro">Pro</span>';
  function marcar(raiz) {
    raiz.querySelectorAll('[data-act],[data-pro]').forEach(el => {
      if (el.querySelector(':scope > .probadge') || esPro(el) === null) return;
      el.insertAdjacentHTML('beforeend', sello()); el.classList.add('es-pro');
    });
    const pie = document.getElementById('pie');
    if (pie && !document.getElementById('proLista')) {
      const d = document.createElement('details'); d.id = 'proLista';
      d.innerHTML = `<summary class="proh">Silience Pro: ${EXTRA.length} funciones más</summary>` + EXTRA.map(([t, i]) =>
        `<div class="item" role="button" tabindex="0" data-pro="${t}">${typeof ic === 'function' ? ic(i, 16) : ''}<span class="tit">${t}</span>${sello()}</div>`).join('');
      pie.parentNode.insertBefore(d, pie);
    }
  }
  const obs = new MutationObserver(() => { obs.disconnect(); marcar(document.body); obs.observe(document.body, { childList: true, subtree: true }); });
  const empezar = () => { marcar(document.body); obs.observe(document.body, { childList: true, subtree: true }); };
  if (document.body) empezar(); else document.addEventListener('DOMContentLoaded', empezar);

  const st = document.createElement('style');
  st.textContent = `.probadge{display:inline-block;margin-left:auto;padding:0 6px;border:1px solid var(--line2);border-radius:4px;font-size:10.5px;line-height:16px;font-weight:600;color:var(--tx2,var(--tx));letter-spacing:.02em}
    .chip .probadge,.tabs .probadge,.pill .probadge,.idea .probadge{margin-left:6px}.idea .probadge{align-self:flex-start}.ibtn .probadge{position:absolute;margin:0;transform:translate(10px,-10px);font-size:9px;line-height:12px;padding:0 3px}.ibtn.es-pro{position:relative}.es-pro{opacity:.82}.es-pro:hover{opacity:1}
    #proLista{border-top:1px solid var(--line);padding:4px 0;max-height:34vh;overflow:auto}#proLista .proh{font-size:12.5px;color:var(--tx3,var(--mut));padding:6px 14px;cursor:pointer}#proLista .proh:focus-visible{outline:2px solid var(--tx);outline-offset:-2px}
    #xpro{position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45)}
    #xpro .c{background:var(--surf);color:var(--tx);border:1px solid var(--line2);border-radius:8px;max-width:480px;width:92%;padding:22px 24px;position:relative}
    #xpro h2{margin:0 0 10px;font-size:18px}#xpro p{margin:0 0 10px;line-height:1.5;font-size:14px}
    #xpro .sello{position:absolute;top:14px;right:16px;font-size:11px;font-weight:700;border:1px solid currentColor;border-radius:4px;padding:1px 7px}
    #xpro .b{display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap}
    #xpro button,#xpro a.p{font:inherit;font-size:13.5px;padding:7px 14px;border-radius:5px;border:1px solid var(--line2);background:transparent;color:var(--tx);cursor:pointer;text-decoration:none}
    #xpro a.p{background:var(--tx);color:var(--surf);border-color:var(--tx);text-decoration:underline}
    #xpro button:focus-visible,#xpro a:focus-visible{outline:2px solid var(--tx);outline-offset:2px}`;
  document.head.appendChild(st);
})();
