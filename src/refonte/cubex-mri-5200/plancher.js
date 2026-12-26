// F09 : plancher (plaque principale), compresseur d'appoint 99AX et sa transmission, distributeurs et coffrets de jonction.
import { S, cordonRond, THREE, M, G, T, P, PI, rad, V, fondre, rr, arc, conge, tz, tx, ty, bloc, hss, pliage, vis, visDir, tourne, soud, tuyau, boyauPts, raccord, vanne, coude, texte, autocollant, versAxe, geoDe, barre } from './outils.js';
import { refoulement } from './boyaux.js';

export const BO = { x: -0.572, y: 1.172 };                  // axe du vilebrequin
export const BANC = [[-0.95, 0.56], [-0.435, 0.572]];       // pied (x, z) des bancs : mise en place, forage
export const LACET = rad(28);                               // les bancs font face à l'opérateur, tournés de 28° (modèle SolidWorks)

/** Cylindre à ailettes et sa culasse, le long de +Y depuis le carter. */
function cylindre(h, k = 1) {
  const g = G(T(S.cyl(0.058 * k, h, M.fonteR, { seg: 28 }), [0, h / 2, 0]), T(S.box(0.15 * k, 0.018, 0.15 * k, M.fonteR, { r: 0.004 }), [0, 0.009, 0]));
  const n = Math.round(h / 0.0165);
  for (let i = 1; i < n; i++) g.add(T(S.box(0.152 * k, 0.0048, 0.152 * k, M.fonteR, { r: 0.0022 }), [0, 0.02 + (i * (h - 0.026)) / n, 0]));
  g.add(vis([[0.062, 0.018, 0.062], [-0.062, 0.018, 0.062], [0.062, 0.018, -0.062], [-0.062, 0.018, -0.062]].map(([a, b, c]) => [a * k, b, c * k]), 0.011, { m: 'darkSteel' }));
  // culasse : corps, chapelles de clapets, bride d'aspiration (-Z) et de refoulement (+Z)
  g.add(T(S.box(0.158 * k, 0.05, 0.165 * k, M.fonteR, { r: 0.012 }), [0, h + 0.022, 0]), T(S.box(0.12 * k, 0.045, 0.12 * k, M.fonteR, { r: 0.014 }), [0, h + 0.06, 0]));
  for (const x of [-0.034, 0.034]) g.add(T(S.cyl(0.026, 0.02, M.fonteR, { seg: 20 }), [x * k, h + 0.088, 0.018]), T(S.nut(0.022, 0.012, 'darkSteel'), [x * k, h + 0.104, 0.018]));
  g.add(vis([[0.065, 0, 0.07], [-0.065, 0, 0.07], [0.065, 0, -0.07], [-0.065, 0, -0.07], [0.068, 0, 0], [-0.068, 0, 0]].map(([a, , c]) => [a * k, h + 0.047, c * k]), 0.0127, { m: 'darkSteel' }));
  for (const s of [1, -1]) g.add(T(S.box(0.085, 0.07, 0.02, M.fonteR, { r: 0.004 }), [0, h + 0.03, s * 0.092 * k]), vis([[0.032, h + 0.054, s * 0.102 * k], [-0.032, h + 0.054, s * 0.102 * k], [0.032, h + 0.006, s * 0.102 * k], [-0.032, h + 0.006, s * 0.102 * k]], 0.0095, { axis: s > 0 ? 'z' : '-z', m: 'darkSteel' }));
  return g;
}
export const TETES = [[rad(57), 0.115, -0.09], [0, 0.17, -0.02], [rad(-57), 0.115, -0.09]].map(([a, h, z]) => ({ a, h, z: z - 0.4 }));  // gauche (arrière), centre, droite (avant)
/** Point d'une culasse (repère du cylindre) dans la machine. */
export const surTete = ({ a, h, z }, [x, y, dz]) => { const r = 0.15 + h + y; return [BO.x + x * Math.cos(a) - r * Math.sin(a), BO.y + x * Math.sin(a) + r * Math.cos(a), z + dz]; };
function compresseur() {
  const m = M.fonteR, c = [BO.x, BO.y];
  const g = G(
    // carter en trapèze arrondi, patins, porte ronde boulonnée côté +Z, portée de vilebrequin côté volant
    T(tz(conge([[-0.17, -0.212, 0.015], [-0.135, -0.1], [-0.155, 0.02, 0.05], [-0.11, 0.14, 0.03], [0.11, 0.14, 0.03], [0.155, 0.02, 0.05], [0.135, -0.1], [0.17, -0.212, 0.015]].reverse()), 0.25, m, { bevel: 0.004 }), [...c, -0.47]),
    T(S.cyl(0.128, 0.03, m, { axis: 'z', seg: 48 }), [c[0], c[1] - 0.02, -0.33]), T(S.cyl(0.05, 0.035, m, { axis: 'z', seg: 32 }), [c[0], c[1] - 0.02, -0.312]),
    vis(arc(c[0], c[1] - 0.02, 0.114, 15, 345, 11).map(([x, y]) => [x, y, -0.315]), 0.0095, { axis: 'z', m: 'darkSteel' }),
    vis(arc(c[0], c[1] - 0.02, 0.036, 0, 300, 5).map(([x, y]) => [x, y, -0.2945]), 0.008, { axis: 'z', m: 'darkSteel' }),
    T(S.cyl(0.085, 0.05, m, { axis: 'z', seg: 40 }), [...c, -0.615]), T(S.cyl(0.029, 0.13, 'steel', { axis: 'z', seg: 24 }), [...c, -0.69]),
    ...[-1, 1].map((s) => T(S.box(0.065, 0.022, 0.29, m, { r: 0.004 }), [c[0] + s * 0.175, 0.943, -0.47])),
    vis([-1, 1].flatMap((s) => [-0.36, -0.58].map((z) => [c[0] + s * 0.188, 0.954, z])), 0.0159),
  );
  for (const t of TETES) { const o = cylindre(t.h); g.add(T(G(T(o, [0, 0.15, 0])), [BO.x, BO.y, t.z], [0, 0, t.a])); }
  // refroidisseur intermédiaire et reniflard, jauge d'huile, déchargeurs, tubes de cuivre et d'acier
  g.add(T(G(...Array.from({ length: 9 }, (_, i) => T(S.box(0.11, 0.005, 0.085, m, { r: 0.002 }), [0, i * 0.018, 0])), T(S.box(0.085, 0.17, 0.065, m), [0, 0.072, 0])), [BO.x - 0.175, BO.y + 0.21, -0.37], [0, 0, 0.16]));
  g.add(T(S.cyl(0.0125, 0.22, m, { seg: 16 }), [BO.x + 0.155, BO.y + 0.24, -0.34]), T(S.cyl(0.02, 0.012, 'zinc', { seg: 16 }), [BO.x + 0.155, BO.y + 0.355, -0.34]), T(S.cyl(0.019, 0.075, m, { seg: 18 }), [BO.x + 0.185, BO.y + 0.22, -0.335]));
  const cu = (p, r = 0.0045, mm = 'black') => tuyau(p, r, mm, { rc: 0.03, radial: 8 });
  // bossages des déchargeurs : les petits boyaux partent du té de la culasse du centre (photo), voir boyaux.js
  for (const [t, x] of [[TETES[0], 0.03], [TETES[1], 0.03], [TETES[2], -0.03]]) g.add(T(S.cyl(0.0105, 0.014, 'zinc', { seg: 14 }), surTete(t, [x, 0.1015, 0.03]), [0, 0, t.a]));
  for (let i = 0; i < 3; i++) g.add(cu([[BO.x - 0.13 - i * 0.03, BO.y + 0.22, -0.32], [BO.x - 0.115 - i * 0.03, BO.y + 0.05, -0.305 + i * 0.006], [BO.x - 0.02 - i * 0.014, BO.y - 0.02, -0.29]], 0.005, i === 1 ? 'copper' : 'darkSteel'));
  g.add(cu([[BO.x + 0.01, BO.y - 0.03, -0.29], [BO.x + 0.06, BO.y - 0.17, -0.292], [BO.x + 0.02, 0.965, -0.31]], 0.006), T(S.nut(0.022, 0.03, 'zinc', { axis: 'x' }), [BO.x + 0.02, 0.965, -0.312]));
  g.add(T(S.nameplate(0.07, 0.04), [BO.x + 0.09, BO.y - 0.165, -0.3435]));
  return g;
}
/** Volant à trois gorges et six bras. */
function volant() {
  const z = -0.755;
  const g = G(tourne([[0.29, -0.04], [0.345, -0.04], [0.352, -0.036], [0.352, -0.028], [0.334, -0.022], [0.334, -0.014], [0.352, -0.009], [0.352, -0.004], [0.334, 0.002], [0.334, 0.01], [0.352, 0.015], [0.352, 0.02], [0.334, 0.026], [0.334, 0.034], [0.352, 0.04], [0.29, 0.04], [0.285, 0], [0.29, -0.04]], 'blackCast', 'z', undefined, 72),
    S.shell(0.062, 0.029, 0.085, 'blackCast', { axis: 'z', seg: 36 }));
  for (let i = 0; i < 6; i++) g.add(T(G(tz([[-0.03, 0.05], [0.03, 0.05], [0.021, 0.292], [-0.021, 0.292]], 0.026, 'blackCast', { bevel: 0.004 })), null, [0, 0, (i * PI) / 3 + 0.2]));
  g.add(vis(arc(0, 0, 0.044, 0, 240, 2).map(([x, y]) => [x, y, -0.0425]), 0.0095, { axis: '-z', m: 'darkSteel' }));
  return T(g, [BO.x, BO.y, z]);
}
/** Courroies C (trois) de la poulie du moteur au volant. */
function courroies(P1, R1) {
  const o = [], c1 = P1, c2 = [BO.x, BO.y], R2 = 0.35, dx = c2[0] - c1[0], dy = c2[1] - c1[1], D = Math.hypot(dx, dy), b = Math.atan2(dy, dx), g = Math.asin((R2 - R1) / D);
  const pts = [...Array.from({ length: 15 }, (_, i) => { const a = b - PI / 2 - g + ((-PI + 2 * g) * i) / 14; return [c1[0] + R1 * Math.cos(a), c1[1] + R1 * Math.sin(a)]; }), ...Array.from({ length: 31 }, (_, i) => { const a = b + PI / 2 + g - ((PI + 2 * g) * i) / 30; return [c2[0] + R2 * Math.cos(a), c2[1] + R2 * Math.sin(a)]; })];
  for (const z of [-0.773, -0.749, -0.725]) { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, z)), true, 'centripetal'); o.push(new THREE.Mesh(new THREE.TubeGeometry(c, 90, 0.0085, 6, true), S.box(1, 1, 1, 'rubber').material)); }
  return G(o);
}

/** Rangs d'un banc et ses orifices (repère local, vers l'arrière) : colonnes A et B de sept rangs, P et T au pied, P2 en tête. */
export const rang = (i) => 0.985 + 0.0545 * (i + 0.5);
const XL = -0.103;                // leviers en façade (option facade), à gauche du coffret
const XB = 0.045, ZB = -0.168;   // milieu du corps (les leviers sortent des modules de gauche), face arrière
export const orifice = (c, i = 0) => ({ A: [XB - 0.026, rang(i), ZB], B: [XB + 0.026, rang(i), ZB], P: [XB - 0.029, 0.96, ZB], T: [XB + 0.029, 0.96, ZB], P2: [XB, 1.391, ZB], LS: [XB, 0.96, ZB] })[c];
/**
 * Banc de distribution vertical : n tranches PVG. Photo de l'arrière : les orifices A et B sont sur la face opposée aux
 * leviers, les modules à levier (deux bouchons) sur le flanc gauche, les modules électriques en pointe sur le flanc droit.
 */
function banc(n, vides = [], facade = false) {
  const g = G(), h = 0.0545, y0 = 0.985, m = 'blackCast';
  g.add(T(S.box(0.118, 0.05, 0.13, m, { r: 0.004 }), [XB, 0.9595, -0.09]), T(S.box(0.118, 0.05, 0.13, m, { r: 0.004 }), [XB, y0 + h * n + 0.0255, -0.09]));
  g.add(bloc(XB - 0.054, XB + 0.054, 0.936, y0 + h * n + 0.049, ZB, -0.154, m, 0.002));
  const leviers = G();
  for (let i = 0; i < n; i++) {
    const y = rang(i);
    g.add(T(S.box(0.115, h - 0.003, 0.13, m, { r: 0.003 }), [XB, y, -0.09]));
    // module électrique en pointe, connecteur
    g.add(T(ty(conge([[0, -0.05], [0.045, -0.05, 0.006], [0.076, 0, 0.006], [0.045, 0.05, 0.006], [0, 0.05]]), h - 0.006, M.nylon), [XB + 0.0575, y, -0.09]), T(S.cyl(0.0085, 0.022, 'black', { axis: 'x', seg: 12 }), [XB + 0.137, y, -0.09]));
    // module à levier : boîtier, nervure en biais, deux bouchons, oreille du levier
    g.add(T(S.box(0.044, 0.036, 0.078, m, { r: 0.006 }), [XB - 0.079, y, -0.08]), T(S.box(0.03, 0.012, 0.05, m, { r: 0.003 }), [XB - 0.07, y + 0.014, -0.125], [0.7, 0, 0]));
    for (const z of [-0.063, -0.092]) g.add(T(S.nut(0.013, 0.009, 'darkSteel', { axis: 'x' }), [XB - 0.104, y, z]));
    if (vides.includes(i)) continue;
    if (facade) { // photo du banc : rotule derrière la fente, tige zinguée, longue poignée noire ; chacun pend à sa façon, à gauche du coffret
      const a = (i < 2 ? 0.1 + 0.08 * i : 0.3) + 0.05 * Math.sin(i * 2.3 + n), l = 0.03 * Math.sin(i * 1.7 + 1);
      leviers.add(barre([XB - 0.1, y, -0.05], [XL, y, -0.05], 0.007, 'darkSteel', 12), T(G(T(S.cyl(0.0105, 0.055, m, { axis: 'z', seg: 14 }), [0, 0, -0.018]), barre([0, 0, 0.005], [0, 0, 0.115], 0.005, 'zinc', 10), P(tourne([[0, 0], [0.0085, 0.001], [0.011, 0.012], [0.0125, 0.05], [0.0145, 0.092], [0.0125, 0.102], [0, 0.104]], 'plastic', 'y', undefined, 18), [0, 0, 0.108], [PI / 2, 0, 0])), [XL, y, -0.02], [a, l, 0]));
      continue;
    }
    leviers.add(T(G(T(S.box(0.012, 0.024, 0.04, m, { r: 0.004 }), [0, 0, -0.012]), T(S.cyl(0.009, 0.018, 'darkSteel', { axis: 'x', seg: 14 }), [0, 0, -0.018]), barre([0, 0, 0.004], [0, 0.014, 0.095], 0.004, 'zinc', 8), P(tourne([[0, 0], [0.007, 0], [0.0095, 0.01], [0.0115, 0.055], [0.009, 0.066], [0, 0.067]], 'plastic', 'y', undefined, 14), [0, 0.0135, 0.092], [PI / 2 - 0.16, 0, 0])), [-0.03, y, -0.015]));
  }
  g.add(leviers);
  return g;
}
/** Support en C (tôle pliée de 8 mm) ; façade percée de trous oblongs aux leviers, étiquettes blanches des photos. */
export const Y0 = 0.926, Y1 = 1.454;
function support(noms, facade = false) {
  const larg = 0.36, x0 = -0.15;
  const fentes = noms.map((_, i) => rr(facade ? 0.062 : 0.05, 0.022, 0.01, 4, facade ? XL : -0.03, 0.985 + 0.0545 * (i + 0.5) + (facade ? -0.008 : 0.002)).reverse());
  const f = G(tz(rr(larg, Y1 - Y0 - 0.02, 0.003, 1, x0 + larg / 2, (Y0 + Y1) / 2), 0.008, 'red', { z: 0.002, trous: [...fentes, [0.12, 1.4, 0.012], [0.165, 1.4, 0.012], [0.12, 1.355, 0.012]] }),
    tx(pliage([[-0.2, Y0 + 0.004], [0.002, Y0 + 0.004], [0.002, Y0 + 0.02]], 0.008, 0.012), larg, 'red', { x: x0 + larg / 2 }), tx(pliage([[-0.2, Y1 - 0.004], [0.002, Y1 - 0.004], [0.002, Y1 - 0.02]], 0.008, 0.012), larg, 'red', { x: x0 + larg / 2 }),
    vis([[x0 + 0.03, Y0 + 0.008, -0.17], [x0 + larg - 0.03, Y0 + 0.008, -0.17], [x0 + 0.03, Y0 + 0.008, -0.04], [x0 + larg - 0.03, Y0 + 0.008, -0.04]], 0.0127));
  if (facade) { // étiquettes gravées vissées au-dessus de chaque fente (photo du banc)
    noms.forEach((n, i) => { if (!n) return; const y = 0.985 + 0.0545 * (i + 0.5) + 0.0165; f.add(T(S.box(0.08, 0.0145, 0.0012, 'white'), [XL, y, 0.0066]), T(texte(n, 0.0785, 0.0135, { cadre: false }), [XL, y, 0.0076]), ...[-1, 1].map((s) => T(S.cyl(0.002, 0.0012, 'darkSteel', { axis: 'z', seg: 8 }), [XL + s * 0.036, y, 0.0078]))); });
    return f;
  }
  noms.forEach((n, i) => { if (!n) return; const y = 0.985 + 0.0545 * (i + 0.5) + 0.0225; f.add(T(S.box(0.086, 0.0155, 0.0015, 'white'), [-0.095, y - 0.02, 0.0068]), T(texte(n, 0.084, 0.0145), [-0.095, y - 0.02, 0.0079])); });
  return f;
}
/** Coffret de jonction 0,28 × 0,36 : couvercle à recouvrement, pattes, autocollant (photos), presse-étoupes. */
function coffret(titre) {
  const g = G(T(S.box(0.285, 0.35, 0.105, 'lightGrey', { r: 0.007 }), [0, 0, 0.0525]), T(S.box(0.293, 0.358, 0.026, 'lightGrey', { r: 0.008 }), [0, 0, 0.117]), T(S.box(0.28, 0.345, 0.003, 'rubber'), [0, 0, 0.1035]));
  for (const y of [-0.17, 0.17]) for (const x of [-0.09, 0.09]) g.add(tz([...arc(x, y + Math.sign(y) * 0.02, 0.013, y > 0 ? 0 : 180, y > 0 ? 180 : 360, 8), [x + Math.sign(-y) * 0.013, y], [x + Math.sign(y) * 0.013, y]], 0.004, 'lightGrey', { z: 0.002, trous: [[x, y + Math.sign(y) * 0.02, 0.004]] }));
  for (const y of [-0.12, 0.12]) g.add(T(S.box(0.018, 0.04, 0.012, 'zinc', { r: 0.002 }), [0.149, y, 0.112]));
  g.add(T(autocollant(0.13), [0, 0.045, 0.1304]), T(texte(titre, 0.17, 0.02), [0, -0.075, 0.1304]));
  for (let i = 0; i < 5; i++) g.add(T(G(T(S.nut(0.026, 0.01, 'black', { axis: 'x' }), [-0.148, 0, 0]), T(S.cyl(0.0095, 0.02, 'black', { axis: 'x', seg: 12 }), [-0.162, 0, 0])), [0, -0.12 + i * 0.05, 0.05]));
  return g;
}
export const PRISE = [0.02, -0.19, 0.055];   // prise du câble de la console, sous le coffret 10
const poseBanc = (k, o) => T(G(o), [BANC[k][0], 0, BANC[k][1]], [0, LACET, 0]);
export const duBanc = (k, [x, y, z]) => [BANC[k][0] + x * Math.cos(LACET) + z * Math.sin(LACET), y, BANC[k][1] - x * Math.sin(LACET) + z * Math.cos(LACET)];
export const COFFRET = [0.075, 1.205, 0.03];

/** soude : cordons, platines et trous de fixation dessinés (modèle de type). */
function plaque(soude = false) {
  const xc = -0.452, zc = -0.005;
  // découpes aux coins arrondis : profil complet en une extrusion
  const p = ty(rr(1.838, 1.676, 0.045, 6, xc, zc), 0.0254, 'red', { y: 0.8305, trous: [rr(0.42, 0.48, 0.03, 4, -1.11, 0.06), rr(0.42, 0.48, 0.03, 4, -0.62, 0.06), rr(0.075, 0.2, 0.012, 3, 0.365, 0.33), rr(0.14, 0.1, 0.02, 4, 0.36, -0.55)].map((c) => c.reverse()) });
  const g = G(p);
  // glissières de tension du compresseur, cales du moteur, longrines des bancs
  for (const z of [-0.6675, -0.2625]) g.add(hss([-0.903, 0.8685, z], [-0.327, 0.8685, z], 0.051, 0.051, 'red', { creux: true }), T(tx([[-0.019, 0.894], [0.019, 0.894], [0.019, 0.9], [-0.013, 0.9], [-0.013, 0.932], [-0.019, 0.932]], 0.576, 'red', { x: -0.615 }), [-0.615, 0, z]));
  for (const x of [-0.105, 0.33]) g.add(bloc(x - 0.045, x + 0.045, 0.843, 0.862, -0.48, 0.05, 'red', 0.002));
  g.add(T(S.cyl(0.0125, 0.68, 'darkSteel', { axis: 'x', seg: 16 }), [-0.68, 0.866, -0.46]), T(S.nut(0.038, 0.022, 'darkSteel', { axis: 'x' }), [-1.02, 0.866, -0.46]), bloc(-0.93, -0.915, 0.843, 0.905, -0.5, -0.42, 'red'));
  for (const k of [0, 1]) for (const x of [-0.12, 0.17]) g.add(poseBanc(k, tx(conge([[-0.225, 0.843], [0.03, 0.843], [-0.02, 0.9255], [-0.225, 0.9255]], 0.004), 0.05, 'red', { x })));
  g.add(vis([[-1.33, 0.843, -0.79], [-1.33, 0.843, 0.78], [0.42, 0.843, -0.79], [0.42, 0.843, 0.78], [-1.355, 0.843, 0.44], [-0.87, 0.843, 0.44], [0.433, 0.843, 0.44], [-1.355, 0.843, -0.45], [-0.87, 0.843, -0.3], [0.433, 0.843, -0.45]], 0.0159));
  if (soude) {
    for (const k of [0, 1]) for (const x of [-0.12, 0.17]) g.add(poseBanc(k, G(...[1, -1].map((s) => soud([[x + s * 0.026, 0.8445, -0.22], [x + s * 0.026, 0.8445, 0.022]], 0.008)), T(S.box(0.1, 0.006, 0.05, 'red', { r: 0.0015 }), [x, 0.846, -0.2]))));
    for (const z of [-0.6675, -0.2625]) g.add(soud([[-0.9, 0.8445, z + 0.0265], [-0.33, 0.8445, z + 0.0265]], 0.008));
    for (const x of [-0.105, 0.33]) for (const s of [1, -1]) g.add(soud([[x + s * 0.046, 0.8445, -0.47], [x + s * 0.046, 0.8445, 0.04]], 0.007));
    // chant de la plaque : cordon des traverses du dessous, le long du bord droit
    for (const x of [-1.2, -0.65, -0.1, 0.32]) g.add(soud([[x - 0.05, 0.8175, 0.5], [x + 0.05, 0.8175, 0.5]], 0.009));
  }
  return g;
}

/** facade : leviers et étiquettes à gauche des coffrets, comme sur la photo du banc et le dessin (modèle de type). */
export const F09 = (api, { aspiration = true, boyaux = true, facade = false } = {}) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(o), e, opt);
  pt(1, plaque(facade), [0, 0, 0], { labelAt: [-1.2, 0.85, -0.7] });
  api.part('F10', api.sub('F10'), [0.35, 0.3, 0.1]);   // avant les boyaux : F10 fixe les orifices des pompes
  // Compresseur
  pt(22, ty(rr(0.44, 0.42, 0.006, 2, -0.567, -0.477), 0.03, 'red', { y: 0.915 }), [0, 0.3, 0]);
  pt(21, compresseur(), [0, 0.62, 0], { labelAt: [BO.x, 1.55, -0.33] });
  pt(24, G(volant(), courroies([0.112, 1.112], 0.108)), [-0.05, 0.55, -0.55]);
  // Garde-courroies : flanc, champ plié, regard rond en tôle perforée
  const c = [[-0.918, 0.82], ...arc(BO.x, 1.13, 0.346, 180, 72, 14), ...arc(0.17, 1.17, 0.125, 72, 0, 8), [0.295, 0.82]];
  const rg = 0.205, regard = [BO.x + 0.005, 1.155];
  const garde = G(tz(c.slice().reverse(), 0.004, 'black', { z: -0.843, trous: [[...regard, rg]] }));
  if (facade) garde.add(champ(c, -0.845, -0.717, 0.004));     // tôle roulée d'une pièce, sans facettes
  else for (let i = 0; i < c.length - 1; i++) { const [a, b] = [c[i], c[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); garde.add(T(S.box(L + 0.004, 0.004, 0.128, 'black'), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -0.781], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])])); }
  const per = []; for (let i = -9; i <= 9; i++) for (let j = -10; j <= 10; j++) { const x = (i + (j % 2 ? 0.5 : 0)) * 0.021, y = j * 0.0182; if (Math.hypot(x, y) < rg - 0.012) per.push([regard[0] + x, regard[1] + y]); }
  garde.add(perfore(per, 0.0072, regard, rg + 0.004), S.ring(rg + 0.012, rg - 0.006, 0.004, 'black', { axis: 'z', seg: 56, pos: [...regard, -0.847] }), vis(arc(...regard, rg + 0.003, 22, 337, 7).map(([x, y]) => [x, y, -0.849]), 0.008, { axis: '-z' }));
  for (const [x0, x1] of [[-0.96, -0.918], [0.295, 0.335]]) garde.add(bloc(x0, x1, 0.844, 0.848, -0.845, -0.717, 'black'), vis([[(x0 + x1) / 2, 0.848, -0.81], [(x0 + x1) / 2, 0.848, -0.75]], 0.0127));
  pt(29, garde, [0, 0.1, -1.0]);
  // Aspiration du compresseur (25) : ballon horizontal et ses trois pipes
  if (aspiration) pt(25, ballon(), [0, 0.95, -0.55]);
  // 28 vanne trois voies, 5-6-3 son actionneur, 26-27 filtre atmosphérique, 23 boyau
  const xv = -1.139, yv = 1.558, zv = -0.782;
  pt(28, T(G(S.cyl(0.036, 0.1, 'castAlu', { seg: 28 }), T(S.nut(0.082, 0.022, 'castAlu'), [0, 0.058, 0]), T(S.cyl(0.03, 0.03, 'castAlu', { seg: 24 }), [0, 0.08, 0]), T(S.nut(0.082, 0.022, 'castAlu'), [0, -0.058, 0]), T(S.cyl(0.03, 0.03, 'castAlu', { seg: 24 }), [0, -0.08, 0]), T(S.cyl(0.03, 0.075, 'castAlu', { axis: 'x', seg: 24 }), [0.05, 0, 0]), T(S.nut(0.076, 0.02, 'castAlu', { axis: 'x' }), [0.072, 0, 0]), T(S.box(0.066, 0.066, 0.016, 'castAlu', { r: 0.004 }), [0, 0, 0.042]), T(S.cyl(0.03, 0.006, 'castAlu', { axis: 'z', seg: 24 }), [0, 0, -0.039])), [xv, yv, zv]), [-0.45, 0.75, -0.55]);
  pt(6, T(S.shell(0.016, 0.009, 0.05, 'zinc', { axis: 'z' }), [xv, yv, zv + 0.075]), [-0.65, 0.85, -0.42], { labelAt: [0, 0, 0] });
  pt(5, T(cale(), [xv, yv, zv + 0.075]), [-0.65, 0.95, -0.35]);
  pt(3, T(actionneur(), [xv, yv, zv + 0.143], [PI / 2, 0, 0]), [-0.65, 1.05, -0.25]);
  const yf = 1.684;
  pt(26, T(G(tourne([[0.02, -0.06], [0.03, -0.06], [0.03, 0.0], [0.132, 0.0], [0.132, 0.006], [0.02, 0.006]], 'black', 'y', undefined, 48), T(S.shell(0.1365, 0.134, 0.13, 'black', { seg: 56 }), [0, 0.074, 0]), T(S.cyl(0.1365, 0.0035, 'black', { seg: 56 }), [0, 0.139, 0]), T(S.nut(0.013, 0.007, 'zinc'), [0, 0.144, 0]), T(S.cyl(0.004, 0.018, 'zinc', { seg: 10 }), [0, 0.15, 0])), [xv, yf, zv]), [-0.45, 1.3, -0.55]);
  const pl = Array.from({ length: 144 }, (_, i) => { const a = (i / 144) * 2 * PI, r = i % 2 ? 0.104 : 0.115; return [r * Math.cos(a), r * Math.sin(a)]; });
  pt(27, T(G(ty(pl, 0.115, 'lightGrey', { trous: [[0, 0, 0.068]] }), T(S.ring(0.117, 0.066, 0.005, 'plastic'), [0, 0.058, 0]), T(S.ring(0.117, 0.066, 0.005, 'plastic'), [0, -0.058, 0])), [xv, yf + 0.068, zv]), [-0.45, 1.6, -0.55]);
  pt(23, boyauPts([[xv, 1.465, zv], [xv, 1.36, zv], [xv - 0.02, 1.23, zv + 0.006], [xv - 0.11, 1.125, zv + 0.025], [xv - 0.25, 1.098, zv + 0.05], [xv - 0.4, 1.165, zv + 0.075], [xv - 0.5, 1.3, zv + 0.09], [-1.668, 1.413, -0.688]], 0.031, { m: M.tresse, radial: 16 }), [-0.75, 0.3, -0.35]);
  // 17 boyau tressé 1 1/2 po : refoulement des trois culasses vers le collecteur 8 du châssis, sous le plancher
  if (boyaux) pt(17, refoulement({ raccords: boyaux === 'raccords' }), [0.1, 1.15, 0.35]);
  // Bancs : mise en place (19, 20, 10, 18) et forage (14, 16, 9, 11 à 13)
  const SETUP = ['TRACK', 'SLIDE', 'DUMP', 'SWING', 'STINGER', 'FEED EXT.', ''].map(() => ''), FORAGE = ['FEED', 'SLIP PLATE', 'AIR', 'CENTRALIZER', 'WATER PUMP', 'FAST FEED', 'ROTATION'];
  pt(19, poseBanc(0, support(SETUP, facade)), [-0.35, 0.35, 0.35]);
  pt(20, poseBanc(0, banc(7, [], facade)), [-0.5, 0.55, 0.1]);
  pt(10, poseBanc(0, T(coffret('SETUP J.B.'), COFFRET)), [-0.35, 0.35, 0.85]);
  for (const x of [-0.1, 0.02]) pt(18, poseBanc(0, T(rexroth(), [x, Y1, -0.09])), [-0.35, 0.75, 0.3], { noLabel: x > 0 });
  pt(14, poseBanc(1, support(FORAGE, facade)), [0.05, 0.35, 0.45]);
  pt(16, poseBanc(1, banc(7, [], facade)), [-0.1, 0.55, 0.2]);
  pt(9, poseBanc(1, T(coffret('DRILLING J.B.'), COFFRET)), [0.05, 0.35, 0.95]);
  for (const [i, x] of [-0.09, 0.055].entries()) {
    const o = { noLabel: i > 0 };
    pt(13, poseBanc(1, T(G(S.box(0.076, 0.089, 0.076, 'brass', { r: 0.003 }), T(S.cyl(0.013, 0.003, 'darkSteel', { axis: 'z', seg: 16 }), [-0.018, 0.018, -0.038]), T(S.cyl(0.013, 0.003, 'darkSteel', { axis: 'z', seg: 16 }), [0.018, -0.018, -0.038])), [x, Y1 + 0.0445, -0.1])), [0.05, 0.72, 0.25], o);
    pt(12, poseBanc(1, T(G(S.shell(0.029, 0.0115, 0.048, 'plastic', { axis: 'z', seg: 28 }), T(S.box(0.022, 0.03, 0.026, 'plastic', { r: 0.003 }), [0, 0.036, 0])), [x, Y1 + 0.044, -0.037])), [0.05, 0.72, 0.42], o);
    pt(11, poseBanc(1, T(G(T(S.nut(0.026, 0.012, 'zinc', { axis: 'z' }), [0, 0, 0.032]), T(S.cyl(0.0105, 0.1, 'zinc', { axis: 'z', seg: 16 }), [0, 0, -0.018]), T(S.cyl(0.012, 0.006, 'rubber', { axis: 'z', seg: 16 }), [0, 0, -0.05])), [x, Y1 + 0.044, -0.037])), [0.05, 0.72, 0.6], o);
  }
  // 7-8 valve de séquence au pied du banc de forage
  pt(8, poseBanc(1, T(G(S.box(0.095, 0.046, 0.05, 'zinc', { r: 0.003 }), T(S.cyl(0.011, 0.002, 'rubber', { axis: 'z', seg: 16 }), [0.02, 0, 0.025])), [0.06, 0.866, 0.1])), [0.05, 0.1, 0.75]);
  pt(7, poseBanc(1, T(G(T(S.nut(0.028, 0.016, 'zinc', { axis: 'x' }), [0.056, 0, 0]), T(S.nut(0.018, 0.02, 'zinc', { axis: 'x' }), [0.072, 0, 0]), T(S.cyl(0.0095, 0.07, 'zinc', { axis: 'x', seg: 14 }), [0.02, 0, 0])), [0.06, 0.866, 0.1])), [0.2, 0.1, 0.8]);
  // 15 graisseur pneumatique (rock drill oil)
  pt(15, T(G(S.cyl(0.028, 0.065, 'castAlu', { axis: 'x', seg: 28 }), T(S.nut(0.045, 0.014, 'zinc', { axis: 'x' }), [0.043, 0, 0]), T(S.nut(0.045, 0.014, 'zinc', { axis: 'x' }), [-0.043, 0, 0]), T(S.cyl(0.0078, 0.03, 'zinc', { axis: 'x', seg: 12 }), [-0.062, 0, 0]), T(S.cyl(0.016, 0.03, 'castAlu', { seg: 16 }), [0, 0.035, 0]), T(S.nut(0.022, 0.012, 'brass'), [0, 0.055, 0]), T(S.cyl(0.0078, 0.03, 'zinc', { axis: 'x', seg: 12 }), [0.062, 0, 0]), ...[-0.02, 0.02].map((x) => T(S.ring(0.031, 0.027, 0.004, 'castAlu', { axis: 'x' }), [x, 0, 0]))), [-1.225, 0.873, 0.705], [0, 0.55, 0]), [-0.7, 0.15, 0.55]);
  // 4-5-6-3-2 : vanne d'air principale motorisée et clapet, devant à gauche
  const xa = 0.425, ya = 0.905, za = -0.42;
  pt(4, T(G(S.box(0.075, 0.075, 0.09, 'brass', { r: 0.004 }), ...[-1, 1].flatMap((s) => [T(S.nut(0.078, 0.03, 'brass', { axis: 'z' }), [0, 0, s * 0.062]), T(S.ring(0.03, 0.022, 0.008, 'brass', { axis: 'z' }), [0, 0, s * 0.08])]), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => T(S.cyl(0.005, 0.125, 'zinc', { axis: 'z', seg: 10 }), [a * 0.041, b * 0.041, 0]))), [xa, ya, za]), [0.6, 0.0, -0.2]);
  pt(6, T(S.shell(0.016, 0.009, 0.05, 'zinc'), [xa, ya + 0.065, za]), [0.6, 0.25, -0.2], { noLabel: true });
  pt(5, T(cale(), [xa, ya + 0.066, za], [PI / 2, 0, 0]), [0.6, 0.38, -0.2], { noLabel: true });
  pt(3, T(actionneur(), [xa, ya + 0.135, za]), [0.6, 0.52, -0.2], { noLabel: true });
  pt(2, G(T(tourne([[0, -0.075], [0.03, -0.075], [0.03, -0.05], [0.041, -0.05], [0.041, -0.03], [0.047, -0.02], [0.047, 0.02], [0.041, 0.03], [0.041, 0.05], [0.03, 0.05], [0.03, 0.075], [0, 0.075]], 'zinc', 'z', undefined, 32), [xa, ya, za - 0.22]), T(S.nut(0.084, 0.02, 'zinc', { axis: 'z' }), [xa, ya, za - 0.262]), T(S.nut(0.084, 0.02, 'zinc', { axis: 'z' }), [xa, ya, za - 0.178]), T(S.cyl(0.026, 0.09, 'black', { axis: 'z', seg: 20 }), [xa, ya, za - 0.115]), T(S.cyl(0.01, 0.024, 'zinc', { seg: 14 }), [xa, ya + 0.043, za - 0.262]),
    tuyau([[xa, ya, za + 0.075], [xa, ya, za + 0.19], [xa + 0.187, ya, za + 0.19], [xa + 0.187, 0.818, za + 0.19]], 0.028, 'black', { rc: 0.06 }), T(S.nut(0.074, 0.02, 'zinc'), [xa + 0.187, 0.832, za + 0.19])), [0.6, -0.1, -0.45]);
  return { view: { dir: [0.9, 0.75, 1.1] } };
};
/** Champ d'un carter : bande de tôle d'épaisseur e suivant le contour c entre z0 et z1, courbes lissées, plis francs. */
function champ(c, z0, z1, e) {
  const n = c.length, dir = c.slice(1).map((q, i) => { const d = [q[0] - c[i][0], q[1] - c[i][1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l]; }), P = [], N = [], I = [];
  const nor = (i, k) => { const a = dir[Math.min(n - 2, i)], b = dir[Math.min(n - 2, Math.max(0, k))]; const t = a[0] * b[0] + a[1] * b[1] > 0.9 ? [a[0] + b[0], a[1] + b[1]] : a, l = Math.hypot(...t); return [-t[1] / l, t[0] / l]; };
  const s = nor(5, 5)[1] > 0 || nor(5, 5)[0] < 0 ? 1 : -1;      // vers l'extérieur
  for (let i = 0; i < n - 1; i++) {
    const a = nor(i, i - 1), b = nor(i, i + 1), k = P.length / 3;
    for (const [q, m] of [[c[i], a], [c[i + 1], b]]) for (const [ep, sn] of [[e / 2, 1], [-e / 2, -1]]) for (const z of [z0, z1]) { P.push(q[0] + m[0] * s * ep, q[1] + m[1] * s * ep, z); N.push(m[0] * s * sn, m[1] * s * sn, 0); }
    // dessus 0,1 → 4,5 ; dessous 2,3 → 6,7 ; chants avant et arrière
    I.push(k, k + 1, k + 4, k + 4, k + 1, k + 5, k + 2, k + 6, k + 3, k + 6, k + 7, k + 3);
    for (const [z, o, sg] of [[z1, 1, 1], [z0, 0, -1]]) { const j = P.length / 3; for (const v of [0, 2, 4, 6]) { P.push(P[(k + v + o) * 3], P[(k + v + o) * 3 + 1], z); N.push(0, 0, sg); } sg > 0 ? I.push(j, j + 1, j + 2, j + 2, j + 1, j + 3) : I.push(j, j + 2, j + 1, j + 2, j + 3, j + 1); }
  }
  // sens des triangles d'après les normales
  for (let t = 0; t < I.length; t += 3) { const [a, b, d] = [I[t], I[t + 1], I[t + 2]], v = (i) => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), w = v(b).sub(v(a)).cross(v(d).sub(v(a))); if (w.dot(new THREE.Vector3(N[a * 3], N[a * 3 + 1], N[a * 3 + 2])) < 0) { I[t + 1] = d; I[t + 2] = b; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  return new THREE.Mesh(g, S.box(1, 1, 1, 'black').material);
}
/** Disque de tôle perforée (trous à six pans, en quinconce). */
function perfore(trous, r, [cx, cy], R) {
  const f = new THREE.Shape(arc(cx, cy, R, 0, 354, 59).map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [x, y] of trous) f.holes.push(new THREE.Path(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(x + r * Math.cos((-i * PI) / 3), y + r * Math.sin((-i * PI) / 3)))));
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.002, bevelEnabled: false }); g.translate(0, 0, -0.844);
  return new THREE.Mesh(g, S.box(1, 1, 1, 'lightGrey').material);
}
const cale = () => tz(rr(0.056, 0.056, 0.003, 2), 0.05, 'zinc', { trous: [[0, 0, 0.0185]] });
const actionneur = () => G(T(S.box(0.07, 0.07, 0.085, 'blue', { r: 0.005 }), [0, 0, 0], [PI / 2, 0, 0]), T(S.cyl(0.02, 0.014, 'blue', { seg: 20 }), [0, 0.05, 0]), T(S.box(0.022, 0.014, 0.032, 'blue', { r: 0.003 }), [0, 0.062, 0]), T(S.nut(0.019, 0.01, 'zinc', { axis: 'x' }), [0.04, 0.012, 0.012]), T(S.nut(0.019, 0.01, 'zinc', { axis: 'x' }), [0.04, 0.012, -0.012]), vis([[0.026, 0.0425, 0.026], [-0.026, 0.0425, 0.026], [0.026, 0.0425, -0.026], [-0.026, 0.0425, -0.026]], 0.006, { m: 'zinc', rondelle: false }));
const rexroth = () => G(T(S.box(0.055, 0.012, 0.085, 'castAlu', { r: 0.002 }), [0, 0.006, 0]), T(S.box(0.042, 0.055, 0.06, 'plastic', { r: 0.003 }), [0, 0.04, 0]), T(S.box(0.038, 0.03, 0.045, 'plastic', { r: 0.003 }), [0, 0.082, -0.01]), T(S.box(0.026, 0.028, 0.028, 'plastic', { r: 0.002 }), [0, 0.11, -0.02]), T(S.cyl(0.009, 0.022, 'black', { axis: 'z', seg: 12 }), [0, 0.112, 0.002]), T(S.cyl(0.0085, 0.004, 'zinc', { axis: 'z', seg: 14 }), [0, 0.026, -0.031]), T(S.cyl(0.0085, 0.004, 'zinc', { axis: 'z', seg: 14 }), [0, 0.053, -0.031]));
/** Ballon d'aspiration du compresseur : corps Ø 0,17 m à fonds ronds, trois pipes à brides carrées. */
export function ballon() {
  const y = 1.558, z = -0.782, R = 0.0815, x0 = -1.0, x1 = -0.145, m = 'black';
  const dome = (s, xc) => Array.from({ length: 9 }, (_, i) => { const t = ((s > 0 ? i : 8 - i) / 8) * (PI / 2); return [R * Math.cos(t), xc + s * R * 0.95 * Math.sin(t)]; });
  const g = G(T(tourne([...dome(-1, x0), ...dome(1, x1)], m, 'x', undefined, 44), [0, y, z]), ...[x0, x1].map((x) => T(cordonRond(R, 0.006, m, { axis: 'x' }), [x, y, z])), T(S.cyl(0.033, 0.04, m, { axis: 'x', seg: 28 }), [-1.055, y, z]), T(S.nut(0.022, 0.012, 'zinc', { axis: 'x' }), [-0.0655, y, z]));
  TETES.forEach((t) => { const b = surTete(t, [0, 0.03, -0.104]), n = [b[0], b[1], b[2] - 0.02]; g.add(T(S.box(0.085, 0.07, 0.016, m, { r: 0.003 }), [b[0], b[1], b[2] - 0.004], [0, 0, t.a]), tuyau(Math.abs(t.a) < 0.1 ? [n, [n[0], y, z + 0.05]] : [n, [n[0], n[1], z], [n[0], y - 0.05, z]], 0.034, m, { rc: 0.07, radial: 18 })); });
  return g;
}
