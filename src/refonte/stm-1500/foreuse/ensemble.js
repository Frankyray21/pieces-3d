// P010 : foreuse complète FBRA-002-100AS. P002 : STM-1500 (foreuse, console, groupe hydraulique) prête à forer à 45°.
// Tous les sous-assemblages sont construits dans le repère de P010 : ils se posent ici sans déplacement.
import { THREE, k, gr, souder, tXZ, rr, bx, capuchon } from './outils.js';
import { poseur, toron } from '../pose-boyau.js';
import { PIV, jambe, attelage } from './traineau.js';
import { piedMonte, lettrage, railsPolis, BOUT_ARRET } from './mat.js';
import { boutsMoteur } from './tete.js';
import { BOITES } from '../console/boyaux-groupe.js';
import { facade } from '../console/facade.js';
import { peinture, repeindre } from '../../_machines/peinture.js';
import { withFinish } from '../../../viewer/materials.js';
import { orifices, boyauxForeuse, RAYON, MALE, TRAINEAU, boitesTreuil } from './boyaux.js';

const TREUIL = [1172, 57, 0];   // coin avant bas du bâti du treuil, entre les patins
/** Point (mm) porté par le support une fois celui-ci basculé de `incl` degrés autour de l'axe avant du traîneau. */
export const tourne = ([x, y, z = 0], incl) => { const a = (incl * Math.PI) / 180, X = x - PIV[0], Y = y - PIV[1]; return [PIV[0] + X * Math.cos(a) - Y * Math.sin(a), PIV[1] + X * Math.sin(a) + Y * Math.cos(a), z]; };

/** Tête et transmission : carters épais, peinture plus mate et un peu grenue que les tôles du mât (même rouge, à peine plus sourd). */
let FONTE = null;
const carters = (o) => repeindre(o, { red: (FONTE ??= withFinish(peinture('rouge-carter-stm', 'red', 0x98151a, null, { roughness: 0.66, clearcoat: 0.12, clearcoatRoughness: 0.5 }), 'cast', { fine: 0.07, wave: 0.008, rough: 0.2, tint: 0.1, env: 1 })) });

export const foreuse = (api, { incl = 0 } = {}) => {
  const a = (incl * Math.PI) / 180;
  // Ensemble basculant : on tourne chaque pièce avec le support.
  const T = (o) => { if (!incl) return o; const p = new THREE.Group(), q = new THREE.Group(); q.add(o); q.position.set(-PIV[0] * k, -PIV[1] * k, 0); p.add(q); p.rotation.z = a; p.position.set(PIV[0] * k, PIV[1] * k, 0); return p; };
  const e = (x, y, z) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
  const garde = []; // pièces qui portent des orifices nommés
  const t = (ref, o, ex, op) => api.part(ref, T(o), e(...ex), op);
  garde.push(api.part('1', api.sub('P011', { cales: true }), [0, -0.35, 0]));
  garde.push(api.part('4', gr([api.sub('P042')], TREUIL), [0.9, 0, 0]));
  t('5', api.sub('P012'), [0, 0, 0]);
  t('2', gr([api.sub('P013', { partie: 'poutre' }), railsPolis()]), [0, 0.45, 0]);
  t('10', api.sub('P013', { partie: 'rallonge' }), [0.75, 0.45, 0]);
  t('3', piedMonte(), [-0.55, 0.2, 0]);
  t('15', api.sub('P014'), [-0.35, 0.45, 0]);
  t('16', api.sub('P032', { enPlace: true }), [-0.75, 0.75, 0]);
  t('11', api.sub('P018'), [0, 0.8, 0]);
  t('9', carters(api.sub('P048', { enPlace: true })), [0, 1.25, 0]);
  t('20', carters(api.sub('P029', { enPlace: true })), [0.5, 1.25, 0]);
  t('17', api.sub('P021', { enPlace: true }), [0.35, 0.2, 0.55]);
  garde.push(t('12', api.sub('P019', { qui: 'relevage', A: [-432, 683], B: [1480, 682] }), [0.35, 0.1, 0.75]));
  t('19', api.sub('P023'), [0, 0.6, 0.6]);
  api.add(T(gr([lettrage(), capuchon(12, { p: [BOUT_ARRET[0] - 12, BOUT_ARRET[1], BOUT_ARRET[2]], d: [1, 0, 0] })]))); // le câble va à la boîte BJ-08 (page 1.13.1), absente de la liste 1.1
  const B = incl ? tourne([-328, 575], incl) : [-328, 575];
  for (const s of [-1, 1]) garde.push(api.part('18', api.sub('P019', { qui: 'bascule', A: [0, 168], B: [B[0], B[1]], z: s * 465, retourne: true, sortie: s }), [0, 0, s * 0.5], { noLabel: s < 0 }));
  for (const o of boyauxForeuse(orifices(garde), (p) => tourne(p.map((v) => v / k), incl).map((v) => v * k), PIV.map((v) => v * k), a, Math.atan2(B[1] - 168, B[0]))) api.add(o);
  if (incl) {
    // Page 1.01, 45° vers le bas : attelage amovible sous la poutre, jambes jusqu'aux oreilles arrière du traîneau.
    const H = [1872, 690], w = tourne(H, incl), L = Math.hypot(w[0] - 550, w[1] - 452), an = (Math.atan2(w[1] - 452, w[0] - 550) * 180) / Math.PI;
    const att = new THREE.Group();
    attelage(collecteur(api, att), (o) => gr([o], [...H, 0]));
    api.part('13', T(att), e(0.4, -0.2, 0));
    for (const s of [-1, 1]) { const j = new THREE.Group(); jambe(collecteur(api, j), (o) => gr([o], [550, 452, s * 247], [0, 0, an]), L); api.part('14', j, [0.3, 0, s * 0.4], { noLabel: s < 0 }); }
  }
  return { view: { dir: incl ? [-0.35, 0.4, -1] : [-0.55, 0.42, 1] } };
};
/** Fait passer un sous-ensemble entier pour une seule pièce : `part` ajoute au groupe donné. */
const collecteur = (api, g) => ({ ...api, S: api.S, part: (_, o) => { g.add(o); return o; }, add: (o) => { g.add(o); return o; } });

// ------------------------------------------------------------------ P002
// Liaisons entre les trois machines : schéma hydraulique de la page 4.14, coupleurs du dos de la console. Tracés supposés.
const INCL = 45;
export const PLACE = { console: [[1.0, 0, -3.25], Math.PI], groupe: [[3.9, 0, -4.75], (-155 * Math.PI) / 180] };
/** Machine posée sur la place : objet, au (point de son repère → place), an (orifice nommé, dans le repère de la place). */
export const poserMachine = (api, id, [p, ry], opts) => {
  const o = api.sub(id, opts), m = new THREE.Matrix4().makeRotationY(ry).setPosition(...p); o.position.set(...p); o.rotation.y = ry;
  const A = o.userData.view.anchors, au = (q) => new THREE.Vector3(...q).applyMatrix4(m).toArray();
  return { o, M: m, ry, au, an: (n) => { if (!A[n]) throw new Error(`${id} : orifice ${n} absent`); return { p: au(A[n].p), d: new THREE.Vector3(...A[n].d).transformDirection(m).toArray(), r: A[n].r, male: A[n].male, organe: A[n].organe }; } };
};
/** Obstacles du groupe posé (G), tournés avec lui : découpés en petites boîtes droites. */
export const boitesGroupe = (G) => BOITES.flatMap(([x0, x1, y0, y1, z0, z1]) => {
  const nx = Math.ceil((x1 - x0) / 0.09), nz = Math.ceil((z1 - z0) / 0.09), hx = (x1 - x0) / nx / 2, hz = (z1 - z0) / nz / 2, c = Math.abs(Math.cos(G.ry)), q = Math.abs(Math.sin(G.ry)), l = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const m = G.au([x0 + hx * (2 * i + 1), 0, z0 + hz * (2 * j + 1)]), X = c * hx + q * hz, Z = q * hx + c * hz; l.push([m[0] - X, m[0] + X, y0, y1, m[2] - Z, m[2] + Z]); }
  return l;
});
/** Options des raccords : une prise qui porte déjà son raccord mâle reçoit l'écrou tournant du boyau. */
export const males = (A, B) => ({ raccordA: A.male ? MALE : {}, raccordB: B.male || B.nom ? MALE : {} });
const cons = (s) => `Console : ${s}`;

/** Axe commun des boyaux du groupe au plancher : ils traînent jusqu'au pied de la console, la longent et tournent derrière elle. */
const VERS_CONSOLE = [[2.3, -4.52], [1.92, -4.16], [1.68, -3.72], [1.61, -3.25], [1.6, -2.8], [1.47, -2.36], [1.15, -2.1]];
/** Groupe ↔ console (G et C posés comme PLACE) : retour, drain, pression et troisième pression. mene : voir ensemble(). */
export function liaisonsGroupe(mene, G, C) {
  // Les quatre boyaux sortent par le côté ouvert, longent le groupe et contournent le coin de la console.
  const g = (x, y, z) => G.au([x, y, z]), dg = (...d) => new THREE.Vector3(...d).applyAxisAngle(new THREE.Vector3(0, 1, 0), G.ry).toArray();
  const BATI = () => boitesGroupe(G);
  [
    ['RETOUR', 'G_RETOUR', RAYON[24], dg(0.3, 0, 1), [g(-0.34, 0.5, 0.6), g(-0.2, 0.16, 0.86), g(0.3, 0.03, 1.05)], 0, ['retour', 'Retour : console → groupe', cons('coupleur RETOUR'), null]],
    ['DRAIN', 'G_DRAIN', RAYON[8], null, [g(-0.19, 0.42, 0.57), g(-0.19, 0.2, 0.72), g(0.12, 0.03, 0.9)], 1, ['drain', 'Drain : console → groupe', cons('coupleur DRAIN'), null]],
    ['PRESSION', 'G_PRESSION', RAYON[16], dg(0.7, 0, 1), [g(0.62, 0.52, 0.32), g(0.72, 0.36, 0.5), g(0.76, 0.12, 0.7), g(0.92, 0.03, 0.84)], 2, ['pression', 'Pression : groupe → console', null, cons('coupleur PRESSION')]],
  ].forEach(([n, c, r, versA, sortie, i, [id, nom, de, vers]]) => {
    const A = G.an(n), B = C.an(c), e = i * 0.075;
    mene(n, A, B, r, { versA, boites: BATI, via: [...sortie, g(1.2, 0.03, 1.0 - e), ...toron(VERS_CONSOLE, i, { ecart: 0.07 }), [B.p[0] + 0.05, B.p[1] * 0.6, -2.42 + e * 0.4]], circuit: [id, nom, de || A.organe, vers || A.organe] });
  });
  { // Troisième pression, au haut de la console : le boyau passe par-dessus les trois autres.
    const A = G.an('PRESSION_3'), B = C.an('PRESSION_3');
    mene('PRESSION_3', A, B, RAYON[12], { poids: 3, boites: BATI,
      via: [g(0.75, 0.56, 0.36), g(0.85, 0.4, 0.52), g(0.92, 0.2, 0.64), g(1.2, 0.03, 0.72), ...toron(VERS_CONSOLE.slice(0, 5), 3, { ecart: 0.09 }), [1.68, 0.06, -2.4], [1.56, 0.32, -2.14], [1.42, 0.75, -2.25], [1.32, 0.98, -2.5]],
      circuit: ['pression', 'Pression 3 : groupe → console', A.organe, cons('coupleur PRESSION 3')] });
  }
}
export const ensemble = (api) => {
  const F = api.sub('P010', { incl: INCL, quality: 0.7 });
  api.part('1', F, [0, 0, 0.6], { labelAt: [0.4, 2.2, 0] });
  const G = poserMachine(api, 'P068', PLACE.groupe), C = poserMachine(api, 'P078', PLACE.console);
  api.part('2', G.o, [0.9, 0, -0.6]);
  api.part('3', facade(C.o), [0, 0, -0.5]);
  const orif = orifices(F), a = (INCL * Math.PI) / 180, u = (q) => tourne(q.map((v) => v / k), INCL).map((v) => v * k), dir = ([x, y, z]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
  const rot = boutsMoteur().map((o) => ({ p: u(o.p.map((v) => v * k)), d: dir(o.d), male: true })), emerillon = { p: u([0.5775, 1.235, 0]), d: dir([1, 0, 0]) };
  const incline = (b) => ({ b, c: PIV.map((v) => v * k), a });
  // Obstacles : traîneau, console, vérin de bascule droit ; support, poutre et table, mandrin, tête (basculés).
  const VERIN = [{ b: [-0.03, 0.66, 0.118, 0.218, -0.515, -0.41], c: [0, 0.168], a: 2.171 }, { b: [0.21, 0.35, -0.13, 0.08, -0.5, -0.4], c: [0, 0.168], a: 2.171 }];
  const SOL = [...TRAINEAU, ...boitesTreuil(), [0.62, 1.4, 0, 1.45, -3.67, -2.83], [0.66, 1.01, 0.78, 1.2, -2.86, -2.71], ...VERIN];
  const POUTRE = [[-0.4, 0.4, 0.57, 0.74, -0.54, -0.352], [-0.59, -0.36, 0.55, 0.76, -0.352, 0.352], [-0.165, -0.075, 0.6, 0.62, -0.292, 0.292], [0.085, 0.165, 0.6, 0.62, -0.292, 0.292], [-0.59, 0.6, 0.62, 0.713, -0.352, -0.225]].map(incline);
  const HAUT = [[-0.4, 0.4, 0.57, 0.74, -0.54, 0.54], [-0.95, 2.0, 0.65, 1.12, -0.41, 0.36], [0.02, 0.44, 1.05, 1.39, -0.16, 0.16], [-0.25, 0.75, 1.0, 1.5, -0.6, -0.17]].map(incline);
  // Chaque boyau contourne les obstacles et ceux déjà posés : au sol, il passe par-dessus.
  const P = poseur('P002', { boites: SOL, ajouter: (o) => api.add(o), mou: 1.01 }), mene = (nom, A, B, r, o) => P.mener(nom, A, B, r, { ...males(A, B), ...o });
  liaisonsGroupe(mene, G, C);

  // --- Console → tête : quatre boyaux en faisceau. Du sol ils montent à la plaque passe-boyaux du flanc −Z (page 1.3), y sont tenus par
  // deux sangles, puis font une boucle libre jusqu'à la tête : la longueur de réserve qui suit l'avance. Sangles supposées.
  const place4 = [[-19, -563], [21, -563], [-17, -602], [16, -598]]; // place de chacun dans les sangles (x, z autour de la plaque)
  const lie = (i, y) => u([(1198 + place4[i][0]) * k, y * k, place4[i][1] * k]);
  const SOL4 = [[0.86, -1.85], [0.7, -1.5], [0.6, -1.12]]; // axe du tas au plancher
  const tombe = (cle, A, B, r, i, { sol, haut, ...o }) => {
    const c = [lie(i, 770), lie(i, 870)], [x, , z] = c[0];
    mene(cle, A, B, r, { boites: HAUT, colliers: c, via: [...sol, [x + 0.05, 0.3, z - 0.2], [x + 0.03, 0.9, z - 0.09], ...c, ...haut], ...o });
  };
  const quitte = (A, i) => [[A.p[0], A.p[1] * 0.75, -2.5], [A.p[0] - 0.02, 0.04, -2.2], ...toron(SOL4, i, { ecart: 0.1 })];
  { const A = C.an('EAU'); tombe('EAU', A, emerillon, RAYON[16], 0, { sol: [[0.565, 0.5, -3.0], [0.55, 0.3, -2.6], [0.55, 0.04, -2.2], ...toron(SOL4, 3, { ecart: 0.1 })], haut: [u([1.17, 1.0, -0.54]), u([1.13, 1.16, -0.42]), u([1.05, 1.25, -0.22]), u([0.9, 1.25, -0.05])], mou: 1.01, circuit: ['eau', 'Eau : console → émerillon', cons("sortie du haut du bloc d'eau 3 voies UM-020-643P (2404-16-16)"), "Tête : entrée axiale de l'émerillon d'eau UM-106-10011-UG"] }); }
  { const A = C.an('ROT_A'); tombe('ROT_A', A, rot[0], RAYON[16], 2, { sol: quitte(A, 0), haut: [u([1.13, 1.2, -0.59]), u([1.0, 1.4, -0.56])], mou: 1.02, circuit: ['rotation-a', 'Rotation A : console → moteur de la tête', cons('coupleur ROTATION A'), "Tête : coude 290T de l'orifice A du moteur de rotation"] }); }
  { const A = C.an('ROT_B'); tombe('ROT_B', A, rot[1], RAYON[16], 3, { sol: quitte(A, 1), haut: [u([1.19, 1.06, -0.605]), u([1.12, 1.26, -0.59]), u([1.0, 1.42, -0.46])], colliers: [lie(3, 800)], mou: 1.03, circuit: ['rotation-b', 'Rotation B : console → moteur de la tête', cons('coupleur ROTATION B'), "Tête : coude 290T de l'orifice B du moteur de rotation"] }); }
  { const A = C.an('INCL_B'); tombe('MANDRIN', A, orif('MANDRIN'), RAYON[8], 1, { sol: quitte(A, 2), haut: [u([1.2, 1.12, -0.6]), u([1.18, 1.32, -0.48]), u([1.08, 1.44, -0.25]), u([0.8, 1.52, -0.08]), u([0.45, 1.49, -0.01])], boites: [...HAUT, incline([0.44, 0.68, 1.15, 1.32, -0.09, 0.09])], circuit: ['mandrin', 'Mandrin : console → mandrin Boyles', cons('coupleur INCL. B'), 'Tête : mandrin Boyles H (coude 2501-8-6)'] }); }
  { const o = tourne([0, 0], INCL), g = gr([souder([780, 857].map((y) => [tXZ(rr(1153, 1243, -625, -507, 21), y - 11, y + 11, 'plastic', [rr(1156, 1240, -622, -510, 19)]), bx(1186, 1210, y - 12, y + 12, -631, -624, 'zinc', 1)]))], [o[0], o[1], 0], [0, 0, INCL]); api.add(g); }
  // --- Console → vérin d'avance : entre le vérin de bascule et le poteau arrière, sous la poutre.
  const sousPoutre = [...POUTRE, incline([-0.95, 2.0, 0.75, 1.09, -0.07, 0.36])];
  mene('AVANCE_A', C.an('AVANCE_A'), orif('AVANCE_A'), RAYON[12], { boites: sousPoutre, versB: [0, -1, 0], via: [[1.22, 0.25, -2.5], [1.18, 0.04, -2.2], ...toron(SOL4, 4, { ecart: 0.12 }), [0.38, 0.05, -0.72], [0.25, 0.28, -0.57], [0.17, 0.53, -0.4], [0.0, 0.64, -0.2], u([-0.24, 0.62, -0.13])], circuit: ['avance', "Avance : console → vérin d'avance, orifice avant", cons('coupleur AVANCE A'), "Vérin d'avance UM-064-100Z : orifice avant du fût (6801-12-12)"] });
  mene('AVANCE_B', C.an('AVANCE_B'), orif('AVANCE_B'), RAYON[12], { boites: sousPoutre, via: [[1.29, 0.17, -2.5], [1.26, 0.04, -2.2], ...toron(SOL4, 5, { ecart: 0.12 }), [0.5, 0.05, -0.72], [0.35, 0.32, -0.56], [0.28, 0.62, -0.38], [0.14, 0.95, -0.17]], circuit: ['recul', "Recul : console → vérin d'avance, orifice arrière", cons('coupleur AVANCE B'), "Vérin d'avance UM-064-100Z : orifice arrière du fût (6801-12-12)"] });
  const VERS_PIED = [[0.74, -1.82], [0.4, -1.5], [-0.05, -1.25], [-0.4, -0.98], [-0.6, -0.72]];
  // --- Console → sélecteur gauche (26A) : par-dessus le patin, devant le poteau avant.
  mene('INCL_A', C.an('INCL_A'), orif('DF1_1_-1'), RAYON[8], { versB: [-0.75, 0.66, 0], via: [[0.81, 0.27, -2.5], [0.79, 0.04, -2.2], ...toron(VERS_PIED, 0, { ecart: 0.07 }), [-0.62, 0.185, -0.46], [-0.63, 0.19, -0.27], [-0.6, 0.25, -0.1], [-0.53, 0.33, 0.04], [-0.44, 0.32, 0.115]], circuit: ['avance-treuil', 'Console → sélecteur mât / treuil gauche, raccord arrière', cons('coupleur INCL. A'), 'Foreuse : sélecteur DF10-6B-12L gauche, raccord arrière (6400-8-8)'] });
  mene('WIRE_LINE', C.an('WIRE_LINE'), orif('DF1_0_-1'), RAYON[10], { poids: 3, versB: [-1, 0, 0], via: [[1.08, 0.98, -2.52], [1.03, 0.65, -2.36], [0.98, 0.2, -2.12], ...toron(VERS_PIED, 1, { ecart: 0.07 }), [-0.7, 0.18, -0.42], [-0.72, 0.16, -0.15], [-0.66, 0.15, 0.06], [-0.53, 0.17, 0.11]], circuit: ['avance-treuil', 'Console → sélecteur mât / treuil gauche, raccord avant', cons('coupleur WIRE LINE'), 'Foreuse : sélecteur DF10-6B-12L gauche, raccord avant (6400-8-8)'] });
  // Une seule teinte de caoutchouc du sol à la tête, et traîneau noir : la boue du bas ne monte pas en dégradé sur la machine de type.
  const haut = (o, h) => o.traverse((q) => { if (q.isMesh) q.userData.hautUsure ??= h; });
  for (const o of P.poses) haut(o, 0.45);
  F.traverse((o) => { if (o.userData.circuit) haut(o, 0.45); else if (['1', '4'].includes(o.userData.partRef) && o.parent === F) haut(o, 0.6); });
  return { view: { dir: [-0.35, 0.5, -1] } };
};
