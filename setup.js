(() => {
  const $ = (id) => document.getElementById(id);
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const ITER = 600000;
  $('f').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const pw = $('pw1').value, msg = $('msg');
    msg.classList.remove('ok');
    if (pw.length < 12) { msg.textContent = 'Bitte mindestens 12 Zeichen.'; return; }
    if (pw !== $('pw2').value) { msg.textContent = 'Die beiden Passwörter sind nicht gleich.'; return; }
    $('go').disabled = true; msg.textContent = 'Erzeuge Schlüssel …';
    try {
      const pair = await crypto.subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
      const pub = await crypto.subtle.exportKey('jwk', pair.publicKey);
      const pk8 = await crypto.subtle.exportKey('pkcs8', pair.privateKey);
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
      const wrap = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
      const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, wrap, pk8);
      const out = { v: 1, publicKey: { kty: pub.kty, n: pub.n, e: pub.e, alg: pub.alg, ext: true },
        privateKey: { v: 1, kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: ITER, salt: b64(salt) }, wrapped: { alg: 'AES-GCM', iv: b64(iv), data: b64(data) } } };
      $('txt').value = 'TRAININGS-COCKPIT-SCHLUESSEL\n' + JSON.stringify(out);
      $('out').hidden = false; $('pw1').value = ''; $('pw2').value = '';
      msg.classList.add('ok'); msg.textContent = 'Fertig. Jetzt den Text kopieren und Claude schicken.';
    } catch (e) { console.error(e); msg.textContent = 'Das hat nicht geklappt: ' + (e.message || e); }
    finally { $('go').disabled = false; }
  });
  $('copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('txt').value); $('copy').textContent = 'Kopiert'; }
    catch (e) { $('txt').select(); document.execCommand && document.execCommand('copy'); $('copy').textContent = 'Markiert – bitte kopieren'; }
  });
})();
