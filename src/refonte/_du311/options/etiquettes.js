// Autocollants et plaques des DU311 : etiquette(numero) rend l'étiquette à sa vraie taille, face vers +Z, centrée à l'origine.
// Les feuilles P014, P020, P022 n'ont pas d'illustration : dessins repris du manuel d'utilisation (U023 à U028), textes repris
// des désignations. Tailles : photos U104 et U046 (voir RELEVE.md) ; 85 × 140 mm écrit dans la liste.
import { THREE, S, M, T, G, fondre, mat, rr, tz, PI, bloc } from './base.js';
import { PICTOS, F, L, O, mot, triISO, rondBleu, poussiere, exclam, masque, lecteur, sandvik, LSANDVIK, du311 } from './pictos.js';

const ISO = 0.0762; // 3 po (U104 : 72 mm mesurés)
const mats = new Map(), geos = new Map();

/** Contour d'une étiquette, dans une boîte w × h centrée. */
function contour(forme, w, h) {
  if (forme === 'R' || forme === 'A') { const s = new THREE.Shape().absarc(0, 0, w / 2, 0, 2 * PI); if (forme === 'A') s.holes.push(new THREE.Path().absarc(0, 0, w * 0.268, 0, 2 * PI, true)); return s; }
  if (forme === 'T') {
    const k = (x, y) => [(x / 100 - 0.5) * w, h / 2 - (y / 100) * w], s = new THREE.Shape(), q = (a, b, c, d) => s.quadraticCurveTo(...k(a, b), ...k(c, d));
    s.moveTo(...k(42.6, 4.2)); q(50, -3.4, 57.4, 4.2); s.lineTo(...k(98.4, 75.5)); q(102, 86, 91, 88.8); s.lineTo(...k(9, 88.8)); q(-2, 86, 1.6, 75.5); s.lineTo(...k(42.6, 4.2)); return s;
  }
  return new THREE.Shape(rr(w, h, forme === 'C' ? Math.min(w, h) * 0.05 : 0.0008, 3).map((p) => new THREE.Vector2(...p)));
}
function feuille(forme, w, h) {
  const k = `${forme}${w}x${h}`;
  if (!geos.has(k)) {
    const g = forme === 'V' ? new THREE.PlaneGeometry(w, h) : new THREE.ShapeGeometry(contour(forme, w, h), forme === 'R' || forme === 'A' ? 48 : 6);
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    geos.set(k, g);
  }
  return geos.get(k);
}
/** Vinyle imprimé : dessin(ctx) dans une boîte de 100 de large. forme V : lettres découpées (fond absent). */
export function vinyle(cle, forme, w, h, dessin, px = 640) {
  if (!mats.has(cle)) {
    let m;
    if (typeof document === 'undefined') m = mat('white');
    else {
      const c = document.createElement('canvas'), k = px / Math.max(w, h); c.width = Math.round(w * k); c.height = Math.round(h * k);
      const g = c.getContext('2d'); g.scale(c.width / 100, c.width / 100); if (forme !== 'V') { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 100, 1000); } dessin(g, (100 * h) / w);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, ...(forme === 'V' ? { alphaTest: 0.5 } : {}) }); m.name = `vinyle-${cle}`;
    }
    mats.set(cle, m);
  }
  const o = new THREE.Mesh(feuille(forme, w, h), mats.get(cle)); o.userData.imprime = true; o.userData.taille = [w, h];
  return o;
}

// ---------------------------------------------------------------- textes
/** Coupe un texte en lignes, au plus près d'un rectangle, et l'écrit centré. */
function bloque(g, t, x, y, w, h, { c = '#15161a', gras = '700', max = 99 } = {}) {
  const mots = t.split(' '); let best = null;
  for (let n = 1; n <= 4; n++) {
    const cible = t.length / n, l = ['']; for (const m of mots) { if (l.length < n && l.at(-1) && l.at(-1).length + m.length / 2 > cible) l.push(m); else l.push(`${l.pop()} ${m}`.trim()); }
    g.font = `${gras} 10px Arial, "Liberation Sans", sans-serif`; const k = Math.min((w * 10) / Math.max(...l.map((q) => g.measureText(q).width)), h / (l.length * 1.12), max);
    if (!best || k > best.k * 1.02) best = { k, l };
  }
  best.l.forEach((q, i) => mot(g, q, x, y + (i - (best.l.length - 1) / 2) * best.k * 1.12, best.k, c, { al: 'center', gras }));
}
/** Plaque de commande blanche à deux trous (U104 : 20 × 79 mm), texte en long. */
const plaque = (num, texte, w = 0.079, h = 0.02) => {
  const ep = 0.0008, o = vinyle(num, 'P', w, h, (g, H) => {
    F(g, `M0 0H100V${H}H0Z`, '#f3f3ee'); L(g, `M1 1H99V${H - 1}H1Z`, 0.35, '#8a8b88'); for (const x of [4.6, 95.4]) { O(g, x, H / 2, 1.7, '#3b3b3b'); O(g, x, H / 2, 1.7, '#9a9a97', 0.4); }
    if (texte) bloque(g, texte, 50, H / 2, 82, H * 0.74, { max: H * 0.42 }); else mot(g, num, 50, H / 2, H * 0.3, '#33343a', { al: 'center' });
  });
  o.position.z = ep; const r = G(T(S.box(w, h, ep * 0.9, 'white', { r: 0.0003 }), [0, 0, ep * 0.45]), o); r.userData.taille = [w, h]; return r;
};
const DANGER = {
  poussiere_en: ['DUST HAZARD', ['Inhaling dust will cause', 'death or serious injury.', '', 'Always wear approved', 'respirators!']],
  poussiere_fr: ['RISQUE LIÉ AUX POUSSIÈRES', ["L'inhalation de poussières", 'provoquera la mort ou des', 'blessures graves.', '', 'Toujours porter des', 'masques filtrants agréés !']],
  diesel_en: ['DIESEL EMISSION HAZARD', ['Prolonged exposure to diesel particulate', 'emissions increases the risk of death and', 'of harmful effects on health.', '', 'Use and maintain the equipment according', 'to all instructions, procedures, laws and', 'regulations that apply.', '', 'Always wear approved personal', 'protective equipment.']],
  diesel_fr: ["RISQUE D'ÉMISSION DE PARTICULES DIESEL", ['Une exposition prolongée aux émissions', 'de particules diesel augmente le risque', "de décès et d'effets néfastes sur la santé.", '', "Utilisez et entretenez l'équipement", 'conformément à toutes les instructions,', 'procédures, législations et', 'réglementations applicables.', '', 'Portez toujours un équipement', 'de protection individuelle approuvé.']],
};
/** Étiquette DANGER de 85 × 140 mm (U023). */
const danger = (num, cle) => vinyle(num, 'C', 0.085, 0.14, (g, H) => {
  const [titre, lignes] = DANGER[cle], diesel = cle.startsWith('diesel'), f = diesel ? 'Georgia, "Liberation Serif", serif' : undefined;
  F(g, `M0 0H100V${H}H0Z`, '#fff'); L(g, `M2.5 3H97.5V${H - 3}H2.5Z M2.5 121.5H97.5`, 0.9); F(g, 'M3 3.4H97V20H3Z', '#e2231a'); L(g, 'M2.5 20H97.5', 0.9);
  triISO(g, 7, 6.2, 12.5, exclam); mot(g, 'DANGER', 58, 12.2, 13.4, '#fff', { al: 'center', gras: diesel ? '' : '700', f });
  bloque(g, titre, 50, diesel ? 31 : 32, 90, 18, { max: 9.4, gras: diesel ? '400' : '700' });
  const pas = diesel ? 6.6 : 8.6; lignes.forEach((t, i) => mot(g, t, 5, 48 + i * pas, diesel ? 4.6 : 6.9, '#1a1a1a', { gras: diesel ? '' : '700', f }));
  triISO(g, 8, 124, 40, poussiere); rondBleu(g, 54, 124, 36, diesel ? lecteur : masque); mot(g, num, 95, H - 5, 2.6, '#333', { al: 'right' });
}, 1000);
/** Étiquette de texte simple, blanche, coins arrondis (U028) ; lignes : corps illisible sur la photo, montré en traits. */
const avis = (num, titre, w, h, lignes = 0) => vinyle(num, 'C', w, h, (g, H) => {
  F(g, `M0 0H100V${H}H0Z`, '#f6f6f2'); L(g, `M1.6 1.6H98.4V${H - 1.6}H1.6Z`, 0.6);
  bloque(g, titre, 50, lignes ? H * 0.13 : H * 0.47, 88, lignes ? H * 0.14 : H * 0.62, { max: 14 });
  for (let i = 0; i < lignes; i++) L(g, `M7 ${H * (0.26 + (0.62 * i) / lignes)} H${i % 4 === 3 ? 55 : 93 - ((i * 7) % 9)}`, 1.1, '#8b8c8e'); mot(g, num, 96, H - 4.2, 2.6, '#333', { al: 'right' });
}, 800);

// ---------------------------------------------------------------- catalogue
export const CATALOGUE = {};
const def = (num, f) => { CATALOGUE[num] = f; };
for (const [num, [forme, d]] of Object.entries(PICTOS)) def(num, () => vinyle(num, forme, ISO, forme === 'T' ? ISO * 0.895 : ISO, (g) => d(g, num)));
def('55214888-C', () => danger('55214888-C', 'poussiere_en')); def('55214892-A', () => danger('55214892-A', 'poussiere_fr'));
def('BG01113564', () => danger('BG01113564', 'diesel_en')); def('BG01113567-A', () => danger('BG01113567-A', 'diesel_fr'));
/** Lettres découpées : largeur mesurée sur U046 (SANDVIK 0,57 m, DU311 0,22 m). */
const lettrage = (num, c, w, W, f) => def(num, () => vinyle(num, 'V', w, (w * 104) / W, (g) => { const k = 100 / W; g.scale(k, k); g.translate(0, 2); f(g, c); }, 1400));
const BLANC = '#f7f7f4', GRIS = '#77797b';
lettrage('CX033296', BLANC, 0.57, LSANDVIK, sandvik); lettrage('CX033307', GRIS, 0.57, LSANDVIK, sandvik);
lettrage('CX034020', BLANC, 0.22, 262, du311); lettrage('CX033308', BLANC, 0.285, 344, (g, c) => du311(g, c, 'T')); lettrage('CX033309', GRIS, 0.285, 344, (g, c) => du311(g, c, 'T'));
def('CX003602', () => avis('CX003602', 'ACCRA FEED SYSTEM', 0.2, 0.06)); def('CX026499', () => avis('CX026499', 'GRADEABILITY', 0.1, 0.075, 4)); def('CX029469', () => avis('CX029469', 'BRAKE TEST PROCEDURE', 0.127, 0.178, 18)); def('CX029187-ISO', () => avis('CX029187-ISO', 'DRIVER CONTROLS', 0.2, 0.127, 6));
for (const [n, t] of [['CX029194', 'MINE AIR FILTER'], ['CX029195', 'COMPRESSOR OIL FILTER'], ['CX029204', 'HYDRAULIC RETURN FILTER'], ['CX029205', 'HYDRAULIC RETURN FILTER'], ['CX029206', 'HYDRAULIC FILL PUMP'], ['CX029207', 'HYDRAULIC PRESSURE'], ['CX029208', 'ENGINE OIL LEVEL'], ['CX029209', 'ENGINE COOLANT LEVEL']]) def(n, () => avis(n, t, 0.1, 0.045));

/** Trousse CM19200-LK16 (P014) : [numéro, texte] dans l'ordre de la liste. Texte absent de la désignation : numéro seul. */
export const LK16 = [['CM19200-100', 'BRAKING CONTROL'], ['CM19200-284'], ['CM19200-285'], ['CM19200-286'], ['CM19200-287'], ['CM19200-304', 'CENTRALIZER'], ['CM19200-305', 'SLIPS'], ['CM19200-306', 'BREAKOUT'], ['CM19200-340', 'LEFT LOWER STINGER'], ['CM19200-341', 'LEFT UPPER STINGER'], ['CM19200-342', 'WATER PUMP'], ['CM19200-343', 'FEED'], ['CM19200-344', 'ROTATION'], ['CM19200-345', 'RIGHT UPPER STINGER'], ['CM19200-346', 'RIGHT LOWER STINGER'], ['CM19200-351', 'FORWARD ROTATION TORQUE'], ['CM19200-355', 'PULLDOWN PRESSURE'], ['CM19200-356', 'HOLDBACK PRESSURE'], ['CM19200-357', 'ROTATION PRESSURE'], ['CM19200-358', 'WATER PRESSURE'], ['CM19200-360', 'TRAM VALVE'], ['CM19200-361', 'REVERSE DRILLING'], ['CM19200-381', 'SLIDEOVER'], ['CM19200-385', 'MINE AIR PRESSURE'], ['CM19200-387', 'AIR RECEIVER PRESSURE'], ['CM19200-388', 'HYDRAULIC SYSTEM PRESSURE'], ['CM19200-389', 'DRILL AIR PRESSURE'], ['CM19200-390', 'HOLDBACK'], ['CM19200-391', 'PULLDOWN'], ['CM19200-398', 'COMPRESSOR OIL PRESSURE'], ['CM19200-399', 'AIR RECEIVER DRAIN'], ['CM19200-400', 'ENGINE OIL DRAIN'], ['CM19200-401', 'HYDRAULIC TANK DRAIN'], ['CM19200-402', 'ENGINE THROTTLE'], ['CM19200-403', '6 SEC TRAM VALVE'], ['CM19200-442', 'WASH WAND'], ['CM19200-443', 'DRILL'], ['CM19200-507', 'WATER INLET'], ['CM19200-510', 'MINE AIR IN'], ['CM19200-546', 'UPPER SLIDE OVER'], ['CM19200-547', 'LOWER SLIDE OVER'], ['CM19200-581', 'LOW MINE AIR PRESSURE'], ['CM19200-582', 'LOW MINE WATER PRESSURE'], ['CM19200-596', 'LOW COMPRESSOR OIL PRESSURE'], ['CM19200-748', 'R.C. BLOWDOWN'], ['CM19200-756', 'AIR INLET'], ['CM19200-935', 'V-30'], ['CP000850', 'WATER PUMP OIL DRAIN'], ['CX001053', 'PIPE CLAMP'], ['CX002183', 'PIPE ARM DUMP'], ['CX002184', 'PIPE ARM SWING'], ['CX005067', '110 VOLT'], ['CX005068', 'ARM SWING'], ['CX011046', 'HYDRAULIC FEED PRESSURE'], ['CX012061', 'FEED PRESSURE'], ['CX017246', 'COMPRESSOR OIL DRAIN'], ['CX019802', 'FWD ROT TORQUE ADJ'], ['CX019803', 'ROTATION PRESSURE'], ['CX019804', 'AIR RECEIVER PRESSURE'], ['CX019805', 'MINE AIR PRESSURE'], ['CX019806', 'COMPRESSOR OIL PRESSURE'], ['CX019807', 'HYD. SYSTEM PRESSURE'], ['CX019808', 'REVERSE DRILLING VALVE'], ['CX024804', 'FEED PRESSURE'], ['CX024805', 'WATER PRESSURE'], ['CX024808', 'FORWARD ROTATION HIGH'], ['CX024809', 'FORWARD ROTATION LOW'], ['CX025618', 'DRILL AIR PRESSURE'], ['CX026503', 'GREASE PORTS, SLIDEOVER'], ['CX028853', 'TRAM HIGH / LOW'], ['CX029609', 'HIGH PRESSURE AIR INLET']];
for (const [n, t] of LK16) def(n, () => plaque(n, t));

/** Inclinomètre à bille ±45° (U023) : boîtier plastique, tube courbe rempli, bille, graduations. */
def('CP006606', () => {
  const w = 0.108, h = 0.0395, g = [tz(rr(w, h, 0.007, 5), 0.009, M.blanc, { z: 0.0045, bevel: 0.001 })];
  const R = 0.066, pts = []; for (let i = 0; i <= 24; i++) { const a = -PI / 2 + ((i / 24 - 0.5) * 92 * PI) / 180; pts.push([Math.cos(a) * R, Math.sin(a) * R + 0.0585, 0.0095]); }
  const face = vinyle('CP006606', 'P', w * 0.98, h * 0.96, (c, H) => {
    const k = 100 / (w * 0.98), X = (x) => 50 + x * k, Y = (y) => H / 2 - y * k; F(c, `M0 0H100V${H}H0Z`, '#f3f3ee');
    for (let d = -45; d <= 45; d += 5) { const a = -PI / 2 + (d * PI) / 180, r0 = R + 0.004, r1 = r0 + (d % 10 ? 0.0012 : 0.002); L(c, `M${X(Math.cos(a) * r0)} ${Y(Math.sin(a) * r0 + 0.0585)} L${X(Math.cos(a) * r1)} ${Y(Math.sin(a) * r1 + 0.0585)}`, 0.5); if (d % 10 === 0) mot(c, String(Math.abs(d)), X(Math.cos(a) * (r1 + 0.0024)), Y(Math.sin(a) * (r1 + 0.0024) + 0.0585), 3.4, '#15161a', { al: 'center' }); }
  });
  face.position.z = 0.0092;
  g.push(S.tube(pts, 0.0031, 'zinc', { seg: 24, radial: 10 }), S.tube(pts.map(([x, y, z]) => [x, y, z + 0.0008]), 0.0027, 'safety', { seg: 24, radial: 10 }), S.ball(0.0025, 'black', { pos: [0, -0.0075, 0.0112] }));
  for (const s of [-1, 1]) g.push(S.cyl(0.0021, 0.0006, 'darkSteel', { axis: 'z', seg: 14, pos: [s * 0.033, 0.0095, 0.0096] }));
  const o = G(fondre(g), face); o.userData.taille = [w, h]; return o;
});
/** Étiquette à sa vraie taille, dos dans le plan z = 0, face vers +Z ; userData.taille = [largeur, hauteur] (m). */
export function etiquette(numero) {
  const f = CATALOGUE[numero]; if (!f) throw new Error(`Étiquette inconnue : ${numero}`);
  return f();
}

// ---------------------------------------------------------------- planches
/** Dispose des étiquettes en rangées sur un papier dorsal siliconé. l : [[repère, numéro, quantité]]. */
export function planche(api, l, { L: large = 0.62, jeu = 0.016, marge = 0.022, papier = true } = {}) {
  const items = l.flatMap(([ref, num, q]) => Array.from({ length: q }, (_, i) => { const o = etiquette(num); return { ref, i, o, t: o.userData.taille }; }));
  const rangs = [[]]; let x = 0;
  for (const it of items) { if (x && x + it.t[0] > large) { rangs.push([]); x = 0; } rangs.at(-1).push(it); x += it.t[0] + jeu; }
  const H = rangs.reduce((s, r) => s + Math.max(...r.map((i) => i.t[1])) + jeu, -jeu) + 2 * marge, W = large + 2 * marge;
  let y = H - marge;
  rangs.forEach((r, k) => {
    const h = Math.max(...r.map((i) => i.t[1])), tot = r.reduce((s, i) => s + i.t[0], 0), libre = r.length > 1 && k < rangs.length - 1 && tot > large * 0.6 ? (large - tot) / (r.length - 1) : jeu; let u = -large / 2;
    for (const it of r) { const o = G(it.o); o.position.set(u + it.t[0] / 2, y - h / 2, 0.0012); api.part(it.ref, o, [0, 0, 0.05 + 0.012 * (k % 3)], { noLabel: it.i > 0 }); u += it.t[0] + libre; }
    y -= h + jeu;
  });
  if (papier) api.add(T(tz(rr(W, H, 0.004, 3), 0.0008, mat('dorsal')), [0, H / 2, 0]));
  return [W, H];
}
