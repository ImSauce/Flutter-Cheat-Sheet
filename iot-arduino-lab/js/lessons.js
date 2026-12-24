/* Spark Lab – shared data + scene helpers. Lessons/activities are added by the other data files. */
(function () {
'use strict';
const H = {};
const pin = p => 'board:' + p;

/* An LED + resistor wired in the top half of the breadboard.
   c = first column. Resistor c→c+4, LED cathode at c+5 (anode c+4).  */
H.led = (id, c, p, color, wire) => ({
  parts: [
    { id: 'r_' + id, type: 'resistor', at: 'bb:' + c + 'c', to: 'bb:' + (c + 4) + 'c', opt: { ohms: '220' } },
    { id, type: 'led', at: 'bb:' + (c + 5) + 'd', rot: 180, pin: p, opt: { color } },
  ],
  wires: [
    { id: 'w_' + id + 's', a: pin(p), b: 'bb:' + c + 'a', color: wire || '#ff9f43', for: id },
    { id: 'w_' + id + 'g', a: 'bb:' + (c + 5) + 'a', b: 'bb:t-' + (c + 5), color: '#222', for: id },
  ],
});
H.railsTop = (forIds, board) => ({ parts: [], wires: [{ id: 'wGND', a: pin(board === 'esp32' ? 'GND' : 'GNDt'), b: 'bb:t-2', color: '#222', for: forIds }] });
H.rail5Top = (forIds) => ({ parts: [], wires: [{ id: 'w5V', a: pin('5V'), b: 'bb:t+2', color: '#e23', for: forIds }] });
H.gndB = (forIds, board) => ({ parts: [], wires: [{ id: 'wGNDb', a: pin(board === 'esp32' ? 'GND' : 'GND'), b: 'bb:b-2', color: '#222', for: forIds }] });
H.v5B = (forIds, board) => ({ parts: [], wires: [{ id: 'w5Vb', a: pin(board === 'esp32' ? '3V3' : '5V'), b: 'bb:b+2', color: '#e23', for: forIds }] });
H.button = (id, C, p) => ({
  parts: [{ id, type: 'button', at: 'bb:' + C + 'e', pin: p, opt: { mode: 'pullup', color: '#e33' } }],
  wires: [{ id: 'w_' + id + 's', a: pin(p), b: 'bb:' + C + 'a', color: '#ffd23f', for: id }, { id: 'w_' + id + 'g', a: 'bb:' + C + 'j', b: 'bb:b-' + C, color: '#222', for: id }],
});
H.pot = (id, C, p) => ({
  parts: [{ id, type: 'pot', at: 'bb:' + C + 'g', pin: p }],
  wires: [{ id: 'w_' + id + 'g', a: 'bb:' + C + 'j', b: 'bb:b-' + C, color: '#222', for: id },
    { id: 'w_' + id + 's', a: pin(p), b: 'bb:' + (C + 1) + 'j', color: '#3ddc97', for: id },
    { id: 'w_' + id + '5', a: 'bb:' + (C + 2) + 'j', b: 'bb:b+' + (C + 2), color: '#e23', for: id }],
});
H.ldr = (id, C, p) => ({
  parts: [{ id, type: 'ldr', at: 'bb:' + C + 'g', pin: p }, { id: 'r_' + id, type: 'resistor', at: 'bb:' + (C + 2) + 'i', to: 'bb:' + (C + 6) + 'i', opt: { ohms: '10k' } }],
  wires: [{ id: 'w_' + id + '5', a: 'bb:' + C + 'j', b: 'bb:b+' + C, color: '#e23', for: id },
    { id: 'w_' + id + 's', a: pin(p), b: 'bb:' + (C + 2) + 'j', color: '#3ddc97', for: id },
    { id: 'w_' + id + 'g', a: 'bb:' + (C + 6) + 'j', b: 'bb:b-' + (C + 6), color: '#222', for: id }],
});
H.tmp = (id, C, p, board) => ({
  parts: [{ id, type: 'tmp', at: 'bb:' + C + 'g', pin: p }],
  wires: [{ id: 'w_' + id + '5', a: 'bb:' + C + 'j', b: 'bb:b+' + C, color: '#e23', for: id },
    { id: 'w_' + id + 's', a: pin(p), b: 'bb:' + (C + 1) + 'j', color: '#3ddc97', for: id },
    { id: 'w_' + id + 'g', a: 'bb:' + (C + 2) + 'j', b: 'bb:b-' + (C + 2), color: '#222', for: id }],
});
H.buzzer = (id, C, p) => ({
  parts: [{ id, type: 'buzzer', at: 'bb:' + C + 'g', pin: p }],
  wires: [{ id: 'w_' + id + 's', a: pin(p), b: 'bb:' + C + 'j', color: '#5a96ff', for: id }, { id: 'w_' + id + 'g', a: 'bb:' + (C + 3) + 'j', b: 'bb:b-' + (C + 3), color: '#222', for: id }],
});
H.rgb = (id, pins) => ({
  parts: [
    { id: 'rr_' + id, type: 'resistor', at: 'bb:8d', to: 'bb:12d', opt: { ohms: '220' } },
    { id: 'rg_' + id, type: 'resistor', at: 'bb:9c', to: 'bb:14c', opt: { ohms: '220' } },
    { id: 'rb_' + id, type: 'resistor', at: 'bb:10b', to: 'bb:15b', opt: { ohms: '220' } },
    { id, type: 'rgb', at: 'bb:12e', pins },
  ],
  wires: [{ id: 'w_' + id + 'r', a: pin(pins[0]), b: 'bb:8a', color: '#ff4d4d', for: id }, { id: 'w_' + id + 'g', a: pin(pins[1]), b: 'bb:9a', color: '#3ddc97', for: id },
    { id: 'w_' + id + 'b', a: pin(pins[2]), b: 'bb:10a', color: '#5a96ff', for: id }, { id: 'w_' + id + 'x', a: 'bb:13a', b: 'bb:t-13', color: '#222', for: id }],
});
H.scene = (opts, ...pieces) => {
  const sc = Object.assign({ board: 'uno', bb: true, powered: true, parts: [], wires: [] }, opts || {});
  pieces.forEach(p => { sc.parts.push(...(p.parts || [])); sc.wires.push(...(p.wires || [])); });
  return sc;
};
/* Label helper: dot label on the 3D scene that opens an info card when clicked */
H.lb = (id, a, t, d, f, extra) => Object.assign({ id, a, t, d, f, dot: true }, extra || {});
/* Quick quiz item */
H.q = (q, a, c, why) => ({ q, a, c, why });

/* --------------------------------------------------------------- data */
const SPARK = window.SPARK = {
  H,
  modules: [
    { id: 'm1', n: 1, title: 'Hello, Arduino', blurb: 'Meet the board and make your very first light.', color: '#ffd23f' },
    { id: 'm2', n: 2, title: 'Coding basics', blurb: 'Variables, talking to your computer, loops and functions.', color: '#ff9f43' },
    { id: 'm3', n: 3, title: 'Inputs & outputs', blurb: 'Buttons, knobs, dimming lights, sounds and light sensing.', color: '#3ddc97' },
    { id: 'm4', n: 4, title: 'Sensors & motion', blurb: 'Motors, distance, temperature and colour.', color: '#5a96ff' },
    { id: 'm5', n: 5, title: 'The Internet of Things', blurb: 'Connect to Wi-Fi, send data to the cloud, control things remotely.', color: '#a78bfa' },
  ],
  lessons: [], activities: [],
};

/* Home page hero: a blinking LED on a spinning breadboard */
SPARK.hero = {
  scene: H.scene({ spin: true, cam: { t: [5, 0, 0.5], d: 24, az: 12, el: 50 } }, H.led('led1', 2, 9, 'red'), H.railsTop('led1')),
  code: 'void setup(){ pinMode(9,OUTPUT); pinMode(13,OUTPUT); }\nvoid loop(){ digitalWrite(9,HIGH); digitalWrite(13,LOW); delay(600); digitalWrite(9,LOW); digitalWrite(13,HIGH); delay(600); }',
};

/* Parts library */
const free = (type, extra, id) => Object.assign({ id: id || 'x', type, at: [0, 0, 0], camD: 11 }, extra);
const showScene = (parts, t, d, az, el, extra) => Object.assign({ board: null, bb: false, spin: true, parts, cam: { t, d, az: az || 0, el: el || 38 } }, extra || {});
SPARK.partsShow = [
  { type: 'uno', em: '🧠', name: 'Arduino Uno', tag: 'The brain', scene: { board: 'uno', bb: false, cable: false, spin: true, powered: true, cam: { t: [0, 0, 0], d: 16, az: 0, el: 52 } } },
  { type: 'led', em: '💡', name: 'LED', tag: 'A tiny light', scene: showScene([free('led', { scale: 2.4, opt: { color: 'red' } })], [0.6, 3, 0], 13) },
  { type: 'resistor', em: '🟫', name: 'Resistor', tag: 'Limits current', scene: showScene([{ id: 'x', type: 'resistor', at: [-2.2, 0.2, 0], to: [2.2, 0.2, 0], opt: { ohms: '220' } }], [0, 1, 0], 8) },
  { type: 'bb', em: '🧱', name: 'Breadboard', tag: 'Build without solder', scene: { board: null, bb: true, spin: true, cam: { t: [10.5, 0, 0], d: 17, az: 0, el: 58 } } },
  { type: 'button', em: '🔴', name: 'Push button', tag: 'Input: press me', scene: showScene([free('button', { scale: 3 })], [1.5, 1.4, 1.5], 9, 0, 45, { spin: false }) },
  { type: 'pot', em: '🎛', name: 'Potentiometer', tag: 'Input: a knob', scene: showScene([free('pot', { scale: 2.4 })], [1.2, 2, -0.5], 11, 0, 42, { spin: false }) },
  { type: 'buzzer', em: '🔔', name: 'Buzzer', tag: 'Output: sound', scene: showScene([free('buzzer', { scale: 1.7 })], [1.3, 1.5, 0], 10) },
  { type: 'ldr', em: '🌗', name: 'Light sensor (LDR)', tag: 'Input: brightness', scene: showScene([free('ldr', { scale: 3 })], [1.5, 3, 0], 9) },
  { type: 'servo', em: '⚙', name: 'Servo motor', tag: 'Output: precise motion', scene: showScene([free('servo', { scale: 1.2 })], [1, 1.8, 0.5], 12) },
  { type: 'ultra', em: '📡', name: 'Distance sensor', tag: 'Input: how far?', scene: showScene([free('ultra', { scale: 1.3 })], [0, 2.6, 0.3], 11) },
  { type: 'tmp', em: '🌡', name: 'Temperature sensor', tag: 'Input: how warm?', scene: showScene([free('tmp', { scale: 3 })], [1.5, 3, 0], 9) },
  { type: 'rgb', em: '🌈', name: 'RGB LED', tag: 'Output: any colour', scene: showScene([free('rgb', { scale: 2.6 })], [1.9, 3, 0], 10, 0, 35) },
  { type: 'esp32', em: '📶', name: 'ESP32 (Wi-Fi board)', tag: 'The internet brain', scene: { board: 'esp32', bb: false, cable: false, spin: true, powered: true, cam: { t: [0, 0, 0], d: 15, az: 0, el: 52 } } },
];
})();
