/* Lessons 17–19: the Internet of Things with a (simulated) ESP32. */
(function () {
'use strict';
const { H } = window.SPARK, L = window.SPARK.lessons, lb = H.lb, q = H.q;
const cloudPart = { id: 'cloud', type: 'cloud', at: [0, 7.5, -8.5], cam: false };

/* ================================================================ 17 */
L.push({
  id: 'wifi', module: 'm5', level: 'hard', title: 'What is IoT? Connect to Wi-Fi',
  blurb: 'Swap the Arduino for an ESP32 (it has Wi-Fi built in) and get your first device online.',
  newParts: ['ESP32 board', 'The cloud'], newCmds: ['#include <WiFi.h>', 'WiFi.begin()', 'while loop'],
  wrap: 'Your board is on the network. It has an IP address — it is officially an Internet of Things device.',
  next: 'Next you will send live sensor data to a cloud dashboard.',
  scene: { board: 'esp32', bb: false, cable: true, powered: true, parts: [cloudPart], cam: { t: [0, 2, -3.5], d: 25, az: 0, el: 38 } },
  code: `
3| #include <WiFi.h>
3|
3| const char* ssid = "HomeWiFi";
3| const char* password = "sparklab123";
3|
3| void setup() {
4|   Serial.begin(115200);
4|   Serial.println("Connecting to Wi-Fi...");
4|   WiFi.begin(ssid, password);
5|   while (WiFi.status() != WL_CONNECTED) {
5|     delay(500);
5|     Serial.print(".");
5|   }
6|   Serial.println("");
6|   Serial.println("Connected!");
6|   Serial.print("My IP address: ");
6|   Serial.println(WiFi.localIP());
3| }
3|
3| void loop() {
3| }
`,
  steps: [
    { t: 'What is the Internet of Things?', cam: { t: [0, 2, -3.5], d: 25, az: 0, el: 38 }, ok: 'explore', explore: [{ id: 'cloud', name: 'The cloud' }], goal: 'Click the cloud.',
      s: '<p><b>IoT</b> = the <b>Internet of Things</b>: ordinary objects that are connected to the internet. A smart light bulb you control from your phone. A thermostat that learns your habits. A plant sensor that sends “I’m thirsty!” to your phone.</p><p>Every IoT device does three things:</p><ul><li>📡 <b>Senses</b> something (temperature, light, a button)</li><li>🌐 <b>Connects</b> to the internet</li><li>⚙ <b>Acts</b> (turns on a light, sends an alert)</li></ul><p>You already know the sensing and acting. This module adds the <b>connecting</b>.</p>' },
    { t: 'Meet the ESP32', cam: 'board', ok: 'explore', explore: [{ id: 'ant', name: 'Wi-Fi antenna' }, { id: 'chipE', name: 'The brain' }], goal: 'Click both glowing dots.',
      labels: [lb('ant', 'board:antenna', 'Wi-Fi antenna', 'The zig-zag pattern on the edge of the board is the <b>antenna</b>. It sends and receives Wi-Fi radio waves.'), lb('chipE', 'board:chip', 'Wi-Fi module', 'The silver metal can holds the processor <b>and</b> the Wi-Fi radio. Much faster than an Arduino Uno: 240 MHz, two cores.', 'It also has Bluetooth!')],
      s: '<p>An Arduino Uno has no Wi-Fi. So for IoT we switch to an <b>ESP32</b> board. You program it with the <b>same Arduino language</b>, the same <code>setup()</code> and <code>loop()</code>, the same <code>digitalWrite</code>.</p><p>Differences to know:</p><ul><li>It works at <b>3.3 V</b> (not 5 V).</li><li>Pins are called by their <b>GPIO number</b> (2, 4, 34…). No “A0”.</li><li>The built-in LED is on <b>GPIO 2</b> (blue).</li><li>Analog readings go <b>0–4095</b> (more precise).</li></ul>' },
    { t: 'Wi-Fi login details', run: true, cam: 'board',
      s: '<p>To join a network the ESP32 needs the <b>network name (SSID)</b> and the <b>password</b>. We keep them in two variables of type <b>const char*</b> — that is how Arduino stores text.</p><p>Our pretend home network is called <b>HomeWiFi</b> with the password <b>sparklab123</b>.</p><p>First line: <b>#include &lt;WiFi.h&gt;</b>. This loads the Wi-Fi library — just like the Servo one.</p>',
      x: [['#include <WiFi.h>', 'Load the Wi-Fi library.'], ['const char* ssid = "HomeWiFi";', 'A piece of text holding the network name.'], ['const char* password = "sparklab123";', 'The password. (Never share your real one in public code!)']] },
    { t: 'Start connecting', run: true, cam: 'board', ok: 'ran',
      s: '<p><b>WiFi.begin(ssid, password)</b> tells the ESP32 to start joining the network. It takes a couple of seconds, but the code does not wait — it moves on to the next line immediately.</p><p>Also note: <b>Serial.begin(115200)</b>. The ESP32 talks faster than an Uno (115200).</p>',
      x: [['Serial.begin(115200);', 'The ESP32 prefers a faster serial speed.'], ['WiFi.begin(ssid, password);', 'Start joining the network.']] },
    { t: 'Wait until connected', run: true, cam: 'board', ok: 'wifi', goal: 'Run it and watch the dots appear while it connects.', done: 'Connected! See the green radio waves?',
      s: '<p>We need to wait until it is done. A <b>while loop</b> repeats <b>as long as</b> its condition is true.</p><p><b>WiFi.status()</b> tells us the current state. <code>!=</code> means “is <b>not</b> equal to”. So the loop says: “<b>while</b> we are <b>not</b> connected, wait half a second and print a dot”.</p><p>When the connection succeeds, the condition becomes false and the loop ends.</p>',
      x: [['while (WiFi.status() != WL_CONNECTED) {', 'Keep looping while we are NOT connected yet.'], ['Serial.print(".");', 'Print a dot each time, as a progress bar.']] },
    { t: 'What is your address?', run: true, cam: 'board', ok: 'text:IP', goal: 'Run it and read your IP address in the Serial Monitor.',
      s: '<p>On a network every device has an <b>IP address</b>, like a house number, so others can find it. The router gave the ESP32 one automatically.</p>',
      x: [['Serial.println(WiFi.localIP());', 'Print the ESP32’s address, for example 192.168.1.42.']] },
    { t: 'Break it on purpose', run: true, cam: 'board',
      s: '<p>Debugging time. Change the password to something wrong (for example <code>"wrong"</code>), then press Run. Watch the dots… and read the <b>Terminal</b> tab.</p><p>The Terminal explains what went wrong. Real boards print similar messages. Put the password back (↺ Reset code) when you are done.</p><div class="callout tip"><b>Tip:</b> Wi-Fi problems are the #1 IoT headache. Always check name and password first.</div>' },
  ],
  quiz: [
    q('What does IoT stand for?', ['Internet of Things', 'Input or Transfer', 'Instruments of Tech'], 0, 'Everyday objects connected to the internet.'),
    q('Which three things does an IoT device do?', ['Sense, connect, act', 'Print, copy, paste', 'Build, test, sell'], 0, 'Sense the world, connect online, take action.'),
    q('What does the while loop do while connecting?', ['Repeats as long as we are NOT connected', 'Runs exactly once', 'Reboots the board'], 0, 'while (condition) repeats as long as the condition is true.'),
  ],
});

/* ================================================================ 18 */
const t18 = H.scene({ board: 'esp32', cam: 'all', parts: [cloudPart, { id: 'mug', type: 'mug', at: [9, 0, 10.5], cam: false }], dash: { fields: [{ k: 'temperature', label: 'Temperature', unit: '°C' }] } },
  H.tmp('tmp', 6, 34, 'esp32'), H.gndB('tmp', 'esp32'), H.v5B('tmp', 'esp32'));
L.push({
  id: 'cloud-send', module: 'm5', level: 'hard', title: 'Send sensor data to the cloud',
  blurb: 'Read a temperature sensor on the ESP32 and publish it to a live online dashboard every two seconds.',
  newParts: ['TMP36 on ESP32'], newCmds: ['Cloud.send()', '#include <SparkCloud.h>'],
  wrap: 'Your sensor is now a connected thing: its data appears anywhere in the world. This is how smart-home dashboards work.',
  next: 'Next: send commands the other way and control a lamp remotely.',
  scene: t18,
  code: `
4| #include <WiFi.h>
4| #include <SparkCloud.h>
4|
4| const char* ssid = "HomeWiFi";
4| const char* password = "sparklab123";
4|
4| void setup() {
4|   Serial.begin(115200);
4|   WiFi.begin(ssid, password);
4|   while (WiFi.status() != WL_CONNECTED) {
4|     delay(500);
4|   }
4|   Serial.println("Online!");
4| }
4|
4| void loop() {
5|   int raw = analogRead(34);
5|   float voltage = raw * 3.3 / 4095.0;
5|   float tempC = (voltage - 0.5) * 100.0;
6|   Cloud.send("temperature", tempC);
6|   Serial.println(tempC);
6|   delay(2000);
4| }
`,
  steps: [
    { t: 'The plan', cam: 'all', show: ['cloud'],
      s: '<p>You will build a <b>remote thermometer</b>:</p><p>🌡 TMP36 → <b>ESP32</b> → 📶 Wi-Fi → ☁ <b>cloud</b> → 📱 a <b>dashboard</b> on any screen.</p><p>The dashboard (top-left of the 3D view) is already waiting for data. It is a make-believe service called <b>SparkCloud</b>. Real ones work the same way: Adafruit IO, ThingSpeak, Blynk, MQTT servers.</p>' },
    { t: 'Wires 1 & 2: rails', show: ['tmp', 'mug'], wires: ['wGNDb', 'w5Vb'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in both rail wires.',
      s: '<p>The ESP32 works at <b>3.3 V</b>, so the red rail gets <b>3V3</b> (not 5V). The TMP36 happily runs on 3.3 V.</p>' },
    { t: 'Wires 3–5: the sensor', wires: ['w_tmp5', 'w_tmps', 'w_tmpg'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in the three wires.', done: 'Sensor connected to GPIO 34.',
      s: '<p>Left leg → <b>3.3 V</b> rail. Middle → <b>GPIO 34</b> (an analog-capable pin). Right → <b>GND</b>.</p><p>Click the mug whenever you want a different temperature.</p>' },
    { t: 'Connect to Wi-Fi (recap)', run: true, cam: 'board', ok: 'wifi', goal: 'Run it and wait for “Online!”',
      s: '<p>This is the code you wrote in the last lesson, plus one new line: <b>#include &lt;SparkCloud.h&gt;</b> — the library for our make-believe cloud service.</p>',
      x: [['#include <SparkCloud.h>', 'Load the cloud library.'], ['Serial.println("Online!");', 'We print a message when the connection works.']] },
    { t: 'Read the temperature', run: true, cam: 'all', ok: 'text:Online',
      s: '<p>The same three-stage maths as before, with <b>two changes for the ESP32</b>:</p><ul><li>Readings go up to <b>4095</b> (not 1023).</li><li>The reference voltage is <b>3.3 V</b> (not 5 V).</li></ul>',
      x: [['int raw = analogRead(34);', 'Read GPIO 34: 0–4095.'], ['float voltage = raw * 3.3 / 4095.0;', 'Scale to volts for a 3.3 V board.']] },
    { t: 'Send it to the cloud', run: true, cam: 'all', ok: 'cloud', goal: 'Run it and watch the data fly to the cloud, then appear on the dashboard.', done: 'Live data! Look at the dashboard.',
      s: '<p><b>Cloud.send("name", value)</b> publishes a number under a label. The dashboard picks up anything labelled <b>temperature</b>. Every 2 seconds we send a fresh reading.</p><p>Don’t send too fast: cloud services limit how often you can publish.</p>',
      x: [['Cloud.send("temperature", tempC);', 'Publish tempC with the label “temperature”.'], ['delay(2000);', 'Wait 2 seconds before the next reading.']] },
    { t: 'Watch it live', run: true, cam: 'all', ok: 'cloud,env', goal: 'Click the mug to change the temperature and watch the dashboard graph.',
      s: '<p>Click the <b>mug</b> (hot / cold / normal). Within two seconds the dashboard graph follows.</p><p>Imagine the sensor in a greenhouse across town, and the dashboard on your phone. <b>Same code</b>, just different places.</p>' },
  ],
  quiz: [
    q('Why did we change 1023 to 4095?', ['The ESP32’s analog reader has more steps (12-bit)', 'To make it hotter', 'No reason'], 0, 'ESP32 ADC is 12-bit: 0–4095.'),
    q('What does Cloud.send("temperature", 21.5) do?', ['Publishes 21.5 under the label “temperature”', 'Reads the temperature', 'Switches on a heater'], 0, 'Labels let dashboards find the right data.'),
    q('Why do we wait 2 seconds between sends?', ['Services limit how often you can publish', 'The sensor needs a rest', 'To save the Wi-Fi password'], 0, 'Rate limits and battery life.'),
  ],
});

/* ================================================================ 19 */
const t19 = H.scene({ board: 'esp32', cam: 'all', parts: [cloudPart], dash: { fields: [], switch: { k: 'lamp', label: 'Lamp' } } },
  H.led('led1', 2, 4, 'yellow'), H.railsTop('led1', 'esp32'));
L.push({
  id: 'remote-lamp', module: 'm5', level: 'hard', title: 'Control a lamp from anywhere',
  blurb: 'The other direction: press a switch on the dashboard and an LED on your ESP32 turns on.',
  newParts: [], newCmds: ['Cloud.get()'],
  wrap: 'Data travels both ways. Sensors push data up to the cloud; switches pull commands down. That is a smart home.',
  next: 'Now go build! Open the Activities for projects like a smart room monitor.',
  scene: t19,
  code: `
3| #include <WiFi.h>
3| #include <SparkCloud.h>
3|
3| const char* ssid = "HomeWiFi";
3| const char* password = "sparklab123";
3|
3| void setup() {
4|   pinMode(4, OUTPUT);
3|   Serial.begin(115200);
3|   WiFi.begin(ssid, password);
3|   while (WiFi.status() != WL_CONNECTED) {
3|     delay(500);
3|   }
3|   Serial.println("Online!");
3| }
3|
3| void loop() {
5|   int lamp = Cloud.get("lamp");
6|   digitalWrite(4, lamp);
6|   delay(200);
3| }
`,
  steps: [
    { t: 'The plan', cam: 'all', show: ['cloud'],
      s: '<p>Last time data went <b>up</b> to the cloud. Now it goes <b>down</b>. The dashboard (top-left) has a <b>Lamp switch</b>. When you flip it, the cloud remembers the value. Your ESP32 <b>asks the cloud</b> for the value and copies it onto an LED.</p><p>This is a remote control that works from anywhere in the world.</p>' },
    { t: 'Build the LED circuit', show: ['r_led1', 'led1'], wires: ['wGND', 'w_led1s', 'w_led1g'], click: true, cam: 'all', ok: 'wire', goal: 'Plug in all 3 wires.', done: 'LED on GPIO 4 ready.',
      s: '<p>You know this one. This time the LED is wired to <b>GPIO 4</b> on the ESP32. Click each glowing end.</p>' },
    { t: 'Connect to Wi-Fi', run: true, cam: 'all', ok: 'wifi', goal: 'Run it and wait for “Online!”.',
      s: '<p>The same Wi-Fi boilerplate as before. Notice the dashboard says <b>online</b> when the ESP32 is connected.</p>',
      x: [['#include <SparkCloud.h>', 'The cloud library.']] },
    { t: 'Prepare the LED pin', run: true, cam: 'all',
      s: '<p>As always: tell the pin it is an OUTPUT.</p>',
      x: [['pinMode(4, OUTPUT);', 'GPIO 4 drives the LED.']] },
    { t: 'Ask the cloud', run: true, cam: 'all', ok: 'ran',
      s: '<p><b>Cloud.get("lamp")</b> asks the cloud for the latest value labelled “lamp”. The dashboard switch sets it to <b>1</b> (on) or <b>0</b> (off). We keep the answer in a variable.</p>',
      x: [['int lamp = Cloud.get("lamp");', 'Fetch the value: 1 or 0.']] },
    { t: 'Obey it', run: true, cam: 'all', ok: 'toggle:4', goal: 'Run it, then flip the <b>Lamp switch</b> on the dashboard.', done: 'You switched a real circuit from a dashboard!',
      s: '<p>digitalWrite accepts 1 as HIGH and 0 as LOW, so we can write the variable straight to the pin. 5 times a second the ESP32 checks for a new instruction.</p>',
      x: [['digitalWrite(4, lamp);', 'Copy the cloud value onto the LED pin.']],
      hint: 'The switch is in the dashboard card in the top-left corner of the 3D view. Make sure the code is running first!' },
    { t: 'What next?', cam: 'all',
      s: '<p>You have the three IoT building blocks:</p><p>📡 <b>Sensor → cloud</b> (last lesson)<br>☁ <b>Cloud → actuator</b> (this lesson)<br>🔁 <b>Both together</b> = a smart device.</p><p>Head to the <b>Activities</b> and build the <b>Smart Room Monitor</b>, which does all of it at once.</p><div class="callout"><b>For real hardware:</b> services such as Adafruit IO, Blynk and MQTT brokers work like SparkCloud. Same ideas, similar function calls.</div>' },
  ],
  quiz: [
    q('What does Cloud.get("lamp") return when the dashboard switch is ON?', ['1', '0', 'The word on'], 0, 'On = 1, off = 0.'),
    q('Why do we check the cloud inside loop()?', ['So the lamp follows new switch changes quickly', 'Because setup() cannot read data', 'To save power'], 0, 'loop() repeats, so we keep asking for updates.'),
    q('Which direction is “Cloud.send”?', ['Device → cloud', 'Cloud → device', 'Neither'], 0, 'send publishes; get downloads.'),
  ],
});
})();
