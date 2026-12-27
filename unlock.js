// Entsperren: Passwort → Schlüssel → Daten entschlüsseln (alles nur im Browser)
(() => {
  const B64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const $ = (id) => document.getElementById(id);
  const DB = 'trainings-cockpit', STORE = 'keys';
  const idb = () => new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const idbDo = async (mode, fn) => { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction(STORE, mode); const q = fn(tx.objectStore(STORE)); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); };
  const saveKey = (k) => idbDo('readwrite', (s) => s.put(k, 'priv'));
  const loadKey = () => idbDo('readonly', (s) => s.get('priv')).catch(() => null);
  const forgetKey = () => idbDo('readwrite', (s) => s.delete('priv')).catch(() => null);
  const getJSON = async (p) => { const r = await fetch(p, { cache: 'no-cache' }); if (!r.ok) throw new Error('fehlt: ' + p); return r.json(); };

  async function keyFromPassword(pw) {
    const k = await getJSON('keys/private.enc.json');
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const wrap = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: B64(k.kdf.salt), iterations: k.kdf.iterations },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const pk8 = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: B64(k.wrapped.iv) }, wrap, B64(k.wrapped.data));
    return crypto.subtle.importKey('pkcs8', pk8, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
  }
  async function openBundle(priv) {
    const b = await getJSON('data/bundle.enc.json');
    const raw = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, priv, B64(b.key));
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: B64(b.iv) }, key, B64(b.data));
    return JSON.parse(new TextDecoder().decode(plain));
  }
  const show = (on) => { $('lock').hidden = !on; document.documentElement.classList.toggle('is-locked', on); };
  const msg = (t) => { $('lock-msg').textContent = t; };

  async function start() {
    if (!window.crypto || !crypto.subtle) { show(true); msg('Dieser Browser kann die Daten nicht entschlüsseln.'); return; }
    const k = await loadKey();
    if (k) {
      try { dash.load(await openBundle(k)); show(false); return; } catch (e) { console.warn(e); }
    }
    show(true);
  }
  $('lock-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const pw = $('lock-pw').value, btn = $('lock-btn');
    if (!pw) return;
    btn.disabled = true; msg('Entschlüssle …');
    try {
      const priv = await keyFromPassword(pw);
      const bundle = await openBundle(priv);
      if ($('lock-remember').checked) await saveKey(priv).catch(() => {});
      $('lock-pw').value = '';
      dash.load(bundle); show(false); msg('');
    } catch (e) {
      console.warn(e);
      msg(String(e.message || '').startsWith('fehlt') ? 'Noch keine Daten oder kein Schlüssel hinterlegt. Zuerst die Einrichtung abschließen.' : 'Das Passwort passt nicht.');
    } finally { btn.disabled = false; }
  });
  document.querySelectorAll('[data-lock]').forEach((b) => b.addEventListener('click', async () => { await forgetKey(); location.reload(); }));
  start();
})();
