/* Lessons 1–8: meet the board, first program, LED, variables, serial, loops, button. */
(function () {
'use strict';
const { H } = window.SPARK, L = window.SPARK.lessons, lb = H.lb, q = H.q;

/* ================================================================ 1 */
L.push({
  id: 'meet-arduino', module: 'm1', level: 'easy', title: 'Meet your Arduino',
  blurb: 'What is an Arduino? Power it up and tour the pins. No code yet — just poking around.',
  newParts: ['Arduino Uno'], newCmds: [],
  wrap: 'You can now name the most important parts of an Arduino: the chip, the USB port, the pins, and the little L light.',
  next: 'You will write your first program and make a light turn on.',
  scene: { board: 'uno', bb: false, cable: true, powered: false, parts: [{ id: 'pc', type: 'laptop', at: [-17.5, 0, -1.15], rot: 90 }], cam: { t: [-6, 0, 0], d: 24, az: 0, el: 52 } },
  steps: [
    { t: 'This is an Arduino', cam: { t: [-5, 0, 0], d: 25, az: 0, el: 52 },
      s: '<p>An <b>Arduino</b> is a tiny, cheap computer on a single board. You write a short program on your computer, copy it onto the board, and from then on the board can run it by itself.</p><p>What makes it special: it has little metal sockets called <b>pins</b> that can <b>switch things on and off</b> (lights, motors, buzzers) and <b>listen</b> to things (buttons, sensors).</p><div class="callout tip"><b>Try it:</b> drag with your mouse to spin the view, and scroll to zoom. Click the glowing dot to meet the brain.</div>',
      labels: [lb('chip', 'board:chip', 'The brain', 'This black chip is the <b>microcontroller</b>. It reads your program and does what it says, millions of times a second.', 'On the Uno it is called the ATmega328P.')] },
    { t: 'Give it power', cam: 'board', ok: 'usb', goal: 'Click the <b>USB plug</b> (or the glowing dot) to connect the cable.', done: 'Powered on! See the green ON light?',
      s: '<p>The <b>USB cable</b> does two jobs: it gives the board <b>power</b>, and it carries your program from the computer to the board.</p><p>Right now the cable is not plugged in, so the board is asleep.</p>',
      labels: [lb('plug', 'board:usb', 'Click the USB plug!', '', '', { act: 'usb', plain: false })] },
    { t: 'Digital pins', cam: 'board', ok: 'explore', done: 'You found all three pins.',
      s: '<p>Along the top edge is a row of numbered sockets: <b>0 to 13</b>. These are the <b>digital pins</b>.</p><p>A digital pin can only be in one of two states: <b>HIGH</b> (on, about 5 volts) or <b>LOW</b> (off, 0 volts). That is all. On or off.</p><p>Your program decides what each pin does.</p>',
      explore: [{ id: 'p13', name: 'Pin 13' }, { id: 'p9', name: 'Pin 9' }, { id: 'p2', name: 'Pin 2' }],
      labels: [lb('p13', 'board:13', 'Pin 13', 'Digital pin <b>13</b>. It is also wired to a tiny light on the board (you will meet it soon).'), lb('p9', 'board:9', 'Pin 9', 'Digital pin <b>9</b>. The little <b>~</b> in front of some numbers means the pin can also do “dimming” (called PWM). We use that later.'), lb('p2', 'board:2', 'Pin 2', 'Digital pin <b>2</b>. Any digital pin can send a signal OUT or listen to a signal coming IN.')],
      goal: 'Click each of the three glowing dots.' },
    { t: 'Power pins: 5V and GND', cam: 'board', ok: 'explore', done: 'Great — you know the three power pins.',
      s: '<p>On the bottom edge there are <b>power pins</b>. You will use these all the time:</p><ul><li><b>5V</b> — the “plus” side. Gives out 5 volts of power.</li><li><b>GND</b> (ground) — the “minus” side. Every circuit must return to GND to finish the loop.</li><li><b>3.3V</b> — a gentler power for some sensors.</li></ul><p>Think of electricity like water going round a loop: out of 5V, through your part, back into GND.</p>',
      explore: [{ id: 'v5', name: '5V' }, { id: 'gnd', name: 'GND' }, { id: 'v3', name: '3.3V' }], goal: 'Click each glowing dot.',
      labels: [lb('v5', 'board:5V', '5V', 'Always gives out <b>5 volts</b>. Red wires usually go here.'), lb('gnd', 'board:GND', 'GND', 'Ground = the “minus” side. Black wires usually go here. There are 3 GND pins, they are all the same.'), lb('v3', 'board:3V3', '3.3V', 'A lower voltage, for parts that cannot handle 5V.')] },
    { t: 'Analog pins (A0–A5)', cam: 'board', ok: 'explore', done: 'Nice.',
      s: '<p>The row labelled <b>ANALOG IN</b> is different. These pins <b>listen</b> and can measure any voltage from 0 to 5 V, not just on/off.</p><p>The Arduino turns the voltage into a number from <b>0 to 1023</b>. That is how it reads a knob or a light sensor.</p>',
      explore: [{ id: 'a0', name: 'A0' }, { id: 'a5', name: 'A5' }], goal: 'Click both glowing dots.',
      labels: [lb('a0', 'board:A0', 'A0', 'Analog input 0. 0 V → 0, 5 V → 1023, 2.5 V → about 512.'), lb('a5', 'board:A5', 'A5', 'Analog input 5. There are six in total: A0, A1, A2, A3, A4, A5.')] },
    { t: 'The little “L” light', cam: 'board:13', ok: 'explore', done: 'That tiny light is your first output!',
      s: '<p>Look closely near pin 13. There is a tiny light marked <b>L</b>. It is connected to <b>pin 13</b> inside the board.</p><p>So the very first thing we can control needs <b>no wires at all</b>: if your program sets pin 13 HIGH, the L light turns on.</p><p>That is exactly what we do in the next lesson!</p>',
      explore: [{ id: 'ledL', name: 'The L light' }], goal: 'Click the glowing dot on the L light.',
      labels: [lb('ledL', 'board:ledL', 'The L light', 'This light is wired to <b>pin 13</b>. HIGH = on. LOW = off.', 'Great for testing — no extra parts needed.')] },
  ],
  quiz: [
    q('What does an Arduino do with the program you give it?', ['Runs it, and uses its pins to control and read things', 'Stores it but never runs it', 'Sends it to the internet'], 0, 'The microcontroller runs your program forever, using the pins to talk to the world.'),
    q('Which pin is connected to the little L light on the board?', ['Pin 2', 'Pin 13', 'Pin A0'], 1, 'The L light is wired to digital pin 13.'),
    q('What is GND?', ['The “minus” side that completes the loop', 'A fast pin for sending data', 'The USB port'], 0, 'GND (ground) is where the electricity returns to. Every circuit needs it.'),
  ],
});

/* ================================================================ 2 */
L.push({
  id: 'first-program', module: 'm1', level: 'easy', title: 'Your first program',
  blurb: 'Make the on-board light turn on, then blink. Learn setup(), loop(), pinMode, digitalWrite and delay.',
  newParts: [], newCmds: ['setup()', 'loop()', 'pinMode()', 'digitalWrite()', 'delay()'],
  wrap: 'You wrote a real Arduino program: configure a pin once, then switch it on and off forever.',
  next: 'You will meet the LED, resistor, breadboard and wires so you can light up a real LED.',
  scene: { board: 'uno', bb: false, cable: true, powered: true, parts: [], cam: 'board' },
  code: `
1| void setup() {
6|   // Pin 13 is the little L light on the board
2|   pinMode(13, OUTPUT);
1| }
1|
1| void loop() {
6|   // Light ON for one second...
3|   digitalWrite(13, HIGH);
4|   delay(1000);
6|   // ...then OFF for one second
5|   digitalWrite(13, LOW);
5|   delay(1000);
1| }
`,
  steps: [
    { t: 'A sketch has two blocks', cam: 'board', run: true, ok: 'ran', goal: 'Press <b>▶ Upload &amp; Run</b> (bottom-left). Watch the Terminal.', done: 'It uploaded! Nothing happens yet — and that is correct, the code is empty.',
      s: '<p>An Arduino program is called a <b>sketch</b>. Every sketch has exactly two blocks, and they are already typed into the editor — <span style="background:rgba(255,214,10,.35);padding:0 4px;border-radius:4px">yellow</span> lines are the new lines for each step.</p><p><b>setup()</b> runs <b>once</b>, when the board starts. <b>loop()</b> runs <b>again and again, forever</b>.</p><p>The curly brackets <code>{ }</code> hold the instructions that belong to each block.</p>',
      x: [['void setup() {', 'Start of the “run once” block. <b>void</b> just means it gives nothing back.'], ['void loop() {', 'Start of the “run forever” block.'], ['}', 'Closes a block. Every <code>{</code> needs a matching <code>}</code>.']],
      hint: 'The button is in the bar above the code. Look in the Terminal at the bottom right: it prints how big your program is and “Upload complete”.' },
    { t: 'Make pin 13 an OUTPUT', cam: 'board:13', run: true,
      s: '<p>Pins can do two jobs: send a signal <b>out</b> (OUTPUT) or listen for a signal <b>in</b> (INPUT). We must tell the Arduino which, <b>before</b> we use the pin.</p><p>That is done once, so it goes inside <b>setup()</b>.</p><p>Every instruction ends with a semicolon <code>;</code> — like a full stop in a sentence.</p>',
      x: [['pinMode(13, OUTPUT);', '<b>pinMode</b> = “set the mode of a pin”. <b>13</b> = which pin. <b>OUTPUT</b> = it will send signals out.']],
      hint: 'Run it again if you like — still nothing visible. We have not told the pin to turn on yet.' },
    { t: 'Turn the light ON', cam: 'board:13', run: true, ok: 'high:13', goal: 'Press <b>▶ Upload &amp; Run</b> and look at the L light on the board.', done: 'The L light is on!',
      s: '<p>Now the fun part. <b>digitalWrite</b> sets a pin to <b>HIGH</b> (on) or <b>LOW</b> (off).</p><p>This line is in <b>loop()</b>, so the Arduino keeps doing it over and over. The light stays on.</p>',
      x: [['digitalWrite(13, HIGH);', '<b>digitalWrite</b> = “write on/off to a pin”. <b>13</b> = which pin. <b>HIGH</b> = switch it on (5 volts).']] },
    { t: 'Wait a moment', cam: 'board:13', run: true,
      s: '<p>Computers are <b>really</b> fast. To see anything, we need to make the Arduino wait.</p><p><b>delay(1000)</b> pauses the program for 1000 <b>milliseconds</b> = 1 second.</p><p>Run it. The light is still on... because nothing turns it off. After the delay the loop starts again and turns it on again!</p>',
      x: [['delay(1000);', '<b>delay</b> = pause. The number is in milliseconds. 1000 ms = 1 second.']] },
    { t: 'Turn it OFF, then wait', cam: 'board:13', run: true, ok: 'toggle:13', goal: 'Run it and watch the L light blink.', done: 'It blinks! You just programmed hardware.',
      s: '<p>To blink, we need both: ON, wait, OFF, wait. Add the opposite instruction: <b>LOW</b> turns the pin off.</p><p>Now the loop does this forever: <b>on → wait → off → wait → on …</b></p>',
      x: [['digitalWrite(13, LOW);', 'Same command, but <b>LOW</b> = switch the pin off (0 volts).'], ['delay(1000);', 'Wait one more second with the light off.']],
      hint: 'Watch the editor while it runs: a blue bar shows which line the Arduino is executing right now!' },
    { t: 'Comments: notes for humans', cam: 'board:13', run: true,
      s: '<p>Anything after <code>//</code> on a line is a <b>comment</b>. The Arduino ignores it completely. Comments are notes to yourself (and other people) about what the code does.</p><p>Good habit: write a comment whenever something is not obvious.</p>',
      x: [['// Pin 13 is the little L light on the board', 'A comment. It is shown in green and does nothing.']] },
    { t: 'Your turn: change the speed', cam: 'board:13', run: true, ok: 'toggle:13', goal: 'Change both <code>1000</code> numbers to <code>200</code>, then run it again.', done: 'Faster blinking! You are in control.',
      s: '<p>The code in the editor is <b>yours</b> — click inside it and type.</p><p>Challenge: change the two <code>delay(1000)</code> numbers to something smaller and press Run. Try <b>200</b>, then <b>50</b>. What do you see?</p>',
      hint: 'Double-click the number 1000 to select it, type 200. Do it for both delay lines. If something breaks, press <b>↺ Reset code</b>.' },
  ],
  quiz: [
    q('Which block runs only once, when the board starts?', ['loop()', 'setup()', 'delay()'], 1, 'setup() runs once. loop() repeats forever.'),
    q('What does delay(500) do?', ['Waits half a second', 'Waits 500 seconds', 'Turns the pin off'], 0, 'The number is milliseconds: 500 ms = 0.5 s.'),
    q('What do you write at the end of each instruction?', ['A full stop .', 'A semicolon ;', 'Nothing'], 1, 'Every instruction ends with ; so the Arduino knows where it finishes.'),
  ],
});

/* ================================================================ 3 */
L.push({
  id: 'led-parts', module: 'm1', level: 'easy', title: 'Meet the LED, resistor, breadboard & wires',
  blurb: 'The four parts you need to light a real LED. Poke them, break one (safely!), and plug in a wire.',
  newParts: ['LED', 'Resistor', 'Breadboard', 'Jumper wire'], newCmds: [],
  wrap: 'You know the four basic parts: LED (the light), resistor (the protector), breadboard (the building base) and jumper wires.',
  next: 'You will build the circuit on the Arduino and light up a real LED with your own code.',
  scene: {
    board: null, bb: true, powered: true, cam: 'all',
    parts: [
      { id: 'led1', type: 'led', at: [-3.5, 0, 0], scale: 2, opt: { color: 'red' }, camD: 12 },
      { id: 'bat', type: 'battery', at: [-12, 0, 0], camD: 12 },
      { id: 'r1', type: 'resistor', at: [-8.2, 0.25, -2.6], to: [-5.8, 0.25, -2.6], opt: { ohms: '220' }, camD: 9 },
    ],
    wires: [
      { id: 'wA', a: 'bat.+', b: 'r1.a', color: '#e23', lift: 1.6 },
      { id: 'wB', a: 'r1.b', b: 'led1.+', color: '#ff9f43', lift: 1.6 },
      { id: 'wC', a: 'led1.-', b: 'bat.-', color: '#222', lift: 2.4, bow: 2 },
      { id: 'wD', a: 'bat.+', b: 'led1.+', color: '#e23', hidden: true, lift: 2.2 },
      { id: 'w1', a: 'bb:t+3', b: 'bb:15b', color: '#e23' },
    ],
  },
  steps: [
    { t: 'The LED', show: ['led1'], cam: 'part:led1', ok: 'explore', goal: 'Click both glowing dots on the legs.', done: 'Now you know which leg is which.',
      explore: [{ id: 'long', name: 'Long leg' }, { id: 'short', name: 'Short leg' }],
      labels: [lb('long', 'led1.long', 'Long leg = +', 'The <b>long leg</b> is the <b>+</b> side (the “anode”). Power goes <b>in</b> here.', 'Remember: long = positive.'), lb('short', 'led1.short', 'Short leg = −', 'The <b>short leg</b> is the <b>−</b> side (the “cathode”). Power goes <b>out</b> here.')],
      s: '<p>An <b>LED</b> (Light Emitting Diode) is a tiny lamp. When electricity flows through it the right way, it glows.</p><p>The words <b>“the right way”</b> matter: an LED is like a one-way street. It has a <b>long leg (+)</b> and a <b>short leg (−)</b>. Plug it in backwards and it simply won’t light.</p>' },
    { t: 'Power an LED (safely)', show: ['bat', 'r1'], wires: ['wA', 'wB', 'wC'], cam: { t: [-7.5, 1.5, -0.5], d: 19, az: 0, el: 48 }, ok: 'manual', script: api => ({
        tick() { const led = api.stage.parts.led1, bat = api.stage.parts.bat; if (led) led.state.manual = bat.state.on ? 1 : 0; },
        click(p) { if (p.type === 'battery' && p.state.on) api.done(); } }),
      goal: 'Click the <b>red switch</b> on the battery.', done: 'It lights! The circuit is complete.',
      s: '<p>Here is a simple circuit: <b>battery → resistor → LED → back to battery</b>. Electricity needs a complete loop to flow.</p><p>Click the battery’s switch and watch the LED.</p><div class="callout"><b>Why a loop?</b> Electricity flows out of the + side, through the parts, and back into the − side. Break the loop anywhere and it stops.</div>' },
    { t: 'Why the resistor matters', cam: { t: [-7.5, 1.5, -0.5], d: 19, az: 0, el: 48 }, ok: 'manual',
      script: api => { let gone = false, t = 0; const S = api.stage;
        return {
          tick(dt) { const led = S.parts.led1, bat = S.parts.bat; if (!led || led.state.burnt) { if (led) led.state.manual = 0; return; }
            led.state.manual = bat.state.on ? (gone ? 3 : 1) : 0;
            if (gone && bat.state.on) { t += dt; if (t > 450) { led.state.burnt = true; S.puff(S.resolve('led1.dome'), '#444', 16); api.toast('POP! The LED burned out.'); api.info('Burnt LED', 'Without a resistor, too much current rushed through the LED and destroyed it. Always use a resistor with an LED!', 'Go back one step and forward again to get a new LED.'); api.done(); } } },
          click(p) { if (p.id === 'r1' && !gone) { gone = true; S.parts.r1.state.removeAnim = 0; S.disconnectWire('wA'); S.disconnectWire('wB'); S.connectWire('wD', true); api.toast('Resistor removed. Now flick the battery switch...'); } },
        }; },
      goal: 'Click the <b>resistor</b> to pull it out, then flick the battery switch. (Don’t worry, it is only a simulation!)', done: 'Boom. Lesson learned!',
      s: '<p>An LED has almost no resistance of its own. If you connect it straight to a battery, <b>far too much current</b> flows and the LED burns out in a flash.</p><p>A <b>resistor</b> is a part that <b>limits the current</b>. It is the LED’s bodyguard. Its value is measured in <b>ohms (Ω)</b> and shown by the coloured stripes. For a small LED on 5 V, <b>220 Ω</b> is perfect.</p><p>Want to see why? Remove the resistor and turn on the power.</p>' },
    { t: 'The breadboard', show: [], cam: 'bbview', ok: 'bb', goal: 'Click different spots on the breadboard to see which holes are connected.', done: 'You found the secret strips!',
      s: '<p>A <b>breadboard</b> lets you build circuits <b>without soldering</b>. You just push the legs of parts into the holes.</p><p>The secret is inside: <b>strips of metal connect holes together</b>.</p><ul><li>In the middle, the holes in a <b>short column of 5</b> (a–e, or f–j) are all connected.</li><li>The long rows at the very top and bottom (marked <b style="color:#ff6161">+</b> and <b style="color:#5a96ff">−</b>) are <b>power rails</b>, connected the whole way along.</li></ul>' },
    { t: 'Jumper wires', wires: ['w1'], click: true, cam: 'bbview', ok: 'wire', goal: 'Click a glowing yellow end to plug the wire in.', done: 'Connected! The wire joins the + rail to column 15.',
      s: '<p><b>Jumper wires</b> are wires with stiff metal ends. They connect one hole to another, or a hole to an Arduino pin.</p><p>Wire colours are just a habit that keeps things tidy: <b style="color:#ff6161">red = power (5V)</b>, <b>black = ground (GND)</b>, any other colour = signals.</p>' },
  ],
  quiz: [
    q('Which LED leg is positive (+)?', ['The long leg', 'The short leg', 'Both are the same'], 0, 'Long leg = + (anode). Short leg = − (cathode).'),
    q('What does a resistor do in an LED circuit?', ['Makes it brighter', 'Limits the current so the LED is not damaged', 'Stores electricity'], 1, 'The resistor protects the LED from too much current.'),
    q('In a breadboard’s main area, which holes are connected?', ['All the holes in the board', 'The 5 holes in a short column (a–e or f–j)', 'Only holes in the same row letter'], 1, 'Each short column of 5 holes is connected inside. The middle gap separates the two halves.'),
  ],
});

/* ================================================================ 4 */
const c4 = H.led('led1', 2, 9, 'red');
L.push({
  id: 'real-led', module: 'm1', level: 'easy', title: 'Build 1: Light up a real LED',
  blurb: 'Wire an LED and resistor to pin 9, then make your code switch it on and blink.',
  newParts: [], newCmds: [],
  wrap: 'You built a real circuit and controlled it from code. That is the heart of every Arduino project.',
  next: 'You will clean up your code with variables and get your Arduino to talk to your computer.',
  scene: H.scene({ cam: 'all' }, c4, H.railsTop('led1')),
  code: `
1-6| // We will write the code in step 7. Build the circuit first!
7| void setup() {
7|   pinMode(9, OUTPUT);
7| }
7|
7| void loop() {
8|   digitalWrite(9, HIGH);
9|   delay(500);
9|   digitalWrite(9, LOW);
9|   delay(500);
7| }
`,
  steps: [
    { t: 'The plan', cam: 'all',
      s: '<p>Time to build! The plan: <b>pin 9 → resistor → LED → GND</b>.</p><p>Pin 9 will send power out (when we say HIGH). The resistor protects the LED. The LED glows. GND completes the loop.</p><p>We will do it one piece at a time. This is the breadboard from the last lesson, now sitting next to the Arduino.</p><div class="callout tip"><b>Tip:</b> you can press the <kbd>→</kbd> key to go to the next step.</div>' },
    { t: 'Wire 1: GND to the power rail', wires: ['wGND'], click: true, cam: 'all', ok: 'wire', goal: 'Click a glowing end to plug the <b>black wire</b> in.', done: 'The top blue rail is now ground (GND).',
      s: '<p>First, connect the Arduino’s <b>GND</b> pin to the <b>blue “−” rail</b> of the breadboard. The whole rail becomes a long GND strip we can tap anywhere.</p>' },
    { t: 'Place the LED', show: ['led1'], cam: 'part:led1', ok: 'explore', goal: 'Click the LED to see what it is.', explore: [{ id: 'led1', name: 'LED' }],
      s: '<p>Push the <b>LED</b> into the breadboard. It sits in row <b>d</b>.</p><p>The <b>short leg</b> (−) goes into column <b>7</b> and the <b>long leg</b> (+) into column <b>6</b>. Notice the legs are in <b>different columns</b> — otherwise they would be connected together!</p>' },
    { t: 'Place the resistor', show: ['r_led1'], cam: 'all',
      s: '<p>Now the <b>220 Ω resistor</b> (red-red-brown stripes). One end goes in column <b>2</b>, the other in column <b>6</b> — the same column as the LED’s long leg. They are now connected through the strip underneath.</p><p>Resistors have no direction. Either way round works.</p>' },
    { t: 'Wire 2: pin 9 to the resistor', wires: ['w_led1s'], click: true, cam: 'all', ok: 'wire', goal: 'Click a glowing end to plug the <b>orange wire</b> in.',
      s: '<p>Connect <b>pin 9</b> on the Arduino to column <b>2</b> (where the resistor starts). Power will travel: <b>pin 9 → wire → resistor → LED</b>.</p>' },
    { t: 'Wire 3: LED back to GND', wires: ['w_led1g'], click: true, cam: 'all', ok: 'wire', goal: 'Click a glowing end to plug the last wire in.', done: 'Circuit complete! Now for the code.',
      s: '<p>The loop needs to finish. Connect the LED’s <b>short leg (−)</b> column to the <b>GND rail</b>.</p><p>Now the full path exists: <b>pin 9 → resistor → LED → GND rail → GND pin</b>. All that is missing is a program to turn pin 9 on.</p>' },
    { t: 'Set up the pin', run: true, cam: 'all',
      s: '<p>The same two blocks as before. This time we use <b>pin 9</b> (that is where our wire goes!).</p><p>Press Upload &amp; Run. Nothing happens yet, because we have not switched pin 9 on.</p>',
      x: [['void setup() {', 'Runs once at the start.'], ['pinMode(9, OUTPUT);', 'Pin 9 will send power <b>out</b> to the LED.'], ['void loop() {', 'Runs forever.']] },
    { t: 'Switch it on', run: true, cam: 'part:led1', ok: 'high:9', goal: 'Press ▶ Upload &amp; Run.', done: 'Your own LED is lit! 🎉',
      s: '<p>One line, and the LED glows. <b>digitalWrite(9, HIGH)</b> sends 5 volts out of pin 9, through the resistor and LED.</p>',
      x: [['digitalWrite(9, HIGH);', 'Pin 9 = HIGH = 5 V.']] },
    { t: 'Make it blink', run: true, cam: 'part:led1', ok: 'toggle:9', goal: 'Run it and watch your LED blink.', done: 'Blink, blink! Half a second on, half a second off.',
      s: '<p>Same idea as the L light, but now on a real circuit you built. Half a second on, half a second off.</p>',
      x: [['delay(500);', 'Wait 500 ms (half a second).'], ['digitalWrite(9, LOW);', 'Switch pin 9 off.']] },
    { t: 'If it does not light up…', cam: 'all',
      s: '<p>Real-life debugging checklist — in this order:</p><ul><li>✅ Is the <b>USB cable</b> in? Is the green ON light lit?</li><li>✅ Is the <b>LED the right way round</b>? Long leg towards the resistor.</li><li>✅ Does every wire <b>click all the way in</b>? Gaps break the loop.</li><li>✅ Is the code using the <b>same pin number</b> as the wire (9)?</li><li>✅ Did you press <b>Upload</b> after changing the code?</li></ul><p>Try it: click <b>Back</b> to step 5, unplug nothing... you are done! Every real engineer uses this list.</p><div class="callout warn"><b>Remember:</b> in this simulator nothing can break your real hardware. On a real Arduino, always double-check wiring <b>before</b> plugging in USB.</div>' },
  ],
  quiz: [
    q('Why does the LED circuit need a path back to GND?', ['Electricity needs a complete loop to flow', 'To make the LED cooler', 'It does not — GND is optional'], 0, 'No loop, no current.'),
    q('Pin 9 is wired to the LED. Which line turns the LED on?', ['digitalWrite(9, LOW);', 'digitalWrite(9, HIGH);', 'pinMode(9, HIGH);'], 1, 'digitalWrite(pin, HIGH) switches the pin on.'),
    q('What does pinMode(9, OUTPUT) tell the Arduino?', ['Pin 9 will send signals out', 'Pin 9 is broken', 'Pin 9 will blink every 9 seconds'], 0, 'OUTPUT = the pin sends signals out to a part.'),
  ],
});

/* ================================================================ 5 */
L.push({
  id: 'variables', module: 'm2', level: 'easy', title: 'Variables: giving names to numbers',
  blurb: 'Stop repeating magic numbers. Store a value in a named box and change it in one place.',
  newParts: [], newCmds: ['int', 'variables', '='],
  wrap: 'Variables make code easier to read and change. One edit now changes the whole program.',
  next: 'You will make your Arduino talk back to your computer with the Serial Monitor.',
  scene: H.scene({ cam: 'all' }, H.led('led1', 2, 9, 'red'), H.railsTop('led1')),
  code: `
5| int waitTime = 500;
2| int ledPin = 9;
1|
1| void setup() {
1-2|   pinMode(9, OUTPUT);
3|   pinMode(ledPin, OUTPUT);
1| }
1|
1| void loop() {
1-2|   digitalWrite(9, HIGH);
3|   digitalWrite(ledPin, HIGH);
1-3|   delay(500);
4|   delay(waitTime);
1-2|   digitalWrite(9, LOW);
3|   digitalWrite(ledPin, LOW);
1-3|   delay(500);
4|   delay(waitTime);
5|   waitTime = waitTime - 20;
1| }
`,
  steps: [
    { t: 'The problem with “magic numbers”', run: true, cam: 'all',
      s: '<p>This is your blink program from last time. Look at it: the number <b>9</b> appears three times, and <b>500</b> appears twice.</p><p>What if you move the LED to pin 10? You would have to find and change <b>every</b> 9. Miss one and the program breaks.</p><p>Programmers solve this with <b>variables</b>.</p>' },
    { t: 'Create a variable', cam: 'all',
      s: '<p>A <b>variable</b> is a labelled box that holds a value. You make one by saying <b>what kind of thing</b> goes in the box, <b>what to call it</b>, and <b>what to put inside</b>.</p><p>Put it at the very top, outside setup() and loop(), so every part of the program can see it.</p>',
      x: [['int ledPin = 9;', '<b>int</b> = the box holds whole numbers (“integers”). <b>ledPin</b> = the name we chose. <b>= 9</b> = put the number 9 inside.']] },
    { t: 'Use the variable', cam: 'all', run: true, ok: 'toggle:9', goal: 'Run it. It should blink exactly like before.',
      s: '<p>Now replace every <b>9</b> with <b>ledPin</b>. The Arduino looks inside the box when it runs. The behaviour is identical, but now only <b>one</b> line says which pin we use.</p><p>Change the first line to <code>int ledPin = 9;</code> — you could move the LED and edit just that line.</p>',
      x: [['pinMode(ledPin, OUTPUT);', 'Same as pinMode(9, OUTPUT) because ledPin holds 9.'], ['digitalWrite(ledPin, HIGH);', 'Switch on whichever pin ledPin holds.'], ['digitalWrite(ledPin, LOW);', 'Switch it off.']] },
    { t: 'A variable for the delay', cam: 'all', run: true,
      s: '<p>Same trick for time. Make a variable called <b>waitTime</b> and use it in both delays. Now the speed of the whole blink is set in <b>one place</b>.</p>',
      x: [['int waitTime = 500;', 'A new box named waitTime holding 500.'], ['delay(waitTime);', 'Wait as long as waitTime says.']] },
    { t: 'Variables can change!', cam: 'part:led1', run: true, ok: 'toggle:9', goal: 'Run it and watch the blinking get faster and faster.', done: 'It speeds up each blink!',
      s: '<p>The big idea: a variable’s value can <b>change while the program runs</b>. That is why they are called <i>variables</i>.</p><p>This line takes the old value, subtracts 20, and stores the answer back. Each time loop() repeats, waitTime gets smaller, so the blinking gets faster.</p>',
      x: [['waitTime = waitTime - 20;', 'Read waitTime, subtract 20, put the result back in waitTime. (No <b>int</b> here — the box already exists.)']],
      hint: 'Press Upload & Run again to start the speed-up from the beginning.' },
    { t: 'Your turn', cam: 'all', run: true,
      s: '<p>Try these:</p><ul><li>Change <code>waitTime</code> to <b>1000</b> for a lazy blink.</li><li>Change <code>- 20</code> to <code>- 100</code> to speed up faster.</li><li>Change <code>ledPin</code> to <b>13</b> and see the on-board L light blink instead.</li></ul><p>Notice: changing the <b>one</b> variable line changes everything. That is the power of variables.</p>' },
  ],
  quiz: [
    q('What does int ledPin = 9; do?', ['Creates a box called ledPin holding the whole number 9', 'Turns on pin 9', 'Makes pin 9 an output'], 0, 'It only creates and fills a variable. You still need pinMode and digitalWrite.'),
    q('Why use a variable for the pin number?', ['Change it in one place instead of many', 'The Arduino needs variables to run', 'It makes the LED brighter'], 0, 'Readability and easy changes.'),
    q('What does waitTime = waitTime - 20; do?', ['Subtracts 20 from waitTime and stores it', 'Waits 20 milliseconds', 'Creates a new variable'], 0, 'It updates the existing variable with a smaller value.'),
  ],
});

/* ================================================================ 6 */
L.push({
  id: 'serial', module: 'm2', level: 'easy', title: 'Serial: talking to your computer',
  blurb: 'Print messages from your Arduino, count in the Serial Monitor, and send commands back.',
  newParts: [], newCmds: ['Serial.begin()', 'Serial.println()', 'Serial.available()'],
  wrap: 'Serial is your window into the Arduino’s mind. You will use it constantly to see what sensors are reading.',
  next: 'Loops and functions: do things many times without repeating yourself.',
  scene: { board: 'uno', bb: false, cable: true, powered: true, parts: [], cam: 'board' },
  code: `
1| void setup() {
1|   Serial.begin(9600);
2|   Serial.println("Hello, world!");
1| }
1|
1| void loop() {
3|   Serial.println("I am alive!");
3|   delay(1000);
1| }
`,
  steps: [
    { t: 'A way to see inside', cam: 'board', run: true,
      s: '<p>The Arduino has no screen. So how do you know what it is thinking? Through the <b>USB cable</b>: the Arduino can send <b>text</b> to your computer. This is called the <b>Serial</b> connection.</p><p>The text shows up in the <b>Serial Monitor</b> — that is the second tab in the black panel at the bottom right.</p><p>First, open the connection. The number <b>9600</b> is the speed (“baud rate”). The Arduino and the Serial Monitor must agree on it.</p>',
      x: [['Serial.begin(9600);', 'Start the serial connection at 9600 bits per second.']] },
    { t: 'Say hello', cam: 'board', run: true, ok: 'text:Hello', goal: 'Run it and look at the <b>Serial Monitor</b> tab.', done: 'Your Arduino said hello!',
      s: '<p><b>Serial.println()</b> sends a line of text. Put the words inside <b>double quotes</b>.</p><p>“println” means <i>print line</i>: it adds a new line at the end, like pressing Enter.</p>',
      x: [['Serial.println("Hello, world!");', 'Send the text Hello, world! then move to a new line.']] },
    { t: 'Say it forever', cam: 'board', run: true, ok: 'text:alive', goal: 'Run it. Watch the messages arrive every second.',
      s: '<p>Anything in <b>loop()</b> repeats. Add a <b>delay</b> or the Arduino would spam thousands of messages per second!</p>',
      x: [['Serial.println("I am alive!");', 'Prints every time loop() runs.'], ['delay(1000);', 'One second between messages.']] },
    { t: 'Print a variable', cam: 'board', run: true, ok: 'text:Count: 3', goal: 'Run it and wait for the count to reach 3.',
      s: '<p>You can print numbers too. Here we make a variable called <b>count</b> and add 1 each time.</p><p>Notice <b>Serial.print</b> (no “ln”): it prints <i>without</i> starting a new line, so the label and the number stay together.</p>' },
    { t: 'Talk back to the Arduino', cam: 'board', run: true, ok: 'text:LED', goal: 'Run it, then in the <b>Serial Monitor</b> type <code>1</code> and press Enter. Then <code>0</code>.', done: 'You controlled the Arduino from your keyboard!',
      s: '<p>Serial works in both directions. Switch to the <b>Serial Monitor</b> tab, type a character in the box at the bottom, and press Enter. The Arduino receives it.</p><p>This code uses an <b>if</b> to decide what to do. “if (something is true) { do this }”. You will learn <b>if</b> properly in the button lesson.</p><div class="callout"><b>Watch the L light</b> on the board: 1 turns it on, 0 turns it off.</div>',
      x: [['if (Serial.available() > 0) {', 'Only continue if the Arduino has received something.'], ['char c = Serial.read();', 'Read one typed character into a variable named c.'], ["if (c == '1') {", 'Is the character the digit 1? (Two equals signs mean “is it equal to?”)']] },
  ],
  quiz: [
    q('Where do Serial.println() messages appear?', ['In the Serial Monitor on your computer', 'On a tiny screen on the board', 'On the L light'], 0, 'They travel through the USB cable to the Serial Monitor.'),
    q('What is the difference between print and println?', ['println adds a new line afterwards', 'print is faster', 'There is no difference'], 0, 'println = print + Enter.'),
    q('Text in your code goes inside…', ['Double quotes "like this"', 'Curly brackets { }', 'Nothing special'], 0, 'Double quotes mark text (a “string”).'),
  ],
});
/* serial code body for steps 4-5 */
(function () {
  const lesson = L[L.length - 1];
  lesson.code = `
1| int count = 0;
1|
1| void setup() {
1|   Serial.begin(9600);
2|   Serial.println("Hello, world!");
5|   pinMode(13, OUTPUT);
1| }
1|
1| void loop() {
3-3|   Serial.println("I am alive!");
4|   Serial.print("Count: ");
4|   Serial.println(count);
4|   count = count + 1;
5|   if (Serial.available() > 0) {
5|     char c = Serial.read();
5|     if (c == '1') {
5|       digitalWrite(13, HIGH);
5|       Serial.println("LED on");
5|     }
5|     if (c == '0') {
5|       digitalWrite(13, LOW);
5|       Serial.println("LED off");
5|     }
5|   }
3|   delay(1000);
1| }
`.replace('1| int count = 0;\n1| \n', '4| int count = 0;\n4| \n');
})();

/* ================================================================ 7 */
L.push({
  id: 'loops-functions', module: 'm2', level: 'medium', title: 'Loops & functions',
  blurb: 'Blink three times with a for loop, then bundle the blink into your own reusable command.',
  newParts: [], newCmds: ['for', 'void myFunction()', 'parameters'],
  wrap: 'for loops repeat things a set number of times. Functions give a name to a bundle of instructions.',
  next: 'Time to read the real world: the push button.',
  scene: H.scene({ cam: 'all' }, H.led('led1', 2, 9, 'red'), H.railsTop('led1')),
  code: `
1| void setup() {
1|   pinMode(9, OUTPUT);
1| }
1|
1| void loop() {
1-1|   digitalWrite(9, HIGH);
1-1|   delay(200);
1-1|   digitalWrite(9, LOW);
1-1|   delay(200);
1-1|   digitalWrite(9, HIGH);
1-1|   delay(200);
1-1|   digitalWrite(9, LOW);
1-1|   delay(200);
1-1|   digitalWrite(9, HIGH);
1-1|   delay(200);
1-1|   digitalWrite(9, LOW);
1-1|   delay(200);
2-4|   for (int i = 0; i < 3; i++) {
2-4|     digitalWrite(9, HIGH);
2-4|     delay(200);
2-4|     digitalWrite(9, LOW);
2-4|     delay(200);
2-4|   }
3-4|   delay(1500);
5|   blink(3);
5|   delay(1500);
1| }
5|
5| void blink(int times) {
5|   for (int i = 0; i < times; i++) {
5|     digitalWrite(9, HIGH);
5|     delay(200);
5|     digitalWrite(9, LOW);
5|     delay(200);
5|   }
5| }
`,
  steps: [
    { t: 'Copy and paste (the slow way)', run: true, cam: 'part:led1', ok: 'toggle:9', goal: 'Run it: three quick blinks.',
      s: '<p>Goal: blink <b>three times quickly</b>. The beginner way is to copy the same four lines three times. It works, but imagine blinking 100 times!</p><p>Programmers hate repeating themselves. There is a better way.</p>' },
    { t: 'The for loop', cam: 'part:led1', run: true, ok: 'toggle:9', goal: 'Run it: same three blinks, with fewer lines.',
      s: '<p>A <b>for loop</b> repeats a block of code a set number of times. The same blink is now written <b>once</b> inside the loop.</p><p>The header has three parts, separated by semicolons:</p><ul><li><b>int i = 0</b> — start counting at 0 (a counter variable called <i>i</i>).</li><li><b>i &lt; 3</b> — keep going while i is less than 3.</li><li><b>i++</b> — after each round, add 1 to i.</li></ul><p>So i goes 0, 1, 2 — that is <b>three</b> rounds.</p>',
      x: [['for (int i = 0; i < 3; i++) {', 'Repeat three times: i = 0, 1, 2.'], ['}', 'End of the repeated block.']] },
    { t: 'Add a pause', cam: 'part:led1', run: true,
      s: '<p>After the three blinks we wait 1.5 seconds so you can tell where each group ends. This line is <b>outside</b> the for loop (after its closing bracket).</p>',
      x: [['delay(1500);', 'A long pause after the three blinks.']] },
    { t: 'Try different numbers', cam: 'part:led1', run: true,
      s: '<p>Change <code>i &lt; 3</code> to <code>i &lt; 5</code> and run it. Five blinks! Change the 200s to make quicker blinks.</p><p>That is the power of for loops: change <b>one number</b>, change how many times it repeats.</p>' },
    { t: 'Make your own command (function)', cam: 'part:led1', run: true, ok: 'toggle:9', goal: 'Run it. Same behaviour, but now it reads like English.',
      s: '<p>A <b>function</b> is a named bundle of code. We define it once, then use its name whenever we want.</p><p>Our function is called <b>blink</b>, and it takes a number called <b>times</b> (a <i>parameter</i>). Now loop() just says <code>blink(3)</code>. Much easier to read, and you can call <code>blink(10)</code> whenever you like.</p>',
      x: [['blink(3);', 'Use (“call”) our function, asking for 3 blinks.'], ['void blink(int times) {', 'Define a function named blink. It receives a whole number called times.'], ['for (int i = 0; i < times; i++) {', 'Repeat as many times as the caller asked for.']],
      hint: 'You can put a function definition below loop(). Arduino finds it anyway.' },
  ],
  quiz: [
    q('for (int i = 0; i < 4; i++) repeats how many times?', ['3', '4', '5'], 1, 'i takes the values 0, 1, 2, 3 — that is 4 rounds.'),
    q('Why write a function?', ['To give a name to a bundle of code and reuse it', 'To make the Arduino faster', 'Functions are required'], 0, 'Functions avoid repetition and make code readable.'),
    q('What is “times” in void blink(int times)?', ['A parameter: a value passed into the function', 'The delay in seconds', 'The pin number'], 0, 'Parameters let you customise a function each time you call it.'),
  ],
});

/* ================================================================ 8 */
const s8 = H.scene({ cam: 'all' }, H.led('led1', 2, 9, 'red'), H.railsTop('led1'), H.button('btn', 12, 2), H.gndB('btn'));
L.push({
  id: 'button', module: 'm3', level: 'medium', title: 'Push button: reading the world',
  blurb: 'Meet the button, wire it up, and make your LED react when you press it.',
  newParts: ['Push button'], newCmds: ['digitalRead()', 'INPUT_PULLUP', 'if / else'],
  wrap: 'Your Arduino now senses the real world. Inputs (button) + decisions (if/else) + outputs (LED) is the pattern behind every gadget.',
  next: 'Next you will read a smoothly changing input: a turning knob.',
  scene: s8,
  code: `
1-5| // Build the circuit first. Code starts in step 6.
6| void setup() {
6|   pinMode(9, OUTPUT);
6|   pinMode(2, INPUT_PULLUP);
6|   Serial.begin(9600);
6| }
6|
6| void loop() {
7|   int pressed = digitalRead(2);
7|   Serial.println(pressed);
8|   if (pressed == LOW) {
8|     digitalWrite(9, HIGH);
8|   } else {
8|     digitalWrite(9, LOW);
8|   }
6|   delay(50);
6| }
`,
  steps: [
    { t: 'Meet the push button', show: ['btn'], cam: 'part:btn', ok: 'press', goal: 'Press and hold the red button with your mouse.', done: 'Click! You pressed it.',
      s: '<p>A <b>push button</b> is a switch that only connects while you hold it down. Let go, and the connection breaks.</p><p>Four legs: the two on each side are always connected. Pressing joins the two sides together. That’s why we place it <b>across the gap</b> in the middle of the breadboard.</p><p>It is our first <b>input</b>: the Arduino can find out whether you are pressing it.</p>',
      info: { btn: { t: 'Push button', d: 'Press and hold it with your mouse. While it is pressed, the two sides are connected.', f: 'Also called a tactile switch.' } } },
    { t: 'The idea: pull-up', cam: 'board:2',
      s: '<p>How does the Arduino tell pressed from not pressed? We wire the button between a pin and <b>GND</b>.</p><ul><li><b>Not pressed:</b> the pin is connected to nothing. The Arduino has a tiny built-in resistor that gently pulls the pin up to <b>HIGH</b>.</li><li><b>Pressed:</b> the button connects the pin to GND, so it reads <b>LOW</b>.</li></ul><div class="callout warn"><b>Surprise!</b> It is <b>backwards</b>: pressed = LOW, not pressed = HIGH. We turn this feature on with <code>INPUT_PULLUP</code>.</div>' },
    { t: 'Wire 1: GND to the bottom rail', wires: ['wGNDb'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the black wire.',
      s: '<p>Our button sits in the lower half, so we use the <b>bottom rails</b>. Connect the Arduino’s <b>GND</b> pin (bottom edge) to the bottom blue “−” rail.</p>' },
    { t: 'Wire 2: button to pin 2', wires: ['w_btns'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the yellow wire.',
      s: '<p>Connect <b>pin 2</b> to the <b>top</b> side of the button (column 12, row a). This is the pin the Arduino will listen on.</p>' },
    { t: 'Wire 3: button to GND', wires: ['w_btng'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the black wire.', done: 'Button wired! One side to pin 2, the other to GND.',
      s: '<p>Finally connect the <b>bottom</b> side of the button to the GND rail. Pressing the button now joins pin 2 to GND.</p><p>(The LED circuit from lesson 4 is still there on pin 9.)</p>' },
    { t: 'Set up the pins', run: true, cam: 'all',
      s: '<p>The LED pin is an OUTPUT as before. The button pin is an <b>INPUT_PULLUP</b>: an input with the built-in pull-up resistor switched on.</p><p>We also open Serial so we can <b>see</b> what the button reads.</p>',
      x: [['pinMode(2, INPUT_PULLUP);', 'Pin 2 listens (INPUT) and idles at HIGH thanks to the built-in pull-up resistor.'], ['Serial.begin(9600);', 'Open the serial connection so we can print values.']] },
    { t: 'Read the button', run: true, cam: 'part:btn', ok: 'serial,press:2', goal: 'Run it, switch to the <b>Serial Monitor</b>, then hold the button.', done: 'You saw 1 turn into 0!',
      s: '<p><b>digitalRead(2)</b> checks pin 2 and returns <b>HIGH (1)</b> or <b>LOW (0)</b>. We store the answer in a variable called <b>pressed</b> and print it.</p><p>Run it and hold the button: the numbers flip from <b>1</b> to <b>0</b>.</p>',
      x: [['int pressed = digitalRead(2);', 'Ask pin 2 what it feels, and store it in a variable.'], ['Serial.println(pressed);', 'Show the value in the Serial Monitor.']] },
    { t: 'Decide: if / else', run: true, cam: 'all', ok: 'toggle:9', goal: 'Run it, then press and release the button. The LED should follow you.', done: 'You built your first interactive gadget!',
      s: '<p>Now the Arduino makes a <b>decision</b>. <b>if</b> something is true, do one thing; <b>else</b>, do another.</p><p>Remember: pressed means <b>LOW</b>. And the double equals <code>==</code> asks “is it equal to?” (a single <code>=</code> would <i>store</i> a value).</p>',
      x: [['if (pressed == LOW) {', 'If the button is pressed…'], ['digitalWrite(9, HIGH);', '…switch the LED on.'], ['} else {', 'Otherwise (not pressed)…'], ['digitalWrite(9, LOW);', '…switch the LED off.']] },
    { t: 'Your turn', run: true, cam: 'all',
      s: '<p>Try to flip it: make the LED turn <b>off</b> while you press. (Hint: swap HIGH and LOW inside the if / else.)</p><p>Or change <code>delay(50)</code> to <code>delay(1000)</code> and see how the button feels “laggy”. The Arduino only checks once per second! That is why we keep delays short when reading buttons.</p>' },
  ],
  quiz: [
    q('With INPUT_PULLUP, what does an unpressed button read?', ['HIGH (1)', 'LOW (0)', 'Random'], 0, 'The built-in resistor pulls the pin up to HIGH when nothing connects it.'),
    q('What does == mean in if (x == 5)?', ['Is x equal to 5?', 'Set x to 5', 'x is greater than 5'], 0, '== compares. A single = would assign a value.'),
    q('Which function reads a button?', ['digitalWrite()', 'digitalRead()', 'delay()'], 1, 'digitalRead returns HIGH or LOW.'),
  ],
});
})();
