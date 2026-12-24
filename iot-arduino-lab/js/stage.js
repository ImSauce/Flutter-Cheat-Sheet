/* Spark Lab – the 3D stage: camera, picking, wires, labels, simulation bridge. */
(function (root) {
'use strict';
const T = THREE, SP = SparkParts;
const V3 = (x, y, z) => new T.Vector3(x, y, z);
const ease = t => 1 - Math.pow(1 - t, 3);
const easeBack = t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

class AudioOut {
  constructor() { this.ctx = null; this.osc = {}; this.muted = false; }
  resume() {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { /* no audio */ }
  }
  set(id, f) {
    if (!this.ctx) return;
    if (this.muted) f = 0;
    let o = this.osc[id];
    if (f > 0) {
      if (!o) { const osc = this.ctx.createOscillator(), gain = this.ctx.createGain(); osc.type = 'square'; gain.gain.value = 0; osc.connect(gain); gain.connect(this.ctx.destination); osc.start(); o = this.osc[id] = { osc, gain }; }
      o.osc.frequency.setTargetAtTime(Math.max(20, Math.min(f, 12000)), this.ctx.currentTime, 0.005);
      o.gain.gain.setTargetAtTime(0.045, this.ctx.currentTime, 0.01);
    } else if (o) o.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
  }
  silence() { for (const k in this.osc) this.osc[k].gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.01); }
}

class Stage {
  constructor(container, opts) {
    opts = opts || {};
    this.el = container; this.listeners = {}; this.parts = {}; this.wires = {}; this.board = null; this.bb = null;
    this.sim = null; this.env = { light: 1, temp: 24, dist: 60 };
    this.audio = new AudioOut();
    this.spin = false; this.time = 0; this.hover = null; this.labels = []; this.particles = []; this.packets = [];
    this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.toneMapping = T.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.canvas = this.renderer.domElement; this.canvas.className = 'stage-canvas'; container.appendChild(this.canvas);
    this.overlay = document.createElement('div'); this.overlay.className = 'stage-overlay'; container.appendChild(this.overlay);
    this.tip = document.createElement('div'); this.tip.className = 'stage-tip'; container.appendChild(this.tip);
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(38, 1, 0.1, 300);
    this.cam = { t: V3(5, 0, 0), d: 30, az: 0.1, el: 0.85 }; this.goal = { t: V3(5, 0, 0), d: 30, az: 0.1, el: 0.85 };
    this.hemi = new T.HemisphereLight('#d6e4ff', '#2b3342', 0.95); this.scene.add(this.hemi);
    const sun = new T.DirectionalLight('#fff4e5', 2.1); sun.position.set(10, 22, 12); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 70; sun.shadow.bias = -0.0004; sun.shadow.radius = 3;
    this.scene.add(sun); this.sun = sun;
    const fill = new T.DirectionalLight('#9fc4ff', 0.6); fill.position.set(-12, 8, -8); this.scene.add(fill);
    const floor = new T.Mesh(new T.PlaneGeometry(120, 120), new T.ShadowMaterial({ opacity: 0.38 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.userData.noPick = true; this.scene.add(floor);
    const grid = new T.GridHelper(90, 90, 0x3f7a5d, 0x24402f); grid.material.transparent = true; grid.material.opacity = 0.22; grid.position.y = -0.002; grid.userData.noPick = true; this.scene.add(grid);
    this.root = new T.Group(); this.scene.add(this.root);
    this.ray = new T.Raycaster(); this.ptr = new T.Vector2();
    this._bindPointer(); this._bindResize();
    this.last = performance.now(); this.running = true;
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  on(ev, fn) { (this.listeners[ev] || (this.listeners[ev] = [])).push(fn); return this; }
  emit(ev, a, b) { (this.listeners[ev] || []).forEach(f => f(a, b)); }

  /* ---------- loading a scene ---------- */
  clear() {
    while (this.root.children.length) { const c = this.root.children.pop(); c.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    this.parts = {}; this.wires = {}; this.board = null; this.bb = null; this.hover = null; this.labelsClear(); this.particles = []; this.packets = [];
    this.audio.ctx && this.audio.silence(); this.armed = []; this.selected = null;
    this.tip.style.display = 'none';
  }
  load(def, sim) {
    this.clear(); this.def = def; this.sim = sim; this.spin = !!def.spin;
    this.env = Object.assign({ light: 1, temp: 24, dist: 60 }, def.env || {});
    this.applyEnv();
    // board
    if (def.board !== null && def.board !== false) {
      const b = (def.board === 'esp32' ? SP.buildEsp32 : SP.buildUno)({ id: 'board' });
      this.board = { id: 'board', def: { id: 'board', type: def.board || 'uno' }, type: def.board || 'uno', group: b.group, anchors: b.anchors, powered: def.powered !== false, shown: true, state: {} };
      this.root.add(b.group); b.group.traverse(o => { if (o.isMesh && !o.userData.pid) o.userData.pid = 'board'; });
      const cab = b.group.userData.cable;
      cab.visible = def.cable !== false;
      if (def.powered === false) { cab.position.x = cab.userData.out; cab.userData.plugged = 0; } else { cab.position.x = cab.userData.inn; cab.userData.plugged = 1; }
      this.board.group.updateMatrixWorld(true);
    }
    if (def.bb) {
      const b = SP.buildBreadboard({ id: 'bb' });
      this.bb = { id: 'bb', def: { id: 'bb', type: 'bb' }, type: 'bb', group: b.group, anchors: {}, shown: true, state: {} };
      this.root.add(b.group); b.group.traverse(o => { if (o.isMesh) o.userData.pid = 'bb'; });
      if (def.bb === 'hidden') b.group.visible = false;
    }
    (def.parts || []).forEach(p => this.addPart(p));
    this.root.updateMatrixWorld(true);
    (def.wires || []).forEach(w => this.addWire(w));
    this.bindInputs();
    this.setLabels(def.labels || []);
    this.flyTo(def.cam || 'all', true);
  }
  resolve(spec) {
    if (Array.isArray(spec)) return V3(spec[0], spec[1], spec[2]);
    if (spec && spec.isVector3) return spec.clone();
    if (typeof spec !== 'string') throw new Error('bad anchor ' + spec);
    if (spec.startsWith('board:')) {
      const k = spec.slice(6); if (!this.board) throw new Error('no board for ' + spec);
      const a = this.board.anchors[k]; if (!a) throw new Error('no pin ' + k + ' on board');
      return this.board.group.localToWorld(a.clone());
    }
    if (spec.startsWith('bb:')) return SP.bbHole(spec.slice(3));
    const i = spec.indexOf('.'); const id = spec.slice(0, i), nm = spec.slice(i + 1);
    const part = this.parts[id]; if (!part) throw new Error('no part ' + id);
    const a = part.anchors[nm]; if (!a) throw new Error('no anchor ' + spec);
    part.group.updateMatrixWorld(true);
    return part.group.localToWorld(a.clone());
  }
  addPart(def) {
    const build = SparkParts.CATALOG[def.type]; if (!build) throw new Error('unknown part ' + def.type);
    const free = Array.isArray(def.at);
    const ctx = { free, pos: s => this.resolve(s), stage: this };
    const r = build(def, ctx);
    const part = { id: def.id, def, type: def.type, group: r.group, anchors: r.anchors, impl: r, state: {}, ready: true, shown: !def.hidden, anim: null, stage: this };
    if (def.at !== undefined && !r.world) {
      const p = this.resolve(def.at);
      r.group.position.copy(p);
      if (def.rot) r.group.rotation.y = def.rot * Math.PI / 180;
      if (def.scale) r.group.scale.setScalar(def.scale);
    }
    part.base = r.group.position.clone();
    SP.tagAll(r.group, def.id);
    r.group.traverse(o => { if (o.isMesh && !o.userData.pid) o.userData.pid = def.id; });
    r.group.visible = part.shown;
    this.root.add(r.group); this.parts[def.id] = part;
    if (r.init) r.init(part);
    return part;
  }
  addWire(w) {
    const A = this.resolve(w.a), B = this.resolve(w.b);
    const dist = A.distanceTo(B); const lift = w.lift !== undefined ? w.lift : T.MathUtils.clamp(0.55 + dist * 0.2, 0.7, 3.6);
    const mid = A.clone().add(B).multiplyScalar(0.5);
    const pts = [A.clone().add(V3(0, 0.25, 0)), A.clone().add(V3(0, lift * 0.75, 0)), mid.clone().add(V3(0, lift + (w.bow || 0) * 0.3, w.bow || 0)), B.clone().add(V3(0, lift * 0.75, 0)), B.clone().add(V3(0, 0.25, 0))];
    const curve = new T.CatmullRomCurve3(pts, false, 'centripetal');
    const seg = 56, rad = 8;
    const geo = new T.TubeGeometry(curve, seg, 0.075, rad, false);
    const mat = SP.M(w.color || '#e33', { r: 0.45 });
    const g = new T.Group(); const tube = new T.Mesh(geo, mat); tube.castShadow = true; tube.userData.noPick = true; g.add(tube);
    const mkTip = p => { const t = SP.cyl(0.055, 0.055, 0.6, '#c9ccd2', { seg: 8, m: 0.9 }); t.position.copy(p).add(V3(0, -0.1, 0)); t.userData.noPick = true; g.add(t); return t; };
    const tA = mkTip(A), tB = mkTip(B);
    const sleeve = p => { const s = SP.cyl(0.13, 0.13, 0.4, w.color || '#e33', { seg: 12 }); s.position.copy(p).add(V3(0, 0.3, 0)); s.userData.noPick = true; g.add(s); return s; };
    const sA = sleeve(A), sB = sleeve(B);
    g.visible = false; this.root.add(g);
    const wire = { id: w.id, def: w, group: g, geo, total: geo.index.count, seg, rad, prog: 0, on: false, dir: 0, tips: [tA, tB, sA, sB], A, B, hot: [] };
    geo.setDrawRange(0, 0);
    this.wires[w.id] = wire;
    if (!w.hidden) { wire.on = true; wire.prog = 1; g.visible = true; geo.setDrawRange(0, wire.total); }
    return wire;
  }
  /* animate a wire being plugged in */
  connectWire(id, animate) {
    const w = this.wires[id]; if (!w || w.on) return;
    this.disarm(id);
    w.on = true; w.group.visible = true;
    if (animate === false) { w.prog = 1; w.geo.setDrawRange(0, w.total); w.dir = 0; }
    else { w.dir = 1; }
    this.emit('wirechange', id);
  }
  disconnectWire(id) { const w = this.wires[id]; if (!w) return; w.on = false; w.dir = -1; this.emit('wirechange', id); }
  /* show glowing "click here" ends for a wire */
  arm(id) {
    const w = this.wires[id]; if (!w || w.on) return;
    if (w.hot.length) return;
    [w.A, w.B].forEach(p => {
      const m = new T.Mesh(new T.SphereGeometry(0.34, 16, 16), new T.MeshBasicMaterial({ color: '#34e0a1', transparent: true, opacity: 0.9, depthTest: false }));
      m.position.copy(p).add(V3(0, 0.3, 0)); m.renderOrder = 10; m.userData.hot = id; m.userData.pid = '@hot'; this.root.add(m); w.hot.push(m);
    });
    const line = new T.Line(new T.BufferGeometry().setFromPoints([w.A.clone().add(V3(0, 0.3, 0)), w.B.clone().add(V3(0, 0.3, 0))]), new T.LineDashedMaterial({ color: '#34e0a1', dashSize: 0.25, gapSize: 0.2, depthTest: false, transparent: true, opacity: 0.8 }));
    line.computeLineDistances(); line.renderOrder = 9; line.userData.noPick = true; this.root.add(line); w.hot.push(line);
    this.armed.push(id);
  }
  disarm(id) { const w = this.wires[id]; if (!w) return; w.hot.forEach(m => { this.root.remove(m); }); w.hot = []; this.armed = this.armed.filter(x => x !== id); }
  disarmAll() { this.armed.slice().forEach(id => this.disarm(id)); }
  showPart(id, animate) {
    const p = this.parts[id]; if (!p || p.shown) return;
    p.shown = true; p.group.visible = true; p.anim = animate === false ? null : { t: 0 };
    this.emit('partshown', id);
  }
  hidePart(id) { const p = this.parts[id]; if (!p) return; p.shown = false; p.group.visible = false; }
  setPartState(id, st) { const p = this.parts[id]; if (p) Object.assign(p.state, st); }
  reset(def) { // restore a scene's initial reveal state without rebuilding
    this.load(def || this.def, this.sim);
  }
  setEnv(e) { Object.assign(this.env, e); this.applyEnv(); this.emit('env', this.env); }
  applyEnv() {
    const l = this.env.light; const k = T.MathUtils.clamp(l, 0, 1);
    this.renderer.toneMappingExposure = 0.5 + 0.6 * k;
    this.hemi.intensity = 0.25 + 0.7 * k; this.sun.intensity = 0.45 + 1.7 * k;
    this.el.classList.toggle('dim', k < 0.5);
  }
  /* ---------- sim bridge ---------- */
  bindInputs() {
    const sim = this.sim; if (!sim) return;
    sim.inputs = {};
    sim.cfg.adcMax = this.def.board === 'esp32' ? 4095 : 1023; sim.cfg.vref = this.def.board === 'esp32' ? 3.3 : 5; sim.cfg.ledPin = this.def.board === 'esp32' ? 2 : 13;
    for (const id in this.parts) {
      const p = this.parts[id]; if (!p.impl.provider) continue;
      const fn = p.impl.provider(p, sim, this);
      const pin = p.type === 'ultra' ? p.def.echo : p.def.pin;
      if (pin !== undefined) sim.inputs[sim.pinNum(pin)] = fn;
    }
  }
  /* ---------- camera ---------- */
  frameAll() {
    const box = new T.Box3();
    if (this.board) { const w = this.def.board === 'esp32' ? 4.3 : 4.4, d = this.def.board === 'esp32' ? 2.2 : 3.2; box.expandByPoint(V3(-w, 0, -d)); box.expandByPoint(V3(w, 1.5, d)); }
    if (this.bb) box.expandByObject(this.bb.group);
    for (const id in this.parts) { const p = this.parts[id]; if (p.def.cam === false) continue; const b2 = new T.Box3().setFromObject(p.group); if (isFinite(b2.min.x)) box.union(b2); }
    const c = box.getCenter(V3(0, 0, 0)), s = box.getSize(V3(0, 0, 0));
    const asp = this.camera.aspect || 1.6, tf = Math.tan(T.MathUtils.degToRad(this.camera.fov / 2));
    const el = 0.92; const dW = s.x / (2 * tf * asp), dH = (s.z * Math.sin(el) + s.y * Math.cos(el)) / (2 * tf);
    return { t: V3(c.x, 0, c.z + 0.0), d: Math.max(dW, dH) * 1.18 + 4, az: 0.0, el };
  }
  flyTo(spec, instant) {
    let g;
    if (spec === 'all') g = this.frameAll();
    else if (typeof spec === 'string' && spec.startsWith('part:')) {
      const p = this.parts[spec.slice(5)]; if (!p) return;
      p.group.updateMatrixWorld(true);
      const c = p.anchors.body ? p.group.localToWorld(p.anchors.body.clone()) : p.group.position.clone();
      g = { t: c, d: (p.def.camD || 11), az: 0.35, el: 0.7 };
    } else if (typeof spec === 'string' && spec.startsWith('board:')) {
      const a = this.resolve(spec); g = { t: a, d: 9, az: 0, el: 0.95 };
    } else if (typeof spec === 'string' && spec.startsWith('bb:')) {
      const a = this.resolve(spec); g = { t: a, d: 10, az: 0, el: 1.0 };
    } else if (spec === 'board') { const f = this.frameAll(); g = { t: V3(0, 0, 0), d: 17, az: 0.05, el: 0.95 }; void f; }
    else if (spec === 'bbview') { g = { t: V3(SP.BB.x, 0, 0), d: 17, az: 0.0, el: 1.0 }; }
    else if (spec && spec.t) g = { t: V3(spec.t[0], spec.t[1], spec.t[2]), d: spec.d, az: (spec.az || 0) * Math.PI / 180, el: (spec.el !== undefined ? spec.el : 55) * Math.PI / 180 };
    else g = this.frameAll();
    if (g.el > 1.45) g.el = 1.45;
    this.goal = g; if (instant) { this.cam = { t: g.t.clone(), d: g.d, az: g.az, el: g.el }; }
  }
  /* ---------- labels ---------- */
  labelsClear() { this.labels.forEach(l => l.el.remove()); this.labels = []; }
  setLabels(list) {
    this.labelsClear();
    list.forEach(l => {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'slabel' + (l.dot ? ' dot' : '') + (l.cls ? ' ' + l.cls : '');
      el.innerHTML = '<i></i><span>' + l.t + '</span>';
      el.addEventListener('click', e => { e.stopPropagation(); this.emit('label', l); });
      el.addEventListener('pointerdown', e => e.stopPropagation());
      this.overlay.appendChild(el); this.labels.push({ def: l, el });
    });
  }
  updateLabels() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    this.labels.forEach(l => {
      let p; try { p = this.resolve(l.def.a); } catch (e) { l.el.style.display = 'none'; return; }
      if (l.def.show && !l.def.show()) { l.el.style.display = 'none'; return; }
      if (l.def.part && this.parts[l.def.part] && !this.parts[l.def.part].shown) { l.el.style.display = 'none'; return; }
      p.project(this.camera);
      if (p.z > 1 || p.z < -1) { l.el.style.display = 'none'; return; }
      l.el.style.display = ''; l.el.style.transform = 'translate(' + ((p.x * 0.5 + 0.5) * w) + 'px,' + ((-p.y * 0.5 + 0.5) * h) + 'px)';
    });
  }
  /* ---------- effects ---------- */
  puff(pos, color, n) {
    for (let i = 0; i < (n || 10); i++) {
      const s = SP.glowSprite(color || '#555', 1.2); s.material.opacity = 0.7; s.material.blending = T.NormalBlending;
      s.position.copy(pos).add(V3((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4)); this.root.add(s);
      this.particles.push({ s, v: V3((Math.random() - 0.5) * 0.4, 1.2 + Math.random(), (Math.random() - 0.5) * 0.4), life: 1.4 + Math.random() * 0.6, age: 0 });
    }
  }
  packet(fromSpec, toSpec, color) {
    const A = this.resolve(fromSpec), B = this.resolve(toSpec);
    const s = SP.glowSprite(color || '#5ad1ff', 1.1); s.material.opacity = 1; this.root.add(s);
    const mid = A.clone().add(B).multiplyScalar(0.5).add(V3(0, 2.5, 0));
    this.packets.push({ s, curve: new T.QuadraticBezierCurve3(A, mid, B), t: 0 });
  }
  /* ---------- pointer handling ---------- */
  _bindPointer() {
    const c = this.canvas; const pts = new Map(); let mode = null, moved = 0, down = null, pinch = 0;
    const setPtr = e => { const r = c.getBoundingClientRect(); this.ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
    const pick = () => {
      this.camera.updateMatrixWorld(); this.ray.setFromCamera(this.ptr, this.camera);
      const objs = [];
      this.root.traverse(o => {
        if ((o.isMesh) && !o.userData.noPick) { let v = true, a = o; while (a) { if (!a.visible) { v = false; break; } a = a.parent; } if (v) objs.push(o); }
      });
      const hits = this.ray.intersectObjects(objs, false);
      return hits.length ? hits : [];
    };
    const partOf = o => o && o.userData.pid ? (o.userData.pid === 'board' ? this.board : o.userData.pid === 'bb' ? this.bb : o.userData.pid === '@hot' ? null : this.parts[o.userData.pid]) : null;
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('pointerdown', e => {
      c.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0;
      this.audio.resume();
      if (pts.size === 2) { const a = [...pts.values()]; pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); mode = 'pinch'; return; }
      setPtr(e); const hits = pick(); const h = hits[0];
      down = { x: e.clientX, y: e.clientY, hit: h, btn: e.button };
      if (h && h.object.userData.hot) { mode = 'hot'; return; }
      const part = h && partOf(h.object);
      if (part && h.object.userData.press && part.impl.down) { mode = 'press'; this.active = part; part.impl.down(part, this.sim, this); return; }
      if (part && h.object.userData.drag && part.impl.move) { mode = 'drag'; this.active = part; return; }
      mode = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit';
    });
    c.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId);
      if (!p) { if (!mode) this._hover(e, pick, partOf, setPtr); return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (mode === 'pinch' && pts.size === 2) { const a = [...pts.values()]; const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); this.goal.d = T.MathUtils.clamp(this.goal.d * (pinch / d), 4, 70); this.cam.d = this.goal.d; pinch = d; return; }
      if (mode === 'orbit') { this.goal.az -= dx * 0.008; this.goal.el = T.MathUtils.clamp(this.goal.el + dy * 0.008, 0.12, 1.5); this.cam.az = this.goal.az; this.cam.el = this.goal.el; this.cam.d = this.goal.d; this.cam.t.copy(this.goal.t); }
      else if (mode === 'pan') { const k = this.cam.d * 0.0016; const right = V3(Math.cos(this.cam.az), 0, -Math.sin(this.cam.az)), fwd = V3(-Math.sin(this.cam.az), 0, -Math.cos(this.cam.az)); this.goal.t.addScaledVector(right, -dx * k).addScaledVector(fwd, dy * k); this.cam.t.copy(this.goal.t); }
      else if (mode === 'drag' && this.active) { this.active.impl.move(this.active, dx, dy, this); }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (mode === 'press' && this.active) { this.active.impl.up && this.active.impl.up(this.active, this.sim, this); this.active = null; }
      else if (mode === 'drag') { this.active = null; }
      else if ((mode === 'orbit' || mode === 'pan' || mode === 'hot') && moved < 6 && down) { this._click(down.hit, partOf); }
      if (!pts.size) mode = null; else if (pts.size === 1 && mode === 'pinch') mode = 'orbit';
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); this.goal.d = T.MathUtils.clamp(this.goal.d * Math.exp(e.deltaY * 0.0012), 4, 70); this.cam.d = this.goal.d; }, { passive: false });
    c.addEventListener('pointerleave', () => { if (!mode) { this.tip.style.display = 'none'; this.hover = null; this.canvas.style.cursor = ''; } });
  }
  _hover(e, pick, partOf, setPtr) {
    setPtr(e); const hits = pick(); const h = hits[0]; const part = h && partOf(h.object);
    let cur = '';
    if (h && h.object.userData.hot) cur = 'pointer';
    else if (part && part !== this.board && part !== this.bb) {
      cur = (h.object.userData.press || h.object.userData.drag) ? 'grab' : 'pointer';
      const r = this.el.getBoundingClientRect(); const info = SparkParts.INFO[part.type] || {};
      this.tip.textContent = info.name || part.type; this.tip.style.display = 'block'; this.tip.style.transform = 'translate(' + (e.clientX - r.left + 14) + 'px,' + (e.clientY - r.top + 12) + 'px)';
    } else if (part === this.board || part === this.bb) { cur = 'pointer'; this.tip.style.display = 'none'; }
    else this.tip.style.display = 'none';
    this.hover = part && part !== this.board && part !== this.bb ? part : null;
    this.canvas.style.cursor = cur;
  }
  _click(h, partOf) {
    if (!h) return;
    if (h.object.userData.hot) { this.connectWire(h.object.userData.hot, true); this.emit('hotclick', h.object.userData.hot); return; }
    const part = partOf(h.object); if (!part) return;
    if (h.object.userData.cable && this.board) { this.board.powered = !this.board.powered; this.emit('usb', this.board.powered); return; }
    if (part === this.board) { this.emit('part', part); return; }
    if (part === this.bb) {
      const local = this.bb.group.worldToLocal(h.point.clone()); const col = T.MathUtils.clamp(Math.round(local.x / SP.P + 10.5), 1, 20);
      const lz = local.z + 1.0; // breadboard local z + centre => 'lz'
      const hl = this.bb.group.userData.hl; hl.visible = true;
      const rail = lz < -2.2 || lz > 4.2;
      if (rail) { hl.scale.set(20 * 0.5 / (SP.P * 0.9), 1, 1); hl.position.set(0, 0.52, (lz < 0 ? -2.75 : 4.75) - 1.0); this.bbSel = { rail: true }; }
      else { hl.scale.set(1, 1, 1); hl.position.set((col - 10.5) * SP.P, 0.52, (lz < 1 ? -0.5 : 2.5) - 1.0); this.bbSel = { col, half: lz < 1 ? 'top' : 'bottom' }; }
      this.bbSelAt = this.time;
      this.emit('bbclick', this.bbSel); return;
    }
    if (part.impl && part.impl.click) part.impl.click(part, h, this);
    this.selected = part.id;
    this.emit('part', part);
  }
  /* ---------- main loop ---------- */
  _bindResize() {
    const rs = () => { const w = this.el.clientWidth || 600, h = this.el.clientHeight || 400; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.sized = true; };
    this._rs = rs; new ResizeObserver(rs).observe(this.el); rs();
  }
  destroy() { this.dead = true; try { this.audio.ctx && this.audio.ctx.close(); this.renderer.dispose(); this.renderer.forceContextLoss(); } catch (e) { /* ignore */ } this.canvas.remove(); this.overlay.remove(); this.tip.remove(); }
  loop(now) {
    if (this.dead) return;
    requestAnimationFrame(this.loop);
    const dt = Math.min(64, now - this.last); this.last = now;
    if (!this.el.offsetParent) return;      // hidden tab
    this.time += dt / 1000;
    if (this.onFrame) this.onFrame(dt);
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  }
  update(dt) {
    const sim = this.sim;
    // camera easing
    const k = 1 - Math.pow(0.0015, dt / 1000);
    if (this.spin && !this.active) this.goal.az += dt * 0.00045;
    const c = this.cam, g = this.goal;
    c.t.lerp(g.t, k); c.d += (g.d - c.d) * k; c.az += (g.az - c.az) * k; c.el += (g.el - c.el) * k;
    this.camera.position.set(c.t.x + c.d * Math.sin(c.az) * Math.cos(c.el), c.t.y + c.d * Math.sin(c.el), c.t.z + c.d * Math.cos(c.az) * Math.cos(c.el));
    this.camera.lookAt(c.t);
    // board
    const b = this.board;
    if (b) {
      const ud = b.group.userData, cab = ud.cable;
      const tgt = b.powered ? cab.userData.inn : cab.userData.out;
      cab.position.x += (tgt - cab.position.x) * (1 - Math.pow(0.0005, dt / 1000));
      const live = b.powered && cab.position.x > cab.userData.inn - 0.25;
      ud.ledON.emissiveIntensity = live ? 2.2 : 0;
      const lp = sim ? (sim.out[sim.cfg.ledPin] || 0) : 0;
      ud.ledL.emissiveIntensity = live ? lp * 2.6 : 0;
      if (sim && sim.stat.serial !== b.lastSer) { b.lastSer = sim.stat.serial; b.txT = this.time; }
      ud.ledTX.emissiveIntensity = (b.txT && this.time - b.txT < 0.12 && live) ? 2.4 : 0;
      b.group.userData.live = live;
      if (b.type === 'esp32' && sim) this._wifiFx(b, dt);
    }
    // readiness
    const poweredOk = !b || (b.group.userData.live || !this.def.cable);
    for (const id in this.parts) {
      const p = this.parts[id]; let ok = true;
      for (const wid in this.wires) { const w = this.wires[wid]; if ([].concat(w.def.for || []).includes(id) && !(w.on && w.prog >= 1)) { ok = false; break; } }
      if (p.def.needs) for (const wid of p.def.needs) { const w = this.wires[wid]; if (!w || !(w.on && w.prog >= 1)) ok = false; }
      p.ready = ok && poweredOk && !(p.state.removed);
      // reveal animation
      if (p.anim) {
        p.anim.t += dt / 650; const u = Math.min(1, p.anim.t);
        p.group.position.y = p.base.y + (1 - easeBack(u)) * 4.5 * (1 - 0);
        if (!p.impl.world) p.group.scale.setScalar((p.def.scale || 1) * (0.6 + 0.4 * ease(u)));
        if (u >= 1) { p.group.position.y = p.base.y; p.anim = null; }
      }
      if (p.state.removeAnim !== undefined) { p.state.removeAnim += dt / 1000; p.group.position.y = p.base.y + p.state.removeAnim * 9; p.group.rotation.z = p.state.removeAnim * 4; if (p.state.removeAnim > 0.9) { p.group.visible = false; p.state.removeAnim = undefined; } }
      if (p.shown && p.impl.tick) p.impl.tick(p, sim, dt, this);
      // hover bump
      if (!p.impl.world && !p.anim) {
        const s0 = p.def.scale || 1, want = s0 * (this.hover === p ? 1.07 : 1); const cs = p.group.scale.x; p.group.scale.setScalar(cs + (want - cs) * 0.3);
      }
    }
    // wires
    for (const id in this.wires) {
      const w = this.wires[id];
      if (w.dir !== 0) {
        w.prog = T.MathUtils.clamp(w.prog + w.dir * dt / 750, 0, 1);
        const n = Math.floor(ease(w.prog) * w.seg) * w.rad * 6; w.geo.setDrawRange(0, n);
        if (w.prog >= 1 || w.prog <= 0) { if (w.prog <= 0) w.group.visible = false; w.dir = 0; if (w.on) { this.emit('wired', id); } }
      }
      if (w.hot.length) w.hot.forEach(m => { if (m.isMesh) { const s = 1 + Math.sin(this.time * 6) * 0.22; m.scale.setScalar(s); } else if (m.material) m.material.opacity = 0.5 + 0.4 * Math.sin(this.time * 6); });
    }
    // breadboard highlight fade
    if (this.bb && this.bb.group.userData.hl.visible && this.time - this.bbSelAt > 4) this.bb.group.userData.hl.visible = false;
    if (this.bb) this.bb.group.userData.hl.material.emissiveIntensity = 0.5 + 0.4 * Math.sin(this.time * 6);
    // particles
    this.particles = this.particles.filter(p => { p.age += dt / 1000; p.s.position.addScaledVector(p.v, dt / 1000); p.s.material.opacity = Math.max(0, 0.7 * (1 - p.age / p.life)); p.s.scale.setScalar(1.2 + p.age * 1.6); if (p.age >= p.life) { this.root.remove(p.s); return false; } return true; });
    this.packets = this.packets.filter(p => { p.t += dt / 1300; if (p.t >= 1) { this.root.remove(p.s); return false; } p.s.position.copy(p.curve.getPoint(p.t)); return true; });
    this.updateLabels();
  }
  _wifiFx(b, dt) {
    const sim = this.sim; const st = sim.wifi.state;
    if (!b.rings) {
      b.rings = []; for (let i = 0; i < 3; i++) { const r = new T.Mesh(new T.TorusGeometry(1, 0.03, 8, 40, Math.PI), new T.MeshBasicMaterial({ color: '#4dd2ff', transparent: true, opacity: 0 })); r.userData.noPick = true; r.rotation.x = -Math.PI / 2; this.root.add(r); b.rings.push(r); }
    }
    const A = b.group.localToWorld(b.anchors.antenna.clone());
    const show = st === 3 || sim.wifi.pending;
    b.rings.forEach((r, i) => { const ph = ((this.time * 0.7 + i / 3) % 1); r.position.copy(A).add(V3(0, 0.3 + ph * 0.3, 0)); r.rotation.set(-Math.PI / 2, 0, 0); r.scale.setScalar(0.5 + ph * 1.8); r.material.opacity = show ? (1 - ph) * 0.9 : 0; r.material.color.set(st === 3 ? '#4dff9a' : '#ffc94d'); });
    b.group.userData.ledON.emissiveIntensity = b.group.userData.live ? (st === 3 || Math.floor(this.time * 3) % 2 || !sim.wifi.pending ? 2.2 : 0.3) : 0;
  }
}

root.SparkStage = Stage;
})(window);
