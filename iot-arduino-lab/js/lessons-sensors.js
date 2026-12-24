/* Lessons 9–16: knob, PWM, buzzer, light sensor, servo, distance, temperature, RGB. */
(function () {
'use strict';
const { H } = window.SPARK, L = window.SPARK.lessons, lb = H.lb, q = H.q;

/* ================================================================ 9 */
L.push({
  id: 'knob', module: 'm3', level: 'medium', title: 'Potentiometer: reading a knob',
  blurb: 'A turning knob gives smooth values from 0 to 1023. Read it, print it, and turn it into a percentage.',
  newParts: ['Potentiometer'], newCmds: ['analogRead()', 'map()'],
  wrap: 'Analog inputs give a whole range of values, not just on/off. map() rescales them to anything you like.',
  next: 'You will use the knob to dim an LED smoothly.',
  scene: H.scene({ cam: 'all' }, H.pot('pot', 6, 'A0'), H.gndB('pot'), H.v5B('pot')),
  code: `
1-4| // Build first, code from step 5.
5| void setup() {
5|   Serial.begin(9600);
5| }
5|
5| void loop() {
6|   int val = analogRead(A0);
6-6|   Serial.println(val);
7|   int percent = map(val, 0, 1023, 0, 100);
7|   Serial.print("Knob: ");
7|   Serial.print(percent);
7|   Serial.println("%");
5|   delay(200);
5| }
`,
  steps: [
    { t: 'Meet the potentiometer', show: ['pot'], cam: 'part:pot', ok: 'turn', goal: 'Drag the knob sideways with your mouse to turn it.', done: 'Turn, turn!',
      s: '<p>A <b>potentiometer</b> (“pot”) is a <b>knob</b> you can turn. Inside, a sliding contact moves along a strip of resistive material.</p><p>It has <b>three legs</b>: the outer two connect to 5V and GND. The <b>middle leg</b> outputs a voltage that goes smoothly from <b>0 V</b> (knob left) to <b>5 V</b> (knob right).</p><p>Volume knobs and dimmer switches work like this.</p>' },
    { t: 'Analog values', cam: 'board:A0',
      s: '<p>Remember the <b>analog pins</b> A0–A5 from lesson 1? They measure voltage. The Arduino chops 0–5 V into <b>1024 steps</b>, giving a number from <b>0 to 1023</b>:</p><ul><li>0 V → <b>0</b></li><li>2.5 V → about <b>512</b></li><li>5 V → <b>1023</b></li></ul><p>We will connect the pot’s <b>middle leg to A0</b>.</p>' },
    { t: 'Wires 1 & 2: power rails', wires: ['wGNDb', 'w5Vb'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in both rail wires (black, then red).',
      s: '<p>The pot sits in the <b>lower half</b> of the breadboard. Give the bottom rails power: <b>GND</b> to the bottom <b style="color:#5a96ff">blue (−)</b> rail, and <b>5V</b> to the bottom <b style="color:#ff6161">red (+)</b> rail.</p>' },
    { t: 'Wires 3 & 4: outer legs', wires: ['w_potg', 'w_pot5'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the black and red wires.',
      s: '<p>Left leg → <b>GND</b> rail (black). Right leg → <b>5V</b> rail (red). Now the strip inside the pot has 0 V at one end and 5 V at the other.</p>' },
    { t: 'Wire 5: middle leg to A0', wires: ['w_pots'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the green wire.', done: 'Wired. Now to read it!',
      s: '<p>The <b>middle leg</b> (the “wiper”) goes to <b>A0</b>. This wire carries the voltage we want to measure.</p>' },
    { t: 'Read the knob', run: true, cam: 'part:pot', ok: 'serial', goal: 'Run it. Open the Serial Monitor and turn the knob.', done: 'Look at those numbers change!',
      s: '<p><b>analogRead(A0)</b> measures the voltage on A0 and returns <b>0 to 1023</b>. We keep it in a variable called <b>val</b> and print it.</p><p>Turn the knob (drag on it in 3D) and watch the Serial Monitor. Fully left should show about 0; fully right about 1023.</p>',
      x: [['int val = analogRead(A0);', 'Measure the voltage on A0 and store the 0–1023 number.'], ['Serial.println(val);', 'Print it so we can see.']] },
    { t: 'Rescale with map()', run: true, cam: 'part:pot', ok: 'text:Knob', goal: 'Run it and turn the knob: it should show 0% to 100%.',
      s: '<p>0–1023 is not very human. <b>map()</b> converts a number from one range to another:</p><p><code>map(value, fromLow, fromHigh, toLow, toHigh)</code></p><p>Here: 0–1023 → 0–100, giving a percentage.</p>',
      x: [['int percent = map(val, 0, 1023, 0, 100);', 'Convert val from the range 0–1023 into the range 0–100.'], ['Serial.print("Knob: ");', 'Print a label (no new line).'], ['Serial.println("%");', 'End with a percent sign and a new line.']] },
  ],
  quiz: [
    q('What range does analogRead() return on an Arduino Uno?', ['0 to 1023', '0 to 255', '0 to 5'], 0, '10-bit reading: 1024 steps, 0 to 1023.'),
    q('Which leg of the pot connects to the Arduino analog pin?', ['The middle leg', 'The left leg', 'Any — they are all the same'], 0, 'The middle “wiper” leg gives the changing voltage.'),
    q('map(512, 0, 1023, 0, 100) is about…', ['50', '512', '100'], 0, '512 is about halfway through 0–1023, so halfway through 0–100.'),
  ],
});

/* ================================================================ 10 */
L.push({
  id: 'pwm-dimming', module: 'm3', level: 'medium', title: 'PWM: dimming and fading',
  blurb: 'Digital pins are only on or off — but with PWM you can fake “half on”. Fade an LED, then dim it with a knob.',
  newParts: [], newCmds: ['analogWrite()', 'for loop with analogWrite'],
  wrap: 'PWM flicks a pin on and off very fast. The longer it is “on”, the brighter the LED looks.',
  next: 'Next: making sound with a buzzer.',
  scene: H.scene({ cam: 'all' }, H.led('led1', 2, 9, 'red'), H.railsTop('led1'), H.pot('pot', 14, 'A0'), H.gndB('pot'), H.v5B('pot')),
  code: `
1| void setup() {
1|   pinMode(9, OUTPUT);
1| }
1|
1| void loop() {
1-1|   analogWrite(9, 255);
2-2|   analogWrite(9, 40);
3-6|   for (int b = 0; b <= 255; b++) {
3-6|     analogWrite(9, b);
3-6|     delay(5);
3-6|   }
4-6|   for (int b = 255; b >= 0; b--) {
4-6|     analogWrite(9, b);
4-6|     delay(5);
4-6|   }
7|   int knob = analogRead(A0);
7|   int brightness = map(knob, 0, 1023, 0, 255);
8|   analogWrite(9, brightness);
1| }
`,
  steps: [
    { t: 'On, off… and in between?', run: true, cam: 'part:led1', ok: 'high:9', goal: 'Run it: the LED is at full brightness.',
      s: '<p>So far a pin is either <b>HIGH</b> or <b>LOW</b>. But what if we want an LED at half brightness?</p><p>The Arduino cannot output “2.5 volts” on a digital pin. Instead it uses a trick called <b>PWM</b> (Pulse Width Modulation): switch the pin on and off <b>hundreds of times a second</b>. Your eye cannot see the flicker, so it just sees a dimmer light.</p><p>The more time it spends “on”, the brighter it looks. Only pins marked with a <b>~</b> can do this: 3, 5, 6, 9, 10, 11. Pin 9 is one!</p><p><b>analogWrite(pin, value)</b> takes a value from <b>0</b> (always off) to <b>255</b> (always on).</p>',
      x: [['analogWrite(9, 255);', 'Pin 9 at full power (255 = 100%).']] },
    { t: 'Try a dim value', run: true, cam: 'part:led1', ok: 'pwm:9,high:9', goal: 'Run it. The LED is now dim.',
      s: '<p>Change 255 to <b>40</b>. That is about 16% of full brightness.</p><p>Try a few more: 10, 100, 200. Notice that our eyes do not see brightness in a straight line — 128 already looks fairly bright.</p>',
      x: [['analogWrite(9, 40);', '40 out of 255 ≈ 16% brightness.']] },
    { t: 'Fade up with a loop', run: true, cam: 'part:led1', ok: 'pwm:9', goal: 'Run it and watch the LED slowly get brighter, then jump back to dark.', done: 'A smooth fade!',
      s: '<p>Combine <b>for</b> and <b>analogWrite</b>: count b from 0 to 255 and write each value. The 5 ms delay slows it so you can watch.</p><p>After 255 the for loop ends, loop() restarts, and b begins at 0 again (so it snaps to dark).</p>',
      x: [['for (int b = 0; b <= 255; b++) {', 'b counts 0, 1, 2 … 255.'], ['analogWrite(9, b);', 'Set the brightness to the current count.'], ['delay(5);', 'A tiny pause per step.']] },
    { t: 'Fade down too: breathing', run: true, cam: 'part:led1', ok: 'pwm:9', goal: 'Run it: the LED “breathes”.',
      s: '<p>Add a second loop that counts <b>backwards</b>. <code>b--</code> subtracts 1 each time (the opposite of <code>b++</code>).</p>',
      x: [['for (int b = 255; b >= 0; b--) {', 'Start at 255, go down to 0.']] },
    { t: 'Add a knob', show: ['pot'], cam: 'all',
      s: '<p>Now let’s <b>you</b> choose the brightness. We add a potentiometer on A0 exactly like the last lesson. Click <b>Next</b> to plug in its five wires — they connect automatically this time (you know how!).</p>' },
    { t: 'Wire the knob', wires: ['wGNDb', 'w5Vb', 'w_potg', 'w_pot5', 'w_pots'], cam: 'all', ok: 'turn', goal: 'Turn the knob a little.',
      s: '<p>Same wiring as before: outer legs to GND and 5V rails, <b>middle leg to A0</b>.</p>' },
    { t: 'Read the knob', run: true, cam: 'all',
      s: '<p>We replace the fade loops with the knob code. Read A0 (0–1023), then <b>map</b> it to 0–255, the range analogWrite understands.</p>',
      x: [['int knob = analogRead(A0);', 'Read the knob: 0–1023.'], ['int brightness = map(knob, 0, 1023, 0, 255);', 'Rescale it to 0–255.']] },
    { t: 'Dim with your hand', run: true, cam: 'all', ok: 'pwm:9', goal: 'Run it and turn the knob to dim and brighten the LED.', done: 'You built a dimmer switch!',
      s: '<p>Finally, apply the brightness to the LED. <b>Reading a knob → controlling a light</b> is one of the most useful patterns in electronics.</p>',
      x: [['analogWrite(9, brightness);', 'Light the LED at the brightness the knob chose.']] },
  ],
  quiz: [
    q('What range of values does analogWrite() accept?', ['0 to 255', '0 to 1023', '0 to 100'], 0, 'PWM uses 8 bits: 0–255.'),
    q('Which of these pins can do PWM on an Uno?', ['Pin 9 (marked ~)', 'Pin 2', 'Pin 13'], 0, 'Only the pins with a ~ can output PWM.'),
    q('Why do we map() the knob value before analogWrite?', ['analogRead gives 0–1023 but analogWrite wants 0–255', 'To make the loop faster', 'The knob is broken otherwise'], 0, 'The two functions use different ranges.'),
  ],
});

/* ================================================================ 11 */
L.push({
  id: 'buzzer', module: 'm3', level: 'medium', title: 'Buzzer: make some noise',
  blurb: 'Play beeps and a tune with the buzzer and the tone() command.',
  newParts: ['Passive buzzer'], newCmds: ['tone()', 'noTone()'],
  wrap: 'Pitch = how fast the pin switches. tone(pin, frequency) does the fast switching for you.',
  next: 'Next: a sensor that detects light.',
  scene: H.scene({ cam: 'all' }, H.buzzer('bz', 10, 8), H.gndB('bz')),
  code: `
1-2| // Wire it up first!
3| void setup() {
3| }
3|
3| void loop() {
3-3|   tone(8, 440);
4-4|   tone(8, 440);
4-4|   delay(500);
4-4|   noTone(8);
4-4|   delay(500);
5|   tone(8, 262, 300);
5|   delay(400);
5|   tone(8, 294, 300);
5|   delay(400);
5|   tone(8, 330, 300);
5|   delay(400);
5|   tone(8, 262, 300);
5|   delay(800);
3| }
`,
  steps: [
    { t: 'Meet the buzzer', show: ['bz'], cam: 'part:bz', ok: 'explore', explore: [{ id: 'bz', name: 'Buzzer' }], goal: 'Click the buzzer.',
      s: '<p>A <b>passive buzzer</b> is a tiny speaker. It is a coil and a thin disc. When the Arduino sends it a rapid on-off signal, the disc vibrates and makes a sound.</p><p>The <b>speed</b> of switching is the <b>pitch</b>, measured in <b>hertz (Hz)</b> = vibrations per second. Higher number = higher note.</p><p>It has a <b>+</b> leg (marked) and a <b>−</b> leg.</p><div class="callout"><b>Sound:</b> make sure the 🔊 button on the 3D view is on, and your volume is up.</div>' },
    { t: 'Wire it up', wires: ['wGNDb', 'w_bzs', 'w_bzg'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in all three wires: GND rail, + leg to pin 8, − leg to GND.', done: 'Wired!',
      s: '<p>Three wires: <b>GND</b> to the bottom rail, the buzzer’s <b>+</b> leg to <b>pin 8</b> (blue wire), and its <b>−</b> leg to the GND rail (black).</p>' },
    { t: 'A continuous tone', run: true, cam: 'part:bz', ok: 'tone', goal: 'Run it and listen!', done: 'Beeeeeeep! (Press Stop to end it.)',
      s: '<p><b>tone(pin, frequency)</b> plays a note on a pin until you tell it to stop. <b>440</b> is the note <b>A</b> that orchestras tune to.</p><p>Notice: no pinMode needed, tone() does it for you. Press <b>■ Stop</b> when you have had enough!</p>',
      x: [['tone(8, 440);', 'Play 440 Hz on pin 8, forever.']] },
    { t: 'Beep-beep', run: true, cam: 'part:bz', ok: 'tone',
      s: '<p>Use <b>noTone(pin)</b> to silence the buzzer. With delays, you get a beep pattern: 0.5 s on, 0.5 s off.</p>',
      x: [['noTone(8);', 'Stop the sound on pin 8.']] },
    { t: 'A tune!', run: true, cam: 'part:bz', ok: 'tone', goal: 'Run it and hum along. (Do-re-mi-do)', done: 'You are a composer.',
      s: '<p>tone() can take a <b>third number</b>: how long to play, in milliseconds. After that time it stops by itself.</p><p>The frequencies: <b>262</b> = C, <b>294</b> = D, <b>330</b> = E. Each <code>delay</code> must be a bit longer than the note, so the notes do not run together.</p>',
      x: [['tone(8, 262, 300);', 'Play note C for 300 ms.'], ['delay(400);', 'Wait 400 ms before the next note.']] },
    { t: 'Compose your own', run: true, cam: 'part:bz',
      s: '<p>Try other frequencies: 349 (F), 392 (G), 440 (A), 494 (B), 523 (high C). Or change all the delays to make it faster. Can you play “Twinkle Twinkle”? <i>(C C G G A A G)</i></p>' },
  ],
  quiz: [
    q('What does the number in tone(8, 440) mean?', ['The frequency (pitch) in hertz', 'The volume', 'How many seconds'], 0, 'Frequency in Hz decides the note.'),
    q('How do you silence the buzzer?', ['noTone(8)', 'tone(8, 0)', 'stopSound()'], 0, 'noTone(pin) stops the tone.'),
    q('Pin 8 is connected to which buzzer leg?', ['The + leg', 'The − leg', 'Neither'], 0, 'The signal goes to +; the − leg goes to GND.'),
  ],
});

/* ================================================================ 12 */
L.push({
  id: 'light-sensor', module: 'm3', level: 'medium', title: 'Light sensor: a night light',
  blurb: 'The LDR changes with brightness. Read it, then switch an LED on when the room gets dark.',
  newParts: ['Light sensor (LDR)', 'Lamp'], newCmds: ['threshold with if / else'],
  wrap: 'A sensor + a threshold + an output = an automatic gadget. You just built an automatic night light.',
  next: 'Next: a motor that moves to exact angles.',
  scene: H.scene({ cam: 'all', parts: [{ id: 'lamp', type: 'lamp', at: [10, 0, 10], hidden: false, cam: false }] }, H.led('led1', 2, 9, 'red'), H.railsTop('led1'), H.ldr('ldr', 12, 'A1'), H.gndB('ldr'), H.v5B('ldr')),
  code: `
1-4| // Build first, code from step 5.
5| void setup() {
5|   Serial.begin(9600);
6|   pinMode(9, OUTPUT);
5| }
5|
5| void loop() {
5|   int light = analogRead(A1);
5|   Serial.println(light);
6|   if (light < 300) {
6|     digitalWrite(9, HIGH);
6|   } else {
6|     digitalWrite(9, LOW);
6|   }
5|   delay(200);
5| }
`,
  steps: [
    { t: 'Meet the light sensor', show: ['ldr'], cam: 'part:ldr', ok: 'env', goal: 'Click the <b>desk lamp</b> to switch the room light on and off.', done: 'See the room get darker?',
      s: '<p>An <b>LDR</b> (Light Dependent Resistor) is a resistor whose resistance <b>changes with light</b>: bright light → low resistance, darkness → high resistance.</p><p>The squiggly line on top is a special material that conducts better when light hits it.</p><p>The 3D room has a <b>desk lamp</b>. Click it (or use the slider) to change the brightness.</p>' },
    { t: 'Turning resistance into a number', show: ['r_ldr'], cam: 'part:ldr',
      s: '<p>The Arduino can only measure <b>voltage</b>, not resistance. The trick: put the LDR in series with a <b>fixed 10 kΩ resistor</b>. The voltage <b>between</b> them changes as the LDR changes. That junction goes to the analog pin.</p><p>This clever two-resistor arrangement is called a <b>voltage divider</b>. Our wiring: 5V → LDR → (A1 junction) → 10 kΩ resistor → GND.</p>' },
    { t: 'Wires 1 & 2: power rails', wires: ['wGNDb', 'w5Vb'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the two rail wires.' ,
      s: '<p>Same as before: GND and 5V to the bottom rails.</p>' },
    { t: 'Wires 3–5: the divider', wires: ['w_ldr5', 'w_ldrs', 'w_ldrg'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the three wires.', done: 'Divider complete!',
      s: '<p>Red: <b>5V rail → LDR</b>. Green: the <b>junction → A1</b>. Black: the end of the 10 kΩ resistor to <b>GND</b>.</p>' },
    { t: 'Read the light level', run: true, cam: 'all', ok: 'serial', goal: 'Run it, then click the lamp or use the slider and watch the numbers.',
      s: '<p>Reading is just like the knob: <b>analogRead(A1)</b> gives 0 (dark) to 1023 (bright). Print it, then flip the room light.</p><p>Find out your numbers: <b>bright ≈ 1000</b>, <b>dark ≈ 100</b>.</p>',
      x: [['int light = analogRead(A1);', 'Measure the voltage divider on A1.']] },
    { t: 'Night light logic', show: ['r_led1', 'led1'], wires: ['wGND', 'w_led1s', 'w_led1g'], run: true, cam: 'all', ok: 'high:9', goal: 'Turn the lamp <b>off</b> (click it) and watch the LED switch on.', done: 'Automatic night light!',
      s: '<p>The LED circuit from lesson 4 appears on pin 9 (its wires connect themselves).</p><p>Now the decision: <b>if the light level is below 300</b> (a number between “dark” and “bright”) turn the LED on. That cut-off number is called a <b>threshold</b>.</p><p>Notice <code>&lt;</code> means “less than”.</p>',
      x: [['pinMode(9, OUTPUT);', 'The LED pin.'], ['if (light < 300) {', 'If it is darker than the threshold…'], ['digitalWrite(9, HIGH);', '…light up.']] },
    { t: 'Tune it', run: true, cam: 'all',
      s: '<p>Move the “Room light” slider to about 25% — does the LED come on? Change <code>300</code> to <code>600</code> and try again. A higher threshold makes the light turn on <b>sooner</b> (in dimmer rooms).</p><p>That is how real automatic lights work: <b>someone picks a threshold</b>.</p>' },
  ],
  quiz: [
    q('What does an LDR do?', ['Changes its resistance with light', 'Makes light', 'Measures temperature'], 0, 'Light Dependent Resistor.'),
    q('Why is a fixed resistor added next to the LDR?', ['To make a voltage divider the Arduino can measure', 'To protect the LDR from burning', 'To make it work in the dark'], 0, 'The Arduino measures voltage; the divider converts resistance changes into voltage changes.'),
    q('What is a threshold?', ['A cut-off number that decides when to act', 'A type of wire', 'A kind of loop'], 0, 'Compare the reading with a threshold in an if.'),
  ],
});

/* ================================================================ 13 */
const servoScene = {
  board: 'uno', bb: true, powered: true, cam: 'all',
  parts: [{ id: 'servo1', type: 'servo', at: [6, 0, -9.5], pin: 9, camD: 13 }],
  wires: [
    { id: 'wGND', a: 'board:GNDt', b: 'bb:t-2', color: '#222', for: 'servo1' },
    { id: 'w5V', a: 'board:5V', b: 'bb:t+2', color: '#e23', for: 'servo1' },
    { id: 'wsg', a: 'servo1.gnd', b: 'bb:t-6', color: '#6b3a1e', for: 'servo1' },
    { id: 'wsv', a: 'servo1.vcc', b: 'bb:t+6', color: '#e23', for: 'servo1' },
    { id: 'wss', a: 'servo1.sig', b: 'board:9', color: '#ff9f43', for: 'servo1', lift: 2.4 },
  ],
};
L.push({
  id: 'servo', module: 'm4', level: 'medium', title: 'Servo: moving to exact angles',
  blurb: 'Plug in a servo motor and make it swing to 0°, 90°, 180° — then sweep smoothly.',
  newParts: ['Servo motor'], newCmds: ['#include', 'Servo library', 'servo.write()'],
  wrap: 'Libraries add new abilities. The Servo library hides the complicated timing so you just say “go to 90°”.',
  next: 'Next: measure distance with sound.',
  scene: servoScene,
  code: `
1-3| // Wire the servo first, code starts in step 4.
4| #include <Servo.h>
4|
4| Servo myServo;
4|
4| void setup() {
5|   myServo.attach(9);
4| }
4|
4| void loop() {
6-6|   myServo.write(0);
6-6|   delay(1000);
6-6|   myServo.write(90);
6-6|   delay(1000);
6-6|   myServo.write(180);
6-6|   delay(1000);
7|   for (int angle = 0; angle <= 180; angle++) {
7|     myServo.write(angle);
7|     delay(15);
7|   }
7|   for (int angle = 180; angle >= 0; angle--) {
7|     myServo.write(angle);
7|     delay(15);
7|   }
4| }
`,
  steps: [
    { t: 'Meet the servo', show: ['servo1'], cam: 'part:servo1', ok: 'explore', explore: [{ id: 'servo1', name: 'Servo' }], goal: 'Click the servo.',
      s: '<p>A <b>servo</b> is a small motor with a brain. Unlike a normal motor that spins round and round, a servo turns its arm (the white <b>horn</b>) to an <b>exact angle</b> from <b>0° to 180°</b> and holds it there.</p><p>Robots, remote-control cars and camera gimbals use servos.</p><p>It has <b>three wires</b>: <b style="color:#b5651d">brown = GND</b>, <b style="color:#ff6161">red = 5V</b>, <b style="color:#ff9f43">orange = signal</b>.</p>' },
    { t: 'Wires 1 & 2: power rails', wires: ['wGND', 'w5V'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in GND and 5V to the top rails.',
      s: '<p>Motors need a lot of power, so we use the rails as a shared power bus. Plug <b>GND</b> and <b>5V</b> into the top rails.</p>' },
    { t: 'Wires 3–5: the servo’s three wires', wires: ['wsg', 'wsv', 'wss'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the brown, red and orange wires.', done: 'Servo wired.',
      s: '<p>Brown → <b>GND rail</b>, red → <b>5V rail</b>, orange → <b>pin 9</b> (the signal).</p><p>The signal wire tells the servo <i>where</i> to go. The Arduino sends it special timed pulses (the library does this for you).</p>' },
    { t: 'Include the Servo library', run: true, cam: 'part:servo1',
      s: '<p>Arduino comes with <b>libraries</b>: bundles of ready-made code. We add the Servo library with <b>#include</b>. Then we create a servo “object” called <b>myServo</b> (any name works).</p><div class="callout warn"><b>Error practice:</b> delete the first line and press Run. The terminal tells you <i>exactly</i> what is missing! Then press ↺ Reset code.</div>',
      x: [['#include <Servo.h>', 'Bring in the Servo library. No semicolon on #include lines.'], ['Servo myServo;', 'Create a servo controller and call it myServo.']] },
    { t: 'Attach it to pin 9', run: true, cam: 'part:servo1',
      s: '<p><b>attach(9)</b> tells the library which pin the orange signal wire is on. Do this once, in setup().</p>',
      x: [['myServo.attach(9);', 'Connect myServo to pin 9. The dot means “use myServo’s attach command”.']] },
    { t: 'Go to angles', run: true, cam: 'part:servo1', ok: 'servo:9', goal: 'Run it and watch the horn jump to 0°, 90°, 180°.', done: 'It moves exactly where you tell it.',
      s: '<p><b>myServo.write(angle)</b> moves the servo to that angle in degrees. It takes a moment to arrive, so we <b>delay</b> to let it finish.</p>',
      x: [['myServo.write(0);', 'Turn to 0° (fully one way).'], ['myServo.write(90);', 'Turn to the middle.'], ['myServo.write(180);', 'Turn fully the other way.']] },
    { t: 'Sweep smoothly', run: true, cam: 'part:servo1', ok: 'servo:9', goal: 'Run it: the horn sweeps back and forth.',
      s: '<p>Use the <b>for loop</b> from lesson 7 to count angles from 0 to 180 and write each one. A 15 ms delay per degree makes a smooth motion. The second loop sweeps back.</p>',
      x: [['for (int angle = 0; angle <= 180; angle++) {', 'angle counts 0 → 180.'], ['myServo.write(angle);', 'Move to the current angle.']] },
  ],
  quiz: [
    q('How is a servo different from a normal motor?', ['It moves to an exact angle and holds it', 'It spins faster', 'It needs no power'], 0, 'Servos have built-in position control.'),
    q('What does #include <Servo.h> do?', ['Loads the Servo library', 'Moves the servo', 'Powers the servo'], 0, 'It brings ready-made servo code into your sketch.'),
    q('Which servo wire carries the control signal?', ['Orange', 'Red', 'Brown'], 0, 'Orange = signal, red = 5V, brown = GND.'),
  ],
});

/* ================================================================ 14 */
const usScene = {
  board: 'uno', bb: true, powered: true, cam: { t: [3, 0, -3], d: 33, az: 0, el: 52 },
  parts: [
    { id: 'us', type: 'ultra', at: [-2, 0, -7.5], rot: 90, trig: 9, echo: 10, camD: 12 },
    { id: 'obs', type: 'obstacle', at: [5, 0, -7.5], sensorX: -2, camD: 12 },
  ],
  wires: [
    { id: 'wGND', a: 'board:GNDt', b: 'bb:t-2', color: '#222', for: 'us' },
    { id: 'w5V', a: 'board:5V', b: 'bb:t+2', color: '#e23', for: 'us' },
    { id: 'wuv', a: 'us.vcc', b: 'bb:t+5', color: '#e23', for: 'us' },
    { id: 'wug', a: 'us.gnd', b: 'bb:t-5', color: '#222', for: 'us' },
    { id: 'wut', a: 'us.trig', b: 'board:9', color: '#ffd23f', for: 'us', lift: 1.4 },
    { id: 'wue', a: 'us.echo', b: 'board:10', color: '#3ddc97', for: 'us', lift: 1.8 },
  ],
  env: { dist: 80 },
};
L.push({
  id: 'distance', module: 'm4', level: 'hard', title: 'Distance sensor: measuring with sound',
  blurb: 'The HC-SR04 sends out a ping and times the echo. Measure how far away things are.',
  newParts: ['HC-SR04 distance sensor'], newCmds: ['pulseIn()', 'delayMicroseconds()', 'long'],
  wrap: 'You turned a time measurement into a distance. That is exactly how bats and submarines “see”.',
  next: 'Next: measuring temperature — and sending it to the internet soon!',
  scene: usScene,
  code: `
1-4| // Build first, code from step 5.
5| int trigPin = 9;
5| int echoPin = 10;
5|
5| void setup() {
5|   pinMode(trigPin, OUTPUT);
5|   pinMode(echoPin, INPUT);
5|   Serial.begin(9600);
7|   pinMode(13, OUTPUT);
5| }
5|
5| void loop() {
5|   digitalWrite(trigPin, LOW);
5|   delayMicroseconds(2);
5|   digitalWrite(trigPin, HIGH);
5|   delayMicroseconds(10);
5|   digitalWrite(trigPin, LOW);
6|   long duration = pulseIn(echoPin, HIGH);
6|   int distance = duration / 58;
6|   Serial.print(distance);
6|   Serial.println(" cm");
7|   if (distance < 20) {
7|     digitalWrite(13, HIGH);
7|   } else {
7|     digitalWrite(13, LOW);
7|   }
5|   delay(200);
5| }
`,
  steps: [
    { t: 'Meet the sensor', show: ['us', 'obs'], cam: 'part:us', ok: 'env', goal: 'Drag the <b>orange wall</b> left and right to change its distance.', done: 'Dragging the wall changes the distance (watch the slider).',
      s: '<p>The <b>HC-SR04</b> looks like a face with two eyes — but one eye is a <b>speaker</b> and the other a <b>microphone</b>. They use sound too high-pitched for humans to hear (ultrasound).</p><p>Four pins: <b>VCC</b> (5V), <b>TRIG</b> (trigger), <b>ECHO</b>, <b>GND</b>.</p><p>The orange wall is an obstacle. Drag it around.</p>' },
    { t: 'How it measures', cam: 'part:us',
      s: '<p>1. You send a very short <b>pulse on TRIG</b> (10 millionths of a second).</p><p>2. The sensor sends out a burst of ultrasound.</p><p>3. The sound hits the wall and <b>bounces back</b>.</p><p>4. The ECHO pin goes HIGH for <b>exactly as long as the sound took</b> to travel there and back.</p><p>Sound travels about <b>29 µs per centimetre</b>. There and back = <b>58 µs per cm</b>. So: <b>distance in cm = time in µs ÷ 58</b>.</p>' },
    { t: 'Wires 1–4: power', wires: ['wGND', 'w5V', 'wuv', 'wug'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the four power wires.',
      s: '<p>Top rails get GND and 5V from the Arduino. Then the sensor’s <b>VCC</b> goes to the 5V rail and its <b>GND</b> to the GND rail.</p>' },
    { t: 'Wires 5 & 6: TRIG and ECHO', wires: ['wut', 'wue'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the yellow and green wires.', done: 'Sensor wired up!',
      s: '<p><b>TRIG</b> (yellow) goes to <b>pin 9</b>: the Arduino shouts through it. <b>ECHO</b> (green) goes to <b>pin 10</b>: the Arduino listens through it.</p>' },
    { t: 'Send a ping', run: true, cam: 'part:us', ok: 'toggle:9', goal: 'Run it and watch the blue rings leave the sensor.',
      s: '<p>Make TRIG go LOW briefly (clean start), then HIGH for 10 microseconds, then LOW. That short pulse is the “please ping” signal.</p><p><b>delayMicroseconds</b> waits in millionths of a second — much shorter than delay().</p>',
      x: [['int trigPin = 9;', 'Name the pins so the code is readable.'], ['pinMode(echoPin, INPUT);', 'The echo pin listens.'], ['delayMicroseconds(10);', 'Wait just 10 µs: the length of the trigger pulse.']] },
    { t: 'Time the echo', run: true, cam: 'part:us', ok: 'text:cm', goal: 'Run it, open the Serial Monitor and drag the wall.', done: 'Real distance measurement!',
      s: '<p><b>pulseIn(echoPin, HIGH)</b> waits for the ECHO pin to go HIGH and measures <b>how long it stays HIGH</b>, in microseconds. We store it in a <b>long</b> (a bigger kind of whole-number variable).</p><p>Divide by 58 to get centimetres.</p>',
      x: [['long duration = pulseIn(echoPin, HIGH);', 'Measure the echo time in microseconds.'], ['int distance = duration / 58;', 'Convert time to centimetres.']] },
    { t: 'A proximity warning', run: true, cam: 'all', ok: 'toggle:13', goal: 'Run it and push the wall close (under 20 cm) — the L light should come on.', done: 'Proximity alarm working!',
      s: '<p>Combine what you know: <b>if the distance is under 20 cm</b>, switch on the board’s L light (pin 13). That is a parking sensor in miniature.</p>',
      x: [['if (distance < 20) {', 'Closer than 20 cm?']] },
  ],
  quiz: [
    q('What does the ECHO pin tell you?', ['How long the sound took to bounce back', 'The temperature', 'The battery level'], 0, 'The pulse length is the round-trip time.'),
    q('Why divide the time by 58?', ['Sound travels about 29 µs per cm, and the trip is there-and-back', 'Because 58 is the pin number', 'To make it smaller for no reason'], 0, '2 × 29 µs = 58 µs per cm.'),
    q('Which command waits in microseconds?', ['delayMicroseconds()', 'delay()', 'pulseOut()'], 0, 'delayMicroseconds(10) waits 10 millionths of a second.'),
  ],
});

/* ================================================================ 15 */
L.push({
  id: 'temperature', module: 'm4', level: 'hard', title: 'Temperature sensor & maths',
  blurb: 'Read a TMP36, convert volts into °C with a little maths, and trigger a warning when it gets hot.',
  newParts: ['TMP36 temperature sensor', 'Mug'], newCmds: ['float', 'maths: * / -'],
  wrap: 'Raw numbers → volts → degrees. Converting readings into real units is a core skill.',
  next: 'Time for the Internet of Things! Next you will connect a board to Wi-Fi.',
  scene: H.scene({ cam: 'all', parts: [{ id: 'mug', type: 'mug', at: [9, 0, 10.5], cam: false }] }, H.tmp('tmp', 6, 'A2'), H.gndB('tmp'), H.v5B('tmp'), H.led('led1', 2, 9, 'red'), H.railsTop('led1')),
  code: `
1-4| // Build first, code from step 5.
5| void setup() {
5|   Serial.begin(9600);
8|   pinMode(9, OUTPUT);
5| }
5|
5| void loop() {
5|   int raw = analogRead(A2);
5-5|   Serial.println(raw);
6|   float voltage = raw * 5.0 / 1024.0;
6-6|   Serial.println(voltage);
7|   float tempC = (voltage - 0.5) * 100.0;
7|   Serial.print(tempC);
7|   Serial.println(" C");
8|   if (tempC > 30) {
8|     digitalWrite(9, HIGH);
8|   } else {
8|     digitalWrite(9, LOW);
8|   }
5|   delay(500);
5| }
`,
  steps: [
    { t: 'Meet the TMP36', show: ['tmp', 'mug'], cam: { t: [10, 1, 4], d: 20, az: 0, el: 40 }, ok: 'env', goal: 'Click the <b>mug</b> to make it hot, cold, or normal.', done: 'Hot coffee!',
      s: '<p>The <b>TMP36</b> is a tiny chip in a black half-moon package. Its output voltage rises with temperature:</p><p><b>Voltage = 0.5 V + 0.01 V × temperature in °C</b></p><p>So at 25 °C it outputs 0.75 V. At 0 °C: 0.5 V. At 100 °C: 1.5 V.</p><p>Three legs (flat side facing you): <b>left = 5V</b>, <b>middle = output</b>, <b>right = GND</b>.</p>' },
    { t: 'Wires 1 & 2: bottom rails', wires: ['wGNDb', 'w5Vb'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in both rail wires.',
      s: '<p>Familiar by now! GND and 5V into the bottom rails.</p>' },
    { t: 'Wires 3–5: the sensor', wires: ['w_tmp5', 'w_tmps', 'w_tmpg'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the 3 wires.', done: 'Sensor wired.',
      s: '<p>Left leg → <b>5V</b> rail. Middle leg → <b>A2</b>. Right leg → <b>GND</b> rail. Double-check: swapping 5V and GND would make a real sensor very hot!</p>' },
    { t: 'Where is the code?', cam: 'all',
      s: '<p>Reading a sensor takes <b>three stages</b>:</p><p>1️⃣ <b>Raw number</b> (0–1023) from analogRead.<br>2️⃣ <b>Voltage</b>: raw × 5.0 ÷ 1024.<br>3️⃣ <b>Temperature</b>: (voltage − 0.5) × 100.</p><p>We will do them one at a time and print each, so you can see the numbers change.</p>' },
    { t: 'Stage 1: raw reading', run: true, cam: 'all', ok: 'serial', goal: 'Run it, then click the mug and watch the numbers.',
      s: '<p>Like the knob: read A2 and print it. Warm the sensor by clicking the mug (hot) and watch the raw number rise.</p>',
      x: [['int raw = analogRead(A2);', 'Raw number 0–1023.']] },
    { t: 'Stage 2: volts', run: true, cam: 'all', ok: 'serial',
      s: '<p>Convert to volts. The Arduino sees <b>0–5 V</b> as <b>0–1023</b>, so <b>raw × 5 ÷ 1024</b> gives volts.</p><p>Important: we use a <b>float</b> (a variable that holds decimals like 0.75) and write <code>5.0</code> with a decimal point so the maths keeps decimals.</p>',
      x: [['float voltage = raw * 5.0 / 1024.0;', 'Scale 0–1023 into 0–5 volts. A float keeps the decimals.']] },
    { t: 'Stage 3: °C', run: true, cam: 'all', ok: 'text: C', goal: 'Run it and click the mug: room → hot → cold.', done: 'A working thermometer!',
      s: '<p>Reverse the TMP36 formula: subtract 0.5 V, then multiply by 100 to get °C. Room temperature should print around 24 °C.</p>',
      x: [['float tempC = (voltage - 0.5) * 100.0;', 'Convert volts into degrees Celsius.'], ['Serial.print(tempC);', 'Floats print with 2 decimals by default.']] },
    { t: 'Overheat alarm', run: true, cam: 'all', ok: 'toggle:9', goal: 'Run it and click the mug until it is hot (above 30 °C).', done: 'The warning LED lights when it is hot!',
      s: '<p>Add an LED warning on pin 9 (the LED circuit and its wires connect by themselves). If <b>tempC is above 30</b>, light it.</p><p>This is a basic <b>thermostat</b> or <b>fire alarm</b> — the same logic with different numbers.</p>',
      x: [['if (tempC > 30) {', '<b>&gt;</b> means “greater than”.']] },
  ],
  quiz: [
    q('At 25 °C the TMP36 outputs…', ['0.75 V', '2.5 V', '25 V'], 0, '0.5 V + 0.01 V × 25 = 0.75 V.'),
    q('Why do we write 5.0 instead of 5?', ['So the maths keeps decimals', 'It is faster', 'It makes it 5 volts'], 0, 'Integer maths would throw away the decimals.'),
    q('What does float mean?', ['A variable that can hold decimals', 'A variable that floats on water', 'A text variable'], 0, 'float = decimal number.'),
  ],
});

/* ================================================================ 16 */
L.push({
  id: 'rgb', module: 'm4', level: 'medium', title: 'RGB LED: mixing colours',
  blurb: 'Three LEDs in one bulb. Mix red, green and blue to make any colour, and write your own setColor() function.',
  newParts: ['RGB LED'], newCmds: ['function with 3 parameters'],
  wrap: 'Any colour is just three brightness numbers. You can now make a mood lamp or a status light.',
  next: 'The Internet of Things begins: connect to Wi-Fi.',
  scene: H.scene({ cam: 'all' }, H.rgb('rgb', [3, 5, 6]), H.railsTop('rgb')),
  code: `
1-3| // Build first, code from step 4.
4| int redPin = 3;
4| int greenPin = 5;
4| int bluePin = 6;
4|
4| void setup() {
4|   pinMode(redPin, OUTPUT);
4|   pinMode(greenPin, OUTPUT);
4|   pinMode(bluePin, OUTPUT);
4| }
4|
4| void loop() {
4-4|   analogWrite(redPin, 255);
4-4|   analogWrite(greenPin, 0);
4-4|   analogWrite(bluePin, 0);
5|   setColor(255, 0, 0);
5|   delay(600);
5|   setColor(0, 255, 0);
5|   delay(600);
5|   setColor(0, 0, 255);
5|   delay(600);
6|   setColor(255, 255, 0);
6|   delay(600);
6|   setColor(0, 255, 255);
6|   delay(600);
6|   setColor(255, 0, 255);
6|   delay(600);
6|   setColor(255, 255, 255);
6|   delay(600);
4| }
5|
5| void setColor(int r, int g, int b) {
5|   analogWrite(redPin, r);
5|   analogWrite(greenPin, g);
5|   analogWrite(bluePin, b);
5| }
`,
  steps: [
    { t: 'Three lights in one', show: ['rgb'], cam: 'part:rgb', ok: 'explore', explore: [{ id: 'rgb', name: 'RGB LED' }], goal: 'Click the RGB LED.',
      s: '<p>An <b>RGB LED</b> hides a <b>red</b>, a <b>green</b> and a <b>blue</b> LED inside one clear bulb. Light them at different brightnesses and the colours <b>mix</b>.</p><ul><li>Red + green = <b style="color:#ffe14d">yellow</b></li><li>Green + blue = <b style="color:#4dffff">cyan</b></li><li>Red + blue = <b style="color:#ff4dff">magenta</b></li><li>All three = <b style="color:#fff">white</b></li></ul><p>It has <b>4 legs</b>: one for each colour, plus a <b>common ground</b> (the longest leg).</p>' },
    { t: 'Why three resistors?', show: ['rr_rgb', 'rg_rgb', 'rb_rgb'], cam: 'all',
      s: '<p>Each colour is its own tiny LED, so each needs its <b>own 220 Ω resistor</b>. They appear now, one in front of each colour leg.</p><p>The long leg (second from the left) is the shared <b>GND</b>.</p>' },
    { t: 'Wire it up', wires: ['wGND', 'w_rgbr', 'w_rgbg', 'w_rgbb', 'w_rgbx'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in all 5 wires: GND rail, then the three colours, then the shared ground.', done: 'All five wires in!',
      s: '<p>Red wire → <b>pin 3</b>, green wire → <b>pin 5</b>, blue wire → <b>pin 6</b>. All three are <b>PWM pins (~)</b> so we can dim each colour. The black wire joins the common leg to the GND rail.</p>' },
    { t: 'Names for the pins', run: true, cam: 'part:rgb', ok: 'pwm:3',
      s: '<p>Three variables name the pins. Then we light just <b>red</b> at full power. A brightness of <b>0</b> is off, <b>255</b> is full.</p>',
      x: [['int redPin = 3;', 'Red LED is on pin 3.'], ['analogWrite(redPin, 255);', 'Red fully on.'], ['analogWrite(greenPin, 0);', 'Green off.']] },
    { t: 'Your own setColor()', run: true, cam: 'part:rgb', ok: 'high:5,high:6', goal: 'Run it: red, green and blue in turn.',
      s: '<p>Typing three lines for every colour gets boring. Let’s make a <b>function</b> with three parameters: how much red, green and blue.</p><p><code>setColor(255, 0, 0)</code> means “full red, no green, no blue”. Much easier to read!</p>',
      x: [['void setColor(int r, int g, int b) {', 'Create a function that takes three numbers.'], ['setColor(255, 0, 0);', 'Call it: pure red.']] },
    { t: 'More colours', run: true, cam: 'part:rgb', ok: 'high:3,high:5,high:6', goal: 'Run it and watch the mixes.', done: 'A rainbow of colours!',
      s: '<p>Mix by combining numbers. <code>setColor(255, 255, 0)</code> gives yellow. Try your own: orange is <code>(255, 100, 0)</code>, pink <code>(255, 80, 140)</code>. Any number from 0 to 255 for each.</p>' },
  ],
  quiz: [
    q('What colour do you get with red and green at full power, blue off?', ['Yellow', 'White', 'Purple'], 0, 'Red + green = yellow.'),
    q('Why do we use PWM pins for an RGB LED?', ['To dim each colour so we can mix them', 'Because other pins break', 'No reason'], 0, 'analogWrite only works on PWM pins and lets us mix shades.'),
    q('setColor(0, 0, 255) shows…', ['Blue', 'Red', 'Green'], 0, 'The three numbers are red, green, blue in that order.'),
  ],
});
})();
