// P185 « Decals Installation » 628-2448 : textes des désignations de la page 161, places de la page 160.
// Repère de la machine (P028) : les pièces de la cabine et des capots y sont à +0,26 m.
import { G, T, P, C, PI, imprime, dosPapier, S, THREE } from '../commun.js';
import { pointPente } from './console.js';
import { yAile } from './capots.js';
import { zFlanc, poseFlanc } from '../chassis/arriere.js';
import { CAB, FEUX } from './cabine.js';

const DX = 0.26;
const ecrire = (c, w, h, lignes, { x = 0.5, y0 = 0.14, y1 = 0.9, larg = 0.9, k = 0.72, gras = 800 } = {}) => { const n = lignes.length, p = (h * (y1 - y0)) / n; c.textAlign = 'center'; c.textBaseline = 'middle'; lignes.forEach((l, i) => { c.font = `${gras} ${p * k}px Arial, sans-serif`; c.fillText(l, w * x, h * y0 + p * (i + 0.52), w * larg); }); };
/** Plaque à bandeau : titre sur fond de couleur, texte dessous. */
const bandeau = (cle, w, h, titre, lignes, { t = '#d11a1f', ct = '#fff', f = '#f4f3ee', px = 5000 } = {}) => imprime(cle, w, h, (c, W, H) => { c.fillStyle = t; c.fillRect(0, 0, W, H * 0.34); c.fillStyle = ct; ecrire(c, W, H, [titre], { y0: 0.02, y1: 0.33, k: 0.78 }); c.fillStyle = '#141414'; ecrire(c, W, H, lignes, { y0: 0.38, y1: 0.97 }); c.strokeStyle = '#141414'; c.lineWidth = H * 0.025; c.strokeRect(0, 0, W, H); }, { fond: f, px });
/** Plaque à pictogramme : dessin à gauche, texte à droite (fond noir, encre jaune ou blanche). */
const picto = (cle, w, h, lignes, dessin, { f = '#121314', e = '#f2c21a', px = 4200 } = {}) => imprime(cle, w, h, (c, W, H) => { c.fillStyle = c.strokeStyle = e; c.lineWidth = H * 0.045; c.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1); c.save(); c.translate(H * 0.52, H * 0.5); dessin(c, H * 0.34); c.restore(); c.fillStyle = e; ecrire(c, W, H, lignes, { x: 0.5 + (H * 0.42) / W, larg: 0.9 - H / W, y0: 0.12, y1: 0.88 }); }, { fond: f, px });
const D = {
  goutte: (c, r) => { c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.3, -r * 0.4, r * 0.75, 0, r * 0.7, r * 0.4); c.arc(0, r * 0.35, r * 0.68, 0, PI); c.bezierCurveTo(-r * 0.75, 0, -r * 0.3, -r * 0.4, 0, -r); c.fill(); },
  pompe: (c, r) => { c.fillRect(-r * 0.7, -r * 0.8, r * 0.95, r * 1.6); c.clearRect(-r * 0.52, -r * 0.62, r * 0.6, r * 0.45); c.fillStyle = '#121314'; c.fillRect(-r * 0.52, -r * 0.62, r * 0.6, r * 0.45); c.beginPath(); c.lineWidth = r * 0.16; c.moveTo(r * 0.25, r * 0.4); c.lineTo(r * 0.6, r * 0.4); c.lineTo(r * 0.6, -r * 0.35); c.lineTo(r * 0.35, -r * 0.7); c.stroke(); },
  filtre: (c, r) => { c.beginPath(); c.moveTo(0, -r); c.lineTo(r, 0); c.lineTo(0, r); c.lineTo(-r, 0); c.closePath(); c.stroke(); c.setLineDash([r * 0.22, r * 0.16]); c.beginPath(); c.moveTo(0, -r * 0.9); c.lineTo(0, r * 0.9); c.stroke(); c.setLineDash([]); },
  graisse: (c, r) => { c.fillRect(-r * 0.9, -r * 0.18, r * 1.1, r * 0.42); c.fillRect(-r * 0.55, r * 0.2, r * 0.2, r * 0.55); c.fillRect(r * 0.2, -r * 0.06, r * 0.5, r * 0.16); c.beginPath(); c.arc(r * 0.85, r * 0.02, r * 0.16, 0, 7); c.fill(); },
  triangle: (c, r) => { c.beginPath(); c.moveTo(0, -r); c.lineTo(r, r * 0.8); c.lineTo(-r, r * 0.8); c.closePath(); c.stroke(); c.fillRect(-r * 0.09, -r * 0.4, r * 0.18, r * 0.65); c.beginPath(); c.arc(0, r * 0.52, r * 0.12, 0, 7); c.fill(); },
  chaud: (c, r) => { c.beginPath(); c.lineWidth = r * 0.16; for (const x of [-0.5, 0, 0.5]) { c.moveTo(x * r, r * 0.7); c.bezierCurveTo((x - 0.4) * r, r * 0.2, (x + 0.4) * r, -r * 0.2, x * r, -r * 0.75); } c.stroke(); },
};
/** Autocollant BTI (repère 20) : sigle « BTi » du flanc du réservoir, coordonnées du porteur dessous. */
const bti = () => imprime('bti-logo', 0.4, 0.56, (c, W, H) => {
  c.fillStyle = '#16181a'; c.fillRect(0, 0, W, H * 0.035); c.fillRect(0, H * 0.965, W, H * 0.035);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#c3161c'; c.font = `900 ${W * 0.4}px Arial Black, Arial, sans-serif`; c.fillText('BTi', W / 2, H * 0.4, W * 0.84); c.fillRect(W * 0.1, H * 0.44, W * 0.8, H * 0.018);
  c.fillStyle = '#16181a'; c.font = `800 ${W * 0.2}px Arial`; c.fillText('LP12', W / 2, H * 0.6); c.font = `700 ${W * 0.066}px Arial`; c.fillText('LOW PROFILE BASE CARRIER', W / 2, H * 0.68, W * 0.86);
}, { fond: '#e9e8e2', px: 2200 });
/** Bande ambre et argent de 2 po (ligne 22, au pouce) : damier réfléchissant en chevrons. */
const bande = (L) => imprime(`bande${L}`, L, 0.0508, (c, W, H) => { const p = H * 1.5; for (let i = -1, x = -p; x < W + p; x += p, i++) { c.fillStyle = i % 2 ? '#d5d7d6' : '#e08a12'; c.beginPath(); c.moveTo(x, H); c.lineTo(x + H, 0); c.lineTo(x + H + p, 0); c.lineTo(x + p, H); c.fill(); } c.strokeStyle = 'rgba(40,40,40,0.16)'; c.lineWidth = 1; for (let x = 0; x < W + H; x += H * 0.16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x - H, H); c.moveTo(x - H, 0); c.lineTo(x, H); c.stroke(); } }, { fond: '#d5d7d6', px: 1500 });
/** Pose d'une étiquette : centre p, normale n, haut h. */
function coller(o, p, n, h = [0, 1, 0]) {
  const z = new THREE.Vector3(...n).normalize(), y0 = new THREE.Vector3(...h), x = y0.clone().cross(z).normalize(), y = z.clone().cross(x);
  const g = G(o); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.position.set(...p).addScaledVector(z, 0.0009); return g;
}

export function P185(api, { machine = false } = {}) {
  // Planche vue seule : les étiquettes y flottent sans leur tôle, on voit aussi leur dos.
  const a = (ref, o, p, n, h, ecl = 0.08, opt = {}) => { const v = new THREE.Vector3(...n).normalize().multiplyScalar(ecl); api.part(ref, coller(machine ? o : dosPapier(o), p, n, h), v.toArray(), opt); };
  const con = ([x, y, z]) => [x - 3.22 + DX, y + 0.66, z + 0.057], NP = (() => { const p = pointPente(0, 0.7), q = pointPente(0, 0.7, 1); return q.map((v, i) => v - p[i]); })();
  // Tôles du cadre qui portent des étiquettes : flanc plat du réservoir hydraulique, bandeau haut du flanc gauche (ouvert de 9°).
  const ZR = 0.8877, OUV = 0.1566, hautG = (x) => [[x, 1.1905, -zFlanc(x / 0.0254) * 0.0254], [Math.sin(OUV), 0, -Math.cos(OUV)]];
  const nA = (s) => [0, 1, -s * 0.15], sur = (x, z) => [x, yAile(z) + 0.003, z];
  // Pan avant du réservoir gauche : dessiné d'aplomb, il suit le flanc ouvert ; ses étiquettes aussi (point → place, normale).
  const FG = poseFlanc(-1), panG = (p) => [new THREE.Vector3(...p).applyMatrix4(FG).toArray(), new THREE.Vector3(0.6, 0, -0.8).transformDirection(FG).toArray()];
  a('1', bandeau('d1', 0.15, 0.1, '⚠ WARNING', ['READ OPERATOR’S MANUAL', 'BEFORE OPERATING', 'WEAR SEAT BELT'], { t: '#ef7d10', ct: '#111' }), [CAB.face + 0.1635 + DX, FEUX.y, 0.27], [1, 0, 0]);
  a('2', bandeau('d2', 0.12, 0.028, 'STEER LEVER', ['◄ LEFT          RIGHT ►'], { t: '#141414', px: 9000 }), con(pointPente(-0.06, 0.8285)), NP);
  a('3', bandeau('d3', 0.085, 0.032, 'MAIN HYDRAULIC', ['PRESSURE'], { t: '#141414', px: 9000 }), con(pointPente(-0.237, 0.806)), NP);
  a('19', imprime('d19', 0.1, 0.062, (c, W, H) => { c.fillStyle = '#17181a'; ecrire(c, W, H, ['BTI  LP12'], { y0: 0.05, y1: 0.3 }); c.textAlign = 'left'; c.font = `600 ${H * 0.095}px Arial`; ['MODEL', 'SERIAL No.', 'WEIGHT', 'YEAR'].forEach((t, i) => { const y = H * (0.42 + i * 0.145); c.fillText(t, W * 0.06, y); c.strokeStyle = '#333'; c.lineWidth = H * 0.01; c.strokeRect(W * 0.42, y - H * 0.055, W * 0.52, H * 0.11); }); for (const [x, y] of [[0.03, 0.06], [0.97, 0.06], [0.03, 0.94], [0.97, 0.94]]) { c.beginPath(); c.arc(W * x, H * y, H * 0.022, 0, 7); c.fill(); } }, { fond: '#b9bcbd', px: 7000 }), [CAB.xf + 0.006 + DX, 1.1, 0.12], [1, 0, 0]);
  a('4', picto('d4', 0.09, 0.045, ['BATTERY', 'DISCONNECT'], (c, r) => { c.beginPath(); c.arc(0, 0, r * 0.8, -1.1, 4.25); c.stroke(); c.fillRect(-r * 0.1, -r, r * 0.2, r * 0.9); }), ...hautG(-0.9));
  a('6', bandeau('d6', 0.11, 0.06, 'DIESEL FUEL', ['WATER SEPARATOR'], { t: '#141414' }), sur(-2.24, -0.79), nA(-1), [0, 0, 1]);
  a('7', picto('d7', 0.14, 0.075, ['DIESEL', 'FUEL', 'ONLY'], D.pompe), [-2.21, 1.115, 0.967], [0, 0, 1]);
  a('8', picto('d8', 0.16, 0.08, ['HYDRAULIC', 'OIL'], D.goutte), [-0.56, 0.99, ZR], [0, 0, 1]);
  a('17', bandeau('d17', 0.14, 0.065, 'HYDRAULIC', ['RETURN FILTER'], { t: '#141414' }), [-0.78, 1.0, ZR], [0, 0, 1]);
  for (const s of [-1, 1]) a('9', picto('d9', 0.105, 0.05, ['GREASE PINS', 'WEEKLY'], D.graisse), [0.42, 0.51, s * 0.3016], [-0.5, 0, s * 0.866], [0, 1, 0], 0.08, { noLabel: s > 0 });
  a('10', picto('d10', 0.09, 0.045, ['GREASE PINS', 'WEEKLY'], D.graisse), ...hautG(-0.35));
  const art = () => picto('d11', 0.27, 0.1, ['WARNING', 'ARTICULATION AREA', 'KEEP CLEAR'], D.triangle, { f: '#e98a10', e: '#121314' }), art2 = () => picto('d11b', 0.15, 0.056, ['WARNING', 'ARTICULATION AREA', 'KEEP CLEAR'], D.triangle, { f: '#e98a10', e: '#121314' });
  for (const s of [-1, 1]) a('11', art(), [0.5, 0.742, s * 0.3478], [-0.5, 0, s * 0.866], [0, 1, 0], 0.08, { noLabel: s > 0 });
  a('11', art2(), ...panG([-0.56, 0.955, -0.774]), [0, 1, 0], 0.08, { noLabel: true }); a('11', art2(), [-0.62, 0.81, ZR], [0, 0, 1], [0, 1, 0], 0.08, { noLabel: true });
  a('12', bandeau('d12', 0.09, 0.046, 'HYDRAULIC', ['CLOSED LOOP TANK'], { t: '#141414' }), ...hautG(-0.78));
  a('13', bandeau('d13', 0.08, 0.045, 'HYDRAULIC', ['PRESSURE FILTER'], { t: '#141414' }), ...hautG(-0.47));
  a('14', bandeau('d14', 0.1, 0.05, 'FIRE SUPPRESSION', ['ACTUATOR']), sur(-1.2, -0.76), nA(-1), [0, 0, 1]);
  a('14', bandeau('d14b', 0.045, 0.03, 'FIRE', ['ACTUATOR'], { px: 12000 }), con([-0.2745, 0.89, -0.102]), [0, 0, 1], [0, 1, 0], 0.08, { noLabel: true });
  a('15', picto('d15', 0.11, 0.06, ['HYDRAULIC', 'OIL TANK'], D.goutte), sur(-1.36, -0.86), nA(-1), [0, 0, 1]);
  a('16', bandeau('d16', 0.045, 0.028, 'HYDRAULIC', ['PRESSURE FILTER'], { t: '#141414', px: 12000 }), [-1.07, 1.7496, 0.4595], [0, 0.198, 0.98], [0, 1, 0]);
  a('18', picto('d18', 0.1, 0.05, ['ENGINE', 'COOLANT'], D.chaud, { f: '#1d6b35', e: '#fff' }), [-1.16, 1.982, -0.285], [0, 1, 0], [0, 0, 1]);
  for (const s of [-1, 1]) a('20', bti(), [-3.195 + DX - 0.0, 1.06, s * 0.854], [0, 0, s], [0, 1, 0], 0.12, { noLabel: s > 0 });
  a('21', bandeau('d21', 0.12, 0.066, 'SPEED & BRAKE CONTROL', ['SPEED', 'BRAKE'], { t: '#141414' }), [-0.212, 1.39, 0.2], [1, 0, 0]);
  // Bandes : jupes et façade de la cabine, flancs et pans avant des réservoirs (192 po en tout).
  const b = [];
  for (const s of [-1, 1]) b.push([0.762, [-2.888, 0.487, s * 0.8425], [0, 0, s]]);
  b.push([1.0414, [CAB.face + DX, 0.735, 0], [-1, 0, 0]]);
  b.push([0.4, [-0.643, 0.52, ZR], [0, 0, 1]], [0.285, [-0.332, 0.52, 0.7922], [0.66, 0, 0.75]], [0.38, ...panG([-0.585, 0.44, -0.793])]);
  b.forEach(([L, p, n], i) => a('22', bande(L), p, n, [0, 1, 0], 0.08, { noLabel: i > 0 }));
  return { view: { dir: [-0.8, 0.6, 0.9] } };
}
