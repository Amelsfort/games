/* =====================================================================
   THEMES for the home page and all games.

   - The default theme (DEFAULT_THEME) is in settings.js.
     'auto' picks by date: a theme with a `period` is active during that
     period, otherwise the first theme in the list.
   - On the home page anyone can pick a theme; it's remembered (localStorage
     key 'theme'). A link with ?theme=halloween always wins.
   - Adding a theme: copy a block in THEMES and adjust it.
   ===================================================================== */
const THEMES = {

  winter: {
    name: 'Winter', icon: '❄️',
    period: null,
    // texts the games and home screen show
    words: {
      heading: 'Kies een spel ❄️',
      monsters: 'Sneeuwmonsters', monster: 'sneeuwmonster', monsterIcon: '⛄',
      ball: 'sneeuwbal', balls: 'sneeuwballen',
      caught: 'Oei, gepakt! ⛄', tooFast: 'De sneeuwmonsters waren te snel.'
    },
    // CSS variables for the HTML around the games
    vars: {
      '--bg': '#060f26', '--bg2': '#102657', '--fg': '#f3f7ff', '--muted': '#b8c7ea',
      '--accent': '#ffcf40', '--accent-ink': '#3a2200', '--accent-shadow': '#b77900',
      '--card': 'rgba(255, 255, 255, 0.08)', '--card-edge': 'rgba(255, 255, 255, 0.16)',
      '--chip': 'rgba(4, 12, 34, 0.82)',
      '--glow1': 'rgba(80, 255, 190, 0.18)', '--glow2': 'rgba(150, 120, 255, 0.18)'
    },
    // colors for the 3D game panels, buttons and effects
    ui: {
      panel: 'rgba(8,20,52,0.9)', edge: 'rgba(160,200,255,0.6)', line: 'rgba(160,200,255,0.3)',
      accent: '#ffcf40', accentLight: '#fff1b8', text: '#dfe8ff', muted: '#b8c7ea', tip: '#fff3c4',
      btn: { idle: ['#5a95ff', '#2a5bdb'], good: ['#46e591', '#16a058'], bad: ['#ff7477', '#cc2d33'], dim: ['#56627f', '#394360'], start: ['#ffd65a', '#f29d0b'] },
      startInk: '#3a2200',
      confetti: [0xffcf40, 0x46e591, 0xffffff, 0x7fb2ff, 0xff8fb1],
      ray: 0x9fd3ff, ball: 0xffffff, ballGlow: 0x334466, puff: [0xffffff], puddle: 0xbfdcff,
      map: { sea: '#12306a', other: '#3a4868', otherEdge: '#5b6b90', land: '#e3ebf7', border: '#1b2d57', hover: '#ffe28a' }
    },
    // home screen: falling particles and the landscape at the bottom
    page: {
      particles: { count: 60, make: () => ({ cls: 'flake', size: 2 + Math.random() * 5, secs: 8 + Math.random() * 10, drift: Math.random() * 80 - 40 }) },
      css: `
        .fx i.flake { border-radius: 50%; background: #fff; opacity: 0.8; }`,
      sky: '',
      ground: `
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none">
          <g fill="#1f4a3a">
            <polygon points="60,120 95,30 130,120"/><polygon points="120,130 150,55 180,130"/>
            <polygon points="800,115 840,20 880,115"/><polygon points="870,125 900,60 930,125"/>
            <polygon points="450,135 470,85 490,135"/>
          </g>
          <path d="M0,110 C200,80 350,140 520,115 C700,90 820,135 1000,105 L1000,200 L0,200 Z" fill="#e6eefa"/>
          <path d="M0,150 C250,125 450,170 650,150 C820,135 900,160 1000,145 L1000,200 L0,200 Z" fill="#cfdcf2"/>
        </svg>`
    },

    // the kart race (kart.js): sky, ground, the kart's colours and what stands along the road
    track: {
      sky: ['#040a22', '#0c1d4c', '#1a3a78', '#1a3a78'], stars: 500, fog: 0x0d1f4a, hills: 0x163066,
      light: [0xc4d8ff, 0x2a3656, 1.05], groundColor: '#e6eefa', groundSpecks: ['rgba(255,255,255,0.9)', 'rgba(150,170,210,0.4)'],
      road: '#3b4150', kerb: '#e53935', kart: 0xff3b4a, kartStripe: 0xffffff, helmet: 0xffd34d, suit: 0x2f6bff,
      decor: (THREE, i) => i % 6 === 3 ? trackSnowman(THREE) : trackPine(THREE, { snow: true }),
      weather: (THREE, scene) => themeFall(THREE, scene, 400, [0xffffff], 0.05, 0.85, 1)
    },

    // 3D surroundings: night sky, aurora, snowy forest, snowfall
    scene(THREE, scene) {
      scene.fog = new THREE.Fog(0x0d1f4a, 18, 60);
      scene.add(new THREE.HemisphereLight(0xc4d8ff, 0x2a3656, 0.95));
      const sun = new THREE.DirectionalLight(0xe8f0ff, 0.55); sun.position.set(4, 10, 2); scene.add(sun);
      themeSky(THREE, scene, ['#040a22', '#0c1d4c', '#1a3a78', '#1a3a78'], 700);

      const auroras = [];
      (function () {
        const c = document.createElement('canvas'); c.width = 256; c.height = 64;
        const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64);
        g.addColorStop(0, 'rgba(120,90,255,0)'); g.addColorStop(0.35, 'rgba(110,140,255,0.5)'); g.addColorStop(0.7, 'rgba(80,255,170,0.95)'); g.addColorStop(1, 'rgba(80,255,170,0)');
        x.fillStyle = g; x.fillRect(0, 0, 256, 64); x.globalCompositeOperation = 'destination-in';
        const h = x.createLinearGradient(0, 0, 256, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.2, '#000'); h.addColorStop(0.8, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = h; x.fillRect(0, 0, 256, 64);
        const tex = new THREE.CanvasTexture(c);
        [[0, 17, -34, 0], [-30, 20, -12, Math.PI / 2.6], [28, 19, -16, -Math.PI / 2.8]].forEach(([px, py, pz, ry], i) => {
          const geo = new THREE.PlaneGeometry(50, 12, 60, 1);
          const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
          m.position.set(px, py, pz); m.rotation.y = ry; m.userData.base = geo.attributes.position.array.slice(); m.userData.phase = i * 2.1;
          scene.add(m); auroras.push(m);
        });
      })();

      const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshLambertMaterial({ color: 0xe6eefa }));
      ground.rotation.x = -Math.PI / 2; scene.add(ground);
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5a3b24 }), leafMat = new THREE.MeshLambertMaterial({ color: 0x1f5a45 }), snowMat = new THREE.MeshLambertMaterial({ color: 0xf4f8ff });
      for (let i = 0; i < 46; i++) {
        const a = Math.random() * 6.283, s = 0.8 + Math.random() * 1.3, r = themeClearR(a, 7 + Math.random() * 22, 0.9 * s), t = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.13 * s, 0.6 * s, 6), trunkMat); trunk.position.y = 0.3 * s; t.add(trunk);
        for (let k = 0; k < 3; k++) { const cone = new THREE.Mesh(new THREE.ConeGeometry((0.9 - k * 0.22) * s, 1.1 * s, 8), leafMat); cone.position.y = (0.9 + k * 0.62) * s; t.add(cone); }
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28 * s, 0.35 * s, 8), snowMat); cap.position.y = 2.4 * s; t.add(cap);
        t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); t.rotation.y = Math.random() * 6; scene.add(t);
      }

      const fall = themeFall(THREE, scene, 500, [0xffffff], 0.05, 0.85, 1);

      return function update(dt, t) {
        fall(dt, t);
        auroras.forEach(m => {
          const pos = m.geometry.attributes.position, base = m.userData.base;
          for (let i = 0; i < pos.count; i++) { const x = base[i*3]; pos.array[i*3+2] = Math.sin(x * 0.14 + t * 0.5 + m.userData.phase) * 3 + Math.sin(x * 0.05 + t * 0.2) * 2; }
          pos.needsUpdate = true; m.material.opacity = 0.65 + Math.sin(t * 0.6 + m.userData.phase) * 0.25;
        });
      };
    },

    // a snowman with a scarf, holding a pole for the answer sign (sign hangs at about y 1.7)
    monster(THREE, i) {
      const k = themeCache(this, () => ({
        snow: new THREE.MeshLambertMaterial({ color: 0xf8fbff }), coal: new THREE.MeshLambertMaterial({ color: 0x222222 }),
        carrot: new THREE.MeshLambertMaterial({ color: 0xff8a1f }), stick: new THREE.MeshLambertMaterial({ color: 0x6b4423 }),
        scarf: [0xe53935, 0x1e88e5, 0x7cb342, 0xab47bc].map(c => new THREE.MeshLambertMaterial({ color: c })),
        b1: new THREE.SphereGeometry(0.32, 20, 14), b2: new THREE.SphereGeometry(0.24, 20, 14), b3: new THREE.SphereGeometry(0.17, 20, 14),
        eye: new THREE.SphereGeometry(0.025, 8, 6), nose: new THREE.ConeGeometry(0.035, 0.16, 10), scarfGeo: new THREE.TorusGeometry(0.17, 0.045, 8, 20),
        arm: new THREE.CylinderGeometry(0.015, 0.02, 0.45, 6), pole: new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6)
      }));
      const body = new THREE.Group();
      const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); body.add(m); return m; };
      add(k.b1, k.snow, 0, 0.3, 0); add(k.b2, k.snow, 0, 0.78, 0); add(k.b3, k.snow, 0, 1.14, 0);
      add(k.eye, k.coal, -0.06, 1.19, 0.15); add(k.eye, k.coal, 0.06, 1.19, 0.15);
      add(k.nose, k.carrot, 0, 1.13, 0.22).rotation.x = Math.PI / 2;
      add(k.scarfGeo, k.scarf[i % 4], 0, 0.98, 0).rotation.x = Math.PI / 2;
      [0.1, 0.17, 0.24].forEach(y => add(k.eye, k.coal, 0, 0.62 + y, 0.235));
      add(k.arm, k.stick, -0.36, 0.95, 0).rotation.z = 1.0;
      add(k.arm, k.stick, 0.3, 1.0, 0).rotation.z = -0.5;
      add(k.pole, k.stick, 0.4, 1.2, 0);
      return body;
    }
  },

  halloween: {
    name: 'Halloween', icon: '🎃',
    period: { from: [10, 1], to: [11, 2] },   // [month, day]
    words: {
      heading: 'Kies een spel 🎃',
      monsters: 'Pompoenmonsters', monster: 'pompoenmonster', monsterIcon: '🎃',
      ball: 'snoepje', balls: 'snoepjes',
      caught: 'Boe, gepakt! 👻', tooFast: 'De pompoenmonsters waren te snel.'
    },
    vars: {
      '--bg': '#0d0618', '--bg2': '#2a1240', '--fg': '#fff4e8', '--muted': '#d4c2e8',
      '--accent': '#ff9a2e', '--accent-ink': '#2a1000', '--accent-shadow': '#b04a00',
      '--card': 'rgba(255, 255, 255, 0.07)', '--card-edge': 'rgba(255, 170, 80, 0.25)',
      '--chip': 'rgba(20, 8, 36, 0.85)',
      '--glow1': 'rgba(255, 130, 30, 0.2)', '--glow2': 'rgba(150, 60, 255, 0.24)'
    },
    ui: {
      panel: 'rgba(22,10,40,0.9)', edge: 'rgba(255,160,70,0.6)', line: 'rgba(255,160,70,0.3)',
      accent: '#ff9a2e', accentLight: '#ffd9a8', text: '#f1e4ff', muted: '#c9b3e6', tip: '#ffe9c4',
      btn: { idle: ['#9a5cff', '#6a2fd0'], good: ['#46e591', '#16a058'], bad: ['#ff7477', '#cc2d33'], dim: ['#5a4a6f', '#3c3050'], start: ['#ffad42', '#f0700b'] },
      startInk: '#2a1000',
      confetti: [0xff8a1f, 0xb07aff, 0x8dff6a, 0xffd24a, 0xffffff],
      ray: 0xffa04a, ball: 0xff8a1f, ballGlow: 0x662200, puff: [0xff8a1f, 0xb07aff, 0xffd24a], puddle: 0x7dff6a,
      map: { sea: '#1f0f3a', other: '#3d2f55', otherEdge: '#5c4a7a', land: '#f3e6d0', border: '#2a1640', hover: '#ffc27a' }
    },
    page: {
      particles: { count: 34, make: () => ({ cls: 'leaf', size: 8 + Math.random() * 8, secs: 9 + Math.random() * 9, drift: Math.random() * 160 - 80,
        color: ['#ff8a1f', '#d9541e', '#ffb42e', '#8a3a12'][Math.floor(Math.random() * 4)] }) },
      css: `
        .fx i.leaf { border-radius: 0 80% 0 80%; background: var(--c); opacity: 0.85; animation-name: fall, spin; }
        @keyframes spin { to { rotate: 720deg; } }
        .moon { position: absolute; top: 7vh; right: 9vw; width: clamp(70px, 14vw, 140px); aspect-ratio: 1; border-radius: 50%;
          background: radial-gradient(circle at 38% 36%, #fffbe8, #ffe9a8 55%, #f2c86a);
          box-shadow: 0 0 60px 18px rgba(255, 220, 140, 0.35), 0 0 160px 60px rgba(255, 160, 60, 0.15); }
        .bat { position: absolute; font-size: clamp(1.4rem, 4vw, 2.2rem); filter: brightness(0.3); animation: flap 0.3s ease-in-out infinite alternate, fly 22s linear infinite; }
        .bat:nth-child(3) { top: 18vh; animation-delay: 0s, -8s; animation-duration: 0.25s, 26s; }
        .bat:nth-child(4) { top: 30vh; font-size: 1.2rem; animation-delay: 0s, -17s; animation-duration: 0.22s, 31s; }
        .bat:nth-child(2) { top: 11vh; }
        @keyframes flap { to { scale: 1 0.7; } }
        @keyframes fly { from { left: -10vw; translate: 0 0; } 50% { translate: 0 6vh; } to { left: 110vw; translate: 0 0; } }
        @media (prefers-reduced-motion: reduce) { .bat { display: none; } }`,
      sky: `<div class="moon"></div><span class="bat">🦇</span><span class="bat">🦇</span><span class="bat">🦇</span>`,
      ground: `
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none">
          <g fill="#1a0f26" stroke="#1a0f26" stroke-linecap="round">
            <path d="M95,125 L100,40 M100,70 L70,45 M100,58 L128,35 M99,90 L125,78" stroke-width="7" fill="none"/>
            <path d="M860,120 L866,30 M865,62 L835,38 M866,50 L895,28 M864,85 L892,70" stroke-width="8" fill="none"/>
            <path d="M470,135 L472,92 M472,108 L455,95 M472,100 L488,88" stroke-width="4" fill="none"/>
            <path d="M300,128 v-22 a12,12 0 0 1 24,0 v22 Z M640,124 v-26 a14,14 0 0 1 28,0 v26 Z"/>
          </g>
          <path d="M0,110 C200,80 350,140 520,115 C700,90 820,135 1000,105 L1000,200 L0,200 Z" fill="#2b1a3d"/>
          <path d="M0,150 C250,125 450,170 650,150 C820,135 900,160 1000,145 L1000,200 L0,200 Z" fill="#1d1129"/>
          <defs><filter id="pglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter></defs>
          ${svgPumpkin(200, 150, 19, 13, 0)}${svgPumpkin(228, 158, 11, 8, -1)}
          ${svgPumpkin(560, 162, 13, 10, 1)}
          ${svgPumpkin(760, 152, 21, 14, 2)}${svgPumpkin(733, 160, 10, 7, -1)}${svgPumpkin(925, 166, 14, 10, 0)}
        </svg>`
    },

    // the kart race (kart.js)
    track: {
      sky: ['#04010c', '#170a30', '#4a1a46', '#2a1240'], stars: 300, fog: 0x1a0d2e, hills: 0x24123a,
      light: [0xc9b0ff, 0x24163a, 1.05], groundColor: '#2e1d42', groundSpecks: ['rgba(255,150,60,0.22)', 'rgba(130,90,180,0.45)'],
      road: '#2e2b38', kerb: '#ff8a1f', kart: 0xff8a1f, kartStripe: 0x1a0f26, helmet: 0xb07aff, suit: 0x3a2a5a,
      decor: (THREE, i) => i % 3 === 0 ? themePumpkin(THREE, { size: 1.4 + Math.random() * 1.2 }) : trackBareTree(THREE),
      weather: (THREE, scene) => themeFall(THREE, scene, 160, [0xff8a1f, 0xd9541e, 0xffb42e, 0x8a3a12], 0.09, 1, 0.5, 'leaf')
    },

    // 3D surroundings: full moon, bats, bare trees, gravestones, glowing pumpkins, falling leaves
    scene(THREE, scene) {
      scene.fog = new THREE.Fog(0x1a0d2e, 16, 58);
      scene.add(new THREE.HemisphereLight(0xb9a0ff, 0x24163a, 0.9));
      const moonLight = new THREE.DirectionalLight(0xffe2b8, 0.55); moonLight.position.set(-6, 10, -8); scene.add(moonLight);
      themeSky(THREE, scene, ['#04010c', '#170a30', '#4a1a46', '#2a1240'], 400);

      // moon with a soft glow
      const moon = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff1c8, fog: false }));
      moon.position.set(-16, 24, -46); scene.add(moon);
      const gc = document.createElement('canvas'); gc.width = gc.height = 128;
      const gx = gc.getContext('2d'), rg = gx.createRadialGradient(64, 64, 10, 64, 64, 64);
      rg.addColorStop(0, 'rgba(255,220,150,0.7)'); rg.addColorStop(0.4, 'rgba(255,170,80,0.25)'); rg.addColorStop(1, 'rgba(255,140,40,0)');
      gx.fillStyle = rg; gx.fillRect(0, 0, 128, 128);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      glow.position.copy(moon.position); glow.scale.set(26, 26, 1); scene.add(glow);

      const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshLambertMaterial({ color: 0x3a2f4a }));
      ground.rotation.x = -Math.PI / 2; scene.add(ground);
      const place = (o, r, a) => { o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); scene.add(o); };

      // bare, crooked trees
      const barkMat = new THREE.MeshLambertMaterial({ color: 0x2a1f24 });
      for (let i = 0; i < 34; i++) {
        const s = 0.9 + Math.random() * 1.4, t = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * s, 0.16 * s, 2.4 * s, 6), barkMat);
        trunk.position.y = 1.2 * s; trunk.rotation.z = (Math.random() - 0.5) * 0.15; t.add(trunk);
        for (let k = 0; k < 4; k++) {
          const len = (0.6 + Math.random() * 0.6) * s, br = new THREE.Mesh(new THREE.CylinderGeometry(0.02 * s, 0.06 * s, len, 5), barkMat);
          const y = (1.2 + k * 0.32) * s, side = k % 2 ? 1 : -1, tilt = side * (0.6 + Math.random() * 0.5);
          br.position.set(Math.sin(tilt) * len / 2 * -1, y + Math.cos(tilt) * len / 2, 0); br.rotation.z = tilt;
          const holder = new THREE.Group(); holder.rotation.y = Math.random() * 6.283; holder.add(br); t.add(holder);
        }
        const a = Math.random() * 6.283; t.rotation.y = Math.random() * 6; place(t, themeClearR(a, 8 + Math.random() * 22, 1.2 * s), a);
      }

      // gravestones
      const stoneMat = new THREE.MeshLambertMaterial({ color: 0x77738a });
      const slab = new THREE.BoxGeometry(0.5, 0.6, 0.12), top = new THREE.CylinderGeometry(0.25, 0.25, 0.12, 16, 1, false, 0, Math.PI);
      for (let i = 0; i < 14; i++) {
        const g = new THREE.Group(), s = 0.8 + Math.random() * 0.5;
        const a = new THREE.Mesh(slab, stoneMat); a.position.y = 0.3; g.add(a);
        const b = new THREE.Mesh(top, stoneMat); b.rotation.set(Math.PI / 2, Math.PI / 2, 0); b.position.y = 0.6; g.add(b);
        g.scale.setScalar(s); g.rotation.set((Math.random() - 0.5) * 0.2, 0, (Math.random() - 0.5) * 0.25);
        const ang = Math.random() * 6.283; place(g, 5 + Math.random() * 10, ang); g.rotation.y = -ang - Math.PI / 2;
      }

      // pumpkin patches: a few in each group, mostly carved and glowing, all facing the player
      for (let i = 0; i < 9; i++) {
        const ang = Math.random() * 6.283, r = 3.5 + Math.random() * 9, n = 1 + Math.floor(Math.random() * 3);
        const patch = new THREE.Group(); place(patch, r, ang); patch.lookAt(0, 0, 0);
        for (let k = 0; k < n; k++) {
          const carved = k === 0 || Math.random() < 0.4;
          const p = themePumpkin(THREE, {
            size: (k === 0 ? 1.1 : 0.6) + Math.random() * 0.6, carved,
            color: carved ? undefined : PUMPKIN_COLORS[Math.floor(Math.random() * PUMPKIN_COLORS.length)]
          });
          p.position.set(k === 0 ? 0 : (k === 1 ? -1 : 1) * (0.45 + Math.random() * 0.2), 0, k === 0 ? 0 : -0.15 - Math.random() * 0.3);
          p.rotation.y = carved ? (Math.random() - 0.5) * 0.5 : Math.random() * 6.283;
          patch.add(p);
        }
      }

      // bats circling overhead
      const batMat = new THREE.MeshBasicMaterial({ color: 0x0a0510, side: THREE.DoubleSide });
      const wingGeo = new THREE.BufferGeometry();
      wingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -0.08, 0.45, 0.05, 0.02, 0, 0, 0.1, 0.45, 0.05, 0.02, 0.3, -0.04, 0.12, 0, 0, 0.1]), 3));
      const bats = [];
      for (let i = 0; i < 10; i++) {
        const b = new THREE.Group(), wl = new THREE.Group(), wr = new THREE.Group();
        b.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), batMat));
        wl.add(new THREE.Mesh(wingGeo, batMat)); wr.add(new THREE.Mesh(wingGeo, batMat)); wr.scale.x = -1;
        b.add(wl, wr); b.scale.setScalar(1.5 + Math.random());
        b.userData = { wl, wr, r: 8 + Math.random() * 14, h: 6 + Math.random() * 7, sp: (0.12 + Math.random() * 0.15) * (i % 2 ? 1 : -1), a: Math.random() * 6.283, f: 14 + Math.random() * 6 };
        scene.add(b); bats.push(b);
      }

      const fall = themeFall(THREE, scene, 220, [0xff8a1f, 0xd9541e, 0xffb42e, 0x8a3a12], 0.09, 1, 0.5, 'leaf');

      return function update(dt, t) {
        fall(dt, t);
        bats.forEach(b => {
          const u = b.userData; u.a += u.sp * dt;
          b.position.set(Math.cos(u.a) * u.r, u.h + Math.sin(t * 1.3 + u.r) * 0.6, Math.sin(u.a) * u.r);
          b.rotation.y = (u.sp > 0 ? Math.PI : 0) - u.a;   // head along the flight path
          const w = Math.sin(t * u.f) * 0.7; u.wl.rotation.z = w; u.wr.rotation.z = -w;
        });
        glow.material.opacity = 0.85 + Math.sin(t * 0.7) * 0.15;
      };
    },

    // a pumpkin head on a cloak, holding a pole for the answer sign (sign hangs at about y 1.7)
    monster(THREE, i) {
      const k = themeCache(this, () => ({
        cloak: [0x4b2a7a, 0x2f5a3a, 0x6a1f2a, 0x24305a].map(c => new THREE.MeshLambertMaterial({ color: c })),
        stick: new THREE.MeshLambertMaterial({ color: 0x3a2a1f }),
        cloakGeo: new THREE.ConeGeometry(0.36, 1.05, 16),
        arm: new THREE.CylinderGeometry(0.015, 0.02, 0.45, 6), pole: new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6)
      }));
      const body = new THREE.Group();
      const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); body.add(m); return m; };
      add(k.cloakGeo, k.cloak[i % 4], 0, 0.52, 0);
      const head = themePumpkin(THREE, { size: 0.85, carved: true, face: i + Math.floor(Math.random() * 8), vine: false });
      head.position.y = 1.06 - head.userData.center; body.add(head);   // every monster gets its own face
      add(k.arm, k.stick, -0.3, 0.85, 0).rotation.z = 1.0;
      add(k.arm, k.stick, 0.26, 0.9, 0).rotation.z = -0.5;
      add(k.pole, k.stick, 0.4, 1.2, 0);
      return body;
    }
  },

  christmas: {
    name: 'Kerst', icon: '🎄',
    period: { from: [12, 1], to: [12, 26] },   // [month, day]
    words: {
      heading: 'Kies een spel 🎄',
      monsters: 'Peperkoekmannen', monster: 'peperkoekmannetje', monsterIcon: '🍪',
      ball: 'sneeuwbal', balls: 'sneeuwballen',
      caught: 'Hap, gepakt! 🍪', tooFast: 'De peperkoekmannen waren te snel.'
    },
    vars: {
      '--bg': '#06141a', '--bg2': '#0e3a2e', '--fg': '#fff8ee', '--muted': '#c4dccf',
      '--accent': '#ffd34d', '--accent-ink': '#3a2200', '--accent-shadow': '#b77900',
      '--card': 'rgba(255, 255, 255, 0.08)', '--card-edge': 'rgba(255, 215, 120, 0.24)',
      '--chip': 'rgba(6, 22, 18, 0.85)',
      '--glow1': 'rgba(255, 70, 70, 0.18)', '--glow2': 'rgba(70, 230, 130, 0.16)'
    },
    ui: {
      panel: 'rgba(10,32,26,0.9)', edge: 'rgba(255,210,110,0.6)', line: 'rgba(255,210,110,0.3)',
      accent: '#ffd34d', accentLight: '#fff1b8', text: '#eef8f0', muted: '#bcd6c8', tip: '#fff3c4',
      btn: { idle: ['#5d7bf0', '#3a4fc4'], good: ['#46e591', '#16a058'], bad: ['#ff7477', '#cc2d33'], dim: ['#4f6460', '#34453f'], start: ['#ffd65a', '#f29d0b'] },
      startInk: '#3a2200',
      confetti: [0xff4a4a, 0x46e591, 0xffd34d, 0xffffff, 0x5d7bf0],
      ray: 0xffe08a, ball: 0xffffff, ballGlow: 0x334455, puff: [0xffffff, 0xff4a4a, 0xffd34d], puddle: 0xc98a4a, defeat: 'crumble',   // gingerbread breaks into pieces instead of melting
      map: { sea: '#0f2f3a', other: '#2f4a44', otherEdge: '#4a6b62', land: '#f3efe6', border: '#123028', hover: '#ffe28a' }
    },
    page: {
      particles: { count: 60, make: () => ({ cls: 'flake', size: 2 + Math.random() * 5, secs: 8 + Math.random() * 10, drift: Math.random() * 80 - 40 }) },
      css: `
        .fx i.flake { border-radius: 50%; background: #fff; opacity: 0.85; }
        .garland { position: absolute; left: 0; top: 0; width: 100%; height: 70px; }
        .garland circle { animation: twinkle 1.6s ease-in-out infinite alternate; }
        .garland circle:nth-of-type(3n) { animation-delay: -0.5s; }
        .garland circle:nth-of-type(3n+1) { animation-delay: -1.1s; }
        @keyframes twinkle { from { opacity: 0.35; } to { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) { .garland circle { animation: none; } }`,
      sky: (function () {
        // a string of lights hanging across the top
        const colors = ['#ff4a4a', '#ffd34d', '#4dff88', '#5aa0ff', '#ff7be0'];
        let bulbs = '';
        for (let i = 0; i <= 24; i++) {
          const x = i * 1000 / 24, y = 10 + 34 * Math.sin(Math.PI * ((i % 6) / 6));
          bulbs += `<circle cx="${x.toFixed(0)}" cy="${(y + 7).toFixed(0)}" r="7" fill="${colors[i % colors.length]}"/>`;
        }
        let wire = 'M0,10';
        for (let k = 0; k < 4; k++) wire += ` Q${k * 250 + 125},78 ${(k + 1) * 250},10`;
        return `<svg class="garland" viewBox="0 0 1000 70" preserveAspectRatio="none">
          <path d="${wire}" fill="none" stroke="#2a3a2a" stroke-width="3"/>${bulbs}</svg>`;
      })(),
      ground: `
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none">
          <g fill="#1d5e3f">
            <polygon points="60,120 95,30 130,120"/><polygon points="120,130 150,55 180,130"/>
            <polygon points="800,115 840,20 880,115"/><polygon points="870,125 900,60 930,125"/>
            <polygon points="450,135 470,85 490,135"/>
          </g>
          <g>
            <circle cx="88" cy="80" r="4" fill="#ff4a4a"/><circle cx="104" cy="100" r="4" fill="#ffd34d"/><circle cx="80" cy="108" r="4" fill="#5aa0ff"/>
            <circle cx="150" cy="90" r="3.5" fill="#ff7be0"/><circle cx="160" cy="115" r="3.5" fill="#4dff88"/>
            <circle cx="832" cy="65" r="4" fill="#ffd34d"/><circle cx="850" cy="92" r="4" fill="#ff4a4a"/><circle cx="824" cy="100" r="4" fill="#4dff88"/>
            <circle cx="896" cy="100" r="3.5" fill="#5aa0ff"/><circle cx="908" cy="116" r="3.5" fill="#ff4a4a"/>
            <polygon points="840,8 843,17 852,17 845,22 848,31 840,25 832,31 835,22 828,17 837,17" fill="#ffd34d"/>
          </g>
          <path d="M0,110 C200,80 350,140 520,115 C700,90 820,135 1000,105 L1000,200 L0,200 Z" fill="#e6eefa"/>
          <path d="M0,150 C250,125 450,170 650,150 C820,135 900,160 1000,145 L1000,200 L0,200 Z" fill="#cfdcf2"/>
          <g>
            <rect x="215" y="140" width="34" height="26" fill="#d93636"/><rect x="229" y="140" width="6" height="26" fill="#ffd34d"/><rect x="215" y="150" width="34" height="6" fill="#ffd34d"/>
            <rect x="252" y="150" width="24" height="18" fill="#3a8fd8"/><rect x="261" y="150" width="5" height="18" fill="#fff"/>
            <rect x="700" y="146" width="30" height="24" fill="#2fa86a"/><rect x="712" y="146" width="6" height="24" fill="#ff4a4a"/><rect x="700" y="155" width="30" height="6" fill="#ff4a4a"/>
          </g>
        </svg>`
    },

    // the kart race (kart.js)
    track: {
      sky: ['#030a1c', '#0b1f42', '#1c3a66', '#1c3a66'], stars: 600, fog: 0x0b1e33, hills: 0x12304a,
      light: [0xcfe0ff, 0x2a3040, 1.05], groundColor: '#eef3fb', groundSpecks: ['rgba(255,255,255,0.9)', 'rgba(150,180,200,0.4)'],
      road: '#3b4150', kerb: '#d93636', kart: 0xd93636, kartStripe: 0xffd34d, helmet: 0x2fa86a, suit: 0xd93636,
      decor: (THREE, i) => i % 5 === 1 ? trackCandyCane(THREE) : i % 5 === 3 ? trackPresent(THREE) : trackPine(THREE, { snow: true, lights: true }),
      weather: (THREE, scene) => themeFall(THREE, scene, 400, [0xffffff], 0.05, 0.85, 1)
    },

    // 3D surroundings: starry night, snowy forest with twinkling lights, a big Christmas tree, presents, candy canes, snowfall
    scene(THREE, scene) {
      scene.fog = new THREE.Fog(0x0b1e33, 18, 60);
      scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x2a3040, 0.95));
      const sun = new THREE.DirectionalLight(0xfff0dd, 0.5); sun.position.set(4, 10, 2); scene.add(sun);
      themeSky(THREE, scene, ['#030a1c', '#0b1f42', '#1c3a66', '#1c3a66'], 800);

      const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshLambertMaterial({ color: 0xeef3fb }));
      ground.rotation.x = -Math.PI / 2; scene.add(ground);

      // fairy lights: a few shared materials, so twinkling is cheap
      const LIGHTS = [0xff3b3b, 0xffd34d, 0x4dff88, 0x5aa0ff, 0xff7be0];
      const lightMats = [];
      LIGHTS.forEach(c => { for (let k = 0; k < 2; k++) lightMats.push(new THREE.MeshBasicMaterial({ color: c, fog: false })); });
      const bulbGeo = new THREE.SphereGeometry(0.055, 8, 6);
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5a3b24 }), leafMat = new THREE.MeshLambertMaterial({ color: 0x1d5e3f }), snowMat = new THREE.MeshLambertMaterial({ color: 0xf4f8ff });
      function pine(s, lit) {
        const t = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.13 * s, 0.6 * s, 6), trunkMat); trunk.position.y = 0.3 * s; t.add(trunk);
        for (let k = 0; k < 3; k++) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry((0.9 - k * 0.22) * s, 1.1 * s, 8), leafMat); cone.position.y = (0.9 + k * 0.62) * s; t.add(cone);
          if (!lit) continue;
          const n = 6 - k, r = (0.9 - k * 0.22) * s * 0.88, y = (0.45 + k * 0.62) * s, off = Math.random() * 6.283;
          for (let b = 0; b < n; b++) {
            const a = off + b * 6.283 / n, bulb = new THREE.Mesh(bulbGeo, lightMats[Math.floor(Math.random() * lightMats.length)]);
            bulb.position.set(Math.cos(a) * r, y, Math.sin(a) * r); bulb.scale.setScalar(Math.max(1, s * 0.7)); t.add(bulb);
          }
        }
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28 * s, 0.35 * s, 8), snowMat); cap.position.y = 2.4 * s; t.add(cap);
        return t;
      }
      for (let i = 0; i < 44; i++) {
        const a = Math.random() * 6.283, s = 0.8 + Math.random() * 1.3, r = themeClearR(a, 7 + Math.random() * 22, 0.9 * s), t = pine(s, Math.random() < 0.55);
        t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); t.rotation.y = Math.random() * 6; scene.add(t);
      }

      // the big Christmas tree with a golden star on top
      const big = pine(3.2, true); big.position.set(6, 0, -11); scene.add(big);
      const starShape = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 0.22 : 0.5;
        if (i) starShape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); else starShape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      const star = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.12, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: 0xffd34d, fog: false }));
      star.geometry.center(); star.position.set(6, 3.2 * 2.4 + 0.75, -11); scene.add(star);

      // presents: a box with a ribbon both ways
      const PRESENTS = [[0xd93636, 0xffd34d], [0x3a8fd8, 0xffffff], [0x2fa86a, 0xff4a4a], [0xffd34d, 0xd93636], [0xb04ad9, 0xffffff]];
      function present(w, h, d, [box, ribbon]) {
        const g = new THREE.Group(), bm = new THREE.MeshLambertMaterial({ color: box }), rm = new THREE.MeshLambertMaterial({ color: ribbon });
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bm); b.position.y = h / 2; g.add(b);
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.18, h + 0.01, d + 0.01), rm); r1.position.y = h / 2; g.add(r1);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, h + 0.01, d * 0.18), rm); r2.position.y = h / 2; g.add(r2);
        const bow = new THREE.Mesh(new THREE.TorusGeometry(Math.min(w, d) * 0.14, 0.025, 6, 12), rm); bow.position.y = h + 0.04; g.add(bow);
        return g;
      }
      for (let i = 0; i < 7; i++) {
        const s = 0.35 + Math.random() * 0.4, p = present(s, s * (0.6 + Math.random() * 0.5), s * (0.8 + Math.random() * 0.4), PRESENTS[i % PRESENTS.length]);
        const a = Math.random() * 6.283, r = 1.6 + Math.random() * 1.6;
        p.position.set(6 + Math.cos(a) * r, 0, -11 + Math.sin(a) * r); p.rotation.y = Math.random() * 6; scene.add(p);
      }
      for (let i = 0; i < 10; i++) {
        const s = 0.3 + Math.random() * 0.3, a = Math.random() * 6.283, r = 4.5 + Math.random() * 12;
        const p = present(s, s * 0.8, s, PRESENTS[i % PRESENTS.length]);
        p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); p.rotation.y = Math.random() * 6; scene.add(p);
      }

      // candy canes stuck in the snow
      const cc = document.createElement('canvas'); cc.width = cc.height = 64;
      const cx = cc.getContext('2d'); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, 64, 64); cx.fillStyle = '#e02828';
      for (let k = -64; k < 128; k += 32) { cx.beginPath(); cx.moveTo(k, 64); cx.lineTo(k + 16, 64); cx.lineTo(k + 80, 0); cx.lineTo(k + 64, 0); cx.fill(); }
      const caneTex = new THREE.CanvasTexture(cc); caneTex.wrapS = caneTex.wrapT = THREE.RepeatWrapping; caneTex.repeat.set(1, 4);
      const caneMat = new THREE.MeshLambertMaterial({ map: caneTex });
      for (let i = 0; i < 8; i++) {
        const g = new THREE.Group(), s = 0.8 + Math.random() * 0.8;
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 10), caneMat); stick.position.y = 0.55; g.add(stick);
        const hook = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 16, Math.PI), caneMat); hook.position.set(0.16, 1.1, 0); g.add(hook);
        g.scale.setScalar(s); g.rotation.set(0, Math.random() * 6, (Math.random() - 0.5) * 0.2);
        const a = Math.random() * 6.283, r = themeClearR(a, 4 + Math.random() * 10, 0.3); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); scene.add(g);
      }

      const fall = themeFall(THREE, scene, 500, [0xffffff], 0.05, 0.85, 1);
      const base = lightMats.map(m => m.color.clone());

      return function update(dt, t) {
        fall(dt, t);
        lightMats.forEach((m, i) => m.color.copy(base[i]).multiplyScalar(0.45 + 0.55 * Math.max(0, Math.sin(t * 2.2 + i * 1.9))));
        star.rotation.y = Math.sin(t * 0.6) * 0.5;
      };
    },

    // a gingerbread man with a bow tie, holding a pole for the answer sign (sign hangs at about y 1.7)
    monster(THREE, i) {
      const k = themeCache(this, () => ({
        dough: new THREE.MeshLambertMaterial({ color: 0xb8692a }), icing: new THREE.MeshLambertMaterial({ color: 0xffffff }),
        stick: new THREE.MeshLambertMaterial({ color: 0x6b4423 }),
        tie: [0xe53935, 0x2fa86a, 0x3a8fd8, 0xffc107].map(c => new THREE.MeshLambertMaterial({ color: c })),
        head: new THREE.SphereGeometry(0.19, 20, 14), body: new THREE.SphereGeometry(0.26, 20, 14),
        limb: new THREE.CylinderGeometry(0.085, 0.09, 0.42, 10), end: new THREE.SphereGeometry(0.09, 12, 8),
        eye: new THREE.SphereGeometry(0.028, 8, 6), smile: new THREE.TorusGeometry(0.07, 0.014, 6, 12, Math.PI),
        button: new THREE.SphereGeometry(0.035, 10, 8), tieGeo: new THREE.ConeGeometry(0.06, 0.11, 10),
        ring: new THREE.TorusGeometry(0.09, 0.013, 6, 16), pole: new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6)
      }));
      const body = new THREE.Group();
      const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); body.add(m); return m; };
      add(k.head, k.dough, 0, 1.14, 0).scale.set(1, 1, 0.7);
      add(k.body, k.dough, 0, 0.7, 0).scale.set(1, 1.25, 0.55);
      [-1, 1].forEach(sd => {
        const leg = add(k.limb, k.dough, sd * 0.12, 0.25, 0); leg.rotation.z = sd * 0.18;
        add(k.end, k.dough, sd * 0.16, 0.06, 0.02).scale.set(1.1, 0.8, 1);
        add(k.ring, k.icing, sd * 0.155, 0.14, 0).rotation.x = Math.PI / 2;
        const arm = add(k.limb, k.dough, sd * 0.3, 0.88, 0); arm.rotation.z = sd * 1.1;
        add(k.end, k.dough, sd * 0.48, 0.97, 0);
        add(k.eye, k.icing, sd * 0.065, 1.19, 0.13);
      });
      add(k.smile, k.icing, 0, 1.1, 0.13).rotation.z = Math.PI;
      [0.8, 0.68, 0.56].forEach((y, n) => add(k.button, n === 1 ? k.icing : k.tie[(i + n) % 4], 0, y, 0.14));
      const tie = k.tie[i % 4];
      add(k.tieGeo, tie, -0.055, 0.95, 0.1).rotation.z = -Math.PI / 2;
      add(k.tieGeo, tie, 0.055, 0.95, 0.1).rotation.z = Math.PI / 2;
      add(k.pole, k.stick, 0.48, 1.2, 0);
      return body;
    }
  }
};

/* ---------- shared helpers for the 3D scenes ---------- */

// A monster that is not hit breaks into pieces (themes with ui.defeat: 'crumble') instead of melting:
// every part of its body becomes a few chunks that fly apart, tumble to the ground and shrink away.
// parent = the group the monsters are in, power = how hard the pieces fly (1 = falling apart, more = hit
// by a snowball); call themeUpdateShards every frame.
const themeShards = [];
let themeShardGeo = null;
function themeCrumble(THREE, parent, body, power) {
  const pw = power || 1;
  if (!themeShardGeo) themeShardGeo = new THREE.BoxGeometry(1, 1, 1);
  body.updateMatrixWorld(true); parent.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(parent.matrixWorld).invert(), center = new THREE.Vector3();
  body.getWorldPosition(center); center.applyMatrix4(inv);
  body.traverse(m => {
    if (!m.isMesh) return;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    const ws = new THREE.Vector3(); m.getWorldScale(ws);
    const r = m.geometry.boundingSphere.radius * Math.max(ws.x, ws.y, ws.z);
    if (r < 0.04) return;                                   // eyes and buttons just vanish
    const n = r > 0.2 ? 4 : r > 0.1 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const p = new THREE.Vector3(); m.getWorldPosition(p); p.applyMatrix4(inv);
      p.x += (Math.random() - 0.5) * r; p.y += (Math.random() - 0.5) * r; p.z += (Math.random() - 0.5) * r * 0.5;
      const s = Math.max(0.05, r * (0.45 + Math.random() * 0.3));
      const shard = new THREE.Mesh(themeShardGeo, m.material);
      shard.position.copy(p); shard.scale.set(s, s * (0.6 + Math.random() * 0.5), s * 0.6);
      shard.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      const out = p.clone().sub(center); out.y = 0;
      if (out.lengthSq() < 1e-4) out.set(Math.random() - 0.5, 0, Math.random() - 0.5);
      out.normalize().multiplyScalar((0.6 + Math.random() * 1.2) * pw);
      parent.add(shard);
      themeShards.push({ m: shard, parent, base: shard.scale.clone(), t: 0,
        v: new THREE.Vector3(out.x + (Math.random() - 0.5) * 0.6 * pw, (1.2 + Math.random() * 1.8) * Math.sqrt(pw), out.z + (Math.random() - 0.5) * 0.6 * pw - (pw - 1) * 1.2),
        spin: new THREE.Vector3(Math.random() * 10 - 5, Math.random() * 10 - 5, Math.random() * 10 - 5) });
    }
  });
}
function themeUpdateShards(dt) {
  for (let i = themeShards.length - 1; i >= 0; i--) {
    const s = themeShards[i], m = s.m; s.t += dt;
    s.v.y -= 9.8 * dt; m.position.addScaledVector(s.v, dt);
    const floor = m.scale.y / 2;
    if (m.position.y < floor) { m.position.y = floor; s.v.y = Math.abs(s.v.y) * 0.3; s.v.x *= 0.6; s.v.z *= 0.6; s.spin.multiplyScalar(0.5); }
    m.rotation.x += s.spin.x * dt; m.rotation.y += s.spin.y * dt; m.rotation.z += s.spin.z * dt;
    if (s.t > 1.5) m.scale.copy(s.base).multiplyScalar(Math.max(0, 1 - (s.t - 1.5) / 0.8));
    if (s.t > 2.3) { s.parent.remove(m); themeShards.splice(i, 1); }
  }
}

// The monsters walk in from 7 m away, in front of the player (in VR up to about 70° to each side).
// Tall scenery (trees, candy canes) stays out of that area, or it hides their answer signs.
// a = angle of the scenery spot (x = cos a · r, z = sin a · r), r = its distance, reach = how far it sticks out.
// Returns r, or a new distance further away when the spot is in the monsters' way.
const MONSTER_CLEAR = 9.5;
function themeClearR(a, r, reach) {
  // the signs reach up to ~75° to the side (70° plus half a sign); a wide tree just outside that still sticks into it
  const ahead = Math.abs(Math.atan2(Math.cos(a), -Math.sin(a))) < 1.32 + Math.atan2(reach, r);
  if (!ahead || r - reach >= MONSTER_CLEAR) return r;
  return MONSTER_CLEAR + reach + Math.random() * Math.max(0, 29 - MONSTER_CLEAR - reach);
}

// gradient sky dome [top, upper, horizon, below] plus stars
function themeSky(THREE, scene, stops, stars) {
  const c = document.createElement('canvas'); c.width = 8; c.height = 256;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, stops[0]); g.addColorStop(0.45, stops[1]); g.addColorStop(0.5, stops[2]); g.addColorStop(1, stops[3]);
  x.fillStyle = g; x.fillRect(0, 0, 8, 256);
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide, fog: false })));
  const p = new Float32Array(stars * 3);
  for (let i = 0; i < stars; i++) { const th = Math.random() * 6.283, ph = Math.random() * 1.41; p[i*3] = 70 * Math.sin(ph) * Math.cos(th); p[i*3+1] = 70 * Math.cos(ph) + 2; p[i*3+2] = 70 * Math.sin(ph) * Math.sin(th); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(p, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, fog: false })));
}

// falling particles around the player; returns the per-frame update.
// shape 'flake' = soft round snowflakes, 'leaf' = tumbling leaves (tinted with `colors`)
function themeFall(THREE, scene, n, colors, size, opacity, speed, shape) {
  const pos = new Float32Array(n * 3), cc = new THREE.Color();
  for (let i = 0; i < n; i++) { pos[i*3] = (Math.random() - 0.5) * 30; pos[i*3+1] = Math.random() * 12; pos[i*3+2] = (Math.random() - 0.5) * 30; }
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  let step;
  if (shape === 'leaf') {
    // white leaf with a darker vein; the instance colour tints it
    x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(32, 4);
    x.bezierCurveTo(56, 16, 56, 44, 32, 58); x.bezierCurveTo(8, 44, 8, 16, 32, 4); x.fill();
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 3; x.beginPath(); x.moveTo(32, 8); x.lineTo(32, 62); x.stroke();
    x.lineWidth = 2; [[20, 18], [44, 18], [18, 34], [46, 34]].forEach(([ex, ey]) => { x.beginPath(); x.moveTo(32, ey + 8); x.lineTo(ex, ey); x.stroke(); });
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(size * 1.6, size * 1.6),
      new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c), alphaTest: 0.5, side: THREE.DoubleSide, transparent: opacity < 1, opacity }), n);
    const spin = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { mesh.setColorAt(i, cc.setHex(colors[i % colors.length])); spin.push([Math.random() * 6.28, Math.random() * 6.28, 1 + Math.random() * 2, 0.6 + Math.random() * 1.4]); }
    scene.add(mesh);
    step = (dt, t) => {
      for (let i = 0; i < n; i++) {
        const s = spin[i]; e.set(s[0] + t * s[2], s[1] + t * s[3], Math.sin(t * s[3] + i) * 0.8);
        m.compose(v.set(pos[i*3], pos[i*3+1], pos[i*3+2]), q.setFromEuler(e), one); mesh.setMatrixAt(i, m);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
  } else {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { cc.setHex(colors[i % colors.length]); col[i*3] = cc.r; col[i*3+1] = cc.g; col[i*3+2] = cc.b; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: size * 1.5, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, opacity, depthWrite: false })));
    step = () => { geo.attributes.position.needsUpdate = true; };
  }
  return function (dt, t) {
    for (let i = 0; i < n; i++) {
      pos[i*3+1] -= dt * (0.35 + (i % 7) * 0.05) * speed; pos[i*3] += Math.sin(t * 0.8 + i) * dt * 0.08 / speed;
      if (pos[i*3+1] < 0) pos[i*3+1] = 12;
    }
    step(dt, t);
  };
}

/* ---------- pumpkins (Halloween scenery and monster heads) ---------- */

const PUMPKIN_COLORS = ['#ff7a1a', '#f2600c', '#ffa030', '#efe6d2', '#8fa04a'];   // orange shades, white, green
// carved faces: [eyes, nose, mouth]
const PUMPKIN_FACES = [
  ['tri', 'tri', 'teeth'], ['angry', null, 'zigzag'], ['round', null, 'O'], ['happy', 'tri', 'smile'],
  ['tri', null, 'grin'], ['angry', 'tri', 'teeth'], ['round', 'tri', 'zigzag'], ['happy', null, 'grin']
];
const pumpkinStore = {};
const pumpkinCached = (key, build) => pumpkinStore[key] || (pumpkinStore[key] = build());

// ribbed, squashed sphere with a dimple on top; shape 0..2 = round, tall, flat
function pumpkinGeometry(THREE, shape) {
  return pumpkinCached('geo' + shape, () => {
    const [sy, depth] = [[0.8, 0.07], [0.95, 0.09], [0.66, 0.06]][shape];
    const g = new THREE.SphereGeometry(0.3, 48, 24), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const lobe = 1 - depth * (1 - Math.sqrt(Math.abs(Math.sin(5 * Math.atan2(z, x)))));   // 10 ribs
      const t = Math.min(1, Math.hypot(x, z) / 0.3 * 2), dimple = 0.6 + 0.4 * t * t * (3 - 2 * t);
      p.setXYZ(i, x * lobe, y * sy * dimple, z * lobe);
    }
    g.computeVertexNormals(); g.computeBoundingBox();
    g.userData = { bottom: -g.boundingBox.min.y, top: 0.3 * sy * 0.6 };
    return g;
  });
}

// skin with darker grooves, and the carved face drawn where the sphere faces +z (u = 0.25)
function pumpkinMaterial(THREE, color, face) {
  return pumpkinCached('mat' + color + face, () => {
    const W = 1024, H = 512, skin = document.createElement('canvas'); skin.width = W; skin.height = H;
    const x = skin.getContext('2d');
    x.fillStyle = color; x.fillRect(0, 0, W, H);
    for (let k = 0; k < 10; k++) {   // grooves at u = k/10, matching the geometry
      const gx = k * W / 10, gr = x.createLinearGradient(gx - W / 20, 0, gx + W / 20, 0);
      gr.addColorStop(0, 'rgba(255,255,220,0.12)'); gr.addColorStop(0.42, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(60,15,0,0.45)');
      gr.addColorStop(0.58, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(255,255,220,0.12)');
      x.fillStyle = gr; x.fillRect(gx - W / 20, 0, W / 10, H);
    }
    const vg = x.createLinearGradient(0, 0, 0, H);
    vg.addColorStop(0, 'rgba(40,20,0,0.55)'); vg.addColorStop(0.25, 'rgba(0,0,0,0)'); vg.addColorStop(0.75, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(30,10,0,0.6)');
    x.fillStyle = vg; x.fillRect(0, 0, W, H);
    const map = new THREE.CanvasTexture(skin);
    if (face == null) return new THREE.MeshLambertMaterial({ map });

    const f = document.createElement('canvas'); f.width = W; f.height = H;
    drawPumpkinFace(f.getContext('2d'), PUMPKIN_FACES[face % PUMPKIN_FACES.length], 256, 240);
    x.drawImage(tinted(f, '#2a0c00'), 0, 0);              // carved holes look dark in daylight…
    const glow = document.createElement('canvas'); glow.width = W; glow.height = H;
    const gx = glow.getContext('2d'); gx.fillStyle = '#260900'; gx.fillRect(0, 0, W, H);
    gx.shadowColor = '#ff9a00'; gx.shadowBlur = 18; gx.drawImage(tinted(f, '#ffd23a'), 0, 0);   // …and glow from the candle inside
    return new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: new THREE.CanvasTexture(glow) });
  });
}
function tinted(src, color) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return c;
}
// face around (cx, cy) on the texture; about 2.8 px per degree of the pumpkin's surface
function drawPumpkinFace(x, [eyes, nose, mouth], cx, cy) {
  x.fillStyle = '#fff';
  const poly = pts => { x.beginPath(); pts.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.closePath(); x.fill(); };
  [-1, 1].forEach(o => {
    const ex = cx + o * 58, ey = cy - 38;
    if (eyes === 'tri') poly([[ex - 30, ey + 22], [ex + 30, ey + 22], [ex, ey - 28]]);
    if (eyes === 'round') { x.beginPath(); x.ellipse(ex, ey, 22, 27, 0, 0, 6.283); x.fill(); }
    if (eyes === 'angry') poly([[ex + o * 32, ey - 24], [ex - o * 26, ey], [ex + o * 6, ey + 24]]);
    if (eyes === 'happy') { x.beginPath(); x.arc(ex, ey + 14, 30, Math.PI, 0); x.arc(ex, ey + 14, 14, 0, Math.PI, true); x.fill(); }
  });
  if (nose === 'tri') poly([[cx - 14, cy + 12], [cx + 14, cy + 12], [cx, cy - 10]]);
  const my = cy + 42;
  if (mouth === 'smile' || mouth === 'teeth' || mouth === 'grin') {
    const w = mouth === 'grin' ? 112 : 88;
    x.beginPath(); x.moveTo(cx - w, my - 8); x.quadraticCurveTo(cx, my + 92, cx + w, my - 8); x.quadraticCurveTo(cx, my + 36, cx - w, my - 8); x.fill();
    x.globalCompositeOperation = 'destination-out';      // teeth stay as pumpkin skin
    if (mouth === 'teeth') { x.fillRect(cx - 34, my + 18, 20, 22); x.fillRect(cx + 16, my + 18, 20, 22); x.fillRect(cx - 9, my + 40, 18, 20); }
    if (mouth === 'grin') x.fillRect(cx - 12, my + 30, 24, 26);
    x.globalCompositeOperation = 'source-over';
  }
  if (mouth === 'zigzag') {
    const pts = [[cx - 96, my]];
    for (let k = 0; k <= 8; k++) pts.push([cx - 96 + k * 24, my + (k % 2 ? 22 : 44) + Math.sin(k / 8 * Math.PI) * 18]);
    pts.push([cx + 96, my]);
    for (let k = 8; k >= 0; k--) pts.push([cx - 96 + k * 24, my + (k % 2 ? 0 : 18) + Math.sin(k / 8 * Math.PI) * 12]);
    poly(pts);
  }
  if (mouth === 'O') { x.beginPath(); x.ellipse(cx, my + 24, 28, 34, 0, 0, 6.283); x.fill(); }
}

// a pumpkin standing on y = 0, carved face toward +z; userData.center = height of its middle
function themePumpkin(THREE, { size = 1, carved = true, color, face, shape, vine = true } = {}) {
  const g = new THREE.Group();
  shape = shape == null ? Math.floor(Math.random() * 3) : shape;
  color = color || PUMPKIN_COLORS[Math.floor(Math.random() * 3)];
  face = carved ? (face == null ? Math.floor(Math.random() * PUMPKIN_FACES.length) : face % PUMPKIN_FACES.length) : null;
  const geo = pumpkinGeometry(THREE, shape), body = new THREE.Mesh(geo, pumpkinMaterial(THREE, color, face));
  body.position.y = geo.userData.bottom; g.add(body);
  // curved stem, sometimes with a curly vine
  const k = Math.floor(Math.random() * 2);
  const stemGeo = pumpkinCached('stem' + k, () => {
    const s = new THREE.CylinderGeometry(0.022, 0.045, 0.16, 7, 6), p = s.attributes.position;
    for (let i = 0; i < p.count; i++) { const h = p.getY(i) + 0.08; p.setX(i, p.getX(i) + (k ? 1.6 : 0.9) * h * h); }
    s.computeVertexNormals(); s.translate(0, 0.07, 0); return s;
  });
  const stemMat = pumpkinCached('stemMat' + k, () => new THREE.MeshLambertMaterial({ color: k ? 0x6b5a2a : 0x4a6b2a }));
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.position.y = geo.userData.bottom + geo.userData.top - 0.01; stem.rotation.y = Math.random() * 6.283; g.add(stem);
  if (vine && Math.random() < 0.6) {
    const v = new THREE.Mesh(pumpkinCached('vine', () => new THREE.TorusGeometry(0.07, 0.007, 5, 20, Math.PI * 1.6)),
      pumpkinCached('vineMat', () => new THREE.MeshLambertMaterial({ color: 0x3d6b2a })));
    v.position.set(0.05, stem.position.y + 0.04, 0); v.rotation.set(Math.PI / 2 + 0.3, 0, Math.random() * 6.283); g.add(v);
  }
  g.scale.setScalar(size);
  g.userData.center = geo.userData.bottom * size;
  return g;
}

// a flat pumpkin for the home-screen landscape; face -1 = not carved
function svgPumpkin(cx, cy, rx, ry, face) {
  const dark = face < 0 ? '#c9551b' : '#d9571a', light = face < 0 ? '#e8742a' : '#ff7a1a';
  const sx = rx / 20, sy = ry / 14, P = (x, y) => `${(cx + x * sx).toFixed(1)},${(cy + y * sy).toFixed(1)}`;
  const faces = [
    `M${P(-10, -3)} L${P(-4, -3)} L${P(-7, -9)} Z M${P(4, -3)} L${P(10, -3)} L${P(7, -9)} Z M${P(-11, 2)} Q${P(0, 14)} ${P(11, 2)} Q${P(0, 7)} ${P(-11, 2)} Z`,
    `M${P(-11, -8)} L${P(-3, -4)} L${P(-9, -2)} Z M${P(11, -8)} L${P(3, -4)} L${P(9, -2)} Z M${P(-11, 2)} L${P(-7, 7)} L${P(-3, 4)} L${P(0, 8)} L${P(3, 4)} L${P(7, 7)} L${P(11, 2)} L${P(0, 5)} Z`,
    `M${P(-11, -3)} Q${P(-7, -10)} ${P(-3, -3)} Z M${P(3, -3)} Q${P(7, -10)} ${P(11, -3)} Z M${P(-13, 1)} Q${P(0, 15)} ${P(13, 1)} Q${P(0, 6)} ${P(-13, 1)} Z`
  ];
  const f = faces[face];
  return `<g>
    <path d="M${P(-1, -13)} Q${P(0, -19)} ${P(4, -21)} L${P(5, -19)} Q${P(2, -17)} ${P(2, -13)} Z" fill="#4a6b2a"/>
    <ellipse cx="${cx - rx * 0.45}" cy="${cy}" rx="${rx * 0.55}" ry="${ry}" fill="${dark}"/>
    <ellipse cx="${cx + rx * 0.45}" cy="${cy}" rx="${rx * 0.55}" ry="${ry}" fill="${dark}"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.55}" ry="${ry * 1.02}" fill="${light}"/>
    ${f ? `<path d="${f}" fill="#ffb000" filter="url(#pglow)"/><path d="${f}" fill="#ffe14a"/>` : ''}
  </g>`;
}

// materials and geometries a theme builds once and reuses for every monster
function themeCache(theme, build) { return theme._cache || (theme._cache = build()); }

/* ---------- things along the kart track (kart.js) ---------- */

const trackStore = {};
const trackCached = (key, build) => trackStore[key] || (trackStore[key] = build());
const trackMat = (THREE, color, basic) => trackCached('m' + color + (basic ? 'b' : ''), () => basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color }));

// a pine tree, optionally with snow on top and coloured lights
function trackPine(THREE, { snow = false, lights = false } = {}) {
  const t = new THREE.Group(), s = 1 + Math.random() * 1.4;
  const trunk = new THREE.Mesh(trackCached('trunk', () => new THREE.CylinderGeometry(0.1, 0.13, 0.6, 6)), trackMat(THREE, 0x5a3b24));
  trunk.scale.setScalar(s); trunk.position.y = 0.3 * s; t.add(trunk);
  for (let k = 0; k < 3; k++) {
    const cone = new THREE.Mesh(trackCached('cone' + k, () => new THREE.ConeGeometry(0.9 - k * 0.22, 1.1, 8)), trackMat(THREE, 0x1f5a45));
    cone.scale.setScalar(s); cone.position.y = (0.9 + k * 0.62) * s; t.add(cone);
    if (lights) {
      const n = 6 - k, off = Math.random() * 6.283, r = (0.9 - k * 0.22) * 0.75 * s;
      for (let b = 0; b < n; b++) {
        const a = off + b * 6.283 / n, bulb = new THREE.Mesh(trackCached('bulb', () => new THREE.SphereGeometry(0.06, 6, 4)),
          trackMat(THREE, [0xff4a4a, 0xffd34d, 0x4dff88, 0x5aa0ff, 0xff7be0][(b + k) % 5], true));
        bulb.scale.setScalar(s); bulb.position.set(Math.cos(a) * r, (0.7 + k * 0.62) * s, Math.sin(a) * r); t.add(bulb);
      }
    }
  }
  if (snow) {
    const cap = new THREE.Mesh(trackCached('cap', () => new THREE.ConeGeometry(0.28, 0.35, 8)), trackMat(THREE, 0xf4f8ff));
    cap.scale.setScalar(s); cap.position.y = 2.4 * s; t.add(cap);
  }
  return t;
}
// a snowman cheering along the road
function trackSnowman(THREE) {
  const g = new THREE.Group(), snow = trackMat(THREE, 0xf8fbff), coal = trackMat(THREE, 0x222222);
  [[0.45, 0.42], [0.33, 1.1], [0.24, 1.6]].forEach(([r, y]) => { const b = new THREE.Mesh(trackCached('ball' + r, () => new THREE.SphereGeometry(r, 16, 12)), snow); b.position.y = y; g.add(b); });
  [-0.08, 0.08].forEach(x => { const e = new THREE.Mesh(trackCached('eye', () => new THREE.SphereGeometry(0.035, 6, 4)), coal); e.position.set(x, 1.66, 0.21); g.add(e); });
  const nose = new THREE.Mesh(trackCached('nose', () => new THREE.ConeGeometry(0.05, 0.22, 8)), trackMat(THREE, 0xff8a1f)); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.6, 0.3); g.add(nose);
  const hat = new THREE.Mesh(trackCached('hat', () => new THREE.CylinderGeometry(0.17, 0.17, 0.3, 12)), coal); hat.position.y = 1.95; g.add(hat);
  g.scale.setScalar(1.3); return g;
}
// a bare, crooked tree
function trackBareTree(THREE) {
  const g = new THREE.Group(), mat = trackMat(THREE, 0x1a0f26), s = 1.2 + Math.random() * 1.3;
  const branch = (len, r, y, rz, ry) => {
    const m = new THREE.Mesh(trackCached('br' + len + r, () => new THREE.CylinderGeometry(r * 0.5, r, len, 5)), mat);
    const piv = new THREE.Group(); piv.position.y = y * s; piv.rotation.set(0, ry, rz); m.position.y = len / 2; piv.add(m); piv.scale.setScalar(s); g.add(piv);
  };
  branch(2.6, 0.14, 0, 0, 0);
  for (let k = 0; k < 4; k++) branch(1.0, 0.06, 1.3 + k * 0.3, 0.7 + Math.random() * 0.4, k * 1.7 + Math.random());
  return g;
}
// a candy cane stuck in the snow
function trackCandyCane(THREE) {
  const mat = trackCached('caneMat', () => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#e53935';
    for (let i = -64; i < 128; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 10, 0); x.lineTo(i + 74, 64); x.lineTo(i + 64, 64); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 4);
    return new THREE.MeshLambertMaterial({ map: t });
  });
  const g = new THREE.Group(), s = 1.4 + Math.random();
  const stick = new THREE.Mesh(trackCached('stick', () => new THREE.CylinderGeometry(0.08, 0.08, 1.6, 10)), mat); stick.position.y = 0.8; g.add(stick);
  const hook = new THREE.Mesh(trackCached('hook', () => new THREE.TorusGeometry(0.24, 0.08, 8, 16, Math.PI)), mat); hook.position.set(0.24, 1.6, 0); g.add(hook);
  g.scale.setScalar(s); return g;
}
// a present with a ribbon
function trackPresent(THREE) {
  const g = new THREE.Group(), cols = [[0xd93636, 0xffd34d], [0x3a8fd8, 0xffffff], [0x2fa86a, 0xff4a4a]][Math.floor(Math.random() * 3)];
  const w = 0.7 + Math.random() * 0.6, h = 0.5 + Math.random() * 0.5;
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), trackMat(THREE, cols[0])); b.position.y = h / 2; g.add(b);
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.18, h + 0.01, w + 0.01), trackMat(THREE, cols[1])); r1.position.y = h / 2; g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, h + 0.01, w * 0.18), trackMat(THREE, cols[1])); r2.position.y = h / 2; g.add(r2);
  return g;
}

/* ---------- which theme is active ---------- */

function themeByDate(d) {
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  const hit = Object.keys(THEMES).find(k => {
    const p = THEMES[k].period; if (!p) return false;
    const from = p.from[0] * 100 + p.from[1], to = p.to[0] * 100 + p.to[1];
    return from <= to ? md >= from && md <= to : md >= from || md <= to;   // a period may run over new year
  });
  return hit || Object.keys(THEMES)[0];
}
// the theme picked on the home screen ('auto' or empty = follow DEFAULT_THEME)
function chosenTheme() { try { return localStorage.getItem('theme') || 'auto'; } catch (e) { return 'auto'; } }
function chooseTheme(name) { try { if (name && name !== 'auto') localStorage.setItem('theme', name); else localStorage.removeItem('theme'); } catch (e) {} }

const THEME_NAME = (function () {
  const want = new URLSearchParams(location.search).get('theme');
  if (want && THEMES[want]) { chooseTheme(want); return want; }
  const stored = chosenTheme();
  if (THEMES[stored]) return stored;
  const std = typeof DEFAULT_THEME === 'string' ? DEFAULT_THEME : 'auto';   // settings.js may be missing
  return THEMES[std] ? std : themeByDate(new Date());
})();
const THEME = THEMES[THEME_NAME];

// page colors follow the theme
(function () {
  const root = document.documentElement;
  Object.keys(THEME.vars).forEach(k => root.style.setProperty(k, THEME.vars[k]));
  root.dataset.gameTheme = THEME_NAME;   // not data-theme: that one is light/dark
})();
