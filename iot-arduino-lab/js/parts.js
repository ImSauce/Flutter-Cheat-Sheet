/* Spark Lab – 3D parts catalog. Every part is built from simple Three.js shapes. */
(function (root) {
'use strict';
const T = THREE;
const P = 0.5;                 // breadboard pitch (one hole)
const BB = { x: 10.5, y: 0.5, zoff: -1.0 };
const ROWZ = { a: -1.5, b: -1, c: -0.5, d: 0, e: 0.5, f: 1.5, g: 2, h: 2.5, i: 3, j: 3.5, 't+': -3, 't-': -2.5, 'b-': 4.5, 'b+': 5 };

/* ---------- little helpers ---------- */
const matCache = {};
function M(color, o) {
  o = o || {};
  const key = color + JSON.stringify(o);
  if (matCache[key] && !o.fresh) return matCache[key];
  const m = new T.MeshStandardMaterial({ color, roughness: o.r !== undefined ? o.r : 0.6, metalness: o.m || 0, transparent: o.op !== undefined, opacity: o.op !== undefined ? o.op : 1 });
  if (o.e) { m.emissive = new T.Color(o.e); m.emissiveIntensity = o.ei || 1; }
  if (o.map) m.map = o.map;
  if (o.side) m.side = o.side;
  if (!o.fresh) matCache[key] = m;
  return m;
}
function mk(geo, mat, o) {
  const m = new T.Mesh(geo, mat); o = o || {};
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; return m;
}
function box(w, h, d, color, o) { o = o || {}; const m = mk(new T.BoxGeometry(w, h, d), o.mat || M(color, o), o); return m; }
function cyl(rt, rb, h, color, o) { o = o || {}; return mk(new T.CylinderGeometry(rt, rb, h, o.seg || 24, 1, o.open), o.mat || M(color, o), o); }
function sph(r, color, o) { o = o || {}; return mk(new T.SphereGeometry(r, o.seg || 20, o.seg || 20), o.mat || M(color, o), o); }
function place(m, x, y, z) { m.position.set(x, y, z); return m; }
function canvasTex(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); fn(g, w, h);
  const t = new T.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace; return t;
}
function glowTex() {
  return canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });
}
let _glow; function GLOW() { return _glow || (_glow = glowTex()); }
function glowSprite(color, size) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: GLOW(), color, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }));
  s.scale.set(size, size, 1); s.userData.noPick = true; return s;
}
function tagAll(g, pid, extra) { g.traverse(o => { if (o.isMesh || o.isSprite) { o.userData.pid = pid; if (extra && o.userData.noPick !== true) Object.assign(o.userData, extra); } }); }
function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
function leg(x, y0, y1, z, r, color) { const l = cyl(r || 0.035, r || 0.035, Math.abs(y1 - y0), color || '#c9ccd2', { seg: 8, m: 0.9, r: 0.3 }); l.position.set(x, (y0 + y1) / 2, z); l.castShadow = false; return l; }
function bbHole(spec) {   // '9c' | 't+5'  -> world vector
  let m = /^(\d+)([a-j])$/.exec(spec), col, row;
  if (m) { col = +m[1]; row = m[2]; }
  else { m = /^([tb][+-])(\d+)$/.exec(spec); if (!m) throw new Error('bad breadboard spot ' + spec); row = m[1]; col = +m[2]; }
  return new T.Vector3(BB.x + (col - 10.5) * P, BB.y, ROWZ[row] + BB.zoff);
}

/* ---------- boards ---------- */
function unoPinList() {
  const A = {}, p = 0.32;
  const topNames = ['SCL', 'SDA', 'AREF', 'GNDt', '13', '12', '11', '10', '9', '8', null, '7', '6', '5', '4', '3', '2', '1', '0'];
  let x = -2.55;
  topNames.forEach(n => { if (n) A[n] = [x, -2.62]; x += n ? p : 0.38; });
  const bot = ['NC', 'IOREF', 'RESET', '3V3', '5V', 'GND', 'GND2', 'VIN', null, 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
  x = -0.95;
  bot.forEach(n => { if (n) A[n] = [x, 2.62]; x += n ? p : 0.38; });
  return A;
}
function buildUno(def) {
  const g = new T.Group(); g.name = 'uno';
  const anchors = {};
  const pins = unoPinList();
  const tex = canvasTex(1024, 768, (c, w, h) => {
    const X = x => (x + 4) / 8 * w, Z = z => (z + 3) / 6 * h;
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#00979d'); gr.addColorStop(1, '#00767b');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(0,60,62,.45)'; c.lineWidth = 2;               // fake traces
    for (let i = 0; i < 70; i++) { c.beginPath(); const y = Math.random() * h, x0 = Math.random() * w; c.moveTo(x0, y); c.lineTo(x0 + 30 + Math.random() * 90, y); c.lineTo(x0 + 60 + Math.random() * 90, y + (Math.random() - .5) * 60); c.stroke(); }
    c.fillStyle = '#fff'; c.font = 'bold 22px system-ui,sans-serif'; c.textAlign = 'center';
    const tnames = { '13': '13', '12': '12', '11': '~11', '10': '~10', '9': '~9', '8': '8', '7': '7', '6': '~6', '5': '~5', '4': '4', '3': '~3', '2': '2', '1': 'TX 1', '0': 'RX 0' };
    c.font = 'bold 20px system-ui,sans-serif';
    for (const n in pins) {
      const [x, z] = pins[n]; const s = n === 'GNDt' ? 'GND' : n === 'GND2' ? 'GND' : n === 'NC' ? '' : (tnames[n] || n);
      c.save(); c.translate(X(x), Z(z) + (z < 0 ? 52 : -52)); c.rotate(-Math.PI / 2); c.textAlign = z < 0 ? 'right' : 'left';
      c.fillText(s, z < 0 ? 18 : -18, 7); c.restore();
    }
    c.font = 'bold 26px system-ui,sans-serif'; c.textAlign = 'left';
    c.fillText('DIGITAL (PWM ~)', X(-1.6), Z(-2.62) + 128);
    c.fillText('POWER', X(-0.8), Z(2.62) - 128); c.fillText('ANALOG IN', X(1.6), Z(2.62) - 128);
    c.font = 'bold 54px system-ui,sans-serif'; c.fillText('ARDUINO', X(-1.7), Z(0.55)); c.font = 'bold 34px system-ui,sans-serif'; c.fillText('UNO', X(-1.7), Z(1.1));
    c.font = 'bold 22px system-ui,sans-serif'; c.fillText('L', X(pins['13'][0] + 0.33) - 5, Z(-1.55) - 22);
    c.fillText('TX', X(pins['13'][0] + 0.8) - 5, Z(-1.1) - 4); c.fillText('RX', X(pins['13'][0] + 0.8) - 5, Z(-0.85) + 24);
    c.fillText('ON', X(2.3), Z(-1.1) + 22);
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(X(-1.1), Z(0.1), 560, 150);
    [[-3.6, -2.5], [-3.6, 2.5], [3.6, -2.5], [3.6, 2.5]].forEach(([x, z]) => { c.fillStyle = '#e8e8e8'; c.beginPath(); c.arc(X(x), Z(z), 22, 0, 7); c.fill(); c.fillStyle = '#004a4d'; c.beginPath(); c.arc(X(x), Z(z), 14, 0, 7); c.fill(); });
  });
  const pcb = mk(new T.BoxGeometry(8, 0.16, 6), [M('#00767b'), M('#00767b'), M('#fff', { map: tex, r: 0.55 }), M('#00767b'), M('#00767b'), M('#00767b')]);
  pcb.position.y = 0.2; pcb.userData.isBoard = true; g.add(pcb);
  const top = 0.28;
  // headers
  const hdr = (x0, x1, z) => { const h = box(x1 - x0 + 0.34, 0.5, 0.28, '#1d1d20', { r: 0.5 }); h.position.set((x0 + x1) / 2, top + 0.25, z); g.add(h); };
  const keys = Object.keys(pins);
  hdr(pins['SCL'][0], pins['8'][0], -2.62); hdr(pins['7'][0], pins['0'][0], -2.62);
  hdr(pins['NC'][0], pins['VIN'][0], 2.62); hdr(pins['A0'][0], pins['A5'][0], 2.62);
  const holeM = M('#050505'); const holes = new T.InstancedMesh(new T.BoxGeometry(0.12, 0.02, 0.12), holeM, keys.length);
  keys.forEach((n, i) => { const [x, z] = pins[n]; const mm = new T.Matrix4().makeTranslation(x, top + 0.51, z); holes.setMatrixAt(i, mm); anchors[n] = new T.Vector3(x, top + 0.53, z); });
  g.add(holes);
  // USB-B & DC jack
  const usb = box(2.0, 1.0, 1.7, '#c8cdd3', { m: 0.9, r: 0.25 }); usb.position.set(-3.5, top + 0.5, -1.15); g.add(usb);
  const usbIn = box(0.2, 0.55, 1.2, '#222', {}); usbIn.position.set(-4.5, top + 0.5, -1.15); g.add(usbIn);
  const jack = box(2.0, 1.1, 1.7, '#18181b', { r: 0.5 }); jack.position.set(-3.5, top + 0.55, 1.25); g.add(jack);
  const jackIn = cyl(0.3, 0.3, 0.3, '#444', {}); jackIn.rotation.z = Math.PI / 2; jackIn.position.set(-4.5, top + 0.55, 1.25); g.add(jackIn);
  // chip (ATmega328P)
  const chipTex = canvasTex(512, 160, (c, w, h) => { c.fillStyle = '#19191d'; c.fillRect(0, 0, w, h); c.fillStyle = '#9b9ba4'; c.font = 'bold 34px system-ui'; c.textAlign = 'center'; c.fillText('ATMEGA328P-PU', w / 2, 70); c.font = '24px system-ui'; c.fillText('1938 • ARDUINO', w / 2, 112); c.beginPath(); c.arc(30, h / 2, 13, 0, 7); c.fillStyle = '#2e2e34'; c.fill(); });
  const chip = mk(new T.BoxGeometry(2.6, 0.32, 0.8), [M('#17171a'), M('#17171a'), M('#fff', { map: chipTex, r: 0.45 }), M('#17171a'), M('#17171a'), M('#17171a')]); chip.position.set(0.9, top + 0.16, 0.35); g.add(chip);
  const dot = cyl(0.08, 0.08, 0.02, '#555', {}); dot.position.set(-0.28, top + 0.33, 0.35); dot.visible = false; g.add(dot);
  const cp = new T.InstancedMesh(new T.BoxGeometry(0.1, 0.05, 0.18), M('#b9bcc2', { m: 0.9, r: 0.3 }), 28);
  for (let i = 0; i < 14; i++) for (let s = 0; s < 2; s++) cp.setMatrixAt(i * 2 + s, new T.Matrix4().makeTranslation(-0.2 + i * 0.185 + 0.05, top + 0.05, 0.35 + (s ? 0.46 : -0.46)));
  g.add(cp);
  // other bits
  const xtal = box(0.7, 0.2, 0.3, '#d6d9de', { m: 0.95, r: 0.2 }); xtal.position.set(-1.0, top + 0.1, 0.35); g.add(xtal);
  [-1, 1].forEach(s => { const e = cyl(0.15, 0.15, 0.2, '#d6d9de', { seg: 16, m: 0.95, r: 0.2 }); e.position.set(-1.0 + s * 0.35, top + 0.1, 0.35); g.add(e); });
  const xl = new T.Mesh(new T.PlaneGeometry(0.5, 0.18), new T.MeshBasicMaterial({ map: canvasTex(128, 48, c => { c.fillStyle = '#d6d9de'; c.fillRect(0, 0, 128, 48); c.fillStyle = '#333'; c.font = 'bold 30px system-ui'; c.textAlign = 'center'; c.fillText('16.000', 64, 34); }) })); xl.rotation.x = -Math.PI / 2; xl.position.set(-1.0, top + 0.205, 0.35); g.add(xl);
  const small = box(0.8, 0.2, 0.55, '#17171a', { r: .4 }); small.position.set(-2.4, top + 0.1, 0.05); g.add(small);
  const small2 = box(0.5, 0.14, 0.5, '#17171a', { r: .4 }); small2.position.set(-2.4, top + 0.3, 0.05); small2.scale.set(0.6, 0.4, 0.6); g.add(small2);
  const elec = (x, z) => { const e = cyl(0.26, 0.26, 0.5, '#b9bdc4', { seg: 20, m: 0.8, r: 0.35 }); e.position.set(x, top + 0.25, z); g.add(e); const st = cyl(0.265, 0.265, 0.5, '#1d1d22', { seg: 20, o: 0 }); st.scale.set(1, 1, 1); st.geometry = new T.CylinderGeometry(0.265, 0.265, 0.5, 20, 1, true, 0, 1.0); st.position.copy(e.position); g.add(st); const tp = cyl(0.2, 0.2, 0.02, '#8d9097', { seg: 20, m: .8 }); tp.position.set(x, top + 0.51, z); g.add(tp); };
  elec(-2.1, 0.65); elec(-2.1, -0.2);
  const reg = box(0.5, 0.3, 0.3, '#17171a', {}); reg.position.set(-1.85, top + 0.15, 1.55); g.add(reg); const regT = box(0.5, 0.04, 0.3, '#aeb2b9', { m: .9 }); regT.position.set(-1.85, top + 0.32, 1.55); g.add(regT);
  const smd = new T.InstancedMesh(new T.BoxGeometry(0.14, 0.05, 0.08), M('#2d2b27', { r: 0.5 }), 26); const smdP = [];
  for (let i = 0; i < 10; i++) smdP.push([-0.6 + i * 0.28, 1.5]); for (let i = 0; i < 8; i++) smdP.push([-0.4 + i * 0.3, -1.6]); for (let i = 0; i < 8; i++) smdP.push([1.5 + (i % 4) * 0.2, -0.9 + Math.floor(i / 4) * 0.5]);
  smdP.forEach((p, i) => smd.setMatrixAt(i, new T.Matrix4().makeTranslation(p[0], top + 0.03, p[1]))); g.add(smd);
  const gold = M('#e0b44c', { m: 1, r: 0.3 });
  const icspPins = (cx, cz, rot) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const p = box(0.07, 0.35, 0.07, '#e0b44c', { mat: gold }); p.position.set(cx + (rot ? (j - 0.5) * 0.25 : (i - 1) * 0.25), top + 0.42, cz + (rot ? (i - 1) * 0.25 : (j - 0.5) * 0.25)); g.add(p); } };
  icspPins(3.55, 0.2, true); icspPins(-2.3, -0.6, false);
  const icsp = box(0.4, 0.26, 0.8, '#1d1d20', {}); icsp.position.set(3.55, top + 0.13, 0.2); g.add(icsp);
  const rst = box(0.6, 0.3, 0.6, '#d8d8d8', { m: 0.6 }); rst.position.set(-2.55, top + 0.15, -2.0); g.add(rst);
  const rstB = cyl(0.17, 0.17, 0.12, '#e03030', {}); rstB.position.set(-2.55, top + 0.35, -2.0); g.add(rstB);
  // LEDs on the board
  const lx = pins['13'][0];
  const mkled = (x, z, c) => { const m = M(c, { e: c, ei: 0.0, fresh: true }); const b = box(0.28, 0.12, 0.16, c, { mat: m }); b.position.set(x, top + 0.06, z); b.castShadow = false; g.add(b); return m; };
  const ledL = mkled(lx + 0.33, -1.55, '#ffb020'), ledTX = mkled(lx + 0.8, -1.1, '#ffb020'), ledRX = mkled(lx + 0.8, -0.85, '#ffb020'), ledON = mkled(2.3, -1.1, '#25e060');
  anchors.ledL = new T.Vector3(lx + 0.33, top + 0.2, -1.55);
  anchors.ledON = new T.Vector3(2.3, top + 0.2, -1.1);
  anchors.chip = new T.Vector3(0.9, top + 0.4, 0.35); anchors.usb = new T.Vector3(-3.6, top + 1.0, -1.15);
  anchors.reset = new T.Vector3(-2.55, top + 0.5, -2.0); anchors.jack = new T.Vector3(-3.6, top + 1.1, 1.25);
  anchors.top = new T.Vector3(0, top + 0.6, -2.62); anchors.bottom = new T.Vector3(0, top + 0.6, 2.62);
  anchors.antenna = new T.Vector3(0, 1.2, 0);
  g.userData = { type: 'uno', ledL, ledTX, ledRX, ledON, pins: anchors };
  // USB cable
  const cab = new T.Group();
  const plug = box(1.3, 0.8, 1.1, '#c8cdd3', { m: 0.9, r: 0.25 }); plug.position.x = 0; cab.add(plug);
  const boot = box(1.1, 1.0, 1.4, '#16161a', { r: 0.7 }); boot.position.x = -1.1; cab.add(boot);
  const wire = cyl(0.17, 0.17, 8, '#16161a', { seg: 10 }); wire.rotation.z = Math.PI / 2; wire.position.x = -5.2; cab.add(wire);
  cab.position.set(-5.4, top + 0.5, -1.15); cab.userData.plugged = 0; cab.userData.out = -5.4; cab.userData.inn = -5.45 + 1.6 - 0.2;
  g.add(cab); g.userData.cable = cab; tagAll(cab, def.id, { cable: true });
  return { group: g, anchors };
}

function buildEsp32(def) {
  const g = new T.Group(); const anchors = {};
  const top = 0.28;
  const topN = ['3V3', 'EN', '36', '39', '34', '35', '32', '33', '25', '26', '27', '14', '12', '13', '5V'];
  const botN = ['GND', '23', '22', '21', '19', '18', '5', '17', '16', '4', '0', '2', '15', 'GND2', 'GND3'];
  const pitch = 0.46, x0 = -2.9;
  const tex = canvasTex(1024, 512, (c, w, h) => {
    const X = x => (x + 4.2) / 8.4 * w, Z = z => (z + 2.1) / 4.2 * h;
    c.fillStyle = '#16181d'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#e8e8e8'; c.font = 'bold 19px system-ui,sans-serif'; c.textAlign = 'right';
    topN.forEach((n, i) => { c.save(); c.translate(X(x0 + i * pitch), Z(-1.55)); c.rotate(-Math.PI / 2); c.fillText(n, 0, 6); c.restore(); });
    c.textAlign = 'left';
    botN.forEach((n, i) => { c.save(); c.translate(X(x0 + i * pitch), Z(1.55)); c.rotate(-Math.PI / 2); c.fillText(n.replace(/\d$/, m => n.startsWith('GND') ? '' : m), 0, 6); c.restore(); });
    c.font = 'bold 30px system-ui,sans-serif'; c.fillStyle = '#ffd24a'; c.fillText('ESP32', X(-2.4), Z(0.2)); c.font = 'bold 18px system-ui'; c.fillStyle = '#ddd'; c.fillText('DevKit • Wi-Fi + Bluetooth', X(-2.4), Z(0.45));
    c.strokeStyle = '#d8c98a'; c.lineWidth = 5; c.beginPath(); let x = X(3.15), y = Z(-1.2); c.moveTo(x, y);
    for (let i = 0; i < 6; i++) { x += 22; c.lineTo(x, y + (i % 2 ? 130 : -0) + 60); c.lineTo(x, y + (i % 2 ? 0 : 130) + 0); y = y; } c.stroke();
  });
  const pcb = mk(new T.BoxGeometry(8.4, 0.16, 4.2), [M('#16181d'), M('#16181d'), M('#fff', { map: tex, r: 0.5 }), M('#16181d'), M('#16181d'), M('#16181d')]);
  pcb.position.y = 0.2; pcb.userData.isBoard = true; g.add(pcb);
  const can = box(3.2, 0.34, 2.3, '#c9ced4', { m: 0.95, r: 0.28 }); can.position.set(1.6, top + 0.17, 0); g.add(can);
  const usb = box(1.1, 0.6, 1.5, '#c8cdd3', { m: 0.9, r: 0.25 }); usb.position.set(-3.85, top + 0.3, 0); g.add(usb);
  const ic = box(0.8, 0.18, 0.8, '#17171a', {}); ic.position.set(-2.7, top + 0.09, 0.0); g.add(ic);
  [[-3.1, -1.05], [-3.1, 1.05]].forEach(([x, z]) => { const b = box(0.55, 0.28, 0.55, '#d0d0d0', {}); b.position.set(x, top + 0.14, z); g.add(b); const c = cyl(0.13, 0.13, 0.12, '#222', {}); c.position.set(x, top + 0.32, z); g.add(c); });
  const hdr = (z) => { const h = box(15 * pitch, 0.5, 0.28, '#1d1d20', { r: 0.5 }); h.position.set(x0 + 7 * pitch, top + 0.25, z); g.add(h); };
  hdr(-1.82); hdr(1.82);
  const holes = new T.InstancedMesh(new T.BoxGeometry(0.12, 0.02, 0.12), M('#050505'), 30);
  topN.forEach((n, i) => { const x = x0 + i * pitch; holes.setMatrixAt(i, new T.Matrix4().makeTranslation(x, top + 0.51, -1.82)); anchors[n] = new T.Vector3(x, top + 0.53, -1.82); });
  botN.forEach((n, i) => { const x = x0 + i * pitch; holes.setMatrixAt(15 + i, new T.Matrix4().makeTranslation(x, top + 0.51, 1.82)); anchors[n] = new T.Vector3(x, top + 0.53, 1.82); });
  g.add(holes);
  const mkled = (x, z, c) => { const m = M(c, { e: c, ei: 0, fresh: true }); const b = box(0.26, 0.12, 0.16, c, { mat: m }); b.position.set(x, top + 0.06, z); b.castShadow = false; g.add(b); return m; };
  const ledL = mkled(-1.3, 1.05, '#3aa0ff'), ledON = mkled(-1.3, -1.05, '#ff3030');
  anchors.ledL = new T.Vector3(-1.3, top + 0.2, 1.05); anchors.ledON = new T.Vector3(-1.3, top + 0.2, -1.05);
  anchors.chip = new T.Vector3(1.6, top + 0.5, 0); anchors.antenna = new T.Vector3(3.5, top + 0.4, -0.6);
  anchors.usb = new T.Vector3(-3.9, top + 0.9, 0); anchors.top = new T.Vector3(0, top + .6, -1.82); anchors.bottom = new T.Vector3(0, top + .6, 1.82);
  g.userData = { type: 'esp32', ledL, ledON, ledTX: ledON, ledRX: ledON, pins: anchors };
  const cab = new T.Group(); cab.userData.plugged = 1;
  const plug = box(1.0, 0.5, 0.9, '#c8cdd3', { m: 0.9 }); cab.add(plug);
  const boot = box(1.0, 0.8, 1.2, '#16161a', {}); boot.position.x = -1.0; cab.add(boot);
  const wire = cyl(0.17, 0.17, 12, '#16161a', { seg: 10 }); wire.rotation.z = Math.PI / 2; wire.position.x = -7.3; cab.add(wire);
  cab.position.set(-5.35, top + 0.3, 0); g.add(cab); g.userData.cable = cab; cab.userData.out = -7; cab.userData.inn = -5.35;
  tagAll(cab, def.id, { cable: true });
  return { group: g, anchors };
}

function buildBreadboard(def) {
  const g = new T.Group(); const W = 10.4, D = 9.0, cz = 1.0;
  const tex = canvasTex(1040, 900, (c, w, h) => {
    const X = col => (col - 10.5) * P / W * w + w / 2, Z = lz => (lz - cz) / D * h + h / 2;
    c.fillStyle = '#ebe6d6'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#cfc9b2'; c.fillRect(0, Z(0.78), w, Z(1.22) - Z(0.78)); c.fillStyle = '#b3ad98'; c.fillRect(0, Z(0.78), w, 3); c.fillStyle = '#f4f0e2'; c.fillRect(0, Z(1.22) - 3, w, 3); c.strokeStyle = '#c7c1ab'; c.lineWidth = 2; c.strokeRect(2, 2, w - 4, h - 4);   // channel + edge
    c.lineWidth = 4;
    [[-3, '#d33'], [-2.5, '#27c'], [4.5, '#27c'], [5, '#d33']].forEach(([z, col]) => { c.strokeStyle = col; c.beginPath(); c.moveTo(X(1) - 14, Z(z) - 21); c.lineTo(X(20) + 14, Z(z) - 21); c.stroke(); });
    const hole = (x, y) => { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x - 7, y - 6, 14, 14); c.fillStyle = '#b9b29a'; c.fillRect(x - 7, y - 7, 14, 14); c.fillStyle = '#5a5a5a'; c.fillRect(x - 5.5, y - 5.5, 11, 11); c.fillStyle = '#0b0b0b'; c.fillRect(x - 3.5, y - 3.5, 7, 7); c.fillStyle = 'rgba(210,190,120,.55)'; c.fillRect(x - 3.5, y + 1.5, 7, 2); };
    for (let col = 1; col <= 20; col++) {
      'abcdefghij'.split('').forEach(r => hole(X(col), Z(ROWZ[r])));
      if (col % 5 !== 0 || true) ['t+', 't-', 'b-', 'b+'].forEach(r => { if ((col - 1) % 6 !== 5) hole(X(col), Z(ROWZ[r])); });
    }
    c.fillStyle = '#7a7664'; c.font = 'bold 17px system-ui'; c.textAlign = 'center';
    for (let col = 1; col <= 20; col++) if (col === 1 || col % 5 === 0) { c.fillText(col, X(col), Z(-2.0)); c.fillText(col, X(col), Z(4.0)); }
    c.textAlign = 'right'; 'abcde'.split('').forEach(r => c.fillText(r, X(1) - 20, Z(ROWZ[r]) + 6)); 'fghij'.split('').forEach(r => c.fillText(r, X(1) - 20, Z(ROWZ[r]) + 6));
    c.font = 'bold 26px system-ui'; c.fillStyle = '#d33'; c.textAlign = 'center'; c.fillText('+', X(0.2), Z(-3) + 8); c.fillText('+', X(0.2), Z(5) + 8);
    c.fillStyle = '#27c'; c.fillText('−', X(0.2), Z(-2.5) + 8); c.fillText('−', X(0.2), Z(4.5) + 8);
  });
  const body = mk(new T.BoxGeometry(W, 0.5, D), [M('#e7e2d2'), M('#e7e2d2'), M('#fff', { map: tex, r: 0.7 }), M('#cfc9b4'), M('#e7e2d2'), M('#e7e2d2')]);
  body.position.set(0, 0.25, 0); body.userData.isBB = true; g.add(body);
  g.position.set(BB.x, 0, BB.zoff + cz);
  // highlight strip (used by "click a column" demo)
  const hl = box(P * 0.9, 0.02, 5 * P, '#ffe14d', { e: '#ffcf33', ei: 0.7, op: 0.65, fresh: true }); hl.visible = false; hl.castShadow = false; hl.position.y = 0.52; g.add(hl);
  g.userData = { type: 'bb', hl, W, D };
  return { group: g, anchors: {}, world: true };
}

/* ---------- component parts ---------- */
const LEDCOL = { red: ['#ff2a2a', '#ff3b3b'], green: ['#22d35a', '#35ff75'], yellow: ['#ffcf1f', '#ffe14d'], blue: ['#2a6bff', '#4d8dff'], white: ['#f4f4ff', '#ffffff'], orange: ['#ff8a1f', '#ffa24d'] };

function buildLed(def, ctx) {
  const o = def.opt || {}; const col = LEDCOL[o.color || 'red']; const g = new T.Group();
  const long = ctx.free; const sc = o.size || 1;
  const prof = [[0, 0], [0.62, 0], [0.62, 0.1], [0.5, 0.1], [0.5, 0.75]];
  for (let a = 0; a <= 20; a++) { const t = a / 20 * Math.PI / 2; prof.push([Math.cos(t) * 0.5, 0.75 + Math.sin(t) * 0.5]); }
  const geo = new T.LatheGeometry(prof.map(p => new T.Vector2(p[0], p[1])), 32);
  const mat = new T.MeshPhysicalMaterial({ color: col[0], roughness: 0.2, metalness: 0, transparent: true, opacity: 0.82, clearcoat: 1, clearcoatRoughness: 0.05, emissive: new T.Color(col[1]), emissiveIntensity: 0 });
  const dome = mk(geo, mat); const base = long ? 1.7 : 0.62; dome.position.y = base; g.add(dome);
  const post1 = box(0.05, 0.62, 0.05, '#aaa', { m: 1, r: .3 }); post1.position.set(-0.08, base + 0.45, 0); g.add(post1);
  const post2 = box(0.05, 0.5, 0.05, '#aaa', { m: 1, r: .3 }); post2.position.set(0.14, base + 0.4, 0); g.add(post2);
  const cup = cyl(0.14, 0.05, 0.14, '#bbb', { m: 1, r: .3 }); cup.position.set(-0.08, base + 0.78, 0); g.add(cup);
  const lc = long ? 1.55 : 0.5, la = long ? 2.2 : 0.5;
  const cath = leg(0, 0, 1, 0, 0.04), ano = leg(P, 0, 1, 0, 0.04);
  cath.scale.y = lc; ano.scale.y = la; cath.position.set(0, base - lc / 2 + 0.02, 0); ano.position.set(P, base - la / 2 + 0.02, 0);
  g.add(cath, ano);
  dome.position.x = P / 2; [post1, post2, cup].forEach(m => m.position.x += P / 2);
  const flat = box(0.04, 0.12, 0.8, col[0], { r: 0.3, op: 0.85, fresh: true }); flat.position.set(-0.5 + P / 2 - 0.02 + 0.0, base + 0.05, 0); flat.castShadow = false; g.add(flat);
  const glow = glowSprite(col[1], 4.2); glow.position.set(P / 2, base + 0.55, 0); g.add(glow);
  const pl = new T.PointLight(col[1], 0, 9, 1.6); pl.position.set(P / 2, base + 1.0, 0); g.add(pl);
  const anchors = { '-': new T.Vector3(0, 0, 0), '+': new T.Vector3(P, 0, 0), short: new T.Vector3(0, base - lc / 2, 0), long: new T.Vector3(P, base - la / 2, 0), dome: new T.Vector3(P / 2, base + 0.4, 0), top: new T.Vector3(P / 2, base + 1.2, 0), body: new T.Vector3(P / 2, base + .5, 0) };
  const st = { b: 0, burnt: false, manual: null };
  return { group: g, anchors, hl: [dome], tick(part, sim, dt, S) {
    const pin = part.def.pin;
    let b = 0;
    if (part.state.manual !== null && part.state.manual !== undefined) b = part.state.manual;
    else if (part.ready && pin !== undefined && sim) b = sim.out[pin] || 0;
    if (part.state.burnt) { b = 0; mat.color.set('#2a1d18'); mat.opacity = 0.95; } else { mat.color.set(col[0]); mat.opacity = 0.82; }
    part.state.b = lerp(part.state.b || 0, b, 0.5);
    const v = part.state.b;
    mat.emissiveIntensity = v * 1.9; glow.material.opacity = v * 0.95; glow.scale.setScalar(2.4 + v * 3); pl.intensity = v * 1.2;
  } };
}

function buildResistor(def, ctx) {
  const g = new T.Group(); const o = def.opt || {}; const ohms = o.ohms || '220';
  const code = { '220': ['#e22', '#e22', '#6b3f1a'], '330': ['#f80', '#f80', '#6b3f1a'], '1k': ['#6b3f1a', '#111', '#e22'], '4.7k': ['#fd0', '#a3c', '#e22'], '10k': ['#6b3f1a', '#111', '#f80'] }[ohms] || ['#e22', '#e22', '#6b3f1a'];
  const A = ctx.pos(def.at), B = ctx.pos(def.to || def.at), dir = B.clone().sub(A), len = dir.length();
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const body = new T.Group();
  const rp = [[0, -0.62], [0.12, -0.6], [0.24, -0.52], [0.27, -0.42], [0.2, -0.34], [0.2, 0.34], [0.27, 0.42], [0.24, 0.52], [0.12, 0.6], [0, 0.62]].map(p => new T.Vector2(p[0], p[1]));
  const main = mk(new T.LatheGeometry(rp, 24), M('#d9b98a', { r: 0.75 })); main.rotation.z = Math.PI / 2; body.add(main);
  [[-0.32, code[0]], [-0.12, code[1]], [0.08, code[2]], [0.36, '#d4a017']].forEach(([x, c]) => { const b = cyl(0.205, 0.205, 0.07, c, { seg: 20, r: 0.5 }); b.rotation.z = Math.PI / 2; b.position.x = x; body.add(b); });
  const h = 0.55; body.position.copy(mid).setY(h + 0.5); body.rotation.y = -Math.atan2(dir.z, dir.x);
  g.add(body);
  const half = 0.62, d2 = dir.clone().normalize();
  [[A, -1], [B, 1]].forEach(([p, s]) => {
    g.add(leg(p.x, p.y - 0.15, p.y + h, p.z, 0.035).translateY(0));
    const end = mid.clone().add(d2.clone().multiplyScalar(s * half)); end.y = h + 0.5;
    const hor = new T.Vector3(end.x - p.x, 0, end.z - p.z), hl = hor.length();
    if (hl > 0.01) { const c = cyl(0.035, 0.035, hl, '#c9ccd2', { seg: 8, m: .9 }); c.position.set((p.x + end.x) / 2, h + 0.5, (p.z + end.z) / 2); c.rotation.z = Math.PI / 2; c.rotation.y = -Math.atan2(hor.z, hor.x); g.add(c); }
  });
  const anchors = { a: A.clone(), b: B.clone(), body: mid.clone().setY(h + 0.5) };
  return { group: g, anchors, world: true, hl: [main], tick(part) { } };
}

function buildButton(def, ctx) {
  const g = new T.Group(); const o = def.opt || {};
  const base = box(1.25, 0.4, 1.25, '#25252b', { r: 0.5 }); base.position.set(0.5, 0.55, 0.5); g.add(base);
  const plate = box(1.05, 0.08, 1.05, '#b8bcc2', { m: 0.9, r: .3 }); plate.position.set(0.5, 0.77, 0.5); g.add(plate);
  const cap = new T.Group(); cap.position.set(0.5, 0.82, 0.5);
  const c = cyl(0.36, 0.36, 0.42, o.color || '#e33', { seg: 28, r: 0.35 }); c.position.y = 0.21; cap.add(c); g.add(cap);
  [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([x, z]) => g.add(leg(x, 0.35, 0.8, z, 0.05)));
  [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]].forEach(([x, z]) => { const r = cyl(0.055, 0.055, 0.03, '#8a8d93', { seg: 10, m: 1, r: 0.3 }); r.position.set(x, 0.83, z); g.add(r); });
  const ring = new T.Mesh(new T.TorusGeometry(0.43, 0.035, 8, 32), M('#9ea2a9', { m: 1, r: 0.3 })); ring.rotation.x = Math.PI / 2; ring.position.set(0.5, 0.83, 0.5); g.add(ring);
  [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([x, z]) => { const jt = box(0.1, 0.05, 0.3, '#c9ccd2', { m: 0.9, r: 0.3 }); jt.position.set(x ? 1.12 : -0.12, 0.45, z); jt.scale.set(3, 1, 0.5); g.add(jt); });
  tagAll(cap, def.id, { press: true });
  const anchors = { a: new T.Vector3(0, 0, 0), b: new T.Vector3(1, 0, 0), c: new T.Vector3(0, 0, 1), d: new T.Vector3(1, 0, 1), top: new T.Vector3(0.5, 1.5, 0.5), body: new T.Vector3(0.5, 0.9, 0.5) };
  return { group: g, anchors, hl: [c], tick(part, sim, dt) {
    const down = part.state.pressed ? 1 : 0;
    part.state.d = lerp(part.state.d || 0, down, 0.45);
    cap.position.y = 0.82 - part.state.d * 0.13;
  }, down(part, sim) { part.state.pressed = true; if (part.ready && part.def.pin !== undefined && sim) { sim.stat.press[part.def.pin] = (sim.stat.press[part.def.pin] || 0) + 1; } if (part.stage) part.stage.emit('press', part); },
    up(part) { part.state.pressed = false; },
    provider(part, sim) { const pu = (part.def.opt || {}).mode === 'pullup'; return () => { if (!part.ready) return pu ? { d: 1 } : { d: 0 }; const p = !!part.state.pressed; return { d: pu ? (p ? 0 : 1) : (p ? 1 : 0) }; }; } };
}

function buildPot(def, ctx) {
  const g = new T.Group();
  const base = box(1.9, 0.5, 1.5, '#2a2a30', { r: 0.5 }); base.position.set(0.5, 0.6, -0.6); g.add(base);
  const body = cyl(0.62, 0.62, 0.45, '#2b6cd6', { seg: 28, m: 0.5, r: 0.4 }); body.position.set(0.5, 1.07, -0.6); g.add(body);
  const shaft = cyl(0.17, 0.17, 0.3, '#c9ccd2', { seg: 12, m: .9 }); shaft.position.set(0.5, 1.4, -0.6); g.add(shaft);
  const knob = new T.Group(); knob.position.set(0.5, 1.55, -0.6);
  const kb = cyl(0.5, 0.55, 0.55, '#202026', { seg: 32, r: 0.4 }); kb.position.y = 0.27; knob.add(kb);
  const ind = box(0.09, 0.04, 0.5, '#fff', { r: .3 }); ind.position.set(0, 0.56, -0.2); knob.add(ind);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const r = box(0.04, 0.5, 0.08, '#2d2d34', {}); r.position.set(Math.cos(a) * 0.55, 0.27, Math.sin(a) * 0.55); r.rotation.y = -a; knob.add(r); }
  g.add(knob);
  [0, 1, 2].forEach(i => g.add(leg(i * P, 0.35, 0.7, 0, 0.04)));
  const nut = cyl(0.3, 0.3, 0.08, '#c9ccd2', { seg: 6, m: 0.9, r: 0.3 }); nut.position.set(0.5, 1.32, -0.6); g.add(nut);
  const tick = new T.Mesh(new T.RingGeometry(0.64, 0.7, 40, 1, -Math.PI * 0.75 - Math.PI / 2, Math.PI * 1.5), new T.MeshBasicMaterial({ color: '#cfd6e6', side: T.DoubleSide })); tick.rotation.x = -Math.PI / 2; tick.position.set(0.5, 1.305, -0.6); g.add(tick);
  tagAll(knob, def.id, { drag: true });
  const anchors = { a: new T.Vector3(0, 0, 0), w: new T.Vector3(P, 0, 0), b: new T.Vector3(2 * P, 0, 0), top: new T.Vector3(0.5, 2.3, -0.6), body: new T.Vector3(0.5, 1.3, -0.6) };
  return { group: g, anchors, hl: [kb], init(part) { part.state.v = part.def.opt && part.def.opt.v !== undefined ? part.def.opt.v : 0.5; },
    tick(part) { knob.rotation.y = -(lerp(-135, 135, part.state.v)) * Math.PI / 180; },
    move(part, dx, dy) { part.state.v = clamp(part.state.v + (dx - dy) / 220, 0, 1); },
    provider(part) { return () => part.ready ? { n: part.state.v } : null; } };
}

function buildLdr(def) {
  const g = new T.Group();
  const tex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#d9c39a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#6b2a1e'; c.lineWidth = 11; c.lineJoin = 'round';
    c.beginPath(); for (let i = 0; i < 6; i++) { const y = 56 + i * 29; c.moveTo(60, y); c.lineTo(196, y); if (i < 5) c.lineTo(196, y + 29 - 1); } c.stroke();
    c.strokeStyle = '#b9a174'; c.lineWidth = 5; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.stroke();
  });
  const disc = mk(new T.CylinderGeometry(0.58, 0.58, 0.16, 36), [M('#cdb88a'), M('#fff', { map: tex, r: .3 }), M('#cdb88a')]); disc.position.set(P, 0.95, 0); g.add(disc);
  const rim = new T.Mesh(new T.TorusGeometry(0.58, 0.045, 10, 40), M('#bfae85', { r: 0.5, m: 0.3 })); rim.rotation.x = Math.PI / 2; rim.position.set(P, 0.95, 0); g.add(rim);
  const lens = mk(new T.CylinderGeometry(0.56, 0.56, 0.02, 36), M('#ffffff', { op: 0.18, r: 0.05, fresh: true })); lens.position.set(P, 1.04, 0); lens.castShadow = false; g.add(lens);
  g.add(leg(0, 0.35, 0.95, 0, 0.04), leg(2 * P, 0.35, 0.95, 0, 0.04));
  const anchors = { a: new T.Vector3(0, 0, 0), b: new T.Vector3(2 * P, 0, 0), top: new T.Vector3(P, 1.8, 0), body: new T.Vector3(P, 1.0, 0) };
  return { group: g, anchors, hl: [disc], tick() { }, provider(part, sim, S) { return () => part.ready ? { n: S.env.light } : null; } };
}

function buildTmp(def, ctx) {
  const g = new T.Group();
  const geo = new T.CylinderGeometry(0.5, 0.5, 1.0, 28, 1, false, Math.PI / 2, Math.PI);
  const body = mk(geo, M('#18181c', { r: 0.5 })); body.position.set(P, 1.0, 0); body.rotation.y = 0; g.add(body);
  const flat = box(1.0, 1.0, 0.02, '#232328', { r: 0.5 }); flat.position.set(P, 1.0, 0.0);
  g.add(flat);
  const lbl = new T.Mesh(new T.PlaneGeometry(0.9, 0.5), new T.MeshBasicMaterial({ map: canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#18181c'; c.fillRect(0, 0, w, h); c.fillStyle = '#ddd'; c.font = 'bold 26px system-ui'; c.textAlign = 'center'; c.fillText('TMP36', 64, 28); c.font = '16px system-ui'; c.fillText('temp sensor', 64, 50); }) }));
  lbl.position.set(P, 1.0, 0.012); g.add(lbl);
  [0, 1, 2].forEach(i => g.add(leg(i * P, 0.35, 0.6, 0, 0.04)));
  const anchors = { a: new T.Vector3(0, 0, 0), s: new T.Vector3(P, 0, 0), b: new T.Vector3(2 * P, 0, 0), top: new T.Vector3(P, 1.9, 0), body: new T.Vector3(P, 1.0, 0) };
  return { group: g, anchors, hl: [body], tick() { }, provider(part, sim, S) { return () => { if (!part.ready) return null; const v = 0.5 + 0.01 * S.env.temp; return { n: v / sim.cfg.vref }; }; } };
}

function buildBuzzer(def) {
  const g = new T.Group();
  const body = cyl(1.0, 1.0, 0.85, '#17171a', { seg: 36, r: 0.4 }); body.position.set(0.75, 1.0, 0); g.add(body);
  const top = cyl(0.78, 0.78, 0.03, '#111', { seg: 36 }); top.position.set(0.75, 1.43, 0); g.add(top);
  const hole = cyl(0.14, 0.14, 0.04, '#000', { seg: 16 }); hole.position.set(0.75, 1.44, 0); g.add(hole);
  const brim = new T.Mesh(new T.TorusGeometry(0.97, 0.04, 8, 48), M('#222226', { r: 0.4 })); brim.rotation.x = Math.PI / 2; brim.position.set(0.75, 1.42, 0); g.add(brim);
  const seal = cyl(0.5, 0.5, 0.01, '#c9ccd2', { seg: 32, m: 0.7, r: 0.4 }); seal.position.set(0.75, 1.46, 0); seal.visible = false; g.add(seal);
  const plus = new T.Mesh(new T.PlaneGeometry(0.4, 0.4), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(64, 64, (c) => { c.fillStyle = '#fff'; c.font = 'bold 54px system-ui'; c.textAlign = 'center'; c.fillText('+', 32, 48); }) }));
  plus.rotation.x = -Math.PI / 2; plus.position.set(0.1, 1.46, 0.55); g.add(plus);
  g.add(leg(0, 0.35, 0.6, 0, 0.04), leg(1.5, 0.35, 0.6, 0, 0.04));
  const rings = []; for (let i = 0; i < 3; i++) { const r = new T.Mesh(new T.TorusGeometry(1, 0.025, 8, 40), new T.MeshBasicMaterial({ color: '#8ee', transparent: true, opacity: 0 })); r.rotation.x = Math.PI / 2; r.position.set(0.75, 1.8, 0); r.userData.noPick = true; g.add(r); rings.push(r); }
  const anchors = { '+': new T.Vector3(0, 0, 0), '-': new T.Vector3(1.5, 0, 0), top: new T.Vector3(0.75, 2.4, 0), body: new T.Vector3(0.75, 1.1, 0) };
  return { group: g, anchors, hl: [body], tick(part, sim, dt, S) {
    const f = part.ready && sim ? sim.toneF[part.def.pin] : 0; part.state.f = f || 0;
    const on = !!f; part.state.t = (part.state.t || 0) + dt * 0.001;
    rings.forEach((r, i) => { const ph = ((part.state.t * (1.2 + (f || 0) / 1500) + i / 3) % 1); r.scale.setScalar(on ? 0.5 + ph * 1.6 : 0.5); r.material.opacity = on ? (1 - ph) * 0.8 : 0; r.position.y = 1.7 + ph * 0.9; });
    body.position.x = 0.75 + (on ? Math.sin(part.state.t * 90) * 0.008 : 0);
    S.audio && S.audio.set(part.id, on ? f : 0);
  } };
}

function buildServo(def) {
  const g = new T.Group();
  const body = box(3.1, 1.5, 1.4, '#2f6fdd', { r: 0.45 }); body.position.set(0, 0.75 + 0.2, 0); g.add(body);
  const ears = box(4.4, 0.18, 1.4, '#2f6fdd', { r: 0.45 }); ears.position.set(0, 1.2 + 0.15, 0); g.add(ears);
  [-1.95, 1.95].forEach(x => { const h = cyl(0.14, 0.14, 0.22, '#0d2b66', { seg: 12 }); h.position.set(x, 1.35, 0); g.add(h); });
  const cap = cyl(0.56, 0.56, 0.45, '#2f6fdd', { seg: 24, r: .45 }); cap.position.set(-0.8, 1.9, 0); g.add(cap);
  const cap2 = cyl(0.36, 0.36, 0.3, '#2f6fdd', { seg: 20, r: .45 }); cap2.position.set(0.1, 1.82, 0); g.add(cap2);
  const lab = new T.Mesh(new T.PlaneGeometry(1.7, 0.9), new T.MeshBasicMaterial({ map: canvasTex(256, 128, c => { c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#d4202a'; c.font = 'bold 36px system-ui'; c.textAlign = 'center'; c.fillText('SG90', 128, 58); c.fillStyle = '#333'; c.font = '20px system-ui'; c.fillText('9g Micro Servo', 128, 92); }) })); lab.rotation.x = -Math.PI / 2; lab.position.set(0.95, 1.705, 0); g.add(lab);
  const horn = new T.Group(); horn.position.set(-0.8, 2.2, 0);
  const hb = cyl(0.36, 0.36, 0.14, '#f2f2f2', { seg: 24, r: .35 }); horn.add(hb);
  const arm = box(2.6, 0.14, 0.42, '#f2f2f2', { r: .35 }); arm.position.x = 1.1; horn.add(arm);
  const tip = cyl(0.21, 0.21, 0.14, '#f2f2f2', { seg: 16 }); tip.position.x = 2.4; horn.add(tip);
  [0.7, 1.2, 1.7].forEach(x => { const hole = cyl(0.06, 0.06, 0.16, '#bbb', { seg: 8 }); hole.position.x = x; horn.add(hole); });
  const screw = cyl(0.12, 0.12, 0.18, '#888', { seg: 8, m: 1 }); horn.add(screw);
  g.add(horn);
  // cable
  const conn = new T.Group(); conn.position.set(3.6, 0.2, 2.2);
  const cb = box(0.9, 0.5, 0.35, '#18181b', {}); cb.position.set(0, 0.35, 0); conn.add(cb); g.add(conn);
  const cols = ['#6b3a1e', '#d92b2b', '#ff8c1a'], names = ['gnd', 'vcc', 'sig'], anchors = {};
  cols.forEach((c, i) => {
    const x = (i - 1) * 0.26; const curve = new T.CatmullRomCurve3([new T.Vector3(1.55, 0.6, (i - 1) * 0.12), new T.Vector3(2.2, 0.35, (i - 1) * 0.5 + 0.4), new T.Vector3(3.2 + x, 0.35, 1.7), new T.Vector3(3.6 + x, 0.4, 2.2)]);
    const t = mk(new T.TubeGeometry(curve, 24, 0.045, 6), M(c)); t.castShadow = false; g.add(t);
    anchors[names[i]] = new T.Vector3(3.6 + x, 0.78, 2.2);
    const pin = box(0.05, 0.3, 0.05, '#d8d8d8', { m: 1 }); pin.position.set(3.6 + x, 0.7, 2.2); g.add(pin);
  });
  anchors.body = new T.Vector3(0, 1.2, 0); anchors.top = new T.Vector3(0, 3.4, 0);
  return { group: g, anchors, hl: [body], tick(part, sim) {
    const pin = part.def.pin; let a = part.state.a === undefined ? 90 : part.state.a;
    const tgt = part.ready && sim && sim.servoA[pin] !== undefined ? sim.servoA[pin] : (part.state.a === undefined ? 90 : a);
    a = lerp(a, tgt, 0.22); part.state.a = a; horn.rotation.y = -(a - 90) * Math.PI / 180 + Math.PI;
  } };
}

let _mesh; function meshTex() { return _mesh || (_mesh = canvasTex(128, 128, c => { c.fillStyle = '#1c1c20'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#3d3d44'; c.lineWidth = 2; for (let i = 0; i < 128; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); } })); }
function buildUltra(def) {
  const g = new T.Group();
  const pcb = box(4.8, 2.1, 0.14, '#1c6fc4', { r: 0.5 }); pcb.position.set(0, 1.7, 0); g.add(pcb);
  [-1.2, 1.2].forEach(x => {
    const e = cyl(0.78, 0.78, 0.9, '#c8cdd3', { seg: 32, m: 0.9, r: 0.3 }); e.rotation.x = Math.PI / 2; e.position.set(x, 1.85, 0.5); g.add(e);
    const m = mk(new T.CylinderGeometry(0.64, 0.64, 0.05, 32), [M('#2b2b2f'), M('#fff', { map: meshTex(), r: .5 }), M('#2b2b2f')]); m.rotation.x = Math.PI / 2; m.position.set(x, 1.85, 0.97); g.add(m);
    const c = cyl(0.14, 0.14, 0.06, '#888', { seg: 12, m: 1 }); c.rotation.x = Math.PI / 2; c.position.set(x, 1.85, 1.0); g.add(c);
  });
  const x1 = box(0.9, 0.3, 0.3, '#c8cdd3', { m: 0.9 }); x1.position.set(0, 1.9, 0.2); g.add(x1);
  const ic = box(0.5, 0.4, 0.15, '#18181b', {}); ic.position.set(-0.2, 1.1, 0.12); g.add(ic);
  const t = new T.Mesh(new T.PlaneGeometry(3.0, 0.4), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(384, 48, c => { c.fillStyle = '#fff'; c.font = 'bold 30px system-ui'; c.textAlign = 'center'; c.fillText('HC-SR04', 192, 34); }) }));
  t.position.set(0, 1.0, 0.09); g.add(t);
  const hdr = box(2.0, 0.28, 0.3, '#1d1d20', {}); hdr.position.set(0, 0.55, 0); g.add(hdr);
  const names = ['vcc', 'trig', 'echo', 'gnd'], anchors = {};
  names.forEach((n, i) => { const x = -0.75 + i * 0.5; const p = box(0.07, 0.6, 0.07, '#d8d8d8', { m: 1 }); p.position.set(x, 0.3, 0); g.add(p); anchors[n] = new T.Vector3(x, 0.05, 0); });
  anchors.body = new T.Vector3(0, 1.6, 0.4); anchors.top = new T.Vector3(0, 3.0, 0.4);
  const pings = []; for (let i = 0; i < 4; i++) { const r = new T.Mesh(new T.RingGeometry(0.9, 1, 48), new T.MeshBasicMaterial({ color: '#7cf', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); r.userData.noPick = true; r.visible = false; pings.push(r); }
  const q = new T.Quaternion(), fwd = new T.Vector3();
  return { group: g, anchors, hl: [pcb], tick(part, sim, dt, S) {
    const tp = part.def.trig;
    const tg = sim ? (sim.stat.toggles[tp] || 0) : 0;
    if (tg !== part.state.lastTg) { part.state.lastTg = tg; if (tg > 0 && part.ready) part.state.pingT = 0; }
    if (part.state.pingT !== undefined) {
      part.state.pingT += dt; const u = part.state.pingT / 1000;
      if (u > 1.2) part.state.pingT = undefined;
      part.group.getWorldQuaternion(q); fwd.set(0, 0, 1).applyQuaternion(q);
      const o = part.group.localToWorld(new T.Vector3(0, 1.85, 1.1));
      pings.forEach((r, i) => {
        if (!r.parent) S.root.add(r);
        const k = clamp(u - i * 0.07, 0, 1); r.visible = part.state.pingT !== undefined && k > 0 && k < 1;
        r.quaternion.copy(q); r.position.copy(o).addScaledVector(fwd, k * (0.4 + S.env.dist * 0.045 * 1.6)); r.scale.setScalar(0.5 + k * 1.8); r.material.opacity = (1 - k) * 0.8;
      });
    } else pings.forEach(r => r.visible = false);
  }, provider(part, sim, S) { return () => part.ready ? { us: S.env.dist * 58, n: clamp(S.env.dist / 400, 0, 1) } : null; } };
}

function buildObstacle(def) {
  const g = new T.Group();
  const w = box(0.5, 3.6, 4.0, '#e9a23b', { r: 0.6 }); w.position.set(0, 1.9, 0); g.add(w);
  const stripe = box(0.52, 0.5, 4.02, '#2b2b2f', { r: .6 }); stripe.position.set(0, 1.0, 0); g.add(stripe);
  const hand = box(0.5, 0.01, 0.01, '#000', {}); hand.visible = false; g.add(hand);
  tagAll(g, def.id, { drag: true });
  return { group: g, anchors: { body: new T.Vector3(0, 2, 0), top: new T.Vector3(0, 4.2, 0) }, hl: [w], tick(part, sim, dt, S) {
    const sx = part.def.sensorX !== undefined ? part.def.sensorX : 6.0;
    part.group.position.x = lerp(part.group.position.x, sx + 1.4 + 0.45 + S.env.dist * 0.045, 0.4);
  }, move(part, dx, dy, S) { S.env.dist = clamp(S.env.dist + dx * 0.9, 2, 200); S.emit('env'); } };
}

function buildRgb(def) {
  const g = new T.Group();
  const prof = [[0, 0], [0.62, 0], [0.62, 0.1], [0.5, 0.1], [0.5, 0.75]];
  for (let a = 0; a <= 20; a++) { const t = a / 20 * Math.PI / 2; prof.push([Math.cos(t) * 0.5, 0.75 + Math.sin(t) * 0.5]); }
  const mat = new T.MeshPhysicalMaterial({ color: '#f2f2f2', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.8, emissive: new T.Color('#000'), emissiveIntensity: 1 });
  const dome = mk(new T.LatheGeometry(prof.map(p => new T.Vector2(p[0], p[1])), 32), mat); dome.position.set(1.5 * P, 0.62, 0); g.add(dome);
  [-0.2, 0, 0.2].forEach((dx, i) => { const d = box(0.07, 0.6, 0.07, ['#f33', '#3f3', '#38f'][i], { e: ['#f33', '#3f3', '#38f'][i], ei: 0.5 }); d.position.set(1.5 * P + dx, 0.95, 0); g.add(d); });
  [0, 1, 2, 3].forEach(i => { const l = leg(i * P, 0.35, 0.65, 0, 0.04); if (i === 1) l.scale.y = 1; g.add(l); });
  const glow = glowSprite('#ffffff', 5); glow.position.set(1.5 * P, 1.2, 0); g.add(glow);
  const pl = new T.PointLight('#fff', 0, 10, 1.6); pl.position.set(1.5 * P, 1.6, 0); g.add(pl);
  const anchors = { r: new T.Vector3(0, 0, 0), gnd: new T.Vector3(P, 0, 0), g: new T.Vector3(2 * P, 0, 0), b: new T.Vector3(3 * P, 0, 0), top: new T.Vector3(1.5 * P, 2.2, 0), body: new T.Vector3(1.5 * P, 1.1, 0) };
  return { group: g, anchors, hl: [dome], tick(part, sim) {
    const pn = part.def.pins || [9, 10, 11]; let c = [0, 0, 0];
    if (part.ready && sim) c = pn.map(p => sim.out[p] || 0);
    const col = new T.Color(c[0], c[1], c[2]); const lum = Math.max(c[0], c[1], c[2]);
    col.convertSRGBToLinear && 0; mat.emissive.copy(col); mat.emissiveIntensity = 1.6 * lum; mat.color.setRGB(0.55 + c[0] * 0.45, 0.55 + c[1] * 0.45, 0.55 + c[2] * 0.45);
    glow.material.color.copy(col.clone().multiplyScalar(1 / Math.max(lum, 0.01))); glow.material.opacity = lum * 0.95; glow.scale.setScalar(3 + lum * 3); pl.color.copy(col); pl.intensity = lum * 1.2;
  } };
}

function buildLamp(def) {
  const g = new T.Group();
  const base = cyl(1.2, 1.4, 0.3, '#33363d', { seg: 32, r: 0.5 }); base.position.y = 0.15; g.add(base);
  const arm = cyl(0.1, 0.1, 3.4, '#9aa0a8', { seg: 12, m: .8 }); arm.position.set(0, 1.9, 0); g.add(arm);
  const arm2 = cyl(0.1, 0.1, 2.6, '#9aa0a8', { seg: 12, m: .8 }); arm2.rotation.z = Math.PI / 2 - 0.3; arm2.position.set(1.15, 3.5, 0); g.add(arm2);
  const head = cyl(0.4, 0.95, 0.9, '#e8b730', { seg: 28, r: .4 }); head.position.set(2.3, 3.4, 0); head.rotation.z = -Math.PI / 2 + 0.2; g.add(head);
  const bulbMat = new T.MeshStandardMaterial({ color: '#fff7d6', emissive: new T.Color('#ffe9a0'), emissiveIntensity: 1 });
  const bulb = mk(new T.SphereGeometry(0.45, 20, 20), bulbMat); bulb.position.set(2.7, 3.2, 0); g.add(bulb);
  const glow = glowSprite('#ffe9a0', 7); glow.position.copy(bulb.position); g.add(glow);
  const sp = new T.PointLight('#ffe2a0', 0, 22, 1.3); sp.position.copy(bulb.position); g.add(sp);
  g.userData.click = true;
  return { group: g, anchors: { body: new T.Vector3(1, 2.2, 0), top: new T.Vector3(1, 4.6, 0) }, hl: [head], tick(part, sim, dt, S) {
    const on = S.env.light > 0.5; part.state.k = lerp(part.state.k === undefined ? (on ? 1 : 0) : part.state.k, on ? 1 : 0, 0.2);
    bulbMat.emissiveIntensity = 0.1 + part.state.k * 2; glow.material.opacity = part.state.k * 0.9; sp.intensity = part.state.k * 1.6;
  }, click(part, hit, S) { S.setEnv({ light: S.env.light > 0.5 ? 0.1 : 1 }); } };
}

function buildMug(def) {
  const g = new T.Group();
  const cup = cyl(1.0, 0.85, 1.7, '#f2f2f2', { seg: 32, r: 0.3 }); cup.position.y = 0.85; g.add(cup);
  const liq = cyl(0.88, 0.88, 0.04, '#6b3b1e', { seg: 32, r: 0.2 }); liq.position.y = 1.62; g.add(liq);
  const hnd = mk(new T.TorusGeometry(0.5, 0.12, 10, 24, Math.PI), M('#f2f2f2', { r: 0.3 })); hnd.rotation.z = -Math.PI / 2; hnd.position.set(1.0, 0.85, 0); g.add(hnd);
  const steam = []; for (let i = 0; i < 4; i++) { const s = glowSprite('#ffffff', 1.4); s.userData.i = i; g.add(s); steam.push(s); }
  const lab = new T.Mesh(new T.PlaneGeometry(1.2, 0.5), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(128, 64, c => { c.fillStyle = '#d33'; c.font = 'bold 40px system-ui'; c.textAlign = 'center'; c.fillText('♨', 64, 46); }) })); lab.position.set(0, 0.95, 1.02); g.add(lab);
  g.userData.click = true;
  return { group: g, anchors: { body: new T.Vector3(0, 1.2, 0), top: new T.Vector3(0, 3.0, 0) }, hl: [cup], tick(part, sim, dt, S) {
    const hot = S.env.temp > 32, cold = S.env.temp < 12; liq.material = M(cold ? '#bfe6ff' : '#6b3b1e', { r: 0.2 });
    part.state.t = (part.state.t || 0) + dt * 0.001;
    steam.forEach((s, i) => { const ph = (part.state.t * 0.6 + i / 4) % 1; s.position.set(Math.sin(ph * 6 + i) * 0.25, 1.8 + ph * 1.8, 0); s.material.opacity = hot ? (1 - ph) * 0.45 : 0; s.scale.setScalar(0.8 + ph * 1.4); });
    lab.material.color && 0;
  }, click(part, hit, S) { const t = S.env.temp; S.setEnv({ temp: t > 32 ? 4 : t < 12 ? 24 : 55 }); } };
}

function buildLaptop(def) {
  const g = new T.Group();
  const base = box(5, 0.2, 3.4, '#9aa0a8', { m: 0.7, r: 0.35 }); base.position.y = 0.1; g.add(base);
  const screen = new T.Group(); screen.position.set(0, 0.2, -1.7); screen.rotation.x = -0.25;
  const sb = box(5, 3.2, 0.14, '#2a2d33', { m: .5 }); sb.position.y = 1.6; screen.add(sb);
  const disp = new T.Mesh(new T.PlaneGeometry(4.6, 2.9), new T.MeshBasicMaterial({ map: canvasTex(512, 320, (c, w, h) => {
    c.fillStyle = '#0f1b2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#00979d'; c.fillRect(0, 0, w, 30); c.fillStyle = '#fff'; c.font = 'bold 18px system-ui'; c.fillText('  sketch.ino  •  Arduino IDE', 8, 21);
    c.font = '20px ui-monospace,monospace'; ['void setup() {', '  pinMode(13, OUTPUT);', '}', 'void loop() {', '  digitalWrite(13, HIGH);', '  delay(1000);', '}'].forEach((s, i) => { c.fillStyle = i === 4 ? '#ffe14d' : '#9fd'; c.fillText(s, 18, 66 + i * 30); });
  }) })); disp.position.set(0, 1.6, 0.08); screen.add(disp); g.add(screen);
  return { group: g, anchors: { body: new T.Vector3(0, 1.5, 0), top: new T.Vector3(0, 3.6, 0) }, hl: [sb], tick() { } };
}

function buildCloud(def) {
  const g = new T.Group();
  const m = new T.MeshStandardMaterial({ color: '#f4f8ff', roughness: 0.9, emissive: new T.Color('#9fc4ff'), emissiveIntensity: 0.25 });
  [[0, 0, 0, 1.5], [1.4, -0.2, 0.2, 1.1], [-1.4, -0.2, -0.1, 1.15], [0.6, 0.6, 0, 1.0], [-0.6, 0.5, 0.1, 0.95], [2.3, -0.4, 0, 0.7], [-2.3, -0.4, 0, 0.7]].forEach(([x, y, z, r]) => { const s = mk(new T.SphereGeometry(r, 24, 24), m); s.position.set(x, y, z); g.add(s); });
  const ic = new T.Mesh(new T.PlaneGeometry(1.6, 1.0), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(128, 80, c => { c.fillStyle = '#3b82f6'; c.font = 'bold 44px system-ui'; c.textAlign = 'center'; c.fillText('☁ IoT', 64, 56); }) })); ic.position.set(0, 0, 1.55); g.add(ic);
  return { group: g, anchors: { body: new T.Vector3(0, 0, 0), top: new T.Vector3(0, 2.2, 0), mid: new T.Vector3(0, 0, 0) }, hl: [], tick(part, sim, dt) { part.state.t = (part.state.t || 0) + dt * 0.001; part.group.position.y = (part.def.at ? part.def.at[1] : 7) + Math.sin(part.state.t * 1.2) * 0.15; } };
}

function buildBattery(def) {
  const g = new T.Group();
  const b = box(3.6, 1.5, 1.6, '#1a1a1d', { r: .5 }); b.position.y = 0.75; g.add(b);
  const lab = box(3.62, 0.9, 1.62, '#f4b400', { r: .4 }); lab.position.y = 0.75; g.add(lab);
  const t = new T.Mesh(new T.PlaneGeometry(3.0, 0.6), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(256, 48, c => { c.fillStyle = '#222'; c.font = 'bold 30px system-ui'; c.textAlign = 'center'; c.fillText('9V BATTERY', 128, 34); }) })); t.position.set(0, 0.75, 0.82); g.add(t);
  const sw = new T.Group(); sw.position.set(0, 1.5, 0);
  const lever = box(0.25, 0.7, 0.5, '#e33', {}); lever.position.y = 0.3; lever.rotation.z = 0.5; sw.add(lever); g.add(sw);
  const plate = box(1.0, 0.1, 0.9, '#ddd', {}); plate.position.y = 1.52; g.add(plate);
  tagAll(sw, def.id, { click: true });
  const anchors = { '+': new T.Vector3(1.9, 0.9, 0), '-': new T.Vector3(-1.9, 0.9, 0), body: new T.Vector3(0, 1, 0), top: new T.Vector3(0, 2.8, 0) };
  g.userData.click = true;
  return { group: g, anchors, hl: [lever], tick(part) { part.state.k = lerp(part.state.k || 0, part.state.on ? 1 : 0, 0.3); lever.rotation.z = lerp(0.6, -0.6, part.state.k); lever.material = M(part.state.on ? '#2c2' : '#e33'); },
    click(part, hit, S) { part.state.on = !part.state.on; S.emit('battery', part); } };
}

/* ---------- catalog ---------- */
const INFO = {
  uno: { name: 'Arduino Uno', what: 'A small programmable computer on one board. You write a program, copy it onto the board, and it controls things connected to its pins.', fact: 'It has a 16 MHz chip called the ATmega328P with 32 KB of memory for your program.' },
  esp32: { name: 'ESP32 board', what: 'An Arduino-style board with built-in Wi-Fi and Bluetooth. It is the "I" in IoT: it can talk to the internet.', fact: 'It runs at 240 MHz and has about 30 usable pins.' },
  bb: { name: 'Breadboard', what: 'A plastic board full of tiny sockets. Metal strips inside connect holes together, so you can build circuits without soldering.', fact: 'The 5 holes in a short column (a–e or f–j) are all connected together. Click one to see.' },
  led: { name: 'LED', what: 'Light Emitting Diode: a tiny lamp that glows when current flows the right way.', fact: 'It has a long leg (+) and a short leg (−). Wrong way round = it will not light up.' },
  resistor: { name: 'Resistor', what: 'A part that limits how much current can flow. It protects the LED from getting too much power.', fact: 'The coloured stripes tell you its value. This one is 220 Ω (ohms).' },
  button: { name: 'Push button', what: 'A switch that connects two sides only while you hold it down.', fact: 'Press and hold it in the 3D view with your mouse.' },
  pot: { name: 'Potentiometer', what: 'A knob you can turn. Turning it changes how much voltage comes out of its middle pin.', fact: 'Drag the knob sideways to turn it. The Arduino reads 0 to 1023.' },
  ldr: { name: 'Light sensor (LDR)', what: 'A resistor whose value changes with light. Bright light = easy for current to pass.', fact: 'LDR means Light Dependent Resistor.' },
  tmp: { name: 'TMP36 temperature sensor', what: 'It outputs a voltage that goes up as it gets warmer: 0.5 V + 0.01 V for every °C.', fact: 'At 25 °C it outputs 0.75 V.' },
  buzzer: { name: 'Passive buzzer', what: 'A tiny speaker. The Arduino sends it a rapid on/off signal and the frequency decides the pitch.', fact: 'Higher frequency = higher note. 440 Hz is the note A.' },
  servo: { name: 'Servo motor', what: 'A small motor that turns to an exact angle between 0° and 180° and holds it there.', fact: 'Three wires: brown = GND, red = 5V power, orange = signal.' },
  ultra: { name: 'HC-SR04 distance sensor', what: 'It shouts a very high-pitched "ping" and listens for the echo. The time the echo takes tells you the distance.', fact: 'Sound travels about 1 cm every 29 microseconds.' },
  obstacle: { name: 'Obstacle', what: 'Something for the sensor to measure. Drag it left and right.', fact: '' },
  rgb: { name: 'RGB LED', what: 'Three LEDs (red, green, blue) in one bulb. Mix them to make any colour.', fact: 'Red + green = yellow. All three = white.' },
  lamp: { name: 'Desk lamp', what: 'Click it to switch the room light on or off for the light sensor.', fact: '' },
  mug: { name: 'Mug', what: 'Click it to make the air around the sensor hot, cold or normal.', fact: '' },
  laptop: { name: 'Your computer', what: 'You write the code here, then upload it to the board through the USB cable.', fact: '' },
  cloud: { name: 'The cloud', what: 'Computers on the internet that store and share data from your devices.', fact: 'IoT = Internet of Things: everyday objects that send and receive data online.' },
  battery: { name: '9V battery', what: 'A power source with a + side and a − side. Click the red switch.', fact: '' },
  wire: { name: 'Jumper wire', what: 'A wire with metal ends that carries electricity from one spot to another.', fact: '' },
};

const CATALOG = { led: buildLed, resistor: buildResistor, button: buildButton, pot: buildPot, ldr: buildLdr, tmp: buildTmp, buzzer: buildBuzzer,
  servo: buildServo, ultra: buildUltra, obstacle: buildObstacle, rgb: buildRgb, lamp: buildLamp, mug: buildMug, laptop: buildLaptop, cloud: buildCloud, battery: buildBattery };

root.SparkParts = { CATALOG, INFO, buildUno, buildEsp32, buildBreadboard, bbHole, BB, P, ROWZ, M, box, cyl, sph, glowSprite, canvasTex, lerp, clamp, tagAll };
})(window);
