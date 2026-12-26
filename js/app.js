import { THEMES, load, values, draw } from './engine.js';
import { PROJECTS, RFID, BASE, READER } from './projects.js?v=4';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mem = { get: k => { try { return JSON.parse(localStorage.getItem('wichtel.' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('wichtel.' + k, JSON.stringify(v)); } catch { /* privat */ } } };
const S = { theme: 0, h: 11, play: !calm, cloud: false, open: -1 };

/* ---------- PC- oder Smartphone-Ansicht ---------- */
// Am PC läuft die Handy-Ansicht in einem Rahmen, am Handy wird die Seite so breit wie am PC gerechnet.
let phone = null;
const root = document.documentElement, handy = matchMedia('(pointer:coarse)').matches && Math.min(window.screen.width, window.screen.height) < 800;
const mark = d => $$('#devsw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === d));
const fit = () => { if (phone) phone.parentNode.style.transform = `translate(-50%,-50%) scale(${Math.min(1, (innerHeight - 88) / 872, (innerWidth - 24) / 418)})`; };
root.classList.toggle('framed', self !== top);
mark(handy ? 'phone' : 'pc');
$('#devsw').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.getAttribute('aria-pressed') === 'true') return;
  const d = b.dataset.d; mark(d);
  if (handy) { $('meta[name=viewport]').content = d === 'pc' ? 'width=1280' : 'width=device-width,initial-scale=1,viewport-fit=cover'; return; }
  if (d === 'pc') { location.hash = phone.contentWindow.location.hash; location.reload(); return; }
  const w = document.createElement('div'); w.className = 'phone';
  w.innerHTML = '<div><iframe title="Smartphone-Ansicht"></iframe></div>';
  phone = $('iframe', w); phone.src = location.pathname + '?ansicht=smartphone' + location.hash;
  document.body.append(w); root.classList.add('asphone'); fit();
  phone.addEventListener('load', () => { const f = phone.contentWindow; f.addEventListener('hashchange', () => { if (f.location.hash) { history.replaceState(null, '', f.location.hash); route(true); } }); });
});
// Im Handyrahmen steuert der Header die Seite im Rahmen
$('.bar').addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a || !phone) return;
  e.preventDefault(); e.stopPropagation(); const f = phone.contentWindow; f.location.hash = ''; f.location.hash = a.getAttribute('href');
}, true);
addEventListener('resize', fit);

/* ---------- Reiter ---------- */
function route(first) {
  const id = location.hash.slice(1) || 'display';
  const el = document.getElementById(id), v = id === 'projekte' || el?.closest('#v-projekte') ? 'projekte' : 'display';
  $$('[data-view]').forEach(m => m.hidden = m.dataset.view !== v);
  $$('.tabs a').forEach(a => a.dataset.tab === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('.tabs').classList.toggle('two', v === 'projekte');
  if (id === v) { if (!first) scrollTo({ top: 0, behavior: 'instant' }); } else el?.scrollIntoView({ behavior: 'instant' });
}
addEventListener('hashchange', () => route());
$$('a[href="#display"],a[href="#projekte"]').forEach(a => a.addEventListener('click', () => { if (a.getAttribute('href') === location.hash) scrollTo({ top: 0 }); }));
route(true);

const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
$$('.rv').forEach(e => io.observe(e));

/* ---------- Codeblöcke ---------- */
const codes = {}, esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function code(id, text, file) {
  const box = $(`[data-code="${id}"]`);
  codes[id] = text;
  if (!box.firstChild) {
    box.innerHTML = `<div class="acts">${file ? '<button type="button" data-a="dl">Laden</button>' : ''}<button type="button" data-a="cp">Kopieren</button></div><pre tabindex="0"></pre>`;
    box.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'dl') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([codes[id]], { type: 'text/yaml' })); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3); return; }
      let ok = true;
      try { await navigator.clipboard.writeText(codes[id]); } catch { ok = false; getSelection().selectAllChildren($('pre', box)); }
      b.textContent = ok ? 'Kopiert' : 'Markiert, jetzt Strg+C'; setTimeout(() => b.textContent = 'Kopieren', 1800);
    });
  }
  $('pre', box).innerHTML = esc(text).replace(/^(\s*(?:- )?)([\w-]+)(?=:)/gm, '$1<b>$2</b>').replace(/(^|\s)(#.*)$/gm, '$1<u>$2</u>');
}
const rand = n => crypto.getRandomValues(new Uint8Array(n));
const b64 = a => btoa(String.fromCharCode(...a)), hex = a => [...a].map(x => x.toString(16).padStart(2, '0')).join('');
let keys = mem.get('keys');
if (!keys) mem.set('keys', keys = { a: b64(rand(32)), ao: hex(rand(12)), b: b64(rand(32)), bo: hex(rand(12)) });

/* ---------- Konfigurator ---------- */
const ENTS = [
  ['sensor_pv', 'Solarleistung', 'total_pv_input_power', 'total_dc_power'], ['sensor_netz', 'Netzleistung', 'meter_active_power', 'meter_active_power'],
  ['sensor_haus', 'Hausverbrauch', 'load_power', 'load_power'], ['sensor_akku', 'Akku-Ladestand', 'battery_level', 'battery_level'],
  ['sensor_akku_leistung', 'Akkuleistung', 'battery_power', 'battery_power'], ['sensor_ertrag', 'Tagesertrag', 'daily_pv_generation', 'daily_pv_generation'],
];
const HINT = { neu: 'Die Integration aus Schritt 1, installiert über den Marketplace.', yaml: 'Das ältere modbus_sungrow.yaml, bei dem die Entitäten keinen Gerätenamen tragen.', own: 'Trag unten deine eigenen Entitäten ein. Leere Felder sind erlaubt, nur Solar und Netz müssen sein.' };
const cfg = $('#cfg'), sel = $('#ctheme');
sel.innerHTML = THEMES.map(([n], i) => `<option value="${i}">${n}</option>`).join('');
$('#ents').innerHTML = ENTS.map(([k, n]) => `<label>${n}<input type="text" id="${k}" spellcheck="false" autocapitalize="off" autocomplete="off"></label>`).join('');
const slug = s => s.trim().toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').replace(/^sensor\./, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const prefix = () => cfg.src.value === 'neu' && slug($('#dev').value) ? slug($('#dev').value) + '_' : '';
function fillEnts() {
  const m = cfg.src.value; if (m === 'own') return;
  ENTS.forEach(([k, , a, b]) => $('#' + k).value = 'sensor.' + (m === 'neu' ? prefix() + a : b));
}
function build() {
  const m = cfg.src.value, board = cfg.board.value;
  $('#srchint').textContent = HINT[m]; $('#fdev').hidden = m !== 'neu'; $('#devx').textContent = slug($('#dev').value) || 'sh10rt';
  const ents = ENTS.map(([k]) => [k, $('#' + k).value.trim()]).filter(e => /^[a-z_]+\.[a-z0-9_]+$/.test(e[1]));
  code('yaml', `# Wichtel Solar-Display, gebaut auf wichtel.jankia.de
substitutions:
  theme: ${THEMES[S.theme][0]}
  cyd_model: ${board}
  rotation: "${(board.endsWith('9342') ? 0 : 90) + ($('#flip').checked ? 180 : 0)}"
  peak: "14725"
${ents.map(([k, v]) => `  ${k}: ${v}`).join('\n')}
  faktor: "${$('#kw').checked ? 1000 : 1}"
  netz_vorzeichen: "${$('#ninv').checked ? -1 : 1}"
  akku_vorzeichen: "${$('#ainv').checked ? -1 : 1}"

packages:
  wichtel: github://master-nissi/wichtel/esphome/solar-cyd.yaml@main

esphome:
  name: wichtel-solar
  friendly_name: Wichtel Solar

api:
  encryption:
    key: "${keys.a}"

ota:
  - platform: esphome
    password: "${keys.ao}"

wifi:
  ssid: !secret wifi_ssid
  password: !secret wifi_password
`, 'wichtel-solar.yaml');
}
cfg.addEventListener('input', e => {
  if (e.target === sel) return pick(+sel.value);
  if (e.target.name === 'src') { $('#ainv').checked = cfg.src.value !== 'own'; if (cfg.src.value === 'own') $('details', cfg).open = true; }
  if (e.target.name === 'src' || e.target.id === 'dev') fillEnts();
  build();
});
code('secrets', 'wifi_ssid: "Name deines WLANs"\nwifi_password: "Passwort deines WLANs"\n');
code('pir', BASE.replace('@@KEY', keys.b).replace('@@OTA', keys.bo), 'wichtel-bewegung.yaml');
code('rfid', READER);

/* ---------- Schritte ---------- */
const done = new Set(mem.get('done') || []), steps = $$('#steps>li');
const prog = () => { $('.prog i').style.transform = `translateX(${done.size / steps.length * 100 - 100}%)`; $('.prog').setAttribute('aria-valuenow', done.size); };
steps.forEach((li, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'chk';
  b.innerHTML = `<span>${i + 1}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
  const set = () => { b.setAttribute('aria-pressed', done.has(i)); b.setAttribute('aria-label', `Schritt ${i + 1} erledigt`); };
  b.onclick = () => { done.has(i) ? done.delete(i) : done.add(i); set(); prog(); mem.set('done', [...done]); };
  set(); li.prepend(b);
});
prog();

/* ---------- Themes ---------- */
const strip = $('#strip');
strip.innerHTML = THEMES.map(([n], i) => `<button type="button" role="radio" data-i="${i}"><canvas width="464" height="348" aria-hidden="true"></canvas>${n}</button>`).join('');
const thumbs = $$('button', strip);
function pick(i, quiet) {
  S.theme = i; mem.set('theme', i); sel.value = i;
  $('#tname').textContent = THEMES[i][0]; $('#tdesc').textContent = THEMES[i][1];
  thumbs.forEach((b, n) => { b.setAttribute('aria-checked', n === i); b.tabIndex = n === i ? 0 : -1; });
  if (!quiet) { const b = thumbs[i]; strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); }
  build();
}
strip.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); });
strip.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); pick((S.theme + d + 10) % 10); thumbs[S.theme].focus({ preventScroll: true }); } });
$('#main').addEventListener('click', () => pick((S.theme + 1) % 10));
const hour = $('#hour');
hour.addEventListener('input', () => { S.h = +hour.value; play(false); });
const play = v => { S.play = v; $('#play').setAttribute('aria-pressed', v); };
$('#play').onclick = () => play(!S.play);
$('#cloud').onclick = e => { S.cloud = !S.cloud; e.currentTarget.setAttribute('aria-pressed', S.cloud); };
play(S.play); fillEnts(); pick(mem.get('theme') ?? 0, true);

/* ---------- Projekte ---------- */
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p.i}</svg>`;
const ALL = [...PROJECTS, ...RFID];
const cards = (list, from) => list.map((p, i) => `<button type="button" class="card rv" data-i="${from + i}"><span class="ico">${svg(p)}</span><h3>${p.t}</h3><p>${p.s}</p><small>${p.d} · ${p.n}</small><span class="go">Code ansehen</span></button>`).join('');
$('#grid').innerHTML = cards(PROJECTS, 0); $('#grid2').innerHTML = cards(RFID, PROJECTS.length);
$$('.card').forEach(c => { io.observe(c); c.addEventListener('transitionend', e => { if (e.propertyName === 'transform' && c.classList.contains('in')) c.classList.remove('rv'); }); });
const dlg = $('#dlg');
$('#v-projekte').addEventListener('click', e => {
  const c = e.target.closest('.card'); if (!c) return;
  const p = ALL[c.dataset.i];
  $('#di').innerHTML = svg(p); $('#dt').textContent = p.t; $('#dm').textContent = `${p.d} · Dazu brauchst du: ${p.n}`; $('#dp').textContent = p.p;
  $('#dh').textContent = p.kind ? 'Kommt in die ESPHome-Datei von Wichtel Bewegung.' : 'Kommt in eine neue Automatisierung in Home Assistant.';
  code('proj', p.c.replaceAll('@@DEV', prefix())); dlg.showModal(); dlg.scrollTop = 0;
});
$('#dx').onclick = () => dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

const ph = $('#phero'); let cool;
$('#waves').innerHTML = [0, 1, 2].map(i => `<path style="animation-delay:${i * .45}s" vector-effect="non-scaling-stroke" d="M-330-60A340 230 0 0 1 330-60"/>`).join('');
const hot = () => { ph.classList.add('hot'); $('#pstate').textContent = 'Bewegung erkannt.'; clearTimeout(cool); cool = setTimeout(() => { ph.classList.remove('hot'); $('#pstate').textContent = 'Alles ruhig. Beweg dich.'; }, 1600); };
ph.addEventListener('pointermove', hot); ph.addEventListener('pointerdown', hot); ph.addEventListener('touchmove', hot, { passive: true });

/* ---------- Gehäuse ---------- */
const c3 = $('#case3'), ex = $('#explode'), C = { yaw: -.5, pitch: .22, e: calm ? 0 : 1, goal: 0, view: null, busy: false };
const COLORS = [['Weiß', '#f2f1ec'], ['Schwarz', '#1d1d1f'], ['Grau', '#8e8e93'], ['Gelb', '#f5bd00']];
$('#sw').innerHTML = COLORS.map(([n, c], i) => `<label><input type="radio" name="sw" value="${c}" aria-label="${n}"${i ? '' : ' checked'}><span style="background:${c}"></span></label>`).join('');
$('#sw').addEventListener('change', e => C.view?.color(e.target.value));
ex.addEventListener('input', () => C.goal = +ex.value);
c3.addEventListener('pointerdown', e => { C.drag = [e.clientX, e.clientY, C.yaw, C.pitch]; c3.setPointerCapture(e.pointerId); });
c3.addEventListener('pointermove', e => { if (!C.drag) return; C.yaw = C.drag[2] + (e.clientX - C.drag[0]) * .009; C.pitch = Math.max(-1.2, Math.min(1.2, C.drag[3] + (e.clientY - C.drag[1]) * .007)); });
for (const n of ['pointerup', 'pointercancel']) c3.addEventListener(n, () => C.drag = null);
async function loadCase() {
  C.busy = true;
  try { C.view = await (await import('./case.js')).buildCase(c3, screen); C.view.color($('#sw input:checked').value); } catch (e) { console.error(e); c3.hidden = true; $('.casectl').hidden = true; }
}

/* ---------- Bühne ---------- */
const show = $('#show'), main = $('#main'), screen = document.createElement('canvas'); screen.width = 960; screen.height = 720;
let mx = 0, my = 0, sx = 0, sy = 0, sp = 0, t0 = performance.now(), last = t0, tick = 0;
addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
const unwrap = () => { if (S.open < 0) { S.open = performance.now(); show.classList.add('opened'); } };
$('#open').onclick = unwrap;
const vis = e => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
const band = (p, a, b, c, d) => Math.max(0, Math.min(1, (p - a) / (b - a), (d - p) / (d - c)));
const caps = [[$('#c0'), -1, -.5, .16, .24], [$('#c1'), .28, .36, .5, .56], [$('#c2'), .62, .7, .86, .92]];

let stage = null;
async function start() {
  try { await load(); } catch (e) { console.error(e); $('.themes .note').textContent = 'Die Vorschau konnte nicht geladen werden. Die Anleitung funktioniert trotzdem.'; return; }
  try { stage = (await import('./device.js')).build($('#three'), screen); } catch (e) { console.error(e); unwrap(); }
  requestAnimationFrame(loop);
}
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.1, (now - last) / 1000), t = (now - t0) / 1000; last = now; tick++;
  if ($('#v-display').hidden) return;
  if (S.play) { S.h = (S.h + dt * (S.h > 21.5 || S.h < 4.5 ? 2 : .9)) % 24; hour.value = S.h; }
  $('#hout').textContent = `${String(Math.floor(S.h)).padStart(2, '0')}:${String(Math.floor(S.h % 1 * 6) * 10).padStart(2, '0')}`;
  const v = values(S.h, S.cloud);
  if (vis(show)) {
    const goal = Math.max(0, Math.min(1, scrollY / (show.offsetHeight - innerHeight)));
    sp += (goal - sp) * (calm ? 1 : 1 - Math.exp(-dt * 9));
    if (goal > .02) unwrap();
    sx += (mx - sx) * .06; sy += (my - sy) * .06;
    draw(screen, S.open < 0 || sp > .9 ? S.theme : Math.floor(t / 5) % 10, v, t);
    stage?.frame(sp, S.open < 0 ? -1 : calm ? 9 : (now - S.open) / 1000, calm ? 0 : t, calm ? 0 : sx, calm ? 0 : sy);
    for (const [el, a, b, c, d] of caps) {
      const o = band(sp, a, b, c, d); el.style.opacity = o; el.style.visibility = o ? 'visible' : 'hidden';
      const y = (1 - o) * (sp < (b + c) / 2 ? 40 : -40);
      el.style.transform = `translateY(${el.id === 'c0' || innerWidth <= 800 ? y + 'px' : `calc(-50% + ${y}px)`})`;
    }
  }
  if (vis(c3)) {
    if (!C.busy) loadCase();
    if (C.view) { draw(screen, S.theme, v, t); C.e += (C.goal - C.e) * (calm ? 1 : 1 - Math.exp(-dt * 2.6)); C.view.frame(C.e, C.yaw + (calm || C.drag ? 0 : Math.sin(t * .5) * .06), C.pitch, calm ? 0 : t); }
  }
  if (vis(main)) draw(main, S.theme, v, t);
  if (vis(strip)) { const n = tick % 10, b = thumbs[n]; if (vis(b)) draw($('canvas', b), n, v, t); const m = (n + 5) % 10; if (vis(thumbs[m])) draw($('canvas', thumbs[m]), m, v, t); }
}
start();
