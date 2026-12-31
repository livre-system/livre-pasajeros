/* Escena 3D del viaje: un auto Livre en la ciudad que acompaña cada etapa.
   mount(contenedor) → { set(etapa), destroy() }. Etapas: buscando, encamino, afuera, enviaje, llegaste.
   Si el equipo no puede dibujar en 3D devuelve null y la pantalla queda como siempre. */
import * as THREE from './vendor/three-0.170.module.min.js';

const RED = 0xe8003d;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const mix = (a, b, k) => a + (b - a) * k;
// Posición de cámara, punto al que mira y velocidad de cada etapa.
const STAGES = {
  buscando: { cam: [4.6, 2.7, 5.6], look: [0, .7, 0], speed: 0, spin: .45 },
  encamino: { cam: [5.2, 2.2, 5.4], look: [0, .8, -.2], speed: 7, spin: 0 },
  afuera: { cam: [3.9, 1.7, 4.5], look: [0, .8, 0], speed: 0, spin: 0 },
  enviaje: { cam: [2.5, 2.9, 7.6], look: [0, .9, -2.4], speed: 13, spin: 0 },
  llegaste: { cam: [0, 2.3, 7.4], look: [0, 1.15, 0], speed: 0, spin: .9 },
};

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

// Perfil de costado con bordes redondeados: da la forma de auto sin cargar ningún modelo.
function profile(points, width, bevel, material) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, steps: 1 });
  geometry.translate(0, 0, -(width - bevel * 2) / 2);
  geometry.rotateY(Math.PI / 2); // el frente mira a -z
  return new THREE.Mesh(geometry, material);
}

function signTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 96;
  const g = canvas.getContext('2d');
  g.fillStyle = '#e8003d'; g.fillRect(0, 0, 256, 96);
  g.fillStyle = '#fff'; g.font = '900 64px Archivo, Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('LIVRE', 128, 52);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildCar() {
  const car = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: .28, metalness: .25 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x11161d, roughness: .08, metalness: .7 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: .8 });
  const rim = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: .3, metalness: .8 });
  const red = new THREE.MeshStandardMaterial({ color: RED, roughness: .4 });
  car.add(profile([[-2, .42], [2, .42], [2.02, .78], [1.7, .98], [.95, 1.04], [-1.6, 1.06], [-2, .92]], 1.72, .1, paint));
  car.add(profile([[-1.5, 1.08], [1, 1.06], [.38, 1.56], [-1.02, 1.58]], 1.5, .07, glass));
  car.add(box(1.36, .07, 1.35, paint, 0, 1.66, .32));
  car.add(box(1.95, .1, 3.5, red, 0, .56, 0));
  [[.88, 1.25], [-.88, 1.25], [.88, -1.25], [-.88, -1.25]].forEach(([x, z]) => {
    const wheel = new THREE.Group();
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(.37, .37, .26, 28), dark);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(.21, .21, .28, 6), rim);
    tyre.rotation.z = disc.rotation.z = Math.PI / 2;
    wheel.add(tyre, disc);
    wheel.position.set(x, .37, z);
    wheel.userData.wheel = true;
    car.add(wheel);
  });
  const face = new THREE.MeshBasicMaterial({ map: signTexture() });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(.92, .3, .26), [red, red, red, red, face, face]);
  sign.position.set(0, 1.86, .2);
  car.add(sign);
  const head = new THREE.MeshBasicMaterial({ color: 0xfff4d6 });
  const tail = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  const blink = new THREE.MeshBasicMaterial({ color: 0x5a3a10 });
  [-.62, .62].forEach(x => {
    car.add(box(.36, .13, .06, head, x, .8, -2.1), box(.34, .12, .06, tail, x, .84, 2.1));
    car.add(box(.1, .13, .07, blink, x * 1.42, .8, -2.08), box(.1, .12, .07, blink, x * 1.42, .84, 2.08));
  });
  // Luz de los faros sobre el asfalto.
  const beam = new THREE.Group();
  [1, .72, .45].forEach((k, i) => {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: .07, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.scale.set(1.5 * k, 2.6 * k, 1); pool.position.set(0, .03 + i * .004, -4.1 + i * .35);
    beam.add(pool);
  });
  car.add(beam);
  car.userData = { blink, beam };
  return car;
}

function buildPin() {
  const pin = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.42, 32, 24), white);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.37, .78, 32), white);
  tip.rotation.x = Math.PI; tip.position.y = -.55;
  const eye = new THREE.MeshBasicMaterial({ color: RED });
  [-.15, .15].forEach(x => { const e = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 10), eye); e.position.set(x, .08, .39); pin.add(e); });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(.17, .035, 8, 20, Math.PI), eye);
  smile.rotation.z = Math.PI; smile.position.set(0, -.04, .39);
  pin.add(ball, tip, smile);
  return pin;
}

export function mount(host, first = 'buscando', dark = document.documentElement.dataset.theme !== 'light') {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (_) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);

  const light = !dark;
  const sky = light ? 0xe9edf3 : 0x15171d;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(sky, 11, 30);
  const camera = new THREE.PerspectiveCamera(36, 2, .1, 60);
  scene.add(new THREE.HemisphereLight(0xffffff, light ? 0xb9c0cc : 0x3a1a26, light ? 2.4 : 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(5, 8, 6);
  const glow = new THREE.PointLight(RED, 26, 12); glow.position.set(-3, 2.4, 2);
  scene.add(sun, glow);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: light ? 0xdde2ea : 0x111318, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.02;
  const road = box(5.4, .02, 80, new THREE.MeshStandardMaterial({ color: light ? 0xb3bac6 : 0x23262e, roughness: .95 }));
  scene.add(floor, road);
  const dashes = Array.from({ length: 14 }, (_, i) => box(.13, .02, 1.5, new THREE.MeshBasicMaterial({ color: light ? 0xffffff : 0x7a808c }), 1.75, .02, i * 4 - 34));
  scene.add(...dashes);

  // Ciudad: edificios que pasan a los costados, con ventanas prendidas.
  const wall = new THREE.MeshStandardMaterial({ color: light ? 0xc7ceda : 0x1d2028, roughness: .9 });
  const lit = [0xffd99a, 0xffffff, RED].map(color => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: light ? .75 : .85 }));
  const blocks = Array.from({ length: 22 }, (_, i) => {
    const side = i % 2 ? 1 : -1, h = 1.6 + ((i * 37) % 11) * .42, block = new THREE.Group();
    block.add(box(2.3, h, 2.7, wall, 0, h / 2, 0));
    for (let n = 0; n < 7; n += 1) block.add(box(.05, .22, .32, lit[(i + n) % 7 === 0 ? 2 : n % 2], -side * 1.17, .5 + ((n * 53 + i * 17) % 100) / 100 * (h - .9), -1 + (n % 4) * .66));
    block.position.set(side * (5 + (i % 3) * .5), 0, Math.floor(i / 2) * 4.6 - 40);
    return block;
  });
  scene.add(...blocks);

  const car = buildCar();
  scene.add(car);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: light ? .16 : .42, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .025; shadow.scale.set(1.35, 2.5, 1);
  car.add(shadow);
  const pin = buildPin();
  scene.add(pin);
  const rings = [0, 1, 2].map(() => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(.96, 1, 64), new THREE.MeshBasicMaterial({ color: RED, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .04;
    return ring;
  });
  scene.add(...rings);
  const papers = Array.from({ length: 70 }, (_, i) => {
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(.15, .09), new THREE.MeshBasicMaterial({ color: [RED, 0xffffff, 0xffc247, 0x2de08b][i % 4], side: THREE.DoubleSide }));
    paper.userData = { x: ((i * 71) % 100) / 100 * 8 - 4, z: ((i * 29) % 100) / 100 * 5 - 2.5, y: ((i * 43) % 100) / 100 * 6, v: .8 + (i % 5) * .22 };
    paper.visible = false;
    return paper;
  });
  scene.add(...papers);

  let stage = STAGES[first] ? first : 'buscando', speed = 0, time = 0, last = 0, frame = 0, visible = true, dead = false;
  const eye = new THREE.Vector3(...STAGES[stage].cam), look = new THREE.Vector3(...STAGES[stage].look);

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // En vertical se abre el ángulo para que el auto entre completo.
    camera.fov = 2 * Math.atan(Math.tan(Math.PI / 10) * Math.max(1, 1.5 / camera.aspect)) * 180 / Math.PI;
    camera.updateProjectionMatrix();
  }
  function draw(dt) {
    const now = STAGES[stage], ease = 1 - Math.exp(-dt * 2.6);
    time += dt;
    speed = mix(speed, now.speed, ease);
    eye.lerp(new THREE.Vector3(...now.cam), ease);
    look.lerp(new THREE.Vector3(...now.look), ease);
    camera.position.copy(eye);
    camera.position.y += Math.sin(time * .7) * .05;
    camera.lookAt(look);

    if (now.spin) car.rotation.y += now.spin * dt;
    else { car.rotation.y %= Math.PI * 2; car.rotation.y = mix(car.rotation.y, 0, ease); }
    car.position.y = Math.sin(time * 11) * .012 * Math.min(1, speed / 6) + (stage === 'llegaste' ? Math.abs(Math.sin(time * 3)) * .12 : 0);
    car.rotation.x = mix(0, .012, speed / 13);
    car.children.forEach(c => { if (c.userData.wheel) c.rotation.x -= speed * dt / .37; });
    car.userData.beam.visible = !light && (stage === 'encamino' || stage === 'enviaje');
    const on = stage === 'afuera' && Math.sin(time * 7) > 0;
    car.userData.blink.color.setHex(on ? 0xffa722 : 0x5a3a10);

    dashes.forEach(d => { d.position.z += speed * dt; if (d.position.z > 14) d.position.z -= 56; });
    // Del lado de la cámara los edificios se van antes, para no tapar el auto.
    blocks.forEach(b => { b.position.z += speed * dt; if (b.position.z > 10) b.position.z -= 50.6; b.visible = b.position.x < 0 || b.position.z < -5; });
    pin.visible = stage === 'afuera' || stage === 'llegaste';
    pin.position.set(stage === 'afuera' ? 1.75 : 0, (stage === 'afuera' ? 1.35 : 2.95) + Math.abs(Math.sin(time * 3)) * .22, stage === 'afuera' ? .5 : .2);
    pin.rotation.y = stage === 'llegaste' ? Math.sin(time * 1.6) * .6 : .75;
    rings.forEach((ring, i) => {
      ring.visible = stage === 'buscando' || stage === 'afuera';
      const k = (time * .38 + i / 3) % 1;
      ring.scale.setScalar(1.6 + k * (stage === 'afuera' ? 2 : 6));
      ring.material.opacity = (1 - k) * .75;
    });
    papers.forEach((p, i) => {
      p.visible = stage === 'llegaste';
      if (!p.visible) return;
      const d = p.userData;
      d.y -= d.v * dt; if (d.y < 0) d.y += 6;
      p.position.set(d.x + Math.sin(time * 1.4 + i) * .3, d.y, d.z);
      p.rotation.set(time * 2 + i, time * 3 + i, 0);
    });
    renderer.render(scene, camera);
  }
  function loop(at) {
    frame = 0;
    if (dead) return;
    const dt = Math.min((at - last) / 1000 || .016, .05);
    last = at;
    draw(dt);
    schedule();
  }
  function schedule() {
    if (dead || frame || !visible || document.hidden) return;
    if (calm.matches) { draw(5); return; }
    frame = requestAnimationFrame(loop);
  }
  const sizes = new ResizeObserver(() => { resize(); schedule(); });
  sizes.observe(host);
  const sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); });
  sight.observe(host);
  document.addEventListener('visibilitychange', schedule);
  resize();
  schedule();
  host.classList.add('is-ready');

  return {
    set(name) { if (STAGES[name] && name !== stage) { stage = name; if (name === 'llegaste') car.rotation.y = .6; schedule(); } },
    destroy() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(frame);
      sizes.disconnect(); sight.disconnect();
      document.removeEventListener('visibilitychange', schedule);
      scene.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.dispose(); }); });
      renderer.dispose(); renderer.forceContextLoss?.(); renderer.domElement.remove();
      host.classList.remove('is-ready');
    },
  };
}
