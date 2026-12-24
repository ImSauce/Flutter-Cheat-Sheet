/* Activities: build-it projects at easy / medium / hard, step by step. */
(function () {
'use strict';
const { H } = window.SPARK, A = window.SPARK.activities, lb = H.lb;
const wireStep = (t, ids, goal, s, extra) => Object.assign({ t, wires: ids, click: true, cam: 'all', ok: 'wire', goal: goal || 'Plug in the glowing wires.', s }, extra || {});
const autoStep = (t, ids, show, s) => ({ t, wires: ids, show: show || [], cam: 'all', s });
const colorLed = (id, c, pin, color, wire) => H.led(id, c, pin, color, wire);

/* ============================================================ EASY */
A.push({
  id: 'traffic-light', level: 'easy', title: 'Traffic light',
  blurb: 'Three LEDs — red, yellow, green — that cycle like a real set of traffic lights.', newParts: ['3 LEDs'],
  wrap: 'You wired three outputs and sequenced them with delays. Try making a pedestrian crossing next!',
  scene: H.scene({ cam: 'all' }, colorLed('red', 2, 9, 'red', '#ff4d4d'), colorLed('yellow', 8, 10, 'yellow', '#ffd23f'), colorLed('green', 14, 11, 'green', '#3ddc97'), H.railsTop(['red', 'yellow', 'green'])),
  code: `
1-5| // Build the circuit first!
6| int red = 9;
6| int yellow = 10;
6| int green = 11;
6|
6| void setup() {
6|   pinMode(red, OUTPUT);
6|   pinMode(yellow, OUTPUT);
6|   pinMode(green, OUTPUT);
6| }
6|
6| void loop() {
7|   digitalWrite(red, HIGH);
7|   delay(3000);
7|   digitalWrite(red, LOW);
8|   digitalWrite(green, HIGH);
8|   delay(3000);
8|   digitalWrite(green, LOW);
9|   digitalWrite(yellow, HIGH);
9|   delay(1000);
9|   digitalWrite(yellow, LOW);
6| }
`,
  steps: [
    { t: 'The goal', cam: 'all', s: '<p>Build a <b>traffic light</b>: <b style="color:#ff6161">red</b> for 3 seconds, <b style="color:#3ddc97">green</b> for 3 seconds, <b style="color:#ffd23f">yellow</b> for 1 second, then repeat.</p><p>Three LEDs, three resistors, one shared ground. The LEDs use pins <b>9, 10 and 11</b>.</p>' },
    wireStep('Ground rail', ['wGND'], 'Plug in the black wire.', '<p>Start with the usual: Arduino <b>GND</b> → top <b>blue rail</b>. All three LEDs will share it.</p>'),
    { t: 'The red LED', show: ['r_red', 'red'], wires: ['w_reds', 'w_redg'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the red LED’s two wires.', s: '<p>The LED and resistor are in place. Plug in <b>pin 9 → resistor</b> and <b>LED → GND</b>.</p>' },
    { t: 'The yellow LED', show: ['r_yellow', 'yellow'], wires: ['w_yellows', 'w_yellowg'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the yellow LED’s two wires.', s: '<p>Same pattern, next free spot on the breadboard. Yellow uses <b>pin 10</b>.</p>' },
    { t: 'The green LED', show: ['r_green', 'green'], wires: ['w_greens', 'w_greeng'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the green LED’s two wires.', done: 'All three are wired.', s: '<p>Green uses <b>pin 11</b>. Three LEDs, three pins, one shared GND.</p>' },
    { t: 'Name the pins', run: true, cam: 'all', s: '<p>Variables make the code readable: <code>red</code> instead of “9”. Each pin is an OUTPUT.</p>', x: [['int red = 9;', 'The red LED is on pin 9.'], ['pinMode(red, OUTPUT);', 'Make it an output.']] },
    { t: 'Red light', run: true, cam: 'all', ok: 'high:9', goal: 'Run it: red lights for 3 seconds.', s: '<p>Switch red on, wait 3 seconds, switch it off. Always switch a light <b>off</b> before moving on, or two lights will be lit together.</p>', x: [['digitalWrite(red, HIGH);', 'Red on.'], ['delay(3000);', 'Stay red for 3 s.']] },
    { t: 'Green light', run: true, cam: 'all', ok: 'high:9,high:11', goal: 'Run it: red, then green.', s: '<p>Same pattern for <b>green</b>.</p>', x: [['digitalWrite(green, HIGH);', 'Green on.']] },
    { t: 'Yellow warning', run: true, cam: 'all', ok: 'high:9,high:10,high:11', goal: 'Run it: the full cycle.', done: 'Your traffic light works!', s: '<p>One second of yellow, then the loop restarts at red. <b>Extension:</b> show red and yellow together before green, like British lights!</p>', x: [['digitalWrite(yellow, HIGH);', 'Yellow on for 1 s.']] },
  ],
});

A.push({
  id: 'doorbell', level: 'easy', title: 'Doorbell', blurb: 'Press a button and the buzzer plays “ding-dong”.', newParts: ['Button', 'Buzzer'],
  wrap: 'Input (button) → decision (if) → output (sound). The pattern behind every gadget.',
  scene: H.scene({ cam: 'all' }, H.button('btn', 2, 2), H.buzzer('bz', 8, 8), H.gndB(['btn', 'bz'])),
  code: `
1-4| // Build first. Code starts in step 5.
5| void setup() {
5|   pinMode(2, INPUT_PULLUP);
5| }
5|
5| void loop() {
6|   if (digitalRead(2) == LOW) {
6|     tone(8, 659, 300);
6|     delay(350);
7|     tone(8, 523, 500);
7|     delay(600);
6|   }
5| }
`,
  steps: [
    { t: 'The goal', cam: 'all', show: ['btn', 'bz'], s: '<p>When somebody presses the <b>button</b> the <b>buzzer</b> plays two notes: <b>ding</b> (high) and <b>dong</b> (lower).</p><p>Button → pin 2 (INPUT_PULLUP). Buzzer → pin 8.</p>' },
    wireStep('Bottom GND rail', ['wGNDb'], 'Plug in the GND wire.', '<p>Both parts share the bottom ground rail.</p>'),
    wireStep('Wire the button', ['w_btns', 'w_btng'], 'Plug in both button wires.', '<p>Yellow wire: <b>pin 2</b> to the button’s top side. Black wire: the button’s bottom side to <b>GND</b>.</p>'),
    wireStep('Wire the buzzer', ['w_bzs', 'w_bzg'], 'Plug in both buzzer wires.', '<p>Blue wire: <b>pin 8</b> to the buzzer’s <b>+</b> leg. Black: its <b>−</b> leg to GND.</p>', { done: 'Hardware done. Time to code!' }),
    { t: 'Set up the button', run: true, cam: 'all', s: '<p>The button pin listens with its built-in pull-up resistor. The buzzer needs no pinMode: <b>tone()</b> sets it up itself.</p>', x: [['pinMode(2, INPUT_PULLUP);', 'Pin 2 reads HIGH until the button grounds it.']] },
    { t: 'Ding!', run: true, cam: 'all', ok: 'tone', goal: 'Run it and press the button in 3D.', s: '<p>If the button is pressed (<b>LOW</b>), play a high note: 659 Hz = E, for 300 ms.</p>', x: [['if (digitalRead(2) == LOW) {', 'Is the button pressed right now?'], ['tone(8, 659, 300);', 'Play a high “ding”.']] },
    { t: 'Dong!', run: true, cam: 'all', ok: 'tone', goal: 'Run it and press again: ding-dong.', done: 'Ding-dong! Your doorbell works.', s: '<p>A second, lower note (523 Hz = C) for 500 ms, after the first has finished.</p>', x: [['tone(8, 523, 500);', 'A lower, longer “dong”.']] },
  ],
});

A.push({
  id: 'sos-beacon', level: 'easy', title: 'SOS beacon', blurb: 'Flash the international distress signal with your own dot() and dash() functions.', newParts: ['LED'],
  wrap: 'Functions let you write code that reads like a sentence: dot, dot, dot, dash, dash, dash…',
  scene: H.scene({ cam: 'all' }, H.led('led1', 2, 9, 'red'), H.railsTop('led1')),
  code: `
1-2| // Build first. Code starts in step 3.
3| void setup() {
3|   pinMode(9, OUTPUT);
3| }
3|
3| void loop() {
6|   dot();
6|   dot();
6|   dot();
6|   dash();
6|   dash();
6|   dash();
6|   dot();
6|   dot();
6|   dot();
6|   delay(2000);
3| }
4|
4| void dot() {
4|   digitalWrite(9, HIGH);
4|   delay(200);
4|   digitalWrite(9, LOW);
4|   delay(200);
4| }
5|
5| void dash() {
5|   digitalWrite(9, HIGH);
5|   delay(600);
5|   digitalWrite(9, LOW);
5|   delay(200);
5| }
`,
  steps: [
    { t: 'The goal', cam: 'all', s: '<p><b>SOS</b> in Morse code is <b>· · · — — — · · ·</b> (three short, three long, three short).</p><p>We will build a flasher with <b>one LED</b> on pin 9, plus two tiny functions: <b>dot()</b> and <b>dash()</b>.</p>' },
    { t: 'Build the circuit', show: ['r_led1', 'led1'], wires: ['wGND', 'w_led1s', 'w_led1g'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in all three wires.', done: 'Same LED circuit as before.', s: '<p>This is the LED circuit you built in lesson 4. Plug the three wires in.</p>' },
    { t: 'Set up pin 9', run: true, cam: 'all', s: '<p>The usual setup. Everything else is in functions.</p>', x: [['pinMode(9, OUTPUT);', 'LED pin is an output.']] },
    { t: 'The dot() function', run: true, cam: 'all', s: '<p>A <b>dot</b> is a short flash: on 200 ms, off 200 ms. We make it a function so we can use the name <b>dot()</b> anywhere. Nothing visible yet because loop() does not call it.</p>', x: [['void dot() {', 'Define a function called dot.']] },
    { t: 'The dash() function', run: true, cam: 'all', s: '<p>A <b>dash</b> is a long flash: on 600 ms (three times longer), off 200 ms.</p>', x: [['void dash() {', 'Define a function called dash.'], ['delay(600);', 'The light stays on three times longer than a dot.']] },
    { t: 'Send the signal', run: true, cam: 'part:led1', ok: 'toggle:9', goal: 'Run it: ··· −−− ···', done: 'SOS! Rescue is on the way.', s: '<p>Now loop() reads like the message itself. <b>Challenge:</b> change it to spell your name in Morse code, or replace the repeated lines with a for loop.</p>', x: [['dot();', 'Call the dot function.'], ['dash();', 'Call the dash function.']] },
  ],
});

/* ============================================================ MEDIUM */
A.push({
  id: 'mood-lamp', level: 'medium', title: 'Mood lamp', blurb: 'An RGB LED that slowly fades through the rainbow.', newParts: ['RGB LED'],
  wrap: 'You made smooth colour transitions with for loops and a helper function.',
  scene: H.scene({ cam: 'all' }, H.rgb('rgb', [3, 5, 6]), H.railsTop('rgb')),
  code: `
1-2| // Build first. Code starts in step 3.
3| int redPin = 3;
3| int greenPin = 5;
3| int bluePin = 6;
3|
3| void setup() {
3|   pinMode(redPin, OUTPUT);
3|   pinMode(greenPin, OUTPUT);
3|   pinMode(bluePin, OUTPUT);
3| }
3|
3| void loop() {
4|   for (int i = 0; i <= 255; i++) {
4|     setColor(255, i, 0);
4|     delay(8);
4|   }
5|   for (int i = 0; i <= 255; i++) {
5|     setColor(255 - i, 255, 0);
5|     delay(8);
5|   }
6|   for (int i = 0; i <= 255; i++) {
6|     setColor(0, 255, i);
6|     delay(8);
6|   }
7|   for (int i = 0; i <= 255; i++) {
7|     setColor(0, 255 - i, 255);
7|     delay(8);
7|   }
7|   for (int i = 0; i <= 255; i++) {
7|     setColor(i, 0, 255);
7|     delay(8);
7|   }
7|   for (int i = 0; i <= 255; i++) {
7|     setColor(255, 0, 255 - i);
7|     delay(8);
7|   }
3| }
3|
3| void setColor(int r, int g, int b) {
3|   analogWrite(redPin, r);
3|   analogWrite(greenPin, g);
3|   analogWrite(bluePin, b);
3| }
`,
  steps: [
    { t: 'The goal', cam: 'all', s: '<p>A bedside <b>mood lamp</b> that drifts slowly through every colour. We will use the RGB LED on pins <b>3, 5 and 6</b>.</p><p>The trick: change <b>one colour channel at a time</b> with a for loop, so colours blend smoothly.</p>' },
    { t: 'Build the circuit', show: ['rr_rgb', 'rg_rgb', 'rb_rgb', 'rgb'], wires: ['wGND', 'w_rgbr', 'w_rgbg', 'w_rgbb', 'w_rgbx'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in all 5 wires.', done: 'Wired like lesson 16.', s: '<p>Exactly the circuit from the RGB lesson: three resistors, GND rail, then red, green and blue wires, then the common ground.</p>' },
    { t: 'The helper function', run: true, cam: 'all', s: '<p>We start with the pins and the <b>setColor(r, g, b)</b> helper from lesson 16, so every effect is one tidy line.</p>', x: [['void setColor(int r, int g, int b) {', 'Set all three channels with one call.']] },
    { t: 'Red → yellow', run: true, cam: 'part:rgb', ok: 'pwm:5', goal: 'Run it: red slowly turns yellow.', s: '<p>Keep red at 255 and fade <b>green</b> up from 0 to 255. Red + a growing amount of green blends from red through orange to yellow.</p>', x: [['setColor(255, i, 0);', 'Red full, green = i, blue off.']] },
    { t: 'Yellow → green', run: true, cam: 'part:rgb', s: '<p>Now fade <b>red</b> down: <code>255 - i</code> counts <i>backwards</i> as i counts forwards.</p>', x: [['setColor(255 - i, 255, 0);', 'Red falling, green full.']] },
    { t: 'Green → cyan', run: true, cam: 'part:rgb', s: '<p>Green stays on, <b>blue</b> rises. Green + blue = cyan.</p>', x: [['setColor(0, 255, i);', 'Blue rising.']] },
    { t: 'Back to red', run: true, cam: 'part:rgb', ok: 'pwm:3,pwm:5,pwm:6', goal: 'Run it and wait for a full cycle.', done: 'A full rainbow!', s: '<p>Three more fades: cyan → blue → magenta → back to red. The 8 ms delays set the speed. Larger = lazier. <b>Make it yours:</b> use <code>delay(20)</code> for a very relaxed lamp.</p>' },
  ],
});

const s5 = H.scene({ cam: 'all', parts: [{ id: 'lamp', type: 'lamp', at: [4, 0, 10], cam: false }] }, H.led('led1', 2, 9, 'red'), H.railsTop('led1'), H.ldr('ldr', 11, 'A1'), H.pot('pot', 2, 'A0'), H.gndB(['ldr', 'pot']), H.v5B(['ldr', 'pot']));
A.push({
  id: 'night-light', level: 'medium', title: 'Automatic night light', blurb: 'A light sensor decides when it is dark — and a knob lets you choose how dark.', newParts: ['LDR', 'Potentiometer', 'LED'],
  wrap: 'Two inputs, one output. Letting the user tune a threshold with a knob is how real products are made adjustable.',
  scene: s5,
  code: `
1-5| // Build first. Code starts in step 6.
6| void setup() {
6|   Serial.begin(9600);
6|   pinMode(9, OUTPUT);
6| }
6|
6| void loop() {
6|   int light = analogRead(A1);
7|   int threshold = analogRead(A0);
8|   if (light < threshold) {
8|     digitalWrite(9, HIGH);
8|   } else {
8|     digitalWrite(9, LOW);
8|   }
9|   Serial.print("light=");
9|   Serial.print(light);
9|   Serial.print("  threshold=");
9|   Serial.println(threshold);
6|   delay(200);
6| }
`,
  steps: [
    { t: 'The goal', cam: 'all', show: ['ldr', 'r_ldr', 'pot'], s: '<p>An <b>automatic night light</b>:</p><ul><li>An <b>LDR</b> measures the room light (pin A1).</li><li>A <b>knob</b> sets how dark it must be before the lamp switches on (pin A0).</li><li>An <b>LED</b> is the lamp (pin 9).</li></ul>' },
    wireStep('Bottom rails', ['wGNDb', 'w5Vb'], 'Plug in both rail wires.', '<p>The sensors live in the lower half, so GND and 5V go to the <b>bottom rails</b>.</p>'),
    wireStep('The light sensor', ['w_ldr5', 'w_ldrs', 'w_ldrg'], 'Plug in the LDR’s three wires.', '<p>The LDR with its 10 kΩ partner forms a voltage divider. The middle junction goes to <b>A1</b>. (Click the lamp prop later to change the room light.)</p>'),
    wireStep('The knob', ['w_potg', 'w_pot5', 'w_pots'], 'Plug in the pot’s three wires.', '<p>Outer legs to GND and 5V, the <b>middle leg to A0</b>.</p>'),
    { t: 'The lamp (LED)', show: ['r_led1', 'led1'], wires: ['wGND', 'w_led1s', 'w_led1g'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the LED wires.', done: 'Everything is wired!', s: '<p>The same LED circuit you know, pin <b>9</b>. Three wires.</p>' },
    { t: 'Read the light', run: true, cam: 'all', ok: 'serial,pwm:9,high:9', s: '<p>Start by reading the LDR and set up the LED pin. (Our Serial output will join in step 9.)</p>', x: [['int light = analogRead(A1);', 'Brightness: low = dark.']] },
    { t: 'Read the knob', run: true, cam: 'all', s: '<p>A second variable holds the <b>threshold</b>: the knob reading, 0–1023. Turn it up and the lamp will switch on in brighter rooms.</p>', x: [['int threshold = analogRead(A0);', 'The cut-off value chosen by the knob.']] },
    { t: 'Compare them', run: true, cam: 'all', ok: 'toggle:9', goal: 'Run it, then click the desk lamp (or use the slider) to darken the room.', done: 'The night light switches itself on!', s: '<p>If the light level is <b>below the threshold</b>, switch the LED on. Turn the knob and watch the decision point move.</p>', x: [['if (light < threshold) {', 'Darker than the knob’s setting?']] },
    { t: 'Print both numbers', run: true, cam: 'all', s: '<p>Printing <b>both</b> numbers makes it easy to see why the LED is on or off. Open the Serial Monitor. This kind of debugging output is how engineers find problems fast.</p>', x: [['Serial.print("  threshold=");', 'A label between the two values.']] },
  ],
});

const s7 = {
  board: 'uno', bb: true, powered: true, cam: 'all',
  parts: [{ id: 'servo1', type: 'servo', at: [6, 0, -9.5], pin: 9, camD: 13 }, H.pot('pot', 6, 'A0').parts[0]],
  wires: [
    { id: 'wGND', a: 'board:GNDt', b: 'bb:t-2', color: '#222', for: 'servo1' }, { id: 'w5V', a: 'board:5V', b: 'bb:t+2', color: '#e23', for: 'servo1' },
    { id: 'wsg', a: 'servo1.gnd', b: 'bb:t-6', color: '#6b3a1e', for: 'servo1' }, { id: 'wsv', a: 'servo1.vcc', b: 'bb:t+6', color: '#e23', for: 'servo1' },
    { id: 'wss', a: 'servo1.sig', b: 'board:9', color: '#ff9f43', for: 'servo1', lift: 2.4 },
    ...H.gndB('pot').wires, ...H.v5B('pot').wires, ...H.pot('pot', 6, 'A0').wires,
  ],
};
A.push({
  id: 'servo-dial', level: 'medium', title: 'Servo dial', blurb: 'Turn a knob and a servo needle follows it, like a gauge or a steering wheel.', newParts: ['Servo', 'Potentiometer'],
  wrap: 'The map() function connects any input range to any output range. Knob angle → servo angle.',
  scene: s7,
  code: `
1-4| // Build first. Code starts in step 5.
5| #include <Servo.h>
5|
5| Servo needle;
5|
5| void setup() {
5|   needle.attach(9);
5|   Serial.begin(9600);
5| }
5|
5| void loop() {
6|   int knob = analogRead(A0);
6|   int angle = map(knob, 0, 1023, 0, 180);
7|   needle.write(angle);
8|   Serial.print("Angle: ");
8|   Serial.println(angle);
5|   delay(15);
5| }
`,
  steps: [
    { t: 'The goal', cam: 'all', show: ['servo1', 'pot'], s: '<p>Turn the <b>knob</b> (potentiometer) and the <b>servo</b> follows it, from 0° to 180°. Like the needle on a dial.</p>' },
    wireStep('Top rails', ['wGND', 'w5V'], 'Plug in both rail wires.', '<p>The servo gets power from the top rails.</p>'),
    wireStep('The servo', ['wsg', 'wsv', 'wss'], 'Plug in the servo’s three wires.', '<p>Brown = GND, red = 5V, orange = signal to <b>pin 9</b>.</p>'),
    wireStep('The knob', ['wGNDb', 'w5Vb', 'w_potg', 'w_pot5', 'w_pots'], 'Plug in all 5 knob wires.', '<p>Bottom rails first, then the pot: outer legs to the rails, <b>middle leg to A0</b>.</p>', { done: 'Hardware ready.' }),
    { t: 'Get the servo ready', run: true, cam: 'all', s: '<p>The Servo library, like in lesson 13. We call our servo <b>needle</b>.</p>', x: [['Servo needle;', 'A servo controller named needle.'], ['needle.attach(9);', 'It is on pin 9.']] },
    { t: 'Read and convert the knob', run: true, cam: 'all', s: '<p>The knob reads 0–1023, but a servo wants <b>0–180</b>. <b>map()</b> converts between the two ranges.</p>', x: [['int angle = map(knob, 0, 1023, 0, 180);', 'Knob range → angle range.']] },
    { t: 'Move the needle', run: true, cam: 'part:servo1', ok: 'servo:9', goal: 'Run it and turn the knob.', done: 'The servo follows your hand!', s: '<p>Send the angle to the servo. The little 15 ms delay gives the servo time to move between updates.</p>', x: [['needle.write(angle);', 'Move the servo to that angle.']] },
    { t: 'Show the angle', run: true, cam: 'all', ok: 'text:Angle', s: '<p>Print the angle so you can check it against the servo’s real position. <b>Extension:</b> change the <code>0, 180</code> to <code>45, 135</code> for a limited-travel dial.</p>' },
  ],
});

const s6 = {
  board: 'uno', bb: true, powered: true, cam: { t: [3, 0, -3], d: 33, az: 0, el: 52 },
  parts: [{ id: 'us', type: 'ultra', at: [-2, 0, -7.5], rot: 90, trig: 9, echo: 10, camD: 12 }, { id: 'obs', type: 'obstacle', at: [5, 0, -7.5], sensorX: -2, camD: 12 }, ...H.buzzer('bz', 10, 8).parts],
  wires: [
    { id: 'wGND', a: 'board:GNDt', b: 'bb:t-2', color: '#222', for: 'us' }, { id: 'w5V', a: 'board:5V', b: 'bb:t+2', color: '#e23', for: 'us' },
    { id: 'wuv', a: 'us.vcc', b: 'bb:t+5', color: '#e23', for: 'us' }, { id: 'wug', a: 'us.gnd', b: 'bb:t-5', color: '#222', for: 'us' },
    { id: 'wut', a: 'us.trig', b: 'board:9', color: '#ffd23f', for: 'us', lift: 1.4 }, { id: 'wue', a: 'us.echo', b: 'board:10', color: '#3ddc97', for: 'us', lift: 1.8 },
    ...H.gndB('bz').wires, ...H.buzzer('bz', 10, 8).wires,
  ],
  env: { dist: 120 },
};
A.push({
  id: 'parking-sensor', level: 'medium', title: 'Parking sensor', blurb: 'Beep faster and faster as an obstacle gets closer, like a car’s reversing alarm.', newParts: ['HC-SR04', 'Buzzer'],
  wrap: 'You turned a measurement into feedback you can hear. A function that returns a value (readDistance) keeps loop() tidy.',
  scene: s6,
  code: `
1-3| // Build first. Code starts in step 4.
4| int trigPin = 9;
4| int echoPin = 10;
4|
4| void setup() {
4|   pinMode(trigPin, OUTPUT);
4|   pinMode(echoPin, INPUT);
4|   Serial.begin(9600);
4| }
4|
4| void loop() {
6|   int cm = readDistance();
6|   Serial.println(cm);
7|   if (cm < 100) {
7|     tone(8, 1000, 60);
7|     delay(cm * 5);
7|   } else {
7|     noTone(8);
7|     delay(100);
7|   }
4| }
5|
5| int readDistance() {
5|   digitalWrite(trigPin, LOW);
5|   delayMicroseconds(2);
5|   digitalWrite(trigPin, HIGH);
5|   delayMicroseconds(10);
5|   digitalWrite(trigPin, LOW);
5|   long duration = pulseIn(echoPin, HIGH);
5|   return duration / 58;
5| }
`,
  steps: [
    { t: 'The goal', cam: s6.cam, show: ['us', 'obs', 'bz'], s: '<p>Car parking sensors beep slowly when something is far, and faster as it gets close. Let’s build one: <b>HC-SR04</b> + <b>buzzer</b>. The closer the orange wall, the faster the beeping.</p>' },
    autoStep('Sensor wires', ['wGND', 'w5V', 'wuv', 'wug', 'wut', 'wue'], [], '<p>You wired the HC-SR04 in lesson 14, so these six wires connect themselves. Press <b>Next</b> and watch.</p>'),
    wireStep('The buzzer', ['wGNDb', 'w_bzs', 'w_bzg'], 'Plug in the 3 buzzer wires.', '<p>Buzzer + leg → <b>pin 8</b>, − leg → GND (bottom rail).</p>', { done: 'All wired.' }),
    { t: 'Get ready', run: true, cam: 'all', s: '<p>Pin names and the usual setup for the sensor.</p>', x: [['int trigPin = 9;', 'TRIG output pin.']] },
    { t: 'A function that measures', run: true, cam: 'part:us', s: '<p>Measuring takes eight lines. Put them in your <b>own function</b> called <b>readDistance()</b> that <b>returns</b> the distance. <code>int</code> in front means “it gives back a whole number”.</p><p>loop() will then just say <code>int cm = readDistance();</code>.</p>', x: [['int readDistance() {', 'A function that hands back an int.'], ['return duration / 58;', 'Send the answer (cm) back to whoever called us.']] },
    { t: 'Use it', run: true, cam: 'part:us', ok: 'serial', s: '<p>Call the function and print. Drag the wall and check the numbers in the Serial Monitor.</p>', x: [['int cm = readDistance();', 'Run the function and keep what it returns.']] },
    { t: 'Beep faster when closer', run: true, cam: 'part:us', ok: 'tone', goal: 'Run it and drag the wall close, then far.', done: 'A working parking sensor!', s: '<p>If closer than 100 cm, beep. The pause between beeps is <b>cm × 5</b> milliseconds: at 100 cm → 0.5 s, at 20 cm → 0.1 s. Smaller distance = faster beeps. Farther than 100 cm: silence.</p>', x: [['delay(cm * 5);', 'Wait longer when far, shorter when near.']] },
  ],
});

/* ============================================================ HARD */
A.push({
  id: 'reaction-game', level: 'hard', title: 'Reaction game', blurb: 'The LED lights at a random moment. How fast can you hit the button? The Arduino keeps score.', newParts: ['LED', 'Button'],
  wrap: 'millis() is your stopwatch. Random numbers + a stopwatch + a button = a game. Challenge a friend!',
  scene: H.scene({ cam: 'all' }, H.led('led1', 2, 9, 'green', '#3ddc97'), H.railsTop('led1'), H.button('btn', 12, 2), H.gndB('btn')),
  code: `
1-3| // Build first. Code starts in step 4.
4| void setup() {
4|   pinMode(9, OUTPUT);
4|   pinMode(2, INPUT_PULLUP);
4|   Serial.begin(9600);
4| }
4|
4| void loop() {
4|   Serial.println("Get ready...");
5|   delay(random(1500, 4000));
5|   digitalWrite(9, HIGH);
6|   unsigned long start = millis();
6|   while (digitalRead(2) == HIGH) {
6|   }
7|   unsigned long reaction = millis() - start;
7|   digitalWrite(9, LOW);
7|   Serial.print("Reaction: ");
7|   Serial.print(reaction);
7|   Serial.println(" ms");
8|   if (reaction < 300) {
8|     Serial.println("Lightning fast!");
8|   }
7|   delay(2000);
4| }
`,
  steps: [
    { t: 'The game', cam: 'all', show: ['btn'], s: '<p><b>Rules:</b> wait for the green LED. The moment it lights, hit the button as fast as you can. The Arduino measures your <b>reaction time</b> in milliseconds.</p><p>An average human takes <b>200–300 ms</b>.</p>' },
    { t: 'Build the LED', show: ['r_led1', 'led1'], wires: ['wGND', 'w_led1s', 'w_led1g'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the 3 LED wires.', s: '<p>The LED circuit on <b>pin 9</b>, as always.</p>' },
    wireStep('Build the button', ['wGNDb', 'w_btns', 'w_btng'], 'Plug in the 3 button wires.', '<p>Button on <b>pin 2</b>, GND via the bottom rail.</p>', { done: 'Hardware done.' }),
    { t: 'Set up and announce', run: true, cam: 'all', s: '<p>Normal setup. Each round starts by printing “Get ready…”.</p>', x: [['Serial.println("Get ready...");', 'Tell the player a round is starting.']] },
    { t: 'A random wait', run: true, cam: 'all', ok: 'high:9', goal: 'Run it: the LED lights after a random pause.', s: '<p>If the wait was always the same, you would learn it. <b>random(1500, 4000)</b> picks a different number each time, from 1500 up to (but not including) 4000.</p>', x: [['delay(random(1500, 4000));', 'Wait between 1.5 and 4 seconds.']] },
    { t: 'Start the stopwatch', run: true, cam: 'all', s: '<p><b>millis()</b> returns the number of milliseconds since the board started. Record it the instant the LED lights: that is the “start” time. Then <b>wait for the button</b> with a <b>while loop</b>: while the pin still reads HIGH (not pressed), do nothing.</p><div class="callout"><b>Empty braces?</b> Yes! <code>while (…) { }</code> just loops quickly until the condition turns false.</div>', x: [['unsigned long start = millis();', 'Save the time. unsigned long is a very big whole number.'], ['while (digitalRead(2) == HIGH) {', 'Keep waiting while the button is not pressed.']] },
    { t: 'Stop the stopwatch', run: true, cam: 'all', ok: 'text:ms', goal: 'Run it and press the button as soon as the LED lights.', done: 'You have a reaction time!', s: '<p>When the loop ends, the button was pressed. Reaction = <b>now − start</b>. Turn the LED off and print the result.</p>', x: [['unsigned long reaction = millis() - start;', 'Current time minus start time.']] },
    { t: 'Give a prize', run: true, cam: 'all', s: '<p>Praise the quick. <b>Extension ideas:</b> keep a best score in a variable; show an early-press penalty; add a buzzer sound when the LED lights.</p>', x: [['if (reaction < 300) {', 'Faster than 0.3 seconds?']] },
  ],
});

const s9 = {
  board: 'uno', bb: true, powered: true, cam: { t: [3, 0, -3], d: 33, az: 0, el: 52 },
  parts: [{ id: 'us', type: 'ultra', at: [-2, 0, -7.5], rot: 90, trig: 9, echo: 10, camD: 12 }, { id: 'obs', type: 'obstacle', at: [5, 0, -7.5], sensorX: -2, camD: 12 }, ...H.buzzer('bz', 10, 8).parts, ...H.button('btn', 3, 2).parts],
  wires: [
    { id: 'wGND', a: 'board:GNDt', b: 'bb:t-2', color: '#222', for: 'us' }, { id: 'w5V', a: 'board:5V', b: 'bb:t+2', color: '#e23', for: 'us' },
    { id: 'wuv', a: 'us.vcc', b: 'bb:t+5', color: '#e23', for: 'us' }, { id: 'wug', a: 'us.gnd', b: 'bb:t-5', color: '#222', for: 'us' },
    { id: 'wut', a: 'us.trig', b: 'board:9', color: '#ffd23f', for: 'us', lift: 1.4 }, { id: 'wue', a: 'us.echo', b: 'board:10', color: '#3ddc97', for: 'us', lift: 1.8 },
    ...H.gndB(['bz', 'btn']).wires, ...H.buzzer('bz', 10, 8).wires, ...H.button('btn', 3, 2).wires,
  ],
  env: { dist: 150 },
};
A.push({
  id: 'security-alarm', level: 'hard', title: 'Security alarm', blurb: 'An intruder detector with a siren that keeps wailing until you press the reset button.', newParts: ['HC-SR04', 'Buzzer', 'Button'],
  wrap: 'You used a state variable (alarm) to remember what happened. “Remembering” is what makes alarms different from simple sensors.',
  scene: s9,
  code: `
1-3| // Build first. Code starts in step 4.
4| int trigPin = 9;
4| int echoPin = 10;
4| bool alarm = false;
4|
4| void setup() {
4|   pinMode(trigPin, OUTPUT);
4|   pinMode(echoPin, INPUT);
4|   pinMode(2, INPUT_PULLUP);
4|   Serial.begin(9600);
4| }
4|
4| void loop() {
5|   int cm = readDistance();
6|   if (cm < 40) {
6|     alarm = true;
6|   }
7|   if (alarm) {
7|     tone(8, 1000);
7|     delay(150);
7|     tone(8, 600);
7|     delay(150);
7|   } else {
7|     noTone(8);
7|     delay(100);
7|   }
8|   if (digitalRead(2) == LOW) {
8|     alarm = false;
8|     noTone(8);
8|     Serial.println("Alarm reset");
8|   }
4| }
5|
5| int readDistance() {
5|   digitalWrite(trigPin, LOW);
5|   delayMicroseconds(2);
5|   digitalWrite(trigPin, HIGH);
5|   delayMicroseconds(10);
5|   digitalWrite(trigPin, LOW);
5|   long duration = pulseIn(echoPin, HIGH);
5|   return duration / 58;
5| }
`,
  steps: [
    { t: 'The goal', cam: s9.cam, show: ['us', 'obs', 'bz', 'btn'], s: '<p>An alarm that <b>remembers</b>. If anything comes within <b>40 cm</b> of the sensor, the siren starts — and <b>keeps going</b> even after the intruder leaves, until you press the <b>reset button</b>.</p><p>Key idea: a <b>state variable</b> (<code>alarm</code>) is the alarm’s memory.</p>' },
    autoStep('Distance sensor wires', ['wGND', 'w5V', 'wuv', 'wug', 'wut', 'wue'], [], '<p>These six wires are the same as the parking sensor. They connect themselves when you press <b>Next</b>.</p>'),
    wireStep('Siren and reset button', ['wGNDb', 'w_bzs', 'w_bzg', 'w_btns', 'w_btng'], 'Plug in all five wires (rail, buzzer ×2, button ×2).', '<p>The buzzer is on pin 8. The reset button is on <b>pin 2</b>. Both share the bottom GND rail.</p>', { done: 'All hardware is wired.' }),
    { t: 'The alarm’s memory', run: true, cam: 'all', s: '<p>A <b>bool</b> variable holds only <b>true</b> or <b>false</b>. <b>alarm</b> starts as false (“all quiet”).</p>', x: [['bool alarm = false;', 'A true/false memory cell: is the alarm ringing?']] },
    { t: 'Measure', run: true, cam: 'part:us', s: '<p>The same measuring function as the parking sensor: it returns the distance in cm.</p>', x: [['int cm = readDistance();', 'How far is the nearest thing?']] },
    { t: 'Trip the alarm', run: true, cam: 'part:us', ok: 'ran', s: '<p>If something is closer than 40 cm, set <b>alarm = true</b>. Note: we only ever <b>set</b> it to true here. Nothing in this code sets it back. That is how it “remembers”.</p>', x: [['if (cm < 40) {', 'Intruder within 40 cm?'], ['alarm = true;', 'Remember it.']] },
    { t: 'The siren', run: true, cam: 'all', ok: 'tone', goal: 'Run it and drag the wall to under 40 cm. Then drag it away again: the siren must keep going.', s: '<p>If alarm is true, alternate two notes for a wailing siren. Otherwise stay silent. Because <b>alarm</b> stays true, the siren does not stop when the wall moves away.</p>', x: [['if (alarm) {', 'Same as “if alarm is true”.'], ['tone(8, 1000);', 'High note.'], ['tone(8, 600);', 'Low note.']] },
    { t: 'Reset button', run: true, cam: 'all', ok: 'press:2', goal: 'Press the reset button after the siren starts.', done: 'Armed and reset. Alarm complete!', s: '<p>When the button is pressed (LOW) set <b>alarm = false</b> and silence the buzzer. The system is armed again.</p><p><b>Extension:</b> add a second button that disarms for good, or an LED that shows the armed state.</p>', x: [['alarm = false;', 'Forget the intruder: back to quiet.']] },
  ],
});

const s10 = H.scene({ board: 'esp32', cam: 'all', parts: [cloudPart(), { id: 'mug', type: 'mug', at: [14, 0, 10.5], cam: false }, { id: 'lamp', type: 'lamp', at: [2, 0, 10.5], cam: false }],
  dash: { fields: [{ k: 'temperature', label: 'Temperature', unit: '°C' }, { k: 'light', label: 'Light level', unit: '%' }], switch: { k: 'lamp', label: 'Room lamp' } } },
  H.tmp('tmp', 2, 34, 'esp32'), H.ldr('ldr', 8, 35), H.gndB(['tmp', 'ldr'], 'esp32'), H.v5B(['tmp', 'ldr'], 'esp32'), H.led('led1', 2, 4, 'yellow'), H.railsTop('led1', 'esp32'));
function cloudPart() { return { id: 'cloud', type: 'cloud', at: [0, 7.5, -8.5], cam: false }; }
A.push({
  id: 'smart-room', level: 'hard', title: 'Smart room monitor (IoT)', blurb: 'An ESP32 reports temperature and light to a dashboard, and lets you switch the room lamp remotely.', newParts: ['ESP32', 'TMP36', 'LDR', 'LED'],
  wrap: 'Sensors up, commands down: a genuine smart-home device. Everything you learned came together here.',
  scene: s10,
  code: `
1-3| // Build first. Code starts in step 4.
4| #include <WiFi.h>
4| #include <SparkCloud.h>
4|
4| const char* ssid = "HomeWiFi";
4| const char* password = "sparklab123";
4|
4| void setup() {
4|   Serial.begin(115200);
4|   pinMode(4, OUTPUT);
4|   WiFi.begin(ssid, password);
4|   while (WiFi.status() != WL_CONNECTED) {
4|     delay(500);
4|   }
4|   Serial.println("Online!");
4| }
4|
4| void loop() {
5|   int rawT = analogRead(34);
5|   float tempC = (rawT * 3.3 / 4095.0 - 0.5) * 100.0;
5|   Cloud.send("temperature", tempC);
6|   int rawL = analogRead(35);
6|   int lightPct = map(rawL, 0, 4095, 0, 100);
6|   Cloud.send("light", lightPct);
7|   int lamp = Cloud.get("lamp");
7|   digitalWrite(4, lamp);
8|   Serial.print("T=");
8|   Serial.print(tempC);
8|   Serial.print("  L=");
8|   Serial.println(lightPct);
8|   delay(2000);
4| }
`,
  steps: [
    { t: 'The goal', cam: 'all', show: ['cloud', 'tmp', 'ldr', 'mug', 'lamp'], s: '<p>Build a <b>smart room</b> device with three jobs:</p><ul><li>🌡 report the <b>temperature</b></li><li>💡 report the <b>brightness</b></li><li>🔌 let you <b>switch the lamp</b> from the dashboard</li></ul><p>This one is big, so we build the hardware in three batches, then add code one idea at a time. You have done every part before.</p>' },
    { t: 'Wire the sensors', wires: ['wGNDb', 'w5Vb', 'w_tmp5', 'w_tmps', 'w_tmpg', 'w_ldr5', 'w_ldrs', 'w_ldrg'], show: ['r_ldr'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in all eight wires (rails, TMP36, LDR).', s: '<p>Rails use <b>3.3 V</b> on the ESP32. TMP36 → <b>GPIO 34</b>. LDR divider → <b>GPIO 35</b>. Click each glowing end. This takes a minute, be patient!</p>', hint: 'You can also press Next: any wires you have not plugged in connect automatically.' },
    { t: 'Wire the lamp (LED)', show: ['r_led1', 'led1'], wires: ['wGND', 'w_led1s', 'w_led1g'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the 3 LED wires.', done: 'Hardware complete!', s: '<p>The LED on <b>GPIO 4</b> is the “room lamp”.</p>' },
    { t: 'Join the network', run: true, cam: 'board', ok: 'wifi', goal: 'Run it and wait for “Online!”.', s: '<p>The Wi-Fi + cloud connection code from lessons 17–19.</p>', x: [['pinMode(4, OUTPUT);', 'The lamp pin.']] },
    { t: 'Report the temperature', run: true, cam: 'all', ok: 'cloud', goal: 'Run it and watch the temperature appear on the dashboard.', s: '<p>The three-stage temperature maths squeezed onto one line, followed by <b>Cloud.send</b>.</p>', x: [['float tempC = (rawT * 3.3 / 4095.0 - 0.5) * 100.0;', 'Raw → volts → °C in one go.'], ['Cloud.send("temperature", tempC);', 'Publish it.']] },
    { t: 'Report the brightness', run: true, cam: 'all', ok: 'cloud', s: '<p>Read the LDR on GPIO 35, convert 0–4095 to a <b>percentage</b> with map(), and publish it under the label “light”.</p>', x: [['int lightPct = map(rawL, 0, 4095, 0, 100);', '0–4095 → 0–100%.'], ['Cloud.send("light", lightPct);', 'Publish the percentage.']] },
    { t: 'Remote lamp', run: true, cam: 'all', ok: 'toggle:4', goal: 'Run it and flip the <b>Room lamp</b> switch on the dashboard.', done: 'The lamp obeys the dashboard!', s: '<p>Sensors <b>up</b>, commands <b>down</b>. Fetch the “lamp” value and copy it onto the LED pin.</p>', x: [['int lamp = Cloud.get("lamp");', 'Ask the cloud for the switch state.'], ['digitalWrite(4, lamp);', 'Obey it.']] },
    { t: 'Debug output & finish', run: true, cam: 'all', ok: 'cloud,env', goal: 'Run it, click the mug and the desk lamp, and watch everything update.', done: 'A complete smart-room device!', s: '<p>A Serial printout helps you debug what the ESP32 is sending. Now <b>play</b>: heat the mug, darken the room, switch the lamp from the dashboard.</p><p><b>Extension ideas:</b> auto-switch the lamp when the room is dark (combine with lesson 12); add an alert when temperature passes 30 °C.</p>' },
  ],
});
})();
