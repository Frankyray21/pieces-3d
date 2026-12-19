// Vidage du tube intérieur plein à la table à carottes (core table), pendant le forage de la passe suivante
// (STM-1500). Tout ce qui sert est dans le décor de la place de travail (place-travail.glb) : la caisse à carottes
// (core box) posée sur la table, le marteau à carotte (core knocker, tube rouge à poignée) et les blocs de profondeur
// (depth blocks). Rien n'est ajouté au décor : le marteau et les blocs, posés là où va la carotte, sont seulement
// rangés à côté (rangées C9 et C1) ; seuls la carotte de la course et les gestes sont animés.
//
// Séquence (choix de Claude, à faire valider par François : questions du document « Manutention du tube carotier ») :
//   1. l'aide-foreur quitte la porte de la clôture (il est dehors : l'enceinte reste fermée pendant le forage) et va
//      au bout avant du tube plein posé sur la caisse ;
//   2. il dévisse à la main le boîtier d'arrache-carotte (core lifter case) et le pose dans la rangée avant, vide ;
//   3. il couche le tube sur une rangée vide de la caisse (C3), son bout avant au bout droit de la rangée ;
//   4. il frappe le tube avec le marteau à carotte pour décoller la carotte ;
//   5. il tire le tube vers lui en reculant le long de la table, par petits coups : la carotte sort par le bout avant
//      et reste couchée dans la rangée (la plus profonde au bout droit : on lit la caisse de gauche à droite, rangée du
//      haut d'abord). L'escalier, à gauche de la table, l'empêche d'aller plus loin : une rangée à la fois ;
//   6. il passe à la rangée du dessus (C2), repousse le tube jusqu'au bout droit et recommence avec l'autre moitié ;
//   7. il remet le tube vide à sa place, pose le bloc de profondeur au bout de la course, revisse le boîtier, puis
//      retourne surveiller la foreuse devant la porte.
// Le tube vidé est le tube vide du prochain cycle (stm-1500.js, poserRecup). Durées : valeurs d'aspect, non validées.
import * as THREE from 'three';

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

// Chronologie (s, temps du vidage) ; voir l'en-tête.
const V = { table: 3.6, devisse: 7.0, pose: 8.2, prend: 9.3, range: 11.1, marteau: 13.1, frappe: 15.5, repose: 16.3,
  tire: 18.3, r1: 22.7, change0: 23.7, change: 26.7, r2: 31.1, remet0: 32.1, remet: 35.3, bloc: 38.7, revisse: 42.9, fin: 46.5 };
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
  const PASSE = new THREE.Vector3(-4.45, 0, -0.78); // dans l'allée, devant le coffre rouge
  const allerC = new THREE.CatmullRomCurve3([q0.clone(), PASSE, S1.clone()], false, 'centripetal');
  const retourC = new THREE.CatmullRomCurve3([S1.clone(), PASSE, q0.clone()], false, 'centripetal');
  const L_ALLER = allerC.getLength(), L_RETOUR = retourC.getLength();
  const CAP_T = Math.PI;
  const angle = (a, b, k) => { const d = ((b - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
  const capCourbe = (c, k) => { const t = c.getTangentAt(Math.min(0.999, Math.max(0.001, k))); return Math.atan2(t.x, t.z); };
  const _t = new THREE.Vector3();
  const xA = (tv, pl) => corpsX(tubeA(tv, pl, _t).x);
  // déplacements le long de la table (x seulement) : [début, fin, x au début, x à la fin, avancement]
  function segments(pl) {
    const xf0 = corpsX(X_FIN), xg = corpsX(X_FIN - L_RANG), xr = corpsX(pl.x);
    const k = (a, b) => (tv) => lisse((tv - a) / (b - a));
    const suit = (a, b, x0, x1) => (tv) => (Math.abs(x1 - x0) < 1e-6 ? 1 : borne((xA(tv, pl) - x0) / (x1 - x0)));
    return [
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
      [V.bloc + 0.8, V.bloc + 1.8, S6.x, S1.x, k(V.bloc + 0.8, V.bloc + 1.8)],
    ];
  }

  /** Aide-foreur pendant le vidage : position au sol (out.p), cap (out.cap), pas faits (out.d) ; pl : place du tube. */
  function trajet(tv, out, pl) {
    if (tv < V.table) { // de la porte au bout du tube
      const k = lisse(tv / V.table);
      allerC.getPointAt(k, out.p);
      out.cap = angle(angle(cap0, capCourbe(allerC, 0.05), lisse(k / 0.15)), CAP_T, lisse((k - 0.8) / 0.2));
      out.d = L_ALLER * k;
      return out;
    }
    const seg = segments(pl);
    let d = L_ALLER, x = S1.x;
    for (const [a, b, x0, x1, f] of seg) {
      if (tv < a) break;
      const k = tv >= b ? 1 : f(tv);
      x = mix(x0, x1, k);
      d += Math.abs(x1 - x0) * k;
    }
    if (tv >= V.revisse) { // retour à la porte
      const k = lisse((Math.min(tv, V.fin) - V.revisse) / (V.fin - V.revisse));
      retourC.getPointAt(k, out.p);
      out.cap = angle(angle(CAP_T, capCourbe(retourC, 0.05), lisse(k / 0.2)), cap0, lisse((k - 0.85) / 0.15));
      out.d = d + L_RETOUR * k;
      return out;
    }
    out.p.set(x, 0, Z_A); out.cap = CAP_T; out.d = d;
    return out;
  }

  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  const mains = [0, 1].map(() => ({ p: new THREE.Vector3(), axe: new THREE.Vector3(), serre: 1, poids: 0, recul: 0.075 }));
  const regard = new THREE.Vector3();
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _f = new THREE.Vector3();
  const CASE = new THREE.Vector3(-5.95, FOND + rTube + 0.0005, Z_C9); // boîtier posé dans la rangée avant (monde)
  const PT_COUP = new THREE.Vector3(-6.6, Y_H + rTube, Z_C3); // le marteau frappe le dessus du tube couché dans C3
  const fondu = (tv, a, b, dp, dl = dp) => Math.min(lisse((tv - a) / dp), 1 - lisse((tv - b + dl) / dl)); // prend à a, lâche à b

  /** Marteau, bloc et carotte rangés (vidage pas commencé) : la carotte n'est pas montrée. */
  function ranger() {
    for (const m of marteau) poserMobile(m, _m.identity());
    if (blocP) poserMobile(blocP, _m.identity());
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
    if (tv >= V.fin || !tube) { if (boitier) { boitier.position.set(-0.025, 0, 0); boitier.rotation.set(0, 0, 0); } return null; }
    const tenir = (i, p, axe = X, recul = 0.075, poids = 1) => { const m = mains[i]; m.p.copy(p); m.axe.copy(axe); m.recul = recul; m.poids = poids; return m; };
    regard.set(-6.6, 1.06, -1.95);
    // --- boîtier d'arrache-carotte
    const tw = (k) => -3 * 2 * Math.PI * k; // 3 tours
    const enMonde = (p) => { boitier.position.set(p.x - T.x, p.y - T.y, p.z - T.z); boitier.rotation.set(0, 0, 0); };
    const bout = (out) => out.set(pl.x - 0.025 + 0.062, pl.y, pl.z); // boîtier sorti de son filet, au bout du tube à sa place
    if (boitier) {
      boitier.position.set(-0.025, 0, 0); boitier.rotation.set(0, 0, 0);
      if (tv < V.table + 0.3) { /* en place */ }
      else if (tv < V.devisse) { const k = borne((tv - V.table - 0.3) / (V.devisse - V.table - 0.9)); boitier.rotation.x = tw(lisse(k)); boitier.position.x = -0.025 + 0.012 * k + 0.05 * lisse((tv - V.devisse + 0.6) / 0.6); }
      else if (tv < V.pose) { const k = lisse((tv - V.devisse) / (V.pose - V.devisse)); bout(_a).lerp(CASE, k); _a.y += 0.1 * Math.sin(Math.PI * k); enMonde(_a); }
      else if (tv < V.bloc + 0.8) enMonde(CASE);
      else if (tv < V.bloc + 1.8) { const k = lisse((tv - V.bloc - 0.8) / 1.0); _a.copy(CASE).lerp(bout(_b), k); _a.y += 0.1 * Math.sin(Math.PI * k); enMonde(_a); }
      else if (tv < V.revisse - 0.3) { const k = borne((tv - V.bloc - 1.8) / (V.revisse - V.bloc - 2.1)); boitier.position.x = -0.025 + 0.062 * (1 - lisse(k / 0.15)); boitier.rotation.x = tw(1 - lisse(k)); }
    }
    const caseMonde = (out) => (boitier ? out.copy(boitier.position).add(T) : out.set(T.x - 0.025, T.y, T.z));
    // --- mains (gauche : 0, droite : 1) ; chaque geste prend et lâche en douceur
    if (tv >= V.table - 0.6 && tv < V.range + 0.6) { // la gauche tient le tube : boîtier, puis tube couché dans C3
      tenir(0, _a.set(T.x - mix(0.16, 0.34, lisse((tv - V.pose) / 0.8)), T.y, T.z), X, 0.075, fondu(tv, V.table - 0.6, V.range + 0.6, 0.8, 0.6));
    }
    if (tv >= V.table - 0.6 && tv < V.devisse) { // la droite tourne le boîtier
      const va = 0.02 * Math.sin(tv * 9) * fondu(tv, V.table, V.devisse - 0.6, 0.3);
      tenir(1, caseMonde(_a).add(_b.set(0, va, 0)), X, 0.06, lisse((tv - V.table + 0.6) / 0.8));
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
    // --- reprend le boîtier, le porte au bout du tube et le revisse
    if (tv >= V.bloc + 0.1 && tv < V.revisse) {
      tenir(1, caseMonde(_a), X, 0.06, fondu(tv, V.bloc + 0.1, V.revisse, 0.6));
      if (tv >= V.bloc + 1.6) {
        mains[1].p.y += 0.02 * Math.sin(tv * 9) * fondu(tv, V.bloc + 1.9, V.revisse - 0.4, 0.3);
        tenir(0, _a.set(T.x - 0.16, T.y, T.z), X, 0.075, fondu(tv, V.bloc + 1.6, V.revisse, 0.6));
      }
      regard.copy(caseMonde(_a));
    }
    return { mains, regard };
  }

  /** Ligne « en ce moment » pendant le vidage. */
  function phase(tv) {
    if (tv < V.table) return 'L\'aide-foreur (helper) va vider le tube plein à la table à carottes (core table), hors de l\'enceinte.';
    if (tv < V.pose) return 'Il dévisse le boîtier d\'arrache-carotte (core lifter case).';
    if (tv < V.range) return 'Il couche le tube sur une rangée vide de la caisse à carottes (core box).';
    if (tv < V.tire) return 'Il frappe le tube au marteau à carotte (core knocker) pour décoller la carotte.';
    if (tv < V.r2) return 'Il tire le tube vers lui : la carotte (core) sort et reste dans la rangée.';
    if (tv < V.remet) return 'Il remet le tube vide à sa place.';
    if (tv < V.bloc) return 'Il pose le bloc de profondeur (depth block) au bout de la course.';
    if (tv < V.revisse) return 'Il revisse le boîtier d\'arrache-carotte : le tube est prêt pour la course suivante.';
    if (tv < V.fin) return 'Il retourne devant la porte surveiller la foreuse.';
    return null;
  }

  return { objet: carotte, DUREE: V.fin, V, trajet, poser, ranger, phase };
}
