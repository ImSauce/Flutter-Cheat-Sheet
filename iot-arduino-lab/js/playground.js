/* Playground: free-coding kits with all the parts already wired. */
(function () {
'use strict';
const { H } = window.SPARK;
const pinTable = rows => '<div class="pinmap">' + rows.map(r => '<b>' + r[0] + '</b><span>' + r[1] + '</span>').join('') + '</div>';
const exBtns = ex => ex.map((e, i) => '<button class="exbtn" data-ex="' + i + '">' + e.title + '<small>' + e.desc + '</small></button>').join('');
const guide = (title, blurb, pins, ex) => '<div class="step"><div class="kicker">Playground</div><h2>' + title + '</h2><div class="prose"><p>' + blurb + '</p></div><div class="explain"><h4>Pin map</h4>' + pinTable(pins) + '</div><div class="explain"><h4>Try an example</h4>' + exBtns(ex) + '</div><div class="callout tip"><b>Free play:</b> edit anything, press <b>▶ Upload &amp; Run</b> (or <kbd>Ctrl</kbd>+<kbd>Enter</kbd>). Type <code>pins</code> in the terminal to see what each pin is doing. Click, drag and press the parts in 3D!</div></div>';

const kitA = {
  name: '💡 Lights, button, buzzer, knob',
  scene: H.scene({ cam: 'all' }, H.led('ledR', 2, 9, 'red'), H.led('ledG', 8, 10, 'green', '#3ddc97'), H.railsTop(['ledR', 'ledG']), H.button('btn', 2, 2), H.buzzer('bz', 8, 8), H.pot('pot', 14, 'A0'), H.gndB(['btn', 'bz', 'pot']), H.v5B('pot')),
  pins: [['D9', 'Red LED'], ['D10', 'Green LED'], ['D2', 'Push button (use INPUT_PULLUP: pressed = LOW)'], ['D8', 'Buzzer (tone)'], ['A0', 'Potentiometer (0–1023)']],
  starter: 'void setup() {\n  pinMode(9, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(9, HIGH);\n  delay(500);\n  digitalWrite(9, LOW);\n  delay(500);\n}\n',
  examples: [
    { title: 'Alternate the two LEDs', desc: 'Red and green take turns', code: 'void setup() {\n  pinMode(9, OUTPUT);\n  pinMode(10, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(9, HIGH);\n  digitalWrite(10, LOW);\n  delay(400);\n  digitalWrite(9, LOW);\n  digitalWrite(10, HIGH);\n  delay(400);\n}\n' },
    { title: 'Button controls LED', desc: 'Hold the button to light the red LED', code: 'void setup() {\n  pinMode(9, OUTPUT);\n  pinMode(2, INPUT_PULLUP);\n}\n\nvoid loop() {\n  if (digitalRead(2) == LOW) {\n    digitalWrite(9, HIGH);\n  } else {\n    digitalWrite(9, LOW);\n  }\n}\n' },
    { title: 'Knob dimmer', desc: 'Turn the pot to dim the red LED', code: 'void setup() {\n  pinMode(9, OUTPUT);\n}\n\nvoid loop() {\n  int knob = analogRead(A0);\n  analogWrite(9, map(knob, 0, 1023, 0, 255));\n}\n' },
    { title: 'Knob piano', desc: 'The knob picks the pitch, the button plays it', code: 'void setup() {\n  pinMode(2, INPUT_PULLUP);\n}\n\nvoid loop() {\n  int pitch = map(analogRead(A0), 0, 1023, 200, 1200);\n  if (digitalRead(2) == LOW) {\n    tone(8, pitch);\n  } else {\n    noTone(8);\n  }\n}\n' },
  ],
};
const kitB = {
  name: '🌡 Sensors: light, temperature, distance',
  scene: H.scene({ cam: { t: [3, 0, -2], d: 36, az: 0, el: 52 }, env: { dist: 90 }, parts: [
    { id: 'lamp', type: 'lamp', at: [3, 0, 10], cam: false }, { id: 'mug', type: 'mug', at: [11, 0, 10.5], cam: false },
    { id: 'us', type: 'ultra', at: [-2, 0, -7.5], rot: 90, trig: 7, echo: 8, camD: 12 }, { id: 'obs', type: 'obstacle', at: [5, 0, -7.5], sensorX: -2 },
  ], wires: [
    { id: 'wuv', a: 'us.vcc', b: 'bb:t+5', color: '#e23', for: 'us' }, { id: 'wug', a: 'us.gnd', b: 'bb:t-5', color: '#222', for: 'us' },
    { id: 'wut', a: 'us.trig', b: 'board:7', color: '#ffd23f', for: 'us', lift: 1.4 }, { id: 'wue', a: 'us.echo', b: 'board:8', color: '#3ddc97', for: 'us', lift: 1.8 },
  ] }, H.led('led1', 2, 9, 'red'), H.rail5Top(['us']), H.railsTop(['led1', 'us']), H.ldr('ldr', 2, 'A1'), H.tmp('tmp', 12, 'A2'), H.gndB(['ldr', 'tmp']), H.v5B(['ldr', 'tmp'])),
  pins: [['D9', 'Red LED'], ['A1', 'Light sensor (LDR) — 0 dark … 1023 bright'], ['A2', 'TMP36 temperature (°C = (volts − 0.5) × 100)'], ['D7', 'Distance sensor TRIG'], ['D8', 'Distance sensor ECHO (distance cm = µs ÷ 58)']],
  starter: 'void setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  Serial.println(analogRead(A1));\n  delay(300);\n}\n',
  examples: [
    { title: 'Night light', desc: 'LED on when the room is dark', code: 'void setup() {\n  pinMode(9, OUTPUT);\n}\n\nvoid loop() {\n  if (analogRead(A1) < 300) {\n    digitalWrite(9, HIGH);\n  } else {\n    digitalWrite(9, LOW);\n  }\n  delay(100);\n}\n' },
    { title: 'Thermometer', desc: 'Prints °C every half second', code: 'void setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  int raw = analogRead(A2);\n  float volts = raw * 5.0 / 1024.0;\n  float tempC = (volts - 0.5) * 100.0;\n  Serial.print(tempC);\n  Serial.println(" C");\n  delay(500);\n}\n' },
    { title: 'Distance meter', desc: 'Prints how far the wall is', code: 'void setup() {\n  pinMode(7, OUTPUT);\n  pinMode(8, INPUT);\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  digitalWrite(7, LOW);\n  delayMicroseconds(2);\n  digitalWrite(7, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(7, LOW);\n  long us = pulseIn(8, HIGH);\n  Serial.print(us / 58);\n  Serial.println(" cm");\n  delay(250);\n}\n' },
  ],
};
const kitC = {
  name: '⚙ Motion & colour: servo, RGB LED',
  scene: H.scene({ cam: 'all', parts: [{ id: 'servo1', type: 'servo', at: [6, 0, -9.5], pin: 11, camD: 13 }], wires: [
    { id: 'wsg', a: 'servo1.gnd', b: 'bb:t-4', color: '#6b3a1e', for: 'servo1' }, { id: 'wsv', a: 'servo1.vcc', b: 'bb:t+4', color: '#e23', for: 'servo1' }, { id: 'wss', a: 'servo1.sig', b: 'board:11', color: '#ff9f43', for: 'servo1', lift: 2.4 },
  ] }, H.rgb('rgb', [3, 5, 6]), H.railsTop(['rgb', 'servo1']), H.rail5Top(['servo1'])),
  pins: [['D11', 'Servo signal (orange wire)'], ['D3', 'RGB red'], ['D5', 'RGB green'], ['D6', 'RGB blue']],
  starter: '#include <Servo.h>\n\nServo arm;\n\nvoid setup() {\n  arm.attach(11);\n}\n\nvoid loop() {\n  arm.write(30);\n  delay(800);\n  arm.write(150);\n  delay(800);\n}\n',
  examples: [
    { title: 'Servo sweep', desc: 'Swing back and forth', code: '#include <Servo.h>\n\nServo arm;\n\nvoid setup() {\n  arm.attach(11);\n}\n\nvoid loop() {\n  for (int a = 0; a <= 180; a++) {\n    arm.write(a);\n    delay(10);\n  }\n  for (int a = 180; a >= 0; a--) {\n    arm.write(a);\n    delay(10);\n  }\n}\n' },
    { title: 'Colour cycle', desc: 'Red → green → blue → white', code: 'void setup() {\n  pinMode(3, OUTPUT);\n  pinMode(5, OUTPUT);\n  pinMode(6, OUTPUT);\n}\n\nvoid color(int r, int g, int b) {\n  analogWrite(3, r);\n  analogWrite(5, g);\n  analogWrite(6, b);\n}\n\nvoid loop() {\n  color(255, 0, 0);\n  delay(600);\n  color(0, 255, 0);\n  delay(600);\n  color(0, 0, 255);\n  delay(600);\n  color(255, 255, 255);\n  delay(600);\n}\n' },
    { title: 'Servo + colour', desc: 'The LED colour follows the servo angle', code: '#include <Servo.h>\n\nServo arm;\n\nvoid setup() {\n  arm.attach(11);\n}\n\nvoid loop() {\n  for (int a = 0; a <= 180; a++) {\n    arm.write(a);\n    analogWrite(3, a);\n    analogWrite(6, 180 - a);\n    delay(15);\n  }\n  for (int a = 180; a >= 0; a--) {\n    arm.write(a);\n    analogWrite(3, a);\n    analogWrite(6, 180 - a);\n    delay(15);\n  }\n}\n' },
  ],
};
const kitD = {
  name: '☁ IoT: ESP32 + cloud dashboard',
  scene: H.scene({ board: 'esp32', cam: 'all', parts: [{ id: 'cloud', type: 'cloud', at: [0, 7.5, -8.5], cam: false }, { id: 'mug', type: 'mug', at: [9, 0, 10.5], cam: false }],
    dash: { fields: [{ k: 'temperature', label: 'Temperature', unit: '°C' }, { k: 'counter', label: 'Counter', unit: '' }], switch: { k: 'lamp', label: 'Lamp' } } },
    H.tmp('tmp', 6, 34, 'esp32'), H.gndB('tmp', 'esp32'), H.v5B('tmp', 'esp32'), H.led('led1', 2, 4, 'yellow'), H.railsTop('led1', 'esp32')),
  pins: [['GPIO 34', 'TMP36 temperature (0–4095, 3.3 V)'], ['GPIO 4', 'Yellow LED'], ['GPIO 2', 'Built-in blue LED'], ['Wi-Fi', 'Network “HomeWiFi”, password “sparklab123”'], ['Cloud', 'Cloud.send("temperature" | "counter", value) · Cloud.get("lamp")']],
  starter: '#include <WiFi.h>\n#include <SparkCloud.h>\n\nvoid setup() {\n  Serial.begin(115200);\n  WiFi.begin("HomeWiFi", "sparklab123");\n  while (WiFi.status() != WL_CONNECTED) {\n    delay(500);\n  }\n  Serial.println("Online!");\n}\n\nvoid loop() {\n}\n',
  examples: [
    { title: 'Send the temperature', desc: 'Click the mug to change it', code: '#include <WiFi.h>\n#include <SparkCloud.h>\n\nvoid setup() {\n  Serial.begin(115200);\n  WiFi.begin("HomeWiFi", "sparklab123");\n  while (WiFi.status() != WL_CONNECTED) {\n    delay(500);\n  }\n}\n\nvoid loop() {\n  int raw = analogRead(34);\n  float t = (raw * 3.3 / 4095.0 - 0.5) * 100.0;\n  Cloud.send("temperature", t);\n  delay(2000);\n}\n' },
    { title: 'Remote lamp', desc: 'The dashboard switch controls the yellow LED', code: '#include <WiFi.h>\n#include <SparkCloud.h>\n\nvoid setup() {\n  pinMode(4, OUTPUT);\n  WiFi.begin("HomeWiFi", "sparklab123");\n  while (WiFi.status() != WL_CONNECTED) {\n    delay(500);\n  }\n}\n\nvoid loop() {\n  digitalWrite(4, Cloud.get("lamp"));\n  delay(200);\n}\n' },
    { title: 'Counter', desc: 'Send a number that goes up every second', code: '#include <WiFi.h>\n#include <SparkCloud.h>\n\nint count = 0;\n\nvoid setup() {\n  WiFi.begin("HomeWiFi", "sparklab123");\n  while (WiFi.status() != WL_CONNECTED) {\n    delay(500);\n  }\n}\n\nvoid loop() {\n  count = count + 1;\n  Cloud.send("counter", count);\n  delay(1000);\n}\n' },
  ],
};
[kitA, kitB, kitC, kitD].forEach(k => { k.guide = guide(k.name, 'Everything below is already wired up. Pick a kit at the top of the code panel to switch hardware.', k.pins, k.examples); });

window.SPARK.playground = { id: 'play', title: 'Playground', free: true, kits: [kitA, kitB, kitC, kitD], scene: kitA.scene, steps: [{}], examples: kitA.examples, guide: kitA.guide, starter: kitA.starter };
})();
