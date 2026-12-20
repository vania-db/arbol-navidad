import { api } from './api.js';
import { OBJECTS, T, TREE_COLORS, BAUBLE_COLORS, TOPPERS, LIGHTS, FINISHES, BAUBLES } from './data.js';
import { clean, genCode, isWeak, normCode, sha256 } from './security.js';

const root = document.getElementById('ui');
let timer = null;
// Todo el texto del usuario entra por nodos de texto (nunca innerHTML).
const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter((x) => x != null));
  return e;
};
const mount = (...n) => { clearInterval(timer); root.replaceChildren(h('section', { class: 'panel' }, ...n)); root.scrollTop = 0; };
const grp = (label, node) => h('div', { class: 'g' }, h('span', { class: 'gl' }, label), node);
const btn = (txt, fn, cls = '') => h('button', { type: 'button', class: 'btn ' + cls, onclick: fn }, txt);
const lab = (v) => T[v] || v;

function chips(vals, cur, pick, sw) {
  const box = h('div', { class: sw ? 'chips sw' : 'chips' });
  const paint = () => [...box.children].forEach((b, i) => { b.classList.toggle('on', vals[i] === cur); b.setAttribute('aria-pressed', vals[i] === cur); });
  vals.forEach((v) => {
    const b = h('button', { type: 'button', class: 'chip', title: lab(v), 'aria-label': lab(v) }, sw ? '' : lab(v));
    if (sw) b.style.background = BAUBLE_COLORS[v] || TREE_COLORS[v];
    b.addEventListener('click', () => { cur = v; paint(); pick(v); });
    box.append(b);
  });
  paint(); return box;
}
function multi(vals, cur, pick) {
  const box = h('div', { class: 'chips sw' });
  const paint = () => [...box.children].forEach((b, i) => { const on = cur.includes(vals[i]); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  vals.forEach((v) => {
    const b = h('button', { type: 'button', class: 'chip', title: lab(v), 'aria-label': lab(v) }); b.style.background = BAUBLE_COLORS[v];
    b.addEventListener('click', () => { const i = cur.indexOf(v); if (i >= 0 && cur.length > 1) cur.splice(i, 1); else if (i < 0) cur.push(v); paint(); pick(); });
    box.append(b);
  });
  paint(); return box;
}
const download = (blob, name) => { const a = h('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
const copy = async (txt, el) => { try { await navigator.clipboard.writeText(txt); const o = el.textContent; el.textContent = 'Copiado'; setTimeout(() => (el.textContent = o), 1500); } catch { el.textContent = 'Copia manualmente'; } };

/* ───── Fase 0: crear árbol ───── */
export function createView(sc) {
  const cfg = { color: 'pino', finish: 'glossy', baubleStyle: 'smooth', baubleColors: ['rojo', 'oro', 'beige'], topper: 'star', lights: 'warm' };
  const up = () => sc.setTree(cfg, 'preview');
  up(); sc.setLetters([]); sc.setPreview(null); sc.showPlush(null);
  const name = h('input', { maxlength: 40, placeholder: 'Ej. Lucy', autocomplete: 'off', id: 'nm' });
  const code = h('input', { maxlength: 20, placeholder: 'Mínimo 8 caracteres', autocomplete: 'off', spellcheck: 'false', id: 'cd' });
  const msg = h('p', { class: 'msg', role: 'status' });
  const gen = btn('Generar', () => { code.value = genCode(); msg.textContent = 'Código seguro generado. Lo verás de nuevo para guardarlo.'; }, 'ghost');
  const go = btn('Crear mi árbol', async () => {
    const n = clean(name.value, 40);
    if (!n) { msg.textContent = 'Escribe el nombre de quien recibirá las cartas.'; return; }
    if (!code.value.trim() || isWeak(code.value)) {
      const had = code.value.trim(); code.value = genCode();
      msg.textContent = had ? 'Tu código era débil y lo cambiamos por uno seguro. Revísalo y pulsa de nuevo.' : 'Generamos un código seguro. Pulsa de nuevo para crear.'; return;
    }
    go.disabled = true;
    try { const r = await api.createTree({ name: n, code: normCode(code.value), config: cfg }); accessView(sc, r.id, normCode(code.value), n); }
    catch (e) { msg.textContent = e.message; go.disabled = false; }
  });
  mount(
    h('h1', {}, 'Crea tu árbol'), h('p', { class: 'sub' }, 'Elige cómo se ve. Todo se puede probar antes de crearlo.'),
    h('label', { class: 'f', for: 'nm' }, h('span', {}, 'Nombre'), name),
    h('label', { class: 'f', for: 'cd' }, h('span', {}, 'Código secreto'), h('div', { class: 'row' }, code, gen)),
    h('p', { class: 'hint' }, 'Con este código abrirás tus cartas. Si lo pierdes, no hay forma de recuperarlo.'),
    grp('Color del árbol', chips(Object.keys(TREE_COLORS), cfg.color, (v) => { cfg.color = v; up(); }, 1)),
    grp('Acabado', chips(FINISHES, cfg.finish, (v) => { cfg.finish = v; up(); })),
    grp('Esferas: estilo', chips(BAUBLES, cfg.baubleStyle, (v) => { cfg.baubleStyle = v; up(); })),
    grp('Esferas: colores', multi(Object.keys(BAUBLE_COLORS), cfg.baubleColors, up)),
    grp('Punta', chips(TOPPERS, cfg.topper, (v) => { cfg.topper = v; up(); })),
    grp('Luces', chips(LIGHTS, cfg.lights, (v) => { cfg.lights = v; up(); })),
    msg, go,
  );
}

function accessView(sc, id, code, name) {
  const fmt = code.match(/.{1,4}/g).join('-'), link = location.origin + location.pathname + '#/a/' + id;
  const saveImg = () => {
    const c = h('canvas', { width: 900, height: 520 }), x = c.getContext('2d');
    x.fillStyle = '#0b2a1e'; x.fillRect(0, 0, 900, 520); x.strokeStyle = '#d6283a'; x.lineWidth = 4; x.strokeRect(24, 24, 852, 472);
    x.fillStyle = '#efe4cc'; x.font = '34px Georgia, serif'; x.fillText('Árbol de ' + name, 60, 100);
    x.font = '22px system-ui, sans-serif'; x.fillText('Código secreto (no lo compartas)', 60, 190);
    x.font = 'bold 76px ui-monospace, Consolas, monospace'; x.fillStyle = '#f2b84b'; x.fillText(fmt, 60, 275);
    x.fillStyle = '#efe4cc'; x.font = '22px system-ui, sans-serif'; x.fillText('Código del árbol (este sí se comparte): ' + id, 60, 355); x.fillText(link, 60, 395);
    x.fillStyle = '#ff8a95'; x.fillText('Guarda esta imagen en tu teléfono. No la subas a redes.', 60, 455);
    c.toBlob((b) => download(b, `arbol-${id}.png`));
  };
  const c1 = btn('Copiar código de acceso', (e) => copy(fmt, e.target), 'ghost'), c2 = btn('Copiar enlace del árbol', (e) => copy(link, e.target), 'ghost');
  mount(
    h('h1', {}, 'Guarda tu código de acceso'),
    h('p', { class: 'sub' }, 'Con él abres tus cartas el 25 de diciembre. ', h('strong', {}, 'Si lo pierdes, no hay forma de recuperarlo.')),
    h('div', { class: 'card' }, h('span', { class: 'gl' }, 'Código secreto'), h('p', { class: 'big' }, fmt), h('p', { class: 'warn' }, 'Secreto: no lo compartas con nadie'),
      h('span', { class: 'gl' }, 'Código del árbol'), h('p', { class: 'mono' }, id), h('p', { class: 'hint' }, 'Este sí se comparte. Va al final del enlace: ', h('strong', {}, '#/a/' + id))),
    btn('Guardar como imagen', saveImg), c1, c2, btn('Ya lo guardé', () => { location.hash = '#/a/' + id; }, 'quiet'),
  );
}

/* ───── Árbol público + Fase 1 ───── */
const errPanel = (m) => mount(h('h1', {}, 'No se pudo abrir'), h('p', { class: 'sub' }, m), btn('Crear un árbol', () => { location.hash = '#/'; }));

export async function publicView(sc, id) {
  let t; try { t = await api.getTree(id); } catch (e) { return errPanel(e.status === 404 ? 'Ese árbol no existe. Revisa el enlace.' : e.message); }
  sc.setTree(t.config, id); sc.setLetters(t.letters); sc.setPreview(null); sc.showPlush(null);
  mount(
    h('h1', {}, 'Árbol de ' + t.name), h('p', { class: 'sub' }, `${t.letters.length} ${t.letters.length === 1 ? 'carta cuelga' : 'cartas cuelgan'} de sus ramas. Deja la tuya: elige dónde.`),
    h('div', { class: 'objs' }, Object.entries(OBJECTS).map(([k, o]) => h('button', { type: 'button', class: 'obj', onclick: () => pickView(sc, id, t, k) }, h('span', { class: 'ic', 'aria-hidden': 'true' }, o.icon), o.label))),
    h('hr'), h('p', { class: 'hint' }, `¿Eres ${t.name}? Las cartas se abren el 25 de diciembre a las 8:00 (CDMX).`), btn('Abrir mis cartas', () => ownerView(sc, id, t), 'ghost'),
  );
}

function pickView(sc, id, tree, type) {
  const O = OBJECTS[type], opts = Object.fromEntries(Object.entries(O.opts).map(([k, v]) => [k, v.values[0]]));
  const up = () => { sc.setPreview(type, opts); if (type === 'gift') sc.showPlush(opts.plush); };
  up();
  const back = () => { sc.setPreview(null); sc.showPlush(null); publicView(sc, id); };
  mount(
    btn('← Cambiar objeto', back, 'quiet'), h('h1', {}, O.label), h('p', { class: 'sub' }, 'Personalízalo: 5 detalles. Lo ves colgado en el árbol.'),
    Object.entries(O.opts).map(([k, v]) => grp(v.label, chips(v.values, opts[k], (x) => { opts[k] = x; up(); }, v.swatch))),
    btn('Siguiente: tu mensaje', () => { sc.showPlush(null); editorView(sc, id, tree, type, opts); }),
  );
}

/* ───── Fase 2: editor ───── */
const TEMPLATES = [
  ['Feliz Navidad', 'Querido/a {nombre}:\n\nQue esta Navidad te llene de calma, risas y buena compañía. Gracias por estar en mi vida.\n\nCon cariño,'],
  ['Gratitud', 'Querido/a {nombre}:\n\nQuiero darte las gracias por todo lo que hiciste este año. Cada gesto tuyo contó más de lo que imaginas.\n\n'],
  ['Deseos de año nuevo', 'Querido/a {nombre}:\n\nPara el año que viene te deseo salud, proyectos que te emocionen y tiempo para lo que amas.\n\n'],
];
const EMOJIS = ['🎄', '🎁', '⭐', '❤️', '✨', '🎅', '☃️', '🔔', '🕯️', '🥂', '😊', '🙏'];
const dkey = (id) => 'draft:' + id;

function editorView(sc, id, tree, type, opts) {
  let d = {}; try { d = JSON.parse(sessionStorage.getItem(dkey(id)) || '{}'); } catch { /* sin borrador */ }
  const ta = h('textarea', { maxlength: 6000, rows: 10, placeholder: 'Escribe con calma…', 'aria-label': 'Mensaje' }), from = h('input', { maxlength: 40, placeholder: 'Opcional: tu nombre', id: 'fr' });
  ta.value = d.body || ''; from.value = d.from || '';
  const count = h('span', { class: 'count' }), msg = h('p', { class: 'msg', role: 'status' });
  const sync = () => { count.textContent = `${ta.value.length} / 6000`; try { sessionStorage.setItem(dkey(id), JSON.stringify({ body: ta.value, from: from.value })); } catch { /* lleno */ } };
  ta.addEventListener('input', sync); from.addEventListener('input', sync); sync();
  const tpl = h('select', { 'aria-label': 'Plantilla' }, h('option', { value: '' }, 'Plantillas…'), TEMPLATES.map((t, i) => h('option', { value: i }, t[0])));
  tpl.addEventListener('change', () => { if (tpl.value === '') return; if (ta.value && !confirm('Esto reemplaza lo que escribiste. ¿Continuar?')) { tpl.value = ''; return; } ta.value = TEMPLATES[tpl.value][1].replace('{nombre}', tree.name); sync(); tpl.value = ''; });
  const emo = h('div', { class: 'emojis' }, EMOJIS.map((e) => h('button', { type: 'button', class: 'em', 'aria-label': 'Emoji ' + e, onclick: () => { ta.setRangeText(e, ta.selectionStart, ta.selectionEnd, 'end'); ta.focus(); sync(); } }, e)));
  const breathe = () => {
    const o = h('div', { class: 'breath', role: 'dialog', 'aria-label': 'Modo calma' }, h('div', { class: 'orb' }), h('p', {}, 'Inhala al crecer, exhala al encoger.'), btn('Volver a escribir', () => o.remove()));
    document.body.append(o);
  };
  const send = btn('Colgar la carta', async () => {
    if (!ta.value.trim()) { msg.textContent = 'Escribe algo antes de enviar.'; return; }
    send.disabled = true;
    try { await api.leaveLetter(id, { type, opts, body: ta.value, from: clean(from.value, 40) }); try { sessionStorage.removeItem(dkey(id)); } catch { /* ok */ } doneView(sc, id); }
    catch (e) { msg.textContent = e.status === 429 ? 'Llegaste al límite por ahora. Intenta más tarde.' : e.message; send.disabled = false; }
  });
  mount(
    btn('← Personalizar', () => pickView(sc, id, tree, type), 'quiet'), h('h1', {}, type === 'gift' ? 'Nota del regalo' : 'Tu carta'),
    h('p', { class: 'sub' }, `Para ${tree.name}. Nadie podrá leerla antes del 25 de diciembre a las 8:00 (CDMX).`),
    h('label', { class: 'f', for: 'fr' }, h('span', {}, 'De parte de'), from), h('div', { class: 'row' }, tpl, btn('Modo calma', breathe, 'ghost')),
    ta, h('div', { class: 'row between' }, h('span', { class: 'hint' }, 'Borrador guardado en esta pestaña'), count), emo, msg, send,
  );
}
function doneView(sc, id) {
  mount(h('h1', {}, 'Carta colgada'), h('p', { class: 'sub' }, 'Quedó guardada con un sello de integridad. Se abrirá el 25 de diciembre.'),
    btn('Dejar otra carta', () => publicView(sc, id)), btn('Crear mi propio árbol', () => { location.hash = '#/'; }, 'ghost'));
}

/* ───── Bloqueo + lectura ───── */
async function ownerView(sc, id, tree) {
  let tm; try { tm = await api.time(); } catch (e) { return errPanel(e.message); }
  const off = tm.now - Date.now(), cd = h('p', { class: 'big mono', 'aria-live': 'off' }), code = h('input', { maxlength: 20, placeholder: 'XXXX-XXXX', autocomplete: 'off', spellcheck: 'false', id: 'oc' }), msg = h('p', { class: 'msg', role: 'status' });
  const tick = () => { const l = tm.unlock - (Date.now() + off); if (l <= 0) { cd.textContent = 'Ya se puede abrir'; return; } const s = Math.floor(l / 1000); cd.textContent = `${Math.floor(s / 86400)}d ${String(Math.floor(s / 3600) % 24).padStart(2, '0')}h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}m ${String(s % 60).padStart(2, '0')}s`; };
  const go = btn('Abrir mis cartas', async () => {
    go.disabled = true;
    try { const r = await api.open(id, normCode(code.value)); readerView(sc, tree, r.letters); }
    catch (e) { msg.textContent = e.status === 403 ? 'Todavía está bloqueado. El servidor decide la hora, no tu reloj.' : e.status === 401 ? 'Código incorrecto.' : e.status === 429 ? 'Demasiados intentos. Espera un rato.' : e.message; go.disabled = false; }
  });
  mount(btn('← Volver al árbol', () => publicView(sc, id), 'quiet'), h('h1', {}, 'Tus cartas'), h('p', { class: 'sub' }, 'Se desbloquean el 25 de diciembre a las 8:00, hora de Ciudad de México.'), cd,
    h('label', { class: 'f', for: 'oc' }, h('span', {}, 'Código secreto'), code), msg, go);
  tick(); timer = setInterval(tick, 1000);
}

function readerView(sc, tree, letters) {
  if (!letters.length) return mount(h('h1', {}, 'Aún no hay cartas'), h('p', { class: 'sub' }, 'Comparte el enlace del árbol para que te dejen una.'));
  let i = 0, tw = null; const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const card = h('article', { class: 'letter open' }), bar = h('i'), meta = h('p', { class: 'hint' }), body = h('p', { class: 'body' }), seal = h('p', { class: 'hint' });
  const prev = btn('← Anterior', () => show(i - 1), 'ghost'), next = btn('Siguiente →', () => show(i + 1), 'ghost');
  function show(n) {
    clearInterval(tw); i = Math.max(0, Math.min(letters.length - 1, n)); const l = letters[i];
    card.classList.remove('open'); void card.offsetWidth; card.classList.add('open');
    meta.textContent = `Carta ${i + 1} de ${letters.length} · ${OBJECTS[l.type]?.label || l.type}${l.from ? ' · de ' + l.from : ''}`;
    seal.textContent = l.sealOk ? 'Sello de integridad verificado ✓' : 'El sello no coincide ⚠';
    sc.showPlush(l.type === 'gift' ? l.opts.plush : null);
    prev.disabled = i === 0; next.disabled = i === letters.length - 1; body.textContent = ''; bar.style.width = '0%';
    let p = 0; const full = l.body;
    if (reduce) { body.textContent = full; bar.style.width = '100%'; return; }
    tw = setInterval(() => { p = Math.min(full.length, p + 3); body.textContent = full.slice(0, p); bar.style.width = (p / full.length) * 100 + '%'; if (p >= full.length) clearInterval(tw); }, 20);
  }
  const audio = new Audio('assets/audio/music.mp3'); audio.loop = true; let on = false;
  const music = btn('Música: apagada', async () => { try { if (on) audio.pause(); else await audio.play(); on = !on; music.textContent = 'Música: ' + (on ? 'encendida' : 'apagada'); } catch { music.textContent = 'Falta assets/audio/music.mp3'; } }, 'ghost');
  const backup = async () => { const arr = await Promise.all(letters.map(async (l) => ({ ...l, sha256: await sha256(l.body) }))); download(new Blob([JSON.stringify({ tree: tree.name, exported: new Date().toISOString(), letters: arr }, null, 2)], { type: 'application/json' }), `respaldo-${tree.name.replace(/\W+/g, '_')}.json`); };
  const print = () => {
    if (!confirm('Antes de imprimir, descarga el respaldo JSON. ¿Imprimir ahora?')) return;
    const pr = h('div', { id: 'print' }, h('h1', {}, 'Cartas de ' + tree.name), letters.map((l) => h('article', {}, h('h2', {}, `${OBJECTS[l.type]?.label || l.type}${l.from ? ' · de ' + l.from : ''}`), h('p', {}, l.body))));
    document.body.append(pr); addEventListener('afterprint', () => pr.remove(), { once: true }); print_();
  };
  const print_ = () => window.print();
  card.append(meta, h('div', { class: 'bar' }, bar), body, seal);
  mount(h('h1', {}, 'Cartas para ' + tree.name), card, h('div', { class: 'row' }, prev, next), h('hr'), music, btn('Descargar respaldo (JSON)', backup, 'ghost'), btn('Imprimir / PDF', print, 'ghost'));
  show(0);
}
