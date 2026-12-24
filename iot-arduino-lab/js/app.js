/* Spark Lab – application shell: routing, lessons player, code editor, terminal. */
(function () {
'use strict';
const D = window.SPARK, INFO = SparkParts.INFO;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const app = $('#app');

/* ------------------------------------------------------------ storage */
const store = {
  d: (() => { try { return JSON.parse(localStorage.getItem('sparklab.v1') || '{}'); } catch (e) { return {}; } })(),
  save() { try { localStorage.setItem('sparklab.v1', JSON.stringify(this.d)); } catch (e) { /* private mode */ } },
  done(id) { return !!this.d['d_' + id]; },
  setDone(id) { this.d['d_' + id] = 1; this.save(); updateProgress(); },
};
function updateProgress() {
  const all = [...D.lessons, ...D.activities], n = all.filter(x => store.done(x.id)).length;
  $('#topProg').innerHTML = '<span>' + n + ' / ' + all.length + ' done</span><div class="bar"><i style="width:' + (n / all.length * 100) + '%"></i></div>';
}
let toastT;
function toast(msg) { const t = $('#toast'); t.innerHTML = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3600); }

/* ------------------------------------------------------------ editor */
const KW = /^(void|int|long|float|double|bool|boolean|byte|char|const|unsigned|short|String|if|else|for|while|do|return|break|continue|switch|case|default|true|false|static|volatile|new)$/;
const FN = /^(pinMode|digitalWrite|digitalRead|analogWrite|analogRead|delay|delayMicroseconds|millis|micros|tone|noTone|pulseIn|map|constrain|min|max|abs|random|sqrt|pow|setup|loop|begin|print|println|attach|write|available|read|send|get|status|localIP|randomSeed)$/;
const TY = /^(Serial|Servo|WiFi|Cloud)$/;
const CO = /^(HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|A[0-7]|PI|HEX|BIN|DEC|WL_CONNECTED)$/;
function hl(line) {
  return line.replace(/(\/\/.*$)|("(?:[^"\\]|\\.)*")|('(?:[^'\\]|\\.)')|(#\w+)|(\b\d+(?:\.\d+)?[fFuUlL]*\b)|([A-Za-z_]\w*)|([&<>])/g, (m, cm, st, ch, pp, num, id, sp) => {
    if (cm) return '<span class="t-cm">' + esc(cm) + '</span>';
    if (st || ch) return '<span class="t-str">' + esc(m) + '</span>';
    if (pp) return '<span class="t-pp">' + m + '</span>';
    if (num) return '<span class="t-num">' + m + '</span>';
    if (id) return KW.test(id) ? '<span class="t-kw">' + id + '</span>' : TY.test(id) ? '<span class="t-ty">' + id + '</span>' : CO.test(id) ? '<span class="t-co">' + id + '</span>' : FN.test(id) ? '<span class="t-fn">' + id + '</span>' : id;
    if (sp) return esc(sp);
    return m;
  });
}
class Editor {
  constructor(host, opts) {
    this.opts = opts || {};
    host.innerHTML = '<div class="ed"><div class="ed-scroll"><div class="ed-inner"><div class="ed-lines"></div><textarea class="ed-ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Arduino code editor"></textarea></div></div></div>';
    this.scroll = $('.ed-scroll', host); this.linesEl = $('.ed-lines', host); this.ta = $('.ed-ta', host); this.inner = $('.ed-inner', host);
    this.newIdx = new Set(); this.newText = new Set(); this.edited = false; this.exec = 0; this.err = 0; this.flashIdx = -1;
    this.ta.addEventListener('input', () => { this.edited = true; this.err = 0; this.render(); this.opts.onEdit && this.opts.onEdit(); });
    this.ta.addEventListener('keydown', e => this.key(e));
    this.ta.addEventListener('scroll', () => { this.ta.scrollTop = 0; this.ta.scrollLeft = 0; });
  }
  key(e) {
    const ta = this.ta;
    if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '  '); }
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.opts.onRun && this.opts.onRun(); }
    else if (e.key === 'Enter') {
      e.preventDefault(); const v = ta.value, s = ta.selectionStart; const ls = v.lastIndexOf('\n', s - 1) + 1; const line = v.slice(ls, s);
      let ind = /^\s*/.exec(line)[0]; if (/\{\s*$/.test(line)) ind += '  ';
      document.execCommand('insertText', false, '\n' + ind);
    } else if (e.key === '}') {
      const v = ta.value, s = ta.selectionStart, ls = v.lastIndexOf('\n', s - 1) + 1;
      if (/^\s+$/.test(v.slice(ls, s)) && s - ls >= 2) { e.preventDefault(); ta.setSelectionRange(s - 2, s); document.execCommand('insertText', false, '}'); }
    }
  }
  get value() { return this.ta.value; }
  setCode(text, newIdx) {
    this.ta.value = text; this.newIdx = new Set(newIdx || []); this.edited = false; this.err = 0;
    this.newText = new Set([...this.newIdx].map(i => text.split('\n')[i].trim()).filter(Boolean));
    this.render();
    if (this.newIdx.size) { const first = Math.min(...this.newIdx); this.scrollToLine(first); }
  }
  scrollToLine(i) {
    const y = i * 20, sc = this.scroll;
    if (y < sc.scrollTop + 10 || y > sc.scrollTop + sc.clientHeight - 70) sc.scrollTo({ top: Math.max(0, y - 60), behavior: 'smooth' });
  }
  setExec(n) { if (n !== this.exec) { this.exec = n; this.paint(); } }
  setError(n) { this.err = n; this.render(); if (n) this.scrollToLine(n - 1); }
  flash(text) {
    const lines = this.ta.value.split('\n'); const t = text.trim();
    let idx = lines.findIndex((l, i) => this.newIdx.has(i) && l.trim() === t); if (idx < 0) idx = lines.findIndex(l => l.trim() === t);
    this.flashIdx = idx; this.paint(); if (idx >= 0) this.scrollToLine(idx);
  }
  render() {
    const lines = this.ta.value.split('\n');
    this.html = lines.map(l => hl(l) || ' ');
    this.lines = lines;
    const maxLen = Math.max(...lines.map(l => l.length), 20);
    this.ta.style.height = (lines.length * 20 + 48) + 'px'; this.inner.style.width = 'calc(' + (maxLen + 2) + 'ch + 64px)';
    this.paint();
  }
  paint() {
    const frag = this.html.map((h, i) => {
      let c = 'l';
      const isNew = this.edited ? (this.newText.has(this.lines[i].trim())) : this.newIdx.has(i);
      if (isNew) c += ' new'; if (this.exec === i + 1) c += ' exec'; if (this.err === i + 1) c += ' err'; if (this.flashIdx === i) c += ' flash';
      return '<div class="' + c + '" data-n="' + (i + 1) + '">' + h + '</div>';
    }).join('');
    this.linesEl.innerHTML = frag;
  }
}

/* ------------------------------------------------------------ code parsing */
function parseCode(src) {
  return src.replace(/^\n/, '').replace(/\n$/, '').split('\n').map(l => {
    const m = /^(\d+)(?:-(\d+))?\| ?(.*)$/.exec(l); if (!m) throw new Error('bad code line: ' + l);
    return { a: +m[1], b: m[2] ? +m[2] : 1e9, t: m[3] };
  });
}

/* ------------------------------------------------------------ dashboard */
class Dash {
  constructor(host, cfg, sim) {
    this.cfg = cfg; this.sim = sim; this.hist = {}; this.last = {};
    this.el = document.createElement('div'); this.el.className = 'dash';
    this.el.innerHTML = '<h5><span>' + IC('cloud', 15) + ' SparkCloud</span><span class="net">offline</span></h5>' +
      (cfg.fields || []).map(f => '<div class="row" data-k="' + f.k + '"><small>' + f.label + '</small><div class="val">–</div><canvas width="220" height="34"></canvas></div>').join('') +
      (cfg.switch ? '<div class="row sw"><div><small>' + cfg.switch.label + '</small><b class="swv">OFF</b></div><button class="tg" aria-label="toggle ' + cfg.switch.label + '"></button></div>' : '');
    host.appendChild(this.el);
    this.tg = $('.tg', this.el);
    if (this.tg) this.tg.addEventListener('click', () => { this.on = !this.on; this.apply(); });
    this.on = false;
  }
  apply() { if (!this.tg) return; this.tg.classList.toggle('on', this.on); $('.swv', this.el).textContent = this.on ? 'ON' : 'OFF'; this.sim.cloudIn[this.cfg.switch.k] = this.on ? 1 : 0; }
  reset() { this.hist = {}; this.last = {}; $$('.row[data-k]', this.el).forEach(r => { $('.val', r).textContent = '–'; const c = $('canvas', r); c.getContext('2d').clearRect(0, 0, c.width, c.height); }); this.apply(); this.net('offline'); }
  net(t) { $('.net', this.el).textContent = t; $('.net', this.el).style.color = t === 'online' ? 'var(--green)' : ''; }
  push(k, v) {
    const f = (this.cfg.fields || []).find(x => x.k === k); if (!f) return;
    const h = this.hist[k] || (this.hist[k] = []); h.push(+v); if (h.length > 40) h.shift();
    const row = $('.row[data-k="' + k + '"]', this.el); $('.val', row).textContent = (Number.isInteger(+v) ? v : (+v).toFixed(1)) + ' ' + (f.unit || '');
    const c = $('canvas', row), g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
    const mn = Math.min(...h), mx = Math.max(...h, mn + 1); g.strokeStyle = '#1fd1bd'; g.lineWidth = 2; g.beginPath();
    h.forEach((y, i) => { const px = i / 39 * (c.width - 4) + 2, py = c.height - 4 - (y - mn) / (mx - mn) * (c.height - 8); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke();
  }
}

/* ------------------------------------------------------------ the workbench */
class Workbench {
  constructor(host, item, kind) {
    this.item = item; this.kind = kind; this.steps = item.steps || []; this.cur = -1; this.dead = false; this.timers = [];
    this.free = !!item.free;
    if (this.free) { const k = item.kits[0]; item.scene = k.scene; item.examples = k.examples; item.guide = k.guide; item.starter = k.starter; this.kit = 0; }
    this.code = item.code ? parseCode(item.code) : null;
    this.hasCode = !!(this.code || this.free);
    this.quizAt = item.quiz && item.quiz.length ? this.steps.length : -1;
    this.total = this.steps.length + (this.quizAt >= 0 ? 1 : 0) + (this.free ? 0 : 1);
    this.reveal = { parts: {}, wires: {} };
    this.steps.forEach((s, i) => { (s.show || []).forEach(id => { if (this.reveal.parts[id] === undefined) this.reveal.parts[id] = i; }); (s.wires || []).forEach(id => { if (this.reveal.wires[id] === undefined) this.reveal.wires[id] = i; }); });
    this.explored = new Set(); this.goalDone = false; this.seen = new Set(); this.okSteps = new Set(); this.quizAns = {};
    const backHref = kind === 'lesson' ? '#/learn' : kind === 'activity' ? '#/build' : '#/';
    host.innerHTML = `
    <div class="wb ${this.hasCode ? '' : 'nocode'}">
      <aside class="guide">
        <div class="g-head"><a class="back" href="${backHref}">${IC('back', 15)} ${kind === 'lesson' ? 'All lessons' : kind === 'activity' ? 'All activities' : 'Home'}</a>
          <h1>${esc(item.title)}</h1><div class="chips">${this.chips()}</div><div class="dots"></div></div>
        <div class="g-body"></div>
        <div class="g-foot"><button class="btn ghost" data-a="prev">${IC('back', 16)} Back</button><span class="count"></span><button class="btn primary" data-a="next">Next ${IC('next', 16)}</button></div>
      </aside>
      <section class="work">
        <div class="stage-wrap"><div class="stage"></div>
          <div class="tools"><button data-t="view" title="Reset the camera">${IC('view', 15)} View</button><button data-t="size" title="Give the 3D view more or less room">${IC('size', 15)} Size</button><button data-t="snd" title="Sound on/off" class="on">${IC('sound', 16)}</button></div>
        </div>
        <div class="code-wrap">
          <div class="code-pane">
            <div class="pane-bar"><span class="ttl">${IC('file', 15)} sketch.ino</span><span class="edited">edited</span><span class="sp"></span>
              ${this.free ? '<select class="kitsel" aria-label="Choose a hardware kit">' + item.kits.map((k, i) => '<option value="' + i + '">' + esc(k.name) + '</option>').join('') + '</select><select class="exsel" aria-label="Load an example"><option value="">Examples…</option>' + (item.examples || []).map((e, i) => '<option value="' + i + '">' + esc(e.title) + '</option>').join('') + '</select>' : ''}
              <select class="spd" title="Speed of the simulation"><option value="1">1× speed</option><option value="2">2×</option><option value="5">5×</option><option value="10">10×</option></select>
              <button class="btn sm" data-c="reset" title="Put the code back the way this step wants it">${IC('reset', 14)} Reset</button>
              <button class="btn sm green" data-c="run"><span>${IC('play', 13)} Upload &amp; Run</span></button></div>
            <div class="edhost" style="display:contents"></div>
          </div>
          <div class="term-pane">
            <div class="pane-bar"><div class="term-tabs"><button data-tab="term" class="on">Terminal</button><button data-tab="ser">Serial Monitor</button></div><span class="sp"></span><span class="ttl"><i class="live"></i><span class="st">stopped</span></span><button class="btn sm ghost" data-c="clear">Clear</button></div>
            <div class="term-body" data-pane="term"></div>
            <div class="term-body" data-pane="ser" hidden></div>
            <div class="term-in"><span class="pr">$</span><input class="tin" placeholder="type  help  and press Enter" spellcheck="false" autocomplete="off" aria-label="Terminal command"></div>
          </div>
        </div>
      </section>
    </div>`;
    this.host = host;
    this.g = { body: $('.g-body', host), prev: $('[data-a=prev]', host), next: $('[data-a=next]', host), count: $('.count', host), dots: $('.dots', host) };
    this.sim = new SparkSim.Sim({ board: item.scene.board || 'uno' });
    this.stage = new SparkStage($('.stage', host));
    this.stageWrap = $('.stage-wrap', host);
    if (this.hasCode) {
      this.editor = new Editor($('.edhost', host), { onRun: () => this.run(), onEdit: () => $('.edited', host).classList.add('on') });
      $('.edhost', host).replaceWith(this.editor.ta.closest('.ed'));
    }
    this.tp = { term: $('[data-pane=term]', host), ser: $('[data-pane=ser]', host) };
    this.bind();
    this.buildEnv();
    if (item.scene.dash) { this.dash = new Dash(this.stageWrap, item.scene.dash, this.sim); }
    if (this.free) { this.cur = 0; this.enter(0, false); }
    else this.enter(0, false);
    this.tlog('Spark Lab terminal ready. Type  help  to see what you can do.', 'dim');
  }
  chips() {
    const it = this.item; let h = '';
    if (it.level) h += '<span class="lv ' + it.level + '">' + it.level + '</span> ';
    return h;
  }
  later(fn, ms) { const t = setTimeout(() => { if (!this.dead) fn(); }, ms); this.timers.push(t); return t; }
  destroy() {
    this.dead = true; this.timers.forEach(clearTimeout); this.sim.stop(true); this.stage.destroy();
    document.removeEventListener('keydown', this._key);
  }
  /* ---------------- events ---------------- */
  bind() {
    const h = this.host, st = this.stage, sim = this.sim;
    this.g.prev.onclick = () => this.go(this.cur - 1);
    this.g.next.onclick = () => this.next();
    $$('[data-t]', h).forEach(b => b.onclick = () => {
      const t = b.dataset.t;
      if (t === 'view') st.flyTo(this.stepCam(this.cur));
      else if (t === 'size') { const w = $('.work', h); const c = w.classList.contains('f3d') ? 'fcode' : w.classList.contains('fcode') ? '' : 'f3d'; w.classList.remove('f3d', 'fcode'); if (c) w.classList.add(c); setTimeout(() => st._rs(), 350); }
      else if (t === 'snd') { st.audio.muted = !st.audio.muted; b.classList.toggle('on', !st.audio.muted); b.innerHTML = IC(st.audio.muted ? 'mute' : 'sound', 16); if (st.audio.muted && st.audio.ctx) st.audio.silence(); }
    });
    $$('[data-c]', h).forEach(b => b.onclick = () => {
      const c = b.dataset.c;
      if (c === 'run') this.running ? this.stopRun() : this.run();
      else if (c === 'reset') this.resetCode();
      else if (c === 'clear') { this.tp.term.innerHTML = ''; this.tp.ser.innerHTML = ''; }
    });
    $$('[data-tab]', h).forEach(b => b.onclick = () => this.tab(b.dataset.tab));
    const spd = $('.spd', h); if (spd) spd.onchange = () => { sim.speed = +spd.value; };
    const ks = $('.kitsel', h); if (ks) ks.onchange = () => this.applyKit(+ks.value);
    const ex = $('.exsel', h); if (ex) ex.onchange = () => { if (ex.value === '') return; const e = this.item.examples[+ex.value]; this.editor.setCode(e.code, []); $('.edited', h).classList.remove('on'); this.stopRun(); this.tlog('Loaded example: ' + e.title, 'cm'); ex.value = ''; };
    const tin = $('.tin', h);
    tin.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return; const v = tin.value; tin.value = '';
      if (this.tab() === 'ser') { this.sendSerial(v); } else this.command(v);
    });
    $('.term-tabs', h).addEventListener('click', () => { const s = this.tab() === 'ser'; $('.pr', h).textContent = s ? '>' : '$'; tin.placeholder = s ? 'send text to the Arduino (Serial.read)…' : 'type  help  and press Enter'; });
    st.onFrame = dt => this.frame(dt);
    st.on('part', p => this.onPart(p)).on('label', l => this.onLabel(l)).on('bbclick', () => { this.bbDone = true; this.info('Breadboard', 'The glowing strip shows holes that are <b>connected inside</b>. Anything plugged into the same strip shares the same wire.', 'Rows a–e are one side, f–j the other. The gap in the middle separates them.'); })
      .on('wired', id => { this.checkGoal(); }).on('usb', on => { this.checkGoal(); if (on) toast('USB connected. The ON light is lit.'); })
      .on('env', e => { this.syncEnv(); this.envMoved = true; })
      .on('press', () => { this.pressedAny = true; this.checkGoal(); });
    sim.onSerial = t => this.serialAppend(t);
    sim.onError = (msg, line) => { this.tlog('runtime error (line ' + line + '): ' + msg, 'er'); this.editor && this.editor.setError(line); this.setRunning(false); };
    sim.onStop = () => { this.setRunning(false); };
    sim.onEvent = (k, v) => {
      if (k === 'cloudSend') { this.dash && this.dash.push(v.k, v.v); this.dash && this.dash.net('online'); st.packet('board:antenna', 'cloud.body'); }
      if (k === 'wifi') { if (this.dash && v === 3) this.dash.net('online'); if (v === 4) this.tlog('Wi-Fi failed: ' + sim.wifi.reason, 'er'); }
    };
    this._key = e => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
      if (e.key === 'ArrowRight' && !this.free) this.next(); else if (e.key === 'ArrowLeft' && !this.free) this.go(this.cur - 1);
    };
    document.addEventListener('keydown', this._key);
  }
  applyKit(i) {
    const k = this.item.kits[i]; this.kit = i; const it = this.item;
    it.scene = k.scene; it.examples = k.examples; it.guide = k.guide; it.starter = k.starter;
    this.stopRun(); this.reveal = { parts: {}, wires: {} };
    if (this.dash) { this.dash.el.remove(); this.dash = null; }
    if (k.scene.dash) this.dash = new Dash(this.stageWrap, k.scene.dash, this.sim);
    this.stage.load(this.sceneFor(0), this.sim);
    const ex = $('.exsel', this.host); ex.innerHTML = '<option value="">Examples…</option>' + k.examples.map((e, n) => '<option value="' + n + '">' + esc(e.title) + '</option>').join('');
    this.editor.setCode(k.starter, []); $('.edited', this.host).classList.remove('on');
    this.buildEnv(); this.renderGuide(); this.tlog('Switched kit: ' + k.name, 'cm');
  }
  tab(t) {
    if (!t) return $('[data-tab].on', this.host).dataset.tab;
    $$('[data-tab]', this.host).forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    this.tp.term.hidden = t !== 'term'; this.tp.ser.hidden = t !== 'ser';
    const s = t === 'ser'; $('.pr', this.host).textContent = s ? '>' : '$'; $('.tin', this.host).placeholder = s ? 'send text to the Arduino (Serial.read)…' : 'type  help  and press Enter';
  }
  /* ---------------- terminal ---------------- */
  tlog(text, cls) {
    const el = this.tp.term, d = document.createElement('div'); d.className = cls || 'o'; d.textContent = text; el.appendChild(d); el.scrollTop = el.scrollHeight;
  }
  serialAppend(t) {
    const el = this.tp.ser; let last = el.lastChild;
    if (!last || last.dataset.nl) { last = document.createElement('div'); last.className = 'sr'; el.appendChild(last); }
    const parts = t.split('\n');
    parts.forEach((p, i) => { last.textContent += p; if (i < parts.length - 1) { last.dataset.nl = '1'; last = document.createElement('div'); last.className = 'sr'; el.appendChild(last); } });
    if (!parts[parts.length - 1]) { /* ended with newline */ } else delete last.dataset.nl;
    while (el.children.length > 300) el.removeChild(el.firstChild);
    el.scrollTop = el.scrollHeight;
  }
  sendSerial(v) { this.tab('ser'); this.serialAppend('> ' + v + '\n'); for (const ch of v + '\n') this.sim.serialBuf.push(ch); }
  command(raw) {
    const c = raw.trim(); if (!c) return; this.tlog('$ ' + c, 'cm');
    const [cmd, ...a] = c.split(/\s+/);
    switch (cmd.toLowerCase()) {
      case 'help': this.tlog('Commands:\n  upload / run   compile your code and run it on the board\n  compile        only check the code for mistakes\n  stop           stop the program\n  reset          put the code back for this step\n  pins           show what every pin is doing right now\n  serial         open the Serial Monitor\n  speed <n>      run the simulation n times faster (1-10)\n  clear          wipe this screen\n  whoami         who are you? :)\nTip: Ctrl+Enter inside the editor also uploads.', 'o'); break;
      case 'upload': case 'run': case 'start': this.run(); break;
      case 'compile': case 'verify': this.compileOnly(); break;
      case 'stop': this.stopRun(); break;
      case 'reset': this.resetCode(); break;
      case 'clear': case 'cls': this.tp.term.innerHTML = ''; break;
      case 'serial': this.tab('ser'); break;
      case 'whoami': this.tlog('a future inventor', 'ok'); break;
      case 'speed': { const n = Math.max(1, Math.min(10, +a[0] || 1)); this.sim.speed = n; $('.spd', this.host).value = [1, 2, 5, 10].includes(n) ? n : 1; this.tlog('speed = ' + n + '×', 'ok'); break; }
      case 'pins': {
        const s = this.sim, ks = Object.keys(s.mode); if (!ks.length) { this.tlog('No pins configured yet. Your code has to call pinMode() first!', 'dim'); break; }
        this.tlog('PIN   MODE      VALUE\n' + ks.map(k => { const n = +k, nm = n >= 14 ? 'A' + (n - 14) : 'D' + n; const m = s.mode[k]; const v = m === 'out' ? (s.isPwm[k] ? 'PWM ' + Math.round((s.out[k] || 0) * 255) : (s.out[k] ? 'HIGH' : 'LOW')) : m === 'servo' ? (s.servoA[k] !== undefined ? Math.round(s.servoA[k]) + '°' : '-') : (m === 'pullup' || m === 'in') ? (s.readDigital(k) ? 'HIGH' : 'LOW') : '-'; return (nm + '    ').slice(0, 6) + ((m === 'out' ? 'OUTPUT' : m === 'pullup' ? 'PULLUP' : m === 'in' ? 'INPUT' : m) + '         ').slice(0, 10) + v; }).join('\n'), 'o'); break;
      }
      default: this.tlog(cmd + ': command not found. Type  help  to see the list.', 'er');
    }
  }
  /* ---------------- compile / run ---------------- */
  compileOnly() { return this.doCompile(true); }
  doCompile(only) {
    const code = this.editor.value; const esp = this.item.scene.board === 'esp32';
    this.editor.setError(0);
    this.tlog('$ arduino-cli compile --fqbn ' + (esp ? 'esp32:esp32:esp32' : 'arduino:avr:uno') + ' sketch', 'cm');
    try {
      const r = this.sim.load(code);
      const max = esp ? 1310720 : 32256, ram = esp ? 327680 : 2048, rb = r.ram * 9;
      this.tlog('Sketch uses ' + (esp ? r.bytes * 40 + 230000 : r.bytes) + ' bytes (' + Math.max(1, Math.round((esp ? r.bytes * 40 + 230000 : r.bytes) / max * 100)) + '%) of program storage space. Maximum is ' + max + ' bytes.\nGlobal variables use ' + rb + ' bytes (' + Math.max(0, Math.round(rb / ram * 100)) + '%) of dynamic memory.', 'o');
      if (only) this.tlog('No mistakes found.', 'ok');
      return true;
    } catch (e) {
      const ln = e.line || 0;
      this.tlog('sketch.ino:' + ln + ': error: ' + e.message + '\nCompilation failed. Fix the red line and try again.', 'er');
      this.editor.setError(ln); this.tab('term'); return false;
    }
  }
  run() {
    if (!this.hasCode) return;
    this.stopRun(true); this.stage.audio.resume();
    this.sim.reset(); this.sim.speed = +$('.spd', this.host).value; this.tp.ser.innerHTML = '';
    if (this.dash) this.dash.reset();
    this.tab('term');
    if (!this.doCompile(false)) return;
    const esp = this.item.scene.board === 'esp32';
    this.tlog('$ arduino-cli upload -p ' + (esp ? '/dev/ttyUSB0' : 'COM3') + '\nWriting to the board… ', 'cm');
    const b = this.stage.board;
    if (b && !b.powered) { this.tlog('error: no board found. Is the USB cable plugged in? (click the USB plug in the 3D view)', 'er'); return; }
    this.setRunning(true, 'uploading');
    this.later(() => {
      this.tlog('Upload complete. Your program is running!', 'ok');
      this.sim.start(); this.setRunning(true);
      if (/Serial\.(print|println)/.test(this.editor.value)) this.tab('ser');
      this.checkGoal();
    }, 900 / Math.max(1, Math.min(3, this.sim.speed)));
  }
  stopRun(quiet) {
    if (this.sim.running) { this.sim.stop(); }
    this.setRunning(false); if (this.editor) this.editor.setExec(0);
    // Turn off outputs so the 3D scene goes quiet.
    if (!quiet) { this.sim.out = {}; this.sim.toneF = {}; this.sim.servoA = this.sim.servoA; }
    if (this.stage.audio.ctx) this.stage.audio.silence();
  }
  setRunning(on, phase) {
    this.running = on; const b = $('[data-c=run]', this.host); if (!b) return;
    b.className = 'btn sm ' + (on ? 'red' : 'green'); b.firstElementChild.innerHTML = on ? IC('stop', 13) + ' Stop' : IC('play', 13) + ' Upload &amp; Run'; b.classList.remove('pulse');
    $('.live', this.host).classList.toggle('on', on && !phase); $('.st', this.host).textContent = on ? (phase || 'running') : 'stopped';
  }
  resetCode() { this.stopRun(); this.loadCode(this.cur); this.tlog('Code reset.', 'dim'); }
  /* ---------------- per-frame ---------------- */
  frame(dt) {
    this.sim.advance(dt);
    if (this.editor && this.running) this.editor.setExec(this.sim.running ? this.sim.line : 0);
    this._g = (this._g || 0) + dt; if (this._g > 120) { this._g = 0; this.checkGoal(); }
    if (this.curScript && this.curScript.tick) this.curScript.tick(dt);
    // keep user switch state alive in the sim
    if (this.dash && this.sim.running) this.dash.apply();
  }
  /* ---------------- steps ---------------- */
  stepCam(i) { const s = this.steps[i]; return (s && s.cam) || this.item.scene.cam || 'all'; }
  sceneFor(i) {
    const sc = Object.assign({}, this.item.scene); const step = this.steps[i] || {};
    sc.parts = (sc.parts || []).map(p => { const r = this.reveal.parts[p.id]; return r === undefined ? p : Object.assign({}, p, { hidden: r > i }); });
    sc.wires = (sc.wires || []).map(w => { const r = this.reveal.wires[w.id]; if (r === undefined) return w; const sd = this.steps[r] || {}; return Object.assign({}, w, { hidden: r > i || (r === i && !!sd.click) }); });
    const usbStep = this.steps.findIndex(s => s.ok === 'usb'); if (usbStep >= 0) { sc.powered = i > usbStep; }
    sc.cam = this.stepCam(i);
    return sc;
  }
  go(i) {
    if (i < 0 || this.free) return; const max = this.total - 1; if (i > max) return;
    this.stopRun(true);
    const animate = i === this.cur + 1 && i < this.steps.length && this.cur >= 0;
    this.enter(i, animate);
  }
  next() {
    if (this.free) return;
    if (this.cur < this.steps.length) { // connect any armed wires automatically
      this.stage.armed.slice().forEach(id => this.stage.connectWire(id, true));
      const s = this.steps[this.cur]; if (s && s.ok === 'usb' && this.stage.board && !this.stage.board.powered) this.stage.board.powered = true;
    }
    this.go(this.cur + 1);
  }
  enter(i, animate) {
    if (this.curScript && this.curScript.leave) this.curScript.leave(); this.curScript = null;
    const prev = this.cur; this.cur = i; this.explored = new Set(); this.goalDone = false; this.bbDone = false; this.pressedAny = false; this.envMoved = false;
    this.seen.add(i); this.hideInfo();
    const step = this.steps[i] || {};
    const isContent = i < this.steps.length;
    this.stage.disarmAll && this.stage.def && this.stage.disarmAll();
    if (isContent) {
      if (animate && this.stage.def) {
        (step.show || []).forEach(id => this.stage.showPart(id, true));
        (step.wires || []).forEach(id => { if (step.click) this.stage.arm(id); else this.stage.connectWire(id, true); });
        this.stage.flyTo(this.stepCam(i));
        this.stage.setLabels(this.labelsFor(step));
      } else {
        this.stage.load(this.sceneFor(i), this.sim);
        this.stage.setLabels(this.labelsFor(step));
        (step.wires || []).forEach(id => { if (step.click && this.stage.wires[id] && !this.stage.wires[id].on) this.stage.arm(id); });
      }
      if (this.dash) this.dash.reset();
    } else if (!this.stage.def) this.stage.load(this.sceneFor(this.steps.length - 1), this.sim);
    if (step.script) { this.curScript = step.script({ stage: this.stage, sim: this.sim, toast, info: (a, b, c) => this.info(a, b, c), done: () => { this.goalDone = true; this.checkGoal(true); }, wb: this, later: (f, ms) => this.later(f, ms) }) || null; }
    if (this.hasCode && !this.free) this.loadCode(i);
    if (this.free && prev < 0) this.loadFree();
    this.buildEnv(); this.renderGuide(); this.checkGoal();
    if (step.run) $('[data-c=run]', this.host).classList.add('pulse');
    if (isContent && this.hasCode) { this.tab(step.tab || this.tab()); }
    this.g.body.scrollTop = 0;
  }
  labelsFor(step) {
    return (step.labels || []).map(l => Object.assign({}, l, { cls: l.plain ? 'plain' : '' }));
  }
  loadCode(i) {
    if (!this.code) return;
    const n = i + 1; const vis = this.code.filter(L => L.a <= n && n <= L.b);
    const idx = []; vis.forEach((L, k) => { if (L.a === n) idx.push(k); });
    if (i >= this.steps.length) { this.editor.setCode(vis.map(L => L.t).join('\n'), []); }
    else this.editor.setCode(vis.map(L => L.t).join('\n'), idx);
    $('.edited', this.host).classList.remove('on');
  }
  loadFree() { this.editor.setCode(this.item.starter || '', []); }
  renderGuide() {
    const i = this.cur, b = this.g.body, s = this.steps[i];
    const dots = []; for (let k = 0; k < this.total; k++) dots.push('<button class="' + (k === i ? 'cur' : this.okSteps.has(k) ? 'ok' : this.seen.has(k) ? 'seen' : '') + '" data-d="' + k + '" aria-label="Go to step ' + (k + 1) + '"></button>');
    this.g.dots.innerHTML = this.free ? '' : dots.join('');
    $$('[data-d]', this.g.dots).forEach(d => d.onclick = () => this.go(+d.dataset.d));
    this.g.prev.disabled = i <= 0; this.g.prev.style.visibility = this.free ? 'hidden' : '';
    this.g.count.textContent = this.free ? '' : (i + 1) + ' / ' + this.total;
    this.g.next.style.display = this.free ? 'none' : '';
    this.g.next.classList.remove('pulse');
    if (this.free) { b.innerHTML = this.item.guide; this.bindGuide(); return; }
    if (i < this.steps.length) {
      let h = '<div class="step"><div class="kicker">Step ' + (i + 1) + ' of ' + this.steps.length + '</div><h2>' + s.t + '</h2><div class="prose">' + s.s + '</div>';
      if (s.x && s.x.length) h += '<div class="explain"><h4>What each new line means</h4><ul>' + s.x.map(([c, m]) => '<li data-code="' + esc(c) + '"><code>' + esc(c) + '</code><span>' + m + '</span></li>').join('') + '</ul></div>';
      if (s.goal) h += '<div class="goal" id="goal"><span class="check"></span><div>' + s.goal + '</div></div>';
      if (s.explore) h += '<div class="xlist">' + s.explore.map(e => '<span data-x="' + e.id + '">' + esc(e.name) + '</span>').join('') + '</div>';
      if (s.hint) h += '<details class="hint"><summary>Stuck? Show a hint</summary><div class="prose" style="margin-top:6px">' + s.hint + '</div></details>';
      h += '</div>'; b.innerHTML = h;
      $$('.explain li', b).forEach(li => { li.onmouseenter = () => this.editor && this.editor.flash(li.dataset.code); li.onmouseleave = () => { if (this.editor) { this.editor.flashIdx = -1; this.editor.paint(); } }; });
      this.g.next.textContent = i === this.steps.length - 1 && this.quizAt < 0 ? 'Finish' : 'Next';
    } else if (i === this.quizAt) this.renderQuiz();
    else this.renderFinish();
    if (i === this.total - 1 || i >= this.steps.length) this.g.next.style.display = 'none';
  }
  bindGuide() {
    $$('[data-ex]', this.g.body).forEach(b => b.onclick = () => { const e = this.item.examples[+b.dataset.ex]; this.editor.setCode(e.code, []); this.stopRun(); this.tlog('Loaded example: ' + e.title, 'cm'); });
  }
  renderQuiz() {
    const q = this.item.quiz; let h = '<div class="step quiz"><div class="kicker">Check yourself</div><h2>Quick quiz</h2><div class="prose"><p>No pressure — pick an answer. Wrong answers just teach you something.</p></div>';
    q.forEach((x, qi) => { h += '<div class="q" data-q="' + qi + '"><b>' + (qi + 1) + '. ' + x.q + '</b>' + x.a.map((o, oi) => '<button class="opt" data-o="' + oi + '">' + o + '</button>').join('') + '<div class="why" hidden></div></div>'; });
    h += '</div>'; this.g.body.innerHTML = h;
    $$('.q', this.g.body).forEach(qe => {
      const qi = +qe.dataset.q; $$('.opt', qe).forEach(ob => ob.onclick = () => {
        if (this.quizAns[qi] !== undefined && this.quizAns[qi] === q[qi].c) return;
        const oi = +ob.dataset.o; ob.classList.add(oi === q[qi].c ? 'right' : 'wrong');
        const w = $('.why', qe); w.hidden = false; w.innerHTML = (oi === q[qi].c ? 'Correct! ' : 'Not quite. ') + q[qi].why;
        if (oi === q[qi].c) { this.quizAns[qi] = oi; if (Object.keys(this.quizAns).length === q.length) { this.g.next.style.display = ''; this.g.next.textContent = 'Finish lesson'; this.g.next.classList.add('pulse'); } }
      });
    });
    this.g.next.style.display = 'none';
  }
  renderFinish() {
    store.setDone(this.item.id);
    const list = this.kind === 'lesson' ? D.lessons : D.activities; const idx = list.findIndex(x => x.id === this.item.id); const nx = list[idx + 1];
    const base = this.kind === 'lesson' ? '#/learn/' : '#/build/';
    this.g.body.innerHTML = '<div class="step finish"><div class="trophy">' + IC('trophy', 44) + '</div><h2>' + (this.kind === 'lesson' ? 'Lesson complete!' : 'Project complete!') + '</h2><div class="prose"><p>' + (this.item.wrap || 'You built it, coded it, and watched it work.') + '</p></div>' +
      (this.item.next ? '<div class="callout tip"><b>Coming up:</b> ' + this.item.next + '</div>' : '') +
      '<p style="display:grid;gap:8px;margin-top:14px">' + (nx ? '<a class="btn primary big" href="' + base + nx.id + '">Next: ' + esc(nx.title) + '</a>' : '<a class="btn primary big" href="#/play">Open the Playground</a>') +
      '<a class="btn" href="#/' + (this.kind === 'lesson' ? 'learn' : 'build') + '">Back to the list</a></p></div>';
    this.g.next.style.display = 'none'; toast((this.kind === 'lesson' ? 'Lesson' : 'Project') + ' complete!');
  }
  /* ---------------- goals ---------------- */
  goalMet(s) {
    const ok = s.ok, st = this.stage;
    if (!ok) return false; if (this.goalDone) return true;
    if (ok === 'usb') return !!(st.board && st.board.powered);
    if (ok === 'explore') return (s.explore || []).every(e => this.explored.has(e.id));
    if (ok === 'wire') return Object.keys(st.wires).filter(id => this.reveal.wires[id] === this.cur).every(id => st.wires[id].on && st.wires[id].prog >= 1);
    if (ok === 'bb') return this.bbDone;
    if (ok === 'manual') return false;
    if (ok === 'turn') { const p = Object.values(st.parts).find(x => x.type === 'pot'); return !!p && Math.abs(p.state.v - 0.5) > 0.08; }
    if (ok === 'env') return this.envMoved;
    if (ok === 'press') return Object.keys(this.sim.stat.press).length > 0 || this.pressedAny;
    return this.sim.check(ok);
  }
  checkGoal(force) {
    const s = this.steps[this.cur]; if (!s || !s.ok) return;
    const g = $('#goal', this.host);
    if (s.explore) $$('.xlist span', this.host).forEach(sp => sp.classList.toggle('got', this.explored.has(sp.dataset.x)));
    if (!(force || this.goalMet(s)) || this.goalDone && g && g.classList.contains('done')) return;
    if (this.okSteps.has(this.cur) && g && g.classList.contains('done')) return;
    this.goalDone = true; this.okSteps.add(this.cur);
    if (g) { g.classList.add('done'); }
    this.g.next.classList.add('pulse'); $$('[data-d]', this.g.dots).forEach(d => { if (+d.dataset.d === this.cur) d.classList.add('ok'); });
    toast((s.done || 'Nice! That worked.'));
  }
  /* ---------------- info card & stage events ---------------- */
  info(title, text, fact) {
    this.hideInfo(); const d = document.createElement('div'); d.className = 'info';
    d.innerHTML = '<button class="x" aria-label="close">×</button><b>' + title + '</b><p>' + text + '</p>' + ''; this.stageWrap.appendChild(d);
    $('.x', d).onclick = () => d.remove(); this.infoEl = d;
  }
  hideInfo() { if (this.infoEl) this.infoEl.remove(); this.infoEl = null; }
  onPart(p) {
    const s = this.steps[this.cur] || {}; if (p.type === 'button') this.pressedAny = true;
    const ov = s.info && s.info[p.id]; const inf = INFO[p.type === 'uno' || p.type === 'esp32' ? p.type : p.type];
    if (ov) this.info(ov.t, ov.d, ov.f); else if (inf && inf.what) this.info(inf.name, inf.what, inf.fact);
    this.explored.add(p.id); if (p.type === 'uno' || p.type === 'esp32') this.explored.add('board'); this.checkGoal();
    if (this.curScript && this.curScript.click) this.curScript.click(p);
  }
  onLabel(l) { if (l.act === 'usb' && this.stage.board) { this.stage.board.powered = true; this.stage.emit('usb', true); } if (l.d) this.info(l.t, l.d, l.f); this.explored.add(l.id || l.t); this.checkGoal(); this.stage.labels.forEach(x => { if (x.def === l) x.el.classList.add('got'); }); }
  /* ---------------- environment panel ---------------- */
  buildEnv() {
    const old = $('.env', this.host); if (old) old.remove();
    const types = new Set((this.item.scene.parts || []).filter(p => this.reveal.parts[p.id] === undefined || this.reveal.parts[p.id] <= Math.max(0, this.cur)).map(p => p.type));
    const rows = [];
    if (types.has('ldr')) rows.push(['light', 'Room light', 0, 100, 1, v => (v * 100)]);
    if (types.has('tmp')) rows.push(['temp', 'Temperature', -10, 60, 1]);
    if (types.has('ultra')) rows.push(['dist', 'Distance', 2, 200, 1]);
    if (!rows.length) return;
    const d = document.createElement('div'); d.className = 'env';
    d.innerHTML = '<h5>Play with the world</h5>' + rows.map(r => '<label>' + r[1] + '<input type="range" data-e="' + r[0] + '" min="' + r[2] + '" max="' + r[3] + '" step="' + r[4] + '"><output></output></label>').join('');
    this.stageWrap.appendChild(d);
    $$('input', d).forEach(inp => inp.oninput = () => { const k = inp.dataset.e; this.envMoved = true; this.stage.setEnv({ [k]: k === 'light' ? inp.value / 100 : +inp.value }); });
    this.syncEnv();
  }
  syncEnv() {
    const d = $('.env', this.host); if (!d) return; const e = this.stage.env; const u = { light: '%', temp: '°C', dist: 'cm' };
    $$('input', d).forEach(inp => { const k = inp.dataset.e; const v = k === 'light' ? Math.round(e.light * 100) : Math.round(e[k]); inp.value = v; inp.nextElementSibling.textContent = v + u[k]; });
  }
}

/* ------------------------------------------------------------ views */
let current = null;
const ICMAP = { uno: 'brain', led: 'led', resistor: 'resistor', bb: 'breadboard', button: 'button', pot: 'knob', buzzer: 'bell', ldr: 'light', servo: 'gear', ultra: 'radar', tmp: 'temp', rgb: 'rgb', esp32: 'wifi' };
function setNav(r) { $$('#side a').forEach(a => a.classList.toggle('on', a.dataset.r === r)); }
function lessonCard(l, i) {
  return '<a class="card ' + (store.done(l.id) ? 'is-done' : '') + '" href="#/learn/' + l.id + '"><span class="done">' + IC('check', 14) + '</span><span class="n">LESSON ' + (i + 1) + '</span><h4>' + esc(l.title) + '</h4><p>' + l.blurb + '</p><div class="chips">' +
    (l.newParts || []).map(p => '<span class="chip">' + esc(p) + '</span>').join('') + '</div></a>';
}
function actCard(a, i) {
  return '<a class="card ' + (store.done(a.id) ? 'is-done' : '') + '" href="#/build/' + a.id + '" data-lv="' + a.level + '"><span class="done">' + IC('check', 14) + '</span><span class="lv ' + a.level + '" style="align-self:flex-start">' + a.level + '</span><h4>' + esc(a.title) + '</h4><p>' + a.blurb + '</p><div class="chips">' + (a.newParts || []).map(p => '<span class="chip">' + esc(p) + '</span>').join('') + '</div></a>';
}
function pathHtml() {
  let h = '', n = 0;
  D.modules.forEach(m => {
    const ls = D.lessons.filter(l => l.module === m.id); if (!ls.length) return;
    h += '<div class="module"><div class="mdot" style="background:' + m.color + '">' + m.n + '</div><div><h3>' + m.title + '</h3><p>' + m.blurb + '</p></div></div><div class="cards">' + ls.map(l => lessonCard(l, D.lessons.indexOf(l))).join('') + '</div>';
  });
  return h;
}
function homeView() {
  app.innerHTML = `
  <section class="hero"><div class="wrap">
    <div><h1>Learn <em>Arduino &amp; IoT</em> by touching real-looking parts.</h1>
      <p class="lead">Plug in wires, press buttons, write real Arduino code and watch it run in 3D. No experience needed.</p>
      <div class="cta"><a class="btn primary big" href="#/learn/meet-arduino">Start Lesson 1</a><a class="btn big" href="#/learn">See all lessons</a></div></div>
    <div class="hero-stage" id="heroStage"><div class="hint">Drag to orbit · scroll to zoom</div></div>
  </div></section>
  <div class="wrap">
    <div class="sec-h"><div><h2>Lessons</h2></div></div>
    ${pathHtml()}
    <div class="sec-h"><div><h2>Activities</h2></div><a class="btn" href="#/build">All activities</a></div>
    <div class="cards">${D.activities.slice(0, 4).map(actCard).join('')}</div>
    <div class="footer"></div>
  </div></section>`;
  const hs = new SparkStage($('#heroStage')); const sim = new SparkSim.Sim(); hs.load(D.hero.scene, sim);
  try { sim.load(D.hero.code); sim.start(); } catch (e) { console.error(e); }
  hs.onFrame = dt => sim.advance(dt);
  current = { destroy() { sim.stop(true); hs.destroy(); } };
}
function learnView() {
  app.innerHTML = '<div class="wrap"><div class="sec-h"><div><h2>Lessons</h2></div></div>' + pathHtml() + '<div class="footer"></div></div>';
}
function buildView() {
  app.innerHTML = '<div class="wrap"><div class="sec-h"><div><h2>Activities</h2></div></div><div class="filters">' +
    ['all', 'easy', 'medium', 'hard'].map(f => '<button data-f="' + f + '" class="' + (f === 'all' ? 'on' : '') + '">' + f[0].toUpperCase() + f.slice(1) + '</button>').join('') + '</div><div class="cards">' + D.activities.map(actCard).join('') + '</div><div class="footer"></div></div>';
  $$('.filters button').forEach(b => b.onclick = () => { $$('.filters button').forEach(x => x.classList.toggle('on', x === b)); $$('.cards .card').forEach(c => c.style.display = b.dataset.f === 'all' || c.dataset.lv === b.dataset.f ? '' : 'none'); });
}
function workView(kind, id) {
  const list = kind === 'lesson' ? D.lessons : D.activities; const item = list.find(x => x.id === id);
  if (!item) { location.hash = '#/' + (kind === 'lesson' ? 'learn' : 'build'); return; }
  document.title = item.title + ' – Spark Lab';
  const wb = new Workbench(app, item, kind); current = wb; window.wb = wb;
}
function playView() {
  document.title = 'Playground – Spark Lab';
  const wb = new Workbench(app, D.playground, 'play'); current = wb; window.wb = wb;
}
function partsView() {
  const P = D.partsShow;
  app.innerHTML = '<div class="parts-wrap"><div class="plist">' + P.map((p, i) => '<button data-i="' + i + '"><span class="em">' + IC(ICMAP[p.type], 20) + '</span><span><b>' + p.name + '</b><small>' + p.tag + '</small></span></button>').join('') +
    '</div><div class="pshow"><div class="stage-wrap"><div class="stage"></div><div class="tools"><button data-t="view">' + IC('view', 15) + ' View</button></div></div><div class="pdesc"></div></div></div>';
  const st = new SparkStage($('.pshow .stage')); const sim = new SparkSim.Sim(); st.onFrame = dt => sim.advance(dt);
  const sel = i => {
    const p = P[i]; $$('.plist button').forEach((b, k) => b.classList.toggle('on', k === i)); st.load(p.scene, sim);
    const inf = INFO[p.type] || {}; $('.pdesc').innerHTML = '<h3>' + p.name + '</h3><p>' + (inf.what || p.tag) + '</p>';
  };
  $$('.plist button').forEach(b => b.onclick = () => sel(+b.dataset.i)); $('[data-t=view]').onclick = () => st.flyTo(st.def.cam || 'all');
  sel(0); current = { destroy() { st.destroy(); } };
}
function route() {
  if (current) { current.destroy(); current = null; }
  const parts = location.hash.replace(/^#\/?/, '').split('/'); const a = parts[0] || 'home', b = parts[1];
  document.title = 'Spark Lab – Learn Arduino & IoT in 3D';
  setNav(a === 'learn' && b ? 'learn' : a);
  window.scrollTo(0, 0);
  switch (a) {
    case 'learn': b ? workView('lesson', b) : learnView(); break;
    case 'build': b ? workView('activity', b) : buildView(); break;
    case 'play': playView(); break;
    case 'parts': partsView(); break;
    default: homeView(); setNav('home');
  }
}
$$('#side a').forEach(l => l.insertAdjacentHTML('afterbegin', IC(l.dataset.i, 19)));
document.querySelector('.bolt').innerHTML = IC('bolt', 22);
const tog = document.getElementById('sideToggle'); tog.innerHTML = '<i></i><i></i><i></i>';
const setSide = open => { document.body.classList.toggle('side-off', !open); tog.setAttribute('aria-expanded', open); };
setSide(false);
tog.onclick = () => setSide(document.body.classList.contains('side-off'));
document.getElementById('scrim').onclick = () => setSide(false);
document.addEventListener('keydown', e => { if (e.key === 'Escape') setSide(false); });
$$('#side a').forEach(l => l.addEventListener('click', () => setSide(false)));
window.addEventListener('hashchange', route);
updateProgress(); route();
})();

/* paint the filled part of range sliders */
(function () {
  const paint = r => { const mn = +r.min || 0, mx = r.max === '' ? 100 : +r.max; r.style.setProperty('--p', ((+r.value - mn) / ((mx - mn) || 1) * 100) + '%'); };
  const all = root => (root.querySelectorAll ? root.querySelectorAll('input[type=range]') : []).forEach(paint);
  document.addEventListener('input', e => { if (e.target.type === 'range') paint(e.target); }, true);
  new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.type === 'range') paint(n); all(n); } }))).observe(document.body, { childList: true, subtree: true });
  setInterval(() => all(document), 600);
  all(document);
})();
