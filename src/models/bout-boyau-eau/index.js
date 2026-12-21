// Buse à eau réglable en laiton, au bout du boyau d'eau (1 po), d'après la photo fournie par le client (buse posée
// debout sur son pare-chocs, dans une cage de grillage). Précision du client : quand on tourne la buse, le jet passe
// de concentré à diffus.
//
// Lu sur la photo, du bout (en bas) vers le boyau (en haut) :
//   - pare-chocs en caoutchouc noir autour du nez ;
//   - manchon réglable en laiton (on le tourne pour régler le jet), collet au-dessus du pare-chocs, deux bandes de
//     prise moletées, taches sombres ;
//   - col du corps de la buse, puis l'écrou tournant femelle en laiton qui la visse au raccord du boyau, moleté en
//     deux bandes de part et d'autre d'une bande lisse, et sa bague d'appui (laiton bruni) ;
//   - un contre-écrou six-pans en acier, large ;
//   - le filet mâle du raccord (quelques filets visibles), son six-pans en acier noirci ;
//   - l'embout cannelé (3 cannelures) qui entre dans le boyau, lèvre du haut arrondie et noircie.
//
// Aucun plan ni manuel : cotes relevées sur la photo par proportion, à ±15 %. L'échelle est prise sur l'embout
// cannelé, supposé pour un boyau de 1 po (Ø ext. des cannelures ≈ 31 mm) ; elle donne un écrou tournant de
// Ø 50 mm et une buse de 16 cm, cohérents avec une buse de lavage de 1 po.
//
// Réglage (supposé, buse à manchon classique) : le manchon tourne sur le corps et avance sur son filet ; il écarte
// son nez d'un pointeau fixe au centre. Vissé à fond : jet concentré ; dévissé d'un demi-tour : jet diffus (cône).
//
// Repère, en millimètres : y le long de l'axe, 0 au bout du pare-chocs (sortie de l'eau), la buse vers +Y, le boyau
// au-delà de l'embout cannelé. L'eau sort vers −Y. Modèle en mètres.
//
// Sert aussi de lance au lavage du simulateur DU (src/simulateur-du/lavage/boyau.js, creerPistolet) : buse(S) et
// jet(S) ci-dessous.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { avecPatine, patine, preparer } from '../patine-outils.js';

const MM = 0.001;

// ------------------------------------------------------------------ cotes (mm)

/** Pare-chocs en caoutchouc autour du nez du manchon (photo : plus large que le manchon). */
export const PARE_CHOCS = { rExt: 25.5, rInt: 10, h: 12 };
/** Manchon réglable : collet au ras du pare-chocs, corps, deux bandes de prise moletées, nez percé. */
export const MANCHON = { y0: 3, y1: 71, r: 18.4, collet: { r: 20, y0: 8, y1: 11 }, bandes: [[27, 35], [40, 48]], rBande: 19.4, nez: 8 };
/** Corps de la buse : col visible entre le manchon et l'écrou tournant, pointeau fixe au centre du nez. */
export const CORPS = { col: { r: 15.5, y0: 71, y1: 76 }, rInt: 13, pointeau: { r: 6.2, y0: 5 } };
/** Écrou tournant femelle moleté et sa bague d'appui. */
export const TOURNANT = { y0: 76, h: 22, r: 25, moletage: [[77, 84], [90, 97]], bague: { r: 23, h: 4 } };
/** Contre-écrou six-pans en acier (surplat). */
export const CONTRE_ECROU = { y0: 102, h: 11, surplat: 46 };
/** Filet mâle visible entre les deux six-pans (pas de 1 po NPT : 11 1/2 filets au pouce). */
export const FILET = { y0: 113, h: 6, r: 16.6, pas: 25.4 / 11.5 };
/** Six-pans du raccord. */
export const SIX_PANS = { y0: 119, h: 13, surplat: 36 };
/** Embout cannelé : 3 cannelures, lèvre arrondie en haut, passage d'eau. */
export const EMBOUT = { y0: 132, h: 28, rFond: 13.6, rCannelure: 15.6, n: 3, rPassage: 10 };
/** Longueur de la buse, du bout du pare-chocs au bout de l'embout cannelé. */
export const LONGUEUR = EMBOUT.y0 + EMBOUT.h;
/** Réglage : course du manchon de « concentré » (0) à « diffus » (1) : rotation (degrés) et recul du nez (mm). */
export const REGLAGE = { tour: 180, recul: 2.5 };
/** Jet (supposé) : concentré, un filet de Ø 9 mm ; diffus, un cône de 70° d'ouverture, plus court. */
export const JET = { rFilet: 4.5, longFilet: 0.9, longCone: 0.32, demiAngle: 35 };

// ------------------------------------------------------------------ matériaux

const perso = new Map();
function teinte(nom, creer) {
  let m = perso.get(nom);
  if (!m) {
    m = creer();
    m.name = nom;
    perso.set(nom, m);
  }
  return m;
}
/** Laiton patiné (manchon, écrou tournant, embout) : jaune terni. */
const laiton = () => teinte('buse-eau-laiton', () => patine(withFinish(new THREE.MeshPhysicalMaterial({
  color: 0xb3905c, metalness: 0.85, roughness: 0.48,
}), 'machined', { env: 2.3, fine: 0.025 }),
  { arete: 0.0007, eclats: 0, eraflures: 0.5, poussiere: 0.3, crasse: 0.95, f: 16, fond: 0xe0c68e, fondMetal: 0.9, fondRugosite: 0.3, terre: 0x86785f }));
/** Laiton bruni et rouillé (bague d'appui, lèvre de l'embout, taches du manchon). */
const laitonBruni = () => teinte('buse-eau-laiton-bruni', () => patine(withFinish(new THREE.MeshPhysicalMaterial({
  color: 0x5e4c2e, metalness: 0.8, roughness: 0.62,
}), 'machined'),
  { arete: 0.0005, eclats: 0, eraflures: 0.3, poussiere: 0.24, crasse: 0.5, f: 16, fond: 0xb59a63, terre: 0x86785f }));
/** Acier noirci des six-pans. */
const acier = () => teinte('buse-eau-acier', () => patine(withFinish(new THREE.MeshPhysicalMaterial({
  color: 0x858a92, metalness: 0.85, roughness: 0.46,
}), 'machined', { env: 2.3, stretch: 3 }),
  { arete: 0.0009, eclats: 0.2, eraflures: 0.6, poussiere: 0.26, crasse: 0.5, f: 16, fond: 0xcfd0d0, fondMetal: 0.8, terre: 0x86785f }));
/** Caoutchouc du pare-chocs et du boyau. */
const caoutchouc = () => teinte('buse-eau-caoutchouc', () => patine(withFinish(new THREE.MeshPhysicalMaterial({
  color: 0x2a2a2b, metalness: 0, roughness: 0.78, specularIntensity: 0.45,
}), 'rubber'),
  { arete: 0.001, eclats: 0.1, eraflures: 0.4, poussiere: 0.4, crasse: 0, f: 14, fond: 0x6d6b67, fondMetal: 0, fondRugosite: 0.85, terre: 0x86785f }));
/** Eau du jet : claire, transparente (opacité réglée par le jet). */
const eau = (nom, opacite) => teinte(nom, () => new THREE.MeshPhysicalMaterial({
  color: 0xdcecf4, metalness: 0, roughness: 0.08, transparent: true, opacity: opacite, depthWrite: false, side: THREE.DoubleSide,
}));

// ------------------------------------------------------------------ outils

const P = (pts) => pts.map(([r, y]) => [r * MM, y * MM]);

/** Bande moletée : couronne dentée fine autour de l'axe Y, de y0 à y1. */
function moletage(S, rFond, rDent, y0, y1, dents, mat) {
  return S.gear(rFond * MM, rDent * MM, dents, (y1 - y0) * MM, mat, { axis: 'y', hole: (rFond - 3) * MM, pos: [0, ((y0 + y1) / 2) * MM, 0] });
}

// ------------------------------------------------------------------ pièces

/** Repère 1 : raccord du boyau (filet mâle, six-pans, embout cannelé). */
function raccord(S) {
  const F = FILET, H = SIX_PANS, E = EMBOUT;
  // Filet : profil en dents de scie au pas NPT, de l'intérieur de l'écrou tournant jusqu'au six-pans.
  const y0 = TOURNANT.y0 + 8, filet = [[E.rPassage, y0], [F.r - 1.2, y0]];
  for (let y = y0; y < H.y0 - 0.1; y += F.pas) filet.push([F.r, Math.min(H.y0, y + F.pas * 0.5)], [F.r - 1.2, Math.min(H.y0, y + F.pas)]);
  filet.push([E.rPassage, H.y0], [E.rPassage, y0]);
  const tige = S.lathe(P(filet), acier(), { seg: 32 });
  const six = S.nut(H.surplat * MM, H.h * MM, acier(), { pos: [0, (H.y0 + H.h / 2) * MM, 0] });
  // Embout : 3 cannelures en dents (montée douce vers le haut, retombée franche), lèvre arrondie.
  const pas = (E.h - 7) / E.n, prof = [[E.rPassage, E.y0], [E.rFond + 1, E.y0]];
  for (let i = 0; i < E.n; i++) {
    const y = E.y0 + 1 + i * pas;
    prof.push([E.rFond, y], [E.rCannelure, y + pas * 0.82], [E.rFond, y + pas * 0.86]);
  }
  const yl = E.y0 + 1 + E.n * pas, yt = E.y0 + E.h;
  prof.push([E.rFond + 0.6, yl + 0.5], [E.rCannelure - 0.4, yl + 2], [E.rCannelure - 0.4, yt - 2.5], [E.rCannelure - 2, yt], [E.rPassage, yt], [E.rPassage, E.y0]);
  const embout = S.lathe(P(prof), laiton(), { seg: 40 });
  // Lèvre du haut noircie (photo) : peau mince sur le dernier relief.
  const levre = S.lathe(P([[E.rCannelure - 0.2, yl + 1.8], [E.rCannelure - 0.2, yt - 2.4], [E.rCannelure - 1.8, yt + 0.15], [E.rPassage + 0.5, yt + 0.15]]), laitonBruni(), { seg: 40 });
  const g = S.group(tige, six, embout, levre);
  g.userData.hasInterior = true;
  return g;
}

/** Repère 2 : contre-écrou six-pans en acier. */
function contreEcrou(S) {
  const E = CONTRE_ECROU;
  return S.nut(E.surplat * MM, E.h * MM, acier(), { pos: [0, (E.y0 + E.h / 2) * MM, 0] });
}

/** Repère 3 : écrou tournant femelle moleté et sa bague d'appui. */
function tournant(S) {
  const T = TOURNANT, y1 = T.y0 + T.h;
  const corps = S.lathe(P([
    [FILET.r - 1, T.y0], [T.r - 1.5, T.y0], [T.r - 0.6, T.y0 + 1], [T.r - 0.6, y1 - 1], [T.r - 1.5, y1], [FILET.r - 1, y1], [FILET.r - 1, T.y0],
  ]), laiton(), { seg: 48 });
  // Bande lisse du milieu, un peu en saillie entre les deux bandes moletées.
  const [m0, m1] = T.moletage;
  const lisse = S.lathe(P([[T.r - 0.6, m0[1]], [T.r + 0.3, m0[1] + 0.6], [T.r + 0.3, m1[0] - 0.6], [T.r - 0.6, m1[0]]]), laiton(), { seg: 48 });
  const bandes = T.moletage.map(([a, b]) => moletage(S, T.r - 0.6, T.r + 0.2, a, b, 96, laiton()));
  const bague = S.lathe(P([[FILET.r - 0.5, y1], [T.bague.r, y1], [T.bague.r - 0.5, y1 + T.bague.h], [FILET.r - 0.5, y1 + T.bague.h]]), laitonBruni(), { seg: 40 });
  return S.group(corps, lisse, ...bandes, bague);
}

/** Repère 4 : corps de la buse (col visible, noyau dans le manchon, pointeau fixe au centre du nez). */
function corps(S) {
  const C = CORPS, M = MANCHON;
  const g = S.group(
    S.lathe(P([
      [6, C.col.y1 + 1], [C.col.r, C.col.y1 + 1], [C.col.r, C.col.y0 - 4], [C.rInt, C.col.y0 - 6], [C.rInt, M.collet.y1 + 6],
      [9, M.collet.y1 + 2], [9, 18], [C.pointeau.r + 1, 16], [6, C.col.y1 + 1],
    ]), laiton(), { seg: 40 }),
    // Pointeau : tige et tête conique au fond du nez du manchon.
    S.lathe(P([[0, C.pointeau.y0], [C.pointeau.r - 1.5, C.pointeau.y0], [C.pointeau.r, C.pointeau.y0 + 3], [3, 17], [0, 17]]), laitonBruni(), { seg: 28 }),
  );
  g.userData.hasInterior = true;
  return g;
}

/** Repère 5 : manchon réglable (corps, collet, bandes de prise, nez percé, taches et repère frappé). */
function manchon(S) {
  const M = MANCHON, c = M.collet;
  const corpsM = S.lathe(P([
    [M.nez, M.y0], [M.r - 3, M.y0], [M.r - 1, M.y0 + 2], [M.r - 0.5, c.y0 - 0.5], [c.r, c.y0], [c.r, c.y1], [M.r, c.y1 + 0.6],
    [M.r, M.y1 - 2], [M.r - 1.5, M.y1], [CORPS.col.r + 0.4, M.y1], [CORPS.col.r + 0.4, M.y1 - 8], [CORPS.rInt + 0.3, M.y1 - 10],
    [CORPS.rInt + 0.3, c.y1 + 4], [M.nez + 1, M.y0 + 5], [M.nez, M.y0],
  ]), laiton(), { seg: 48 });
  const bandes = M.bandes.map(([a, b]) => moletage(S, M.r + 0.2, M.rBande, a, b, 64, laiton()));
  // Taches sombres de la photo (haut du manchon) et repère frappé : on voit le manchon tourner.
  const taches = [[52, 0.3, 4.5, 2.6], [57, 0.75, 3, 2], [21, 2.6, 2.5, 1.6]].map(([y, a, l, h]) => {
    const t = S.box(l * MM, h * MM, 0.5 * MM, laitonBruni(), { pos: [Math.sin(a) * (M.r + 0.05) * MM, y * MM, Math.cos(a) * (M.r + 0.05) * MM] });
    t.rotation.y = a;
    return t;
  });
  const repere = S.box(0.9 * MM, 14 * MM, 0.5 * MM, laitonBruni(), { pos: [0, 59 * MM, (M.r + 0.05) * MM] });
  const g = S.group(corpsM, ...bandes, ...taches, repere);
  g.userData.hasInterior = true;
  return g;
}

/** Repère 6 : pare-chocs en caoutchouc, sur le nez du manchon (tourne avec lui). */
function pareChocs(S) {
  const B = PARE_CHOCS;
  return S.lathe(P([
    [B.rInt + 2, 0], [B.rExt - 3, 0], [B.rExt, 3], [B.rExt, B.h - 3], [B.rExt - 3, B.h], [MANCHON.r - 0.5, B.h],
    [MANCHON.r - 0.5, MANCHON.y0 + 2], [MANCHON.r - 3, MANCHON.y0], [MANCHON.nez + 1, MANCHON.y0], [B.rInt, 1.5], [B.rInt + 2, 0],
  ]), caoutchouc(), { seg: 40 });
}

// ------------------------------------------------------------------ buse et jet (catalogue et simulateur)

/**
 * La buse montée (repères 1 à 6) : { groupe, reglage(k) }. reglage(k), k de 0 (jet concentré) à 1 (diffus) : le
 * manchon et son pare-chocs tournent d'un demi-tour et reculent sur le corps.
 */
export function buse(S, { parts = null } = {}) {
  const fixes = [raccord(S), contreEcrou(S), tournant(S), corps(S)];
  const mobile = S.group(manchon(S), pareChocs(S));
  const groupe = S.group(...fixes, mobile);
  const reglage = (k) => {
    mobile.rotation.y = (-REGLAGE.tour * Math.PI / 180) * k;
    mobile.position.y = -REGLAGE.recul * MM * k;
  };
  preparer(groupe);
  reglage(0);
  if (parts) parts({ fixes, mobile });
  return { groupe, reglage };
}

/** Graines fixes des gouttes du jet diffus (même nuage à chaque image). */
function graines(n) {
  let s = 0x2f6b1d3;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  return Array.from({ length: n }, () => [rnd(), rnd(), rnd(), rnd()]);
}

/**
 * Jet de la buse, sortant vers −Y depuis y = 0 : { groupe, reglage(k) }. Concentré (k = 0) : filet droit et lisse ;
 * diffus (k = 1) : cône ouvert de gouttes et de brume, plus court. Entre les deux, le filet s'évase et pâlit.
 */
export function jet(S, { gouttes = 220, echelle = 1 } = {}) {
  const groupe = S.group();
  groupe.name = 'Jet de la buse';
  const filet = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true), eau('buse-jet-filet', 0.7));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 36, 1, true), eau('buse-jet-cone', 0.18));
  const gouttesM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), eau('buse-jet-gouttes', 0.75), gouttes);
  [filet, cone, gouttesM].forEach((m) => { m.userData.noEdges = true; m.castShadow = false; m.renderOrder = 2; });
  groupe.add(filet, cone, gouttesM);
  const G = graines(gouttes), mat = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const reglage = (k) => {
    const lisse = k * k * (3 - 2 * k);
    const a = Math.max(0.02, lisse) * JET.demiAngle * Math.PI / 180, Lc = JET.longCone * echelle;
    // Filet : du nez, rayon de la sortie qui s'évase en s'éloignant ; il raccourcit et s'efface en s'ouvrant.
    const L = (JET.longFilet * (1 - lisse) + 0.12 * lisse) * echelle, r0 = JET.rFilet * MM * echelle;
    filet.geometry.dispose();
    filet.geometry = new THREE.CylinderGeometry(r0 * (1 + 0.6 * lisse), r0 * (1 + 2 * lisse) + L * Math.tan(a * 0.5), L, 20, 1, true);
    filet.position.y = -L / 2;
    filet.material.opacity = 0.7 * (1 - lisse) * (1 - lisse) + 0.08 * lisse;
    filet.visible = L > 0;
    // Cône de brume : ouverture du réglage, visible dès que le jet s'ouvre.
    cone.scale.set(Lc * Math.tan(a), Lc, Lc * Math.tan(a));
    cone.position.y = -Lc / 2; // pointe (haut de ConeGeometry) au nez
    cone.material.opacity = 0.18 * lisse;
    cone.visible = lisse > 0.02;
    // Gouttes : dans le cône (diffus) ou le long du filet (concentré, quelques-unes qui s'en détachent loin du nez).
    G.forEach(([u, w, t, z], i) => {
      const d = (0.2 + 0.8 * Math.sqrt(u)) * (L * (1 - lisse) + Lc * 1.05 * lisse);
      const ang = a * Math.sqrt(w) * lisse + (1 - lisse) * 0.012 * w, az = t * Math.PI * 2;
      v.set(Math.sin(ang) * Math.cos(az) * d, -Math.cos(ang) * d, Math.sin(ang) * Math.sin(az) * d);
      const rr = (0.6 + 1.2 * z) * MM * echelle * (0.6 + 0.6 * lisse);
      mat.compose(v, q, sc.set(rr, rr * (1.6 - 0.5 * lisse), rr));
      gouttesM.setMatrixAt(i, mat);
    });
    gouttesM.count = Math.round(gouttes * (0.15 + 0.85 * lisse));
    gouttesM.instanceMatrix.needsUpdate = true;
  };
  reglage(0);
  return { groupe, reglage };
}

// ------------------------------------------------------------------ assemblages

/** P01 : la buse telle que photographiée, debout sur son pare-chocs, et sa vue éclatée. */
export function P01(api) {
  const { S } = api;
  const ex = (y) => [0, y, 0.08];
  const lab = (y, r) => ({ labelAt: [0, y * MM, r * MM] });
  api.part('1', raccord(S), ex(0.12), lab(EMBOUT.y0 + 14, EMBOUT.rCannelure));
  api.part('2', contreEcrou(S), ex(0.08), lab(CONTRE_ECROU.y0 + 5, CONTRE_ECROU.surplat / 2));
  api.part('3', tournant(S), ex(0.04), lab(TOURNANT.y0 + 11, TOURNANT.r));
  api.part('4', corps(S), ex(0.01), lab(CORPS.col.y0 + 2, CORPS.col.r));
  api.part('5', manchon(S), ex(-0.03), lab(44, MANCHON.r));
  api.part('6', pareChocs(S), ex(-0.07), lab(6, PARE_CHOCS.rExt));
  // Vue de la photo : un peu en plongée, de face. Coupe proposée : par l'axe (pointeau dans le nez du manchon).
  return { view: { dir: [0.25, 0.45, 1], section: { axis: 'z', pos: 0.5 } } };
}

/** Étapes de P02 : le jet passe de concentré à diffus quand on tourne le manchon, puis revient. */
export const ETAPES = [
  { label: 'Concentré', title: 'Manchon vissé : jet concentré', text: 'Le manchon est vissé à fond sur le corps : son nez serre le pointeau, l\'eau sort en un filet droit et lisse qui porte loin. C\'est le réglage pour décoller la boue à distance.' },
  { title: 'Tourner le manchon : le jet s\'ouvre', text: `On tourne le manchon d'un demi-tour (${REGLAGE.tour}°) : il recule de ${String(REGLAGE.recul).replace('.', ',')} mm sur le corps, son nez s'écarte du pointeau et l'eau sort en cône. Jet diffus : il mouille large, de près, sans éclabousser.` },
  { title: 'Revisser : de nouveau concentré', text: 'On revisse le manchon : le cône se referme et le filet revient. Entre les deux, tous les réglages intermédiaires.' },
];

/** P02 : la buse au bout de son boyau, à l'horizontale, animée : jet concentré → diffus → concentré. */
export function P02(api) {
  const { S } = api;
  const b = buse(S);
  const j = jet(S);
  const tout = S.group(b.groupe, j.groupe);
  // Boyau de 1 po sur l'embout cannelé (amorce), qui retombe.
  const yB = (EMBOUT.y0 + 4) * MM, rB = 0.0185;
  const boyau = S.tube([[0, yB, 0], [0, yB + 0.08, 0], [0, yB + 0.2, -0.03], [0, yB + 0.3, -0.12]], rB, caoutchouc(), { ends: 'none', radial: 20 });
  tout.add(boyau);
  tout.rotation.z = Math.PI / 2; // tenue à l'horizontale, le jet vers +X
  tout.position.set(-0.12, 0.25, 0);
  api.part('1', tout, [0, 0, 0]);
  const k = [0, 0];
  const maj = () => { const v = Math.max(0, Math.min(1, k[0] - k[1])); b.reglage(v); j.reglage(v); };
  [1, 2].forEach((step, i) => {
    const g = S.group();
    g.userData.stepAnim = { step, delay: 200, dur: 2600, update: (u) => { k[i] = u; maj(); } };
    api.add(g);
  });
  maj();
  const cible = [0.08, 0.24, 0], cam = { pos: [0.16, 0.4, 0.66], tgt: cible };
  return { view: { dir: [0.15, 0.3, 1], steps: ETAPES.map((s) => ({ ...s, cam })), stepsAuto: true, stepsPlay: true } };
}

export default { P01: avecPatine(P01), P02: avecPatine(P02) };
