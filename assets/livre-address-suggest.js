/* Lista de direcciones sugeridas debajo de un campo (Livre).
   LivreAddressSuggest.attach(input, { api, onPick(item) }) */
(function () {
  'use strict';
  let box = null, active = null, timer = 0, seq = 0, items = [], cursor = -1;

  function ensureBox() {
    if (box) return box;
    box = document.createElement('div');
    box.className = 'lv-suggest';
    box.setAttribute('role', 'listbox');
    box.hidden = true;
    document.body.appendChild(box);
    window.addEventListener('resize', place, { passive: true });
    window.addEventListener('scroll', place, { passive: true, capture: true });
    window.visualViewport?.addEventListener('resize', place);
    window.visualViewport?.addEventListener('scroll', place);
    return box;
  }
  function place() {
    if (!box || box.hidden || !active) return;
    const r = active.input.getBoundingClientRect();
    const anchor = active.input.closest('[data-suggest-anchor]')?.getBoundingClientRect() || r;
    box.style.left = Math.round(anchor.left) + 'px';
    box.style.width = Math.round(anchor.width) + 'px';
    box.style.top = Math.round(r.bottom + 6) + 'px';
  }
  function hide() { if (box) box.hidden = true; items = []; cursor = -1; }
  function labelOf(item) {
    if (item.label) return item.label;
    const first = String(item.formatted_address || '').split(',').slice(0, 2).join(',').trim();
    return first || item.formatted_address || '';
  }
  function render() {
    ensureBox();
    box.replaceChildren(...items.map((item, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lv-suggest-item' + (i === cursor ? ' is-active' : '');
      b.setAttribute('role', 'option');
      const main = labelOf(item);
      const [street, ...rest] = main.split(',');
      b.innerHTML = '<span class="lv-suggest-pin" aria-hidden="true"></span><span class="lv-suggest-text"><strong></strong><small></small></span>';
      b.querySelector('strong').textContent = street.trim();
      b.querySelector('small').textContent = rest.join(',').trim() || 'Bahía Blanca';
      // pointerdown: elegir antes de que el campo pierda el foco.
      b.addEventListener('pointerdown', ev => { ev.preventDefault(); pick(i); });
      b.addEventListener('click', ev => { ev.preventDefault(); pick(i); });
      return b;
    }));
    box.hidden = !items.length;
    place();
  }
  function pick(i) {
    const item = items[i];
    if (!item || !active) return;
    const { input, opts } = active;
    input.value = labelOf(item);
    input.dataset.suggestLat = String(item.latitude ?? '');
    input.dataset.suggestLng = String(item.longitude ?? '');
    hide();
    opts.onPick?.(item, input);
  }
  async function load(entry) {
    const text = entry.input.value.trim().replace(/\s+/g, ' ');
    const mine = ++seq;
    if (text.length < 4) { hide(); return; }
    try {
      const r = await fetch(entry.opts.api + '/mobility/geocode/suggestions?address=' + encodeURIComponent(text), { cache: 'no-store' });
      if (!r.ok || mine !== seq || active !== entry) return;
      const data = await r.json();
      if (mine !== seq || active !== entry || document.activeElement !== entry.input) return;
      items = (Array.isArray(data.suggestions) ? data.suggestions : []).slice(0, 5);
      cursor = -1;
      render();
    } catch (_) { if (mine === seq) hide(); }
  }
  function attach(input, opts) {
    if (!input || input.dataset.suggestAttached) return;
    input.dataset.suggestAttached = '1';
    input.setAttribute('autocomplete', 'off');
    const entry = { input, opts: opts || {} };
    input.addEventListener('input', () => {
      active = entry;
      delete input.dataset.suggestLat; delete input.dataset.suggestLng;
      clearTimeout(timer);
      timer = setTimeout(() => load(entry), 350);
    });
    input.addEventListener('focus', () => { active = entry; });
    input.addEventListener('blur', () => setTimeout(() => { if (active === entry) hide(); }, 150));
    input.addEventListener('keydown', ev => {
      if (!box || box.hidden || active !== entry) return;
      if (ev.key === 'ArrowDown') { cursor = Math.min(items.length - 1, cursor + 1); render(); ev.preventDefault(); }
      else if (ev.key === 'ArrowUp') { cursor = Math.max(0, cursor - 1); render(); ev.preventDefault(); }
      else if (ev.key === 'Enter' && cursor >= 0) { pick(cursor); ev.preventDefault(); }
      else if (ev.key === 'Escape') hide();
    });
  }
  window.LivreAddressSuggest = { attach, hide };
})();
