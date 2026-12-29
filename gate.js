// Entschlüsselt die App erst mit dem richtigen Passwort
(() => {
  const form = document.getElementById('gate'), err = document.getElementById('gerr'), K = 'schulplaner-schluessel';
  const file = fetch('app.bin').then(r => r.arrayBuffer());
  const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  // Schlüssel an zwei Stellen merken, falls eine davon geleert wird
  const M = 'schulplaner-merken', U = './merken';
  async function keep(v) {
    try { localStorage.setItem(K, v); } catch {}
    try { await (await caches.open(M)).put(U, new Response(v)); } catch {}
    try { await navigator.storage.persist(); } catch {}
  }
  async function kept() {
    try { const v = localStorage.getItem(K); if (v) return v; } catch {}
    try { const r = await (await caches.open(M)).match(U); if (r) return await r.text(); } catch {}
    return null;
  }
  async function open(raw) {
    const buf = await file, key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv: buf.slice(16, 28)}, key, buf.slice(28));
    await keep(b64(raw)); form.remove();
    for (const code of JSON.parse(new TextDecoder().decode(plain))) { const s = document.createElement('script'); s.textContent = code; document.body.append(s); }
  }
  form.addEventListener('submit', async e => {
    e.preventDefault(); err.textContent = 'Moment …';
    try {
      const buf = await file, base = await crypto.subtle.importKey('raw', new TextEncoder().encode(document.getElementById('pw').value.trim()), 'PBKDF2', false, ['deriveBits']);
      await open(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: buf.slice(0, 16), iterations: 600000}, base, 256));
    } catch { err.textContent = 'Passwort falsch oder keine Verbindung.'; }
  });
  kept().then(v => { if (!v) return; err.textContent = 'Wird geöffnet …';
    return open(un(v)).catch(() => { err.textContent = 'Gespeichertes Passwort ging nicht, bitte neu eingeben.'; }); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();
