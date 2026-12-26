// Boyaux de la tête d'une STM-1500 réelle au mât horizontal, vus sur les photos des unités 2873 (60918, 60909) et 2884
// (60900 à 60902). Même montage sur les deux machines :
//   - les boyaux du moteur partent vers l'arrière, se replient par-dessus le bord +Z de la poutre et reviennent vers
//     l'avant, serrés dans une gaine spiralée (ruban de plastique gris foncé), couchés sur le support d'avance contre
//     le flanc de la poutre, jusqu'à une plaque à raccords au bout avant du support ; de là ils retombent au plancher en
//     éventail et filent vers l'arrière, puis vers la console ;
//   - deux boyaux jaunes (eau) partent des deux embouts du refroidisseur de la tête, passent devant le flanc +Z et pendent
//     jusqu'au plancher, où leur mou est lové.
// Raccords connus (manuel, page 2.2 et 2.3) : coudes A et B du moteur, drain du moteur, ouverture du mandrin, embouts du
// refroidisseur. Les autres boyaux du faisceau, dont le raccord ne se lit pas, ne sont pas montrés.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { HEAD_PORTS, MECA } from './drill.js';
import { HEAD_PORT_N, SPY, COOL, DRAIN_MOTEUR } from './head.js';
import { coupleur } from './console-arriere.js';
import { BEAM } from './layout.js';
import { pointPose } from './pose.js';

const HX = MECA.headX, HB = MECA.axisY - SPY; // milieu de la tête et sa face d'appui (repère du mât au repos)
const R_ROT = 0.022, R_PETIT = 0.011, R_EAU = 0.0175;
const BLOC_AVANT = 1.475; // bloc des boyaux de la tête : au bout avant du longeron −Z, devant les boyaux des sélecteurs
const FL = 0.025; // garde des tracés au sol (le routeur les couche ensuite)
const DRAIN = [HX + DRAIN_MOTEUR.p[0], HB + DRAIN_MOTEUR.p[1], DRAIN_MOTEUR.p[2]], MANDRIN = [HX - 0.286, HB + 0.426, 0];
// Place des quatre boyaux dans le faisceau (dy, dz) : les deux de rotation côte à côte, les petits dans leurs creux.
const RANG = [[0, -0.0235], [0, 0.0235], [0.0275, 0], [-0.0275, 0]];
const R_GAINE = 0.05;
// Avant la plaque à raccords, les boyaux sortent de la gaine et s'écartent : la place des écrous côte à côte.
const ecarte = (x, plaque) => { const u = Math.min(1, Math.max(0, (x - plaque + 0.36) / 0.26)); return 1 + 0.8 * u * u * (3 - 2 * u); };

/**
 * Petit bloc de deux coupleurs (drain du moteur de la tête, ouverture du mandrin) boulonné sur le longeron −Z du
 * traîneau, comme celui des boyaux du dos de la console (ensemble-unite.js) : François veut ces boyaux branchés, et le
 * schéma hydraulique (page 4.15) manque à notre copie du manuel. Hypothèse du modèle. x : milieu du bloc.
 */
export function blocTete(api, x) {
  const { box, at, group } = api.S, y = 0.1725, z0 = -0.53;
  const g = [at(box(0.15, 0.065, 0.06, 'darkSteel', { r: 0.004 }), [x, y, z0 + 0.03])];
  for (const dx of [-0.031, 0.031]) { const c = coupleur(api, R_PETIT); c.rotation.x = -Math.PI / 2; c.position.set(x + dx, y, z0); g.push(c); }
  return group(...g);
}
/** Arrivée au coupleur k (0 drain, 1 mandrin) du bloc de milieu x : du sol, courbe douce, puis droit dans l'axe. */
export const versBloc = (x, k, fl) => { const X = x + (k ? 0.031 : -0.031), z = -0.658; return [[X + (k ? 0.02 : -0.02), fl, z - 0.44], [X, 0.09, z - 0.25], [X, 0.158, z - 0.13], [X, 0.1725, z - 0.06], [X, 0.1725, z]]; };
export const CIRCUIT_TETE = [
  { circuit: 'drain-tete', circuitLabel: 'Drain du moteur de la tête (hors manuel)', circuitFrom: 'Tête : coude de drain du moteur A6VM160', circuitTo: 'Bloc de raccords du traîneau, voie drain (hypothèse, schéma absent)' },
  { circuit: 'mandrin', circuitLabel: 'Ouverture du mandrin (hors manuel)', circuitFrom: 'Bloc de raccords du traîneau, voie mandrin (hypothèse, schéma absent)', circuitTo: 'Tête : coude 2501-8-6 du mandrin' },
];
// Le faisceau repose sur la patte de la poutre (x 0,35, dessus à 0,872) puis sur les vis des plats du support (0,784).
const ligne = (x) => {
  const f = (a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  return { y: 0.926 - 0.03 * (1 - f(-1, 0.1)) - 0.086 * f(0.38, 0.86), z: 0.415 - 0.043 * f(0.45, 0.85) };
};

/**
 * Tracés du faisceau (points du sol vers le raccord ; repère de la foreuse, mât horizontal). o :
 *   repli   : abscisse du repli par-dessus le bord de la poutre (m) ; dessus : le faisceau se couche d'abord sur la poutre ;
 *   plaque  : abscisse de la plaque à raccords ; contour : abscisse du passage derrière le traîneau.
 */
export function tracesTete(J, { repli, dessus = false, plaque = 0.98, contour = -2.25 }) {
  const T = (q) => pointPose(J, 'Tete', q).toArray();
  const [nx, ny] = HEAD_PORT_N;
  return [HEAD_PORTS[0], HEAD_PORTS[1], DRAIN, MANDRIN].map((p0, k) => {
    const r = k < 2 ? R_ROT : R_PETIT, fl = FL + r, [dy, dz] = RANG[k];
    const p = T(p0), n = k < 2 ? [nx, ny] : k === 2 ? [-1, 0.15] : [-1, 0.1];
    const fl_ = ligne(repli), y = fl_.y + dy, z = fl_.z + dz, B = ligne(plaque), ep = ecarte(plaque, plaque), yp = B.y + dy * ep, zp = B.z + dz * ep;
    // Drain : son coude sort vers le flanc +Z (le bloc incliné du moteur barre l'arrière), puis le boyau recule, en dehors
    // des boyaux de rotation quand ils se replient derrière la tête.
    // Sortie droite de la longueur de l'embout, puis quart de tour de onze rayons.
    const depart = k === 2
      ? [p, [p[0], p[1], p[2] + 0.075], ...[30, 60, 90].map((g) => (g * Math.PI) / 180).map((g) => [p[0] - 0.12 * (1 - Math.cos(g)), p[1] + (dessus ? 0.012 * Math.sin(g) : 0), p[2] + 0.075 + 0.12 * Math.sin(g)])]
      : [p, [p[0] + n[0] * 0.06, p[1] + n[1] * 0.06, p[2]], [p[0] + n[0] * 0.16, p[1] + n[1] * 0.16, p[2]]];
    const boucle = [];
    if (dessus) {
      // Couchés sur le longeron +Z de la poutre, puis repli par-dessus son bord.
      const yt = BEAM.top + 0.012 + [r, r, 0.044 + r, 0.044 + r][k], zt = [0.24, 0.195, 0.235, 0.205][k]; // B en dedans : les deux gros se replient sans se croiser
      const x0 = Math.min(p[0] - 0.55, p[0] + n[0] * 0.5);
      boucle.push(k === 2 ? [p[0] - 0.4, p[1] * 0.45 + yt * 0.55, (p[2] + zt) / 2 + 0.06] : [p[0] - 0.34, p[1] * 0.55 + yt * 0.45 + (k === 3 ? 0.07 : 0), (p[2] + zt) / 2 + 0.02]);
      for (let x = x0; x > repli + 0.12; x -= 0.14) boucle.push([x, yt, zt]);
      // Repli par-dessus le bord : demi-tour ouvert vers l'extérieur, de la poutre au support (rayon de six fois celui du boyau).
      const b = [0, 0, -0.03, 0.05][k], xc = repli - 0.06 - b, zc = 0.5 + dz, R = (zc - zt) / 2;
      for (let a = 0; a <= 180; a += 15) { const u = (a * Math.PI) / 180, w = a / 180; boucle.push([xc - R * Math.sin(u), yt + 0.045 * Math.sin(u) + (y + 0.01 - yt) * w * w, zt + R * (1 - Math.cos(u))]); }
    } else if (k === 2) {
      boucle.push([repli + 0.2, p[1] - 0.05, 0.56], [repli + 0.04, p[1] - 0.16, 0.565], [repli - 0.03, (p[1] + y) / 2 - 0.02, 0.555], [repli + 0.01, y + 0.1, 0.52]);
    } else {
      const xr = repli + [0, -0.035, 0, -0.035][k];
      boucle.push([xr + 0.08, p[1] - 0.03, 0.42 + dz], [xr - 0.06, p[1] - 0.14, 0.47 + dz], [xr - 0.1, (p[1] + y) / 2, 0.48 + dz], [xr - 0.04, y + 0.1, 0.45 + dz]);
    }
    const flanc = [];
    for (let x = repli + (dessus ? 0.2 : 0.12); x < plaque - 0.02; x += 0.12) { const q = ligne(x), e = ecarte(x, plaque); flanc.push([x, q.y + dy * e, q.z + dz * e]); }
    flanc.push([plaque, yp, zp]);
    // Drain et mandrin : de la plaque, ils retombent vers l'avant, contournent le bout du traîneau au sol et montent au
    // bloc de deux coupleurs de son longeron −Z.
    if (k >= 2) {
      const j = k - 2, w = 0.09 * j, X = 1.72 + w;
      const tour = [[plaque + 0.12, yp - 0.006, zp + 0.005], [plaque + 0.26, yp - 0.08, zp + 0.05], [plaque + 0.4, yp - 0.27, zp + 0.12 + w], [plaque + 0.5, 0.2, zp + 0.21 + w], [plaque + 0.62, fl, zp + 0.29 + w],
        [X + 0.12, fl, 0.42 + w], [X + 0.2, fl, 0], [X + 0.2, fl, -0.6], [X + 0.13, fl, -1.02 - w], [X - 0.06, fl, -1.25 - w]];
      return { pts: [...depart, ...boucle, ...flanc, ...tour, ...versBloc(BLOC_AVANT, j, fl)].reverse(), r };
    }
    // Après la plaque : sortie droite, retombée en éventail, puis retour vers l'arrière au sol.
    const e = 0.075 * (k + 1);
    const chute = [[plaque + 0.17, yp - 0.002, zp + 0.002], [plaque + 0.29 + e * 0.3, yp - 0.05, zp + 0.04], [plaque + 0.38 + e * 0.4, yp - 0.25, zp + 0.13 + e * 0.4],
      [plaque + 0.36 + e * 0.4, 0.2, zp + 0.27 + e * 0.6], [plaque + 0.22 + e * 0.3, fl, zp + 0.42 + e]];
    const zs = 0.98 + e, c = contour - 0.05 * k;
    const sol = [[plaque - 0.35, fl, zs + 0.03], [0, fl, zs + 0.06 * Math.sin(k * 2)], [-1.1, fl, zs - 0.05 * k * 0.5], [c, fl, 0.72 + 0.05 * k]];
    sol.push([c, fl, -0.75 - 0.06 * k]);
    return { pts: [...depart, ...boucle, ...flanc, ...chute, ...sol].reverse(), r };
  });
}

/** Boyau k tenu droit dans son union de cloison, à la plaque à raccords ; repli : demi-tour par-dessus le bord de la poutre, gardé tel quel. */
export const tenirPlaque = (k, plaque = 0.98, repli = null) => {
  const B = ligne(plaque), e = ecarte(plaque, plaque), r = k < 2 ? R_ROT : R_PETIT;
  return { p: new THREE.Vector3(plaque, B.y + RANG[k][0] * e, B.z + RANG[k][1] * e), d: new THREE.Vector3(1, 0, 0), l: 6.8 * r + 0.01, net: repli == null ? null : (q) => q.y > 0.87 && q.x > repli - 0.4 && q.x < repli + 0.06 };
};

/** Tracé des boyaux de rotation pour vueEnsembleUnite (option rotation.via). */
export const viaRotationGaine = (reglages) => (J, i) => tracesTete(J, reglages)[i].pts;

let RUBAN = null, JAUNE_LIN = null;
const matiereRuban = () => {
  if (!RUBAN) { RUBAN = mat('plastic').clone(); RUBAN.name = 'spirale-ruban'; RUBAN.color.setHex(0x3b3f43); RUBAN.roughness = 0.6; }
  return RUBAN;
};

/** Gaine en ruban de plastique enroulé : tours larges qui se recouvrent (bord en marche d'escalier à chaque tour). */
export function gaineRuban(pts, R, pas = 0.046) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const L = c.getLength(), n = Math.ceil(L / 0.0065), m = 22;
  const F = c.computeFrenetFrames(n, false);
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const C = c.getPointAt(i / n), s = (i / n) * L;
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * Math.PI * 2;
      const t = (((s / pas - j / m) % 1) + 1) % 1; // place dans le tour : 0 au bord recouvrant, 1 au bord recouvert
      const rr = R * (t < 0.1 ? 0.93 + 0.9 * t : 1.02 - 0.09 * (t - 0.1)) * (i === 0 || i === n ? 0.9 : 1);
      const d = F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a));
      pos.push(C.x + d.x * rr, C.y + d.y * rr, C.z + d.z * rr);
      if (i < n && j < m) { const q = i * (m + 1) + j; idx.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, matiereRuban());
  o.userData.noEdges = true;
  return o;
}

/**
 * Union de cloison enfilée sur un boyau de rayon r, le long de +Y, y = 0 au milieu de la tôle (1 cm) : le boyau passe dedans
 * d'un seul maillage, les anneaux creux le cachent sur toute la longueur du raccord.
 */
function unionCloison(api, r) {
  const { lathe, merged } = api.S, i = r * 1.004, f = [];
  const anneau = (y0, y1, e, seg) => f.push(lathe([[i, y0], [e, y0], [e, y1], [i, y1], [i, y0]], 'zinc', { seg }));
  for (const s of [1, -1]) {
    const y = (a) => s * (0.005 + a * r), o = (a, b) => [Math.min(y(a), y(b)), Math.max(y(a), y(b))];
    anneau(...o(0, 0.65), 1.5 * r, 6); // six-pans de cloison, contre la tôle
    anneau(...o(0.75, 1.95), 1.42 * r, 6); // écrou tournant
    anneau(...o(1.95, 2.25), 1.16 * r, 18);
    for (let k = 0; k < 4; k++) { anneau(...o(2.25 + k * 1.05, 3.0 + k * 1.05), 1.32 * r, 18); anneau(...o(3.0 + k * 1.05, 3.3 + k * 1.05), 1.2 * r, 18); } // douille et ses sillons
  }
  return merged(f, 'zinc');
}

/** Milieu des deux boyaux de rotation posés, là où garde(point, rang) est vrai (tronçon continu, un point tous les 6 cm). */
function milieu(rot, garde) {
  const [A, B] = rot.map((t) => t.userData.hose.pts);
  const out = [];
  let j0 = 0;
  for (let i = 0; i < A.length; i += 3) {
    if (!garde(A[i])) { if (out.length) break; continue; }
    let best = 1e9, bj = j0;
    for (let j = out.length ? Math.max(0, j0 - 12) : 0; j < (out.length ? Math.min(B.length, j0 + 24) : B.length); j++) { const d = A[i].distanceToSquared(B[j]); if (d < best) { best = d; bj = j; } }
    j0 = bj;
    out.push(A[i].clone().add(B[bj]).multiplyScalar(0.5));
  }
  return out;
}

/**
 * Ajouts de vueEnsembleUnite : drain et mandrin dans le faisceau, gaine en ruban, plaque à raccords, boyaux jaunes du
 * refroidisseur. reglages : ceux de tracesTete, plus eau : { x (abscisse de la chute par rapport à la tête), lover: [x, z] }.
 */
export function boyauxDeLaTete(reglages) {
  return (api, { J, rot, suivre, finir }) => {
    const { group, at, cyl, extrude, nut, rod } = api.S;
    const V = (a) => new THREE.Vector3(...a);
    const traces = tracesTete(J, reglages), { repli, plaque = 0.98, dessus } = reglages;
    const objets = [], B = ligne(plaque);
    const bouchon = (t, r, bout = 0) => {
      const P = t.userData.hose.pts, a = P[bout ? P.length - 1 : 0], b = P[bout ? P.length - 4 : 3];
      const u = a.clone().sub(b).normalize();
      const g = group(at(cyl(r * 1.22, 0.05, 'steel', { seg: 18 }), [0, 0.01, 0]), at(cyl(r * 1.5, 0.018, 'steel', { seg: 6 }), [0, 0.04, 0])); // bouchon plein, tête à six pans
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u);
      g.position.copy(a);
      return g;
    };
    const petits = [2, 3].map((k) => suivre(traces[k].pts.map(V), traces[k].r, { mou: 0.5, coudes: 120, serti: [true, false], tenir: tenirPlaque(k, plaque, dessus ? repli : null) }));
    petits.forEach((t, k) => Object.assign(t.userData, CIRCUIT_TETE[k]));
    objets.push(blocTete(api, BLOC_AVANT));
    // Gaine : tout le flanc (et le repli) ; couché sur la poutre, un second tronçon avant le repli.
    objets.push(gaineRuban(milieu(rot, (q) => { const l = ligne(q.x); return Math.abs(q.y - l.y) < 0.06 && q.x < plaque - 0.34 && q.x > repli && Math.abs(q.z - l.z) < 0.08; }), R_GAINE));
    if (dessus) objets.push(gaineRuban(milieu(rot, (q) => q.y > BEAM.top && q.y < BEAM.top + 0.09 && q.x > repli + 0.03 && q.x < repli + 0.42 && q.z < 0.4), R_GAINE));
    // Plaque à raccords au bout avant du support : tôle debout, une union de cloison par boyau (six-pans contre la tôle,
    // écrou tournant et douille sertie de chaque côté), dans l'axe du boyau à cet endroit.
    const q4 = RANG.map((_, k) => ({ ...tenirPlaque(k, plaque), r: k < 2 ? R_ROT : R_PETIT }));
    objets.push(at(extrude([[-0.1, -0.125], [0.1, -0.125], [0.1, 0.075], [-0.1, 0.075]], 0.01, 'darkSteel', { holes: q4.map(({ p, r }) => [B.z - p.z, p.y - B.y, 1.06 * r]) }), [plaque, B.y, B.z], [0, Math.PI / 2, 0]));
    q4.forEach(({ p, d, r }) => { const g = unionCloison(api, r); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.position.copy(p); objets.push(g); });

    // Boyaux jaunes : embouts bas et haut du refroidisseur (repère de la tête), raccord d'acier vers l'avant.
    if (!JAUNE_LIN) JAUNE_LIN = new THREE.Color(0xad8a2c).toArray();
    const { x: xc = 0.62, lover = [-1.9, 1.35], rayon = 0.36 } = reglages.eau || {};
    const jaunes = [COOL.yt, COOL.yb].map((yl, i) => {
      const p = pointPose(J, 'Tete', [HX + COOL.x + 0.035, HB + yl, COOL.z]).toArray();
      objets.push(at(nut(0.036, 0.016, 'steel', { axis: 'x' }), [p[0] + 0.008, p[1], p[2]]), rod(p, [p[0] + 0.075, p[1], p[2]], R_EAU + 0.003, 'zinc', 18));
      const q = [p[0] + 0.03, p[1], p[2]], fl = FL + R_EAU, d = 0.05 * i, X = p[0] + xc - 0.06 * i;
      const pts = [q, [q[0] + 0.1, q[1] + 0.012, q[2] + 0.01], [q[0] + 0.24, q[1] + (i ? -0.01 : 0.03), q[2] + 0.05], [q[0] + 0.42, q[1] - (i ? 0.1 : 0.12), q[2] + 0.12],
        [X, q[1] * 0.55, 0.68 + d], [X + 0.02, 0.32, 0.8 + d], [X - 0.08, 0.1, 0.98 + d], [X - 0.28, fl, 1.2 + d], [X - 0.75, fl, 1.42 + 0.6 * d]];
      // Mou lové : une boucle lâche pour le premier, une crosse pour le second (60901, 60902 de la 2884). Le bout sort de la
      // courbe dans son élan et finit droit, bouché, sur le plancher libre : le premier vers l'arrière, le second entre les
      // boyaux de rotation et l'arrivée des deux jaunes.
      const [lx, lz] = [lover[0] + 0.1 * i, lover[1] + 0.05 * i], n = i ? 11 : 18, tour = i ? 1.1 : 2;
      const boucle = (k) => { const a = Math.PI / 2 + k * tour * Math.PI, R = rayon + 0.05 * i - 0.09 * k; return [lx + R * Math.cos(a), lz + R * 0.85 * Math.sin(a)]; };
      for (let k = 0; k <= n; k++) { const [x, z] = boucle(k / n); pts.push([x, fl, z]); }
      const [x1, z1] = boucle(1), sortie = i ? [0.94, 0.34] : [-1, 0.12];
      for (const s of i ? [0.16, 0.33, 0.5] : [0.16, 0.34, 0.52, 0.7]) pts.push([x1 + sortie[0] * s, fl, z1 + sortie[1] * s]);
      const t = suivre(pts.map(V), R_EAU, { libre: true, soi: true, mou: 0.6 });
      Object.assign(t.userData, { teinte: JAUNE_LIN, saleteTeinte: 1.7, sansHabillage: true, circuit: 'eau', circuitLabel: `Eau : refroidisseur de la tête, embout du ${i ? 'bas' : 'haut'} (hors manuel, autre bout non visible sur les photos)` });
      // Exception de l'audit des raccords (« libre ») : bout bouché, posé au sol ; aucune photo ne montre où il se branche.
      objets.push(bouchon(t, R_EAU, 1));
      return t;
    });
    finir([...petits, ...jaunes]);
    api.add(group(...petits, ...jaunes, ...objets));
  };
}
