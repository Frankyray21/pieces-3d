// Tige de forage NQ de 3 m, usagée (photos des étapes 13 et 14) : tube d'acier gras, gris à brun, taché de rouille, bout
// fileté mâle clair en bas, emboîture ouverte, chanfreinée et filetée en haut. Géométrie partagée ; la teinte et la place des taches changent
// d'une tige à l'autre. Matière simple (Phong) : 184 tiges couvrent l'écran sur 8 épaisseurs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NQ } from '../../models/rack-tiges-dd/support.js';

const R = NQ.od / 2, RI = NQ.id / 2, L = NQ.len;
export const R_BOUT = R - 0.0034; // rayon du bout fileté, qui porte au sol
const FILET = 0.042;
const hz = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };

/** Révolution ; clair : filets et chanfreins, acier à nu (couleur par sommet). */
function tour(prof, n, du, clair = false) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l, ny = -(r1 - r0) / l, b = pos.length / 3;
    for (let j = 0; j <= n; j++) { const a = (j / n) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); pos.push(r0 * s, y0, r0 * c, r1 * s, y1, r1 * c); nor.push(nr * s, ny, nr * c, nr * s, ny, nr * c); uv.push(j / n + du, y0 / L + 0.5 + du * 1.7, j / n + du, y1 / L + 0.5 + du * 1.7); }
    for (let j = 0; j < n; j++) { const a = b + j * 2; idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const col = new Float32Array(pos.length); for (let i = 0; i < col.length; i += 3) col.set(clair ? [1.75, 1.85, 1.9] : [1, 1, 1], i);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const formes = [];
function forme(k) {
  return (formes[k] ??= (() => {
    const h = L / 2, du = k * 0.37;
    const corps = mergeGeometries([tour([[R, -h + FILET], [R, h - 0.0016]], 20, du), tour([[RI, h - 0.045], [RI, -h]], 14, du)], false);
    const f = [[RI, -h], [R_BOUT - 0.001, -h], [R_BOUT, -h + 0.002]];
    for (let i = 0; i < 5; i++) f.push([R_BOUT, -h + 0.006 + i * 0.0072], [R_BOUT - 0.0011, -h + 0.0085 + i * 0.0072]);
    f.push([R_BOUT, -h + FILET - 0.002], [R_BOUT, -h + FILET], [R, -h + FILET]);
    const clair = tour(f, 20, du, true), haut = tour([[R, h - 0.0016], [R - 0.0016, h], [RI + 0.0026, h], [RI + 0.0012, h - 0.003], ...Array.from({ length: 5 }, (_, i) => [[RI + 0.0021, h - 0.006 - i * 0.0076], [RI + 0.0004, h - 0.0095 - i * 0.0076]]).flat(), [RI + 0.0012, h - 0.045], [RI, h - 0.045]], 20, du, true);
    const g = mergeGeometries([corps, clair, haut], false);
    g.userData.edgeAngle = 80;
    return g;
  })());
}
let carte = null;
function trainees() {
  if (typeof document === 'undefined') return null;
  if (carte) return carte;
  const c = document.createElement('canvas'), W = 256, H = 1024;
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#e4e2de'; g.fillRect(0, 0, W, H);
  // Le tour en u (22 cm), la longueur en v (3 m) : un pixel fait 0,86 × 2,9 mm. Taches rondes en vrai (graisse, rouille,
  // plages frottées), anneaux des mors et des clés, éclats clairs ; aucune longue veine, qui ferait croire à du bois.
  const K = 0.294, tache = (x, y, rmm, coul, a, l = 1) => { for (const dx of [0, W, -W]) for (const dy of [0, -H]) {
    g.save(); g.translate(x + dx, y + dy); g.scale(1, K * l); const r = rmm / 0.86, d = g.createRadialGradient(0, 0, 0, 0, 0, r);
    d.addColorStop(0, `rgba(${coul},${a})`); d.addColorStop(0.55, `rgba(${coul},${a * 0.75})`); d.addColorStop(1, `rgba(${coul},0)`); g.fillStyle = d; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); } };
  for (let i = 0; i < 240; i++) { const t = hz(i, 5); tache(hz(i, 1) * W, hz(i, 2) * H, 10 + hz(i, 3) ** 2 * 60, t < 0.4 ? '58,50,45' : t < 0.7 ? '116,84,62' : t < 0.88 ? '250,246,238' : '36,38,41', 0.08 + hz(i, 6) * 0.2, 1 + hz(i, 4) * 2.5); }
  for (let i = 0; i < 1500; i++) { const t = hz(i, 15); tache(hz(i, 11) * W, hz(i, 12) * H, 0.8 + hz(i, 13) ** 4 * 5, t < 0.5 ? '44,38,34' : t < 0.8 ? '108,74,52' : '255,252,246', 0.08 + hz(i, 16) * 0.2, 0.6 + hz(i, 17) * 3); }
  for (const [y0, n, e] of [[0.03, 18, 0.06], [0.93, 18, 0.06], [0.5, 18, 0.45]]) for (let i = 0; i < n; i++) { const y = (y0 + (hz(i, 20 + y0) - 0.5) * e) * H, l = (0.15 + 0.6 * hz(i, 21)) * W, x = hz(i, 22) * W; g.strokeStyle = hz(i, 23) < 0.6 ? 'rgba(48,44,42,0.2)' : 'rgba(252,250,246,0.35)'; g.lineWidth = 0.6 + hz(i, 24); for (const dx of [0, -W]) { g.beginPath(); g.moveTo(x + dx, y); g.lineTo(x + dx + l, y + (hz(i, 25) - 0.5) * 5); g.stroke(); } }
  carte = new THREE.CanvasTexture(c);
  carte.colorSpace = THREE.SRGBColorSpace; carte.wrapS = carte.wrapT = THREE.RepeatWrapping; carte.anisotropy = 8;
  return carte;
}
let lustre = null;
/** Lustre : la graisse brille par plages, la poussière et la rouille l'éteignent ; le trait de lumière se casse le long du tube. */
function brillance() {
  if (typeof document === 'undefined') return null;
  if (lustre) return lustre;
  const c = document.createElement('canvas'), W = 128, H = 1024; c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#a4a4a4'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 420; i++) {
    const r = 5 + 34 * hz(i, 31) ** 2, l = 0.35 + 2.6 * hz(i, 32) ** 2, x = hz(i, 33) * W, y = hz(i, 34) * H, t = hz(i, 35) < 0.62 ? '14,14,14' : '205,205,205', a = 0.12 + 0.4 * hz(i, 36);
    for (const dx of [0, W, -W]) for (const dy of [0, H, -H]) { g.save(); g.translate(x + dx, y + dy); g.scale(1, l); const d = g.createRadialGradient(0, 0, 0, 0, 0, r); d.addColorStop(0, `rgba(${t},${a})`); d.addColorStop(0.6, `rgba(${t},${a * 0.7})`); d.addColorStop(1, `rgba(${t},0)`); g.fillStyle = d; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }
  }
  lustre = new THREE.CanvasTexture(c); lustre.wrapS = lustre.wrapT = THREE.RepeatWrapping; lustre.anisotropy = 8;
  return lustre;
}
// Acier gras : une même famille de bruns, à peine plus rouges, plus gris ou plus foncés d'une tige à l'autre (photos des
// étapes 13 et 14) ; jamais de bandes franches.
const TONS = [0x746255, 0x67584e, 0x7b685a, 0x645b56, 0x705b50, 0x7d6c5f, 0x68625d, 0x6c584c, 0x766557, 0x65554c];
const ECLAT = [30, 16, 46, 24, 60, 20, 36, 14, 52, 26];
const mats = [];
function matiere(t) {
  return (mats[t] ??= (() => {
    const m = new THREE.MeshPhongMaterial({ color: TONS[t], specular: new THREE.Color(0xb9b2a8).multiplyScalar(0.8 + 0.5 * hz(t, 41)), shininess: ECLAT[t], specularMap: brillance(), vertexColors: true, map: trainees(), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    m.name = `rackn-tige-${t}`;
    return m;
  })());
}
export function tige(k, c) {
  const m = new THREE.Mesh(forme(Math.floor(hz(k + 3, c) * 6)), matiere(Math.floor(hz(k, c + 11) * TONS.length)));
  const g = new THREE.Group();
  g.add(m);
  return g;
}
