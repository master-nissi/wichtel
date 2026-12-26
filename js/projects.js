// Alle Beispiele nutzen die Entitäten, die ESPHome aus den Gerätenamen
// "Wichtel Bewegung" und "Wichtel Solar" bildet.
const M = 'binary_sensor.wichtel_bewegung_bewegung';
export const BASE = `substitutions:
  pir_pin: GPIO27

esphome:
  name: wichtel-bewegung
  friendly_name: Wichtel Bewegung

esp32:
  board: esp32dev
  framework:
    type: esp-idf

logger:

api:
  encryption:
    key: "@@KEY"

ota:
  - platform: esphome
    password: "@@OTA"

wifi:
  ssid: !secret wifi_ssid
  password: !secret wifi_password

binary_sensor:
  - platform: gpio
    pin: \${pir_pin}
    name: Bewegung
    device_class: motion
    filters:
      - delayed_off: 5s
`;

const auto = s => s.replaceAll('@M', M);
export const PROJECTS = [
  { t: 'Display wacht auf', s: 'Kommst du rein, geht der Bildschirm an. Gehst du, wird er dunkel.', d: 'Leicht', n: 'Beide Geschenke', i: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M12 9v3M12 15h.01M7 3 5.5 1.500M17 3l1.5-1.500M12 2V.8"/>',
    p: 'Das schont die Hintergrundbeleuchtung und wirkt jedes Mal ein bisschen magisch. Nach zwei Minuten ohne Bewegung geht das Licht im Display wieder aus.',
    c: auto(`alias: Display wacht auf
triggers:
  - trigger: state
    entity_id: @M
    to: "on"
    id: da
  - trigger: state
    entity_id: @M
    to: "off"
    for: "00:02:00"
    id: weg
actions:
  - action: "light.turn_{{ 'on' if trigger.id == 'da' else 'off' }}"
    target:
      entity_id: light.wichtel_solar_display
mode: restart`) },
  { t: 'Nachtlicht im Flur', s: 'Nach Sonnenuntergang geht das Licht sanft an, wenn jemand vorbeikommt.', d: 'Leicht', n: 'Eine smarte Lampe', i: '<path d="M20 14.500A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.500z"/>',
    p: 'Mit 15 Prozent Helligkeit findest du den Weg, ohne ganz wach zu werden. Der Name der Lampe muss zu deiner passen.',
    c: auto(`alias: Nachtlicht im Flur
triggers:
  - trigger: state
    entity_id: @M
    to: "on"
conditions:
  - condition: state
    entity_id: sun.sun
    state: below_horizon
actions:
  - action: light.turn_on
    target:
      entity_id: light.flur
    data:
      brightness_pct: 15
      transition: 1
  - wait_for_trigger:
      - trigger: state
        entity_id: @M
        to: "off"
        for: "00:01:30"
  - action: light.turn_off
    target:
      entity_id: light.flur
    data:
      transition: 3
mode: restart`) },
  { t: 'Licht vergessen', s: 'Zehn Minuten niemand im Keller? Dann geht das Licht von allein aus.', d: 'Leicht', n: 'Smarte Lampe oder Schalter', i: '<path d="M9 18h6M10 21h4M8.5 15A6.5 6.5 0 1 1 15.5 15c-.6.5-1 1.200-1 2h-5c0-.8-.4-1.5-1-2z"/><path d="M4 4l16 16"/>',
    p: 'Passt auch für Abstellraum, Garage und Dachboden. Der Sensor sollte die Tür und den Arbeitsplatz sehen, sonst stehst du plötzlich im Dunkeln.',
    c: auto(`alias: Licht vergessen
triggers:
  - trigger: state
    entity_id: @M
    to: "off"
    for: "00:10:00"
conditions:
  - condition: state
    entity_id: light.keller
    state: "on"
actions:
  - action: light.turn_off
    target:
      entity_id: light.keller`) },
  { t: 'Guten Morgen', s: 'Die erste Bewegung am Morgen weckt Display und Kaffeemaschine.', d: 'Mittel', n: 'Display, smarte Steckdose', i: '<path d="M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10.500h2a2.5 2.5 0 0 1 0 5h-2M8 5.500V3M12 5.500V3"/>',
    p: 'Läuft einmal am Tag zwischen halb sechs und neun. Das Display wechselt auf Horizont und zeigt dir den Sonnenaufgang. Füll die Kaffeemaschine abends, damit sie nie leer heizt.',
    c: auto(`alias: Guten Morgen
triggers:
  - trigger: state
    entity_id: @M
    to: "on"
conditions:
  - condition: time
    after: "05:30:00"
    before: "09:00:00"
  - condition: template
    value_template: >
      {{ this.attributes.last_triggered is none or
         as_local(this.attributes.last_triggered).date() < now().date() }}
actions:
  - action: select.select_option
    target:
      entity_id: select.wichtel_solar_theme
    data:
      option: Horizont
  - action: switch.turn_on
    target:
      entity_id: switch.kaffeemaschine`) },
  { t: 'Sonne übrig', s: 'Akku voll, Sonne satt, und du läufst vorbei. Zeit für die Waschmaschine.', d: 'Mittel', n: 'Home Assistant App', i: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.5 12H5M19 12h2.500M5.3 5.3 7 7M17 17l1.7 1.700M5.3 18.7 7 17M17 7l1.7-1.7"/>',
    p: 'Die Nachricht kommt nur, wenn du wirklich im Haus unterwegs bist, und höchstens alle drei Stunden. Trag bei notify den Namen deines Handys ein.',
    c: auto(`alias: Sonne übrig
triggers:
  - trigger: state
    entity_id: @M
    to: "on"
conditions:
  - condition: numeric_state
    entity_id: sensor.@@DEVexport_power
    above: 2500
  - condition: numeric_state
    entity_id: sensor.@@DEVbattery_level
    above: 90
  - condition: template
    value_template: >
      {{ this.attributes.last_triggered is none or
         now() - this.attributes.last_triggered > timedelta(hours=3) }}
actions:
  - action: notify.mobile_app_dein_handy
    data:
      title: Sonne übrig
      message: >
        Gerade gehen {{ states('sensor.@@DEVexport_power') }} Watt ins Netz.
        Wäsche?`) },
  { t: 'Stille Wache', s: 'Niemand zu Hause, trotzdem Bewegung? Dein Handy weiß es zuerst.', d: 'Mittel', n: 'Home Assistant App', i: '<path d="M12 3l7.5 3v5.500c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.500V6z"/><path d="M12 8.500v4M12 15.500h.01"/>',
    p: 'zone.home zählt, wie viele Personen gerade daheim sind. Haustiere und warme Luft von der Heizung können den Sensor auch auslösen. Als Einbruchschutz reicht er nicht.',
    c: auto(`alias: Stille Wache
triggers:
  - trigger: state
    entity_id: @M
    to: "on"
conditions:
  - condition: numeric_state
    entity_id: zone.home
    below: 1
actions:
  - action: notify.mobile_app_dein_handy
    data:
      title: Bewegung zu Hause
      message: "Um {{ now().strftime('%H:%M') }} Uhr hat sich etwas bewegt."
  - delay: "00:05:00"
mode: single
max_exceeded: silent`) },
  { t: 'Nachtzähler', s: 'Wer schleicht da nachts zum Kühlschrank? Morgens kennst du die Zahl.', d: 'Mittel', n: 'Ein Zähler-Helfer', i: '<path d="M7 12.500c-1.7 0-3 1.7-3 3.800S5.3 20 7.5 20c1.7 0 2.7-1 4.5-1s2.800 1 4.5 1c2.200 0 3.5-1.600 3.5-3.700s-1.3-3.800-3-3.800"/><circle cx="8.5" cy="6.5" r="2"/><circle cx="15.5" cy="6.5" r="2"/><path d="M9 14.500a3 3 0 0 1 6 0"/>',
    p: 'Leg vorher unter Einstellungen, Geräte & Dienste, Helfer einen Zähler mit dem Namen Nachtbesuch an. Funktioniert auch mit Katze.',
    c: auto(`alias: Nachtzähler
triggers:
  - trigger: state
    entity_id: @M
    to: "on"
    id: besuch
  - trigger: time
    at: "07:00:00"
    id: morgens
actions:
  - choose:
      - conditions:
          - condition: trigger
            id: besuch
          - condition: time
            after: "23:00:00"
            before: "05:00:00"
        sequence:
          - action: counter.increment
            target:
              entity_id: counter.nachtbesuch
      - conditions:
          - condition: trigger
            id: morgens
        sequence:
          - action: notify.mobile_app_dein_handy
            data:
              message: "Nachtbesuche: {{ states('counter.nachtbesuch') }}"
          - action: counter.reset
            target:
              entity_id: counter.nachtbesuch
mode: queued`) },
  { t: 'Bluetooth-Verstärker', s: 'Der ESP32 meldet Bewegung und fängt nebenbei Bluetooth-Geräte ein.', d: 'Leicht', n: 'Nichts weiter', kind: 'esp', i: '<path d="M7 7.500l10 9L12 21V3l5 4.5-10 9"/>',
    p: 'Häng diese Zeilen unten an deine Sensor-Datei und installiere sie neu. Home Assistant hört dann auch dort Thermometer und andere Bluetooth-Sensoren, wo der Server zu weit weg steht.',
    c: `esp32_ble_tracker:
  scan_parameters:
    active: true

bluetooth_proxy:
  active: true` },
  { t: 'Heizung macht Pause', s: 'Zwei Stunden keiner im Raum, dann senkt das Thermostat ab.', d: 'Mittel', n: 'Smartes Thermostat', i: '<path d="M10 13.500V5a2 2 0 1 1 4 0v8.500a4.5 4.5 0 1 1-4 0z"/><path d="M12 9v8"/>',
    p: 'Gut für Büro und Hobbyraum. Kommst du zurück, stellt sich die Wunschtemperatur wieder ein. Wer lange stillsitzt, ist für den Sensor unsichtbar, darum die zwei Stunden.',
    c: auto(`alias: Heizung macht Pause
triggers:
  - trigger: state
    entity_id: @M
    to: "off"
    for: "02:00:00"
    id: leer
  - trigger: state
    entity_id: @M
    to: "on"
    id: da
actions:
  - action: climate.set_temperature
    target:
      entity_id: climate.buero
    data:
      temperature: "{{ 17 if trigger.id == 'leer' else 21 }}"
mode: restart`) },
  { t: 'Wichtel-Alarm', s: 'Läuft jemand vorbei, springt der Wichtel aufs Display und die LED blinkt.', d: 'Leicht', n: 'Beide Geschenke', i: '<path d="M5 15 12 3l7 12M4 15h16v2.500H4zM8 17.500c0 5 8 5 8 0"/>',
    p: 'Komplett sinnlos und deshalb Pflicht. Nach 15 Sekunden kommt dein gewähltes Theme zurück.',
    c: auto(`alias: Wichtel-Alarm
triggers:
  - trigger: state
    entity_id: @M
    to: "on"
conditions:
  - condition: not
    conditions:
      - condition: state
        entity_id: select.wichtel_solar_theme
        state: Wichtel
actions:
  - variables:
      vorher: "{{ states('select.wichtel_solar_theme') }}"
  - action: select.select_option
    target:
      entity_id: select.wichtel_solar_theme
    data:
      option: Wichtel
  - repeat:
      count: 5
      sequence:
        - action: light.turn_on
          target:
            entity_id: light.wichtel_solar_led
          data:
            rgb_color: "{{ [255, 0, 0] if repeat.index % 2 else [0, 255, 0] }}"
        - delay: "00:00:01"
  - action: light.turn_off
    target:
      entity_id: light.wichtel_solar_led
  - delay: "00:00:10"
  - action: select.select_option
    target:
      entity_id: select.wichtel_solar_theme
    data:
      option: "{{ vorher }}"
mode: single
max_exceeded: silent`) },
];
