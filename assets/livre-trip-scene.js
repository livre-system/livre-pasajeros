/* Acompañamiento visual del viaje. Carga la escena 3D recién cuando hay un viaje, así la app abre igual de rápido.
   LivreTrip.status(estado) · LivreTrip.hide() · LivreTrip.done(viaje, alCerrar) · LivreTrip.glide(marcador, punto) */
(function () {
  const STAGE = { pending: 'buscando', searching: 'buscando', scheduled: 'buscando', assigned: 'encamino', arriving: 'afuera', waiting: 'afuera', in_progress: 'enviaje', completed: 'llegaste' };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let live = null, stage = '', car = {};
  const load = () => window.LivreScene.load();

  /* El auto de la escena toma el color y la patente del que viene a buscarte. */
  function vehicle(color, plate) { car = { paint: color || '', plate: plate || '' }; live?.car(car); }
  async function status(name) {
    const next = STAGE[name];
    if (!next || next === 'llegaste') { hide(); return; }
    const first = !stage;
    stage = next;
    if (live) { live.set(next); return; }
    if (!first) return;
    const lib = await load();
    const host = document.getElementById('trip3d');
    if (!lib || !host || !stage || live) { if (!lib) stage = ''; return; }
    live = lib.mount(host, stage, car);
  }
  function hide() { stage = ''; live?.destroy(); live = null; }

  // Al cambiar entre claro y oscuro la escena se rearma con esos colores.
  new MutationObserver(() => {
    if (!live) return;
    live.destroy(); live = null;
    load().then(lib => { const host = document.getElementById('trip3d'); if (lib && host && stage && !live) live = lib.mount(host, stage, car); });
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  function done(trip, onClose) {
    if (document.getElementById('tripDone')) return;
    const el = document.createElement('div');
    el.id = 'tripDone'; el.className = 'trip-done';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'tripDoneTitle');
    el.innerHTML = '<div class="trip-done-scene"></div><div class="trip-done-copy"><h2 id="tripDoneTitle">¡Llegaste!</h2><p></p><strong class="trip-done-fare"></strong><small></small><button type="button" class="btn">Volver al inicio</button><i class="trip-done-timer" aria-hidden="true"></i></div>';
    el.querySelector('p').textContent = trip.destination || '';
    el.querySelector('.trip-done-fare').textContent = trip.fare || '';
    el.querySelector('small').textContent = trip.driver ? 'Gracias por viajar con ' + trip.driver : 'Gracias por viajar con Livre';
    document.body.appendChild(el);
    let scene = null, closed = false;
    load().then(lib => { if (lib && !closed) scene = lib.mount(el.querySelector('.trip-done-scene'), 'llegaste', { dark: true, ...car }); });
    const close = () => {
      if (closed) return;
      closed = true; clearTimeout(timer);
      onClose?.();
      el.classList.add('is-leaving');
      setTimeout(() => { scene?.destroy(); el.remove(); }, 420);
    };
    const timer = setTimeout(close, 7000);
    el.querySelector('button').addEventListener('click', close);
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
  }

  /* El auto se desliza entre una ubicación y la siguiente en lugar de saltar. */
  function glide(marker, to, ms = 2800) {
    cancelAnimationFrame(marker._glide);
    const from = marker.getLatLng(), far = Math.hypot(from.lat - to[0], from.lng - to[1]) > .02;
    if (calm.matches || document.hidden || far) { marker.setLatLng(to); return; }
    const start = performance.now();
    const step = now => {
      if (!marker._map) return;
      const k = Math.min(1, Math.max(0, (now - start) / ms));
      marker.setLatLng([from.lat + (to[0] - from.lat) * k, from.lng + (to[1] - from.lng) * k]);
      if (k < 1) marker._glide = requestAnimationFrame(step);
    };
    marker._glide = requestAnimationFrame(step);
  }
  window.LivreTrip = { status, vehicle, hide, done, glide };
})();
