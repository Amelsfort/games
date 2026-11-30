/* =====================================================================
   KART RACE for the word game and the math game.

   A kart drives down a road with 3 lanes. Per question:
   1. cruise: the question is on the panel, the road is free (coins and
      boost pads only), nothing can go wrong. Reading time.
   2. gates:  after the reading time (or sooner with kart.go(), the ▲ key),
      3 drones fly in, one per lane, each with an answer sign, and fly along
      in front of the kart where the signs are readable on this screen. After
      the reading time (▲ ends it sooner) they drop the signs onto 3 gates
      ahead and fly off.
   3. the kart drives through one gate: onGate(index, ok) tells the game.
      Right = boost, wrong = a spin and lost speed (no game over).
   After the last question kart.finish() brings the finish line.

   Settings for the race are just below. The look of the track (sky,
   ground, things along the road) comes from the theme (themes.js, the
   optional `track` part of a theme).
   ===================================================================== */

const KART = {
  speed: 13,          // metres per second at the start (a streak makes it faster)
  streakSpeed: 0.06,  // per correct answer in a row, up to 6: +6 % speed
  streakRead: 0.04,   // per correct answer in a row, up to 6: 4 % less reading time (not the math thinking time)
  streakView: 1.0,    // per correct answer in a row, up to 6: the view 1 degree wider (it feels faster)
  // reading the question: the gates come after [min secs, + secs per letter, max secs]
  readSecs: [4, 0.06, 14],
  thinkSecs: 6,       // math: extra seconds to work the step out before the gates come
  // reading the answers: 3 drones fly in with the answer signs and fly along in front of the kart, where the
  // smallest letters are big enough on the screen (letterPx: font size in screen pixels), for
  // [min secs, + secs per letter of the answers, max secs]; then they drop the signs onto the gates
  letterPx: 14,
  gateReadSecs: [4, 0.12, 12],
  holdMax: 16,        // the drones never fly further ahead than this (metres), so the signs are nice and big
  gateDistance: 40,   // where the gates appear when the drones bring the signs (about 2 s before she reaches them)
  // small screen: the drones' signs get bigger (up to maxSign ×) until they're readable readAhead metres ahead
  readAhead: 10,
  maxSign: 1.8,
};

// the lane colours: the same colour on the gate and in the panel
const KART_LANE_COLORS = ['#2f8cff', '#b05cff', '#ff8a1f'];

function createKart(THREE, opt) {
  const camera = opt.camera, theme = opt.theme || {}, T = theme.track || {}, FONT = opt.font || 'sans-serif';
  const LANE = 2.3, LANES = [-LANE, 0, LANE], ROAD_W = 3 * LANE + 1.4;
  const scene = new THREE.Scene();
  // Drawing order of the see-through things: everything in the race world first (BEHIND), then the popups
  // above the kart (they skip the depth test, so the kart can't cover them), then the panels of the game (0).
  // Without this a boost pad or a smoke puff could be drawn over a popup.
  const BEHIND = -2, POPUP = -1;
  const k = {
    scene, state: 'idle', lane: 1, answers: [], correct: -1, coins: 0, streak: 0,
    onGate: null, onGates: null, onCoin: null, onFinish: null, onGo: null
  };

  // ---------- light, sky, ground ----------
  const fogColor = T.fog != null ? T.fog : 0x16306b;
  scene.fog = new THREE.Fog(fogColor, 40, 110);
  const hemi = T.light || [0xd6e4ff, 0x3a4a6a, 1.0];
  scene.add(new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]));
  const sun = new THREE.DirectionalLight(0xffffff, 0.6); sun.position.set(-5, 12, 6); scene.add(sun);
  (function sky() {
    const stops = T.sky || ['#0a1838', '#16306b', '#2a4f9a', '#2a4f9a'];
    const c = document.createElement('canvas'); c.width = 8; c.height = 256;
    const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, stops[0]); g.addColorStop(0.42, stops[1]); g.addColorStop(0.5, stops[2]); g.addColorStop(1, stops[3]);
    x.fillStyle = g; x.fillRect(0, 0, 8, 256);
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide, fog: false })));
    const n = T.stars == null ? 400 : T.stars, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = Math.PI + (Math.random() - 0.5) * 3.4, ph = Math.random() * 1.3;
      p[i * 3] = 140 * Math.sin(ph) * Math.sin(th); p[i * 3 + 1] = 140 * Math.cos(ph) + 4; p[i * 3 + 2] = 140 * Math.sin(ph) * Math.cos(th);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    if (n) scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.7, fog: false })));
    // hills far away, so the horizon isn't a straight line
    const hillMat = new THREE.MeshBasicMaterial({ color: T.hills != null ? T.hills : 0x1d3a6b, fog: false });
    for (let i = 0; i < 14; i++) {
      const a = Math.PI + (i / 13 - 0.5) * 2.6, r = 120, s = 14 + Math.random() * 22;
      const h = new THREE.Mesh(new THREE.ConeGeometry(s, s * (0.4 + Math.random() * 0.4), 6), hillMat);
      h.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); scene.add(h);
    }
  })();
  if (opt.extraScenery) opt.extraScenery(scene);

  // a repeating texture, drawn by fn(ctx, w, h)
  function canvasTex(w, h, fn) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  const groundTex = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = T.groundColor || '#e6eefa'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      x.fillStyle = (T.groundSpecks || ['rgba(255,255,255,0.7)', 'rgba(150,170,210,0.35)'])[i % 2];
      x.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 2 + Math.random() * 4);
    }
  });
  const GROUND_TILE = 6;
  groundTex.repeat.set(300 / GROUND_TILE, 300 / GROUND_TILE);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ map: groundTex }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.01, -100); scene.add(ground);

  // the road: asphalt, white edge lines, dashed lane lines and red/white kerbs; one tile is 8 m long
  const ROAD_TILE = 8, ROAD_LEN = 240;
  const roadTex = canvasTex(256, 512, (x, w, h) => {
    const m = w / ROAD_W, px = v => w / 2 + v * m;
    x.fillStyle = T.road || '#3b4150'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const kerb = 0.6 * m;
    [0, w - kerb].forEach(x0 => { for (let j = 0; j < 4; j++) { x.fillStyle = j % 2 ? '#ffffff' : (T.kerb || '#e53935'); x.fillRect(x0, j * h / 4, kerb, h / 4); } });
    x.fillStyle = '#ffffff';
    [-1.5, 1.5].forEach(v => x.fillRect(px(v * LANE) - 3, 0, 6, h));
    [-0.5, 0.5].forEach(v => x.fillRect(px(v * LANE) - 3, 0, 6, h * 0.5));
  });
  roadTex.repeat.set(1, ROAD_LEN / ROAD_TILE);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, ROAD_LEN), new THREE.MeshLambertMaterial({ map: roadTex }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 20 - ROAD_LEN / 2); scene.add(road);

  // everything that comes towards the kart: a list of { obj, kind, … } that moves +z
  const moving = [];
  function addMoving(obj, kind, extra) { const m = Object.assign({ obj, kind }, extra || {}); scene.add(obj); moving.push(m); return m; }
  function removeMoving(m) { scene.remove(m.obj); const i = moving.indexOf(m); if (i >= 0) moving.splice(i, 1); }

  // posts along the road: they rush past and show the speed
  const postGeo = new THREE.CylinderGeometry(0.07, 0.07, 1.0, 6), postMats = [new THREE.MeshLambertMaterial({ color: 0xffffff }), new THREE.MeshLambertMaterial({ color: T.kerb ? new THREE.Color(T.kerb) : 0xe53935 })];
  const posts = [];
  for (let i = 0; i < 28; i++) {
    const p = new THREE.Mesh(postGeo, postMats[i % 2 ? 0 : 1]); p.position.set((i % 2 ? 1 : -1) * (ROAD_W / 2 + 0.5), 0.5, -i * 5);
    scene.add(p); posts.push(p);
  }
  // things along the road from the theme (trees, pumpkins, …), or simple pine trees
  const makeDecor = T.decor ? (i => T.decor(THREE, i)) : defaultTree;
  function defaultTree() {
    const g = new THREE.Group(), s = 0.9 + Math.random() * 1.2;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.15 * s, 0.7 * s, 6), new THREE.MeshLambertMaterial({ color: 0x5a3b24 })); trunk.position.y = 0.35 * s; g.add(trunk);
    for (let j = 0; j < 3; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry((1 - j * 0.24) * s, 1.2 * s, 8), new THREE.MeshLambertMaterial({ color: 0x1f5a45 })); c.position.y = (1 + j * 0.66) * s; g.add(c); }
    return g;
  }
  const decor = [];
  const DECOR_FAR = -150, DECOR_NEAR = 12;
  function placeDecor(d, z) {
    const side = Math.random() < 0.5 ? -1 : 1;
    d.position.set(side * (ROAD_W / 2 + 2 + Math.random() * 16), 0, z); d.rotation.y = Math.random() * 6.283;
  }
  for (let i = 0; i < 46; i++) { const d = makeDecor(i); placeDecor(d, DECOR_NEAR + (DECOR_FAR - DECOR_NEAR) * i / 46); scene.add(d); decor.push(d); }
  const weather = T.weather ? T.weather(THREE, scene) : null;

  // ---------- the kart ----------
  const kart = new THREE.Group(); scene.add(kart);
  const body = new THREE.Group(); kart.add(body);   // leans and spins; the shadow stays flat
  (function build() {
    const paint = new THREE.MeshPhongMaterial({ color: T.kart != null ? T.kart : 0xff3b4a, shininess: 80, specular: 0x666666 });
    const paint2 = new THREE.MeshPhongMaterial({ color: T.kartStripe != null ? T.kartStripe : 0xffffff, shininess: 60 });
    const black = new THREE.MeshLambertMaterial({ color: 0x1b1d24 }), metal = new THREE.MeshPhongMaterial({ color: 0xc9d2e0, shininess: 100, specular: 0xffffff });
    const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (parent || body).add(m); return m; };
    // floor pan and body
    add(new THREE.BoxGeometry(1.25, 0.12, 2.1), black, 0, 0.22, 0);
    add(new THREE.BoxGeometry(0.95, 0.3, 1.5), paint, 0, 0.42, 0.05);
    // pointed nose: seen from above a trapezium (wide at the body, narrow at the front), lying flat;
    // the shape's y becomes forward (-z), its thickness goes down from y 0.5
    const noseShape = new THREE.Shape([[-0.47, -0.65], [0.47, -0.65], [0.2, -1.3], [-0.2, -1.3]].map(([px, py]) => new THREE.Vector2(px, py)));
    const nose = add(new THREE.ExtrudeGeometry(noseShape, { depth: 0.18, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }), paint, 0, 0.5, 0);
    nose.rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(1.45, 0.1, 0.32), paint2, 0, 0.26, -1.25);   // front wing
    add(new THREE.BoxGeometry(0.16, 0.31, 1.52), paint2, 0, 0.43, 0.05);   // racing stripe
    // side pods
    [-1, 1].forEach(s => add(new THREE.BoxGeometry(0.32, 0.26, 1.0), paint, s * 0.6, 0.36, 0.25));
    // seat, driver with helmet and visor, steering wheel
    add(new THREE.BoxGeometry(0.62, 0.5, 0.18), black, 0, 0.72, 0.55);
    add(new THREE.CylinderGeometry(0.22, 0.27, 0.5, 10), new THREE.MeshLambertMaterial({ color: T.suit != null ? T.suit : 0x2f6bff }), 0, 0.78, 0.32);
    const helmet = add(new THREE.SphereGeometry(0.27, 20, 14), new THREE.MeshPhongMaterial({ color: T.helmet != null ? T.helmet : 0xffd34d, shininess: 90, specular: 0xffffff }), 0, 1.17, 0.3);
    helmet.scale.set(1, 1.05, 1.05);
    const visor = add(new THREE.SphereGeometry(0.275, 20, 10, Math.PI * 1.1, Math.PI * 0.8, Math.PI * 0.35, Math.PI * 0.28), new THREE.MeshPhongMaterial({ color: 0x14203a, shininess: 120, specular: 0xaaccff }), 0, 1.17, 0.3);
    visor.scale.set(1.02, 1.07, 1.08);
    const wheel = add(new THREE.TorusGeometry(0.15, 0.03, 6, 16), black, 0, 0.86, 0.02); wheel.rotation.x = -0.9;
    // spoiler
    [-0.45, 0.45].forEach(x => add(new THREE.BoxGeometry(0.06, 0.42, 0.12), black, x, 0.72, 0.95));
    add(new THREE.BoxGeometry(1.5, 0.07, 0.4), paint, 0, 0.95, 0.98);
    [-1, 1].forEach(s => add(new THREE.BoxGeometry(0.05, 0.3, 0.46), paint2, s * 0.76, 0.92, 0.98));
    // exhaust pipes
    k.pipes = [-0.22, 0.22].map(x => { const p = add(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 10), metal, x, 0.42, 1.12); p.rotation.x = Math.PI / 2; return p; });
    // wheels: tyre + rim
    k.wheels = [];
    [[-0.78, -0.72, 0.3], [0.78, -0.72, 0.3], [-0.8, 0.72, 0.36], [0.8, 0.72, 0.36]].forEach(([x, z, r]) => {
      const w = new THREE.Group(); w.position.set(x, r, z); body.add(w);
      const tyre = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.3, 18), black); tyre.rotation.z = Math.PI / 2; w.add(tyre);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.32, 6), metal); rim.rotation.z = Math.PI / 2; w.add(rim);
      w.userData.r = r; k.wheels.push(w);
    });
    // nitro flames behind the pipes (additive glow, grow with the streak)
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x66c8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    k.flames = [-0.22, 0.22].map(x => {
      const f = new THREE.Group(); f.position.set(x, 0.42, 1.27); body.add(f);
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.7, 10), flameMat); outer.rotation.x = Math.PI / 2; outer.position.z = 0.35; f.add(outer);
      const core = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.4, 8), coreMat); core.rotation.x = Math.PI / 2; core.position.z = 0.2; f.add(core);
      f.scale.setScalar(0.01); return f;
    });
    // soft shadow
    const sc = document.createElement('canvas'); sc.width = sc.height = 64;
    const sx = sc.getContext('2d'), sg = sx.createRadialGradient(32, 32, 4, 32, 32, 32);
    sg.addColorStop(0, 'rgba(0,0,0,0.55)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = sg; sx.fillRect(0, 0, 64, 64);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; kart.add(sh);
  })();

  // ---------- particles: confetti, sparks, puffs, coin glitter ----------
  const parts = [];
  const partGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12), sparkGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16), burstGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28), puffGeo = new THREE.SphereGeometry(0.16, 8, 6), smokeGeo = new THREE.SphereGeometry(0.07, 6, 4);
  function particle(geo, color, pos, vel, life, grav, add) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
    m.position.copy(pos); m.renderOrder = BEHIND; scene.add(m);
    parts.push({ m, v: vel, life, max: life, grav, grow: geo === puffGeo || geo === smokeGeo });
  }
  function confetti(pos, n, colors) {
    const cs = colors || (theme.ui && theme.ui.confetti) || [0xffcf40, 0x46e591, 0xffffff, 0x7fb2ff, 0xff8fb1];
    for (let i = 0; i < n; i++) particle(partGeo, cs[i % cs.length], pos, new THREE.Vector3((Math.random() - 0.5) * 9, 3 + Math.random() * 6, (Math.random() - 0.2) * 6), 1.4, 9);
  }
  function updateParticles(dt, d) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.v.y -= p.grav * dt; p.m.position.addScaledVector(p.v, dt); p.m.position.z += d;
      p.m.rotation.x += dt * 7; p.m.rotation.y += dt * 5;
      if (p.grow) p.m.scale.setScalar(1 + (1 - p.life / p.max) * 1.4);
      p.life -= dt; p.m.material.opacity = Math.max(0, p.life / p.max);
      if (p.life <= 0 || p.m.position.y < -0.5) { scene.remove(p.m); p.m.material.dispose(); parts.splice(i, 1); }
    }
  }

  // speed lines at the edges of the view: with a streak and during a boost
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const lines = [];
  for (let i = 0; i < 40; i++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 5), lineMat); l.renderOrder = BEHIND; scene.add(l); lines.push(l);
    resetLine(l, true);
  }
  // around the camera, not in the middle of the view: they rush past along the edges of the screen
  function resetLine(l, anywhere) {
    const a = Math.random() * Math.PI * 2, r = 2.2 + Math.random() * 2.2, c = camera.position;
    l.position.set(c.x + Math.cos(a) * r * 1.7, Math.max(0.3, c.y + Math.sin(a) * r * 0.9), anywhere ? c.z - Math.random() * 30 : c.z - 30);
  }

  // ---------- sound ----------
  const audio = () => { try { return opt.getAudio ? opt.getAudio() : null; } catch (e) { return null; } };
  function tone(f, t0, dur, type, vol) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function whoosh(dur, f0, f1, vol) {
    const a = audio(); if (!a) return;
    const len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), dd = buf.getChannelData(0);
    for (let i = 0; i < len; i++) dd[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(); src.buffer = buf;
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
    const t = a.currentTime, g = a.createGain();
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g).connect(a.destination); src.start(t); src.stop(t + dur + 0.02);
  }
  // the engine: two buzzing oscillators through a low-pass filter. Loud while speeding up, with gear
  // changes (the revs climb, then drop at a shift); on a straight it settles into a soft, wavering hum
  let engine = null;
  function engineOn() {
    const a = audio(); if (!a || engine) return;
    const g = a.createGain(), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
    g.gain.value = 0.0001;
    const o1 = a.createOscillator(), o2 = a.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square';
    o1.frequency.value = 50; o2.frequency.value = 76;
    o1.connect(lp); o2.connect(lp); lp.connect(g).connect(a.destination); o1.start(); o2.start();
    engine = { a, g, o1, o2, lp };
  }
  function engineOff() {
    if (!engine) return;
    const e = engine; engine = null;
    try { e.g.gain.setTargetAtTime(0.0001, e.a.currentTime, 0.15); e.o1.stop(e.a.currentTime + 0.6); e.o2.stop(e.a.currentTime + 0.6); } catch (err) {}
  }
  const GEARS = [0, 0.3, 0.6, 0.9, 1.25, 1.7];   // speed (1 = normal) where each gear starts
  // rel: speed compared to normal; push: 0 … 1 how hard it's speeding up (or boosting); t: time
  function engineTune(rel, push, t) {
    if (!engine) return;
    let g = 0; while (g < GEARS.length - 2 && rel >= GEARS[g + 1]) g++;
    const inGear = Math.min(1, (rel - GEARS[g]) / (GEARS[g + 1] - GEARS[g]));
    const wander = 0.035 * Math.sin(t * 1.7) + 0.045 * Math.sin(t * 0.53 + 1) + 0.02 * Math.sin(t * 3.1);
    const rpm = 0.35 + 0.65 * inGear + wander, f = 40 + 58 * rpm, now = engine.a.currentTime;
    engine.o1.frequency.setTargetAtTime(f, now, 0.05); engine.o2.frequency.setTargetAtTime(f * 1.5 + 1, now, 0.05);
    engine.lp.frequency.setTargetAtTime(300 + 500 * push + 250 * rpm, now, 0.1);
    engine.g.gain.setTargetAtTime(0.012 + 0.032 * push, now, 0.15);
  }
  // tyre squeal: rough noise (not a tone, that sounds like a bird) through two narrow band-pass filters
  // around the squeal pitch, plus low scraping rubber; the roughness makes it crackle a bit
  function skid(dur, vol, f0, f1) {
    const a = audio(); if (!a) return;
    const len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    let rough = 1;
    for (let i = 0; i < len; i++) {
      if (i % 220 === 0) rough = 0.45 + Math.random() * 0.55;   // a new roughness every ~5 ms
      d[i] = (Math.random() * 2 - 1) * rough;
    }
    const t = a.currentTime, out = a.createGain();
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    out.gain.setValueAtTime(vol, t + dur * 0.6); out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    out.connect(a.destination);
    const src = a.createBufferSource(); src.buffer = buf;
    // the squeal: two narrow bands, gliding down a little
    [[1, 7, 1], [2.1, 5, 0.45]].forEach(([m, q, level]) => {
      const bp = a.createBiquadFilter(), g = a.createGain();
      bp.type = 'bandpass'; bp.Q.value = q; g.gain.value = level * 5;
      bp.frequency.setValueAtTime(f0 * m, t); bp.frequency.exponentialRampToValueAtTime(f1 * m, t + dur);
      src.connect(bp).connect(g).connect(out);
    });
    // the scraping rubber underneath
    const lp = a.createBiquadFilter(), lg = a.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 700; lg.gain.value = 0.7;
    src.connect(lp).connect(lg).connect(out);
    src.start(t); src.stop(t + dur + 0.02);
  }

  // fireworks: a rocket whistling up like a flute, then a light pop with crackling sparks that echoes a little
  function whistle(dur) {
    const a = audio(); if (!a) return;
    const t = a.currentTime, out = a.createGain();
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(1, t + 0.12);   // a soft start, like blowing
    out.gain.setValueAtTime(1, t + dur * 0.75); out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    out.connect(a.destination); out.connect(skyReverb(a));
    // a flute: a soft tone (plus a little of its octave) with a gentle vibrato, rising, with a small dip at the end
    const f = a.createOscillator(), f2 = a.createOscillator(), g1 = a.createGain(), g2 = a.createGain(), vib = a.createOscillator(), vg = a.createGain();
    [f, f2].forEach((o, k) => {
      const m = k ? 2 : 1;
      o.type = 'sine';
      o.frequency.setValueAtTime(2200 * m, t);
      o.frequency.exponentialRampToValueAtTime(4400 * m, t + dur * 0.85);
      o.frequency.exponentialRampToValueAtTime(4000 * m, t + dur);
    });
    vib.frequency.value = 5.5; vg.gain.value = 45; vib.connect(vg); vg.connect(f.frequency); vg.connect(f2.frequency);
    g1.gain.value = 0.03; g2.gain.value = 0.004;
    f.connect(g1).connect(out); f2.connect(g2).connect(out);
    [f, f2, vib].forEach(o => { o.start(t); o.stop(t + dur + 0.05); });
    // the breath: a little hiss around the tone
    const bp = a.createBiquadFilter(), bg = a.createGain();
    bp.type = 'bandpass'; bp.Q.value = 4; bp.frequency.setValueAtTime(2200, t); bp.frequency.exponentialRampToValueAtTime(4400, t + dur * 0.85);
    bg.gain.value = 0.05; play(a, noiseBuffer(a, dur + 0.05, () => 1), [bp, bg], t).connect(out);
  }

  // a reverb: the sound dies out slowly, like a bang high in the open air (made once, shared)
  let reverb = null;
  function skyReverb(a) {
    if (reverb && reverb.context === a) return reverb;
    const sr = a.sampleRate, len = Math.floor(sr * 2.2), ir = a.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2) * (i < sr * 0.03 ? i / (sr * 0.03) : 1); }
    const conv = a.createConvolver(), lp = a.createBiquadFilter(), g = a.createGain();
    conv.buffer = ir; lp.type = 'lowpass'; lp.frequency.value = 3000; g.gain.value = 0.8;
    conv.connect(lp).connect(g).connect(a.destination);
    reverb = conv; return conv;
  }
  // a buffer of noise shaped by fn(i, sampleRate) → amplitude
  function noiseBuffer(a, secs, fn) {
    const sr = a.sampleRate, len = Math.floor(sr * secs), buf = a.createBuffer(1, len, sr), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * fn(i, sr);
    return buf;
  }
  function play(a, buf, nodes, t) {
    const src = a.createBufferSource(); src.buffer = buf;
    let last = src; nodes.forEach(n => { last.connect(n); last = n; });
    src.start(t); return last;
  }
  function boom() {
    const a = audio(); if (!a) return;
    const t = a.currentTime, sr = a.sampleRate, out = a.createGain(); out.gain.value = 0.4;
    out.connect(a.destination); out.connect(skyReverb(a));
    // the bang: a short, bright pop of noise (light and cheerful, not a heavy blast)
    const lp = a.createBiquadFilter(), bg = a.createGain(); lp.type = 'lowpass'; lp.frequency.value = 4000; lp.Q.value = 0.5; bg.gain.value = 0.8;
    play(a, noiseBuffer(a, 0.5, (i, r) => (i < r * 0.002 ? i / (r * 0.002) : 1) * Math.exp(-i / (r * 0.045))), [lp, bg], t).connect(out);
    // a little low part, so it isn't thin (more makes it heavy)
    const lp2 = a.createBiquadFilter(), lg = a.createGain(); lp2.type = 'lowpass'; lp2.frequency.value = 300; lg.gain.value = 0.25;
    play(a, noiseBuffer(a, 0.5, (i, r) => Math.exp(-i / (r * 0.1))), [lp2, lg], t).connect(out);
    // the crackle: little pops (about 10 ms each) as the sparks burn, denser at first, then dying out
    const cbuf = noiseBuffer(a, 1.5, () => 0), cd = cbuf.getChannelData(0);
    for (let n = 0; n < 55; n++) {
      const when = 0.25 + Math.pow(Math.random(), 1.6) * 1.1, amp = (0.5 + Math.random() * 0.5) * (1 - (when - 0.25) / 1.4);
      const at = Math.floor(sr * when), len = Math.floor(sr * (0.006 + Math.random() * 0.008));
      for (let i = 0; i < len && at + i < cd.length; i++) cd[at + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / (len * 0.3));
    }
    const bp = a.createBiquadFilter(), pg = a.createGain(); bp.type = 'bandpass'; bp.frequency.value = 3600; bp.Q.value = 0.8; pg.gain.value = 0.75;
    play(a, cbuf, [bp, pg], t).connect(out);
  }


  // ---------- text on signs ----------
  function wrapText(ctx, text, maxW, maxLines, size, weight, minSize) {
    let s = size, lines;
    while (true) {
      ctx.font = `${weight} ${s}px ${FONT}`;
      const words = String(text).split(' '); lines = []; let line = '';
      words.forEach(w => { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
      if (line) lines.push(line);
      if ((lines.length <= maxLines && lines.every(l => ctx.measureText(l).width <= maxW)) || s <= minSize) break;
      s -= 3;
    }
    return { lines: lines.slice(0, maxLines), size: s };
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function signPlane(w, h, cw) {
    const c = document.createElement('canvas'); c.width = cw; c.height = Math.round(cw * h / w);
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }));
    return { mesh, c, ctx: c.getContext('2d'), tex };
  }
  // state: 'idle', 'good', 'bad'
  function drawGateSign(s, text, color, state) {
    const { ctx, c } = s, W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    const bg = state === 'good' ? '#46e591' : state === 'bad' ? '#ff7477' : '#ffffff';
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(ctx, 10, 18, W - 20, H - 24, 34); ctx.fill();
    ctx.fillStyle = bg; roundRect(ctx, 10, 8, W - 20, H - 24, 34); ctx.fill();
    ctx.lineWidth = 18; ctx.strokeStyle = color; ctx.stroke();
    ctx.fillStyle = state === 'idle' ? '#1c2030' : '#10231a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const f = wrapText(ctx, text, W - 80, 3, 120, 900, 34), lh = f.size * 1.1, y0 = (H - 16) / 2 + 4 - (f.lines.length - 1) * lh / 2;
    f.lines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + i * lh));
    s.tex.needsUpdate = true;
    return f.size;
  }
  function drawBanner(s, text, kind) {
    const { ctx, c } = s, W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    if (kind === 'finish') {
      const n = 32, sq = W / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#111' : '#fff'; ctx.fillRect(i * sq, j * (H / 2), sq + 1, H / 2 + 1); }
      if (!text) { s.tex.needsUpdate = true; return; }   // the finish line: the checkers say enough
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; roundRect(ctx, W * 0.22, H * 0.1, W * 0.56, H * 0.8, 24); ctx.fill();
      ctx.fillStyle = '#ffd34d';
    } else {
      ctx.fillStyle = '#16a058'; roundRect(ctx, 0, 0, W, H, 30); ctx.fill();
      ctx.lineWidth = 14; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.fillStyle = '#ffffff';
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const f = wrapText(ctx, text, kind === 'finish' ? W * 0.52 : W - 60, 1, H * 0.62, 900, 30);
    ctx.fillText(f.lines[0] || '', W / 2, H / 2 + 4);
    s.tex.needsUpdate = true;
  }

  // ---------- gates, arches, coins, boost pads ----------
  const postMat = KART_LANE_COLORS.map(c => new THREE.MeshLambertMaterial({ color: new THREE.Color(c), emissive: new THREE.Color(c).multiplyScalar(0.25) }));
  const SIGN_W = 2.3, SIGN_H = 1.45, SIGN_CW = 640;   // gate sign: size in metres, canvas width in pixels
  const gatePostGeo = new THREE.CylinderGeometry(0.11, 0.11, 3.5, 10), gateBeamGeo = new THREE.BoxGeometry(2.3, 0.16, 0.16);
  const ballGeo = new THREE.SphereGeometry(0.17, 12, 8);
  function makeGates() {
    const g = new THREE.Group(), gates = [];
    let minFont = 999;
    LANES.forEach((x, i) => {
      const gate = new THREE.Group(); gate.position.x = x; g.add(gate);
      [-1.12, 1.12].forEach(px => {
        const p = new THREE.Mesh(gatePostGeo, postMat[i]); p.position.set(px, 1.75, 0); gate.add(p);
        const b = new THREE.Mesh(ballGeo, postMat[i]); b.position.set(px, 3.55, 0); gate.add(b);
      });
      // the sign hangs in front of the posts (11 cm thick), also when it's enlarged
      const sign = signPlane(SIGN_W, SIGN_H, SIGN_CW); sign.mesh.position.set(0, 2.75, 0.2); sign.mesh.renderOrder = BEHIND; gate.add(sign.mesh);
      const font = drawGateSign(sign, k.answers[i] == null ? '' : k.answers[i], KART_LANE_COLORS[i], 'idle');
      if (k.answers[i] != null) minFont = Math.min(minFont, font);
      // a see-through curtain to burst through
      const curtain = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 2.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(KART_LANE_COLORS[i]), transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
      curtain.position.y = 1.0; curtain.renderOrder = BEHIND; gate.add(curtain);
      gate.visible = k.answers[i] != null;
      gates.push({ gate, sign, curtain });
    });
    return { g, gates, minFont };
  }
  function makeArch(text, kind) {
    const g = new THREE.Group(), half = ROAD_W / 2 + 0.3;
    const mat = new THREE.MeshLambertMaterial({ color: kind === 'finish' ? 0xeeeeee : 0x16a058 });
    [-half, half].forEach(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 3.6, 12), mat); p.position.set(x, 1.8, 0); g.add(p); });
    const banner = signPlane(2 * half, 1.0, 1536); banner.mesh.position.set(0, 3.1, 0); g.add(banner.mesh);
    drawBanner(banner, text, kind);
    return g;
  }
  // ---------- the drones that bring the answers ----------
  const droneBodyGeo = new THREE.SphereGeometry(0.32, 16, 10), rotorGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.02, 18), armGeo = new THREE.BoxGeometry(1.15, 0.05, 0.08);
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x23262f });
  const rotorMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
  const cableMat = new THREE.LineBasicMaterial({ color: 0x23262f });
  let wave = null;   // the drones of the current question
  // a drone in the lane's colour with an answer sign (sf × its normal size) hanging under it on two cables
  function makeDrone(i, text, sf) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(droneBodyGeo, postMat[i]); body.scale.set(1.2, 0.5, 1.2); g.add(body);
    [Math.PI / 4, -Math.PI / 4].forEach(a => { const arm = new THREE.Mesh(armGeo, darkMat); arm.rotation.y = a; g.add(arm); });
    const rotors = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => {
      const r = new THREE.Mesh(rotorGeo, rotorMat); r.position.set(sx * 0.41, 0.07, sz * 0.41); r.renderOrder = BEHIND; g.add(r); return r;
    });
    const sign = signPlane(SIGN_W, SIGN_H, SIGN_CW); drawGateSign(sign, text, KART_LANE_COLORS[i], 'idle');
    sign.mesh.renderOrder = BEHIND; g.add(sign.mesh);
    const cables = new THREE.LineSegments(new THREE.BufferGeometry(), cableMat); g.add(cables);
    const d = { g, sign, rotors, cables, hang: 0 };
    sizeSign(d, sf);
    return d;
  }
  // the sign's size (sc × normal): it hangs 0.5 m under the drone, the cables run to its top corners
  function sizeSign(d, sc) {
    d.sign.mesh.scale.set(sc, sc, 1);
    d.hang = 0.5 + SIGN_H * sc / 2; d.sign.mesh.position.set(0, -d.hang, 0);
    const cx = SIGN_W * sc * 0.42;
    d.cables.geometry.setFromPoints([new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(-cx, -0.5, 0), new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(cx, -0.5, 0)]);
  }
  const tmpW = new THREE.Vector3();
  function updateWave(dt, t) {
    const w = wave; w.t += dt;
    w.drones.forEach((d, i) => {
      if (!d) return;
      d.rotors.forEach(r => { r.rotation.y += dt * 45; });
      if (w.phase === 'arrive') {   // flying in, slowing down
        const e = Math.min(1, w.t / 1.5); d.g.position.lerpVectors(d.from, d.home, 1 - Math.pow(1 - e, 3));
        d.g.rotation.x = -0.25 * (1 - e);
      } else if (w.phase === 'hold') {   // flying along in front of the kart, bobbing a little
        d.g.position.copy(d.home); d.g.position.y -= (1 + Math.sin(t * 2.2 + i * 1.3)) * 0.04;   // bobbing down only
        d.g.rotation.set(0, 0, Math.sin(t * 1.7 + i) * 0.04);
      } else if (!d.dropped) {   // to its gate; the sign shrinks to the gate's size on the way
        const gs = gates && gates.gates[i];
        if (!gs) { d.dropped = true; return; }
        gs.sign.mesh.getWorldPosition(tmpW);
        const e = Math.min(1, w.t / 1.1), ease = e * e * (3 - 2 * e), sc = w.sf + (1 - w.sf) * ease;
        sizeSign(d, sc);
        d.g.position.lerpVectors(d.start, tmpW.clone().setY(tmpW.y + d.hang), ease);
        d.g.rotation.x = -0.3 * Math.sin(e * Math.PI);   // leaning forward while flying
        if (e >= 1) {
          d.dropped = true; gs.sign.mesh.visible = true; d.sign.mesh.visible = false; d.cables.visible = false;
          for (let j = 0; j < 10; j++) particle(partGeo, 0xffffff, tmpW, new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 2), 0.5, 4, true);
        }
      } else {   // empty-handed: up and away
        d.g.position.y += dt * 7; d.g.position.z -= dt * 6; d.g.rotation.x = 0.2;
      }
    });
    // the screen can change while they fly (the browser bar coming or going, turning the phone):
    // check every frame that everything is still in view, and adjust the height (or the size) gently
    if (w.phase === 'arrive' || w.phase === 'hold') {
      let ys = signHeights(w.sf, camBack - w.holdZ);
      if (!ys && w.sf > 1) { w.sf = Math.max(1, w.sf * 0.97); w.drones.forEach(d => d && sizeSign(d, w.sf)); ys = signHeights(w.sf, camBack - w.holdZ); }
      if (ys) w.drones.forEach((d, i) => { if (d) d.home.y += (ys[i] + d.hang - d.home.y) * Math.min(1, dt * 6); });
    }
    if (w.phase === 'arrive' && w.t >= 1.5) { w.phase = 'hold'; w.reading = true; }
    if (w.phase === 'hold') { w.holdLeft -= dt; if (w.holdLeft <= 0) deliver(); }
    if (w.phase === 'deliver' && w.drones.every(d => !d || d.dropped)) { w.phase = 'away'; w.t = 0; }
    if (w.phase === 'away' && w.t > 2.5) clearWave();
  }
  function clearWave() {
    if (!wave) return;
    wave.drones.forEach(d => { if (!d) return; scene.remove(d.g); d.sign.mesh.material.map.dispose(); d.sign.mesh.material.dispose(); d.cables.geometry.dispose(); });
    wave = null;
  }
  // the start: a gantry with lights that go red, red, red… green
  let gantry = null;
  function makeGantry() {
    const g = new THREE.Group(), half = ROAD_W / 2 + 0.3, dark = new THREE.MeshLambertMaterial({ color: 0x23262f });
    // high enough that the camera passes under it
    [-half, half].forEach(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.0, 0.3), dark); p.position.set(x, 2.5, 0); g.add(p); });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2 * half, 0.7, 0.35), dark); beam.position.y = 4.65; g.add(beam);
    g.userData.lights = [-1.5, -0.5, 0.5, 1.5].map(x => {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.26, 20), new THREE.MeshBasicMaterial({ color: 0x3a1010, fog: false }));
      l.position.set(x * 1.1, 4.65, 0.19); g.add(l); return l;
    });
    return g;
  }
  const coinGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.08, 22);
  const coinMat = new THREE.MeshPhongMaterial({ color: 0xffc928, emissive: 0x6a4a00, shininess: 120, specular: 0xffffff });
  const coinEdgeGeo = new THREE.TorusGeometry(0.38, 0.035, 6, 22);
  function makeCoin() {
    const c = new THREE.Group();
    const face = new THREE.Mesh(coinGeo, coinMat); face.rotation.x = Math.PI / 2; c.add(face);
    c.add(new THREE.Mesh(coinEdgeGeo, coinMat));
    c.position.y = 0.75; return c;
  }
  const padTex = canvasTex(128, 192, (x, w, h) => {
    x.fillStyle = 'rgba(30,220,255,0.9)'; roundRect(x, 4, 4, w - 8, h - 8, 16); x.fill();
    x.strokeStyle = '#ffffff'; x.lineWidth = 12; x.lineJoin = 'round';
    [0, 1, 2].forEach(i => { const y = 40 + i * 50; x.beginPath(); x.moveTo(26, y + 30); x.lineTo(w / 2, y); x.lineTo(w - 26, y + 30); x.stroke(); });
  });
  function makePad() {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.1), new THREE.MeshBasicMaterial({ map: padTex, transparent: true, depthWrite: false }));
    p.rotation.x = -Math.PI / 2; p.position.y = 0.025; p.renderOrder = BEHIND; return p;
  }

  // ---------- race state ----------
  const SPAWN_Z = 70;   // coins and boost pads appear this far ahead
  let camBack = 8;      // how far the camera is behind the kart (set by frame())
  let speed = 0, x = 0, distAcc = 0, boost = 0, spin = 0, spinSlow = 0, readLeft = 0, coinTimer = 0, gates = null;
  let push = 0;   // how hard the engine works (for its sound)
  let laneOf = [0, 1, 2];
  let countdown = -1, countStep = 0, finishLeft = -1, lean = 0, laneChange = 0, timeSinceGate = 0;
  const target = () => KART.speed * (1 + KART.streakSpeed * Math.min(6, k.streak));

  k.start = function (onGo) {
    k.stop(true);
    k.state = 'countdown'; k.lane = 1; x = 0; speed = 0; boost = 0; spin = 0; spinSlow = 0; k.coins = 0; k.streak = 0; slow = 1;
    kart.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
    gantry = addMoving(makeGantry(), 'gantry'); gantry.obj.position.z = -14;
    countdown = 0; countStep = 0; k.onGo = onGo;
    engineOn(); engineTune(0, 0, 0);
  };
  k.stop = function (quiet) {
    moving.slice().forEach(removeMoving); gates = null; gantry = null; clearWave();
    parts.slice().forEach(p => { scene.remove(p.m); p.m.material.dispose(); }); parts.length = 0;
    popups.forEach(p => scene.remove(p.s.mesh)); popups.length = 0;
    k.state = 'idle'; countdown = -1; finishLeft = -1;
    k.viewShift = 0; camera.clearViewOffset();
    if (podium) { scene.remove(podium.g); podium = null; }
    kart.rotation.set(0, 0, 0);
    engineOff();
  };
  // on a streak she's warmed up: a little less reading time
  const streakFactor = () => 1 - KART.streakRead * Math.min(6, k.streak);
  // a new question; the gates come after the reading time (or sooner with go()).
  // question: its text, for the reading time; think: extra seconds (a sum to work out)
  k.ask = function (answers, correct, question, think) {
    k.answers = answers.slice(0, 3); k.correct = correct;
    // laneOf[lane] = which answer is in that lane; onGate reports that answer's index, not the lane
    laneOf = k.answers.map((_, i) => i);
    // only 2 answers: use the outer lanes
    if (k.answers.length === 2) { k.answers = [k.answers[0], null, k.answers[1]]; k.correct = correct === 1 ? 2 : correct; laneOf = [0, null, 1]; }
    k.state = 'cruise';
    const [min, per, max] = KART.readSecs;
    readLeft = Math.min(max, min + per * String(question || '').length) * streakFactor() + (think ? KART.thinkSecs : 0);
  };
  // she's ready: the gates appear far ahead
  k.go = function () {
    // the drones are waiting: she has read them, they may bring the signs now
    if (k.state === 'gates' && wave && wave.phase === 'hold') { deliver(); return true; }
    if (k.state !== 'cruise') return false;
    k.state = 'gates';
    gates = null; clearWave();   // the last question's gates (passed) and drones (flying off) are done
    // the smallest letters on the signs (drawGateSign returns the font size it used)
    const probe = signPlane(SIGN_W, SIGN_H, SIGN_CW); let minFont = 999;
    k.answers.forEach((a, i) => { if (a != null) minFont = Math.min(minFont, drawGateSign(probe, a, KART_LANE_COLORS[i], 'idle')); });
    probe.mesh.material.map.dispose(); probe.mesh.material.dispose();
    // how far from the camera they're readable on this screen; too close (a phone): bigger signs
    const tanW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect, screenW = opt.viewWidth ? opt.viewWidth() : innerWidth;
    const readDistAt = sf => minFont * SIGN_W * sf / SIGN_CW * screenW / (2 * tanW * KART.letterPx);
    let sf = Math.min(KART.maxSign, Math.max(1, (camBack + KART.readAhead) / readDistAt(1)));
    let readZ, holdZ, ys;
    // Everything must be in view, drones included: the highest point on screen at the drones' distance
    // depends on this screen. Big signs overlap side by side, so the middle one hangs higher; when that
    // doesn't fit, the signs get a bit smaller (and the drones fly a bit closer).
    for (let tries = 0; tries < 4; tries++) {
      readZ = Math.min(-4, camBack - readDistAt(sf));
      holdZ = Math.max(-KART.holdMax, readZ);
      ys = signHeights(sf, camBack - holdZ);
      if (ys) break;
      sf = Math.max(1, sf * 0.85);
    }
    if (!ys) ys = [2.75, 2.75, 2.75];
    const [rmin, rper, rmax] = KART.gateReadSecs;
    const readTime = Math.min(rmax, rmin + rper * k.answers.filter(a => a != null).join('').length) * streakFactor();
    // the drones come from high up and far away; with big signs the middle one flies higher, so they don't overlap
    const drones = k.answers.map((a, i) => {
      if (a == null) return null;
      const d = makeDrone(i, a, sf), signY = ys[i];
      d.home = new THREE.Vector3(LANES[i], signY + d.hang, holdZ);
      d.from = new THREE.Vector3(LANES[i] * 1.8, signY + d.hang + 9, holdZ - 45);
      d.g.position.copy(d.from); scene.add(d.g); return d;
    });
    wave = { drones, sf, phase: 'arrive', t: 0, holdZ, readZ, readTime, holdLeft: readTime, reading: false };
    whoosh(1.3, 300, 900, 0.05);   // the drones buzzing in
    tone(660, 0, 0.12, 'triangle', 0.12); tone(990, 0.08, 0.16, 'triangle', 0.12);
    if (k.onGates) k.onGates();
    return true;
  };
  // the height of the middle of each sign (left, middle, right) for signs sf × normal size, dist metres from
  // the camera; null when they don't fit on the screen (then the signs must get smaller)
  function signHeights(sf, dist) {
    // the highest point in view at that distance, keeping 15 % of the screen free at the top (rounded corners,
    // curved screen edges)
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const h = SIGN_H * sf, top = camera.position.y + Math.tan(camera.rotation.x + Math.atan(0.7 * tanHalf)) * dist;
    const maxTop = top - 0.85;   // room above the highest sign for its drone
    const floor = 1.6;           // the lowest sign stays above the kart's height
    if (sf <= 1.02) {   // side by side, at the gates' height when that fits
      const y = Math.min(2.75, maxTop - h / 2);
      return y - h / 2 >= floor - 0.6 ? [y, y, y] : null;
    }
    const mid = Math.min(2.75 + h * 1.2, maxTop - h / 2), side = mid - h * 1.04;   // the middle one a sign higher
    return side - h / 2 >= floor ? [side, mid, side] : null;
  }
  // after the reading time: the gates appear ahead (without signs) and the drones bring the signs there
  function deliver() {
    wave.phase = 'deliver'; wave.t = 0;
    const gg = makeGates(); gg.gates.forEach(g => { g.sign.mesh.visible = false; });
    gates = addMoving(gg.g, 'gates', { gates: gg.gates }); gg.g.position.z = -KART.gateDistance;
    moving.filter(m => (m.kind === 'coin' || m.kind === 'pad') && m.obj.position.z < -KART.gateDistance + 6).forEach(removeMoving);
    wave.drones.forEach(d => { if (d) d.start = d.g.position.clone(); });
    whoosh(1.0, 600, 1500, 0.04);
  }
  // the lane in screen order (0 = left); her own steering
  k.toLane = function (i) {
    i = Math.max(0, Math.min(2, i));
    if (i === k.lane || k.state === 'idle' || k.state === 'countdown' || spin > 0) return;
    laneChange = Math.sign(i - k.lane); k.lane = i;
    skid(0.32, 0.07, 1300 + Math.random() * 200, 1100);
    // sparks from the back wheels
    for (let j = 0; j < 8; j++) particle(partGeo, 0xffd27a, new THREE.Vector3(x - laneChange * 0.7, 0.15, 0.8), new THREE.Vector3(-laneChange * (1 + Math.random() * 2), 1 + Math.random() * 2, 2 + Math.random() * 2), 0.4, 8, true);
  };
  k.left = () => k.toLane(k.lane - 1);
  k.right = () => k.toLane(k.lane + 1);
  // a tap or click: drive to the lane under the pointer (ndc: -1 … 1)
  const rc = new THREE.Raycaster(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  k.pointer = function (ndc) {
    // a sign (on a gate or under a drone) first, then the road
    rc.setFromCamera(ndc, camera);
    const signs = gates ? gates.gates.map(g => g.sign.mesh) : wave ? wave.drones.map(d => d && d.sign.mesh) : [];
    const hit = rc.intersectObjects(signs.filter(m => m && m.visible), false)[0];
    if (hit) { k.toLane(signs.indexOf(hit.object)); return; }
    rc.setFromCamera(ndc, camera);
    if (rc.ray.intersectPlane(groundPlane, hitP) && hitP.z < 2) {
      const lx = hitP.x * Math.min(1, 12 / Math.max(1, -hitP.z + 6));   // far away the lanes are close together: be forgiving
      k.toLane(lx < -LANE / 2 ? 0 : lx > LANE / 2 ? 2 : 1);
    } else k.toLane(ndc.x < -0.33 ? 0 : ndc.x > 0.33 ? 2 : 1);
  };
  k.setStreak = function (n) { k.streak = n; };
  // in-game feedback above the kart instead of text on the panel:
  // k.popup('+12') = golden points that float up;
  // k.mistake(picked, right) = her own answer on a red sign, crossed out, that flips over to the right
  // answer on a white "remember this" sign (not green: green is for a right answer)
  const popups = [];
  function popupBase(w, h) {
    const s = signPlane(w, h, 768);
    s.mesh.material.depthTest = false; s.mesh.renderOrder = POPUP;   // over the kart and the road, under the panel
    scene.add(s.mesh); return s;
  }
  k.popup = function (text) {
    const s = popupBase(1.6, 0.7), { ctx, c } = s, W = c.width, H = c.height;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const f = wrapText(ctx, text, W - 40, 1, 230, 900, 40);
    ctx.lineWidth = 22; ctx.strokeStyle = '#7a4a00'; ctx.lineJoin = 'round'; ctx.strokeText(f.lines[0], W / 2, H / 2);
    ctx.fillStyle = '#ffd34d'; ctx.fillText(f.lines[0], W / 2, H / 2);
    s.tex.needsUpdate = true;
    popups.push({ s, kind: 'points', t: 0, life: 1.1 });
  };
  function drawMistakeSign(s, text, wrong) {
    const { ctx, c } = s, W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; roundRect(ctx, 8, 16, W - 16, H - 20, 40); ctx.fill();
    ctx.fillStyle = wrong ? '#e8454b' : '#ffffff'; roundRect(ctx, 8, 6, W - 16, H - 20, 40); ctx.fill();
    ctx.lineWidth = 14; ctx.strokeStyle = wrong ? '#ffffff' : '#ffc928'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = wrong ? '#ffffff' : '#1c2030';
    const f = wrapText(ctx, wrong ? text : '💡 ' + text, W - 80, 1, 130, 900, 30), line = f.lines[0] || '', y = (H - 14) / 2 + 4;
    ctx.fillText(line, W / 2, y);
    if (wrong) {   // crossed out
      const tw = Math.min(W - 80, ctx.measureText(line).width + 30);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(W / 2 - tw / 2, y + 6); ctx.lineTo(W / 2 + tw / 2, y - 4); ctx.stroke();
    }
    s.tex.needsUpdate = true;
  }
  k.mistake = function (picked, right) {
    const s = popupBase(2.6, 0.8);
    drawMistakeSign(s, picked, true);
    popups.push({ s, kind: 'mistake', right, flipped: false, t: 0, life: 2.5 });   // gone before the next question (2.6 s)
  };
  const FLIP_AT = 0.9;   // seconds the crossed-out answer shows before the sign flips
  function updatePopups(dt) {
    for (let i = popups.length - 1; i >= 0; i--) {
      const p = popups[i], m = p.s.mesh; p.t += dt;
      const e = p.t / p.life;
      if (p.kind === 'mistake') {   // pops up and bobs above the kart, flips over, fades at the end
        const pop = Math.min(1, p.t / 0.25), flip = Math.abs(p.t - FLIP_AT) / 0.15;
        if (!p.flipped && p.t >= FLIP_AT) { p.flipped = true; drawMistakeSign(p.s, p.right, false); }
        m.position.set(x, 1.95 + Math.sin(p.t * 4) * 0.05, 0.2);
        const sc = 0.6 + 0.4 * pop; m.scale.set(sc, sc * Math.min(1, flip), 1);
        m.material.opacity = e > 0.88 ? (1 - e) / 0.12 : 1;
      } else {                      // floats up and fades
        m.position.set(x, 1.7 + e * 1.0, 0.3); m.scale.setScalar(0.8 + 0.4 * Math.min(1, p.t / 0.15));
        m.material.opacity = 1 - Math.max(0, e - 0.5) * 2;
      }
      if (p.t >= p.life) { scene.remove(m); m.material.map.dispose(); m.material.dispose(); popups.splice(i, 1); }
    }
  }
  // an arch with text (e.g. a finished sum) that drives past
  k.checkpoint = function (text) { const a = addMoving(makeArch(text, 'check'), 'arch'); a.obj.position.z = -45; };
  // ---------- the podium after the finish ----------
  // place 1, 2 or 3 (like the stars): her kart jumps onto a round podium, a gold, silver or bronze trophy
  // spins above it, and a banner shows the stars
  const PODIUM_Z = -9, PODIUM_H = 1.0;
  let podium = null;
  function makeTrophy(color) {
    const g = new THREE.Group(), mat = new THREE.MeshPhongMaterial({ color, shininess: 120, specular: 0xffffff, emissive: new THREE.Color(color).multiplyScalar(0.15) });
    // the cup: a turned profile, two handles, a stem and a base
    const prof = [[0, 0], [0.42, 0.02], [0.5, 0.25], [0.48, 0.55], [0.4, 0.75], [0.25, 0.9], [0.09, 1.0], [0.09, 1.3], [0.3, 1.36], [0.32, 1.42], [0, 1.42]]
      .map(([px, py]) => new THREE.Vector2(px, 1.42 - py));
    const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), mat); cup.material.side = THREE.DoubleSide; g.add(cup);
    [-1, 1].forEach(sx => { const h = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 20, Math.PI * 1.2), mat); h.position.set(sx * 0.48, 1.05, 0); h.rotation.z = sx > 0 ? -Math.PI * 0.6 : Math.PI * 1.6; g.add(h); });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 0.75), new THREE.MeshPhongMaterial({ color: 0x3a2a1a, shininess: 30 })); base.position.y = -0.09; g.add(base);
    return g;
  }
  function drawStars(s, n) {
    const { ctx, c } = s, W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(8,16,40,0.75)'; roundRect(ctx, 0, 0, W, H, H / 2); ctx.fill();
    [-1, 0, 1].forEach((i, k) => {
      const cx = W / 2 + i * H * 1.05, cy = H / 2 + 4, r = H * 0.4;
      ctx.beginPath();
      for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, rad = j % 2 ? r * 0.45 : r; ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
      ctx.closePath(); ctx.fillStyle = k < n ? '#ffd34d' : 'rgba(255,255,255,0.15)'; ctx.fill();
      ctx.lineWidth = 8; ctx.strokeStyle = k < n ? '#fff1b8' : 'rgba(255,255,255,0.4)'; ctx.stroke();
    });
    s.tex.needsUpdate = true;
  }
  k.podium = function (place) {
    moving.slice().forEach(removeMoving); gates = null; clearWave();
    k.state = 'podium'; engineOff();
    const g = new THREE.Group(); g.position.z = PODIUM_Z; scene.add(g);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.1, PODIUM_H, 40), new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 60 }));
    stand.position.y = PODIUM_H / 2; g.add(stand);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.08, 8, 48), new THREE.MeshPhongMaterial({ color: 0xffcf40, shininess: 100 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = PODIUM_H; g.add(rim);
    const colour = place === 1 ? 0xffcf40 : place === 2 ? 0xd8e0ea : 0xd08a4a;
    const trophy = makeTrophy(colour); trophy.position.set(0, 3.0, 0); trophy.scale.setScalar(0.9); g.add(trophy);
    const stars = signPlane(3.4, 1.0, 1024); drawStars(stars, 4 - place); stars.mesh.position.set(0, 5.0, 0); g.add(stars.mesh);
    podium = { g, trophy, rockets: [], t: 0, from: kart.position.clone(), to: new THREE.Vector3(0, PODIUM_H, PODIUM_Z), fw: 0, cam: 0 };
    body.rotation.set(0, 0, 0); body.position.set(0, 0, 0);
    k.flames.forEach(f => f.scale.setScalar(0.01));
    for (let j = 0; j < 3; j++) setTimeout(() => { if (podium) confetti(new THREE.Vector3(0, 3.5, PODIUM_Z), 60); }, 1300 + j * 250);
  };
  function updatePodium(dt, t) {
    const p = podium; p.t += dt; p.cam += dt;
    // her kart drives up and jumps onto the step (1.4 s), turning to face the camera
    const e = Math.min(1, p.t / 1.4), ease = e * e * (3 - 2 * e);
    kart.position.lerpVectors(p.from, p.to, ease);
    kart.position.y = p.to.y * ease + Math.sin(e * Math.PI) * 1.6;
    kart.rotation.y = Math.PI * ease;
    if (e >= 1) body.position.y = Math.abs(Math.sin(p.t * 4)) * 0.12;   // bouncing with joy
    p.trophy.rotation.y += dt * 1.5; p.trophy.position.y = 3.0 + Math.sin(p.t * 2) * 0.1;
    p.trophy.scale.setScalar(0.9 * Math.min(1, Math.max(0.01, (p.t - 1.2) / 0.4)));   // appears once she's up there
    // fireworks: every second or so a rocket goes up with a whistle and a trail of sparks, then bursts
    p.fw -= dt;
    if (p.fw <= 0 && p.t > 1) {
      p.fw = 0.8 + Math.random() * 0.7;
      const at = new THREE.Vector3((Math.random() - 0.5) * 18, 6 + Math.random() * 3, PODIUM_Z - 9 - Math.random() * 6);
      const up = 0.9 + Math.random() * 0.3;
      p.rockets.push({ from: new THREE.Vector3(at.x * 0.7, 0, at.z), at, t: 0, up });
      whistle(up);
    }
    for (let i = p.rockets.length - 1; i >= 0; i--) {
      const r = p.rockets[i]; r.t += dt;
      const e = Math.min(1, r.t / r.up), pos = new THREE.Vector3().lerpVectors(r.from, r.at, 1 - (1 - e) * (1 - e));   // slows down near the top
      particle(sparkGeo, 0xffe2a0, pos, new THREE.Vector3((Math.random() - 0.5) * 0.4, -0.5, (Math.random() - 0.5) * 0.4), 0.4, 2, true);
      if (e >= 1) {
        const c = [0xff4a4a, 0xffd34d, 0x4dff88, 0x5aa0ff, 0xff7be0][Math.floor(Math.random() * 5)];
        for (let j = 0; j < 60; j++) { const a = Math.random() * 6.283, b = Math.random() * 3.14, v = 5 + Math.random() * 2.5; particle(burstGeo, c, r.at, new THREE.Vector3(Math.cos(a) * Math.sin(b) * v, Math.cos(b) * v, Math.sin(a) * Math.sin(b) * v), 1.3, 3, true); }
        boom();
        p.rockets.splice(i, 1);
      }
    }
    updateParticles(dt, 0); updatePopups(dt);
    if (weather) weather(dt, t);
  }
  // the camera slowly swings around the podium
  function framePodium() {
    camera.clearViewOffset(); k.viewShift = 0;
    if (Math.abs(camera.fov - 50) > 0.01) camera.fov += (50 - camera.fov) * 0.1;
    const a = -0.4 + Math.sin(podium.cam * 0.3) * 0.45, r = 10 / Math.min(1, Math.max(0.55, camera.aspect));
    camera.position.set(Math.sin(a) * r, 3.4, PODIUM_Z + Math.cos(a) * r);
    camera.rotation.order = 'YXZ'; camera.lookAt(0, 2.6, PODIUM_Z);
    camera.updateProjectionMatrix();
  }
  k.finish = function (onFinish) {
    k.state = 'finish'; k.onFinish = onFinish;
    const a = addMoving(makeArch('', 'finish'), 'finish'); a.obj.position.z = -40;
    // nothing to collect after the finish line
    moving.filter(m => (m.kind === 'coin' || m.kind === 'pad') && m.obj.position.z < -40 + 4).forEach(removeMoving);
  };
  // where the gates are and from where they're readable (null when there are none)
  k.gateInfo = () => (wave || gates) && { phase: wave ? wave.phase : 'gates', z: gates ? gates.obj.position.z : null, readZ: wave && wave.readZ, holdZ: wave && wave.holdZ, holdLeft: wave && wave.holdLeft, reading: !!(wave && wave.reading) };
  // seconds the gates still need (null when there are none), for the panel
  k.readLeft = () => k.state === 'cruise' ? readLeft : null;

  function passGates(m) {
    const lane = LANES.reduce((best, lx, i) => Math.abs(x - lx) < Math.abs(x - LANES[best]) ? i : best, 0);
    const pick = k.answers[lane] == null ? (lane === 1 ? (x < 0 ? 0 : 2) : lane) : lane;   // no gate in that lane: the nearest one
    const ok = pick === k.correct, g = m.gates[pick];
    drawGateSign(g.sign, k.answers[pick], KART_LANE_COLORS[pick], ok ? 'good' : 'bad');
    if (!ok && m.gates[k.correct]) drawGateSign(m.gates[k.correct].sign, k.answers[k.correct], KART_LANE_COLORS[k.correct], 'good');
    g.curtain.visible = false;
    const p = new THREE.Vector3(LANES[pick], 1.2, -0.5);
    if (ok) {
      confetti(p, 40); boost = 1.3;
      whoosh(0.6, 400, 3000, 0.16);
    } else {
      for (let i = 0; i < 8; i++) particle(puffGeo, 0xffffff, p, new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 2, -Math.random() * 2), 0.6, 2);
      spin = 1; spinSlow = 1; boost = 0;
      skid(1.0, 0.12, 1500, 900); tone(95, 0, 0.25, 'sine', 0.25);   // a long squeal and a bump
    }
    k.state = 'after'; timeSinceGate = 0; readLeft = 0;
    if (k.onGate) k.onGate(laneOf[pick], ok);
  }

  // ---------- every frame ----------
  k.update = function (dt, t) {
    if (k.state === 'idle') return;
    if (k.state === 'podium') { updatePodium(dt, t); return; }
    // the start lights: one red light per 0.7 s, then all green
    if (k.state === 'countdown') {
      countdown += dt;
      const lights = gantry && gantry.obj.userData.lights;
      const n = Math.floor(countdown / 0.7);
      if (n > countStep && n <= 4) {
        countStep = n;
        if (n < 4) { if (lights) lights[n - 1].material.color.set(0xff2a2a); tone(520, 0, 0.25, 'square', 0.08); }
        else {
          if (lights) lights.forEach(l => l.material.color.set(0x3dff7a)); tone(1040, 0, 0.5, 'square', 0.09);
          k.state = 'start'; if (k.onGo) k.onGo();
        }
      }
    }
    // speed: towards the target, faster during a boost, slow after a spin
    if (k.state !== 'countdown') {
      if (k.state === 'start') k.state = 'run';
      let want = target();
      if (k.state === 'done') want = 0;
      if (boost > 0) { boost -= dt; want *= 1.55; }
      if (spinSlow > 0) { spinSlow = Math.max(0, spinSlow - dt / 2.2); want *= 1 - 0.7 * spinSlow; }
      speed += (want - speed) * Math.min(1, dt * (k.state === 'done' ? 1.2 : 2.2));
      push = Math.min(1, Math.max(0, (want - speed) / Math.max(1, want) * 4) + (boost > 0 ? 0.7 : 0));
    }
    // the drones fly along while she reads (no slow motion needed: they wait for her)
    if (wave) updateWave(dt, t);
    const d = speed * dt;
    distAcc += d;

    // the road, ground, posts and decoration go past
    roadTex.offset.y = (roadTex.offset.y + d / ROAD_TILE) % 1;
    groundTex.offset.y = (groundTex.offset.y + d / GROUND_TILE) % 1;
    posts.forEach(p => { p.position.z += d; if (p.position.z > 8) p.position.z -= posts.length * 5; });
    decor.forEach(o => { o.position.z += d; if (o.position.z > DECOR_NEAR) placeDecor(o, o.position.z - (DECOR_NEAR - DECOR_FAR)); });
    if (weather) weather(dt, t);

    // coins and boost pads while cruising
    if (k.state === 'cruise' || k.state === 'run' || k.state === 'after') {
      coinTimer -= dt;
      if (coinTimer <= 0) {
        coinTimer = 1.8 + Math.random() * 1.4;
        const lane = Math.floor(Math.random() * 3);
        if (Math.random() < 0.22) { const p = addMoving(makePad(), 'pad', { lane }); p.obj.position.set(LANES[lane], 0.025, -SPAWN_Z); }
        else for (let j = 0; j < 5; j++) { const c = addMoving(makeCoin(), 'coin', { lane }); c.obj.position.set(LANES[lane], 0.75, -SPAWN_Z - j * 2.4); }
      }
    }
    // the reading time runs out: the gates come anyway
    if (k.state === 'cruise') { readLeft -= dt; if (readLeft <= 0) k.go(); }
    if (k.state === 'after') timeSinceGate += dt;

    // steering: slide to the lane, lean into the turn
    const tx = LANES[k.lane], before = x;
    // sideways as fast as it goes forward (relative to normal): during a boost or a streak a lane change
    // is just as sharp, instead of a long, flat slide that looks as if steering doesn't work
    x += (tx - x) * Math.min(1, dt * 7 * Math.max(1, speed / KART.speed));
    const vx = (x - before) / Math.max(dt, 1e-4);
    lean += (Math.max(-0.8, Math.min(0.8, -vx * 0.06)) - lean) * Math.min(1, dt * 10);   // capped: a fast lane change mustn't tip it over
    kart.position.x = x;
    body.rotation.z = -lean * 0.5;
    if (spin > 0) {
      spin = Math.max(0, spin - dt / 0.95);
      const e = 1 - spin;
      body.rotation.y = (1 - Math.pow(1 - e, 3)) * Math.PI * 2;
      body.position.y = Math.sin(e * Math.PI) * 0.35;
    } else { body.rotation.y = lean * 1.2; body.position.y = Math.abs(Math.sin(distAcc * 1.7)) * 0.03; }
    k.wheels.forEach(w => { w.rotation.x -= d / w.userData.r; });
    // nitro flames: small at speed, big with a streak and during a boost
    const nitro = (k.state === 'countdown' || k.state === 'done') ? 0.01 : Math.min(1.6, 0.35 + k.streak * 0.18 + (boost > 0 ? 0.9 : 0));
    k.flames.forEach((f, i) => { const fl = nitro * (0.85 + 0.3 * Math.sin(t * 40 + i * 2)); f.scale.set(Math.max(0.01, nitro), Math.max(0.01, nitro), Math.max(0.01, fl)); });
    if (k.state !== 'countdown' && k.state !== 'done' && Math.random() < dt * 8)
      k.pipes.forEach(p => particle(smokeGeo, 0xbfc6d6, new THREE.Vector3(x + p.position.x, 0.42, 1.3), new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.3 + Math.random() * 0.3, 0.6), 0.4, -0.3));
    engineTune(speed / KART.speed, push, t);

    // everything on the road comes closer
    for (let i = moving.length - 1; i >= 0; i--) {
      const m = moving[i], o = m.obj; o.position.z += d;
      if (m.kind === 'coin') {
        o.rotation.y += dt * 4;
        if (!m.taken && Math.abs(o.position.z) < 0.9 && Math.abs(o.position.x - x) < 1.0) {
          m.taken = true; k.coins++; o.visible = false;
          tone(1320, 0, 0.08, 'square', 0.05); tone(1760, 0.06, 0.14, 'square', 0.05);
          for (let j = 0; j < 6; j++) particle(partGeo, 0xffe27a, o.position, new THREE.Vector3((Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 2), 0.5, 6, true);
          if (k.onCoin) k.onCoin(k.coins);
        }
      }
      if (m.kind === 'pad' && !m.taken && Math.abs(o.position.z) < 1.0 && Math.abs(o.position.x - x) < 1.0) {
        m.taken = true; boost = Math.max(boost, 1.0); whoosh(0.5, 500, 2600, 0.14);
      }
      if (m.kind === 'gates' && !m.passed && o.position.z >= -0.6) { m.passed = true; passGates(m); }
      if (m.kind === 'gates' && o.position.z > -2.5) m.gates.forEach(g => { g.sign.mesh.material.opacity = Math.max(0, Math.min(1, 1 - (o.position.z + 2.5) / 4)); });
      if (m.kind === 'finish' && !m.passed && o.position.z >= -0.6) {
        m.passed = true; k.state = 'done';
        for (let j = 0; j < 4; j++) setTimeout(() => confetti(new THREE.Vector3((Math.random() - 0.5) * 6, 2.5, -3), 50), j * 220);
        finishLeft = 2.2;
      }
      if (o.position.z > 14) removeMoving(m);
    }
    if (finishLeft > 0) { finishLeft -= dt; if (finishLeft <= 0 && k.onFinish) { const f = k.onFinish; k.onFinish = null; f(); } }
    updateParticles(dt, d);
    updatePopups(dt);

    // speed lines during a boost
    // speed lines: a few with a streak (more and faster the longer it is), lots during a boost
    const racing = k.state !== 'countdown' && k.state !== 'done';
    const streakLines = racing ? Math.min(6, k.streak) / 6 : 0, boostLines = boost > 0 ? Math.min(1, boost) : 0;
    const lineOn = Math.max(streakLines * 0.4, boostLines * 0.55), shown = Math.round(lines.length * Math.max(streakLines, boostLines));
    lineMat.opacity += (lineOn - lineMat.opacity) * Math.min(1, dt * 6);
    lines.forEach((l, i) => {
      l.visible = i < shown;
      l.position.z += d * 3 + dt * (20 + 25 * Math.max(streakLines, boostLines));
      if (l.position.z > camera.position.z) resetLine(l);
    });
  };

  // ---------- the camera: behind and above the kart, the far gates just under the panel ----------
  // hudBottom: where the panel at the top ends, in screen units (-1 bottom … 1 top);
  // leftFrac: the part of the screen width a panel on the left covers (the road is centred in the rest)
  k.viewShift = 0;
  k.frame = function (hudBottom, leftFrac) {
    if (k.state === 'podium') { framePodium(); return; }
    const free = Math.max(0.3, 1 - (leftFrac || 0));
    // on a wide screen don't look too wide: the road (and the signs) would get small
    const baseTan = Math.min(Math.tan(THREE.MathUtils.degToRad(30)), 0.75 / (camera.aspect * free));
    // wider with a streak (it feels faster) and briefly during a boost
    const fov = 2 * THREE.MathUtils.radToDeg(Math.atan(baseTan)) + KART.streakView * Math.min(6, k.streak) + (boost > 0 ? Math.min(1, boost) * 7 : 0);
    if (Math.abs(camera.fov - fov) > 0.01) camera.fov += (fov - camera.fov) * 0.15;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), tanW = tanHalf * camera.aspect * free;
    // the whole road must fit 14 m ahead of the kart; on a narrow view that brings the camera closer,
    // so the gate signs are bigger. The camera follows the kart sideways more then.
    const back = Math.max(6, Math.min(8, (ROAD_W / 2 + 0.6) / tanW - 14));
    camBack = back;
    const follow = Math.min(0.9, Math.max(0.55, 0.55 + (1 - camera.aspect * free) * 0.6));
    // two things must be in view: the top of a gate sign far away (y 3.5 m, 32 m ahead) just under the
    // panel, and the back of the kart just above the bottom edge. The height that makes both fit
    // (the higher the camera, the more it looks over the kart at the gates):
    const FAR = 32, top = Math.atan((Math.min(0.9, hudBottom) - 0.04) * tanHalf), bottom = Math.atan(-0.9 * tanHalf);
    const span = hh => Math.atan2(3.5 - hh, back + FAR) - Math.atan2(-hh, back - 1.4);
    let lo = 0.8, hi = 12;
    for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (span(mid) < top - bottom) lo = mid; else hi = mid; }
    const h = (lo + hi) / 2;
    const shake = spin > 0 ? Math.sin(spin * 60) * 0.06 * spin : 0;
    camera.position.set(x * follow + shake, h, back);
    const pitch = Math.atan2(3.5 - h, back + FAR) - top;
    camera.rotation.set(pitch, 0, 0, 'YXZ');
    camera.rotation.y = -x * 0.012;
    // a panel on the left: shift the picture so the road is in the middle of the free part
    k.viewShift = (1 - free) / 2;
    if (k.viewShift > 0) { const fw = 1000 * camera.aspect; camera.setViewOffset(fw, 1000, -k.viewShift * fw, 0, fw, 1000); }
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  };

  return k;
}
