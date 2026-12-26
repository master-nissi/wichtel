// Wandgehäuse: lädt die Netze aus SolidCraft (mm) und zeigt sie um das Display herum
import * as T from '../vendor/three.module.min.js';
import { device, studioLight, mat } from './device.js';

// Binäres STL einlesen, Kanten ab 30 Grad scharf lassen
async function stl(url) {
  const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status);
  const d = new DataView(await res.arrayBuffer()), n = d.getUint32(80, true), pos = new Float32Array(n * 9), nor = new Float32Array(n * 9), fn = [], at = new Map(), key = [];
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 9; k++) pos[i * 9 + k] = d.getFloat32(96 + i * 50 + k * 4, true);
    a.fromArray(pos, i * 9); b.fromArray(pos, i * 9 + 3).sub(a); c.fromArray(pos, i * 9 + 6).sub(a);
    const v = b.clone().cross(c); fn.push([v, v.clone().normalize()]);
    for (let k = 0; k < 3; k++) { const q = [0, 1, 2].map(x => Math.round(pos[i * 9 + k * 3 + x] * 1e3)).join(); key.push(q); at.has(q) ? at.get(q).push(i) : at.set(q, [i]); }
  }
  for (let i = 0; i < n * 3; i++) {
    const own = fn[i / 3 | 0][1]; a.set(0, 0, 0);
    for (const f of at.get(key[i])) if (fn[f][1].dot(own) > .866) a.add(fn[f][0]);
    (a.lengthSq() ? a.normalize() : a.copy(own)).toArray(nor, i * 3);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  return g.scale(.1, .1, .1);
}

export async function buildCase(canvas, screen) {
  const [gf, gp] = await Promise.all([stl('gehaeuse/ansicht-front.stl'), stl('gehaeuse/ansicht-platte.stl')]);
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 200); studioLight(r, scene);
  const all = new T.Group(), hold = new T.Group(); hold.position.set(.275, 0, -1.1); all.add(hold); scene.add(all);
  const shell = mat(0xf2f1ec, .6), front = new T.Mesh(gf, shell), plate = new T.Mesh(gp, mat(0xf5bd00, .6));
  const { dev, tex, ledM } = device(screen); hold.add(front, plate, dev);
  const col = new T.Color(0xf2f1ec); let W = 0, H = 0;
  return {
    color(c) { col.set(c); },
    frame(e, yaw, pitch, t) {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return;
      if (w !== W || h !== H) { W = w; H = h; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
      cam.position.z = Math.max(18, 27 / cam.aspect) + e * 8; shell.color.lerp(col, .15);
      front.position.z = e * 3.6; dev.position.z = 1.41 + e * .9; plate.position.z = -e * 3.2;
      all.rotation.set(pitch, yaw, 0); ledM.emissive.setHSL((t * .12) % 1, 1, .5);
      tex.needsUpdate = true; r.render(scene, cam);
    },
  };
}
