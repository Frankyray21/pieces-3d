// Vue d'ensemble d'une unité réelle STM-1500 (registre, docs/registre.md) : la foreuse posée (pose.js, builder P010
// de l'unité), la console P078 et le groupe hydraulique P068 du manuel, les boyaux refaits jusqu'aux raccords de la
// foreuse dans sa pose, et ce que les photos de l'unité montrent en plus (plancher, tige de forage).
//
// Les fonctions de tracé des boyaux au sol (ondulation, coudes arrondis, ponts) reprennent celles de la vue P002 du
// modèle de type (index.js), recopiées ici pour ne rien changer au rendu de celui-ci.
//
// Repère de la vue : celui de la foreuse (origine au sol sous le centre du traîneau, X vers le pied du mât, Y vers le
// haut, Z vers la droite), pour que les caméras retrouvées sur les photos (scripts/photo-calage.mjs) soient
// directement celles de la vue. Console et groupe gardent, par défaut, leur place relative du modèle de type.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tirage, ruban, spirale, encre, spiraleMat } from '../cubex5200-2500/boyau-reel.js';
import { HEAD_PORTS, SLED_VIA, MECA } from './drill.js';
import { HEAD_PORT_N } from './head.js';
import { PP_VIA } from './powerpack.js';
import { CON_PACK_VIA, CON_ROT, CON_SLED, CON_BACK_N } from './console.js';
import { boyauxDos, gainer, consoleAcier, coupleur, raccordsDos } from './console-arriere.js';
import { poseDe, pointPose } from './pose.js';
import { plancherUnite } from '../unites/plancher.js';

/** Place de la console et du groupe dans le repère de la foreuse (disposition de la vue P002 du modèle de type). */
export const DISPOSITION_TYPE = {
  console: { pos: [-2.709, 0, -4.18], yaw: Math.PI / 2 + 1.84 }, // P002 : console à [1,75 ; 0 ; −0,9], lacet π/2,
  groupe: { pos: [-3.727, 0, -7.115], yaw: 1.84 }, //               groupe à [4,85 ; 0 ; −1,1], foreuse à [−3 ; 0 ; 0,6], lacet −1,84
};
const FLOOR = 0.025;

const onde = (x, z) => [
  0.045 * Math.sin(1.3 * x + 0.6) * Math.cos(0.8 * z + 0.3),
  0.045 * Math.sin(1.1 * z + 1.1) * Math.cos(0.9 * x - 0.4),
];
const lisse = (t) => t * t * (3 - 2 * t);
function arrondir(pts, r) {
  const low = (q) => q.y < FLOOR + r + 0.005;
  const out = [pts[0]];
  for (let k = 1; k < pts.length - 1; k++) {
    const p0 = pts[k - 1], p = pts[k], p1 = pts[k + 1];
    if (!low(p0) || !low(p) || !low(p1)) { out.push(p); continue; }
    const a = p.clone().sub(p0), b = p1.clone().sub(p);
    const la = a.length(), lb = b.length();
    if (la < 1e-4 || lb < 1e-4) { out.push(p); continue; }
    a.divideScalar(la); b.divideScalar(lb);
    if (a.dot(b) > 0.94) { out.push(p); continue; }
    const t = Math.min(0.2, 0.4 * Math.min(la, lb));
    const t1 = p.clone().addScaledVector(a, -t), t2 = p.clone().addScaledVector(b, t);
    for (let j = 0; j <= 6; j++) {
      const s = j / 6, m = 1 - s;
      out.push(t1.clone().multiplyScalar(m * m).addScaledVector(p, 2 * m * s).addScaledVector(t2, s * s));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/**
 * Lissage d'un boyau : un vrai boyau ne fait ni coude vif ni marche d'escalier. Points rééchantillonnés tous les 2 cm,
 * puis lissage laplacien (rayon d'environ 12 cm) ; les 10 premiers et derniers centimètres (embouts sertis, sortie
 * droite des raccords) ne bougent pas ; jamais sous le plancher.
 */
function lisser(pts, r, { pas = 0.02, fixe = 0.1, tours = 36 } = {}) {
  if (pts.length < 3) return pts;
  const ech = [pts[0].clone()];
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], n = Math.max(1, Math.ceil(a.distanceTo(b) / pas));
    for (let j = 1; j <= n; j++) ech.push(a.clone().lerp(b, j / n));
  }
  const s = [0];
  for (let k = 1; k < ech.length; k++) s.push(s[k - 1] + ech[k].distanceTo(ech[k - 1]));
  const L = s[s.length - 1];
  const libre = ech.map((_, k) => s[k] > fixe && s[k] < L - fixe);
  let cur = ech;
  for (let t = 0; t < tours; t++) {
    cur = cur.map((q, k) => {
      if (!libre[k]) return q;
      const m = cur[k - 1].clone().add(cur[k + 1]).multiplyScalar(0.25).addScaledVector(q, 0.5);
      if (m.y < FLOOR + r) m.y = FLOOR + r;
      return m;
    });
  }
  return cur;
}

/**
 * Habillage d'un boyau noir (comme boyau-reel.js de la Cubex 2500) : bande imprimée du fabricant en tirets verts le
 * long du boyau et, sur environ un long boyau sur trois, spirale de protection en plastique près d'un bout.
 * Tirage pseudo-aléatoire amorcé par les deux bouts : le même à chaque chargement.
 */
function habiller(api, t, pts, r) {
  const T = api.THREE;
  const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const L = curve.getLength();
  if (L < 0.3) return;
  const a = pts[0].toArray(), b = pts[pts.length - 1].toArray();
  const rnd = tirage(a, b);
  const n = Math.max(16, Math.min(400, Math.round(L / 0.01)));
  const frames = curve.computeFrenetFrames(n, false);
  const bout = 0.08 / L;
  const phi = rnd() * Math.PI * 2;
  const geos = [];
  let u = bout;
  while (u < 1 - bout) {
    const u1 = Math.min(1 - bout, u + (0.03 + 0.02 * rnd()) / L);
    if (u1 - u > 0.008 / L) geos.push(ruban(curve, frames, n, u, u1, r, phi, r * 0.55));
    u = u1 + 0.012 / L;
  }
  if (geos.length) t.add(new T.Mesh(mergeGeometries(geos), encre()));
  if (L > 1 && rnd() < 0.33) {
    const len = Math.min(0.45, L * 0.25) / L, debut = rnd() < 0.5;
    const s0 = debut ? bout + 0.01 : 1 - bout - len - 0.01;
    t.add(new T.Mesh(spirale(curve, frames, n, s0, s0 + len, r), spiraleMat()));
  }
}

/** Routeur de boyaux (mêmes règles que la vue P002 du modèle de type). */
function routeur(api) {
  const { tube } = api.S;
  const V = (a) => new api.THREE.Vector3(...a);
  const end = (p, n, r, out, shift) => {
    const floor = FLOOR + r;
    const g = p.clone().addScaledVector(n, out).add(shift || V([0, 0, 0])).setY(floor);
    const pts = [p, p.clone().addScaledVector(n, Math.min(0.18, out * 0.45))];
    if (pts[1].y > floor + 0.3) pts.push(g.clone().setY(floor + 0.2));
    pts.push(g);
    return pts;
  };
  const bridge = (pts, r, over) => {
    const flat = (q) => q.y < FLOOR + r + 0.005;
    const dense = [];
    pts.forEach((q, k) => {
      const prev = pts[k - 1];
      if (prev && flat(prev) && flat(q)) {
        const n = Math.ceil(prev.distanceTo(q) / 0.025);
        for (let j = 1; j < n; j++) dense.push(prev.clone().lerp(q, j / n));
      }
      dense.push(q.clone());
    });
    const need = dense.map((q) => {
      if (!flat(q)) return null;
      let h = null;
      over.forEach((o) => o.pts.forEach((c, k) => {
        const c0 = o.pts[k - 1];
        if (!c0 || Math.min(c.y, c0.y) > FLOOR + o.r + 0.03) return;
        const ex = c.x - c0.x, ez = c.z - c0.z, t = Math.min(1, Math.max(0, ((q.x - c0.x) * ex + (q.z - c0.z) * ez) / (ex * ex + ez * ez || 1)));
        const d = Math.hypot(q.x - c0.x - t * ex, q.z - c0.z - t * ez);
        if (d < o.r + r + 0.015) h = Math.max(h ?? 0, c0.y + t * (c.y - c0.y) + o.r + r + 0.005);
      }));
      return h;
    });
    const ramp = 0.15;
    return dense.map((q) => {
      if (!flat(q)) return q;
      let h = q.y;
      need.forEach((top, j) => {
        if (top === null) return;
        const s = Math.hypot(q.x - dense[j].x, q.z - dense[j].z);
        if (s < ramp) h = Math.max(h, top - (top - q.y) * s / ramp);
      });
      return q.clone().setY(h);
    });
  };
  const run = (A, B, r, over) => {
    const a = A.via ? A.via.slice().reverse() : end(A.p, A.n, r, A.out ?? 0.4, A.shift);
    const b = B.via ? B.via : end(B.p, B.n, r, B.out ?? 0.4, B.shift).reverse();
    const ga = a[a.length - 1], gb = b[0];
    const u = gb.clone().sub(ga).setY(0);
    const len = u.length();
    u.normalize().multiplyScalar(Math.min(0.3, len * 0.3));
    const pa = ga.clone().add(u), pb = gb.clone().sub(u), Lm = pa.distanceTo(pb);
    const nm = Math.max(1, Math.ceil(Lm / 0.15)), mid = [];
    for (let j = 1; j < nm; j++) {
      const q = pa.clone().lerp(pb, j / nm), sm = (Lm * j) / nm;
      const w = lisse(Math.min(1, sm / 0.6)) * lisse(Math.min(1, (Lm - sm) / 0.6));
      const [dx, dz] = onde(q.x, q.z);
      mid.push(q.add(V([w * dx, 0, w * dz])));
    }
    let pts = arrondir([...a, pa, ...mid, pb, ...b], r);
    const low = (q) => q.y < FLOOR + r + 0.005;
    pts = pts.flatMap((q, k) => {
      const prev = pts[k - 1];
      if (!prev || !low(prev) || !low(q)) return [q];
      const n = Math.ceil(prev.distanceTo(q) / 0.15);
      return [...Array.from({ length: n - 1 }, (_, j) => prev.clone().lerp(q, (j + 1) / n)), q];
    });
    if (over) pts = bridge(pts, r, over);
    pts = lisser(pts, r);
    // Les rampes par-dessus les boyaux déjà posés, refaites sur le tracé lissé, puis adoucies.
    if (over) pts = lisser(bridge(pts, r, over), r, { tours: 10 });
    let L = 0;
    for (let k = 1; k < pts.length; k++) L += pts[k].distanceTo(pts[k - 1]);
    const t = tube(pts.map((q) => q.toArray()), r, 'hose', { seg: Math.ceil(L / 0.02), radial: 18 });
    habiller(api, t, pts, r);
    t.userData.hose = { pts, r };
    return t;
  };
  return { run, V };
}

/**
 * Boyaux de rotation dans la pose : sortie du coude du moteur (côté +Z de la tête), le long du flanc +Z du mât vers le
 * haut jusqu'à `montee` (abscisse du mât au repos, m), où le faisceau quitte le mât et pend jusqu'au plancher, côté +Z
 * (photo-4 : faisceau pendu à droite du mât vu de l'arrière ; photo-3 et photo-5 : derrière le mât) ; au sol, il
 * contourne l'arrière du traîneau (`contour`, x du passage) vers la console. Points du sol vers le raccord.
 */
function viaRotation(J, i, { montee = -1.1, pied = [-1.25, 1.05], contour = -2.25 } = {}) {
  const p = HEAD_PORTS[i], [nx, ny] = HEAD_PORT_N;
  const P = (q) => pointPose(J, 'Mat', q).toArray();
  const zf = 0.42 + 0.05 * i; // à l'extérieur du flanc +Z de la poutre (longeron à |z| 0,277, moteur de la tête)
  const xm = montee - 0.08 * i;
  const haut = P([xm, 0.88, zf + 0.04]);
  const fl = 0.047, dz = 0.06 * i;
  const sol = [pied[0] - 0.06 * i, fl, pied[1] + dz];
  const mi = [haut[0] * 0.55 + sol[0] * 0.45, haut[1] * 0.45, (haut[2] + sol[2]) / 2 + 0.1];
  return [
    [contour - 0.06 * i, fl, -0.75 - dz], [contour - 0.06 * i, fl, 0.6 + dz], [sol[0] - 0.35, fl, sol[2]],
    sol, [sol[0] + 0.03, 0.3, sol[2] - 0.03], mi, haut,
    P([(xm + p[0]) / 2, 0.95, zf]), P([p[0] - 0.25, p[1] + 0.02, zf - 0.02]),
    P([p[0] + nx * 0.12, p[1] + ny * 0.12, p[2] + 0.03]), P([p[0] + nx * 0.06, p[1] + ny * 0.06, p[2]]), P(p),
  ];
}

/**
 * Vue d'ensemble d'une unité. options :
 *   disposition : { console, groupe } (place dans le repère de la foreuse ; DISPOSITION_TYPE par défaut)
 *   plancher    : { x0, x1, z0, z1, planches } (plancherUnite), ou liste de tels pans (un seul repère de liste), ou null
 *   tige        : { x0, x1 } bouts de la tige de forage le long de l'avance (repère du mât au repos), ou null
 *   rotation    : { montee, pied } tracé du faisceau de rotation (voir viaRotation), ou { via(J, i, outils) } : tracé
 *                 propre à l'unité (points du sol vers le raccord i de la tête ; outils : HEAD_PORTS, HEAD_PORT_N, pointPose)
 *   traineau    : { via(i, via) } : tracé propre à l'unité des boyaux console → sélecteurs du traîneau (via : points
 *                 du modèle de type, du sol vers le raccord i de SLED_PORTS ; renvoie les points à suivre)
 *   lignes      : repères des lignes ajoutées « hors manuel » { plancher: '4', tige: '5' }
 *   console     : (cons) => void, retouches de la console posée (ex. plaques d'une autre couleur que sur le modèle de type)
 *   groupe      : (pack) => void, retouches du groupe hydraulique posé (ex. porte de la boîte électrique d'après photos)
 *   ajouts      : (api, { drill, J }) => void, pour poser d'autres lignes hors manuel de l'unité (drill : foreuse posée)
 *   vue         : retouches de la view renvoyée (dir : direction par défaut ; cadre : boîte cadrée par défaut, la
 *                 foreuse posée si rien n'est donné ; cadre: null pour cadrer toute la place)
 */
export function vueEnsembleUnite(api, o = {}) {
  const { at, group, cyl } = api.S;
  const disp = o.disposition || DISPOSITION_TYPE;
  const drill = api.sub('P010');
  const cons = consoleAcier(at(api.sub('P078'), disp.console.pos, [0, disp.console.yaw, 0]));
  const pack = at(api.sub('P068'), disp.groupe.pos, [0, disp.groupe.yaw, 0]);
  if (o.console) o.console(cons); // retouches de la console propres à l'unité (ex. couleur des plaques)
  if (o.groupe) o.groupe(pack); // retouches du groupe hydraulique propres à l'unité (ex. porte de la boîte électrique)
  [drill, cons, pack].forEach((x) => x.updateMatrixWorld(true));
  const J = poseDe(drill);
  const { run, V } = routeur(api);
  const W = (obj, p) => obj.localToWorld(V(p));
  const D = (obj, d) => V(d).transformDirection(obj.matrixWorld);
  const circ = (t, circuit, circuitLabel, circuitFrom, circuitTo) => Object.assign(t.userData, { circuit, circuitLabel, circuitFrom, circuitTo }) && t;
  const hoses = [];
  const cBack = D(cons, CON_BACK_N);
  const PACK_CIRC = [
    ['pression', 'Pression : groupe → console'], ['retour', 'Retour : console → groupe'], ['drain', 'Drain : console → groupe'],
  ];
  // o.groupeTour(i) : points au sol (repère du groupe) ajoutés avant le tracé du modèle de type, pour contourner le
  // groupe quand il est tourné autrement que dans la disposition du modèle de type.
  const tour = (i) => (o.groupeTour ? o.groupeTour(i) : []);
  // Groupe déplacé (groupeTour) : les boyaux ne font pas le détour vers +X de la console, ils partent droit vers lui.
  PP_VIA.forEach((via, i) => { const t = run({ via: (o.groupeTour ? CON_PACK_VIA[2 - i].slice(2) : CON_PACK_VIA[2 - i]).map((q) => W(cons, q)) }, { via: [...tour(i), ...via].map((q) => W(pack, q)) }, i === 0 ? 0.022 : 0.017); if (i < 2) gainer(t); hoses.push(circ(t, ...PACK_CIRC[i])); });
  // Rotation A et B : console → moteur de la tête, faisceau pendu le long du mât.
  // Tracé propre à une unité (o.rotation.via(J, i, outils) → points du sol vers le raccord), sinon viaRotation.
  const viaRot = (i) => (o.rotation?.via ? o.rotation.via(J, i, { HEAD_PORTS, HEAD_PORT_N, pointPose }) : viaRotation(J, i, o.rotation));
  const rot = [0, 1].map((i) => run({ p: W(cons, CON_ROT[i]), n: cBack }, { via: viaRot(i).map((q) => V(q)) }, 0.022));
  rot.forEach((t, i) => circ(t, i ? 'rotation-b' : 'rotation-a', `Rotation ${'AB'[i]} : console → moteur de la tête`));
  rot.forEach(gainer); // gros boyaux sous gaine tressée (photos)
  hoses.push(...rot);
  // Console → sélecteurs du traîneau (le traîneau ne bouge pas : tracés du modèle de type).
  // Tracé propre à une unité (o.traineau.via(i, via) → points du sol vers le raccord i), sinon celui du modèle de type.
  const viaSled = (via, i) => (o.traineau?.via ? o.traineau.via(i, via) : via);
  SLED_VIA.forEach((via, i) => hoses.push(circ(run({ p: W(cons, CON_SLED[i]), n: cBack }, { via: viaSled(via, i).map((q) => W(drill, q)) }, 0.016),
    i < 2 ? 'avance-treuil' : 'mat', `Console → sélecteur mât / treuil ${i < 2 ? 'gauche' : 'droit'}`)));

  // Raccords du dos de la console vus sur les photos : boyaux couchés vers la foreuse, bouchés au bout.
  // Raccords du dos de la console sans destination au manuel (WATER PUMP OUT, WIRE LINE, PRESSION 3, SETUP 1 et 2) :
  // François veut ces boyaux branchés. Le schéma hydraulique (page 4.15) manque à notre copie du manuel : hypothèse
  // du modèle, ils vont au traîneau, comme les boyaux console → sélecteurs, sur un bloc de raccords boulonné sur le
  // longeron −Z du traîneau (côté console), coupleurs tournés vers l'extérieur : les boyaux en sortent dans l'axe et
  // retombent au sol en une courbe douce (rayon de cintrage ≥ 8 diamètres), sans passer par-dessus le caisson.
  const branchements = {};
  const bloc = { x0: 0.6, x1: 0.92, y0: 0.14, y1: 0.205, z0: -0.53, z1: -0.47 };
  const blocG = [api.S.at(api.S.box(bloc.x1 - bloc.x0, bloc.y1 - bloc.y0, bloc.z1 - bloc.z0, 'darkSteel', { r: 0.004 }), [(bloc.x0 + bloc.x1) / 2, (bloc.y0 + bloc.y1) / 2, (bloc.z0 + bloc.z1) / 2])];
  const yb = (bloc.y0 + bloc.y1) / 2;
  const VERS = { 'WATER PUMP OUT': 'eau', 'WIRE LINE': 'treuil', 'PRESSION 3': 'pression 3', 'SETUP 1': 'mise en place 1', 'SETUP 2': 'mise en place 2' };
  raccordsDos().forEach((c, i, tous) => {
    const k = i - (tous.length - 1) / 2;
    const x = (bloc.x0 + bloc.x1) / 2 + k * 0.062;
    const cp = coupleur(api, c.r);
    cp.rotation.x = -Math.PI / 2; // construit selon +Y, tourné vers −Z (vers la console)
    cp.position.set(x, yb, bloc.z0);
    blocG.push(cp);
    const zt = bloc.z0 - (0.012 + 0.07 + 0.046);
    const tip = [x, yb, zt];
    // Retombée : droite sur 6 cm, puis courbe jusqu'au sol, un peu en éventail.
    const sol = (q) => W(drill, q).setY(FLOOR + c.r);
    const via = [sol([x + k * 0.05, 0, zt - 0.5]), W(drill, [x + k * 0.03, 0.07, zt - 0.3]), W(drill, [x + k * 0.01, yb - 0.035, zt - 0.17]),
      W(drill, [x, yb, zt - 0.06]), W(drill, tip)];
    branchements[c.nom] = { via, vers: `Foreuse : bloc de raccords du traîneau, voie ${VERS[c.nom] || c.nom} (hypothèse, schéma absent)` };
  });
  const blocRaccords = api.S.group(...blocG);
  blocRaccords.applyMatrix4(drill.matrixWorld);
  hoses.push(...boyauxDos(api, { run, W, D, cons, cible: W(drill, [0, 0, 0]), over: hoses.map((t) => t.userData.hose), branchements }));

  // Cadrage par défaut (view.cadre, src/viewer/Viewer.js) : la foreuse posée, telle que photographiée ; la console, le
  // groupe et le reste du plancher se retrouvent en reculant.
  const boite = new api.THREE.Box3().setFromObject(drill).expandByScalar(0.12);
  api.part('1', drill, [0, 0.4, 0.8]);
  api.part('3', cons, [0, 0.6, 0]);
  api.part('2', pack, [1.2, 0, -0.6]);
  api.add(blocRaccords);
  api.add(group(hoses));

  // Hors manuel, d'après les photos de l'unité.
  if (o.plancher) {
    // Un pan, ou plusieurs pans jointifs (planches de longueur courante) réunis sous le même repère.
    const pans = [].concat(o.plancher).map((p) => plancherUnite(api.S, p));
    api.part(o.lignes?.plancher || '4', pans.length === 1 ? pans[0] : group(...pans), [0, -0.5, 0]);
  }
  if (o.tige) {
    // Tige de forage (taille B, Ø 55,6 mm, comme l'export animé) dans le mandrin et le serre-tiges, le long de l'avance.
    const r = 0.0278, y = MECA.axisY, { x0, x1 } = o.tige;
    const a = pointPose(J, 'Mat', [x0, y, 0]), b = pointPose(J, 'Mat', [x1, y, 0]);
    const g = group(at(cyl(r, x1 - x0, o.tige.matiere || 'rodWorn', { axis: 'x', seg: 24 }), [(x0 + x1) / 2, y, 0]),
      ...(o.tige.bandes || []).map((x) => at(cyl(r + 0.0015, 0.05, 'blue', { axis: 'x', seg: 24 }), [x, y, 0])));
    // Repère du mât au repos → pose (matrice du corps Mat).
    g.applyMatrix4(J.get('Mat'));
    void a; void b;
    api.part(o.lignes?.tige || '5', g, [0, 0.3, 0.4]);
  }
  // Ajouts propres à l'unité (o.ajouts(api, { drill, J }) : lignes hors manuel posées sur la foreuse).
  if (o.ajouts) o.ajouts(api, { drill, J });
  return { view: { dir: [0.35, 0.45, -1.0], cadre: { min: boite.min.toArray(), max: boite.max.toArray() }, ...o.vue } };
}
