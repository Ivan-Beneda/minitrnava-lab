const query = new URLSearchParams(location.search);
export const sk = query.get('lang') !== 'en';
document.documentElement.lang = sk ? 'sk' : 'en';
export const t = (a, b) => (sk ? a : b);
const root = document.querySelector('#app');
export const one = (s) => document.querySelector(s);
export const all = (s) => Array.from(document.querySelectorAll(s));
export const fmt = (n, d = 0) =>
  n.toLocaleString(sk ? 'sk-SK' : 'en-GB', { maximumFractionDigits: d });
export function notify(s) {
  let el = one('.notice');
  if (!el) {
    el = document.createElement('div');
    el.className = 'notice';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = s;
  el.hidden = false;
  clearTimeout(el.timer);
  el.timer = setTimeout(() => (el.hidden = true), 3900);
}
export function ready() {
  document.body.dataset.ready = 'true';
  if (parent === window) return;
  let last = 0;
  const sync = () => {
    const h = Math.ceil(root.getBoundingClientRect().height);
    if (last !== h) {
      last = h;
      parent.postMessage({ kind: 'lab-height', value: h }, location.origin);
    }
  };
  new ResizeObserver(sync).observe(root);
  sync();
}
export function saveFile(name, data, type = 'text/csv;charset=utf-8') {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
export function csv(name, lines) {
  const value = (v) => '"' + String(v ?? '').replaceAll('"', '""') + '"';
  saveFile(name, '\ufeff' + lines.map((row) => row.map(value).join(';')).join('\r\n') + '\r\n');
}
function random() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0')
  ).join('');
}
const storage = 'ib-demo-minitrnava-lab';
function identity(fresh = false) {
  const key = random();
  try {
    const old = localStorage.getItem(storage);
    if (!fresh && old && /^[a-f0-9]{32}$/.test(old)) return old;
    localStorage.setItem(storage, key);
  } catch {}
  return key;
}
export function desk(update, error) {
  let key = identity(),
    revision = -1,
    busy = false;
  let channel = null,
    pendingRead = false;
  try {
    channel = new BroadcastChannel(storage);
  } catch {}
  async function request(action = null) {
    if (busy) {
      if (!action) pendingRead = true;
      return false;
    }
    busy = true;
    root.setAttribute('aria-busy', 'true');
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 12500);
    try {
      const response = await fetch('/api/trnky', {
        method: 'POST',
        credentials: 'omit',
        cache: 'no-store',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'x-sandbox-key': key },
        body: JSON.stringify(action ? { revision, action } : {}),
      });
      const doc = await response.json();
      if (doc.state && (revision !== doc.revision || action || doc.error)) {
        revision = doc.revision;
        update(doc.state, doc.revision);
      }
      if (!response.ok) {
        error(doc.error || 'invalid', revision < 0);
        return false;
      }
      if (action) channel?.postMessage(revision);
      return true;
    } catch {
      error('offline', revision < 0);
      return false;
    } finally {
      clearTimeout(timer);
      busy = false;
      root.removeAttribute('aria-busy');
      if (pendingRead) {
        pendingRead = false;
        queueMicrotask(() => request());
      }
    }
  }
  if (channel) channel.onmessage = () => request();
  // A dedicated display follows a newly selected day. Active desks keep their
  // original key until reload so a click cannot spill into a different session.
  if (query.get('display') === '1')
    addEventListener('storage', (e) => {
      if (e.key === storage && e.newValue !== key && /^[a-f0-9]{32}$/.test(e.newValue || ''))
        location.reload();
    });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) request();
  });
  return {
    request,
    send: (...a) => request(a),
    fresh: async () => {
      if (busy) return false;
      const prev = key,
        rev = revision;
      key = identity(true);
      revision = -1;
      const ok = await request();
      if (!ok) {
        key = prev;
        revision = rev;
        try {
          localStorage.setItem(storage, key);
        } catch {}
      }
      return ok;
    },
    get busy() {
      return busy;
    },
  };
}
