// Vidage du tube intérieur plein à la table à carottes (core table), pendant le forage de la passe suivante
// (STM-1500). Tout ce qui sert est dans le décor de la place de travail (place-travail.glb) : la caisse à carottes
// (core box) posée sur la table, le marteau à carotte (core knocker, tube rouge à poignée) et les blocs de profondeur
// (depth blocks). Rien n'est ajouté au décor : le marteau et les blocs, posés là où va la carotte, sont seulement
// rangés à côté (rangées C9 et C1) ; seuls la carotte de la course et les gestes sont animés.
//
// Séquence (choix de Claude, à faire valider par François : questions du document « Manutention du tube carotier ») :
//   1. l'aide-foreur quitte la porte de la clôture (il est dehors : l'enceinte reste fermée pendant le forage) et va
//      prendre les deux clés à tube (tube wrenches) pendues au panneau, derrière la table (cles-tube.js) ;
//   2. devant le bout du tube plein, il pose une clé sur le tube et l'autre sur le boîtier d'arrache-carotte (core
//      lifter case), referme leurs mâchoires, retient la première et appuie sur la seconde : le filet décolle. Il
//      raccroche les clés au panneau (outils rangés), puis finit de dévisser le boîtier à la main et le pose dans la
//      rangée avant, vide ;
//   3. il couche le tube sur une rangée vide de la caisse (C3), son bout avant au bout droit de la rangée ;
//   4. il frappe le tube avec le marteau à carotte pour décoller la carotte ;
//   5. il tire le tube vers lui en reculant le long de la table, par petits coups : la carotte sort par le bout avant
//      et reste couchée dans la rangée (la plus profonde au bout droit : on lit la caisse de gauche à droite, rangée du
//      haut d'abord). L'escalier, à gauche de la table, l'empêche d'aller plus loin : une rangée à la fois ;
//   6. il passe à la rangée du dessus (C2), repousse le tube jusqu'au bout droit et recommence avec l'autre moitié ;
//   7. il remet le tube vide à sa place et pose le bloc de profondeur au bout de la course ;
//   8. il reprend le boîtier, le lève devant ses yeux pour voir si l'arrache-carotte (core lifter) est usé, le revisse
//      à la main, puis le serre avec les deux clés (retournées : une clé retient le boîtier, l'autre tourne le tube) ;
//      il raccroche les clés et retourne surveiller la foreuse devant la porte.
// Le tube vidé est le tube vide du prochain cycle (stm-1500.js, poserRecup). Durées et angles : valeurs d'aspect, non
// validées. Filets à droite : on dévisse le boîtier en le tournant dans le sens positif autour de +x (vu du bout avant
// du tube, dans le sens inverse des aiguilles d'une montre).
import * as THREE from 'three';
import { creerCles, tourManche, Y_MANCHE, DIR_SABOT } from './cles-tube.js';
import { R as R_CLE, APPROCHE, LEVE } from '../models/cle-a-tube/index.js';

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const mix = (a, b, k) => a + (b - a) * k;
const borne = (k) => Math.max(0, Math.min(1, k));

// Caisse posée sur la table (mesurée dans le décor, repère de la simulation) : fond des rangées à y 1,056, dessus des
// séparations à 1,104-1,108 ; rangées de 1,476 m de long (x −7,336 → −5,860), au pas de 0,06 m. Au départ, les
// rangées C1 (marteau et blocs), C2, C3 et C9 (devant) sont vides ; C4 à C7 sont pleines, C8 à moitié.
const FOND = 1.056, X_G = -7.336, X_D = -5.86;
const Z_C1 = -2.078, Z_C2 = -2.018, Z_C3 = -1.958, Z_C9 = -1.566;
const L_RANG = X_D - X_G; // 1,476 m
const R_CAROTTE = 0.0365 / 2; // carotte BQ : 36,5 mm (coupe.js, DIAM.BQ.carotte)
const BLOC = 0.022; // place du bloc de profondeur au bout de la course (x)
const Z_A = -1.32; // l'aide-foreur devant la table (sol)
const X_MIN = -7.28; // bout gauche de la table : l'escalier commence juste après
const X_SC = -6.0; // l'aide-foreur devant les deux clés à tube du panneau (entre elles)
const RECUL_CLES = 0.74; // pour les clés, il se tient à 0,74 m du tube (en z) : leurs manches viennent vers lui
// clés à tube sur le tube (valeurs d'aspect, non validées) : manches vers l'aide-foreur, relevés de BETA ; celle qu'on
// appuie tourne de COURSE ; la main prend le manche à 0,36 m du centre de la mâchoire, puis glisse vers son bout
// (0,44 m) pour appuyer
const BETA_APPUI = 40 * Math.PI / 180, BETA_RETIENT = 50 * Math.PI / 180, COURSE = 25 * Math.PI / 180;
const PRISE_CLE = new THREE.Vector3(-0.36, Y_MANCHE, 0), GLISSE = -0.08; // repère de l'outil (cles-tube.js)

// Clés à tube : temps (s) depuis l'arrivée devant le panneau. Il prend les clés et les soulève de leur clou, les porte
// devant lui jusqu'au bout du tube, les pose (mâchoires ouvertes, puis refermées), retient l'une et appuie sur l'autre,
// les retire, les rapporte et les raccroche.
const C = { main: -0.7, prise: 0.2, leve: 0.6, porte: 1.8, s1: 2.6, approche: 4.1, contact: 4.4, ferme: 4.7, force: 5.7,
  ouvre: 6.0, recule: 6.3, porte2: 7.8, sc: 8.6, monte: 9.8, pose: 10.1, lache: 10.9 };
// Chronologie (s, temps du vidage) ; voir l'en-tête. table : devant les clés du panneau ; dev0 : de retour au bout du
// tube, clés raccrochées ; verif : boîtier regardé ; vis0 → vis : revissé à la main ; cles2 : devant les clés pour le
// serrage ; revisse : clés raccrochées, il retourne à la porte.
const V = { table: 3.6, dev0: 15.3, devisse: 18.7, pose: 19.9, prend: 21.0, range: 22.8, marteau: 24.8, frappe: 27.2,
  repose: 28.0, tire: 30.0, r1: 34.4, change0: 35.4, change: 38.4, r2: 42.8, remet0: 43.8, remet: 47.0, bloc: 50.4,
  verif: 53.0, vis0: 54.0, vis: 56.4, cles2: 57.2, revisse: 68.1, fin: 72.1 };
const N_TIRE = 4, N_POUSSE = 3, N_REMET = 4; // petits coups pour tirer une rangée, repousser le tube, le remettre
/** Avancement par petits coups (k : 0 → 1) : chaque coup tire, puis une courte pause (la main reprend sa prise). */
const coups = (k, n) => {
  const kk = borne(k) * n, j = Math.min(n - 1, Math.floor(kk));
  return (j + lisse(Math.min(1, (kk - j) / 0.75))) / n;
};

/**
 * @param {THREE.Object3D} groupe  décor (place de travail)
 * @param {object} o  { rTube (rayon du tube intérieur), q0 (place dehors, devant la porte), cap0 (cap à cette place) }
 */
export function creerVidage(groupe, { rTube, q0, cap0 }) {
  // le tube tenu juste au-dessus des séparations de la caisse (il ne les traverse pas) ; bout avant, boîtier enlevé, à
  // 4 mm du bout droit de la rangée
  const Y_H = 1.108 + rTube + 0.001;
  const X_FIN = X_D - 0.004 + 0.05;
  groupe.updateMatrixWorld(true);
  // pièces du décor qui bougent : repère monde de départ et inverse du repère du parent
  const mobile = (o) => { o.updateWorldMatrix(true, false); o.matrixAutoUpdate = false; return { o, w0: o.matrixWorld.clone(), pi: o.parent.matrixWorld.clone().invert() }; };
  const marteau = [], blocs = [];
  groupe.traverse((o) => {
    if (!o.isMesh) return;
    if (/^Core_knocker/.test(o.name)) marteau.push(mobile(o));
    else if (/^bloc-bois-\d$/.test(o.name)) blocs.push(mobile(o));
  });
  // le marteau, posé en travers des séparations au-dessus de C1 et C2, gênerait le tube couché dans C2 puis C3 : il est
  // rangé sur la rangée avant (C9), devant l'aide-foreur, à gauche du boîtier qu'il y pose
  const boite = new THREE.Box3();
  for (const m of marteau) boite.union(new THREE.Box3().setFromObject(m.o));
  const _m0 = new THREE.Matrix4().makeTranslation(0, 0, Z_C9 - boite.getCenter(new THREE.Vector3()).z);
  for (const m of marteau) { m.w0.premultiply(_m0); m.o.matrix.multiplyMatrices(m.pi, m.w0); m.o.matrixWorldNeedsUpdate = true; }
  boite.makeEmpty();
  for (const m of marteau) boite.union(new THREE.Box3().setFromObject(m.o));
  const cMarteau = boite.getCenter(new THREE.Vector3());
  const poignee = new THREE.Vector3(cMarteau.x, boite.max.y - 0.012, cMarteau.z); // poignée en arceau, sur le dessus
  const basMarteau = boite.min.y;
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  // les blocs de profondeur étaient debout dans la rangée C2, où va la carotte : ils sont rangés dans C1, juste derrière
  for (const b of blocs) { b.w0.premultiply(_m.makeTranslation(0, 0, Z_C1 - Z_C2 + 0.004)); b.o.matrix.multiplyMatrices(b.pi, b.w0); b.o.matrixWorldNeedsUpdate = true; }
  const blocP = blocs.find((b) => b.o.name === 'bloc-bois-1') || blocs[0] || null; // celui qui marque la course
  const bb = new THREE.Box3();
  if (blocP) bb.setFromObject(blocP.o);
  const cBloc = bb.getCenter(new THREE.Vector3()), hBloc = bb.max.y - bb.min.y;
  const poserMobile = (m, M) => { m.o.matrix.multiplyMatrices(m.pi, _m2.multiplyMatrices(M, m.w0)); m.o.matrixWorldNeedsUpdate = true; };

  // carotte de la course : morceaux (longueurs tirées au hasard, toujours les mêmes pour une tige donnée), C3 puis C2.
  // Chaque morceau reste à sa place finale en x : c'est le tube qu'on tire. Dans le tube, il est sur son axe (caché) ;
  // à moitié sorti, il dépasse du bout avant ; sorti, il bascule et tombe dans la rangée.
  const geo = new THREE.CylinderGeometry(R_CAROTTE, R_CAROTTE, 1, 14).rotateZ(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: 0x6f6c66, roughness: 0.55, metalness: 0 }); // roc frais et mouillé, plus foncé que la carotte sèche du décor (valeur d'aspect)
  const MAX = 48;
  const carotte = new THREE.InstancedMesh(geo, mat, MAX);
  carotte.name = 'carotte-course';
  carotte.castShadow = carotte.receiveShadow = true;
  carotte.count = 0;
  carotte.frustumCulled = false;
  const AXE_X = new THREE.Vector3(1, 0, 0), AXE_Z = new THREE.Vector3(0, 0, 1);
  const pieces = []; // { a, b, z, rot }
  let nRun = null, n3 = 0;
  function morceaux(run) {
    if (run === nRun) return;
    nRun = run;
    pieces.length = 0;
    let graine = ((run * 9301 + 49297) % 233280 + 233280) % 233280;
    const hasard = () => { graine = (graine * 9301 + 49297) % 233280; return graine / 233280; };
    const rangee = (x0, x1, z) => { // de droite (x1, le plus profond) à gauche
      let x = x1;
      while (x - x0 > 0.03 && pieces.length < MAX) {
        const l = Math.min(x - x0, 0.06 + 0.34 * hasard());
        pieces.push({ a: x - l + 0.002, b: x - 0.002, z: z + (hasard() - 0.5) * 0.004, rot: hasard() * 6.28 });
        x -= l;
      }
    };
    rangee(X_G + 0.003, X_D - BLOC - 0.002, Z_C3); // moitié profonde : rangée C3
    n3 = pieces.length;
    rangee(X_G + 0.003, X_D - 0.003, Z_C2); // moitié haute : rangée C2 (lue avant C3)
  }
  /** Morceaux [i0, i1) quand la sortie du tube (bout avant, boîtier enlevé) est en xs ; y, z : axe du tube. */
  function poserMorceaux(i0, i1, xs, y, z) {
    for (let i = i0; i < i1; i++) {
      const P = pieces[i], c = (P.a + P.b) / 2;
      const k = lisse((c - xs) / 0.03); // 0 : dans le tube (ou qui dépasse du bout) ; 1 : tombé dans la rangée
      _q.setFromAxisAngle(AXE_Z, -0.45 * Math.sin(Math.PI * k)).multiply(_q2.setFromAxisAngle(AXE_X, P.rot)); // il bascule par le bout sorti
      _m.compose(_v.set(c, mix(y, FOND + R_CAROTTE, k), mix(z, P.z, k)), _q, _s.set(P.b - P.a, 1, 1));
      carotte.setMatrixAt(i, _m);
    }
    _s.set(1, 1, 1);
  }

  /** Bout avant du tube (repère local du tube : origine au bout avant) au temps tv ; pl : sa place sur la caisse. */
  function tubeA(tv, pl, o) {
    let x = pl.x, y = pl.y, z = pl.z;
    const u = (a, b) => (tv - a) / (b - a);
    if (tv < V.prend) { /* à sa place */ }
    else if (tv < V.range) { const k = lisse(u(V.prend, V.range)); x = mix(pl.x, X_FIN, k); z = mix(pl.z, Z_C3, k); y = mix(pl.y, Y_H, k) + 0.04 * Math.sin(Math.PI * k); }
    else if (tv < V.tire) { x = X_FIN; y = Y_H; z = Z_C3; }
    else if (tv < V.r1) { x = X_FIN - L_RANG * coups(u(V.tire, V.r1), N_TIRE); y = Y_H; z = Z_C3; }
    else if (tv < V.change0) { const k = lisse(u(V.r1, V.change0)); x = X_FIN - L_RANG; y = Y_H + 0.02 * Math.sin(Math.PI * k); z = mix(Z_C3, Z_C2, k); }
    else if (tv < V.change) { x = X_FIN - L_RANG + L_RANG * coups(u(V.change0, V.change), N_POUSSE); y = Y_H; z = Z_C2; }
    else if (tv < V.r2) { x = X_FIN - L_RANG * coups(u(V.change, V.r2), N_TIRE); y = Y_H; z = Z_C2; }
    else if (tv < V.remet0) { const k = lisse(u(V.r2, V.remet0)); x = X_FIN - L_RANG; y = mix(Y_H, pl.y, k) + 0.03 * Math.sin(Math.PI * k); z = mix(Z_C2, pl.z, k); }
    else if (tv < V.remet) { x = mix(X_FIN - L_RANG, pl.x, coups(u(V.remet0, V.remet), N_REMET)); }
    return o.set(x, y, z);
  }
  const corpsX = (xf) => Math.max(X_MIN, Math.min(-5.45, xf - 0.22)); // il suit le tube, sans aller dans l'escalier

  // places de l'aide-foreur (sol), face à la table : cap π (vers −z)
  const S1 = new THREE.Vector3(-5.42, 0, Z_A); // bout avant du tube posé (boîtier)
  const S1b = new THREE.Vector3(-5.6, 0, Z_A); // pose le boîtier dans la rangée avant
  const S3 = new THREE.Vector3(-6.75, 0, Z_A); // marteau
  const S5 = new THREE.Vector3(-6.4, 0, Z_A); // blocs
  const S6 = new THREE.Vector3(-5.95, 0, Z_A); // bout de la course ; boîtier
  const SC = new THREE.Vector3(X_SC, 0, Z_A); // devant les deux clés à tube du panneau
  const PASSE = new THREE.Vector3(-4.45, 0, -0.78); // dans l'allée, devant le coffre rouge
  const allerC = new THREE.CatmullRomCurve3([q0.clone(), PASSE, SC.clone()], false, 'centripetal');
  const retourC = new THREE.CatmullRomCurve3([SC.clone(), PASSE, q0.clone()], false, 'centripetal');
  const L_ALLER = allerC.getLength(), L_RETOUR = retourC.getLength();
  const CAP_T = Math.PI;
  const angle = (a, b, k) => { const d = ((b - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
  const capCourbe = (c, k) => { const t = c.getTangentAt(Math.min(0.999, Math.max(0.001, k))); return Math.atan2(t.x, t.z); };
  const _t = new THREE.Vector3();
  const xA = (tv, pl) => corpsX(tubeA(tv, pl, _t).x);
  // déplacements le long de la table : [début, fin, x au début, x à la fin, avancement, z au début, z à la fin]. Pour
  // les clés, il recule devant le bout du tube (z), les manches tournés vers lui.
  function segments(pl) {
    const xf0 = corpsX(X_FIN), xg = corpsX(X_FIN - L_RANG), xr = corpsX(pl.x);
    const k = (a, b) => (tv) => lisse((tv - a) / (b - a));
    const suit = (a, b, x0, x1) => (tv) => (Math.abs(x1 - x0) < 1e-6 ? 1 : borne((xA(tv, pl) - x0) / (x1 - x0)));
    const zc = pl.z + RECUL_CLES;
    const cles = (tA) => [
      [tA + C.porte, tA + C.s1, SC.x, S1.x, k(tA + C.porte, tA + C.s1), Z_A, zc],
      [tA + C.porte2, tA + C.sc, S1.x, SC.x, k(tA + C.porte2, tA + C.sc), zc, Z_A],
    ];
    return [
      ...cles(V.table),
      [V.table + C.lache, V.dev0, SC.x, S1.x, k(V.table + C.lache, V.dev0)],
      [V.devisse, V.pose, S1.x, S1b.x, k(V.devisse, V.pose)],
      [V.prend, V.range, S1b.x, xf0, k(V.prend, V.range)],
      [V.range + 0.6, V.marteau - 0.2, xf0, S3.x, k(V.range + 0.6, V.marteau - 0.2)],
      [V.repose + 0.4, V.tire - 0.4, S3.x, xf0, k(V.repose + 0.4, V.tire - 0.4)],
      [V.tire, V.r1, xf0, xg, suit(V.tire, V.r1, xf0, xg)],
      [V.change0, V.change, xg, xf0, suit(V.change0, V.change, xg, xf0)],
      [V.change, V.r2, xf0, xg, suit(V.change, V.r2, xf0, xg)],
      [V.remet0, V.remet, xg, xr, suit(V.remet0, V.remet, xg, xr)],
      [V.remet + 0.5, V.remet + 1.4, xr, S5.x, k(V.remet + 0.5, V.remet + 1.4)],
      [V.remet + 2.0, V.bloc - 0.6, S5.x, S6.x, k(V.remet + 2.0, V.bloc - 0.6)],
      [V.verif, V.vis0, S6.x, S1.x, k(V.verif, V.vis0)],
      [V.vis, V.cles2, S1.x, SC.x, k(V.vis, V.cles2)],
      ...cles(V.cles2),
    ];
  }

  /** Aide-foreur pendant le vidage : position au sol (out.p), cap (out.cap), pas faits (out.d) ; pl : place du tube. */
  function trajet(tv, out, pl) {
    if (tv < V.table) { // de la porte aux clés du panneau
      const k = lisse(tv / V.table);
      allerC.getPointAt(k, out.p);
      out.cap = angle(angle(cap0, capCourbe(allerC, 0.05), lisse(k / 0.15)), CAP_T, lisse((k - 0.8) / 0.2));
      out.d = L_ALLER * k;
      return out;
    }
    const seg = segments(pl);
    let d = L_ALLER, x = SC.x, z = Z_A;
    for (const [a, b, x0, x1, f, z0 = Z_A, z1 = Z_A] of seg) {
      if (tv < a) break;
      const k = tv >= b ? 1 : f(tv);
      x = mix(x0, x1, k); z = mix(z0, z1, k);
      d += Math.hypot(x1 - x0, z1 - z0) * k;
    }
    if (tv >= V.revisse) { // retour à la porte
      const k = lisse((Math.min(tv, V.fin) - V.revisse) / (V.fin - V.revisse));
      retourC.getPointAt(k, out.p);
      out.cap = angle(angle(CAP_T, capCourbe(retourC, 0.05), lisse(k / 0.2)), cap0, lisse((k - 0.85) / 0.15));
      out.d = d + L_RETOUR * k;
      return out;
    }
    out.p.set(x, 0, z); out.cap = CAP_T; out.d = d;
    return out;
  }

  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  const mains = [0, 1].map(() => ({ p: new THREE.Vector3(), axe: new THREE.Vector3(), serre: 1, poids: 0, recul: 0.075 }));
  const regard = new THREE.Vector3();
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _f = new THREE.Vector3();
  const CASE = new THREE.Vector3(-5.95, FOND + rTube + 0.0005, Z_C9); // boîtier posé dans la rangée avant (monde)
  const PT_COUP = new THREE.Vector3(-6.6, Y_H + rTube, Z_C3); // le marteau frappe le dessus du tube couché dans C3
  const fondu = (tv, a, b, dp, dl = dp) => Math.min(lisse((tv - a) / dp), 1 - lisse((tv - b + dl) / dl)); // prend à a, lâche à b

  // --- clés à tube du panneau (cles-tube.js) : 0 à gauche (elle va sur le tube), 1 à droite (sur le boîtier)
  const cles = creerCles(groupe);
  const RAD = Math.PI / 180, JEU = R_CLE * 0.001 - rTube; // jeu des mâchoires (clé N sur un tube plus mince)
  const qRepos = cles.ok ? cles.repos.map((M) => new THREE.Quaternion().setFromRotationMatrix(M)) : [];
  const Mc = [new THREE.Matrix4(), new THREE.Matrix4()];
  const phiC = [0, 0], psiC = [0, 0];
  const _o = new THREE.Vector3(), _o2 = new THREE.Vector3(), _o3 = new THREE.Vector3(), _g = new THREE.Vector3();
  const _xt = new THREE.Vector3(), _yt = new THREE.Vector3(), _zt = new THREE.Vector3(), _ap = new THREE.Vector3();
  const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _mb = new THREE.Matrix4(), _un = new THREE.Vector3(1, 1, 1);
  const _corps = { p: new THREE.Vector3(), cap: 0, d: 0 };
  /** Séquence de clés en cours au temps tv : 0 (décoller le boîtier), 1 (le serrer) ou −1. */
  const sequenceCles = (tv) => (!cles.ok ? -1 : tv >= V.table + C.main && tv < V.table + C.lache ? 0
    : tv >= V.cles2 + C.main && tv < V.cles2 + C.lache ? 1 : -1);
  /**
   * Repère de la clé i en prise (out) pour la séquence s, tournée de psi autour de +x (sens du dévissage) ; rend
   * dans _ap la direction d'où elle vient coiffer le tube. Pour décoller, on appuie sur la clé du boîtier (son z le
   * long de +x : elle serre en tournant dans le sens positif) et on retient celle du tube, retournée ; pour serrer,
   * c'est l'inverse. Manches vers l'aide-foreur ; le sabot de la mâchoire de liaison porte sur le tube.
   */
  function enPrise(i, s, pl, psi, out) {
    const appuie = (s === 0) === (i === 1), sz = appuie ? 1 : -1;
    const beta = (appuie ? BETA_APPUI : BETA_RETIENT) - psi;
    _xt.set(0, -Math.sin(beta), -Math.cos(beta)); // le manche part vers −x de l'outil
    _zt.set(sz, 0, 0);
    _yt.crossVectors(_zt, _xt);
    const ds = DIR_SABOT * RAD, da = APPROCHE * RAD;
    _o.set(i ? pl.x - 0.025 : pl.x - 0.2, pl.y, pl.z) // axe du tube, sous le boîtier ou 20 cm plus loin
      .addScaledVector(_xt, -JEU * Math.cos(ds)).addScaledVector(_yt, -JEU * Math.sin(ds));
    _ap.copy(_xt).multiplyScalar(Math.cos(da)).addScaledVector(_yt, Math.sin(da));
    return out.makeBasis(_xt, _yt, _zt).setPosition(_o);
  }
  // portée à la hanche, à côté de la jambe, la clé est tournée d'un quart de tour : son plan le long de la jambe,
  // son z déjà dans le sens où elle sera posée sur le tube (qPorte[0] : clé qu'on appuie, z vers +x ; [1] : retournée)
  const qPorte = [1, -1].map((sg) => qRepos.map((q) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), sg * Math.PI / 2).multiply(q)));
  /** Repère de la clé i droite (orientation q), prise de la main (PRISE_CLE) en g. */
  const portee = (q, g, out) => out.compose(_o3.copy(PRISE_CLE).applyQuaternion(q).negate().add(g), q, _un);
  /** Prise de la main sur la clé portée à côté de l'aide-foreur (à la hanche, en dehors des jambes), au temps tv. */
  const priseCorps = (i, tv, pl, out) => { trajet(tv, _corps, pl); return out.set(_corps.p.x + (i ? 0.36 : -0.36), 1.0, _corps.p.z - 0.08); };
  /**
   * Prise de la main (out) et direction du manche (dir) sur la clé de repère M, manche relevé de psi, u s après l'arrivée
   * aux clés : sur le tube, la main glisse vers le bout du manche.
   */
  const _tmM = new THREE.Matrix4();
  const priseDe = (M, u, psi, out, dir) => {
    const g = GLISSE * (lisse((u - C.s1) / (C.approche - C.s1)) - lisse((u - C.recule) / (C.porte2 - C.recule)));
    _tmM.multiplyMatrices(M, tourManche(psi, _mb));
    if (dir) dir.set(-1, 0, 0).transformDirection(_tmM);
    return out.copy(PRISE_CLE).setX(PRISE_CLE.x + g).applyMatrix4(_tmM);
  };
  /**
   * Clé i entre pendue (k = 0, soulevée de son clou) et portée (k = 1) : tirée vers lui et vers le côté au-dessus de la
   * caisse et du tube (son manche passe à côté de la tête), tournée le long de la jambe, puis descendue devant le bord
   * de la table.
   */
  function decroche(i, k, tv, pl, qp, out) {
    priseDe(cles.repos[i], 0, 0, _o2).y += 0.03;
    priseCorps(i, tv, pl, _g);
    const k1 = lisse(k / 0.55), k2 = lisse((k - 0.55) / 0.45);
    // relevée de 8 cm d'abord : la mâchoire crochet ouverte pend à 0,48 m sous la main, elle passe au-dessus du tube
    _o2.set(mix(_o2.x, _g.x, k1), _o2.y + 0.08 * lisse(k / 0.2), mix(_o2.z, -1.4, k1)).lerp(_g, k2);
    return portee(_qa.copy(qRepos[i]).slerp(qp, k1), _o2, out);
  }
  /** Tour de la clé appuyée (rad, autour de +x) pendant la poussée, kf : 0 → 1 ; le premier tiers, le manche s'appuie et serre. */
  const tourForce = (kf) => COURSE * lisse((kf - 0.3) / 0.7);
  /** Relevé du manche (degrés) : relevé (LEVE) pour coiffer le tube et pour l'ôter, appuyé (0) pour serrer. */
  const releve = (u) => LEVE * (1 - lisse((u - C.ferme) / ((C.force - C.ferme) * 0.3)) + lisse((u - C.force) / (C.ouvre - C.force)));
  /**
   * Repère de la clé i au temps tv, séquence s ; ouverture de sa mâchoire crochet (phiC[i]) et relevé de son manche
   * (psiC[i]). Comme dans le catalogue : mâchoire ouverte et manche relevé, la clé coiffe le tube ; la mâchoire se
   * referme, le manche s'appuie (la coche presse l'ergot : la clé serre), puis la clé tourne.
   */
  function poseCle(i, s, tv, pl, out) {
    const u = tv - (s ? V.cles2 : V.table), appuie = (s === 0) === (i === 1), qp = qPorte[appuie ? 0 : 1][i];
    phiC[i] = cles.OUVERT; psiC[i] = 0;
    if (u < C.prise) return out.copy(cles.repos[i]);
    if (u < C.leve) return out.copy(cles.repos[i]).premultiply(_mb.makeTranslation(0, 0.03 * lisse((u - C.prise) / (C.leve - C.prise)), 0));
    if (u < C.porte) return decroche(i, (u - C.leve) / (C.porte - C.leve), tv, pl, qp, out);
    if (u >= C.sc) { // raccrochée : remontée au-dessus de la table, puis posée sur son clou
      if (u < C.monte) return decroche(i, 1 - (u - C.sc) / (C.monte - C.sc), tv, pl, qp, out);
      return out.copy(cles.repos[i]).premultiply(_mb.makeTranslation(0, 0.03 * (1 - lisse((u - C.monte) / (C.pose - C.monte))), 0));
    }
    if (u < C.s1 || u >= C.porte2) return portee(qp, priseCorps(i, tv, pl, _o2), out);
    // sur le tube : rotation autour de +x (psi), mâchoire fermée de C.contact à C.ouvre, manche relevé sauf pour serrer
    const kf = borne((u - C.ferme) / (C.force - C.ferme));
    const psi = appuie ? tourForce(kf) : 0.03 * Math.sin(Math.PI * lisse((kf - 0.3) / 0.7)); // celle qu'on retient cède à peine
    enPrise(i, s, pl, psi, out);
    phiC[i] = cles.OUVERT * (1 - lisse((u - C.contact) / (C.ferme - C.contact)) + lisse((u - C.force) / (C.ouvre - C.force)));
    psiC[i] = releve(u);
    if (u >= C.approche && u < C.recule) { // approche le long de APPROCHE, et recul
      const kr = u < C.ouvre ? 1 - lisse((u - C.approche) / (C.contact - C.approche)) : lisse((u - C.ouvre) / (C.recule - C.ouvre));
      _o.setFromMatrixPosition(out).addScaledVector(_ap, 0.08 * kr);
      return out.setPosition(_o);
    }
    // entre portée et le départ de l'approche : la clé avance d'abord à côté de lui (loin du ventre), à la hauteur
    // d'arrivée, puis vient au-dessus (ou au-dessous) du tube et arrive le long de APPROCHE ; elle se couche (manche
    // vers l'aide-foreur) seulement près du tube, et se redresse dès qu'elle le quitte
    const k = u < C.approche ? (u - C.s1) / (C.approche - C.s1) : 1 - (u - C.recule) / (C.porte2 - C.recule);
    psiC[i] *= lisse(k); // le manche se relève en chemin (pendue et portée, il est appuyé)
    _o2.setFromMatrixPosition(out).addScaledVector(_ap, 0.08); // départ de l'approche
    _qb.setFromRotationMatrix(out);
    portee(qp, priseCorps(i, tv, pl, _g), _mb);
    _o.setFromMatrixPosition(_mb); // mâchoire de la clé portée
    _o3.copy(_o2).addScaledVector(_ap, 0.15); // sur la ligne d'approche
    _xt.set(_o.x, _o3.y + (_ap.y > 0.5 ? 0.25 : 0), _o3.z); // à côté de lui, à la distance d'arrivée (plus haut s'il coiffe le tube par-dessus)
    const kk = lisse(k), a = (1 - kk) ** 3, b2 = 3 * (1 - kk) ** 2 * kk, c = 3 * (1 - kk) * kk * kk, d = kk ** 3;
    _o.multiplyScalar(a).addScaledVector(_xt, b2).addScaledVector(_o3, c).addScaledVector(_o2, d);
    _qa.copy(qp).slerp(_qb, lisse((k - 0.35) / 0.65));
    return out.compose(_o, _qa, _un);
  }
  /** Clés au temps tv : posées (ou pendues) ; rend la séquence en cours (−1 : aucune). */
  function poserCles(tv, pl) {
    const s = pl ? sequenceCles(tv) : -1;
    if (s < 0) { if (cles.ok) cles.ranger(); return s; }
    for (let i = 0; i < 2; i++) { poseCle(i, s, tv, pl, Mc[i]); cles.poser(i, Mc[i], phiC[i], psiC[i]); }
    return s;
  }
  /** Rotation du boîtier par la clé pendant le décollage (sens du dévissage). */
  const casse = (tv) => tourForce(borne((tv - V.table - C.ferme) / (C.force - C.ferme)));

  /** Marteau, bloc et carotte rangés (vidage pas commencé) : la carotte n'est pas montrée. */
  function ranger() {
    for (const m of marteau) poserMobile(m, _m.identity());
    if (blocP) poserMobile(blocP, _m.identity());
    if (cles.ok) cles.ranger();
    carotte.count = 0;
  }

  /**
   * Pose du vidage au temps tv (s ; V.fin et plus : fini). pl : bout avant du tube à sa place sur la caisse (monde) ;
   * run : numéro de la tige (morceaux) ; tube et boitier (boîtier d'arrache-carotte, enfant du tube) : null pour ne
   * montrer que la carotte rangée, le marteau et le bloc (tube ailleurs). Renvoie les cibles des mains de l'aide-foreur
   * (monde) et son regard, ou null.
   */
  function poser(tv, pl, run, tube, boitier) {
    for (const m of mains) { m.poids = 0; m.serre = 1; m.recul = 0.075; m.axe.copy(X); }
    for (const m of marteau) poserMobile(m, _m.identity());
    morceaux(run);
    // --- tube (repère du tube : translation seule, origine au bout avant)
    const T = tubeA(tv, pl || _f.set(0, 0, 0), _c);
    const xs = T.x - 0.05; // sortie de la carotte, boîtier enlevé
    if (tube) { tube.matrix.makeTranslation(T.x, T.y, T.z); tube.matrixWorldNeedsUpdate = true; }
    // --- carotte : C3 de V.range, C2 de V.change ; tombée quand le tube est passé
    carotte.count = tv < V.range ? 0 : tv < V.change ? n3 : pieces.length;
    if (carotte.count) {
      poserMorceaux(0, n3, tv < V.r1 ? xs : -100, Y_H, Z_C3);
      if (tv >= V.change) poserMorceaux(n3, pieces.length, tv < V.r2 ? xs : -100, Y_H, Z_C2);
      carotte.instanceMatrix.needsUpdate = true;
    }
    // --- bloc de profondeur : pris dans C1, debout au bout droit de la rangée C3 (après la carotte la plus profonde)
    const bA = V.remet + 1.3, bP = V.remet + 1.9, bF = V.bloc - 0.5;
    if (blocP) {
      const fin = _b.set(X_D - BLOC / 2, FOND + hBloc / 2, Z_C3);
      const k = tv < bP ? 0 : lisse((tv - bP) / (bF - bP));
      _v.copy(cBloc).lerp(fin, k); _v.y += 0.12 * Math.sin(Math.PI * k);
      poserMobile(blocP, _m.makeTranslation(_v.x - cBloc.x, _v.y - cBloc.y, _v.z - cBloc.z));
    }
    // --- clés à tube : pendues au panneau, sauf pendant leurs deux séquences
    const seqC = poserCles(tube ? tv : V.fin, pl);
    if (tv >= V.fin || !tube) { if (boitier) { boitier.position.set(-0.025, 0, 0); boitier.rotation.set(0, 0, 0); } return null; }
    const tenir = (i, p, axe = X, recul = 0.075, poids = 1) => { const m = mains[i]; m.p.copy(p); m.axe.copy(axe); m.recul = recul; m.poids = poids; return m; };
    regard.set(-6.6, 1.06, -1.95);
    // --- boîtier d'arrache-carotte : décollé à la clé (CASSE), dévissé à la main (3 tours), posé dans la rangée avant ;
    // repris, levé devant les yeux (arrache-carotte regardé), revissé à la main, serré à la clé (le tube tourne)
    const tw = (k) => 3 * 2 * Math.PI * k; // 3 tours, dans le sens du dévissage
    const CASSE = casse(Infinity);
    const enMonde = (p) => { boitier.position.set(p.x - T.x, p.y - T.y, p.z - T.z); boitier.rotation.set(0, 0, 0); };
    const bout = (out) => out.set(pl.x - 0.025 + 0.062, pl.y, pl.z); // boîtier sorti de son filet, au bout du tube à sa place
    const VUE = _f.set(S6.x + 0.06, 1.43, Z_A - 0.3); // devant les yeux de l'aide-foreur (debout en S6)
    const A_VUE = 1.1; // presque debout, son bout ouvert tourné vers les yeux (rad, valeur d'aspect)
    if (boitier) {
      boitier.position.set(-0.025, 0, 0); boitier.rotation.set(0, 0, 0);
      if (tv < V.table + C.ferme) { /* en place */ }
      else if (tv < V.dev0 + 0.3) boitier.rotation.x = casse(tv);
      else if (tv < V.devisse) { const k = borne((tv - V.dev0 - 0.3) / (V.devisse - V.dev0 - 0.9)); boitier.rotation.x = CASSE + tw(lisse(k)); boitier.position.x = -0.025 + 0.012 * k + 0.05 * lisse((tv - V.devisse + 0.6) / 0.6); }
      else if (tv < V.pose) { const k = lisse((tv - V.devisse) / (V.pose - V.devisse)); bout(_a).lerp(CASE, k); _a.y += 0.1 * Math.sin(Math.PI * k); enMonde(_a); }
      else if (tv < V.bloc + 0.8) enMonde(CASE);
      else if (tv < V.vis0) { // levé devant les yeux, puis porté au bout du tube
        const k1 = lisse((tv - V.bloc - 0.8) / 0.8), k2 = lisse((tv - V.verif) / (V.vis0 - V.verif));
        _a.copy(CASE).lerp(VUE, k1); _a.y += 0.06 * Math.sin(Math.PI * k1);
        _a.lerp(bout(_b), k2); _a.y += 0.08 * Math.sin(Math.PI * k2);
        enMonde(_a);
        const kv = k1 * (1 - k2);
        boitier.rotation.set(0, Math.PI / 2 * kv, -(A_VUE + 0.12 * Math.sin((tv - V.bloc) * 2.2)) * kv);
      } else if (tv < V.vis - 0.3) { const k = borne((tv - V.vis0) / (V.vis - V.vis0 - 0.3)); boitier.position.x = -0.025 + 0.062 * (1 - lisse(k / 0.15)); boitier.rotation.x = CASSE + tw(1 - lisse(k)); }
      else boitier.rotation.x = CASSE;
    }
    const caseMonde = (out) => (boitier ? out.copy(boitier.position).add(T) : out.set(T.x - 0.025, T.y, T.z));
    // --- mains (gauche : 0, droite : 1) ; chaque geste prend et lâche en douceur
    if (seqC >= 0) { // clés à tube : chaque main tient le manche d'une clé
      const tA = seqC ? V.cles2 : V.table, u = tv - tA, w = fondu(tv, tA + C.main, tA + C.lache, 0.9, C.lache - C.pose);
      for (let i = 0; i < 2; i++) {
        priseDe(Mc[i], u, psiC[i], _a, _b);
        tenir(i, _a, _b, 0.035, w);
      }
      if (u < C.porte - 0.3 || u >= C.sc) regard.set(X_SC, 1.3, -2.09); // les clés au panneau
      else regard.set(pl.x - 0.1, pl.y, pl.z); // le bout du tube
    }
    if (tv >= V.dev0 - 0.6 && tv < V.range + 0.6) { // la gauche tient le tube : boîtier, puis tube couché dans C3
      tenir(0, _a.set(T.x - mix(0.16, 0.34, lisse((tv - V.pose) / 0.8)), T.y, T.z), X, 0.075, fondu(tv, V.dev0 - 0.6, V.range + 0.6, 0.8, 0.6));
    }
    if (tv >= V.dev0 - 0.6 && tv < V.devisse) { // la droite tourne le boîtier
      const va = 0.02 * Math.sin(tv * 9) * fondu(tv, V.dev0, V.devisse - 0.6, 0.3);
      tenir(1, caseMonde(_a).add(_b.set(0, va, 0)), X, 0.06, lisse((tv - V.dev0 + 0.6) / 0.8));
      regard.copy(T);
    } else if (tv >= V.devisse && tv < V.pose + 0.5) { // la droite porte le boîtier dans la rangée avant
      tenir(1, caseMonde(_a), X, 0.06, 1 - lisse((tv - V.pose) / 0.5));
      regard.copy(CASE);
    } else if (tv >= V.pose + 0.5 && tv < V.range + 0.6) { // puis prend le tube près du bout avant
      tenir(1, _a.set(T.x - 0.12, T.y, T.z), X, 0.075, fondu(tv, V.pose + 0.5, V.range + 0.6, 0.6));
      regard.set(T.x - 0.3, T.y, T.z);
    }
    if (tv >= V.tire - 0.7 && tv < V.remet + 0.6) { // il tire, repousse et remet le tube : deux mains dessus
      const w = fondu(tv, V.tire - 0.7, V.remet + 0.6, 0.7, 0.6);
      tenir(1, _a.set(T.x - 0.12, T.y, T.z), X, 0.075, w);
      tenir(0, _a.set(T.x - 0.34, T.y, T.z), X, 0.075, w);
      regard.set(tv < V.r2 ? xs + 0.12 : T.x - 0.4, FOND, T.z); // la carotte qui sort
    }
    // --- marteau à carotte : pris par sa poignée, posé sur le tube couché dans C3, 3 coups, reposé à sa place
    if (tv >= V.marteau - 0.7 && tv < V.repose + 0.6) {
      const yCoup = PT_COUP.y - basMarteau; // bas du marteau sur le dessus du tube
      let lev = 0, k = 0;
      if (tv < V.marteau + 0.4) lev = 0.04 * lisse((tv - V.marteau + 0.3) / 0.7);
      else if (tv < V.frappe) { // va au-dessus du point de frappe, frappe 3 fois
        const u = (tv - V.marteau - 0.4) / (V.frappe - V.marteau - 0.4), ka = lisse(u / 0.3);
        k = ka;
        if (u < 0.3) lev = mix(0.04, 0.1 + yCoup, ka) + 0.05 * Math.sin(Math.PI * ka);
        else { const f = ((u - 0.3) / 0.7) * 3, ph = f - Math.floor(f); lev = yCoup + 0.1 * (ph < 0.7 ? lisse(ph / 0.7) : 1 - ((ph - 0.7) / 0.3) ** 2); }
      } else { // reposé à sa place
        k = 1 - lisse((tv - V.frappe) / (V.repose + 0.2 - V.frappe));
        lev = (0.1 + yCoup) * k + 0.05 * Math.sin(Math.PI * k);
      }
      const dx = (PT_COUP.x - cMarteau.x) * k, dz = (PT_COUP.z - cMarteau.z) * k;
      _m.makeTranslation(dx, lev, dz);
      for (const m of marteau) poserMobile(m, _m);
      tenir(1, _a.set(poignee.x + dx, poignee.y + lev, poignee.z + dz), X, 0.05, fondu(tv, V.marteau - 0.7, V.repose + 0.6, 0.7, 0.6));
      regard.copy(PT_COUP);
    }
    // --- bloc de profondeur
    if (blocP && tv >= bA - 0.1 && tv < bF + 0.6) {
      const k = tv < bP ? 0 : lisse((tv - bP) / (bF - bP));
      _v.copy(cBloc).lerp(_b.set(X_D - BLOC / 2, FOND + hBloc / 2, Z_C3), k); _v.y += 0.12 * Math.sin(Math.PI * k);
      tenir(1, _a.set(_v.x, _v.y + hBloc / 2 - 0.01, _v.z), Z, 0.05, fondu(tv, bA - 0.1, bF + 0.6, 0.6, 0.5));
      regard.copy(_v);
    }
    // --- reprend le boîtier, le lève devant ses yeux (arrache-carotte), le porte au bout du tube et le revisse
    if (tv >= V.bloc + 0.1 && tv < V.vis) {
      const axe = boitier ? _b.set(1, 0, 0).applyQuaternion(boitier.quaternion) : X;
      // devant les yeux, il le tient par le bout opposé : le bout tourné vers lui reste dégagé
      const kv = lisse((tv - V.bloc - 0.8) / 0.8) * (1 - lisse((tv - V.verif) / (V.vis0 - V.verif)));
      tenir(1, caseMonde(_a).addScaledVector(axe, 0.065 * kv), axe, mix(0.06, 0.045, kv), fondu(tv, V.bloc + 0.1, V.vis, 0.6));
      if (tv >= V.vis0 - 0.2) {
        mains[1].p.y += 0.02 * Math.sin(tv * 9) * fondu(tv, V.vis0 + 0.1, V.vis - 0.4, 0.3);
        tenir(0, _a.set(T.x - 0.16, T.y, T.z), X, 0.075, fondu(tv, V.vis0 - 0.2, V.vis, 0.6));
      }
      regard.copy(caseMonde(_a));
    }
    return { mains, regard };
  }

  /** Ligne « en ce moment » pendant le vidage. */
  function phase(tv) {
    if (tv < V.table) return 'L\'aide-foreur (helper) va vider le tube plein à la table à carottes (core table), hors de l\'enceinte.';
    if (tv < V.table + C.s1) return 'Il prend les deux clés à tube (tube wrenches) au panneau.';
    if (tv < V.table + C.ouvre) return 'Une clé retient le tube, l\'autre décolle le boîtier d\'arrache-carotte (core lifter case).';
    if (tv < V.table + C.lache) return 'Il raccroche les clés au panneau.';
    if (tv < V.pose) return 'Il finit de dévisser le boîtier à la main.';
    if (tv < V.range) return 'Il couche le tube sur une rangée vide de la caisse à carottes (core box).';
    if (tv < V.tire) return 'Il frappe le tube au marteau à carotte (core knocker) pour décoller la carotte.';
    if (tv < V.r2) return 'Il tire le tube vers lui : la carotte (core) sort et reste dans la rangée.';
    if (tv < V.remet) return 'Il remet le tube vide à sa place.';
    if (tv < V.bloc) return 'Il pose le bloc de profondeur (depth block) au bout de la course.';
    if (tv < V.verif) return 'Il regarde dans le boîtier si l\'arrache-carotte (core lifter) est usé.';
    if (tv < V.vis) return 'Il revisse le boîtier à la main.';
    if (tv < V.cles2 + C.s1) return 'Il reprend les deux clés à tube.';
    if (tv < V.cles2 + C.ouvre) return 'Une clé retient le boîtier, l\'autre serre le tube : le tube est prêt pour la course suivante.';
    if (tv < V.revisse) return 'Il raccroche les clés au panneau.';
    if (tv < V.fin) return 'Il retourne devant la porte surveiller la foreuse.';
    return null;
  }

  return { objet: carotte, DUREE: V.fin, V, trajet, poser, ranger, phase };
}
