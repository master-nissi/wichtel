// Führt den Theme-Code aus esphome/solar-cyd.yaml im Browser aus.
// Vorschau und Gerät teilen sich damit denselben Quelltext.
export const THEMES = [
  ['Fluss', 'Woher der Strom kommt und wohin er geht.'],
  ['Ringe', 'Drei Ringe schließen: Autarkie, Eigenverbrauch, Akku.'],
  ['Horizont', 'Die Sonne steht dort, wo sie draußen auch steht.'],
  ['Zahl', 'Grün heißt Überschuss, Rot heißt Netzbezug. Quer durchs Zimmer lesbar.'],
  ['Tacho', 'Vollgas bis 16 Kilowatt.'],
  ['Kurve', 'Der ganze Solartag in halben Stunden.'],
  ['Akku', 'Dein Speicher füllt sich wie ein Glas.'],
  ['Pixel', 'Je mehr Sonne, desto mehr Münzen.'],
  ['Terminal', 'Für Leute, die Balken aus Rauten mögen.'],
  ['Wichtel', 'Seine Mütze wächst mit der Leistung. Nachts schläft er.'],
];
export const PEAK = 14725, CAP = 10;

const FONTS = {
  f_s: '500 15px Inter', f_m: '600 21px Inter', f_l: '700 38px Inter', f_xl: '700 96px Inter',
  f_px: '400 12px "Press Start 2P"', f_term: '400 24px VT323',
};
const HELPERS = 'fill,rect,circ,tri,line,quad,thick,arc,pill,txt,clamp01,mix,rnd,num,watt,bar,sprite,flow'.split(',');
const VALUES = 't,peak,hist,pv,grid,load,soc,batt,kwh,elev,sunx,h,hasbatt,haskwh,imp,exp,autark,eigen'.split(',');
const MATH = {
  sinf: Math.sin, cosf: Math.cos, fabsf: Math.abs, fminf: Math.min, fmaxf: Math.max, floorf: Math.floor,
  ceilf: Math.ceil, sqrtf: Math.sqrt, powf: Math.pow, roundf: Math.round, fmodf: (a, b) => a % b,
  id: f => f, Color: n => ({ r: n >> 16 & 255, g: n >> 8 & 255, b: n & 255 }),
};

let run;
export async function load() {
  const src = await (await fetch(new URL('../esphome/solar-cyd.yaml', import.meta.url))).text();
  const a = src.indexOf('//@@THEMES'), b = src.indexOf('//@@ENDE');
  const js = src.slice(a, b)
    .replace(/\bint (\w+) = ([^;]+);/g, 'let $1 = Math.trunc($2);')
    .replace(/\b(?:float|bool|Color) (\w+) = /g, 'let $1 = ')
    .replace(/(\d\.\d*)f\b/g, '$1');
  run = new Function('theme', '$', `const {${[...HELPERS, ...VALUES, ...Object.keys(MATH), ...Object.keys(FONTS)]}} = $;\n${js}`);
  await Promise.all(Object.values(FONTS).map(f => document.fonts.load(f, 'Aä0')));
}

const css = c => `rgb(${c.r | 0},${c.g | 0},${c.b | 0})`;
const clamp01 = v => Math.max(0, Math.min(1, v));
const num = (v, d) => v.toFixed(d).replace('.', ',').replace(/^-(0(?:,0+)?)$/, '$1');

function pen(g, t) {
  const T = Math.trunc, C = MATH.Color;
  const rect = (x, y, w, h, c) => { g.fillStyle = css(c); g.fillRect(T(x), T(y), T(w), T(h)); };
  const circ = (x, y, r, c) => { g.fillStyle = css(c); g.beginPath(); g.arc(T(x) + .5, T(y) + .5, r + .3, 0, 7); g.fill(); };
  const poly = (c, ...p) => {
    g.fillStyle = g.strokeStyle = css(c); g.lineWidth = .6; g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.closePath(); g.fill(); g.stroke();
  };
  const line = (a, b, c, d, k) => { g.strokeStyle = css(k); g.lineWidth = 1; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
  const watt = v => { v = Math.abs(v); return v < 995 ? num(Math.round(v / 10) * 10, 0) + ' W' : num(v / 1000, 1) + ' kW'; };
  return {
    rect, circ, line, num, watt, clamp01,
    fill: c => rect(0, 0, 320, 240, c),
    tri: (a, b, c, d, e, f, k) => poly(k, a, b, c, d, e, f),
    quad: (a, b, c, d, e, f, i, j, k) => poly(k, a, b, c, d, e, f, i, j),
    thick: (a, b, c, d, w, k) => { g.strokeStyle = css(k); g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); },
    arc: (x, y, r1, r2, a, b, k) => { g.strokeStyle = css(k); g.lineWidth = r2 - r1; g.beginPath(); g.arc(x, y, (r1 + r2) / 2, a * Math.PI / 180, b * Math.PI / 180); g.stroke(); },
    pill: (x, y, w, h, r, k) => { if (w < 1 || h < 1) return; g.fillStyle = css(k); g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); g.fill(); },
    txt: (x, y, f, k, al, s) => {
      g.font = f; g.fillStyle = css(k); g.textAlign = ['left', 'center', 'right'][al];
      const m = g.measureText(s);
      g.fillText(s, x, y + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
    },
    mix: (a, b, v) => { v = clamp01(v); return { r: a.r + (b.r - a.r) * v, g: a.g + (b.g - a.g) * v, b: a.b + (b.b - a.b) * v }; },
    rnd: i => { let x = Math.imul(i, 2654435761) >>> 0; x = (x ^ x >>> 15) >>> 0; return x % 1000 / 1000; },
    bar: (v, n) => Array.from({ length: n }, (_, i) => i < v * n ? '#' : '-').join(''),
    sprite: (x, y, px, w, s, k) => { for (let i = 0; i < s.length; i++) if (s[i] === '#') rect(x + i % w * px, y + T(i / w) * px, px, px, k); },
    flow: (a, b, c, d, p, k) => {
      line(a, b, c, d, C(0x3A3A3C));
      if (p < 20) return;
      for (let i = 0; i < 3; i++) { const q = (t * (.25 + p / PEAK * .8) + i / 3) % 1; circ(a + (c - a) * q, b + (d - b) * q, 4, k); }
    },
  };
}

// Ein Tag mit 14,7 kWp und 10 kWh Speicher, in 10-Minuten-Schritten
function day(cloudy) {
  const N = 144, out = [];
  let soc = 40;
  for (let pass = 0; pass < 2; pass++) {
    let kwh = 0;
    for (let i = 0; i < N; i++) {
      const h = i / 6, s = Math.sin((h - 5.5) / 15 * Math.PI), up = h > 5.5 && h < 20.5;
      const elev = up ? 58 * s : -14 * Math.min(1, Math.min(Math.abs(h - 5.5), Math.abs(h - 20.5)) / 1.5);
      const cloud = cloudy ? .22 + .2 * Math.sin(h * 3.1) * Math.sin(h * 7.3) : 1;
      const pv = up ? 12400 * s ** 1.7 * cloud : 0;
      const g = (m, w, a) => a * Math.exp(-(((h - m) / w) ** 2));
      const load = 380 + g(7, .8, 1500) + g(12.4, .7, 2300) + g(18.8, 1.3, 2600) + 60 * Math.sin(h * 9);
      const rest = pv - load;
      let batt = rest > 0 ? Math.min(rest, 6000, (100 - soc) * CAP * 60) : Math.max(rest, -6000, -(soc - 5) * CAP * 60);
      if (Math.abs(batt) < 15) batt = 0;
      soc += batt / 6 / (CAP * 10);
      kwh += pv / 6000;
      out[i] = { h, elev, sunx: (h - 5.5) / 15, pv, load, batt, soc, grid: load + batt - pv, kwh };
    }
  }
  return out;
}
const DAYS = [day(false), day(true)];

export function values(h, cloudy) {
  const d = DAYS[+cloudy], f = h * 6, i = Math.floor(f) % 144, j = Math.min(i + 1, 143), v = {};
  for (const k in d[i]) v[k] = d[i][k] + (d[j][k] - d[i][k]) * (f - Math.floor(f));
  v.h = h;
  v.hist = Array.from({ length: 48 }, (_, n) => n <= h * 2 ? d[n * 3].pv : 0);
  v.imp = Math.max(v.grid, 0); v.exp = Math.max(-v.grid, 0);
  v.autark = v.load > 1 ? clamp01(1 - v.imp / v.load) : 1;
  v.eigen = v.pv > 1 ? clamp01(1 - v.exp / v.pv) : 0;
  v.hasbatt = v.haskwh = true;
  return v;
}

export function draw(canvas, theme, v, t) {
  const g = canvas.getContext('2d'), s = canvas.width / 320;
  g.setTransform(s, 0, 0, s, 0, 0);
  run(theme, { ...MATH, ...FONTS, ...pen(g, t), ...v, t, peak: PEAK });
}
