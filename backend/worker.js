// Backend: Cloudflare Worker + D1. Secretos (PEPPER, ENC_KEY) solo en Cloudflare.
const UNLOCK = Date.parse('2026-12-25T08:00:00-06:00'); // America/Mexico_City (UTC-6, sin DST)
const enc = new TextEncoder(), dec = new TextDecoder();
const L = {
  color: ['pino', 'esmeralda', 'bosque', 'salvia', 'carmesi', 'vino', 'beige', 'dorado'], finish: ['glossy', 'matte', 'metal'],
  baubleStyle: ['smooth', 'matte', 'faceted', 'holo'], baubleColors: ['rojo', 'verde', 'beige', 'oro', 'vino', 'marfil'],
  topper: ['star', 'diamond', 'heart', 'moon', 'flower'], lights: ['warm', 'festive', 'off'],
};
const TYPES = ['envelope', 'gift', 'boot', 'bauble', 'star'];
const b64 = (buf) => { let s = ''; new Uint8Array(buf).forEach((b) => (s += String.fromCharCode(b))); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const fail = (status, message) => Object.assign(new Error(message), { status });
const allowed = (env, o) => !!o && env.ALLOWED_ORIGIN.split(',').map((s) => s.trim()).includes(o);
const J = (d, s, env, req) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': req.headers.get('origin') || '', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin', 'x-content-type-options': 'nosniff' } });

async function hmac(key, msg) { const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(msg))); }
async function pubId(env, name, code) {
  const d = await hmac(env.PEPPER, name.normalize('NFKC').toLowerCase().trim() + '|' + code), A = 'abcdefghijklmnopqrstuvwxyz234567';
  return [...d.slice(0, 6)].map((b) => A[b % 32]).join('');
}
async function pbkdf2(code, salt) { const k = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']); return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, k, 256)); }
const same = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const aesKey = (env) => crypto.subtle.importKey('raw', unb64(env.ENC_KEY), 'AES-GCM', false, ['encrypt', 'decrypt']);
const seal = async (env, body, id, ts) => b64(await hmac(env.PEPPER, `${body}|${id}|${ts}`));
async function limit(env, req, action, max) {
  const ip = req.headers.get('cf-connecting-ip') || 'x', k = action + ':' + b64(await hmac(env.PEPPER, ip)).slice(0, 16), bucket = Math.floor(Date.now() / 3600000);
  const r = await env.DB.prepare('INSERT INTO rate_limits(k,bucket,hits) VALUES(?,?,1) ON CONFLICT(k,bucket) DO UPDATE SET hits=hits+1 RETURNING hits').bind(k, bucket).first();
  if (r.hits > max) throw fail(429, 'Demasiadas solicitudes');
}
const text = (v, min, max) => { if (typeof v !== 'string') throw fail(400, 'Datos inválidos'); const s = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim(); if (s.length < min || s.length > max) throw fail(400, 'Longitud inválida'); return s; };
function validCfg(c) {
  if (!c || typeof c !== 'object') throw fail(400, 'Configuración inválida');
  for (const k of ['color', 'finish', 'baubleStyle', 'topper', 'lights']) if (!L[k].includes(c[k])) throw fail(400, 'Configuración inválida');
  if (!Array.isArray(c.baubleColors) || !c.baubleColors.length || c.baubleColors.length > 6 || !c.baubleColors.every((x) => L.baubleColors.includes(x))) throw fail(400, 'Configuración inválida');
  return { color: c.color, finish: c.finish, baubleStyle: c.baubleStyle, baubleColors: [...new Set(c.baubleColors)], topper: c.topper, lights: c.lights };
}
function validOpts(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw fail(400, 'Opciones inválidas');
  const e = Object.entries(o); if (e.length < 1 || e.length > 8) throw fail(400, 'Opciones inválidas');
  return Object.fromEntries(e.map(([k, v]) => { if (!/^[a-z]{1,12}$/.test(k) || typeof v !== 'string' || !/^[a-z0-9_-]{1,20}$/i.test(v)) throw fail(400, 'Opciones inválidas'); return [k, v]; }));
}

export default {
  async fetch(req, env) {
    if (!allowed(env, req.headers.get('origin'))) return new Response('Origen no permitido', { status: 403 });
    if (req.method === 'OPTIONS') return J(null, 204, env, req);
    try {
      const p = new URL(req.url).pathname.split('/').filter(Boolean), now = Date.now(), body = req.method === 'POST' ? await req.json().catch(() => { throw fail(400, 'JSON inválido'); }) : null;
      if (p[0] !== 'api') throw fail(404, 'No encontrado');
      if (req.method === 'GET' && p[1] === 'time') return J({ now, unlock: UNLOCK, locked: now < UNLOCK }, 200, env, req);

      if (req.method === 'POST' && p[1] === 'trees' && p.length === 2) {
        await limit(env, req, 'tree', 10);
        const name = text(body.name, 1, 40), code = text(body.code, 8, 32); if (!/^[A-Z0-9]+$/.test(code)) throw fail(400, 'Código inválido');
        const cfg = validCfg(body.config), id = await pubId(env, name, code);
        if (await env.DB.prepare('SELECT 1 FROM trees WHERE id=?').bind(id).first()) throw fail(409, 'Ya existe un árbol con ese nombre y código. Cambia el código.');
        const salt = crypto.getRandomValues(new Uint8Array(16));
        await env.DB.prepare('INSERT INTO trees(id,name,code_hash,code_salt,config,created_at) VALUES(?,?,?,?,?,?)').bind(id, name, await pbkdf2(code, salt), b64(salt), JSON.stringify(cfg), now).run();
        return J({ id }, 201, env, req);
      }
      if (p[1] === 'trees' && /^[a-z2-7]{6}$/.test(p[2] || '')) {
        const id = p[2], t = await env.DB.prepare('SELECT * FROM trees WHERE id=?').bind(id).first();
        if (!t) throw fail(404, 'Árbol no encontrado');
        if (req.method === 'GET' && p.length === 3) {
          const r = await env.DB.prepare('SELECT object_type,object_config FROM letters WHERE tree_id=? ORDER BY created_at LIMIT 60').bind(id).all();
          return J({ name: t.name, config: JSON.parse(t.config), locked: now < UNLOCK, letters: r.results.map((x) => ({ object_type: x.object_type, object_config: JSON.parse(x.object_config) })) }, 200, env, req);
        }
        if (req.method === 'POST' && p[3] === 'letters') {
          await limit(env, req, 'letter', 3);
          if (!TYPES.includes(body.type)) throw fail(400, 'Objeto inválido');
          const opts = validOpts(body.opts), msg = text(body.body, 1, 6000), from = body.from ? text(body.from, 0, 40) : '';
          if ((await env.DB.prepare('SELECT COUNT(*) n FROM letters WHERE tree_id=?').bind(id).first()).n >= 60) throw fail(409, 'El árbol ya está lleno');
          const lid = crypto.randomUUID(), iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(env), enc.encode(msg));
          await env.DB.prepare('INSERT INTO letters(id,tree_id,object_type,object_config,body_enc,iv,seal,from_name,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
            .bind(lid, id, body.type, JSON.stringify(opts), b64(ct), b64(iv), await seal(env, msg, lid, now), from, now).run();
          return J({ ok: true }, 201, env, req);
        }
        if (req.method === 'POST' && p[3] === 'open') {
          if (now < UNLOCK) throw fail(403, 'Bloqueado hasta el 25 de diciembre a las 8:00 (CDMX)'); // el reloj del navegador no cuenta
          await limit(env, req, 'open', 10);
          if (!same(await pbkdf2(text(body.code, 8, 32), unb64(t.code_salt)), t.code_hash)) throw fail(401, 'Código incorrecto');
          const r = await env.DB.prepare('SELECT * FROM letters WHERE tree_id=? ORDER BY created_at LIMIT 60').bind(id).all(), key = await aesKey(env);
          const letters = await Promise.all(r.results.map(async (x) => {
            const b = dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(x.iv) }, key, unb64(x.body_enc)));
            return { id: x.id, type: x.object_type, opts: JSON.parse(x.object_config), body: b, from: x.from_name, created_at: x.created_at, seal: x.seal, sealOk: same(await seal(env, b, x.id, x.created_at), x.seal) };
          }));
          return J({ letters }, 200, env, req);
        }
      }
      throw fail(404, 'No encontrado');
    } catch (e) { return J({ error: e.status ? e.message : 'Error interno' }, e.status || 500, env, req); }
  },
};
