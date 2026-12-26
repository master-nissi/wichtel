// 3D-Modell: Geschenkbox und Cheap Yellow Display, Maße in Millimetern / 10
import * as T from '../vendor/three.module.min.js';

export const mat = (color, roughness = .5, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
function slab(w, h, d, r, m, holes = []) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  for (const [a, b, q] of holes) { const p = new T.Path(); p.absarc(a, b, q, 0, Math.PI * 2); s.holes.push(p); }
  const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 20 });
  g.translate(0, 0, -d / 2);
  return new T.Mesh(g, m);
}
function label(text, w, h, px, color) {
  const c = document.createElement('canvas'); c.width = w * 100; c.height = h * 100;
  const g = c.getContext('2d'); g.fillStyle = color; g.font = `600 ${px}px Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  text.split('\n').forEach((s, i, a) => g.fillText(s, c.width / 2, c.height / 2 + (i - (a.length - 1) / 2) * px * 1.25));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .6 }));
}

export function studioLight(r, scene) {
  // Studiolicht als Umgebung
  const studio = new T.Scene(); studio.background = new T.Color(0x08080a);
  const glow = (w, h, x, y, z, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  glow(10, 4, 0, 9, 3, 9); glow(3, 9, -10, 1, 2, 5); glow(3, 9, 10, 1, -2, 4); glow(10, 6, 0, 3, -10, 6); glow(12, 3, 0, -5, -8, 2); glow(9, 2, 0, -6, 7, 1);
  const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(studio, .03).texture;
  const key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(-4, 7, 9); scene.add(key);
  const back = new T.DirectionalLight(0xffffff, 1.2); back.position.set(5, 5, -8); scene.add(back);
}

export function device(screen) {
  // Vorne gesehen: USB rechts, Antenne und Lichtsensor links
  const dev = new T.Group();
  const gold = mat(0xd8b25a, .3, 1), steel = mat(0xd5d8de, .36, .55), black = mat(0x101012, .5), white = mat(0xf1efe8, .55), pcb = mat(0xf5bd00, .42);
  const holes = [[-3.9, 2.1], [3.9, 2.1], [-3.9, -2.1], [3.9, -2.1]];
  dev.add(slab(8.6, 5, .16, .3, pcb, holes.map(h => [...h, .16])));
  for (const [x, y] of holes) { const o = new T.Mesh(new T.TorusGeometry(.2, .045, 10, 32), gold); o.position.set(x, y, .1); dev.add(o); const p = o.clone(); p.position.z = -.1; dev.add(p); }
  dev.add(slab(6.95, 4.98, .3, .06, mat(0xe9e9ec, .5), []).translateZ(.26));
  dev.add(slab(6.9, 4.92, .05, .06, mat(0x050506, .12, 0), []).translateZ(.44));
  const tex = new T.CanvasTexture(screen); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const lcd = new T.Mesh(new T.PlaneGeometry(5.76, 4.32), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); lcd.position.set(-.275, 0, .491); dev.add(lcd);
  const ldr = new T.Mesh(new T.CylinderGeometry(.14, .14, .1, 24), mat(0xb5522d, .5)); ldr.rotation.x = Math.PI / 2; ldr.position.set(-3.95, -1.4, .14); dev.add(ldr);

  const b = new T.Group(); b.rotation.y = Math.PI; b.position.z = -.1; dev.add(b);
  b.add(box(2.55, 1.8, .08, black, 3, 0, .05), slab(1.75, 1.58, .22, .06, steel).translateX(2.65).translateZ(.2));
  const esp = label('ESP32\nWROOM-32', 1.4, .8, 24, '#4a4c52'); esp.position.set(2.65, 0, .335); b.add(esp);
  for (let i = 0; i < 5; i++) b.add(box(.3, .12, .02, gold, 3.95, -.6 + i * .3, .1));
  b.add(box(.6, .78, .27, steel, -4.06, -.93, .135), box(.12, .5, .1, black, -4.33, -.93, .135));
  b.add(box(.55, 1, .42, white, -3.9, .9, .21)); for (let i = 0; i < 4; i++) b.add(box(.2, .05, .02, gold, -3.9, .6 + i * .2, .43));
  for (const [x, y] of [[1.18, -2.1], [2.78, -2.1], [-1.52, 2.1]]) { b.add(box(.95, .5, .42, white, x, y, .21)); for (let i = 0; i < 4; i++) b.add(box(.05, .2, .02, gold, x - .3 + i * .2, y, .43)); }
  b.add(box(1.5, 1.45, .18, steel, -.49, -1.75, .09), box(.5, .5, .14, black, -1.9, .3, .07), box(.42, .42, .14, black, -1, .6, .07));
  for (const x of [2.97, 3.37]) { b.add(box(.3, .3, .14, steel, x, 2.02, .07)); const k = new T.Mesh(new T.CylinderGeometry(.08, .08, .1, 20), black); k.rotation.x = Math.PI / 2; k.position.set(x, 2.02, .18); b.add(k); }
  const ledM = mat(0xffffff, .3, 0, { emissive: 0x30d158, emissiveIntensity: 2 }); b.add(box(.3, .3, .1, ledM, -2.6, 1.5, .06));
  for (let i = 0; i < 26; i++) { const a = i * 2.399, q = .35 + i * .055; b.add(box(.12, .07, .05, i % 3 ? black : white, .1 + Math.cos(a) * q * 1, .3 + Math.sin(a) * q * .8, .03)); }
  const sil = label('Cheap Yellow Display', 2.6, .3, 20, '#3a2c00'); sil.position.set(-2.7, -1.75, .02); b.add(sil);
  return { dev, tex, ledM };
}

export function build(canvas, screen) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 200);

  studioLight(r, scene);
  const { dev, tex, ledM } = device(screen); scene.add(dev);

  // ---- Geschenk ----
  const gift = new T.Group(); scene.add(gift);
  const paper = mat(0x1c1c1f, .38, .1), rib = mat(0xffc400, .3, .1);
  const base = new T.Group(), lid = new T.Group(); gift.add(base, lid);
  base.add(box(5.4, 3, 5.4, paper, 0, 0, 0), box(.7, 3.02, 5.44, rib), box(5.44, 3.02, .7, rib));
  lid.add(box(5.7, .7, 5.7, paper), box(.72, .72, 5.74, rib), box(5.74, .72, .72, rib));
  for (const [ry, s] of [[.5, 1], [Math.PI + .5, 1], [-1, .8], [Math.PI - 1, .8]]) {
    const l = new T.Mesh(new T.TorusGeometry(.62 * s, .13, 14, 48), rib); l.scale.set(1.35, .85, 2.2);
    const p = new T.Group(); p.rotation.y = ry; l.position.set(.85 * s, .8, 0); l.rotation.z = .35; p.add(l); lid.add(p);
  }
  const knot = new T.Mesh(new T.SphereGeometry(.34, 24, 16), rib); knot.position.y = .55; lid.add(knot);

  const N = 160, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = [];
  for (let i = 0; i < N; i++) {
    const a = Math.random() * 7, s = 1 + Math.random() * 3.4; vel.push([Math.cos(a) * s, 3 + Math.random() * 6, Math.sin(a) * s]);
    new T.Color([0xffd60a, 0xffffff, 0xff9f0a, 0x30d158, 0x64d2ff][i % 5]).toArray(col, i * 3);
  }
  const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.BufferAttribute(pos, 3)); cg.setAttribute('color', new T.BufferAttribute(col, 3));
  const confetti = new T.Points(cg, new T.PointsMaterial({ size: .13, vertexColors: true, transparent: true })); confetti.visible = false; scene.add(confetti);

  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 4, io = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  // Kamerafahrt: [Fortschritt, rx, ry, rz, x (Anteil Breite), y, Größe]
  const KEYS = [[0, -.12, -.38, .03, 0, -2.35, .8], [.16, -.12, -.2, .03, 0, -2.2, .82], [.38, -.72, .55, .16, .2, 0, 1.05], [.52, -.6, .7, .14, .2, 0, 1.05], [.7, .12, Math.PI + .42, 0, -.19, 0, .92], [.86, .1, Math.PI + .28, 0, -.19, 0, .92], [1, 0, Math.PI * 2, 0, 0, 0, 1]];
  const cur = [0, 0, 0, 0, 0, 1];
  let W = 0, H = 0;
  return {
    frame(p, open, t, mx, my) {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return;
      if (w !== W || h !== H) { W = w; H = h; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
      const narrow = cam.aspect < .9;
      cam.position.set(0, 0, 21);
      const viewW = 2 * cam.position.z * Math.tan(cam.fov * Math.PI / 360) * cam.aspect;
      let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
      const a = KEYS[i], z = KEYS[i + 1], f = io((p - a[0]) / (z[0] - a[0]));
      for (let k = 0; k < 6; k++) cur[k] = a[k + 1] + (z[k + 1] - a[k + 1]) * f;
      const u = open < 0 ? 0 : open, rise = ease((u - .45) / 1.3), o = ease(u / .7);
      const sc = narrow ? Math.min(cur[5], viewW / 9.4) : cur[5];
      dev.visible = u > .3; dev.scale.setScalar(sc * (.35 + .65 * rise));
      dev.position.set(narrow ? 0 : cur[3] * viewW, (narrow ? (p > .28 && p < .95 ? 1.2 : cur[4]) : cur[4]) - 2.4 * (1 - rise) + Math.sin(t * .9) * .07, 0);
      dev.rotation.set(cur[0] + my * .1, cur[1] + mx * .16 - (1 - rise) * 5, cur[2]);
      gift.visible = u < 1.5;
      const fall = ease((u - .55) / 1);
      gift.position.set(0, -1.9 - fall * 9, 0); gift.scale.setScalar(Math.min(.78, viewW / 8.8));
      gift.rotation.set(.32, .6 + Math.sin(t * .5) * .12 + mx * .15, 0);
      const shake = u ? 0 : Math.max(0, Math.sin(t * 1.4) - .93) * 6;
      lid.position.set(o * 3.4, 1.72 + shake * .35 * Math.abs(Math.sin(t * 24)) + o * 6, 0); lid.rotation.set(o * .5, 0, -o * 1.5 + shake * .05 * Math.sin(t * 24));
      confetti.visible = u > .2 && u < 3.4;
      if (confetti.visible) {
        const q = u - .2; vel.forEach((v, n) => { pos[n * 3] = v[0] * q; pos[n * 3 + 1] = -.5 + v[1] * q - 3.4 * q * q; pos[n * 3 + 2] = v[2] * q; });
        cg.attributes.position.needsUpdate = true; confetti.material.opacity = Math.max(0, 1 - q / 3);
      }
      ledM.emissive.setHSL((t * .12) % 1, 1, .5);
      tex.needsUpdate = true; r.render(scene, cam);
    },
  };
}
