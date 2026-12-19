// Clés à tube « pleine prise » (full grip tube wrenches) pendues au panneau rouge derrière la table à carottes (décor de
// la place de travail, faites avec le modèle du catalogue src/models/cle-a-tube) : rendues mobiles pour décoller et
// resserrer le boîtier d'arrache-carotte (vidage-carotte.js).
//
// Dans le décor, les pièces sont fondues par matériau (les deux clés dans le même maillage, le boulon et l'axe avec
// d'autres pièces de zinc et d'acier foncé) et la mâchoire crochet est ouverte de OUVERT degrés, comme sur la photo de
// référence. Chaque clé est donc découpée dans ces maillages (triangles dans sa boîte), en trois morceaux qui bougent
// comme dans le catalogue : la mâchoire de liaison (avec l'axe et le boulon), la mâchoire crochet, qui tourne sur son
// boulon pour se refermer (phi : ouverture), et le manche, qui tourne sur son axe (psi : relevé ; appuyé, il serre).
// Rien n'est ajouté au décor.
//
// Repère de l'outil (celui du catalogue, en mètres) : origine au centre du tube pris, x le long du manche (le manche
// part vers −x), z le long du tube. La clé est faite pour le tube intérieur N (Ø 55,6 mm) : sur un tube plus mince
// (BQ, Ø 42,9 mm), ses mâchoires gardent du jeu ; on la pose le sabot de la mâchoire de liaison contre le tube.
import * as THREE from 'three';
import { AXE_A, AXE_B, OUVERT, R, CROCHET, R_ERGOT, LIAISON, MANCHE } from '../models/cle-a-tube/index.js';

const MM = 0.001;
const NOMS = /^(cle-tube-(forge|poli|brasure|carbure)|darkSteel|zinc)$/;
const FIXES = /^(darkSteel|zinc)$/; // axe du manche, boulon, rondelle et écrou : jamais avec la mâchoire crochet
/** Milieu du manche (repère de l'outil, m) : ligne médiane sous l'axe. */
export const Y_MANCHE = (AXE_A.y - MANCHE.decale) * MM;
/** Direction (degrés, repère de l'outil) du milieu du sabot de la mâchoire de liaison. */
export const DIR_SABOT = (LIAISON.de + LIAISON.a) / 2;

/** Rotation (repère de l'outil, m) du manche relevé de psi degrés : autour de son axe A, de −psi (comme le catalogue). */
const _tm = new THREE.Matrix4();
export function tourManche(psi, out = new THREE.Matrix4()) {
  const m = _tm;
  return out.makeTranslation(AXE_A.x * MM, AXE_A.y * MM, 0).multiply(m.makeRotationZ(-psi * Math.PI / 180))
    .multiply(m.makeTranslation(-AXE_A.x * MM, -AXE_A.y * MM, 0));
}

/**
 * @param {THREE.Object3D} groupe  décor (place de travail)
 * @returns {{ ok: boolean, repos: THREE.Matrix4[], poser: Function, ranger: Function }}
 *   repos[i] : repère de l'outil de la clé i (0 : gauche, 1 : droite) pendue au panneau ;
 *   poser(i, M, phi, psi) : clé i à son repère M (outil → monde, mâchoire de liaison), mâchoire crochet ouverte de phi
 *   degrés, manche relevé de psi degrés (0 : appuyé, comme pendue).
 */
export function creerCles(groupe) {
  groupe.updateMatrixWorld(true);
  const sources = [];
  let forge = null;
  groupe.traverse((o) => {
    if (!o.isMesh || !NOMS.test(o.name) || !o.geometry?.index) return;
    sources.push(o);
    if (o.name === 'cle-tube-forge') forge = o;
  });
  const vide = { ok: false, repos: [], poser() {}, ranger() {} };
  if (!forge) return vide;
  // boîte des deux clés (corps forgés, élargie pour le boulon et l'axe qui dépassent des joues)
  const boite = new THREE.Box3().setFromObject(forge);
  const xMi = (boite.min.x + boite.max.x) / 2; // entre les deux clés
  boite.expandByVector(new THREE.Vector3(0.006, 0.006, 0.025));

  // triangles de chaque clé, par maillage source ; bornes du boulon (B), de l'axe (A) et des joues (z) de chaque clé
  const _v = new THREE.Vector3(), _c = new THREE.Vector3();
  const tri = sources.map(() => [[], []]); // [source][clé] : indices des triangles
  const bornes = [0, 1].map(() => ({ A: new THREE.Box3(), B: new THREE.Box3(), z: new THREE.Box3() }));
  const sommetsMonde = sources.map((o) => {
    const pos = o.geometry.attributes.position, w = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) _v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).toArray(w, 3 * i);
    return w;
  });
  sources.forEach((o, s) => {
    const idx = o.geometry.index, w = sommetsMonde[s];
    for (let t = 0; t < idx.count; t += 3) {
      _c.set(0, 0, 0);
      for (let k = 0; k < 3; k++) _c.add(_v.fromArray(w, 3 * idx.getX(t + k)));
      _c.divideScalar(3);
      if (!boite.containsPoint(_c)) continue;
      const cle = _c.x < xMi ? 0 : 1;
      tri[s][cle].push(t);
      const b = o.name === 'darkSteel' ? bornes[cle].A : o.name === 'zinc' ? bornes[cle].B : o === forge ? bornes[cle].z : null;
      if (b) for (let k = 0; k < 3; k++) b.expandByPoint(_v.fromArray(w, 3 * idx.getX(t + k)));
    }
  });
  if (bornes.some((b) => b.A.isEmpty() || b.B.isEmpty())) return vide;

  // repère de l'outil de chaque clé pendue : rotation dans le plan de la clé tirée de l'axe (A) et du boulon (B)
  const repos = bornes.map((b) => {
    const a = b.A.getCenter(new THREE.Vector3()), bb = b.B.getCenter(new THREE.Vector3());
    const th = Math.atan2(bb.y - a.y, bb.x - a.x) - Math.atan2(AXE_B.y - AXE_A.y, AXE_B.x - AXE_A.x);
    const co = Math.cos(th), si = Math.sin(th);
    const ox = a.x - (co * AXE_A.x - si * AXE_A.y) * MM, oy = a.y - (si * AXE_A.x + co * AXE_A.y) * MM;
    const zc = (b.z.min.z + b.z.max.z) / 2;
    return new THREE.Matrix4().makeBasis(new THREE.Vector3(co, si, 0), new THREE.Vector3(-si, co, 0), new THREE.Vector3(0, 0, 1)).setPosition(ox, oy, zc);
  });
  const reposInv = repos.map((m) => m.clone().invert());

  // morceaux connexes (sommets soudés par position) : mâchoire crochet si la plupart de ses sommets, refermés
  // (tournés de −OUVERT autour du boulon), tombent dans la mâchoire crochet fermée (arc de prise, dos, ergot, œil) ;
  // manche s'il va loin le long du manche (au-delà de 0,3 m du tube : seuls le manche et son âme y vont)
  const Bx = AXE_B.x, By = AXE_B.y, cO = Math.cos(-OUVERT * Math.PI / 180), sO = Math.sin(-OUVERT * Math.PI / 180);
  const dansCrochet = (p) => { // p : repère de l'outil, en mm
    if (Math.abs(p.z) > 11.25) return false; // les joues de la mâchoire de liaison sont de part et d'autre
    const x = Bx + (p.x - Bx) * cO - (p.y - By) * sO, y = By + (p.x - Bx) * sO + (p.y - By) * cO;
    const r = Math.hypot(x, y), a = Math.atan2(y, x) * 180 / Math.PI;
    if (Math.hypot(x - Bx, y - By) < AXE_B.oeil + 3) return true;
    return r > R - 2 && r < R_ERGOT + 3 && a <= CROCHET.de + 4 && a >= CROCHET.a - 14;
  };
  const morceaux = sources.map(() => [[[], [], []], [[], [], []]]); // [source][clé][0 liaison, 1 crochet, 2 manche] : indices de sommets
  sources.forEach((o, s) => {
    const idx = o.geometry.index, w = sommetsMonde[s];
    for (let cle = 0; cle < 2; cle++) {
      const ts = tri[s][cle];
      if (!ts.length) continue;
      // union-find sur les sommets des triangles retenus
      const par = new Map(), cle2 = new Map();
      const trouve = (i) => { let r = i; while (par.get(r) !== r) r = par.get(r); let j = i; while (par.get(j) !== r) { const n = par.get(j); par.set(j, r); j = n; } return r; };
      const unir = (i, j) => { const a = trouve(i), b = trouve(j); if (a !== b) par.set(a, b); };
      const ajoute = (i) => {
        if (par.has(i)) return;
        par.set(i, i);
        const k = `${Math.round(w[3 * i] * 2e4)},${Math.round(w[3 * i + 1] * 2e4)},${Math.round(w[3 * i + 2] * 2e4)}`;
        if (cle2.has(k)) unir(i, cle2.get(k)); else cle2.set(k, i);
      };
      for (const t of ts) { const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2); ajoute(a); ajoute(b); ajoute(c); unir(a, b); unir(b, c); }
      const vote = new Map();
      for (const i of par.keys()) {
        const r = trouve(i), v = vote.get(r) || [0, 0, 0];
        _v.fromArray(w, 3 * i).applyMatrix4(reposInv[cle]).multiplyScalar(1 / MM);
        v[dansCrochet(_v) ? 1 : 0]++;
        v[2] = Math.min(v[2], _v.x);
        vote.set(r, v);
      }
      for (const t of ts) {
        const v = vote.get(trouve(idx.getX(t)));
        const part = FIXES.test(o.name) ? 0 : v[2] < -300 ? 2 : v[1] > v[0] ? 1 : 0;
        morceaux[s][cle][part].push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
      }
    }
  });

  // nouveaux maillages (mêmes attributs, index réduit) ; les sources gardent leurs autres triangles
  const sousGeo = (g, index) => {
    const n = new THREE.BufferGeometry();
    for (const [k, a] of Object.entries(g.attributes)) n.setAttribute(k, a);
    n.setIndex(index);
    n.boundingSphere = g.boundingSphere ? g.boundingSphere.clone() : null;
    return n;
  };
  const pieces = [[[], [], []], [[], [], []]]; // [clé][0 liaison, 1 crochet, 2 manche] : { o, w0, pi }
  sources.forEach((o, s) => {
    const idx = o.geometry.index, pris = new Set([...tri[s][0], ...tri[s][1]]);
    if (!pris.size) return;
    for (let cle = 0; cle < 2; cle++) for (let part = 0; part < 3; part++) {
      const ix = morceaux[s][cle][part];
      if (!ix.length) continue;
      const m = new THREE.Mesh(sousGeo(o.geometry, ix), o.material);
      m.name = `${o.name}-cle${cle ? 'D' : 'G'}${['', '-crochet', '-manche'][part]}`;
      m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.layers.mask = o.layers.mask; m.renderOrder = o.renderOrder;
      m.matrixAutoUpdate = false; m.matrix.copy(o.matrix);
      o.parent.add(m);
      m.updateWorldMatrix(true, false);
      pieces[cle][part].push({ o: m, w0: m.matrixWorld.clone(), pi: m.parent.matrixWorld.clone().invert() });
    }
    const reste = [];
    for (let t = 0; t < idx.count; t += 3) if (!pris.has(t)) reste.push(idx.getX(t), idx.getX(t + 1), idx.getX(t + 2));
    if (reste.length) o.geometry = sousGeo(o.geometry, reste); else o.visible = false;
  });

  const _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _k = new THREE.Matrix4();
  const place = (p, W) => { p.o.matrix.multiplyMatrices(p.pi, _m.multiplyMatrices(W, p.w0)); p.o.matrixWorldNeedsUpdate = true; };
  /**
   * Clé i : repère de l'outil M (outil → monde, mâchoire de liaison), mâchoire crochet ouverte de phi degrés (OUVERT :
   * comme pendue), manche relevé de psi degrés (0 : comme pendue).
   */
  function poser(i, M, phi = OUVERT, psi = 0) {
    _w.multiplyMatrices(M, reposInv[i]);
    for (const p of pieces[i][0]) place(p, _w);
    // mâchoire crochet : tournée de phi − OUVERT autour du boulon (axe z de l'outil)
    _k.makeTranslation(AXE_B.x * MM, AXE_B.y * MM, 0).multiply(_m.makeRotationZ((phi - OUVERT) * Math.PI / 180))
      .multiply(_m.makeTranslation(-AXE_B.x * MM, -AXE_B.y * MM, 0));
    _w.multiplyMatrices(M, _k).multiply(reposInv[i]);
    for (const p of pieces[i][1]) place(p, _w);
    _w.multiplyMatrices(M, tourManche(psi, _k)).multiply(reposInv[i]);
    for (const p of pieces[i][2]) place(p, _w);
  }
  const ranger = () => { for (let i = 0; i < 2; i++) poser(i, repos[i], OUVERT, 0); };
  return { ok: true, repos, poser, ranger, OUVERT };
}
