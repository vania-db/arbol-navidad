import { API } from './config.js';
async function call(path, method = 'GET', body) {
  const r = await fetch(API + path, {
    method,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'omit',
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Error de red'), { status: r.status, data: j });
  return j;
}
const e = encodeURIComponent;
export const api = {
  time: () => call('/api/time'),
  createTree: (b) => call('/api/trees', 'POST', b),
  getTree: (id) => call(`/api/trees/${e(id)}`),
  leaveLetter: (id, b) => call(`/api/trees/${e(id)}/letters`, 'POST', b),
  open: (id, code) => call(`/api/trees/${e(id)}/open`, 'POST', { code }),
};
