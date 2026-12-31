/* The Car That Changed Everything: a 1914 Model T and its assembly line in 3D. (c) 2026 ShadowDog Digital Studios. All Rights Reserved.
   Reconstruction, not a photograph. Units are metres. Loaded only when a 3D station opens.
   Modelled in Blender after the photographs and the list of operations in Arnold and Faurote, Ford Methods and the Ford Shops, 1915.
   The eight groups go on in the order that book gives. Bench positions, small parts and the room behind the line are guesses. */
import * as T from '../full-kit/three-bundle.js';

const REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const ORDER = ['frame', 'axles', 'tank', 'motor', 'dash', 'radiator', 'wheels', 'body'];
const mat = (c, r = .9, m = 0, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o || {}));

async function part(name) {
  const raw = await (await fetch(new URL('mdl/' + name + '.bin', import.meta.url))).arrayBuffer(), z = new Uint8Array(raw, 0, 2);
  const buf = z[0] === 31 && z[1] === 139 ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : raw;
  const n = new Uint32Array(buf, 0, 1)[0], o = 4 + n, H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const im = await new Promise((y, x) => { const i = new Image(); i.onload = () => y(i); i.onerror = x; i.src = new URL('mdl/' + name + '.webp', import.meta.url).href; });
  const map = new T.CanvasTexture(im); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.flipY = true;
  const K = { 0: [.9, 0], 1: [.36, 0], 2: [.28, 1], 3: [.38, 1] }, mm = {}, G = {};
  H.parts.forEach(p => {
    const pos = new Int16Array(buf, o + p.p, p.v * 4), nor = new T.BufferAttribute(new Int8Array(buf, o + p.n, p.v * 4), 4, true), uv = new T.BufferAttribute(new Uint16Array(buf, o + p.u, p.v * 2), 2, true), pa = new T.BufferAttribute(pos, 4, true), idx = new (p.b ? Uint32Array : Uint16Array)(buf, o + p.x, p.i);
    const k = p.c[0], m = mm[p.c] || (mm[p.c] = k === '6' ? new T.MeshBasicMaterial({ color: '#eaf0f1' }) : k === '5' ? mat('#cfe0e0', .05, 0, { transparent: true, opacity: .28, depthWrite: false }) : new T.MeshStandardMaterial({ map, roughness: K[k][0], metalness: K[k][1], side: p.c[1] ? T.DoubleSide : 0 }));
    const g = G[p.g] || (G[p.g] = new T.Group());
    const add = (ix, to, off) => { const q = new T.BufferGeometry(); q.setAttribute('position', pa); q.setAttribute('normal', nor); q.setAttribute('uv', uv); q.setIndex(new T.BufferAttribute(ix, 1)); const e = new T.Mesh(q, m); e.scale.setScalar(H.s); if (off) e.position.set(-off[0], -off[1], -off[2]); e.castShadow = k !== '5' && k !== '6'; e.receiveShadow = k !== '6'; to.add(e); };
    if (p.g !== 'wheels') { add(idx, g); return; }
    /* four wheels arrive as one shape; split them so each can turn on its own axle */
    if (!g.children.length) [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(c => { const w = new T.Group(); w.position.set(c[0] * 1.27, .38, c[1] * .71); g.add(w); });
    const B = [[], [], [], []]; for (let i = 0; i < idx.length; i += 3) B[(pos[idx[i] * 4] > 0 ? 2 : 0) + (pos[idx[i] * 4 + 2] > 0 ? 1 : 0)].push(idx[i], idx[i + 1], idx[i + 2]);
    B.forEach((a, i) => { const w = g.children[i]; add(new Uint32Array(a), w, w.position.toArray()); });
  });
  return G;
}
/* where each group floats when the car is taken apart, and the point a label or a close look aims at */
const BOOM = { frame: [0, 0, 0], axles: [0, -.02, 0], tank: [.25, .95, 0], motor: [-.35, .82, 0], dash: [.1, 1.05, 0], radiator: [-.95, .55, 0], wheels: [0, 0, 0], body: [.1, 2.15, 0] };
const MID = { frame: [.55, .62, .3], axles: [1.27, .4, .3], tank: [.3, .85, .3], motor: [-.8, .75, .1], dash: [-.2, 1.05, .2], radiator: [-1.27, .9, 0], wheels: [-1.27, .38, .75], body: [.35, 1.15, .5] };
const NEAR = { frame: 4.6, axles: 4.8, tank: 2.8, motor: 3.2, dash: 3.2, radiator: 2.8, wheels: 3.4, body: 6.2 };
const BAY = 3.4, LIFT = .30, stopX = i => i < 7 ? -i * BAY : -7 * BAY - 2.3, R0 = -7 * BAY + 1.7, R1 = -7 * BAY - .3;
const lift = x => x > R0 ? LIFT : x < R1 ? 0 : LIFT * (x - R1) / (R0 - R1);
const ease = t => t * t * (3 - 2 * t);

export async function create(cv, labEl, L) {
  const [CAR, B] = await Promise.all([part('t'), part('bay')]);
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'low-power' });
  R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = .92; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  const S = new T.Scene(), BG = { car: '#c4cbc8', line: '#b9bfbd' };
  { const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; S.environmentIntensity = .62; pm.dispose(); }
  S.add(new T.HemisphereLight('#f6f9ff', '#6f6a60', .72));
  const sun = new T.DirectionalLight('#fff0d8', 2.3); S.add(sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
  { const c = sun.shadow.camera; c.left = c.bottom = -3.6; c.right = c.top = 3.6; c.near = 1; c.far = 16; } sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 4;
  const cam = new T.PerspectiveCamera(34, 4 / 3, .1, 80);

  const car = new T.Group(); S.add(car); ORDER.forEach(k => car.add(CAR[k])); const wheels = CAR.wheels.children;
  const floor = new T.Mesh(new T.CircleGeometry(60, 64), mat('#8f948c', .95)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);

  /* ---------- the line: one bay repeated ---------- */
  const line = new T.Group(); S.add(line); line.visible = false;
  const inst = (g, xs) => g.children.forEach(m => { const q = new T.InstancedMesh(m.geometry, m.material, xs.length), M = new T.Matrix4(), s = m.scale.x; xs.forEach((x, i) => q.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, 0, 0))); q.receiveShadow = true; q.castShadow = g === B.rails || g === B.rack; q.frustumCulled = false; line.add(q); });
  const bays = []; for (let i = -2; i < 11; i++) bays.push(-i * BAY); inst(B.room, bays); inst(B.rails, bays.filter(x => x > -7 * BAY + .5)); B.ramp.position.x = -7 * BAY; line.add(B.ramp); inst(B.rack, [0, 1, 2, 3, 4, 5].map(i => -i * BAY));
  const copy = (k, x, y, z) => { const c = CAR[k].clone(true); c.position.set(x, y, z); c.visible = true; line.add(c); return c; };
  /* parts waiting beside the line */
  copy('frame', 0, .24, -1.78); copy('frame', 0, .44, -1.72); copy('axles', -BAY, .56, -1.75);
  [-.72, 0, .72].forEach(d => copy('tank', -2 * BAY - .3 + d, .09, -1.75)); copy('motor', -3 * BAY + .75, .32, -1.75);
  [-.55, .35].forEach(d => copy('dash', -4 * BAY + .4 + d, .21, -1.75)); [-.8, -.25, .3, .85].forEach(d => copy('radiator', -5 * BAY + 1.265 + d, .13, -1.75)); copy('wheels', -6 * BAY, 0, -1.95);
  const chainM = mat('#2b2f31', .6, .4), rope = (x, y0, y1, z) => { const c = new T.Mesh(new T.CylinderGeometry(.011, .011, 1, 6), chainM); c.scale.y = y1 - y0; c.position.set(x, (y0 + y1) / 2, z); return c; };
  /* the hoist that lowers the motor, and the slings that lower the body; both hang from the car's part while it moves */
  const sling = { motor: new T.Group(), body: new T.Group() };
  sling.motor.add(rope(-1.05, .9, 5, 0), rope(-.45, .75, 5, 0)); [[-.3, .56], [-.3, -.56], [1.3, .56], [1.3, -.56]].forEach(p => sling.body.add(rope(p[0], 1.86, 6, p[1])));
  Object.keys(sling).forEach(k => { line.add(sling[k]); sling[k].visible = false; });

  const FROM = { axles: [0, .56 - LIFT, -1.75], tank: [-.3, .09 - LIFT, -1.75], motor: [0, 1.35, 0], dash: [.4, .21 - LIFT, -1.75], radiator: [1.265, .13 - LIFT, -1.75], wheels: [0, -LIFT, -1.95], body: [0, 2.0, 0] };
  const state = { view: 'car', boom: 0, boomT: 0, pick: '', built: 8, x: 0, fly: -1, ft: 0, move: null, run: false, need: true, sh: true, az: 0, el: 0, dist: 8, taz: 0, tel: 0, tdist: 8, tx: 0, ty: 0, tz: 0, ttx: 0, tty: 0, ttz: 0 };
  function size() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); state.need = true;
  }
  function pose() {
    const lv = state.view === 'line', e = ease(state.boom);
    ORDER.forEach((k, i) => {
      const g = CAR[k], b = BOOM[k]; g.visible = lv ? i < state.built || i === state.fly : true; g.rotation.set(0, 0, 0);
      if (!lv) g.position.set(b[0] * e, b[1] * e, 0); else if (i !== state.fly) g.position.set(0, 0, 0);
      else { const f = FROM[k], t = state.ft, side = f[2] !== 0; if (side) { const up = ease(Math.min(1, t / .3)), ac = ease(Math.max(0, Math.min(1, (t - .2) / .5))), dn = ease(Math.max(0, (t - .62) / .38)); g.position.set(f[0] * (1 - ac), (f[1] + up * (.62 - f[1] * 1)) * (1 - dn), f[2] * (1 - ac)); } else g.position.set(0, f[1] * (1 - ease(t)), 0); }
    });
    wheels.forEach((w, i) => { w.position.z = (i % 2 ? 1 : -1) * (.71 + (lv ? 0 : .55 * e)); w.position.x = (i > 1 ? 1 : -1) * (1.27 + (lv ? 0 : .12 * e)); });
    if (lv) { const a = lift(state.x - 1.27), b = lift(state.x + 1.27); car.position.set(state.x, (a + b) / 2, 0); car.rotation.z = Math.atan2(b - a, 2.54); } else { car.position.set(0, 0, 0); car.rotation.z = 0; }
    ['motor', 'body'].forEach(k => { const i = ORDER.indexOf(k), s = sling[k], wait = lv && state.built === i && state.fly < 0 && !state.move, on = lv && (state.fly === i || wait); s.visible = on; if (wait) { CAR[k].visible = true; CAR[k].position.set(0, FROM[k][1], 0); } if (on) s.position.set(state.x, car.position.y + CAR[k].position.y, 0); });
    sun.position.set(state.x + (lv ? -2.2 : -4), 7.5, 5.5); sun.target.position.set(state.x, .8, 0); if (!lv) { sun.position.x = -4; sun.target.position.x = 0; }
    state.sh = state.need = true;
  }
  const tmp = new T.Vector3();
  function labels() {
    const w = cv.clientWidth, h = cv.clientHeight, on = state.view === 'car' && state.boomT > .5 && state.boom > .9;
    ORDER.forEach(k => {
      let el = labEl.querySelector('[data-k="' + k + '"]'); if (!el) { el = document.createElement('span'); el.dataset.k = k; el.textContent = L[k]; labEl.appendChild(el); }
      if (!on || (state.pick && state.pick !== k)) { el.hidden = true; return; }
      el.hidden = false; const m = MID[k], g = CAR[k].position; tmp.set(m[0] + g.x, m[1] + g.y, m[2] + g.z + (k === 'wheels' ? .55 : 0)).project(cam);
      const x = (tmp.x + 1) / 2 * w, y = (1 - tmp.y) / 2 * h, half = el.offsetWidth / 2 + 4; el.hidden = tmp.z > 1 || x < half || x > w - half || y < 26 || y > h - 30;
      el.style.transform = 'translate(-50%,-100%) translate(' + x.toFixed(1) + 'px,' + (y - 6).toFixed(1) + 'px)';
    });
  }
  function draw() {
    const ce = Math.cos(state.el); cam.position.set(state.tx + Math.sin(state.az) * ce * state.dist, state.ty + Math.sin(state.el) * state.dist, state.tz + Math.cos(state.az) * ce * state.dist); cam.lookAt(state.tx, state.ty, state.tz);
    if (state.sh) { R.shadowMap.needsUpdate = true; state.sh = false; } R.render(S, cam); labels();
  }
  let last = 0, raf = 0, done = null;
  function finishFly() { state.built = state.fly + 1; state.fly = -1; const to = state.built < 8 ? stopX(state.built) : state.x; state.move = Math.abs(to - state.x) > .01 ? { a: state.x, b: to, t: 0, d: 1.5 + Math.abs(to - state.x) * .32 } : null; if (!state.move) end(); }
  function end() { pose(); look(false, true); const f = done; done = null; if (f) f(); }
  function frame(now) {
    if (!state.run) { raf = 0; return; } raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; let busy = false;
    if (Math.abs(state.boomT - state.boom) > .001) { state.boom += Math.max(-dt * 1.1, Math.min(dt * 1.1, state.boomT - state.boom)); pose(); busy = true; }
    if (state.fly >= 0) { state.ft = Math.min(1, state.ft + dt / (state.fly === 7 ? 2.4 : 1.7)); pose(); busy = true; if (state.ft >= 1) finishFly(); }
    else if (state.move) {
      const m = state.move, x0 = state.x; m.t = Math.min(1, m.t + dt / m.d); state.x = m.a + (m.b - m.a) * ease(m.t);
      if (state.built > 6) wheels.forEach(w => { w.rotation.z -= (state.x - x0) / .38; }); pose(); state.ttx = state.x; busy = true; if (m.t >= 1) { state.move = null; end(); }
    }
    const dc = Math.abs(state.taz - state.az) + Math.abs(state.tel - state.el) + Math.abs(state.tdist - state.dist) / 10 + Math.abs(state.ttx - state.tx) + Math.abs(state.tty - state.ty) + Math.abs(state.ttz - state.tz);
    if (dc > .002) { const k = Math.min(1, dt * (REDUCE ? 60 : 5)); ['az', 'el', 'dist'].forEach(n => { state[n] += (state['t' + n] - state[n]) * k; }); ['x', 'y', 'z'].forEach(n => { state['t' + n] += (state['tt' + n] - state['t' + n]) * k; }); busy = true; }
    if (busy || state.need) { state.need = false; draw(); }
  }
  /* wide pictures need less distance than tall ones */
  const fit = () => Math.max(1, Math.min(1.35, 1.25 / (cam.aspect || 1.33)));
  function aim(p, snap) { state.ttx = p[0]; state.tty = p[1]; state.ttz = p[2]; if (p[3] != null) { state.taz = p[3]; state.tel = p[4]; } state.tdist = p[5]; if (snap || REDUCE) { state.tx = p[0]; state.ty = p[1]; state.tz = p[2]; state.az = state.taz; state.el = state.tel; state.dist = p[5]; } state.need = true; }
  function look(snap, keep) {
    if (state.view === 'line') { const w = state.built === 7; return aim([state.x, w ? 1.55 : 1.0, -.35, keep ? null : -.62, .16, (w ? 8.4 : 6.7) * fit()], snap); }
    if (state.pick) { const m = MID[state.pick], b = BOOM[state.pick], e = state.boomT; return aim([m[0] + b[0] * e, m[1] + b[1] * e, m[2] * .5, null, null, NEAR[state.pick] * fit()], snap); }
    aim(state.boomT ? [0, 1.75, 0, keep ? null : -.62, .14, 11.2 * fit()] : [.05, .98, 0, keep ? null : -.62, .15, 7.0 * fit()], snap);
  }
  const ro = new ResizeObserver(size); ro.observe(cv);
  let px = null, py = null;
  cv.addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
  cv.addEventListener('pointermove', e => { if (px == null) return; api.turn((px - e.clientX) * .008, (e.clientY - py) * .004); px = e.clientX; py = e.clientY; });
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { px = null; }));
  cv.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowLeft') api.turn(-.25, 0); else if (k === 'ArrowRight') api.turn(.25, 0); else if (k === 'ArrowUp') api.turn(0, .1); else if (k === 'ArrowDown') api.turn(0, -.1); else if (k === '+' || k === '=') api.zoom(-1); else if (k === '-') api.zoom(1); else return; e.preventDefault(); });

  const api = {
    start() { if (state.run) return; state.run = true; state.need = true; size(); last = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { state.run = false; },
    /* inside the factory the camera stays on the open side of the line */
    turn(a, e) { state.taz += a; if (state.view === 'line') state.taz = Math.max(-1.25, Math.min(1.1, state.taz)); state.tel = Math.max(.03, Math.min(state.view === 'line' ? .5 : 1.3, state.tel + (e || 0))); state.need = true; },
    zoom(d) { state.tdist = Math.max(2.2, Math.min(state.view === 'line' ? 10 : 16, state.tdist * (d > 0 ? 1.15 : 1 / 1.15))); state.need = true; },
    view(v, snap) { size(); state.view = v; line.visible = v === 'line'; floor.visible = v !== 'line'; R.setClearColor(BG[v]); S.fog = v === 'line' ? new T.Fog(BG.line, 16, 34) : new T.Fog(BG.car, 13, 42); state.fly = -1; state.move = null; done = null; wheels.forEach(w => { w.rotation.z = 0; }); if (v === 'line') { state.pick = ''; state.x = stopX(Math.min(7, state.built)); } pose(); look(snap); },
    boom(on, snap) { state.boomT = on ? 1 : 0; state.pick = ''; if (snap || REDUCE) { state.boom = state.boomT; pose(); } look(false, true); },
    pick(k) { state.pick = k || ''; look(false, true); },
    /* n groups are on the car; the line waits at the next stop */
    built(n) { state.built = n; state.fly = -1; state.move = null; done = null; if (state.view === 'line') { state.x = stopX(Math.min(7, n)); pose(); look(true, true); } },
    add(cb) { if (state.fly >= 0 || state.move || state.built > 7) return false; done = cb || null; if (REDUCE) { state.built++; state.x = stopX(Math.min(7, state.built)); look(true, true); end(); return true; } state.fly = state.built; state.ft = 0; state.need = true; return true; },
    busy() { return state.fly >= 0 || !!state.move; },
    snap(w) { draw(); const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * cv.height / cv.width); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .9); },
    dispose() { api.stop(); ro.disconnect(); R.dispose(); }
  };
  api.view('car', true); return api;
}
