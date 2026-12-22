// Ajouts de l'unité 2500 vus sur les photos, hors du manuel : madriers (10), boyaux enroulés et voyants de la cage arrière (11),
// silencieux d'air (12), banc de leviers (13), écussons (16). Repère de la vue d'ensemble (m).
import * as THREE from 'three';
import { S, G, T, P, PI, M, tourne, bloc, vis, imprime, tuyau, tz, conge } from '../cubex-mri-5200/outils.js';
import { cadran } from '../cubex-mri-5200/reservoir.js';
import { COFFRET, duBanc } from '../cubex-mri-5200/plancher.js';
import { prise } from '../_commun/raccords.js';
import { peinture } from '../_machines/peinture.js';
import { SOL, fixe, priseFixe } from './pose.js';
import { banc, poserBanc, surBanc, dirBanc, FORAGE } from './bancs.js';
import { mener, pendre, caoutchouc } from './gaines.js';
import { DECAL } from './boyaux.js';

const V = (p) => new THREE.Vector3(...p);
const versY = (o, p, d) => { const g = G(o); g.position.copy(p.isVector3 ? p : V(p)); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), (d.isVector3 ? d.clone() : V(d)).normalize()); return g; };

// ---------------------------------------------------------------- 10 : madriers
export const HMAD = 0.15;
/** Bois scié : fil dans le sens de la longueur, fentes, boue grise ; la texture porte sa propre poussière. */
function bois() {
  const m = peinture('bois-madrier', 'wood', 0xc79a55, null, { roughness: 0.9 });
  if (m.map || typeof document === 'undefined') return m;
  const W = 1024, H = 256, cv = document.createElement('canvas'), c = cv.getContext('2d'); let s = 9176; const r = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  cv.width = W; cv.height = H; c.fillStyle = '#a48a60'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { const y = r() * H, a = 1 + r() * 5, f = r() * 6; c.strokeStyle = r() < 0.6 ? `rgba(112,74,34,${0.06 + r() * 0.24})` : `rgba(204,184,146,${0.06 + r() * 0.2})`; c.lineWidth = 0.6 + r() * 2.2; c.beginPath(); for (let x = 0; x <= W; x += 32) c.lineTo(x, y + a * Math.sin((x / W) * 2 * Math.PI + f)); c.stroke(); }
  for (let i = 0; i < 14; i++) { const x = r() * W, y = r() * H; c.strokeStyle = 'rgba(48,32,18,0.6)'; c.lineWidth = 1 + r() * 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 60 + r() * 200, y + r() * 5 - 2.5); c.stroke(); }
  for (let i = 0; i < 170; i++) { const x = r() * W, y = r() * H, R = 20 + r() * 80, g = c.createRadialGradient(x, y, 1, x, y, R); g.addColorStop(0, `rgba(108,102,92,${0.1 + r() * 0.3})`); g.addColorStop(1, 'rgba(108,102,92,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  m.map = t; m.color.setHex(0xffffff);
  return m;
}
/** Coordonnées de texture d'un madrier : le fil suit la longueur (x) ; bout debout étiré. */
function fil(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const h = Math.abs(n.getY(i)) > 0.6, x = Math.abs(n.getX(i)) > 0.6; uv[2 * i] = x ? p.getY(i) * 0.4 : p.getX(i) * 0.8; uv[2 * i + 1] = (h || x ? p.getZ(i) : p.getY(i) + 0.31) * 3; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
export function madriers() {
  const un = (L, l, x, z, a) => {
    const g = G(S.box(L, HMAD, l, 'wood', { r: 0.006 }));
    // feuillard d'acier rouillé près du bout, comme sur la photo
    g.add(T(S.box(0.032, HMAD + 0.003, l + 0.003, peinture('feuillard', 'steel', 0x5a4232, null, { roughness: 0.75 }), { r: 0.002 }), [-L / 2 + 0.075, 0, 0]));
    g.children[0].geometry = g.children[0].geometry.clone(); fil(g.children[0].geometry); g.children[0].material = bois();
    return T(G(T(g, null, [0, a, 0])), [x, HMAD / 2, z]);
  };
  return [un(1.25, 0.2, 1.78, 0.2, 0.0), un(1.3, 0.2, 2.02, 0.735, -0.09)];
}

// ---------------------------------------------------------------- 11 : boyaux enroulés sur les crochets, voyants du coffret
/** Spires pendues à un crochet : du bas de la première au bas de la dernière. */
function spires({ x, y, z0, dz, n, a, b, tours = 3 }) {
  const p = [], N = Math.round(tours * 14);
  for (let i = 0; i <= N; i++) {
    const t = PI + (i / N) * tours * 2 * PI, k = i / N, A = a * (1 + 0.1 * Math.sin(t * 0.5 + 1)), B = b * (1 + 0.09 * Math.sin(t * 0.37 + n));
    p.push([x + A * Math.sin(t) * (0.86 + 0.14 * Math.cos(t)), y - B * (1 - Math.cos(t)), z0 + dz * k * tours + 0.012 * Math.sin(t) * Math.sign(dz)]);
  }
  return p;
}
const boutSol = (r) => G(T(S.nut(r * 2.5, r * 1.3, 'brass'), [0, r * 0.65, 0]), T(S.cyl(r * 1.05, r * 1.6, 'brass', { seg: 18 }), [0, r * 1.9, 0]), T(S.nut(r * 2.2, r * 0.9, 'brass'), [0, r * 3.0, 0]));
export function cage() {
  const g = G();
  // boyau d'eau bleu, flanc droit : l'un des bouts à la vanne d'eau du flanc gauche, l'autre au sol, bouchonné
  const r = 0.0175, bleu = spires({ x: -2.614, y: 1.252 + SOL + r, z0: 0.6, dz: 0.037, n: 2, a: -0.25, b: 0.42, tours: 4 }), fin = [-3.55, r * 1.5, 1.32], df = [0.95, 0, -0.32];
  g.add(mener(priseFixe(VANNE_EAU, [-1, 0, 0]), prise(fin, df), r, [[-2.62, 0.74, -0.66], [-2.86, 0.3, -0.72], [-3.05, 0.03, -0.6], [-3.12, 0.018, -0.1], [-3.0, 0.018, 0.35], [-2.92, 0.12, 0.52], [-2.8, 0.36, 0.585], ...bleu, [-2.42, 0.4, 0.79], [-2.36, 0.14, 0.92], [-2.52, 0.025, 1.08], [-2.85, 0.018, 1.18], [-3.2, 0.018, 1.2]], { sorte: 'bleu', tenue: 0.3, onde: 0.006, droit: 4 }));
  g.add(versY(boutSol(r), fin, df.map((v) => -v)));
  // boyau d'air crème, flanc gauche : à la vanne d'air 2 po du réservoir, l'autre bout au sol
  const rc = 0.0235, creme = spires({ x: -2.614, y: 1.252 + SOL + rc, z0: -0.61, dz: -0.05, n: 5, a: -0.27, b: 0.36, tours: 2 }), fc = [-3.5, rc * 1.5, -1.25], dc = [0.97, 0, 0.24];
  g.add(mener(priseFixe(VANNE_AIR, [-1, 0, 0]), prise(fc, dc), rc, [[-2.72, 1.46, -0.72], [-2.92, 1.2, -0.68], [-2.9, 0.75, -0.62], [-2.8, 0.6, -0.6], ...creme, [-2.44, 0.5, -0.76], [-2.4, 0.18, -0.88], [-2.55, 0.03, -1.02], [-2.95, 0.024, -1.14]], { sorte: 'creme', tenue: 0.3, onde: 0.006, droit: 3.6 }));
  g.add(versY(boutSol(rc), fc, dc.map((v) => -v)));
  // voyants verts allumés du coffret électrique, écran et sélecteurs (photo de l'arrière gauche)
  const x0 = -2.5775, zm = -0.1465, ym = 1.1495 + SOL;
  for (let k = 0; k < 5; k++) g.add(T(S.cyl(0.0085, 0.006, peinture('voyant-vert', 'lamp', 0x35e07a, null, { emissive: new THREE.Color(0x19c95a), emissiveIntensity: 1.1 }), { axis: 'x', seg: 18 }), [x0 - 0.0115, ym - 0.1, zm - 0.15 + k * 0.075]));
  g.add(T(S.box(0.008, 0.085, 0.13, 'black', { r: 0.003 }), [x0, ym + 0.03, zm + 0.08]), T(imprime('ecran-coffret', 0.11, 0.065, (c, W, H) => { c.fillStyle = '#cfe6ff'; for (let i = 0; i < 4; i++) c.fillRect(W * 0.08, H * (0.14 + i * 0.2), W * (0.5 + 0.1 * (i % 3)), H * 0.1); }, { fond: '#1f5fae' }), [x0 - 0.0048, ym + 0.03, zm + 0.08], [0, -PI / 2, 0]));
  return g;
}
const VANNE_EAU = [-2.301, 0.875, -0.605], VANNE_AIR = [-2.513, 1.49, -0.7];

// ---------------------------------------------------------------- 12 : silencieux d'air sur le tuyau vertical de la vanne trois voies
export function silencieux() {
  const x = -1.139, y = 1.558 + SOL, z = -0.782, brut = peinture('acier-kaki', 'steel', 0x7d7a68, null, { metalness: 0.35, roughness: 0.72 }), g = G();
  const pot = tourne([[0, 0.205], [0.132, 0.205], [0.1365, 0.2], [0.1365, 0.0], [0.1335, 0.0], [0.1335, 0.196], [0, 0.196]], brut, 'y', undefined, 64);
  g.add(T(pot, [x, y + 0.155, z]), T(S.cyl(0.0302, 0.25, brut, { seg: 28 }), [x, y + 0.215, z]), T(S.nut(0.074, 0.03, brut), [x, y + 0.11, z]), T(S.weldRing(0.1365, 0.004, brut), [x, y + 0.355, z]));
  for (let i = 0; i < 7; i++) g.add(T(S.torus(0.0305, 0.0012, brut), [x, y + 0.128 + i * 0.004, z]));
  // boyau tressé 2 po en U, du bas de la vanne au tuyau du réservoir
  g.add(pendre(prise([x, y - 0.0945, z], [0, -1, 0]), prise(fixe([-1.6725, 1.4185, -0.69]), [0.37, -0.92, 0.13]), 0.031, { sorte: 'tresse', sol: 0.95, mou: 1.07, via: [[-1.16, 1.2, -0.79], [-1.3, 1.03, -0.77], [-1.48, 1.08, -0.74], [-1.6, 1.24, -0.71]] }));
  // manomètre sur le coude
  const pm = [-1.7, 1.49 + SOL, -0.7];
  g.add(T(S.cyl(0.007, 0.03, 'brass', { axis: 'z', seg: 12 }), [pm[0], pm[1], pm[2] - 0.036]), T(S.nut(0.02, 0.012, 'brass', { axis: 'z' }), [pm[0], pm[1], pm[2] - 0.034]), T(tourne([[0, -0.022], [0.034, -0.022], [0.036, -0.018], [0.036, 0.006], [0.041, 0.007], [0.041, 0.011], [0.035, 0.012], [0.034, 0.009], [0, 0.009]], 'castAlu', 'z', undefined, 40), [pm[0], pm[1], pm[2] - 0.068], [0, PI, 0]), T(cadran(0.0335, 300, 5, 'psi', 0.38), [pm[0], pm[1], pm[2] - 0.0776], [0, PI, 0]));
  return g;
}

// ---------------------------------------------------------------- 13 : banc de sept leviers et transmetteur posé dessus
export function leviers() {
  const g = G(banc(1, FORAGE)), gris = peinture('gris-bleu-transmetteur', 'castAlu', 0x5c6672, null, { roughness: 0.7 }), y = 1.4995, z = -0.018, o = G();
  // cylindre couché sur le devant de la plaque, bloc au bout droit, deux serre-câbles à ressort au bout gauche
  o.add(bloc(-0.075, 0.12, 1.4545, 1.4605, -0.05, 0.012, 'blackCast', 0.002), tourne([[0, -0.07], [0.02, -0.07], [0.026, -0.066], [0.028, -0.058], [0.028, 0.064], [0.026, 0.07], [0.014, 0.073], [0.014, 0.085], [0, 0.085]], gris, 'x', [0, y - 0.006, z], 32));
  o.add(T(S.box(0.058, 0.066, 0.056, 'zinc', { r: 0.003 }), [0.111, y - 0.006, z]), vis([[0.0905, y + 0.021, z + 0.028], [0.132, y - 0.033, z + 0.028]], 0.008, { axis: 'z', m: 'darkSteel' }), T(S.nut(0.026, 0.02, 'zinc'), [0.111, y + 0.036, z]), T(imprime('plaque-transmetteur', 0.036, 0.02, (c, W, H) => { c.fillStyle = '#444'; for (let i = 0; i < 4; i++) c.fillRect(W * 0.1, H * (0.16 + i * 0.2), W * (0.4 + 0.12 * (i % 3)), H * 0.08); }, { fond: '#d9d6c4' }), [0.02, y - 0.006, z + 0.0285]));
  g.add(poserBanc(1, o));
  const cables = [[-0.007, 0.01, [[-0.165, 1.44, 0.035], [-0.185, 1.28, 0.06], [-0.178, 1.12, 0.07], [-0.19, 1.05, 0.06]], [-0.2, 1.0, 0.045], [0.1, 1, 0], 'creme'], [-0.002, -0.011, [[-0.18, 1.45, -0.02], [-0.215, 1.35, -0.04], [-0.222, 1.2, -0.05]], [-0.222, 1.06, -0.06], [0, 1, 0], 'noir']];
  for (const [dy, dz, via, fin, d, sorte] of cables) {
    const A = V(surBanc(1, [-0.07, y - 0.006 + dy, z + dz])), D = V(dirBanc(-1, 0, 0)), q = V(surBanc(1, fin));
    g.add(versY(G(T(S.nut(0.0155, 0.009, 'zinc'), [0, 0.0045, 0]), T(S.spring(0.0068, 0.0017, 0.05, 9, 'darkSteel', { axis: 'y' }), [0, 0.034, 0]), T(S.nut(0.0135, 0.007, 'zinc'), [0, 0.061, 0])), A, D));
    g.add(mener(prise(A.clone().addScaledVector(D, 0.012), D), prise(q, dirBanc(...d)), 0.0044, via.map((p) => surBanc(1, p)), { sorte, droit: 11 }));
    // connecteur moulé au bas du câble, tenu au support du banc
    g.add(versY(G(T(S.cyl(0.0098, 0.05, 'plastic', { seg: 16 }), [0, -0.025, 0]), T(S.cyl(0.0118, 0.016, 'zinc', { seg: 16 }), [0, -0.05, 0])), q, dirBanc(...d)));
    g.add(poserBanc(1, bloc(-0.151, fin[0], fin[1] - 0.04, fin[1] - 0.028, fin[2] - 0.004, fin[2] + 0.004, 'zinc', 0.001)), poserBanc(1, bloc(-0.156, -0.146, fin[1] - 0.05, fin[1] - 0.018, -0.07, 0.05, 'zinc', 0.001)));
  }
  return g;
}

// ---------------------------------------------------------------- 16 : écussons du fabricant
function dessin(c, W, H, cadre) {
  const r = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x * W, y * H, w * W, h * H); };
  if (cadre) { c.strokeStyle = '#17181a'; c.lineWidth = W * 0.012; c.beginPath(); c.roundRect(W * 0.035, H * 0.03, W * 0.93, H * 0.94, W * 0.04); c.stroke(); }
  const y0 = cadre ? 0.3 : 0.12, k = cadre ? 0.32 : 0.76;
  const Y = (v) => y0 + v * k, txt = (t, x, y, px, f, col, larg) => { c.save(); c.translate(x * W, y * H); c.font = `${f} ${px * H}px "Arial Black", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const l = c.measureText(t).width; c.scale((larg * W) / l, 1); c.fillStyle = col; c.fillText(t, 0, 0); c.restore(); };
  r(0.2, Y(0.02), 0.56, k * 0.2, '#17181a'); txt('MACHINES', 0.48, Y(0.13), k * 0.18, 800, '#f2f1ec', 0.48);
  txt('R', 0.17, Y(0.52), k * 0.56, 900, '#17181a', 0.16); txt('GER', 0.68, Y(0.52), k * 0.56, 900, '#17181a', 0.48);
  // « O » rouge à marteau
  c.lineWidth = k * H * 0.105; c.strokeStyle = '#c0161c'; c.beginPath(); c.ellipse(W * 0.34, Y(0.52) * H, W * 0.07, k * H * 0.17, 0, 0, 7); c.stroke();
  c.save(); c.translate(W * 0.34, Y(0.52) * H); c.rotate(-0.7); c.fillStyle = '#17181a'; c.fillRect(-W * 0.013, -k * H * 0.22, W * 0.026, k * H * 0.5); c.fillRect(-W * 0.055, -k * H * 0.3, W * 0.11, k * H * 0.12); c.restore();
  r(0.24, Y(0.79), 0.52, k * 0.17, '#17181a'); txt('INTERNATIONAL', 0.5, Y(0.885), k * 0.14, 800, '#f2f1ec', 0.46);
  if (cadre) { c.save(); c.translate(W * 0.5, H * 0.78); c.rotate(0.7); c.fillStyle = '#17181a'; for (let i = 0; i < 8; i++) { c.rotate(PI / 4); c.fillRect(-W * 0.016, -W * 0.08, W * 0.032, W * 0.03); } c.beginPath(); c.arc(0, 0, W * 0.058, 0, 7); c.arc(0, 0, W * 0.026, 0, 7, true); c.fill(); c.fillRect(W * 0.03, -W * 0.018, W * 0.13, W * 0.036); c.restore(); }
  // poussière et coulures
  let s = 7; const h = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 170; i++) { const x = h() * W, y = h() * H, R = (0.04 + h() * 0.16) * W, g = c.createRadialGradient(x, y, 1, x, y, R); g.addColorStop(0, `rgba(134,124,104,${0.04 + h() * 0.12})`); g.addColorStop(1, 'rgba(134,124,104,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(92,78,58,${0.1 + h() * 0.25})`; c.fillRect(h() * W, h() * H, W * 0.004, H * (0.01 + h() * 0.05)); }
}
const FOND = '#dedbcf';
export function ecussons() {
  return [0, 1].map((k) => {
    const p = duBanc(k, [COFFRET[0] + DECAL, COFFRET[1], COFFRET[2] + 0.1311]);
    return T(G(T(imprime('porte-2500', 0.27, 0.335, (c, W, H) => dessin(c, W, H, true), { fond: FOND }), [p[0], p[1] + SOL, p[2]], [0, (28 * PI) / 180, 0])));
  });
}
/** Grand écusson de la cuve d'huile de marteau (flanc droit du réservoir). */
export const ecussonCuve = () => T(imprime('cuve-2500', 0.27, 0.165, (c, W, H) => dessin(c, W, H, false), { fond: FOND }), [-2.155, 1.315 + SOL, 0.6893]);
