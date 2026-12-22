// Ajouts de l'unité 2500 vus sur les photos, hors du manuel : voyants du coffret électrique (11),
// silencieux d'air (12), banc de leviers (13), écussons (16). Repère de la vue d'ensemble (m).
import * as THREE from 'three';
import { S, G, T, P, PI, M, tourne, bloc, vis, imprime, tuyau, tz, conge } from '../cubex-mri-5200/outils.js';
import { cadran } from '../cubex-mri-5200/reservoir.js';
import { COFFRET, duBanc } from '../cubex-mri-5200/plancher.js';
import { prise } from '../_commun/raccords.js';
import { peinture } from '../_machines/peinture.js';
import { SOL, fixe, priseFixe } from './pose.js';
import { banc, poserBanc, surBanc, dirBanc, FORAGE } from './bancs.js';
import { mener, pendre, bouchon } from './gaines.js';
import { DECAL, etiquette } from './boyaux.js';

const V = (p) => new THREE.Vector3(...p);
const versY = (o, p, d) => { const g = G(o); g.position.copy(p.isVector3 ? p : V(p)); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), (d.isVector3 ? d.clone() : V(d)).normalize()); return g; };

// ---------------------------------------------------------------- 11 : voyants et écran du coffret électrique, vannes bouchées
export function cage() {
  const g = G();
  // vannes d'eau et d'air du réservoir : les boyaux du chantier (bleu, crème) ne font pas partie de la machine, orifices bouchés
  g.add(bouchon(priseFixe(VANNE_EAU, [-1, 0, 0]), 0.0175), bouchon(priseFixe(VANNE_AIR, [-1, 0, 0]), 0.0235));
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
  const pot = tourne([[0, 0.205], [0.132, 0.205], [0.1365, 0.2], [0.1365, 0.0], [0.1335, 0.0], [0.1335, 0.196], [0, 0.196]], brut, 'y', undefined, 44);
  g.add(T(pot, [x, y + 0.155, z]), T(S.cyl(0.0302, 0.25, brut, { seg: 28 }), [x, y + 0.215, z]), T(S.nut(0.074, 0.03, brut), [x, y + 0.11, z]), T(S.weldRing(0.1365, 0.004, brut), [x, y + 0.355, z]));
  for (let i = 0; i < 7; i++) g.add(T(S.torus(0.0305, 0.0012, brut), [x, y + 0.128 + i * 0.004, z]));
  // boyau tressé 2 po en U, du bas de la vanne au tuyau du réservoir
  g.add(etiquette(pendre(prise([x, y - 0.0945, z], [0, -1, 0]), prise(fixe([-1.6725, 1.4185, -0.69]), [0.37, -0.92, 0.13]), 0.031, { sorte: 'tresse', sol: 0.95, mou: 1.07, via: [[-1.16, 1.2, -0.79], [-1.3, 1.03, -0.77], [-1.48, 1.08, -0.74], [-1.6, 1.24, -0.71]] }), 'air-comprime', 'Air comprimé', 'Vanne trois voies', 'Tuyau d\'air du réservoir'));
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
    g.add(versY(G(T(S.nut(0.0155, 0.009, 'zinc'), [0, 0.0045, 0]), T(S.spring(0.0068, 0.0017, 0.05, 9, 'darkSteel', { axis: 'y', perTurn: 12, radial: 5 }), [0, 0.034, 0]), T(S.nut(0.0135, 0.007, 'zinc'), [0, 0.061, 0])), A, D));
    g.add(etiquette(mener(prise(A.clone().addScaledVector(D, 0.012), D), prise(q, dirBanc(...d)), 0.0044, via.map((p) => surBanc(1, p)), { sorte, droit: 11 }), 'commande', 'Câbles de commande', 'Transmetteur du banc 16', 'Connecteur du support'));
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
  // « O » : disque rouge à trois points blancs en diagonale (photos 1, 3)
  const rx = W * 0.085, ry = k * H * 0.225; c.fillStyle = '#c0161c'; c.beginPath(); c.ellipse(W * 0.34, Y(0.52) * H, rx, ry, 0, 0, 7); c.fill();
  c.fillStyle = '#f2f1ec'; for (const q of [-1, 0, 1]) { c.beginPath(); c.arc(W * 0.34 + q * rx * 0.42, Y(0.52) * H - q * ry * 0.42, W * 0.0155, 0, 7); c.fill(); }
  r(0.24, Y(0.79), 0.52, k * 0.17, '#17181a'); txt('INTERNATIONAL', 0.5, Y(0.885), k * 0.14, 800, '#f2f1ec', 0.46);
  if (cadre) {   // ronds de commande : marteau dans un cercle en haut ; en bas, engrenage à clé (banc de gauche) ou goutte cerclée (droite)
    c.strokeStyle = c.fillStyle = '#17181a'; c.lineCap = 'round';
    const rond = (y) => { c.lineWidth = W * 0.016; c.beginPath(); c.arc(W * 0.5, y * H, W * 0.085, 0, 7); c.stroke(); };
    rond(0.17); c.lineWidth = W * 0.024; c.beginPath(); c.moveTo(W * 0.515, H * 0.135); c.lineTo(W * 0.515, H * 0.19); c.arc(W * 0.493, H * 0.19, W * 0.022, 0, Math.PI * 0.85); c.stroke();
    if (cadre === 2) { rond(0.81); c.lineWidth = W * 0.02; c.beginPath(); c.moveTo(W * 0.5, H * 0.775); c.lineTo(W * 0.5, H * 0.845); c.stroke(); c.beginPath(); c.arc(W * 0.5, H * 0.82, W * 0.03, 0, 7); c.fill(); }
    else { c.save(); c.translate(W * 0.48, H * 0.79); for (let i = 0; i < 8; i++) { c.rotate(PI / 4); c.fillRect(-W * 0.015, -W * 0.082, W * 0.03, W * 0.03); } c.lineWidth = W * 0.022; c.beginPath(); c.arc(0, 0, W * 0.05, 0, 7); c.stroke(); c.rotate(PI / 4); c.fillRect(W * 0.03, -W * 0.014, W * 0.12, W * 0.028); c.restore(); }
  }
  // poussière et coulures
  let s = 7; const h = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 170; i++) { const x = h() * W, y = h() * H, R = (0.04 + h() * 0.16) * W, g = c.createRadialGradient(x, y, 1, x, y, R); g.addColorStop(0, `rgba(134,124,104,${0.04 + h() * 0.12})`); g.addColorStop(1, 'rgba(134,124,104,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(92,78,58,${0.1 + h() * 0.25})`; c.fillRect(h() * W, h() * H, W * 0.004, H * (0.01 + h() * 0.05)); }
}
const FOND = '#dedbcf';
export function ecussons() {
  return [0, 1].map((k) => {
    const p = duBanc(k, [COFFRET[0] + DECAL, COFFRET[1], COFFRET[2] + 0.1311]);
    return T(G(T(imprime(`porte-2500-${k}`, 0.27, 0.335, (c, W, H) => dessin(c, W, H, k + 1), { fond: FOND }), [p[0], p[1] + SOL, p[2]], [0, (28 * PI) / 180, 0])));
  });
}
/** Grand écusson de la cuve d'huile de marteau (flanc droit du réservoir). */
export const ecussonCuve = () => T(imprime('cuve-2500', 0.27, 0.165, (c, W, H) => dessin(c, W, H, false), { fond: FOND }), [-2.155, 1.315 + SOL, 0.6893]);
