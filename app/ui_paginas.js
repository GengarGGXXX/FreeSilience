/* FreeSilience · páginas de gestión: agentes y flujos, modelos, ajustes, aprendizaje y proyecto */
'use strict';
const PG = { cambio: null };          // manejador de cambios de la página abierta
const tG = {};
function guardarLuego(clave, fn, ms = 450) {
  clearTimeout(tG[clave]);
  tG[clave] = setTimeout(async () => { const r = await fn(); if (r && r.error) aviso(r.error, true); else marcaGuardado(); }, ms);
}
function marcaGuardado() { const g = $('.guardado'); if (!g) return; g.classList.add('ver'); clearTimeout(g._t); g._t = setTimeout(() => g.classList.remove('ver'), 1800); }
const cabPag = (titulo, desc, extra = '') => `<div class="pag-h"><h1>${esc(titulo)}</h1><span class="guardado">${ic('check', 14)}Guardado</span>${extra}</div><p class="pag-d">${desc}</p>`;
const pintaPag = h => { $('#vista-pagina').innerHTML = `<div class="pag">${h}</div>`; };
const tabs = (lista, activa, act) => `<div class="tabs" role="tablist">${lista.map(([k, t]) => `<button role="tab" class="${k === activa ? 'on' : ''}" data-act="${act}" data-k="${k}">${esc(t)}</button>`).join('')}</div>`;
const conm = (attrs, marcado, titulo, desc) => `<label class="conm"><input type="checkbox" ${attrs} ${marcado ? 'checked' : ''}><span class="sw"></span><span class="tx"><b>${esc(titulo)}</b>${desc ? `<span>${esc(desc)}</span>` : ''}</span></label>`;
const seg = (attr, opciones, valor) => `<div class="seg">${opciones.map(([k, t]) => `<button type="button" class="${k === valor ? 'on' : ''}" data-act="seg" data-campo="${attr}" data-k="${k}">${esc(t)}</button>`).join('')}</div>`;
$('#vista-pagina').addEventListener('input', e => PG.cambio && PG.cambio(e.target, 'input'));
$('#vista-pagina').addEventListener('change', e => PG.cambio && PG.cambio(e.target, 'change'));
const guardarCfg = () => api('/api/config', S.cfg);

// =================================================================== modelos
const PM = { tab: 'locales', datos: null, firma: '' };
const ACTIVA = t => t && ['en cola', 'descargando', 'instalando', 'importando'].includes(t.estado);
function tareaHtml(t) {
  if (!t) return '';
  if (t.estado === 'error') return `<div class="d" style="color:var(--ko)">No se pudo completar: ${esc(t.mensaje)}</div>`;
  if (!ACTIVA(t)) return '';
  const p = t.progreso != null ? Math.round(t.progreso * 100) : null;
  return `<div class="d">${esc(t.estado === 'en cola' ? 'Preparando' : t.estado[0].toUpperCase() + t.estado.slice(1))}${p != null ? ` · ${p} %` : ''}${t.mensaje ? ' · ' + esc(t.mensaje) : ''}</div><div class="prog ${p == null ? 'ind' : ''}"><i style="width:${p == null ? 35 : p}%"></i></div>`;
}
function filaModelo(m, ollamaOk) {
  const act = ACTIVA(m.tarea), esOllama = m.tipo === 'local';
  let boton;
  if (m.instalado) boton = `<span class="eti ok">${ic('check', 12)}Instalado</span>${esOllama ? `<button class="btn s" data-act="usarLocal" data-id="${esc(m.archivo || m.id)}">Usar</button>` : ''}${m.tipo !== 'motor' ? `<button class="ibtn" data-act="quitarModelo" data-id="${esc(m.id)}" data-n="${esc(m.nombre)}" title="Quitar de este PC">${ic('trash', 15)}</button>` : ''}`;
  else if (act) boton = '';
  else if (esOllama && ((((PM.datos || {}).local || {}).equipo || {}).maximo || 1e9) < m.gb) boton = '<span class="eti am" title="Ocupa más de lo que este equipo puede ejecutar">No cabe en este PC</span>';
  else boton = `<button class="btn s ${m.recomendado ? 'pri' : ''}" data-act="descargarModelo" data-id="${esc(m.id)}" >${ic('download', 14)}Descargar</button>`;
  return `<div class="fila-l"><div class="tx"><b>${esc(m.nombre)}</b> ${m.recomendado ? '<span class="eti ac">Recomendado</span>' : ''} ${m.vision ? '<span class="eti">Ve imágenes</span>' : ''}
    <div class="d" title="${esc(m.repo || m.id)}">${esc(m.desc || m.repo || m.id)} ${String(m.gb).replace('.', ',')} GB.</div>${tareaHtml(m.tarea)}</div>${boton}</div>`;
}
function cuerpoModelos() {
  const e = PM.datos, cat = t => e.catalogo.filter(m => m.tipo === t || (t === 'rag' && ['embedding', 'reranker'].includes(m.tipo)));
  const ollamaOk = e.ollama === 'activo';
  if (PM.tab === 'locales') {
    const L = e.local || { modelos: [], ollama: [] }, tm = e.tareas['loc:motor'], to = e.tareas['loc:ollama'];
    const deCat = new Set(e.catalogo.filter(m => m.tipo === 'local').map(m => m.archivo));
    const EQ = L.equipo || {}, MAXG = EQ.maximo || 0, grande = gb => MAXG && gb > MAXG, noCabe = `<span class="eti am" title="Este equipo puede con modelos de hasta ${String(MAXG).replace('.', ',')} GB">No cabe en este PC</span>`;
    const deOtros = new Set([...L.ollama, ...(L.disco || [])].filter(m => m.traido).map(m => m.destino));
    const mios = L.modelos.filter(m => !deCat.has(m.nombre) && !deOtros.has(m.nombre));
    return `<div class="tarj"><h3>Motor local de FreeSilience</h3><div class="ayuda">FreeSilience ejecuta los modelos él mismo, con un programa de código abierto (llama.cpp) que se guarda en su carpeta. No depende de Ollama ni de ningún otro programa o servicio: una vez descargado, funciona sin internet.${MAXG ? ` <b>Tu equipo</b> tiene ${String(EQ.ram).replace('.', ',')} GB de memoria${EQ.vram ? ` y una gráfica de ${String(EQ.vram).replace('.', ',')} GB` : ''}: puede con modelos de hasta ${String(MAXG).replace('.', ',')} GB. FreeSilience no deja usar ni descargar los que no caben.` : ''}</div>
        <div class="fila-l"><div class="tx"><b>${L.motor ? 'Instalado' : 'Hace falta instalarlo una vez'}</b><div class="d">${L.motor ? `Versión ${esc(L.motor.tag)} (${esc(L.motor.variante)}).${L.cargado ? ` Modelo en memoria: ${esc(L.cargado)}.` : ''}` : 'Se descarga de la publicación oficial. Entre 40 MB y 0,7 GB según tu tarjeta gráfica.'}</div>${tareaHtml(tm)}</div>
        ${ACTIVA(tm) ? '' : L.motor ? `<span class="eti ok">${ic('check', 12)}Listo</span>${L.cargado ? `<button class="btn s" data-act="localParar" title="Libera la memoria de la gráfica">Descargar de memoria</button>` : ''}<button class="btn s" data-act="localMotor">Actualizar</button>` : `<button class="btn pri s" data-act="localMotor">${ic('download', 14)}Instalar</button>`}</div></div>`
      + `<div class="tarj"><h3>Buscar modelos</h3><div class="ayuda">Busca en Hugging Face y en la biblioteca de Ollama, y descarga con un botón. El modelo se queda en FreeSilience: después funciona sin internet y sin ningún otro programa.</div>
        <div style="display:flex;gap:8px"><input class="in" id="bMod" placeholder="qwen, kimi, gemma, uncensored, coder…" value="${esc(PM.q || '')}" onkeydown="if(event.key==='Enter')ACT.localBuscar()"><button class="btn pri" data-act="localBuscar">${ic('search', 14)}Buscar</button></div>
        ${PM.buscando ? '<div class="vacio">Buscando…</div>' : (PM.busq ? (PM.busq.length ? PM.busq.map((m, k) => `<div class="fila-l"><div class="tx"><b>${esc(m.nombre)}</b> <span class="eti">${m.fuente === 'hf' ? 'Hugging Face · ' + esc(m.autor) : 'Ollama'}</span> ${(m.etiquetas || []).map(x => `<span class="eti">${x === 'vision' ? 'Ve imágenes' : x === 'tools' ? 'Herramientas' : 'Razona'}</span>`).join(' ')}<div class="d">${m.desc ? esc(m.desc) + ' ' : ''}${m.descargas ? nf.format(m.descargas) + ' descargas.' : ''}</div></div>
          ${(m.tamanos || []).map(t => `<button class="btn s" data-act="localBajar" data-k="${k}" data-t="${esc(t)}" title="Descargar la versión ${esc(t)}">${esc(t)}</button>`).join('')}${(m.tamanos || []).length ? '' : `<button class="btn pri s" data-act="localBajar" data-k="${k}">${ic('download', 14)}Descargar</button>`}</div>`).join('') : '<div class="vacio">Sin resultados. Comprueba la conexión o prueba con otra palabra.</div>') : '')}
        ${Object.entries(e.tareas).filter(([k, t]) => k.startsWith('x:') && (ACTIVA(t) || (t.estado === 'error' && Date.now() / 1000 - t.t < 60))).map(([k, t]) => tareaHtml(t)).join('')}</div>`
      + ((() => { const otros = [...L.ollama.map(m => ({ ...m, origen: 'Ollama' })), ...(L.disco || [])]; if (!otros.length) return ''; const falta = otros.filter(m => !m.traido), td = e.tareas['loc:disco'];
        return `<div class="tarj"><h3>Modelos que ya tienes en este PC</h3><div class="ayuda">Descargados con Ollama, LM Studio u otros programas. FreeSilience los usa directamente, sin ocupar el doble y sin que esos programas estén abiertos.</div>
        ${otros.map(m => `<div class="fila-l"><div class="tx"><b>${esc(m.nombre)}</b> <span class="eti">${esc(m.origen)}</span><div class="d">${String(m.gb).replace('.', ',')} GB.</div></div>${grande(m.gb) ? noCabe : m.traido ? `<span class="eti ok">${ic('check', 12)}En FreeSilience</span><button class="btn s" data-act="usarLocal" data-id="${esc(m.destino)}">Usar</button>` : ''}</div>`).join('')}
        ${tareaHtml(to)}${tareaHtml(td)}${falta.length && !ACTIVA(to) && !ACTIVA(td) ? `<div style="margin-top:10px"><button class="btn pri s" data-act="localTraer">Añadir todos a FreeSilience (${falta.length})</button></div>` : ''}</div>`; })())
      + (mios.length ? `<div class="tarj"><h3>Modelos en FreeSilience</h3>${mios.map(m => `<div class="fila-l"><div class="tx"><b>${esc(m.nombre)}</b> ${m.vision ? '<span class="eti">Ve imágenes</span>' : ''}<div class="d">${String(m.gb).replace('.', ',')} GB.</div></div>${grande(m.gb) ? noCabe : `<button class="btn s" data-act="usarLocal" data-id="${esc(m.nombre)}">Usar</button>`}<button class="ibtn" data-act="localQuitar" data-n="${esc(m.nombre)}" title="Quitar de FreeSilience">${ic('trash', 15)}</button></div>`).join('')}</div>` : '')
      + `<div class="tarj"><h3>Modelos recomendados</h3><div class="ayuda">Se ejecutan en tu ordenador: gratis y sin enviar nada fuera. Cuanto más grande el modelo, más memoria necesita.</div>${cat('local').map(m => filaModelo(m, true)).join('')}</div>`
      ;
  }
  if (PM.tab === 'rag') {
    const falta = Object.entries(e.componentes).filter(([, ok]) => !ok).map(([k]) => k);
    const hayEmb = e.catalogo.some(m => m.tipo === 'embedding' && m.instalado) || (e.otros || []).some(o => o.tipo === 'embedding');
    const tr = e.tareas.recomendados;
    return `<div class="tarj"><h3>Búsqueda en documentos y conversaciones largas</h3><div class="ayuda">Cuando un documento o una conversación no cabe en el modelo, FreeSilience busca los fragmentos relevantes. Sin instalar nada busca por palabras; con estos modelos gratuitos busca también por significado, en cualquier idioma.</div>
      ${hayEmb && !falta.includes('fastembed') ? `<div class="fila-l"><div class="tx"><b>La búsqueda por significado está lista</b><div class="d">FreeSilience la usará cuando dé mejores resultados con tu modelo.</div></div><span class="eti ok">${ic('check', 12)}Activa</span></div>`
        : `<div class="fila-l"><div class="tx"><b>Instalación recomendada</b><div class="d">Los componentes necesarios y los dos modelos recomendados. Unos 0,8 GB.</div>${tareaHtml(tr)}</div>${ACTIVA(tr) ? '' : `<button class="btn pri s" data-act="recomendados">${ic('download', 14)}Instalar</button>`}</div>`}</div>
      <div class="tarj"><h3>Modelos de búsqueda</h3>${cat('rag').map(m => filaModelo(m, true)).join('')}</div>
      <div class="tarj"><h3>Componentes</h3>${[['fastembed', 'Búsqueda por significado'], ['pypdf', 'Lectura de archivos PDF'], ['huggingface_hub', 'Descargas desde Hugging Face']].map(([k, d]) => `<div class="fila-l"><div class="tx"><b>${d}</b><div class="d">${k}</div>${tareaHtml(e.tareas['pip:' + k])}</div>${e.componentes[k] ? `<span class="eti ok">${ic('check', 12)}Instalado</span>` : ACTIVA(e.tareas['pip:' + k]) ? '' : `<button class="btn s" data-act="instalarComp" data-k="${k}">Instalar</button>`}</div>`).join('')}</div>`;
  }
  if (PM.tab === 'motor') return `<div class="tarj"><h3>Archivos del motor</h3><div class="ayuda">Solo aparecen en el PC que tiene el motor instalado.</div>${cat('motor').map(m => filaModelo(m, true)).join('')}</div>`;
  const sueltas = Object.entries(e.tareas).filter(([k]) => k.startsWith('x:')).sort((a, b) => b[1].t - a[1].t).slice(0, 5);
  return `<div class="tarj"><h3>Un modelo de Hugging Face</h3><div class="ayuda">Cualquier modelo en formato GGUF de <a href="https://huggingface.co/models?library=gguf" target="_blank" rel="noopener">huggingface.co</a>. Escribe el repositorio, por ejemplo <code>Qwen/Qwen3-4B-GGUF</code>. Si quieres otra compresión añádela al final: <code>Qwen/Qwen3-4B-GGUF:Q8_0</code>. Se guarda en FreeSilience y no necesita ningún otro programa.</div>
      <div style="display:flex;gap:8px"><input class="in" id="oLoc" placeholder="usuario/repositorio"><button class="btn pri" data-act="otroLocal">Descargar</button></div></div>
    <div class="tarj"><h3>Un archivo GGUF que ya tienes</h3><div class="ayuda">FreeSilience se lo queda en su carpeta de modelos para poder usarlo.</div>
      <div style="display:flex;gap:8px"><input class="in" id="oGguf" placeholder="Ruta del archivo .gguf"><button class="btn" data-act="elegirGguf">Examinar…</button></div>
      <div style="display:flex;gap:8px;margin-top:8px"><input class="in" id="oGgufN" placeholder="Nombre con el que aparecerá" style="max-width:300px"><button class="btn pri" data-act="otroGguf">Añadir</button></div></div>
    <div class="tarj"><h3>Un modelo de Ollama (opcional)</h3><div class="ayuda">Si usas Ollama, escribe el nombre de cualquier modelo de <a href="https://ollama.com/library" target="_blank" rel="noopener">ollama.com/library</a>. Después puedes traerlo a FreeSilience desde «Modelos en este PC».</div>
      <div style="display:flex;gap:8px"><input class="in" id="oNombre" placeholder="mistral-small3.2"><button class="btn" data-act="otroOllama" ${ollamaOk ? '' : 'disabled title="Abre Ollama primero"'}>Descargar</button></div></div>
    <div class="tarj"><h3>Otro modelo de búsqueda</h3><div class="ayuda">Cualquier modelo de embeddings o reordenador compatible con fastembed.</div>
      <div style="display:flex;gap:8px"><select class="in" id="oFeT" style="max-width:170px"><option value="embedding">Embeddings</option><option value="reranker">Reordenador</option></select><input class="in" id="oFe" list="dlFe" placeholder="Nombre del repositorio"><datalist id="dlFe"></datalist><button class="btn pri" data-act="otroFe">Descargar</button></div></div>
    <div class="tarj"><h3>Un repositorio de Hugging Face</h3><div class="ayuda">Se guarda en la carpeta <code>modelos/hf</code> de FreeSilience, por ejemplo para abrirlo con LM Studio.</div>
      <div style="display:flex;gap:8px"><input class="in" id="oHf" placeholder="usuario/repositorio"><input class="in" id="oHfP" placeholder="Solo estos archivos, p. ej. *Q4_K_M.gguf" style="max-width:300px"><button class="btn pri" data-act="otroHf">Descargar</button></div></div>
    ${sueltas.length ? `<div class="tarj"><h3>Descargas recientes</h3>${sueltas.map(([, t]) => `<div class="fila-l"><div class="tx">${t.estado === 'hecho' ? `<b>Completada</b><div class="d">${esc(t.mensaje)}</div>` : tareaHtml(t) || '<div class="d">En espera</div>'}</div></div>`).join('')}</div>` : ''}`;
}
PAGINAS.modelos = async function () {
  PG.cambio = null;
  const pinta = () => {
    const e = PM.datos; const lista = [['locales', 'Modelos en este PC'], ['rag', 'Búsqueda en documentos'], ['otro', 'Añadir otro modelo']]; if (e.motor_local) lista.push(['motor', 'Motor']);
    pintaPag(cabPag('Modelos', 'FreeSilience no trae ningún modelo instalado: descarga solo los que quieras usar. Todo se guarda en este ordenador. Para modelos en la nube, añade tu clave en <a href="#" data-act="ir" data-v="ajustes" data-tab="proveedores">Ajustes</a>.') + tabs(lista, PM.tab, 'tabModelos') + `<div id="mCuerpo">${cuerpoModelos()}</div>`);
    if (PM.tab === 'otro') api('/api/fastembed_lista').then(f => { const d = $('#dlFe'); if (d && !f.error) d.innerHTML = [...(f.embedding || []), ...(f.reranker || [])].map(x => `<option>${esc(x)}</option>`).join(''); });
  };
  const firma = e => JSON.stringify([e.catalogo.map(m => [m.instalado, m.tarea]), e.tareas, e.ollama, e.componentes, e.ollama_modelos, e.local]);
  if (!PM.datos) pintaPag(cabPag('Modelos', '') + '<div class="nota"><span class="giro"></span>Comprobando qué hay instalado…</div>');
  const e = await api('/api/modelos_estado'); if (e.error) { pintaPag(cabPag('Modelos', '') + `<div class="error">${ic('alert', 18)}<div class="tx">${esc(e.error)}</div></div>`); return; }
  if (S.vista !== 'modelos') return;
  PM.datos = e; PM.firma = firma(e); pinta();
  clearInterval(S.tick);
  S.tick = setInterval(async () => {
    if (S.vista !== 'modelos') return clearInterval(S.tick);
    const x = await api('/api/modelos_estado'); if (x.error || S.vista !== 'modelos') return;
    const f = firma(x); if (f === PM.firma) return;
    const antes = PM.datos; PM.datos = x; PM.firma = f;
    const terminada = Object.entries(x.tareas).some(([k, t]) => t.estado === 'hecho' && (antes.tareas[k] || {}).estado !== 'hecho');
    if (terminada) cargarModelos(true);
    const foco = document.activeElement, enCampo = foco && $('#mCuerpo') && $('#mCuerpo').contains(foco) && ['INPUT', 'SELECT'].includes(foco.tagName);
    if (!enCampo) $('#mCuerpo').innerHTML = cuerpoModelos();
  }, 1500);
};
async function accionModelo(ruta, cuerpo) { const r = await api(ruta, cuerpo); if (r.error) aviso(r.error, true); PM.firma = ''; const x = await api('/api/modelos_estado'); if (!x.error && S.vista === 'modelos') { PM.datos = x; $('#mCuerpo').innerHTML = cuerpoModelos(); } return r; }
Object.assign(ACT, {
  tabModelos(el) { PM.tab = el.dataset.k; PAGINAS.modelos(); },
  recargarModelos() { PM.datos = null; PAGINAS.modelos(); cargarModelos(true); },
  descargarModelo(el) { accionModelo('/api/modelos/descargar', { id: el.dataset.id }); },
  async quitarModelo(el) { if (await confirmar('Quitar el modelo', `«${el.dataset.n}» se borrará de este PC. Podrás volver a descargarlo cuando quieras.`, 'Quitar', true)) { await accionModelo('/api/modelos/borrar', { id: el.dataset.id }); cargarModelos(true); } },
  usarLocal(el) { const p = S.cfg.proveedores.find(p => p.tipo === 'local'); if (!p) return aviso('Falta el proveedor «Local (FreeSilience)» en Ajustes.', true); if (!(PM.datos.local || {}).motor) aviso('Recuerda instalar el motor local de FreeSilience, arriba en esta página.'); sel.prov = p.nombre; sel.mod = el.dataset.id; sel.manual = true; guardarSel(); cargarModelos(true); aviso(`Listo: las conversaciones usarán ${el.dataset.id}.`); ir('chat'); },
  localMotor() { accionModelo('/api/local', { accion: 'instalar_motor' }); },
  async localTraer() { const L = PM.datos.local || {}; if ((L.ollama || []).some(m => !m.traido)) await accionModelo('/api/local', { accion: 'traer_ollama' }); if ((L.disco || []).some(m => !m.traido)) await accionModelo('/api/local', { accion: 'traer_disco' }); setTimeout(() => cargarModelos(true), 2500); },
  async localBuscar() { PM.q = ($('#bMod') || {}).value || ''; PM.buscando = true; $('#mCuerpo').innerHTML = cuerpoModelos(); const r = await api('/api/local', { accion: 'buscar', q: PM.q }); PM.buscando = false; PM.busq = r.resultados || []; if (S.vista === 'modelos') { $('#mCuerpo').innerHTML = cuerpoModelos(); const i = $('#bMod'); if (i) i.focus(); } },
  localBajar(el) { const m = (PM.busq || [])[+el.dataset.k]; if (!m) return; if (!(PM.datos.local || {}).motor) accionModelo('/api/local', { accion: 'instalar_motor' }); accionModelo('/api/local', m.fuente === 'hf' ? { accion: 'descargar', repo: m.id } : { accion: 'descargar_ollama', nombre: m.id + (el.dataset.t ? ':' + el.dataset.t : '') }).then(x => { if (!x.error) aviso('Descargando ' + m.nombre + '. Aparecerá en «Modelos en FreeSilience» al terminar.'); }); },
  localParar() { accionModelo('/api/local', { accion: 'parar' }); },
  async localQuitar(el) { if (await confirmar('Quitar el modelo', `«${el.dataset.n}» se borrará de FreeSilience.`, 'Quitar', true)) { await accionModelo('/api/local', { accion: 'borrar', nombre: el.dataset.n }); cargarModelos(true); } },
  otroLocal() { const r = $('#oLoc').value.trim(); if (!r) return $('#oLoc').focus(); accionModelo('/api/local', { accion: 'descargar', repo: r }).then(x => { if (!x.error) aviso('Descarga iniciada.'); }); },
  usarOllama(el) { const p = S.cfg.proveedores.find(p => /localhost:11434|127\.0\.0\.1:11434/.test(p.base)); if (!p) return aviso('Añade Ollama como proveedor en Ajustes.', true); sel.prov = p.nombre; sel.mod = el.dataset.id; sel.manual = true; guardarSel(); cargarModelos(true); aviso(`Listo: las conversaciones usarán ${el.dataset.id}.`); ir('chat'); },
  recomendados() { accionModelo('/api/recomendados', {}); },
  instalarComp(el) { accionModelo('/api/componentes/instalar', { nombre: el.dataset.k }); },
  otroOllama() { const n = $('#oNombre').value.trim(); if (!n) return $('#oNombre').focus(); accionModelo('/api/modelos/cualquiera', { tipo: 'ollama', nombre: n }).then(r => { if (!r.error) aviso('Descarga iniciada.'); }); },
  async elegirGguf() { const r = await api('/api/elegir_archivo', {}); if (r.ruta) $('#oGguf').value = r.ruta; else if (r.error) aviso('No se pudo abrir el selector. Escribe la ruta del archivo.'); },
  otroGguf() { const r = $('#oGguf').value.trim(); if (!r) return $('#oGguf').focus(); accionModelo('/api/modelos/cualquiera', { tipo: 'gguf', ruta: r, nombre: $('#oGgufN').value.trim() }).then(x => { if (!x.error) aviso('Modelo añadido a FreeSilience.'); }); },
  otroFe() { const r = $('#oFe').value.trim(); if (!r) return $('#oFe').focus(); accionModelo('/api/modelos/cualquiera', { tipo: $('#oFeT').value, repo: r }).then(x => { if (!x.error) aviso('Descarga iniciada.'); }); },
  otroHf() { const r = $('#oHf').value.trim(); if (!r) return $('#oHf').focus(); accionModelo('/api/modelos/cualquiera', { tipo: 'hf', repo: r, patrones: $('#oHfP').value.trim() }).then(x => { if (!x.error) aviso('Descarga iniciada.'); }); },
});

// =================================================================== ajustes
const PJ = { tab: 'proveedores', mcp: null };
const EST_DESC = {
  completo: ['Enviar todo el contenido', 'Lo más fiel, pero el más caro. Solo cuando cabe en el límite.'],
  motor: ['Motor completo', 'Selección, bloques de apoyo e instrucciones del motor. Para preguntas sobre mucha información.'],
  motor_memoria: ['Memoria del motor', 'El motor elige los fragmentos relevantes y el resto de la conversación va tal cual.'],
  rag_hibrido: ['Búsqueda por significado', 'Combina palabras y significado, y reordena los resultados. Necesita los modelos de búsqueda.'],
  rag_bm25: ['Búsqueda por palabras', 'Siempre disponible, sin descargar nada.'],
};
function estadoProv(p) {
  const m = (S.modelos || []).find(x => x.proveedor === p.nombre); if (!m) return '<span class="eti">Comprobando…</span>';
  if (p.tipo === 'cli') return m.estado === 'ok' ? `<span class="eti ok">${ic('check', 12)}Sesión iniciada</span>` : m.estado === 'sin_sesion' ? '<span class="eti am">Falta iniciar sesión</span>' : '<span class="eti">Falta instalar el programa</span>';
  if (p.tipo === 'local') return m.estado === 'sin_motor' ? '<span class="eti am">Falta instalar el motor local</span>' : m.modelos.length ? `<span class="eti ok">${ic('check', 12)}${m.modelos.length} modelos</span>` : '<span class="eti am">Sin modelos todavía</span>';
  if (m.estado === 'ok') return m.modelos.length ? `<span class="eti ok">${ic('check', 12)}Conectado · ${m.modelos.length} modelos</span>` : '<span class="eti am">Abierto, sin modelos</span>';
  if (m.estado === 'sin_clave') return '<span class="eti">Sin configurar</span>';
  if (m.estado === 'apagado') return '<span class="eti">No está abierto</span>';
  return '<span class="eti ko">No responde: revisa la clave</span>';
}
const esLocal = p => /\/\/(localhost|127\.0\.0\.1)/.test(p.base || '');
const CUENTA_TXT = {
  claude: ['Usa tu plan de Claude sin clave de API, a través de Claude Code, el programa oficial de Anthropic.', 'Anthropic cuenta este uso aparte del de la app de Claude, con el crédito de uso programático de tu plan.'],
  codex: ['Usa tu plan de ChatGPT sin clave de API, a través de Codex, el programa oficial de OpenAI.', 'Gasta el cupo de Codex incluido en tu plan de ChatGPT.'],
};
function tarjetaCuenta(p, i) {
  const e = (PJ.cuentas || []).find(x => x.cli === p.cli), t = CUENTA_TXT[p.cli] || ['', ''];
  let b = '<span class="ayuda">Comprobando…</span>';
  if (e) {
    if (!e.instalado) b = `<button class="btn pri" data-act="cuentaInstalar" data-cli="${p.cli}">${ic('download', 15)}Instalar ${esc(e.programa)}</button><span class="ayuda">${e.npm ? 'Se abre una ventana que lo instala sola. Al terminar, vuelve aquí.' : `Hace falta Node.js (nodejs.org) o instalarlo desde <a href="${esc(e.web)}" target="_blank" rel="noopener">${esc(e.web.replace('https://', ''))}</a>.`}</span>`;
    else if (e.sesion === false) b = `<button class="btn pri" data-act="cuentaSesion" data-cli="${p.cli}">Iniciar sesión con ${esc(e.cuenta)}</button><span class="ayuda">Se abre la ventana de ${esc(e.programa)}: inicia sesión ahí una vez y queda guardada.</span>`;
    else b = `<button class="btn" data-act="cuentaSesion" data-cli="${p.cli}">Cambiar de cuenta</button><span class="ayuda">${esc(e.programa)} ${esc(e.version)}. Ya puedes elegir sus modelos en el chat.</span>`;
  }
  return `<div class="tarj cuenta"><div style="display:flex;align-items:center;gap:10px;margin-bottom:6px"><h3 style="margin:0;flex:1">${esc(p.nombre)}</h3><span data-estado="${i}">${estadoProv(p)}</span></div>
    <div class="ayuda" style="margin-bottom:10px">${t[0]} FreeSilience no ve tu contraseña ni guarda credenciales: la sesión vive en ese programa. ${t[1]}</div>
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${b}</div>
    ${p.agente ? `<div class="ayuda" style="margin:10px 0 6px"><b>Modo agente:</b> Claude Code trabaja con sus propias herramientas dentro de la carpeta que indiques. En «solo lectura» lee y busca; en «edición» además crea y cambia archivos de esa carpeta. Nunca ejecuta órdenes.</div>
      <label class="campo"><span>Carpeta de trabajo</span><input class="in mono" data-campo="carpeta" data-i="${i}" value="${esc(p.carpeta || '')}" placeholder="D:\\ruta\\del\\proyecto"></label>
      <label class="campo"><span>Permiso</span><select class="in" data-campo="modo" data-i="${i}"><option value="lectura" ${p.modo !== 'edicion' ? 'selected' : ''}>Solo lectura</option><option value="edicion" ${p.modo === 'edicion' ? 'selected' : ''}>Edición de archivos</option></select></label>` : ''}
    <details class="avz"><summary>Opciones avanzadas ${ic('chev', 13, 'chev')}</summary><div>${p.cli === 'claude' ? `<label class="campo"><span>Clave de API de Anthropic (opcional: si la pones, se usa la clave en vez de tu plan)</span><input class="in mono" type="password" data-campo="clave" data-i="${i}" value="${esc(p.clave || '')}" autocomplete="off"></label>` : ''}<button class="btn s" data-act="cuentaComprobar">Volver a comprobar</button> <button class="btn s pel" data-act="quitarProv" data-i="${i}">${ic('trash', 14)}Quitar esta cuenta de la lista</button></div></details></div>`;
}
async function cargarCuentas(ref) { const r = await api('/api/cuentas' + (ref ? '?refrescar=1' : '')); if (!r.error) PJ.cuentas = r.cuentas; return r; }
function vigilarCuenta(cli, quiere) {                    // tras abrir la ventana de instalar o iniciar sesión: espera a que termine
  clearInterval(PJ.vig); let n = 0;
  PJ.vig = setInterval(async () => {
    const r = await cargarCuentas(true); const e = (r.cuentas || []).find(x => x.cli === cli);
    if (++n > 60 || (e && quiere(e))) { clearInterval(PJ.vig); await cargarModelos(true); if (S.vista === 'ajustes' && PJ.tab === 'proveedores') PAGINAS.ajustes(); if (e && quiere(e)) aviso(e.sesion ? `Sesión de ${e.cuenta} iniciada. Ya puedes elegir sus modelos.` : `${e.programa} instalado. Ahora inicia sesión.`); }
  }, 3000);
}
PAGINAS.ajustes = async function (d = {}) {
  if (d.tab) PJ.tab = d.tab; const c = S.cfg; let h = cabPag('Ajustes', 'Los cambios se guardan solos. Todo se queda en este ordenador.')
    + tabs([['proveedores', 'Proveedores de modelos'], ['contexto', 'Contexto y motor'], ['seguridad', 'Carpetas y seguridad'], ['conectores', 'Conectores'], ['importar', 'Traer de otras apps']], PJ.tab, 'tabAjustes');
  if (PJ.tab === 'proveedores') {
    h += `<div class="tarj"><h3>Servicios en la nube</h3>${conm('data-campo="nube"', !!c.nube, 'Usar modelos en la nube', 'Necesario para OpenAI, Claude, Gemini, DeepSeek u OpenRouter. Lo que envíes a esos modelos sale de este equipo.')}<div class="ayuda" style="margin-top:8px">Recomendado: <b>DeepSeek V4.1 Flash</b> (<code>deepseek-flash</code>). Pega tu clave en la tarjeta de DeepSeek y elígelo en la lista de modelos.</div></div>`;
    h += c.proveedores.map((p, i) => p.tipo === 'cli' ? tarjetaCuenta(p, i) : p.tipo === 'local' ? `<div class="tarj"><div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0;flex:1">${esc(p.nombre)}</h3><span data-estado="${i}">${estadoProv(p)}</span></div><div class="ayuda">Modelos que FreeSilience ejecuta él mismo en este PC. No necesitan clave, internet ni ningún otro programa. Se gestionan en <a href="#" data-act="ir" data-v="modelos">Modelos</a>.</div></div>` : `<div class="tarj"><div style="display:flex;align-items:center;gap:10px;margin-bottom:${esLocal(p) ? 0 : 10}px"><h3 style="margin:0;flex:1">${esc(p.nombre)}</h3><span data-estado="${i}">${estadoProv(p)}</span></div>
      ${esLocal(p) ? `<div class="ayuda">Programa en este PC. No necesita clave: basta con que esté abierto.</div>` : `<label class="campo" style="margin-bottom:6px"><span>Clave de API</span><div style="display:flex;gap:8px"><input class="in mono" type="password" data-campo="clave" data-i="${i}" value="${esc(p.clave)}" placeholder="Pega aquí tu clave" autocomplete="off"><button class="btn" data-act="verClave" title="Mostrar u ocultar la clave">${ic('eye', 15)}</button></div></label>`}
      <details class="avz"><summary>Opciones avanzadas ${ic('chev', 13, 'chev')}</summary><div><div class="g2"><label class="campo"><span>Nombre</span><input class="in" data-campo="nombre" data-i="${i}" value="${esc(p.nombre)}"></label>
        <label class="campo"><span>Tipo de API</span><select class="in" data-campo="tipo" data-i="${i}"><option value="openai" ${p.tipo === 'openai' ? 'selected' : ''}>Compatible con OpenAI</option><option value="anthropic" ${p.tipo === 'anthropic' ? 'selected' : ''}>Anthropic</option></select></label></div>
        <label class="campo"><span>Dirección del servicio</span><input class="in mono" data-campo="base" data-i="${i}" value="${esc(p.base)}"></label>
        ${esLocal(p) ? `<label class="campo"><span>Clave (si el programa la pide)</span><input class="in mono" data-campo="clave" data-i="${i}" value="${esc(p.clave)}"></label>` : ''}
        <button class="btn s pel" data-act="quitarProv" data-i="${i}">${ic('trash', 14)}Quitar este proveedor</button></div></details></div>`).join('')
      + `<button class="btn" data-act="nuevoProv">${ic('plus', 15)}Añadir otro proveedor</button>`;
  }
  pintaPag(h);
  if (PJ.tab === 'proveedores' && !PJ.cuentas && c.proveedores.some(p => p.tipo === 'cli')) cargarCuentas().then(() => S.vista === 'ajustes' && PJ.tab === 'proveedores' && PAGINAS.ajustes());
  if (PJ.tab === 'proveedores' && !S.modelos) cargarModelos().then(() => S.vista === 'ajustes' && PJ.tab === 'proveedores' && PAGINAS.ajustes());
  PG.cambio = (el, tipo) => {
    const k = el.dataset.campo; if (!k) return; const num = () => Math.max(+el.min || 0, parseInt(el.value, 10) || 0);
    if (['clave', 'nombre', 'tipo', 'base', 'carpeta', 'modo'].includes(k)) {
      if (tipo !== 'change') return; const p = c.proveedores[+el.dataset.i]; const v = el.value.trim();
      if (k === 'nombre') { if (!v || c.proveedores.some(x => x !== p && x.nombre === v)) { aviso('Ese nombre está vacío o ya existe.', true); el.value = p.nombre; return; } if (sel.prov === p.nombre) { sel.prov = v; guardarSel(); } S.agentes.forEach(a => { if (a.proveedor === p.nombre) a.proveedor = v; }); api('/api/agentes', S.agentes); }
      p[k] = v; guardarLuego('cfg', async () => { const r = await guardarCfg(); if (!r.error) { await cargarModelos(true); if (S.vista === 'ajustes' && PJ.tab === 'proveedores') { if (k === 'nombre') PAGINAS.ajustes(); else c.proveedores.forEach((x, i) => { const s = $(`[data-estado="${i}"]`); if (s) s.innerHTML = estadoProv(x); }); } } return r; }, 0); return;
    }
    if (k === 'nube') { c.nube = el.checked; guardarLuego('cfg', async () => { const r = await guardarCfg(); if (!r.error) { await cargarModelos(true); pintarBienvenida && S.vista === 'chat' && pintarBienvenida(); } return r; }, 0); return; }
    if (k === 'imp_auto') { c.importar = c.importar || {}; c.importar.auto = el.checked; guardarLuego('cfg', async () => { const r = await guardarCfg(); if (!r.error && el.checked) ACT.importarApps(); return r; }, 0); return; }
    if (k === 'est') { const s = new Set(c.memoria.estrategias || []); el.checked ? s.add(el.dataset.k) : s.delete(el.dataset.k); if (!s.size) { s.add('rag_bm25'); aviso('Tiene que quedar al menos una forma de preparar el contexto.'); PAGINAS.ajustes(); } c.memoria.estrategias = Object.keys(EST_DESC).filter(x => s.has(x)); }
    else if (k === 'murl') c.motor.url = el.value.trim(); else if (k === 'mclave') c.motor.clave = el.value.trim();
    else if (k === 'relectura') c.memoria.reintento_si_no_sabe = el.checked;
    else if (k === 'compactar') { c.ahorro = c.ahorro || {}; c.ahorro.compactar_salidas = el.checked; }
    else if (k === 'umbral') c.memoria.umbral_tokens = num(); else if (k === 'maxctx') c.memoria.max_contexto_tokens = num(); else if (k === 'adjlin') c.memoria.adjunto_en_linea_tokens = num(); else if (k === 'maxconv') c.memoria.max_conversaciones_pasadas = num();
    else if (k === 'comandos') c.permitir_comandos = el.checked; else if (k === 'pasos') c.agente.max_pasos = num(); else if (k === 'pasosAuto') c.agente.max_pasos_autonomo = num();
    else return;
    guardarLuego('cfg', guardarCfg);
  };
};
async function dialogoMcp(nombre) {
  const s = (S.cfg.mcp || {})[nombre] || { command: '', args: [], env: {} };
  return dialogo({
    titulo: nombre ? 'Editar el conector' : 'Añadir un conector', ancho: true,
    html: `<div class="g2"><label class="campo"><span>Nombre</span><input class="in" id="cN" value="${esc(nombre)}" placeholder="por ejemplo archivos"></label><label class="campo"><span>Programa</span><input class="in mono" id="cC" value="${esc(s.command)}" placeholder="npx, uvx, python…"></label></div>
      <label class="campo"><span>Argumentos</span><textarea class="in mono" id="cA" rows="3" placeholder="Uno por línea">${esc((s.args || []).join('\n'))}</textarea></label>
      <label class="campo"><span>Variables de entorno</span><textarea class="in mono" id="cE" rows="2" placeholder="NOMBRE=valor, una por línea">${esc(Object.entries(s.env || {}).map(([k, v]) => k + '=' + v).join('\n'))}</textarea><small>Para claves o tokens que necesite el conector.</small></label>
      <details class="avz"><summary>Pegar una configuración en JSON ${ic('chev', 13, 'chev')}</summary><div><textarea class="in mono" id="cJ" rows="5" placeholder='{"mcpServers": {"nombre": {"command": "npx", "args": ["…"]}}}'></textarea><small class="ayuda">Si pegas aquí la configuración que da la documentación del conector, se usa en lugar de los campos de arriba.</small></div></details>`,
    botones: [{ t: 'Cancelar', v: null }, {
      t: 'Guardar conector', cls: 'pri', valor: v => {
        const j = $('#cJ', v).value.trim();
        if (j) { try { let o = JSON.parse(j); o = o.mcpServers || o; if (o.command) o = { [$('#cN', v).value.trim() || 'conector']: o }; if (!Object.values(o).every(x => x && x.command)) throw 0; return o; } catch (e) { aviso('Ese JSON no tiene el formato de un conector.', true); return false; } }
        const n = $('#cN', v).value.trim(), cmd = $('#cC', v).value.trim(); if (!n || !cmd) { aviso('Faltan el nombre y el programa.', true); return false; }
        const env = {}; $('#cE', v).value.split('\n').forEach(l => { const i = l.indexOf('='); if (i > 0) env[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
        return { [n]: { ...s, command: cmd, args: $('#cA', v).value.split('\n').map(x => x.trim()).filter(Boolean), env } };
      }
    }]
  });
}
Object.assign(ACT, {
  tabAjustes(el) { PJ.tab = el.dataset.k; if (PJ.tab === 'importar') PJ.imp = null; PAGINAS.ajustes(); },
  async cuentaSesion(el) { const cli = el.dataset.cli; const r = await api('/api/cuenta_sesion', { cli }); if (r.error) return aviso(r.error, true); aviso('Se ha abierto una ventana para iniciar sesión. Complétalo ahí; FreeSilience lo detecta solo.'); vigilarCuenta(cli, e => e.sesion === true); },
  async cuentaInstalar(el) { const cli = el.dataset.cli; const r = await api('/api/cuenta_instalar', { cli }); if (r.error) return aviso(r.error, true); aviso('Se ha abierto una ventana con la instalación. Cuando termine, FreeSilience lo detecta solo.'); vigilarCuenta(cli, e => e.instalado); },
  async cuentaComprobar() { await cargarCuentas(true); await cargarModelos(true); PAGINAS.ajustes(); },
  async importarApps() {
    aviso('Trayendo tus conversaciones…'); const r = await api('/api/importar_apps', {}); if (r.error) return aviso(r.error, true);
    S.cfg = await api('/api/config'); S.proys = await api('/api/proyectos'); await cargarConvs(); PJ.imp = null; if (S.vista === 'ajustes' && PJ.tab === 'importar') PAGINAS.ajustes();
    aviso(r.nuevas || r.actualizadas || r.documentos ? `Hecho: ${r.nuevas} conversaciones nuevas${r.actualizadas ? ', ' + r.actualizadas + ' actualizadas' : ''}${r.proyectos ? ', ' + r.proyectos + ' proyectos' : ''}${r.documentos ? ', ' + r.documentos + ' documentos' : ''}. Están en la lista de proyectos.` : 'Todo estaba ya al día.');
  },
  verClave(el) { const i = $('input', el.parentNode); i.type = i.type === 'password' ? 'text' : 'password'; },
  async nuevoProv() {
    const r = await dialogo({ titulo: 'Añadir un proveedor', html: `<label class="campo"><span>Nombre</span><input class="in" id="pN" placeholder="por ejemplo Mistral"></label><label class="campo"><span>Dirección del servicio</span><input class="in mono" id="pB" placeholder="https://api.ejemplo.com/v1"><small>Sirve cualquier servicio compatible con la API de OpenAI, también uno local.</small></label><label class="campo"><span>Tipo de API</span><select class="in" id="pT"><option value="openai">Compatible con OpenAI</option><option value="anthropic">Anthropic</option></select></label><label class="campo"><span>Clave de API</span><input class="in mono" id="pK" type="password"></label>`,
      botones: [{ t: 'Cancelar', v: null }, { t: 'Añadir proveedor', cls: 'pri', valor: v => { const n = $('#pN', v).value.trim(), b = $('#pB', v).value.trim(); if (!n || !/^https?:\/\//.test(b)) { aviso('Hacen falta un nombre y una dirección que empiece por http.', true); return false; } if (S.cfg.proveedores.some(p => p.nombre === n)) { aviso('Ya hay un proveedor con ese nombre.', true); return false; } return { nombre: n, base: b, tipo: $('#pT', v).value, clave: $('#pK', v).value.trim() }; } }] });
    if (!r) return; S.cfg.proveedores.push(r); const x = await guardarCfg(); if (x.error) return aviso(x.error, true); await cargarModelos(true); PAGINAS.ajustes();
  },
  async quitarProv(el) { const p = S.cfg.proveedores[+el.dataset.i]; if (!await confirmar('Quitar el proveedor', `«${p.nombre}» y su clave se eliminarán de FreeSilience.`, 'Quitar', true)) return; S.cfg.proveedores.splice(+el.dataset.i, 1); await guardarCfg(); await cargarModelos(true); PAGINAS.ajustes(); },
  async reintentarMotor() { await api('/api/motor', {}); await estado(); PAGINAS.ajustes(); },
  async nuevaCarpeta() { const r = await pedirCarpeta(); if (!r) return; const x = await api('/api/config', { ...S.cfg, carpetas: [...(S.cfg.carpetas || []), r] }); if (x.error) return aviso(x.error, true); S.cfg = await api('/api/config'); PAGINAS.ajustes(); marcaGuardado(); },
  async quitarCarpeta(el) { S.cfg.carpetas.splice(+el.dataset.i, 1); await guardarCfg(); PAGINAS.ajustes(); marcaGuardado(); },
  async verRegistro() {
    const L = await api('/api/auditoria'); const filas = (Array.isArray(L) ? L : []).reverse();
    dialogo({ titulo: 'Registro de actividad de los agentes', ancho: true, html: filas.length ? `<table class="tabla"><tr><th>Cuándo</th><th>Agente</th><th>Acción</th><th>Detalle</th></tr>${filas.map(x => `<tr><td style="white-space:nowrap">${esc((x.t || '').replace('T', ' '))}</td><td>${esc((agentePorId(x.agente) || {}).nombre || x.agente)}</td><td>${x.accion === 'BLOQUEADO' ? '<span class="eti ko">Bloqueado</span>' : esc(x.accion)}</td><td style="overflow-wrap:anywhere"><code>${esc(x.comando || x.ruta || '')}</code>${x.motivo ? `<div class="ayuda">${esc(x.motivo)}</div>` : ''}</td></tr>`).join('')}</table>` : '<p>Todavía no hay actividad registrada.</p>', botones: [{ t: 'Cerrar', v: null }] });
  },
  async editarMcp(el) { const n = el.dataset.n; const r = await dialogoMcp(n); if (!r) return; const m = { ...(S.cfg.mcp || {}) }; if (n && !r[n]) delete m[n]; S.cfg.mcp = { ...m, ...r }; const x = await guardarCfg(); if (x.error) return aviso(x.error, true); PJ.mcp = null; PAGINAS.ajustes(); ACT.probarMcp(); },
  async quitarMcp(el) { if (!await confirmar('Quitar el conector', `Los agentes dejarán de tener las herramientas de «${el.dataset.n}».`, 'Quitar', true)) return; delete S.cfg.mcp[el.dataset.n]; await guardarCfg(); PJ.mcp = null; PAGINAS.ajustes(); },
  async importarMcp() {
    const d = await api('/api/mcp_detectar', {}); if (d.error) return aviso(d.error, true);
    if (!d.apps.length) return aviso('No encontré conectores configurados en Claude Desktop, Claude Code, Codex, Cursor, VS Code, Windsurf, Cline ni Gemini CLI en este PC.', true);
    const sel = await dialogo({
      titulo: 'Importar conectores de tus apps', ancho: true,
      html: `<p>Estos son los conectores MCP que ya tienes configurados en otras apps de IA de este ordenador. Marca los que quieras usar también en FreeSilience. Después los editas solo aquí.</p>`
        + d.apps.map((a, i) => `<div class="tarj" style="margin:10px 0"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><b>${esc(a.app)}</b><span class="eti">${a.servidores.length}</span><span class="sp" style="flex:1"></span><code class="d" title="${esc(a.fichero)}" style="font-size:11px;opacity:.6;max-width:320px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:rtl">${esc(a.fichero)}</code></div>`
          + a.servidores.map((srv, j) => `<label class="conm"><input type="checkbox" data-app="${esc(a.app)}" data-n="${esc(srv.nombre)}" ${srv.ya ? 'disabled' : 'checked'}><span class="sw"></span><span class="tx"><b>${esc(srv.nombre)}</b>${srv.ya ? ' <span class="eti">ya está</span>' : ''}<span><code>${esc(srv.comando)}</code></span></span></label>`).join('')
          + '</div>').join(''),
      botones: [{ t: 'Cancelar', v: null }, { t: 'Importar', cls: 'pri', pri: true, valor: v => {
        const L = $$('input[data-n]:checked:not(:disabled)', v).map(x => ({ app: x.dataset.app, nombre: x.dataset.n }));
        if (!L.length) { aviso('Marca al menos un conector.'); return false; } return L; } }],
    });
    if (!sel) return;
    const r = await api('/api/mcp_importar', { servidores: sel }); if (r.error) return aviso(r.error, true);
    S.cfg = await api('/api/config'); aviso(`Importados: ${r.importados.join(', ')}.`); PJ.mcp = null; PAGINAS.ajustes(); ACT.probarMcp();
  },
  async probarMcp() { aviso('Arrancando los conectores…'); const r = await api('/api/mcp_probar', {}); if (r.error) return aviso(r.error, true); PJ.mcp = r; if (S.vista === 'ajustes' && PJ.tab === 'conectores') PAGINAS.ajustes(); },
});

iniciar();
