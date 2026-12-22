// Travailleur refait dans ce dossier (photo de l'étape 14 : vareuse orange à bandes argent et jaune, gants bleus ; casque à
// lampe). Pieds à l'origine, regard vers −Z, 1,80 m casqué. Même contrat que l'ancien : userData.pose({ bassin, penche,
// tourne, regard, pieds, mains, coudes }) ; les mains (repère du parent) et les pieds (repère du travailleur) sont tenus par
// cinématique inverse, gants et bottes repérés par userData.gant et userData.botte (contrôle check-rack).
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { tire, conges } from './commun.js';

const HANCHE = 0.94, CHEVILLE = 0.09, CUISSE = 0.45, TIBIA = 0.4, ECART = 0.095, EPAULE = [0.215, 0.5], BRAS = 0.3, AVANT = 0.3;
const cache = new Map();
const etoffe = (nom, color, roughness = 0.9, fin = 'rubber', plus = {}) => {
  if (!cache.has(nom)) { const m = withFinish(new THREE.MeshStandardMaterial({ color, roughness, ...plus }), fin, { tint: 0.2 }); m.name = nom; cache.set(nom, m); }
  return cache.get(nom);
};
const orange = () => etoffe('rackn-tissu', 0xb04a22), jaune = () => etoffe('rackn-bande', 0xc4ca48, 0.65);
const argent = () => etoffe('rackn-argent', 0xc9cdcf, 0.35, 'galva', { metalness: 0.35 }), gant = () => etoffe('rackn-gant', 0x1f4a7d, 0.7);
const cuir = () => etoffe('rackn-botte', 0x24221f, 0.75), semelle = () => etoffe('rackn-semelle', 0x4a3a28, 0.85), coque = () => etoffe('rackn-casque', 0xdcdcd4, 0.35, 'plastic');

/** Révolution à section ovale : anneaux [y, demi-largeur, demi-profondeur, avance en z], plis d'étoffe d'amplitude p. */
function corps(liste, m, { p = 0, n = 28, carre = 2.4, seg = 4 } = {}) {
  const anneaux = liste[0][0] > liste.at(-1)[0] ? [...liste].reverse() : liste; // toujours du bas vers le haut
  const c = new THREE.CatmullRomCurve3(anneaux.map(([y, a, , z = 0]) => new THREE.Vector3(a, y, z)), false, 'centripetal');
  const c2 = new THREE.CatmullRomCurve3(anneaux.map(([y, , b]) => new THREE.Vector3(b, y, 0)), false, 'centripetal');
  const N = (anneaux.length - 1) * seg, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const a = c.getPoint(i / N), b = c2.getPoint(i / N);
    for (let j = 0; j < n; j++) {
      const t = (j / n) * 2 * Math.PI, ct = Math.cos(t), st = Math.sin(t), k = (Math.abs(ct) ** carre + Math.abs(st) ** carre) ** (-1 / carre);
      const pli = 1 + p * (Math.sin(a.y * 62 + 2.2 * Math.sin(t * 2)) * 0.6 + Math.sin(a.y * 31 + t * 3) * 0.6);
      pos.push(ct * k * Math.max(0.0005, a.x) * pli, a.y, st * k * Math.max(0.0005, b.x) * pli + a.z);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n); idx.push(a, a + n, b, b, a + n, b + n); }
  for (const [i, s] of [[0, 1], [N, -1]]) for (let j = 1; j < n - 1; j++) idx.push(...(s > 0 ? [i * n, i * n + j, i * n + j + 1] : [i * n, i * n + j + 1, i * n + j]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx); g.computeVertexNormals();
  g.userData.edgeAngle = 180;
  return new THREE.Mesh(g, m);
}
/** Bande réfléchissante autour d'un membre : liséré jaune, milieu argent. */
const bande = (y, a, b, z = 0) => [corps([[y - 0.026, a, b, z], [y - 0.024, a + 0.004, b + 0.004, z], [y + 0.024, a + 0.004, b + 0.004, z], [y + 0.026, a, b, z]], jaune(), { seg: 1 }),
  corps([[y - 0.0135, a + 0.003, b + 0.003, z], [y - 0.0125, a + 0.0062, b + 0.0062, z], [y + 0.0125, a + 0.0062, b + 0.0062, z], [y + 0.0135, a + 0.003, b + 0.003, z]], argent(), { seg: 1 })];

const BAS = new THREE.Vector3(0, -1, 0);
function plier(racine, cible, a, b, vers) {
  const d = cible.clone().sub(racine), L = Math.min(Math.max(d.length(), Math.abs(a - b) + 1e-3), a + b - 1e-3);
  d.normalize();
  const x = (a * a - b * b + L * L) / (2 * L), c = vers.clone().addScaledVector(d, -vers.dot(d));
  if (c.lengthSq() < 1e-8) c.set(1, 0, 0).addScaledVector(d, -d.x);
  c.normalize();
  return { pli: racine.clone().addScaledVector(d, x).addScaledVector(c, Math.sqrt(Math.max(0, a * a - x * x))), bout: racine.clone().addScaledVector(d, L) };
}
const viser = (o, de, vers) => { o.position.copy(de); o.quaternion.setFromUnitVectors(BAS, vers.clone().sub(de).normalize()); };

/** Ruban cousu, large de l (X), posé sur le corps (lancers de rayon) entre les hauteurs y0 et y1 ; f : face (±Z). */
function ruban(corpsDe, x0, y0, y1, l, f) {
  const r = new THREE.Raycaster(), n = 14, k = 4;
  corpsDe.updateMatrixWorld(true);
  const z = (x, y) => { r.set(new THREE.Vector3(x, y, f), new THREE.Vector3(0, 0, -f)); return r.intersectObject(corpsDe)[0]?.point.z ?? 0; };
  const faire = (e, d, m) => {
    const pos = [], idx = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) {
      const y = y0 + (y1 - y0) * (i / n), x = x0 * (1 - 0.1 * (i / n)) + e * (j / k - 0.5), c = z(x, y);
      const p = Math.min(2.5, Math.abs(z(x, y + 0.004) - z(x, y - 0.004)) / 0.008); // pente : l'épaisseur se compte à l'équerre
      pos.push(x, y, c + f * d * Math.hypot(1, p));
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + 1, c = a + k + 1, q = c + 1; idx.push(...(f > 0 ? [a, b, c, b, q, c] : [a, c, b, b, c, q])); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
    g.userData.edgeAngle = 180;
    return new THREE.Mesh(g, m);
  };
  const o = new THREE.Group();
  o.add(faire(l, 0.003, jaune()), faire(l * 0.5, 0.0045, argent()));
  return o;
}
function tete(S) {
  const g = S.group(
    corps([[-0.02, 0.058, 0.06, 0.012], [0.05, 0.054, 0.056, 0.004], [0.07, 0.055, 0.058, 0]], etoffe('rackn-peau', 0xc29a80, 0.7), { carre: 2, seg: 2 }),
    corps([[0.018, 0.02, 0.024, -0.05], [0.03, 0.044, 0.056, -0.034], [0.065, 0.062, 0.082, -0.016], [0.11, 0.073, 0.094, -0.006], [0.16, 0.076, 0.098, 0], [0.2, 0.07, 0.092, 0.002]], etoffe('rackn-peau', 0xc29a80, 0.7), { carre: 2.2, n: 32 }),
    S.box(0.022, 0.034, 0.026, etoffe('rackn-peau', 0xc29a80, 0.7), { r: 0.01, pos: [0, 0.098, -0.103] }),
    // Casque : calotte à nervure, bord, visière ; lampe.
    corps([[0.148, 0.106, 0.128, 0], [0.153, 0.108, 0.13, 0], [0.16, 0.097, 0.117, 0], [0.2, 0.094, 0.113, 0], [0.235, 0.078, 0.094, 0], [0.258, 0.045, 0.055, 0], [0.264, 0.001, 0.001, 0]], coque(), { carre: 2, n: 40 }),
    S.at(tire(conges([[-0.075, 0], [-0.045, 0.047, 0.03], [0.045, 0.047, 0.03], [0.075, 0]]), 0.005, coque(), { b: 0.0015 }), [0, 0.152, -0.105], [-Math.PI / 2 + 0.16, 0, 0]),
    corps([[0.2, 0.012, 0.118], [0.236, 0.012, 0.1], [0.26, 0.011, 0.062], [0.27, 0.008, 0.02]], coque(), { carre: 2.4, n: 24 }),
    S.box(0.05, 0.04, 0.026, 'black', { r: 0.008, pos: [0, 0.205, -0.122] }), S.cyl(0.0155, 0.012, 'lamp', { axis: 'z', pos: [0, 0.205, -0.137], seg: 24 }),
  );
  return S.at(g, [0, 0.585, 0]);
}
function main(S, s) {
  // Gant refermé : paume, quatre doigts repliés, pouce ; centre au milieu de la prise.
  const m = gant(), g = S.group(S.box(0.082, 0.082, 0.036, m, { r: 0.016, pos: [0, 0.018, 0.012] }));
  for (let i = 0; i < 4; i++) {
    const x = -0.031 + i * 0.0205;
    g.add(S.tube([[x, -0.015, 0.018], [x, -0.041, 0.01], [x, -0.05, -0.008], [x, -0.036, -0.026], [x, -0.012, -0.03]], 0.0112, m, { seg: 14, radial: 10 }), S.ball(0.0112, m, { pos: [x, -0.012, -0.03] }));
  }
  g.add(S.tube([[-s * 0.036, 0.03, 0.008], [-s * 0.052, 0.01, -0.01], [-s * 0.034, -0.008, -0.034]], 0.0125, m, { seg: 12, radial: 10 }), S.ball(0.0125, m, { pos: [-s * 0.034, -0.008, -0.034] }));
  return g;
}
export function travailleur(S, pose = {}) {
  const g = S.group(), T = orange(), t = tete(S);
  const tronc = corps([[-0.09, 0.15, 0.105, 0.004], [-0.04, 0.172, 0.122, 0.006], [0.06, 0.17, 0.118, 0.002], [0.16, 0.172, 0.118, 0], [0.3, 0.188, 0.128, -0.002], [0.42, 0.2, 0.128, 0.002], [0.5, 0.186, 0.108, 0.008], [0.55, 0.12, 0.08, 0.01], [0.575, 0.078, 0.076, 0.01], [0.625, 0.07, 0.072, 0.012], [0.632, 0.062, 0.064, 0.012]], T, { p: 0.012, n: 44 });
  const buste = S.group(
    tronc,
    ...bande(0.14, 0.174, 0.12), ...bande(0.33, 0.194, 0.131, -0.001),
    // Bretelles réfléchissantes, devant et dans le dos ; fermeture.
    ...[-1, 1].flatMap((s) => [-1, 1].map((f) => ruban(tronc, s * 0.105, 0.34, 0.53, 0.044, f))),
    S.box(0.006, 0.4, 0.004, 'blackOxide', { pos: [0, 0.27, -0.131] }), t);
  g.add(buste);
  const bras = [-1, 1].map((s) => {
    const haut = corps([[0.045, 0.02, 0.02], [0.03, 0.052, 0.056], [-0.02, 0.066, 0.07], [-0.12, 0.057, 0.06], [-0.22, 0.052, 0.055], [-BRAS, 0.05, 0.054], [-BRAS - 0.03, 0.03, 0.03]], T, { p: 0.03 });
    const bas = S.group(corps([[0.035, 0.026, 0.026], [0.012, 0.05, 0.053], [-0.05, 0.051, 0.053], [-0.14, 0.046, 0.047], [-0.22, 0.043, 0.043], [-0.228, 0.036, 0.036]], T, { p: 0.03 }), ...bande(-0.14, 0.047, 0.048),
      corps([[-0.2, 0.036, 0.034], [-0.215, 0.04, 0.038], [-0.245, 0.037, 0.03], [-0.262, 0.038, 0.02]], gant(), { p: 0.02 }));
    const m = S.at(main(S, s), [0, -AVANT, 0]);
    m.userData.gant = true;
    bas.add(m); g.add(haut, bas);
    return { haut, bas };
  });
  const jambes = [-1, 1].map(() => {
    const haut = corps([[0.07, 0.06, 0.07], [0.03, 0.092, 0.105], [-0.1, 0.092, 0.1], [-0.28, 0.078, 0.084], [-CUISSE, 0.069, 0.075], [-CUISSE - 0.04, 0.04, 0.045]], T, { p: 0.02 });
    const bas = S.group(corps([[0.045, 0.036, 0.04], [0.01, 0.068, 0.073], [-0.1, 0.069, 0.076], [-0.24, 0.062, 0.067], [-0.33, 0.064, 0.07], [-0.352, 0.066, 0.073], [-0.356, 0.05, 0.055]], T, { p: 0.026 }), ...bande(-0.2, 0.065, 0.071));
    const bo = S.group(corps([[0.014, 0.05, 0.136, -0.045], [0.04, 0.053, 0.14, -0.046], [0.07, 0.051, 0.12, -0.03], [0.095, 0.047, 0.082, 0.0], [0.14, 0.048, 0.058, 0.018], [0.2, 0.052, 0.06, 0.018]], cuir(), { carre: 2.6 }), corps([[0, 0.053, 0.142, -0.046], [0.004, 0.056, 0.146, -0.046], [0.02, 0.056, 0.146, -0.046], [0.024, 0.05, 0.14, -0.046]], semelle(), { carre: 2.6, seg: 1 }));
    bo.userData.botte = true;
    g.add(haut, bas, bo);
    return { haut, bas, botte: bo };
  });
  g.userData.pose = (P = {}) => {
    g.updateMatrix();
    const inv = g.matrix.clone().invert(), [dx, dy, dz] = P.bassin || [0, 0, 0];
    buste.rotation.set(-(P.penche || 0), P.tourne || 0, 0, 'YXZ');
    t.rotation.set((P.penche || 0) * 0.6, P.regard || 0, 0, 'YXZ');
    buste.position.set(dx, HANCHE + dy, dz);
    buste.updateMatrix();
    const sur = (x, y) => new THREE.Vector3(x, y, 0).applyMatrix4(buste.matrix);
    const pieds = [-1, 1].map((s, i) => (P.pieds?.[i] ? new THREE.Vector3(P.pieds[i][0], 0, P.pieds[i][1]) : new THREE.Vector3(s * ECART, 0, 0)));
    pieds.forEach((p, i) => { // hanches abaissées si une jambe ne peut pas atteindre son pied
      const h = sur((i ? 1 : -1) * ECART, 0), d2 = (p.x - h.x) ** 2 + (p.z - h.z) ** 2;
      buste.position.y = Math.min(buste.position.y, CHEVILLE + Math.sqrt(Math.max(0.01, (CUISSE + TIBIA - 0.004) ** 2 - d2)));
    });
    buste.updateMatrix();
    jambes.forEach((j, i) => {
      const s = i ? 1 : -1, hanche = sur(s * ECART, 0), cheville = pieds[i].clone().setY(CHEVILLE);
      const { pli } = plier(hanche, cheville, CUISSE, TIBIA, new THREE.Vector3(s * 0.12, 0, -1));
      viser(j.haut, hanche, pli); viser(j.bas, pli, cheville);
      j.botte.position.copy(pieds[i]);
    });
    bras.forEach((b, i) => {
      const s = i ? 1 : -1, epaule = sur(s * EPAULE[0], EPAULE[1]);
      const but = P.mains?.[i] ? new THREE.Vector3(...P.mains[i]).applyMatrix4(inv) : epaule.clone().add(new THREE.Vector3(s * 0.05, 0.012 - BRAS - AVANT, -0.07));
      const { pli, bout } = plier(epaule, but, BRAS, AVANT, P.coudes?.[i] ? new THREE.Vector3(...P.coudes[i]) : new THREE.Vector3(s * 0.3, -0.6, 0.7));
      viser(b.haut, epaule, pli); viser(b.bas, pli, bout);
    });
    return g;
  };
  return g.userData.pose(pose);
}
