/* ============================================================
   Libreta de campo · modo edición
   ------------------------------------------------------------
   Qué hace:
   - Convierte la página en algo parecido a Canva / Word, pero solo
     para vos: los visitantes no ven nada de esto.
   - Edición de textos (tipografía, tamaño, color, resaltado...).
   - Fichas de especies editables directo en pantalla.
   - Imágenes, stickers y cuadros de texto que se mueven, se
     agrandan y se rotan libremente.
   - Todo se guarda solo en tu navegador (borrador) y se publica
     con el botón "Exportar" (genera un ZIP para subir a GitHub).

   Cómo se activa: abrí tu página con  ?editar  al final de la
   dirección (por ejemplo  https://tuusuario.github.io/tusitio/?editar ).
   Para ocultar el botón otra vez:  ?editar=no
   ============================================================ */
(function () {
  'use strict';

  /* ---------- Constantes ---------- */
  const K_BORRADOR = 'libreta:borrador';
  const K_PERMISO = 'libreta:editor';
  const K_ACTIVO = 'libreta:editando';

  // Colores del sitio + algunos extra
  const PALETA = [
    '#4f5d3a', '#9caf88', '#5c6b78', '#8a6a4a', '#3b3a2f', '#f1e9d6',
    '#ffffff', '#000000', '#b5483a', '#d9a441', '#2f6f8f', '#7a4e8a'
  ];

  // Tipografías: las "g" se descargan de Google Fonts solo si las usás
  const FUENTES = [
    { n: 'Tipografía del sitio', css: "'Century Gothic', 'Avenir', 'Trebuchet MS', sans-serif" },
    { n: 'Georgia', css: "Georgia, 'Times New Roman', serif" },
    { n: 'Playfair Display', css: "'Playfair Display', serif", g: 'Playfair+Display:wght@400;700' },
    { n: 'Lora', css: "'Lora', serif", g: 'Lora:wght@400;700' },
    { n: 'Merriweather', css: "'Merriweather', serif", g: 'Merriweather:wght@400;700' },
    { n: 'Libre Baskerville', css: "'Libre Baskerville', serif", g: 'Libre+Baskerville:wght@400;700' },
    { n: 'Montserrat', css: "'Montserrat', sans-serif", g: 'Montserrat:wght@400;700' },
    { n: 'Poppins', css: "'Poppins', sans-serif", g: 'Poppins:wght@400;700' },
    { n: 'Caveat', css: "'Caveat', cursive", g: 'Caveat:wght@400;700' },
    { n: 'Patrick Hand', css: "'Patrick Hand', cursive", g: 'Patrick+Hand' },
    { n: 'Amatic SC', css: "'Amatic SC', cursive", g: 'Amatic+SC:wght@400;700' },
    { n: 'Special Elite', css: "'Special Elite', monospace", g: 'Special+Elite' }
  ];

  const TAMANOS = [12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64, 80];

  const STICKERS = [
    '🐾', '🐆', '🐅', '🦁', '🦊', '🐺', '🐻', '🦌', '🦙', '🐎', '🐑', '🐇',
    '🦅', '🦉', '🦜', '🦆', '🦢', '🪶', '🐍', '🦎', '🐢', '🐸', '🐟', '🐠',
    '🦈', '🐙', '🦋', '🐝', '🐞', '🐜', '🪲', '🦂', '🕷️', '🌿', '🍃', '🌱',
    '🌳', '🌲', '🌵', '🌸', '🌼', '🍄', '🪨', '⛰️', '🌋', '🌊', '☀️', '🌙',
    '⭐', '✨', '🔭', '🔬', '📷', '📍', '🗺️', '🧭', '📖', '✏️', '💚', '🦴'
  ];

  /* ---------- Utilidades ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  function el(tag, clase, texto) {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto != null && texto !== '') e.textContent = texto;
    return e;
  }

  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const clonar = v => (v == null ? v : JSON.parse(JSON.stringify(v)));
  const redondear = n => Math.round(n * 10) / 10;
  const idNuevo = () => 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const urlSegura = u => /^(https?:\/\/|mailto:)/i.test(String(u || '').trim());

  /* ---------- Limpieza del texto con formato ---------- */
  const TAGS_OK = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'SPAN', 'FONT', 'BR', 'A', 'MARK', 'SUB', 'SUP', 'DIV', 'P']);
  const TAGS_FUERA = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'TEMPLATE', 'SVG', 'MATH']);
  const ESTILOS_OK = ['color', 'background-color', 'background', 'font-family', 'font-size',
    'font-weight', 'font-style', 'text-decoration', 'text-decoration-line', 'text-align'];

  function limpiar(h) {
    const t = document.createElement('template');
    t.innerHTML = String(h == null ? '' : h);
    (function rec(nodo) {
      Array.from(nodo.childNodes).forEach(function (c) {
        if (c.nodeType === 3) return;
        if (c.nodeType !== 1) { c.remove(); return; }
        if (TAGS_FUERA.has(c.tagName.toUpperCase())) { c.remove(); return; }
        if (!TAGS_OK.has(c.tagName.toUpperCase())) {
          rec(c);
          c.replaceWith.apply(c, Array.from(c.childNodes));
          return;
        }
        Array.from(c.attributes).forEach(function (a) {
          const n = a.name.toLowerCase();
          if (n === 'style') {
            const ok = [];
            ESTILOS_OK.forEach(function (p) {
              const v = c.style.getPropertyValue(p);
              if (v && !/url\(|expression|javascript:/i.test(v)) ok.push(p + ': ' + v);
            });
            if (ok.length) c.setAttribute('style', ok.join('; ')); else c.removeAttribute('style');
          } else if (c.tagName === 'A' && n === 'href' && urlSegura(a.value)) {
            /* se conserva */
          } else if (c.tagName === 'FONT' && (n === 'face' || n === 'color' || n === 'size')) {
            /* se conserva */
          } else {
            c.removeAttribute(a.name);
          }
        });
        rec(c);
        if (c.tagName === 'A') {
          if (c.getAttribute('href')) { c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener'); }
          else { c.replaceWith.apply(c, Array.from(c.childNodes)); }
        }
      });
    })(t.content);
    return t.innerHTML;
  }

  /* Los textos se guardan dos veces: "texto" (plano) y "textoHtml" (con formato, solo si hace falta) */
  function html(o, k) { return o[k + 'Html'] != null ? limpiar(o[k + 'Html']) : esc(o[k]); }
  function fijar(o, k, h) {
    const limpio = limpiar(h);
    const t = document.createElement('div');
    t.innerHTML = limpio;
    const plano = t.textContent;
    o[k] = plano;
    if (limpio === esc(plano) || plano.trim() === '') delete o[k + 'Html'];
    else o[k + 'Html'] = limpio;
  }

  /* ---------- Estado ---------- */
  const sitioArchivo = (typeof SITIO !== 'undefined') ? SITIO : null;
  const estado = { sitio: normalizarSitio(clonar(sitioArchivo)) };
  let editando = false;
  let permiso = false;
  let seleccionado = null;
  const locales = new Map();        // 'img/foto.jpg' -> { blob, url }  (fotos todavía sin subir)
  const pila = [];                  // para deshacer
  const textosOriginales = {};      // textos originales de index.html

  function normalizarSitio(s) {
    s = s || {};
    s.objetos = s.objetos || {};
    s.textos = s.textos || {};
    s.pestanas = s.pestanas || {};
    return s;
  }
  function normalizarEspecie(e) {
    e.registro = e.registro || { fecha: '', lugar: '', condicion: '' };
    e.fotos = e.fotos || [];
    e.observaciones = e.observaciones || [];
    e.hipotesis = e.hipotesis || [];
    e.publicado = e.publicado || [];
    return e;
  }

  function instantanea() {
    pila.push(JSON.stringify({ e: ESPECIES, s: estado.sitio }));
    if (pila.length > 40) pila.shift();
  }
  function deshacer() {
    const s = pila.pop();
    if (!s) { aviso('No hay nada para deshacer.'); return; }
    const d = JSON.parse(s);
    ESPECIES.splice.apply(ESPECIES, [0, ESPECIES.length].concat(d.e));
    estado.sitio = normalizarSitio(d.s);
    seleccionado = null;
    aplicarTextos();
    refrescar();
    cambiado();
  }

  /* ---------- Guardado del borrador (en este navegador) ---------- */
  let tmrGuardar = null;
  function cambiado() {
    clearTimeout(tmrGuardar);
    tmrGuardar = setTimeout(guardarBorrador, 300);
    marcarEstado('Guardando…');
  }
  function guardarBorrador() {
    try {
      localStorage.setItem(K_BORRADOR, JSON.stringify({ e: ESPECIES, s: estado.sitio }));
      marcarEstado('Borrador guardado en este navegador (todavía sin publicar)');
    } catch (err) {
      marcarEstado('⚠ No se pudo guardar el borrador');
    }
  }
  function leerBorrador() {
    try { return JSON.parse(localStorage.getItem(K_BORRADOR) || 'null'); } catch (e) { return null; }
  }
  let hayBorrador = false;
  function aplicarBorrador() {
    const b = leerBorrador();
    if (!b || !Array.isArray(b.e)) return;
    const archivo = JSON.stringify({ e: ESPECIES, s: estado.sitio });
    const mio = JSON.stringify({ e: b.e, s: normalizarSitio(b.s) });
    if (archivo === mio) { localStorage.removeItem(K_BORRADOR); return; }   // ya está publicado
    ESPECIES.splice.apply(ESPECIES, [0, ESPECIES.length].concat(b.e));
    estado.sitio = normalizarSitio(b.s);
    hayBorrador = true;
  }

  /* ---------- Imágenes locales (IndexedDB) ---------- */
  let dbPromesa = null;
  function db() {
    if (!dbPromesa) {
      dbPromesa = new Promise(function (ok, mal) {
        if (typeof indexedDB === 'undefined') { mal(new Error('Sin IndexedDB')); return; }
        const r = indexedDB.open('libreta-imagenes', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('imgs', { keyPath: 'nombre' }); };
        r.onsuccess = function () { ok(r.result); };
        r.onerror = function () { mal(r.error); };
      });
    }
    return dbPromesa;
  }
  function idb(modo, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, mal) {
        const t = d.transaction('imgs', modo);
        const r = fn(t.objectStore('imgs'));
        t.oncomplete = function () { ok(r && r.result); };
        t.onerror = function () { mal(t.error); };
        t.onabort = function () { mal(t.error); };
      });
    });
  }
  const imgGuardar = (nombre, blob) => idb('readwrite', s => s.put({ nombre: nombre, blob: blob }));
  const imgTodas = () => idb('readonly', s => s.getAll());
  const imgBorrar = nombre => idb('readwrite', s => s.delete(nombre));

  function srcDe(ruta) {
    const l = locales.get(ruta);
    return l ? l.url : ruta;
  }

  async function cargarLocales() {
    try {
      const todas = await imgTodas();
      (todas || []).forEach(function (r) {
        const ruta = 'img/' + r.nombre;
        if (!locales.has(ruta)) locales.set(ruta, { blob: r.blob, url: URL.createObjectURL(r.blob) });
      });
    } catch (e) { /* sin imágenes locales */ }
  }

  // Si una foto ya está publicada en el sitio, no hace falta seguir guardándola aquí
  function limpiarPublicadas() {
    locales.forEach(function (l, ruta) {
      fetch(ruta, { method: 'HEAD', cache: 'no-store' }).then(function (res) {
        if (res.ok) {
          imgBorrar(ruta.replace(/^img\//, '')).catch(function () {});
          locales.delete(ruta);
        }
      }).catch(function () {});
    });
  }

  async function reducir(file, max) {
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) { bmp = await createImageBitmap(file); }
    const f = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (f === 1 && file.size < 1500000) { if (bmp.close) bmp.close(); return file; }
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * f);
    c.height = Math.round(bmp.height * f);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    if (bmp.close) bmp.close();
    const tipo = file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
    return new Promise(function (ok, mal) {
      c.toBlob(function (b) { b ? ok(b) : mal(new Error('No se pudo procesar la imagen')); }, tipo, 0.88);
    });
  }

  // Guarda la imagen en el navegador y devuelve su ruta (img/nombre.ext)
  async function procesarImagen(file) {
    let blob = file;
    if (/^image\/(jpeg|png|webp)$/.test(file.type)) {
      try { blob = await reducir(file, 1800); } catch (e) { blob = file; }
    }
    const tipo = blob.type || file.type;
    const ext = tipo === 'image/png' ? 'png' : tipo === 'image/webp' ? 'webp'
      : tipo === 'image/gif' ? 'gif' : tipo === 'image/svg+xml' ? 'svg' : 'jpg';
    const base = (file.name || 'imagen').replace(/\.[^.]+$/, '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'imagen';
    const nombre = base + '-' + Math.random().toString(36).slice(2, 6) + '.' + ext;
    const ruta = 'img/' + nombre;
    await imgGuardar(nombre, blob);
    locales.set(ruta, { blob: blob, url: URL.createObjectURL(blob) });
    return ruta;
  }

  function elegirArchivos(multiple, cb) {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = 'image/*';
    i.multiple = !!multiple;
    i.style.display = 'none';
    document.body.append(i);
    i.addEventListener('change', function () {
      const fs = Array.from(i.files || []);
      i.remove();
      if (fs.length) cb(fs);
    });
    i.click();
  }

  /* ---------- ZIP sin librerías (para exportar) ---------- */
  const TABLA_CRC = (function () {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(b) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < b.length; i++) c = TABLA_CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function crearZip(archivos) {
    const enc = new TextEncoder();
    const partes = [];
    const central = [];
    let offset = 0;
    const f = new Date();
    const hora = (f.getHours() << 11) | (f.getMinutes() << 5) | (f.getSeconds() >> 1);
    const fecha = ((f.getFullYear() - 1980) << 9) | ((f.getMonth() + 1) << 5) | f.getDate();
    archivos.forEach(function (a) {
      const nom = enc.encode(a.nombre);
      const crc = crc32(a.datos);
      const len = a.datos.length;
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, hora, true); lh.setUint16(12, fecha, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, len, true); lh.setUint32(22, len, true);
      lh.setUint16(26, nom.length, true); lh.setUint16(28, 0, true);
      partes.push(new Uint8Array(lh.buffer), nom, a.datos);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, hora, true);
      ch.setUint16(14, fecha, true); ch.setUint32(16, crc, true); ch.setUint32(20, len, true);
      ch.setUint32(24, len, true); ch.setUint16(28, nom.length, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), nom);
      offset += 30 + nom.length + len;
    });
    const tamCentral = central.reduce((s, p) => s + p.length, 0);
    const fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true);
    fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true);
    fin.setUint32(12, tamCentral, true); fin.setUint32(16, offset, true);
    return new Blob(partes.concat(central, [new Uint8Array(fin.buffer)]), { type: 'application/zip' });
  }

  function descargar(blob, nombre) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nombre; a.style.display = 'none';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  /* ---------- Exportar ---------- */
  function sitioLimpio() {
    const s = clonar(estado.sitio);
    Object.keys(s.objetos).forEach(function (k) { if (!s.objetos[k].length) delete s.objetos[k]; });
    Object.keys(s.pestanas).forEach(function (k) { if (!s.pestanas[k].length) delete s.pestanas[k]; });
    return s;
  }
  function generarJs() {
    return '// Datos de la libreta de campo.\n'
      + '// Este archivo lo genera el modo edición de la página (también lo podés editar a mano).\n\n'
      + 'const ESPECIES = ' + JSON.stringify(ESPECIES, null, 2) + ';\n\n'
      + 'const SITIO = ' + JSON.stringify(sitioLimpio(), null, 2) + ';\n';
  }
  function rutasUsadas() {
    const u = new Set();
    ESPECIES.forEach(e => (e.fotos || []).forEach(f => u.add(f.archivo)));
    Object.keys(estado.sitio.objetos).forEach(k =>
      estado.sitio.objetos[k].forEach(o => { if (o.tipo === 'imagen') u.add(o.src); }));
    Object.keys(estado.sitio.pestanas).forEach(k =>
      estado.sitio.pestanas[k].forEach(t => (t.bloques || []).forEach(b =>
        (b.fotos || []).forEach(f => u.add(f.archivo)))));
    return u;
  }
  async function exportar() {
    guardarBorrador();
    marcarEstado('Preparando el ZIP…');
    try {
      const enc = new TextEncoder();
      const archivos = [{ nombre: 'datos/especies.js', datos: enc.encode(generarJs()) }];
      const usadas = rutasUsadas();
      let n = 0;
      for (const par of locales) {
        if (usadas.has(par[0])) {
          archivos.push({ nombre: par[0], datos: new Uint8Array(await par[1].blob.arrayBuffer()) });
          n++;
        }
      }
      descargar(crearZip(archivos), 'libreta-para-subir.zip');
      marcarEstado('ZIP descargado');
      mostrarInstrucciones(n);
    } catch (e) {
      marcarEstado('⚠ No se pudo armar el ZIP');
    }
  }

  function mostrarInstrucciones(nFotos) {
    cerrarModal();
    const fondo = el('div', 'editor-modal');
    const caja = el('div', 'editor-modal-caja');
    caja.setAttribute('role', 'dialog');
    caja.setAttribute('aria-modal', 'true');
    caja.append(el('h3', '', 'Listo, descargaste tus cambios'));
    caja.append(el('p', '', nFotos
      ? 'El ZIP trae tus textos y ' + nFotos + (nFotos === 1 ? ' foto nueva.' : ' fotos nuevas.')
      : 'El ZIP trae tus textos y diseños (no hay fotos nuevas).'));
    const pasos = document.createElement('ol');
    [
      'Descomprimí el archivo libreta-para-subir.zip (clic derecho → Extraer todo).',
      'Entrá a tu repositorio en GitHub → Add file → Upload files.',
      'Arrastrá a esa ventana las carpetas que aparecen adentro (datos' + (nFotos ? ' e img' : '') + ').',
      'Escribí un mensaje corto (por ejemplo "Actualizo fichas") y apretá Commit changes.',
      'En uno o dos minutos los cambios se ven publicados.'
    ].forEach(t => pasos.append(el('li', '', t)));
    caja.append(pasos);
    const ok = el('button', 'editor-btn-fuerte', 'Entendido');
    ok.type = 'button';
    ok.addEventListener('click', cerrarModal);
    caja.append(ok);
    fondo.append(caja);
    document.body.append(fondo);
    ok.focus();
  }
  function cerrarModal() { $$('.editor-modal').forEach(m => m.remove()); }

  /* ---------- Fuentes de Google (solo las que se usan) ---------- */
  const fuentesCargadas = new Set();
  function cargarFuentes(todas) {
    const usado = JSON.stringify([ESPECIES, estado.sitio]);
    const lista = FUENTES.filter(f => f.g && !fuentesCargadas.has(f.n) && (todas || usado.indexOf(f.n) !== -1));
    if (!lista.length) return;
    lista.forEach(f => fuentesCargadas.add(f.n));
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?' + lista.map(f => 'family=' + f.g).join('&') + '&display=swap';
    document.head.append(l);
  }

  /* ---------- Textos fijos de index.html ---------- */
  function mapaTextos() {
    const m = {};
    const t = $('.titulo-sitio'); if (t) m['cab:titulo'] = t;
    const s = $('.subtitulo'); if (s) m['cab:sub'] = s;
    $$('.seccion').forEach(function (sec) {
      const hijos = Array.from(sec.children);
      const h2 = hijos.find(c => c.tagName === 'H2');
      if (h2) m[sec.id + ':h2'] = h2;
      hijos.filter(c => c.tagName === 'P').forEach((p, i) => { m[sec.id + ':p' + i] = p; });
    });
    return m;
  }
  function guardarOriginales() {
    const m = mapaTextos();
    Object.keys(m).forEach(k => { textosOriginales[k] = m[k].innerHTML; });
  }
  function aplicarTextos() {
    const m = mapaTextos();
    Object.keys(m).forEach(function (k) {
      if (estado.sitio.textos[k] != null) m[k].innerHTML = limpiar(estado.sitio.textos[k]);
      else if (textosOriginales[k] != null) m[k].innerHTML = textosOriginales[k];
    });
  }
  function textosEditables(si) {
    const m = mapaTextos();
    Object.keys(m).forEach(function (k) {
      const e = m[k];
      if (si) {
        if (!e._ed) {
          hacerEditable(e, function (h) { estado.sitio.textos[k] = limpiar(h); }, k.indexOf(':p') !== -1);
          e._ed = true;
        }
        e.setAttribute('contenteditable', 'true');
      } else {
        e.removeAttribute('contenteditable');
      }
    });
  }

  /* ---------- Texto editable (con formato) ---------- */
  let rangoGuardado = null;
  let editableActivo = null;

  function editableDe(nodo) {
    const e = nodo && (nodo.nodeType === 1 ? nodo : nodo.parentElement);
    return e && e.closest ? e.closest('[contenteditable="true"]') : null;
  }
  document.addEventListener('selectionchange', function () {
    const s = window.getSelection && window.getSelection();
    if (!s || !s.rangeCount) return;
    const r = s.getRangeAt(0);
    const e = editableDe(r.commonAncestorContainer);
    if (e) { rangoGuardado = r.cloneRange(); editableActivo = e; }
  });

  function hacerEditable(e, guardar, multilinea) {
    e.setAttribute('contenteditable', 'true');
    e.setAttribute('spellcheck', 'true');
    e.lang = 'es';
    e.addEventListener('input', function () { guardar(e.innerHTML); cambiado(); });
    e.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.ctrlKey && !ev.metaKey) {
        ev.preventDefault();
        if (multilinea) document.execCommand('insertLineBreak');
        else e.blur();
      }
    });
    e.addEventListener('paste', function (ev) {
      const cd = ev.clipboardData;
      if (!cd) return;
      const texto = cd.getData('text/plain');
      const hayImagen = Array.from(cd.files || []).some(f => /^image\//.test(f.type));
      if (hayImagen && !texto) return;          // la imagen la maneja el pegado general
      ev.preventDefault();                       // texto siempre plano: evita traer estilos raros
      document.execCommand('insertText', false, texto);
    });
  }

  function campo(tag, obj, clave, clase, multilinea, ph) {
    const e = el(tag, clase);
    e.innerHTML = html(obj, clave);
    if (editando) {
      hacerEditable(e, h => fijar(obj, clave, h), !!multilinea);
      if (ph) e.setAttribute('data-ph', ph);
    }
    return e;
  }

  /* ---------- Fichas de especies ---------- */
  function contenedorEsp() { return document.getElementById('contenedor-especies'); }

  function slug(t) {
    return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'especie';
  }

  function boton(txt, titulo, fn, clase) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = txt;
    b.title = titulo;
    b.setAttribute('aria-label', titulo);
    if (clase) b.className = clase;
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', fn);
    return b;
  }

  function mostrarLista() {
    const cont = contenedorEsp();
    if (!cont) return;
    const tarjetas = el('div', 'tarjetas');
    ESPECIES.forEach(function (esp) {
      normalizarEspecie(esp);
      const t = el('a', 'tarjeta');
      t.href = '#especies/' + esp.id;
      if (esp.fotos.length > 0) {
        const m = document.createElement('img');
        m.src = srcDe(esp.fotos[0].archivo);
        m.alt = esp.fotos[0].descripcion || '';
        m.className = 'miniatura';
        m.loading = 'lazy';
        t.append(m);
      }
      const s = document.createElement('strong');
      s.innerHTML = html(esp, 'nombreComun');
      const c = el('span', 'cientifico');
      c.innerHTML = html(esp, 'nombreCientifico');
      t.append(s, c);
      tarjetas.append(t);
    });
    if (editando) {
      const n = el('a', 'tarjeta tarjeta-nueva');
      n.href = '#especies';
      n.append(el('strong', '', '+ Nueva especie'), el('span', '', 'Agregar una ficha en blanco'));
      n.addEventListener('click', function (ev) { ev.preventDefault(); crearEspecie(); });
      tarjetas.append(n);
    }
    cont.replaceChildren(tarjetas);
  }

  function crearEspecie() {
    const nombre = prompt('Nombre común de la especie:');
    if (!nombre || !nombre.trim()) return;
    instantanea();
    let id = slug(nombre), n = 2;
    while (ESPECIES.some(e => e.id === id)) id = slug(nombre) + '-' + (n++);
    ESPECIES.push(normalizarEspecie({
      id: id, nombreComun: nombre.trim(), nombreCientifico: 'Nombre científico',
      registro: { fecha: '', lugar: '', condicion: '' }
    }));
    cambiado();
    location.hash = '#especies/' + id;
  }

  function eliminarEspecie(esp) {
    if (!confirm('¿Eliminar la ficha de "' + esp.nombreComun + '"? Podés deshacerlo con Ctrl+Z o el botón Deshacer.')) return;
    instantanea();
    const i = ESPECIES.indexOf(esp);
    if (i >= 0) ESPECIES.splice(i, 1);
    delete estado.sitio.objetos['especies/' + esp.id];
    cambiado();
    location.hash = '#especies';
    refrescar();
  }

  function crearItem(esp, clave, item) {
    const w = el('div', 'item');
    const p = document.createElement('p');
    p.innerHTML = html(item, 'texto');
    if (editando) {
      hacerEditable(p, h => fijar(item, 'texto', h), true);
      p.setAttribute('data-ph', 'Escribí acá…');
    }
    w.append(p);
    if (item.fuente) {
      const linea = el('p', 'fuente');
      linea.append('Fuente: ');
      const a = document.createElement('a');
      a.innerHTML = html(item.fuente, 'titulo');
      if (urlSegura(item.fuente.url)) a.href = item.fuente.url;
      a.target = '_blank';
      a.rel = 'noopener';
      if (editando) {
        hacerEditable(a, h => fijar(item.fuente, 'titulo', h), false);
        a.setAttribute('data-ph', 'Título de la fuente');
      }
      linea.append(a);
      w.append(linea);
    }
    if (editando) {
      const ac = el('div', 'acciones');
      ac.append(boton(item.fuente ? '🔗 Cambiar enlace' : '🔗 Agregar fuente', 'Fuente de este párrafo', function () {
        const url = prompt('Dirección de la fuente (https://…):', item.fuente ? item.fuente.url : '');
        if (url == null) return;
        if (!urlSegura(url)) { aviso('La dirección tiene que empezar con https://'); return; }
        instantanea();
        if (item.fuente) item.fuente.url = url.trim();
        else item.fuente = { titulo: prompt('Título de la fuente:') || 'Fuente', url: url.trim() };
        cambiado(); refrescar();
      }));
      if (item.fuente) {
        ac.append(boton('Quitar fuente', 'Quitar la fuente', function () {
          instantanea(); delete item.fuente; cambiado(); refrescar();
        }));
      }
      ac.append(boton('✕ Quitar párrafo', 'Quitar este párrafo', function () {
        instantanea();
        const i = esp[clave].indexOf(item);
        if (i >= 0) esp[clave].splice(i, 1);
        cambiado(); refrescar();
      }));
      w.append(ac);
    }
    return w;
  }

  function bloque(titulo, etiqueta, clase, esp, clave, textoVacio) {
    const caja = el('div', 'bloque ' + clase);
    caja.append(el('h3', '', titulo), el('span', 'etiqueta', etiqueta));
    const items = esp[clave];
    if (!items.length) caja.append(el('p', 'vacio', textoVacio));
    items.forEach(it => caja.append(crearItem(esp, clave, it)));
    if (editando) {
      const ac = el('div', 'acciones acciones-bloque');
      ac.append(boton('+ Agregar párrafo', 'Agregar un párrafo', function () {
        instantanea(); items.push({ texto: '' }); cambiado(); refrescar(); enfocarUltimo(caja);
      }));
      ac.append(boton('+ Párrafo con fuente', 'Agregar un párrafo con fuente', function () {
        const url = prompt('Dirección de la fuente (https://…):');
        if (url == null) return;
        if (!urlSegura(url)) { aviso('La dirección tiene que empezar con https://'); return; }
        const tit = prompt('Título de la fuente:') || 'Fuente';
        instantanea(); items.push({ texto: '', fuente: { titulo: tit, url: url.trim() } });
        cambiado(); refrescar(); enfocarUltimo(caja);
      }));
      caja.append(ac);
    }
    return caja;
  }
  function enfocarUltimo(caja) {
    // después de redibujar, el bloque es otro nodo: se busca por su título
    const titulo = $('h3', caja).textContent;
    const nuevo = $$('.ficha .bloque').find(b => $('h3', b).textContent === titulo);
    const ps = nuevo ? $$('.item > p[contenteditable]', nuevo) : [];
    if (ps.length) ps[ps.length - 1].focus();
  }

  function mostrarFicha(esp) {
    normalizarEspecie(esp);
    const cont = contenedorEsp();
    if (!cont) return;
    const ficha = el('article', 'ficha');

    const volver = el('a', 'volver', '← Volver a especies');
    volver.href = '#especies';
    ficha.append(volver);

    ficha.append(campo('h3', esp, 'nombreComun', '', false, 'Nombre común'));
    ficha.append(campo('p', esp, 'nombreCientifico', 'nombre-cientifico', false, 'Nombre científico'));

    const galeria = el('div', 'galeria');
    esp.fotos.forEach(function (foto) {
      const fig = document.createElement('figure');
      const im = document.createElement('img');
      im.src = srcDe(foto.archivo);
      im.alt = foto.descripcion || '';
      im.loading = 'lazy';
      fig.append(im, campo('figcaption', foto, 'descripcion', '', false, 'Descripción de la foto'));
      if (editando) {
        const ac = el('div', 'acciones');
        ac.append(boton('Cambiar foto', 'Cambiar esta foto', function () {
          elegirArchivos(false, async function (fs) {
            try { const ruta = await procesarImagen(fs[0]); instantanea(); foto.archivo = ruta; cambiado(); refrescar(); }
            catch (e) { aviso('No se pudo cargar la foto.'); }
          });
        }));
        ac.append(boton('✕ Quitar foto', 'Quitar esta foto', function () {
          instantanea();
          const i = esp.fotos.indexOf(foto);
          if (i >= 0) esp.fotos.splice(i, 1);
          cambiado(); refrescar();
        }));
        fig.append(ac);
      }
      galeria.append(fig);
    });
    ficha.append(galeria);
    if (editando) {
      const ac = el('div', 'acciones');
      ac.append(boton('+ Agregar foto', 'Agregar una foto a la ficha', function () {
        elegirArchivos(true, async function (fs) {
          try {
            instantanea();
            for (const f of fs) esp.fotos.push({ archivo: await procesarImagen(f), descripcion: '' });
            cambiado(); refrescar();
          } catch (e) { aviso('No se pudo cargar la foto.'); }
        });
      }));
      ficha.append(ac);
    }

    const reg = el('div', 'bloque propia');
    reg.append(el('h3', '', 'Datos del registro'), el('span', 'etiqueta', 'Observación propia'));
    [['Fecha: ', 'fecha'], ['Lugar: ', 'lugar'], ['Condición: ', 'condicion']].forEach(function (par) {
      const p = document.createElement('p');
      p.append(par[0], campo('span', esp.registro, par[1], 'valor-registro', false, '…'));
      reg.append(p);
    });
    ficha.append(reg);

    ficha.append(bloque('Observaciones propias', 'Observación propia', 'propia', esp, 'observaciones', 'Todavía no hay observaciones cargadas.'));
    ficha.append(bloque('Hipótesis e interpretaciones', 'Hipótesis', 'hipotesis', esp, 'hipotesis', 'Todavía no hay hipótesis cargadas.'));
    ficha.append(bloque('Información publicada', 'Información publicada', 'publicado', esp, 'publicado', 'Todavía no hay información publicada cargada.'));

    if (editando) {
      const ac = el('div', 'acciones');
      ac.append(boton('Eliminar esta ficha', 'Eliminar esta ficha de especie', () => eliminarEspecie(esp), 'peligro'));
      ficha.append(ac);
    }
    cont.replaceChildren(ficha);
  }

  /* ---------- Capa libre: imágenes, stickers y cuadros de texto ---------- */
  const PESTANEABLES = ['cuaderno', 'paleontologia', 'portfolio', 'sobre-mi'];
  function pestanasDe(sec) { return (estado.sitio.pestanas && estado.sitio.pestanas[sec]) || []; }

  function paginaActual() {
    const p = location.hash.replace('#', '').split('/');
    const sec = $$('.seccion').find(s => s.id === p[0]);
    const id = sec ? sec.id : 'inicio';
    let sub = '';
    if (id === 'especies' || id === 'territorio') sub = p[1] || '';
    else if (PESTANEABLES.indexOf(id) !== -1) {
      const tabs = pestanasDe(id);
      sub = tabs.some(t => t.id === p[1]) ? p[1] : (tabs.length ? tabs[0].id : '');
    }
    return { seccion: id, sub: sub, clave: sub ? id + '/' + sub : id };
  }
  function listaActual(crear) {
    const k = paginaActual().clave;
    if (!estado.sitio.objetos[k] && crear) estado.sitio.objetos[k] = [];
    return estado.sitio.objetos[k] || [];
  }
  function buscarObjeto(id) { return listaActual().find(o => o.id === id); }
  function siguienteZ() { return listaActual().reduce((m, o) => Math.max(m, o.z || 1), 0) + 1; }

  // Objetos "laterales": x es la distancia en px desde el centro de la columna, w es el ancho en px.
  // Solo se ven en pantallas anchas (compu). Los demás usan % de la columna y se ven en todos lados.
  function aplicarGeometria(e, o) {
    e.classList.toggle('lateral', !!o.lado);
    e.style.left = o.lado ? 'calc(50% ' + (o.x < 0 ? '- ' + (-o.x) : '+ ' + o.x) + 'px)' : o.x + '%';
    e.style.top = o.y + 'px';
    e.style.zIndex = String(o.z || 1);
    e.style.transform = o.rot ? 'rotate(' + o.rot + 'deg)' : '';
    if (o.tipo === 'sticker') e.style.fontSize = o.w + (o.lado ? 'px' : 'cqw');
    else e.style.width = o.w + (o.lado ? 'px' : '%');
    if (o.tipo === 'texto') e.style.setProperty('--fs', String(o.fs || 1));
  }

  function crearObjeto(o) {
    const e = el('div', 'obj obj-' + o.tipo);
    e.dataset.id = o.id;
    aplicarGeometria(e, o);
    if (o.tipo === 'imagen') {
      const im = document.createElement('img');
      im.src = srcDe(o.src);
      im.alt = o.alt || '';
      im.draggable = false;
      e.append(im);
    } else if (o.tipo === 'sticker') {
      const s = el('span', 'emoji', o.emoji);
      s.setAttribute('role', 'img');
      s.setAttribute('aria-label', 'Sticker');
      e.append(s);
    } else {
      const c = el('div', 'cont');
      c.innerHTML = limpiar(o.html || '');
      if (editando) hacerEditable(c, h => { o.html = limpiar(h); }, true);
      e.append(c);
    }
    if (editando) {
      e.append(el('span', 'h h-res'), el('span', 'h h-rot'));
      const del = el('button', 'h h-del', '✕');
      del.type = 'button';
      del.title = 'Borrar';
      del.setAttribute('aria-label', 'Borrar este elemento');
      del.addEventListener('click', function () { borrarObjeto(o.id); });
      e.append(del);
      if (o.tipo === 'texto') {
        const m = el('span', 'h h-mov', '✥'); m.title = 'Mover'; e.append(m);
        const a = el('span', 'h h-ancho'); a.title = 'Cambiar el ancho (el texto se acomoda)'; e.append(a);
      }
      e.addEventListener('pointerdown', function (ev) {
        if (ev.button !== 0) return;
        const t = ev.target;
        seleccionar(o.id);
        if (t.closest('.h-del')) return;
        let modo = 'mover';
        if (t.closest('.h-res')) modo = 'tam';
        else if (t.closest('.h-ancho')) modo = 'ancho';
        else if (t.closest('.h-rot')) modo = 'rot';
        else if (o.tipo === 'texto' && !t.closest('.h-mov')) return;   // clic dentro del texto: se edita
        ev.preventDefault();
        ev.stopPropagation();
        iniciarGesto(modo, ev, o, e);
      });
    }
    return e;
  }

  function iniciarGesto(modo, ev, o, e) {
    instantanea();
    const capa = e.parentElement;
    const r = capa.getBoundingClientRect();
    const x0 = ev.clientX, y0 = ev.clientY, ox = o.x, oy = o.y, ow = o.w, ofs = o.fs || 1;
    const rc = e.getBoundingClientRect();
    const cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
    function mover(m) {
      const dx = m.clientX - x0, dy = m.clientY - y0;
      if (modo === 'mover') {
        if (o.lado) {
          const lim = window.innerWidth / 2;
          o.x = redondear(Math.max(-lim, Math.min(lim - 20, ox + dx)));
        } else {
          o.x = redondear(Math.max(-5, Math.min(98, ox + dx / (r.width || 1) * 100)));
        }
        o.y = redondear(Math.max(0, oy + dy));
      } else if (modo === 'tam' || modo === 'ancho') {
        o.w = o.lado
          ? redondear(Math.max(20, Math.min(window.innerWidth, ow + dx)))
          : redondear(Math.max(2, Math.min(100, ow + dx / (r.width || 1) * 100)));
        // en un cuadro de texto, la esquina agranda también las letras
        if (modo === 'tam' && o.tipo === 'texto') o.fs = Math.max(0.3, Math.round(ofs * (o.w / ow) * 100) / 100);
      } else {
        let a = Math.atan2(m.clientY - cy, m.clientX - cx) * 180 / Math.PI + 90;
        if (m.shiftKey) a = Math.round(a / 15) * 15;
        o.rot = redondear(a);
      }
      aplicarGeometria(e, o);
    }
    function soltar() {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
      ajustarAlto();
      cambiado();
    }
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
  }

  function ajustarAlto() {
    const sec = document.getElementById(paginaActual().seccion);
    if (!sec) return;
    const capa = $('.capa-libre', sec);
    sec.style.minHeight = '';
    if (!capa) return;
    let max = 0;
    $$('.obj', capa).forEach(function (e) { max = Math.max(max, e.offsetTop + e.offsetHeight); });
    let necesario = max ? max + 24 : 0;
    if (editando) necesario = Math.max(necesario, Math.round(window.innerHeight * 0.6));
    if (necesario > sec.offsetHeight) sec.style.minHeight = necesario + 'px';
  }

  function renderCapa() {
    $$('.capa-libre').forEach(c => c.remove());
    $$('.seccion').forEach(s => { s.style.minHeight = ''; });
    const pg = paginaActual();
    const sec = document.getElementById(pg.seccion);
    if (!sec) return;
    const capa = el('div', 'capa-libre');
    capa.dataset.pagina = pg.clave;
    (estado.sitio.objetos[pg.clave] || []).forEach(o => capa.append(crearObjeto(o)));
    sec.append(capa);
    if (seleccionado) {
      const s = $('.obj[data-id="' + seleccionado + '"]', capa);
      if (s) s.classList.add('sel'); else seleccionado = null;
    }
    ajustarAlto();
    actualizarBarra();
  }

  function refrescar() {
    if (typeof actualizar === 'function') actualizar();
    renderPestanas();
    renderCapa();
  }

  function seleccionar(id) {
    seleccionado = id;
    $$('.capa-libre .obj').forEach(e => e.classList.toggle('sel', e.dataset.id === id));
    const o = id && buscarObjeto(id);
    if (o && o.tipo === 'texto') {
      const c = $('.obj[data-id="' + id + '"] .cont');
      if (c) {
        editableActivo = c;
        const r = document.createRange();
        r.selectNodeContents(c);
        rangoGuardado = r;
      }
    }
    actualizarBarra();
  }

  function posicionVisible(i) {
    const capa = $('.capa-libre');
    const r = capa ? capa.getBoundingClientRect() : { top: 0 };
    return { x: 20 + (i || 0) * 3, y: Math.max(8, Math.round(window.innerHeight * 0.3 - r.top)) + (i || 0) * 20 };
  }
  function añadirObjeto(o) {
    instantanea();
    o.id = idNuevo();
    o.z = siguienteZ();
    o.rot = o.rot || 0;
    listaActual(true).push(o);
    seleccionado = o.id;
    renderCapa();
    cambiado();
    return o;
  }
  function borrarObjeto(id) {
    instantanea();
    const k = paginaActual().clave;
    estado.sitio.objetos[k] = listaActual().filter(o => o.id !== id);
    seleccionado = null;
    renderCapa();
    cambiado();
  }
  function duplicarObjeto() {
    const o = seleccionado && buscarObjeto(seleccionado);
    if (!o) return;
    const c = clonar(o);
    c.x = Math.min(95, o.x + 3);
    c.y = o.y + 24;
    añadirObjeto(c);
  }
  function ordenarZ(frente) {
    const o = seleccionado && buscarObjeto(seleccionado);
    if (!o) return;
    instantanea();
    const zs = listaActual().map(x => x.z || 1);
    o.z = frente ? Math.max.apply(null, zs) + 1 : Math.min.apply(null, zs) - 1;
    renderCapa();
    cambiado();
  }
  const ANCHO_COMPU = 1100;   // desde este ancho de pantalla se ven los elementos laterales
  function alternarLateral() {
    const o = seleccionado && buscarObjeto(seleccionado);
    const capa = $('.capa-libre');
    if (!o || !capa) return;
    const W = capa.getBoundingClientRect().width || 960;
    if (!o.lado) {
      const margen = (window.innerWidth - W) / 2;
      if (window.innerWidth < ANCHO_COMPU || margen < 90) {
        aviso('Para poner cosas a los costados abrí la página en una pantalla ancha (compu, con la ventana grande).');
        return;
      }
      instantanea();
      const wpx = Math.max(40, Math.min(o.w / 100 * W, margen - 30));
      o.lado = true;
      o.w = redondear(wpx);
      o.x = redondear(-W / 2 - wpx - 12);       // queda pegado al borde izquierdo de la columna
      aviso('Ahora está al costado (solo se ve en compu). Arrastralo donde quieras.');
    } else {
      instantanea();
      const wpx = o.w;
      o.w = redondear(Math.max(2, Math.min(100, wpx / W * 100)));
      o.x = redondear(Math.max(0, Math.min(90, (o.x + W / 2) / W * 100)));
      delete o.lado;
      aviso('Volvió a la columna (se ve en compu y en celu).');
    }
    renderCapa();
    cambiado();
  }

  function descripcionImagen() {
    const o = seleccionado && buscarObjeto(seleccionado);
    if (!o || o.tipo !== 'imagen') return;
    const t = prompt('Describí la imagen en una frase (para personas que usan lector de pantalla):', o.alt || '');
    if (t == null) return;
    instantanea();
    o.alt = t.trim();
    renderCapa();
    cambiado();
  }

  async function insertarImagenes(files, cx, cy) {
    marcarEstado('Cargando imagen…');
    let i = 0;
    for (const f of files) {
      try {
        const ruta = await procesarImagen(f);
        const o = { tipo: 'imagen', src: ruta, alt: '', w: 35 };
        const pos = posicionVisible(i);
        o.x = pos.x; o.y = pos.y;
        if (cx != null) {
          const r = ($('.capa-libre') || document.body).getBoundingClientRect();
          o.x = redondear(Math.max(0, Math.min(65, (cx - r.left) / (r.width || 1) * 100 - o.w / 2)));
          o.y = Math.max(0, Math.round(cy - r.top) - 40 + i * 20);
        }
        añadirObjeto(o);
        i++;
      } catch (e) {
        aviso('No se pudo cargar ' + (f.name || 'la imagen') + '.');
      }
    }
    marcarEstado('Imagen agregada. Arrastrala, agrandala o rotala con los círculos.');
  }
  function añadirSticker(emoji) {
    const pos = posicionVisible(0);
    añadirObjeto({ tipo: 'sticker', emoji: emoji, w: 8, x: pos.x + 20, y: pos.y });
  }
  function añadirTexto() {
    const pos = posicionVisible(0);
    const o = añadirObjeto({ tipo: 'texto', html: 'Escribí acá', w: 30, x: pos.x, y: pos.y });
    const c = $('.obj[data-id="' + o.id + '"] .cont');
    if (c) {
      c.focus();
      const r = document.createRange();
      r.selectNodeContents(c);
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
    }
  }

  /* ---------- Pestañas dentro de las secciones ---------- */
  function mover(lista, i, d) {
    const j = i + d;
    if (j < 0 || j >= lista.length) return;
    const t = lista[i]; lista[i] = lista[j]; lista[j] = t;
  }

  function crearPestana(sec) {
    const nombre = prompt('Nombre de la pestaña (por ejemplo "Mi balcón platense"):');
    if (!nombre || !nombre.trim()) return;
    instantanea();
    if (!estado.sitio.pestanas[sec]) estado.sitio.pestanas[sec] = [];
    const tabs = estado.sitio.pestanas[sec];
    let id = slug(nombre), n = 2;
    while (tabs.some(t => t.id === id)) id = slug(nombre) + '-' + (n++);
    tabs.push({ id: id, titulo: nombre.trim(), bloques: [] });
    cambiado();
    location.hash = '#' + sec + '/' + id;
  }

  function figuraPestana(lista, foto) {
    const fig = document.createElement('figure');
    const im = document.createElement('img');
    im.src = srcDe(foto.archivo);
    im.alt = foto.descripcion || '';
    im.loading = 'lazy';
    fig.append(im, campo('figcaption', foto, 'descripcion', '', false, 'Descripción de la foto'));
    if (editando) {
      const ac = el('div', 'acciones');
      ac.append(boton('Cambiar foto', 'Cambiar esta foto', function () {
        elegirArchivos(false, async function (fs) {
          try { const ruta = await procesarImagen(fs[0]); instantanea(); foto.archivo = ruta; cambiado(); refrescar(); }
          catch (e) { aviso('No se pudo cargar la foto.'); }
        });
      }));
      ac.append(boton('✕ Quitar foto', 'Quitar esta foto', function () {
        instantanea();
        const i = lista.indexOf(foto);
        if (i >= 0) lista.splice(i, 1);
        cambiado(); refrescar();
      }));
      fig.append(ac);
    }
    return fig;
  }

  function crearBloquePestana(tab, b, i) {
    const w = el('div', 'pbloque pbloque-' + b.tipo);
    if (b.tipo === 'titulo') {
      w.append(campo('h3', b, 'texto', 'ptitulo', false, 'Título'));
    } else if (b.tipo === 'texto') {
      w.append(campo('div', b, 'texto', 'ptexto', true, 'Escribí acá…'));
    } else {
      b.fotos = b.fotos || [];
      const g = el('div', 'pgaleria' + (b.fotos.length === 1 ? ' una' : ''));
      b.fotos.forEach(f => g.append(figuraPestana(b.fotos, f)));
      w.append(g);
      if (editando) {
        const ac = el('div', 'acciones');
        ac.append(boton('+ Agregar foto', 'Agregar fotos a este bloque', function () {
          elegirArchivos(true, async function (fs) {
            try {
              instantanea();
              for (const f of fs) b.fotos.push({ archivo: await procesarImagen(f), descripcion: '' });
              cambiado(); refrescar();
            } catch (e) { aviso('No se pudo cargar la foto.'); }
          });
        }));
        w.append(ac);
      }
    }
    if (editando) {
      const ac = el('div', 'acciones acciones-bloque');
      ac.append(
        boton('↑', 'Subir este bloque', function () { instantanea(); mover(tab.bloques, i, -1); cambiado(); refrescar(); }),
        boton('↓', 'Bajar este bloque', function () { instantanea(); mover(tab.bloques, i, 1); cambiado(); refrescar(); }),
        boton('✕ Quitar bloque', 'Quitar este bloque', function () {
          instantanea(); tab.bloques.splice(i, 1); cambiado(); refrescar();
        }, 'peligro')
      );
      w.append(ac);
    }
    return w;
  }

  function contenidoPestana(sec, tab, tabs) {
    const cont = el('div', 'contenido-pestana');
    tab.bloques = tab.bloques || [];
    if (editando) {
      const ac = el('div', 'acciones');
      const i = tabs.indexOf(tab);
      ac.append(
        boton('Renombrar pestaña', 'Cambiar el nombre de esta pestaña', function () {
          const t = prompt('Nuevo nombre:', tab.titulo);
          if (!t || !t.trim()) return;
          instantanea(); tab.titulo = t.trim(); cambiado(); refrescar();
        }),
        boton('◀', 'Mover la pestaña a la izquierda', function () { instantanea(); mover(tabs, i, -1); cambiado(); refrescar(); }),
        boton('▶', 'Mover la pestaña a la derecha', function () { instantanea(); mover(tabs, i, 1); cambiado(); refrescar(); }),
        boton('Eliminar pestaña', 'Eliminar esta pestaña y todo su contenido', function () {
          if (!confirm('¿Eliminar la pestaña "' + tab.titulo + '" con todo lo que tiene? Podés deshacerlo con Ctrl+Z.')) return;
          instantanea();
          tabs.splice(i, 1);
          delete estado.sitio.objetos[sec + '/' + tab.id];
          cambiado();
          location.hash = '#' + sec;
          refrescar();
        }, 'peligro')
      );
      cont.append(ac);
    }
    tab.bloques.forEach((b, i) => cont.append(crearBloquePestana(tab, b, i)));
    if (editando) {
      if (!tab.bloques.length) cont.append(el('p', 'vacio', 'Esta pestaña está vacía. Agregá un título, un texto o fotos con los botones de abajo.'));
      const ac = el('div', 'acciones acciones-agregar');
      const nuevo = function (b) {
        return function () {
          instantanea(); tab.bloques.push(b()); cambiado(); refrescar();
          const eds = $$('.contenido-pestana .pbloque [contenteditable="true"]');
          if (eds.length && b().tipo !== 'fotos') eds[eds.length - 1].focus();
        };
      };
      ac.append(
        boton('+ Título', 'Agregar un título', nuevo(() => ({ tipo: 'titulo', texto: '' }))),
        boton('+ Texto', 'Agregar un texto', nuevo(() => ({ tipo: 'texto', texto: '' }))),
        boton('+ Fotos', 'Agregar un bloque de fotos', function () {
          elegirArchivos(true, async function (fs) {
            try {
              instantanea();
              const fotos = [];
              for (const f of fs) fotos.push({ archivo: await procesarImagen(f), descripcion: '' });
              tab.bloques.push({ tipo: 'fotos', fotos: fotos });
              cambiado(); refrescar();
            } catch (e) { aviso('No se pudieron cargar las fotos.'); }
          });
        })
      );
      cont.append(ac);
    }
    return cont;
  }

  function renderPestanas() {
    $$('.zona-pestanas').forEach(z => z.remove());
    $$('.seccion').forEach(s => s.classList.remove('con-pestanas'));
    const pg = paginaActual();
    if (PESTANEABLES.indexOf(pg.seccion) === -1) return;
    const tabs = pestanasDe(pg.seccion);
    if (!tabs.length && !editando) return;
    const sec = document.getElementById(pg.seccion);
    if (tabs.length) sec.classList.add('con-pestanas');
    const zona = el('div', 'zona-pestanas');
    const nav = el('nav', 'chips');
    nav.setAttribute('aria-label', 'Pestañas de esta sección');
    tabs.forEach(function (t) {
      const a = el('a', 'chip', t.titulo);
      a.href = '#' + pg.seccion + '/' + t.id;
      if (t.id === pg.sub) { a.classList.add('activo'); a.setAttribute('aria-current', 'page'); }
      nav.append(a);
    });
    if (editando) {
      const n = el('a', 'chip chip-nueva', '+ Pestaña');
      n.href = '#' + pg.seccion;
      n.addEventListener('click', function (ev) { ev.preventDefault(); crearPestana(pg.seccion); });
      nav.append(n);
    }
    zona.append(nav);
    const tab = tabs.find(t => t.id === pg.sub);
    if (tab) zona.append(contenidoPestana(pg.seccion, tab, tabs));
    else if (editando) zona.append(el('p', 'vacio', 'Todavía no hay pestañas en esta sección. Creá la primera con "+ Pestaña".'));
    sec.append(zona);
  }

  /* ---------- Formato de texto ---------- */
  function formato(fn, requiereSeleccion) {
    if (!editableActivo || !editableActivo.isConnected) {
      aviso('Primero hacé clic dentro de un texto (o seleccioná un cuadro de texto).');
      return;
    }
    editableActivo.focus();
    const s = window.getSelection();
    s.removeAllRanges();
    let r = rangoGuardado && editableActivo.contains(rangoGuardado.commonAncestorContainer) ? rangoGuardado : null;
    if (requiereSeleccion && (!r || r.collapsed)) {
      aviso('Seleccioná primero las palabras a las que querés ponerles el enlace.');
      return;
    }
    if (!r || r.collapsed) {          // sin selección: se aplica a todo el texto
      r = document.createRange();
      r.selectNodeContents(editableActivo);
    }
    s.addRange(r);
    fn();
    editableActivo.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function cmd(nombre, valor) {
    formato(function () {
      document.execCommand('styleWithCSS', false, true);
      document.execCommand(nombre, false, valor == null ? null : valor);
    });
  }
  function aplicarTamano(px) {
    formato(function () {
      document.execCommand('styleWithCSS', false, false);
      document.execCommand('fontSize', false, '7');
      const nuevos = [];
      editableActivo.querySelectorAll('font[size="7"]').forEach(function (f) {
        const sp = document.createElement('span');
        sp.style.fontSize = editableActivo.closest('.obj-texto') ? (Math.round(px / 16 * 1000) / 1000) + 'em' : px + 'px';
        while (f.firstChild) sp.append(f.firstChild);
        f.replaceWith(sp);
        nuevos.push(sp);
      });
      document.execCommand('styleWithCSS', false, true);
      if (nuevos.length) {
        const r = document.createRange();
        r.setStartBefore(nuevos[0]);
        r.setEndAfter(nuevos[nuevos.length - 1]);
        const s = window.getSelection();
        s.removeAllRanges();
        s.addRange(r);
      }
    });
  }

  /* ---------- Barra de herramientas ---------- */
  let barra = null, btnActivar = null, estadoEl = null, popAbierto = null;
  const soloObjeto = [];     // botones que se habilitan con un objeto seleccionado
  let btnAlt = null, btnLado = null;
  let tmrAviso = null;

  function marcarEstado(t) { if (estadoEl) estadoEl.textContent = t; }
  function aviso(t) {
    marcarEstado(t);
    clearTimeout(tmrAviso);
    tmrAviso = setTimeout(function () {
      marcarEstado(hayBorrador || leerBorrador() ? 'Borrador guardado en este navegador (todavía sin publicar)' : '');
    }, 5000);
  }

  function grupo(nombre) {
    const g = el('div', 'editor-grupo');
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', nombre);
    return g;
  }
  function selector(ph, opciones, alElegir) {
    const s = document.createElement('select');
    s.title = ph;
    s.setAttribute('aria-label', ph);
    s.add(new Option(ph, ''));
    opciones.forEach(o => s.add(new Option(o[1], o[0])));
    s.addEventListener('change', function () { if (s.value) alElegir(s.value); s.value = ''; });
    return s;
  }
  function cerrarPop() { if (popAbierto) { popAbierto.hidden = true; popAbierto = null; } }
  function conPop(boton0, pop) {
    const w = el('span', 'editor-pop-envoltorio');
    pop.hidden = true;
    pop.className += ' editor-pop';
    boton0.addEventListener('click', function () {
      const abrir = pop.hidden;
      cerrarPop();
      if (abrir) { pop.hidden = false; popAbierto = pop; }
    });
    w.append(boton0, pop);
    return w;
  }
  function paletaBoton(txt, titulo, alElegir, textoQuitar, colorQuitar) {
    const pop = el('div', 'editor-paleta');
    PALETA.forEach(function (c) {
      const b = boton('', c, function () { alElegir(c); cerrarPop(); }, 'muestra');
      b.style.background = c;
      b.setAttribute('aria-label', 'Color ' + c);
      pop.append(b);
    });
    const otro = document.createElement('input');
    otro.type = 'color';
    otro.title = 'Otro color';
    otro.setAttribute('aria-label', 'Elegir otro color');
    otro.addEventListener('change', function () { alElegir(otro.value); cerrarPop(); });
    pop.append(otro);
    pop.append(boton(textoQuitar, textoQuitar, function () { alElegir(colorQuitar); cerrarPop(); }, 'quitar-color'));
    return conPop(boton(txt, titulo, function () {}), pop);
  }

  function construirUI() {
    btnActivar = el('button', 'editor-activar', '✎ Editar');
    btnActivar.type = 'button';
    btnActivar.addEventListener('click', function () { activarEdicion(true); });
    document.body.append(btnActivar);

    barra = el('div', 'editor-barra');
    barra.setAttribute('role', 'toolbar');
    barra.setAttribute('aria-label', 'Herramientas de edición');
    barra.hidden = true;

    // Texto
    const gt = grupo('Formato de texto');
    gt.append(
      selector('Tipografía', FUENTES.map(f => [f.css, f.n]), v => cmd('fontName', v)),
      selector('Tamaño', TAMANOS.map(t => [String(t), t + ' px']), v => aplicarTamano(+v)),
      paletaBoton('A', 'Color del texto', c => cmd('foreColor', c), 'Color original', '#3b3a2f'),
      paletaBoton('🖍', 'Resaltar texto', c => cmd('hiliteColor', c), 'Quitar resaltado', 'transparent'),
      boton('B', 'Negrita', () => cmd('bold'), 'fmt-b'),
      boton('I', 'Cursiva', () => cmd('italic'), 'fmt-i'),
      boton('U', 'Subrayado', () => cmd('underline'), 'fmt-u'),
      boton('Izq', 'Alinear a la izquierda', () => cmd('justifyLeft')),
      boton('Cen', 'Centrar', () => cmd('justifyCenter')),
      boton('Der', 'Alinear a la derecha', () => cmd('justifyRight')),
      boton('🔗', 'Convertir la selección en enlace', function () {
        const u = prompt('Dirección del enlace (https://…):');
        if (!u) return;
        if (!urlSegura(u)) { aviso('El enlace tiene que empezar con https://'); return; }
        formato(function () { document.execCommand('createLink', false, u.trim()); }, true);
      }),
      boton('Tx', 'Borrar el formato de la selección', () => cmd('removeFormat'))
    );

    // Insertar
    const gi = grupo('Insertar');
    const popSt = el('div', 'editor-stickers');
    STICKERS.forEach(function (s) {
      const b = boton(s, 'Sticker ' + s, function () { añadirSticker(s); cerrarPop(); }, 'sticker-op');
      popSt.append(b);
    });
    popSt.append(el('p', 'editor-nota', 'Para usar tus propios stickers, subí un PNG con fondo transparente desde "Imagen".'));
    gi.append(
      boton('🖼 Imagen', 'Insertar imagen desde tu computadora', () => elegirArchivos(true, fs => insertarImagenes(fs))),
      conPop(boton('☺ Stickers', 'Abrir stickers', function () {}), popSt),
      boton('T Texto', 'Agregar un cuadro de texto libre', añadirTexto)
    );

    // Objeto
    const go = grupo('Elemento seleccionado');
    const bf = boton('⬆', 'Traer al frente', () => ordenarZ(true));
    const bb = boton('⬇', 'Enviar al fondo', () => ordenarZ(false));
    const bd = boton('⧉', 'Duplicar', duplicarObjeto);
    btnAlt = boton('Alt', 'Descripción de la imagen (accesibilidad)', descripcionImagen);
    btnLado = boton('↔ A los costados', 'Mover este elemento a los costados de la página (solo se ve en compu)', alternarLateral);
    const bx = boton('🗑', 'Borrar el elemento seleccionado', () => seleccionado && borrarObjeto(seleccionado));
    [bf, bb, bd, btnAlt, btnLado, bx].forEach(b => { soloObjeto.push(b); go.append(b); });

    // Archivo
    const ga = grupo('Guardar y publicar');
    ga.append(
      boton('↶ Deshacer', 'Deshacer el último cambio (Ctrl+Z)', deshacer),
      boton('⬇ Exportar', 'Descargar los cambios para subirlos a GitHub', exportar, 'editor-btn-fuerte'),
      boton('Descartar borrador', 'Volver a la versión publicada', descartarBorrador),
      boton('✓ Listo', 'Salir del modo edición', () => activarEdicion(false))
    );

    estadoEl = el('div', 'editor-estado');
    estadoEl.setAttribute('role', 'status');
    estadoEl.setAttribute('aria-live', 'polite');

    barra.append(gt, gi, go, ga, estadoEl);
    document.body.append(barra);
    actualizarBarra();
  }

  function actualizarBarra() {
    if (!barra) return;
    const o = seleccionado && buscarObjeto(seleccionado);
    soloObjeto.forEach(b => { b.disabled = !o; });
    if (btnAlt) btnAlt.disabled = !(o && o.tipo === 'imagen');
    if (btnLado) btnLado.textContent = o && o.lado ? '↔ A la columna' : '↔ A los costados';
    if (btnActivar) btnActivar.textContent = hayBorrador || leerBorrador() ? '✎ Editar (hay cambios sin publicar)' : '✎ Editar';
  }

  function descartarBorrador() {
    if (!confirm('Se van a borrar todos los cambios que todavía no publicaste y vas a volver a la versión del sitio. ¿Seguro?')) return;
    try { localStorage.removeItem(K_BORRADOR); } catch (e) { /* nada */ }
    location.reload();
  }

  function activarEdicion(si) {
    editando = si;
    try { sessionStorage.setItem(K_ACTIVO, si ? '1' : ''); } catch (e) { /* nada */ }
    document.body.classList.toggle('modo-edicion', si);
    if (barra) barra.hidden = !si;
    if (btnActivar) btnActivar.hidden = si;
    cerrarPop();
    seleccionado = null;
    textosEditables(si);
    if (si) cargarFuentes(true);
    refrescar();
    if (si) aviso(hayBorrador || leerBorrador() ? 'Hay cambios guardados en este navegador que todavía no están publicados.' : 'Modo edición activado.');
  }

  /* ---------- Eventos globales del modo edición ---------- */
  document.addEventListener('pointerdown', function (e) {
    if (!editando) return;
    if (!e.target.closest('.editor-pop-envoltorio')) cerrarPop();
    if (e.target.closest('.obj, .editor-barra, .editor-modal')) return;
    if (seleccionado) seleccionar(null);
  });

  document.addEventListener('keydown', function (e) {
    if (!editando) return;
    if (e.key === 'Escape') { cerrarPop(); cerrarModal(); }
    const enTexto = e.target.closest && e.target.closest('[contenteditable="true"], input, select, textarea');
    if (enTexto) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault(); deshacer(); return;
    }
    const o = seleccionado && buscarObjeto(seleccionado);
    if (!o) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); borrarObjeto(o.id); }
    else if (e.key === 'Escape') seleccionar(null);
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicarObjeto(); }
    else if (e.key.indexOf('Arrow') === 0) {
      e.preventDefault();
      const paso = e.shiftKey ? 5 : 1;
      if (e.key === 'ArrowLeft') o.x = redondear(o.x - paso * 0.3);
      if (e.key === 'ArrowRight') o.x = redondear(o.x + paso * 0.3);
      if (e.key === 'ArrowUp') o.y = Math.max(0, o.y - paso * 4);
      if (e.key === 'ArrowDown') o.y = o.y + paso * 4;
      const nodo = $('.obj[data-id="' + o.id + '"]');
      if (nodo) aplicarGeometria(nodo, o);
      ajustarAlto();
      cambiado();
    }
  });

  // Los enlaces dentro de textos editables no navegan mientras editás
  document.addEventListener('click', function (e) {
    if (!editando) return;
    const a = e.target.closest && e.target.closest('a');
    if (a && a.closest('[contenteditable="true"]')) e.preventDefault();
  }, true);

  // Pegar y arrastrar imágenes
  function imagenesDe(dt) {
    return Array.from((dt && dt.files) || []).filter(f => /^image\//.test(f.type));
  }
  document.addEventListener('paste', function (e) {
    if (!editando) return;
    const fs = imagenesDe(e.clipboardData);
    if (!fs.length) return;
    e.preventDefault();
    insertarImagenes(fs);
  });
  document.addEventListener('dragover', function (e) {
    if (editando && e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') !== -1) e.preventDefault();
  });
  document.addEventListener('drop', function (e) {
    if (!editando) return;
    const fs = imagenesDe(e.dataTransfer);
    if (!fs.length) return;
    e.preventDefault();
    insertarImagenes(fs, e.clientX, e.clientY);
  });

  /* ---------- Arranque ---------- */
  function iniciar() {
    ESPECIES.forEach(normalizarEspecie);
    guardarOriginales();

    // ?editar activa el permiso en este navegador; ?editar=no lo quita
    try {
      const q = new URLSearchParams(location.search);
      if (q.has('editar')) {
        if (q.get('editar') === 'no') localStorage.removeItem(K_PERMISO);
        else { localStorage.setItem(K_PERMISO, '1'); sessionStorage.setItem(K_ACTIVO, '1'); }
        history.replaceState(null, '', location.pathname + location.hash);
      }
      permiso = localStorage.getItem(K_PERMISO) === '1';
    } catch (e) { permiso = false; }

    if (permiso) aplicarBorrador();
    aplicarTextos();
    cargarFuentes(false);

    // Para todos: las fichas se dibujan con soporte de texto con formato
    window.mostrarFicha = mostrarFicha;
    window.mostrarLista = mostrarLista;
    window.addEventListener('hashchange', function () { renderPestanas(); renderCapa(); });

    if (!permiso) { refrescar(); return; }

    construirUI();
    cargarLocales().then(function () {
      let activo = false;
      try { activo = sessionStorage.getItem(K_ACTIVO) === '1'; } catch (e) { /* nada */ }
      if (activo) activarEdicion(true); else refrescar();
      limpiarPublicadas();
    });
  }

  // Para pruebas internas
  window.__libretaEditor = { limpiar: limpiar, generarJs: generarJs, crearZip: crearZip };

  iniciar();
})();
