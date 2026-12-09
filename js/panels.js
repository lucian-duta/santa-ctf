// Analysis tools that some stops add next to their art: a live log filter and a Base64/hex decoder.

// Hides lines ([data-line]) that don't contain the filter text. A search tool, not an answer box.
export function mountFilter(host) {
  const lines = [...host.querySelectorAll('[data-line]')];
  const bar = document.createElement('div');
  bar.className = 'panel-filter';
  bar.innerHTML = `<label>Filter <input type="search" placeholder="IP address, user or word" autocomplete="off" spellcheck="false"></label><span class="panel-count"></span>`;
  host.prepend(bar);
  const input = bar.querySelector('input'), count = bar.querySelector('.panel-count');
  const apply = () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    for (const l of lines) { const on = !q || l.textContent.toLowerCase().includes(q); l.hidden = !on; if (on) shown++; }
    count.textContent = shown ? `${shown} of ${lines.length} lines` : `No lines match "${input.value.trim()}"`;
  };
  input.addEventListener('input', apply);
  apply();
  return { input, apply };
}

export function decode(kind, text) {
  const t = text.trim();
  let bytes;
  if (kind === 'base64') {
    // People paste the whole header: "Authorization: Basic c2Fu…". Keep just the encoded part.
    const std = t.replace(/^(authorization:\s*)?basic\s+/i, '').replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(std) || std.length % 4 === 1) throw new Error('Not valid Base64');
    bytes = Uint8Array.from(atob(std + '='.repeat((4 - (std.length % 4)) % 4)), (c) => c.charCodeAt(0));
  } else {
    const hex = t.replace(/0x/gi, '').replace(/[\s:]/g, '');
    if (!/^([0-9a-fA-F]{2})*$/.test(hex)) throw new Error('Not valid hex');
    bytes = Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16));
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

export function mountDecoder(host) {
  const box = document.createElement('div');
  box.className = 'panel-decoder';
  box.innerHTML = `<h4>Decoder</h4>
    <textarea rows="2" spellcheck="false" placeholder="Paste or type text to decode" aria-label="Text to decode"></textarea>
    <div class="row"><button type="button" class="btn-small" data-k="base64">From Base64</button><button type="button" class="btn-small" data-k="hex">From hex</button></div>
    <output aria-live="polite"></output>`;
  host.append(box);
  const ta = box.querySelector('textarea'), out = box.querySelector('output');
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    try { out.textContent = decode(b.dataset.k, ta.value); out.className = ''; }
    catch (err) { out.textContent = err.message; out.className = 'bad'; }
  });
  return { ta, out };
}
