// Équipe de la Cubex (forage ITH) : le foreur à la console de la foreuse, l'aide-foreur qui apporte les tiges de 5 pi,
// et le rack où il les prend. Avatars détaillés de personnage.js (les mêmes que la STM-1500 et la DR1500-U).
//
// Gestes et ordre : PRO-OP-ITH-004 (point 15 : personne à moins de 1,5 m du mât pendant les mouvements ; point 22 :
// rotation arrêtée et foreuse au neutre avant de manipuler les tiges), d'après le jeu Chantier Cubex ITH
// (js/manoeuvre.js), joués ici dans l'autre sens : prendre la tige au rack, la porter debout contre lui à deux mains, la
// descendre sur le filet mâle de la tige retenue par les tables, l'engager à la main par quarts de tour, reculer.
// Rack : photo de la place de travail (29 novembre 2026), cotes de js/rack.js du jeu.
// Durées, prises et places : valeurs non validées.
//
// Tout le trajet de l'aide est une fonction du temps écoulé depuis le début de l'étape « Ajouter une tige »
// (tau) : on peut sauter d'une étape à l'autre, reculer ou répéter sans rien dérégler.
import * as THREE from 'three';
import { creerPersonnage, allure } from './personnage.js';

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const mix = (a, b, k) => a + (b - a) * k;
const ecart = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

const NB = 7; // tiges au rack : elles s'en vont une à une, et la séquence finit quand la dernière est vissée (cubex-5200.js)
/** Angle propre (rad) de la tige de rang i : fixe du rack jusqu'au vissage. */
export const angleTige = (i) => i * 1.9;
const R_TIGE = 0.0445;
const INCL = (17 * Math.PI) / 180; // tiges appuyées (jeu, js/rack.js)
const PAS_RACK = 2 * R_TIGE + 0.012;
const RACK = { x: 4.15, z: -2.05 }; // pieds des tiges ; le dossier est du côté de la paroi (−z)
const PRISE = [0.84, 1.12]; // mains sur la tige, du bas (m) : gauche, droite (à portée des deux bras, dos presque droit)
const DEVANT = 0.36; // de l'axe du corps à la tige portée (m)
const PORTE = 0.12; // bas de la tige au-dessus du sol en marchant (m)
export const QUARTS = 6; // quarts de tour à la main
const T_QUART = 0.62;

/** Trajet de l'aide : suite de tronçons { d (s), vers: [x, z], cap, recule } parcourus en douceur. */
function trajet(depart, troncons) {
  const pas = 1 / 60, P = [], X = { x: depart.x, z: depart.z, cap: depart.cap };
  let d = 0;
  const debuts = [0];
  let t0 = 0;
  for (const s of troncons) {
    const n = Math.max(1, Math.round(s.d / pas)), a = { ...X };
    const but = { x: s.vers ? s.vers[0] : X.x, z: s.vers ? s.vers[1] : X.z };
    const l = Math.hypot(but.x - a.x, but.z - a.z);
    const route = l > 0.05 && !s.recule ? Math.atan2(but.x - a.x, but.z - a.z) : null;
    const fin = s.cap ?? (route ?? a.cap);
    const acc = Math.min(0.5, 0.6 / s.d); // part du temps pour partir et pour s'arrêter
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      // vitesse en trapèze : part, marche, s'arrête
      const v = 1 / (1 - acc), k = u < acc ? (v * u * u) / (2 * acc) : u > 1 - acc ? 1 - (v * (1 - u) * (1 - u)) / (2 * acc) : v * (u - acc / 2);
      const x = mix(a.x, but.x, k), z = mix(a.z, but.z, k);
      let cap;
      if (route === null) cap = a.cap + (s.tour ?? ecart(a.cap, fin)) * lisse(u);
      else {
        // il se tourne vers son chemin dans le premier tiers, puis vers son but dans le dernier
        const e1 = ecart(a.cap, route), e2 = ecart(route, fin);
        cap = a.cap + e1 * lisse(u / 0.42) + e2 * lisse((u - 0.6) / 0.4);
      }
      const dl = Math.hypot(x - X.x, z - X.z), dc = 0.7 * Math.abs(cap - X.cap); // (0,7 m de petits pas par radian tourné)
      d += Math.max(dl, dc);
      const m = l || 1;
      P.push({ x, z, cap, d, v: Math.max(dl, dc) / pas, rho: dl + dc > 1e-7 ? dl / Math.max(dl, dc) : 0, dx: (but.x - a.x) / m, dz: (but.z - a.z) / m, recule: !!s.recule });
      X.x = x; X.z = z; X.cap = cap;
    }
    t0 += n * pas;
    debuts.push(t0);
  }
  return {
    debuts, duree: t0,
    a(t, out) {
      const u = Math.max(0, Math.min(P.length - 1, t / pas - 1)), i = Math.floor(u), k = u - i, A = P[i], B = P[Math.min(P.length - 1, i + 1)];
      out.x = mix(A.x, B.x, k); out.z = mix(A.z, B.z, k); out.cap = mix(A.cap, B.cap, k); out.d = mix(A.d, B.d, k);
      const fixe = t <= 0 || t >= t0;
      out.v = fixe ? 0 : mix(A.v, B.v, k); out.rho = mix(A.rho, B.rho, k); out.dx = B.dx; out.dz = B.dz; out.recule = B.recule;
      return out;
    },
  };
}

/**
 * o : { qualite, compiler, collet (Vector3, au sol), tige (Object3D modèle d'une tige, bas à l'origine, axe +Y),
 *   filet : { pose (hauteur du bas de la tige au-dessus du filet mâle), contact (au premier contact des filets),
 *   engage (après les quarts de tour) } (monde, m), foreur : { x, z, mains: [Vector3, Vector3] } }.
 * → { objet, fin (s : durée de l'étape « Ajouter une tige »), poser(etat) }.
 */
export function creerEquipe({ qualite, compiler, collet, tige, filet, foreur: poste }) {
  const objet = new THREE.Group();
  objet.name = 'équipe ITH';
  const mobile = qualite.niveau === 'basse', lampe = qualite.niveau === 'haute';
  const sol = () => 0;

  // ---------------------------------------------------------------- rack
  const acier = new THREE.MeshStandardMaterial({ color: 0x73767a, roughness: 0.6, metalness: 0.45 }); // acier neuf (choix de François)
  const rack = new THREE.Group();
  rack.name = 'rack à tiges';
  rack.position.set(RACK.x, 0, RACK.z);
  const sa = Math.sin(INCL), ca = Math.cos(INCL);
  const geoB = new THREE.BoxGeometry(1, 1, 1), barres = [];
  const bat = (cx, cy, cz, lx, ly, lz, incl = 0) => barres.push(new THREE.Matrix4().compose(new THREE.Vector3(cx, cy, cz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), incl), new THREE.Vector3(lx, ly, lz)));
  // point à s m du pied le long des tiges, décalé de o vers la paroi (y, z)
  const axeR = (s, o) => [0.012 + s * ca - o * sa, -s * sa - o * ca];
  const demi = (NB * PAS_RACK) / 2, xc = demi + 0.035, xr = demi * 0.62;
  for (const s of [1.22, 0.55]) { const [y, z] = axeR(s, R_TIGE + 0.02); bat(0, y, z, 2 * xc, 0.04, 0.04, -INCL); }
  const [yh, zh] = axeR(1.28, R_TIGE + 0.06), [ym, zm] = axeR(0.665, R_TIGE + 0.06);
  for (const sx of [-1, 1]) {
    bat(sx * xr, ym, zm, 0.04, 1.23, 0.04, -INCL); // rail incliné
    bat(sx * xr, yh / 2 + 0.01, zh, 0.04, yh + 0.02, 0.04); // poteau
    bat(sx * xr, 0.02, (zh + 0.0845) / 2, 0.04, 0.04, 0.0845 - zh); // longeron au sol
    const [yb, zb] = axeR(0.6, R_TIGE * 0.4); bat(sx * xc, yb, zb, 0.035, 1.24, 0.035, -INCL); // montant de bout
  }
  bat(0, yh * 0.55, zh, 2 * xr, 0.04, 0.04);
  bat(0, 0.006, 0, 2 * xc, 0.012, 2 * R_TIGE + 0.1); // bac au sol
  bat(0, 0.04, R_TIGE + 0.04, 2 * xc, 0.07, 0.01); bat(0, 0.025, -R_TIGE - 0.04, 2 * xc, 0.04, 0.01);
  const im = new THREE.InstancedMesh(geoB, acier, barres.length);
  barres.forEach((m, i) => im.setMatrixAt(i, m));
  im.castShadow = im.receiveShadow = true;
  rack.add(im);
  // tiges du rack : mêmes maillages que la tige de la foreuse, en instances
  const placeX = (i) => RACK.x - demi + PAS_RACK * (i + 0.5);
  const poseRack = (i, M) => M.compose(new THREE.Vector3(placeX(i) - RACK.x, 0.012, 0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -INCL).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angleTige(i))), new THREE.Vector3(1, 1, 1));
  tige.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(tige.matrixWorld).invert(), rangees = [];
  tige.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry.attributes.position?.count) return;
    const r = new THREE.InstancedMesh(o.geometry, o.material, NB);
    r.userData.locale = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    r.castShadow = r.receiveShadow = true;
    r.frustumCulled = false;
    rangees.push(r);
    rack.add(r);
  });
  objet.add(rack);
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
  let prises = -1;
  /** n : nombre de tiges déjà prises (0 à NB) ; elles partent d'un bout à l'autre, le rack ne se remplit jamais. */
  function garnir(n) {
    if (n === prises) return;
    prises = n;
    for (const r of rangees) {
      let k = 0;
      for (let i = n; i < NB; i++) r.setMatrixAt(k++, _m2.multiplyMatrices(poseRack(i, _m), r.userData.locale));
      r.count = k;
      r.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- trajet de l'aide
  const Zp = RACK.z + DEVANT + 0.08; // devant le rack : la tige debout devant lui est dégagée des autres
  const Zr = RACK.z + 0.3; // au bord du bac : la tige appuyée est à portée des deux mains
  const Xm = collet.x + 0.47, Xa = Xm + 0.3; // devant les tables fermées ; un pas en arrière
  const capM = Math.atan2(Xa - RACK.x, collet.z - Zp);
  // (un trajet par place du rack : il part de la place où il a pris la tige et revient droit devant la suivante ; après la
  // dernière, il revient au même endroit, devant le rack vide)
  const apres = (i) => placeX(Math.min(NB - 1, i + 1));
  const TR = Array.from({ length: NB }, (_, i) => trajet({ x: placeX(i), z: Zp, cap: capM }, [
    { d: 0.8 }, // 0 : il soulève la tige du sol
    { d: 3.6, vers: [Xa, collet.z], cap: -Math.PI / 2 }, // 1 : il marche jusqu'au mât
    { d: 1.3 }, // 2 : il lève la tige au-dessus des tables
    { d: 1.2, vers: [Xm, collet.z], cap: -Math.PI / 2 }, // 3 : un pas, la tige arrive dans l'axe
    { d: 1.0 }, // 4 : il la descend sur le filet
    { d: QUARTS * T_QUART }, // 5 : quarts de tour à la main
    { d: 0.6 }, // 6 : il lâche
    { d: 1.3, vers: [Xa + 0.25, collet.z], cap: -Math.PI / 2, recule: true }, // 7 : il recule
    { d: 3.8, vers: [apres(i), Zr], cap: Math.PI }, // 8 : retour au rack
    { d: 1.6 }, // 9 : il prend la tige suivante et la redresse
    { d: 0.9, vers: [apres(i), Zp], cap: Math.PI, recule: true }, // 10 : un petit pas en arrière, la tige sort du rack
    { d: 2.8, tour: null, cap: capM }, // 11 : il se tourne vers la foreuse
    { d: 1.0 }, // 12 : il pose la tige debout au sol, à côté de lui
  ]));
  const D = TR[0].debuts, DUREE = TR[0].duree, loin = {}; // (mêmes durées à toutes les places)
  // fin de l'étape : il est à plus de 1,6 m de l'axe de forage, de n'importe quelle place
  let fin = D[8];
  for (; fin < D[9]; fin += 0.05) if (TR.every((T) => { T.a(fin, loin); return Math.hypot(loin.x - collet.x, loin.z - collet.z) > 1.65; })) break;

  // ---------------------------------------------------------------- personnages
  const aide = creerPersonnage({ nom: 'aide-foreur', t2: true, lampe, mobile, compiler });
  const foreur = creerPersonnage({ nom: 'foreur', lampe, mobile, compiler });
  objet.add(aide.objet, foreur.objet);
  let arrive = false; // l'aide-foreur est chargé (attendu avant la première image : cubex-5200.js, pret)
  Promise.resolve(aide.pret).then(() => { arrive = true; }, () => {});
  const pas = { pieds: [new THREE.Vector3(), new THREE.Vector3()], centre: new THREE.Vector3(), bob: 0, phase: 0, ampleur: 0, t: 0 };
  const pose = { pieds: pas.pieds, centre: pas.centre, cap: 0, bob: 0, mains: [null, null], poids: [0, 0], prises: [null, null], serre: [1, 1], regard: new THREE.Vector3(), balance: pas, souffle: 0, pencheMax: 0.22, plie: 0 };
  const mains = [new THREE.Vector3(), new THREE.Vector3()], pr = [0, 1].map(() => ({ point: new THREE.Vector3(), axe: new THREE.Vector3(0, 1, 0) }));
  const st = {}, base = new THREE.Vector3(), axe = new THREE.Vector3(), q = new THREE.Quaternion(), qr = new THREE.Quaternion(), p = new THREE.Vector3();
  const but = new THREE.Vector3(), f = new THREE.Vector3(), poitrine = new THREE.Vector3(), vers = new THREE.Vector3(), dir = new THREE.Vector3();
  const HAUT = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(1, 0, 0);

  const pasF = { pieds: [new THREE.Vector3(), new THREE.Vector3()], bob: 0, phase: 0, ampleur: 0 };
  allure(p.set(poste.x, 0, poste.z), Math.PI / 2, 0, 0, sol, pasF);
  const prF = poste.mains.map((m) => ({ point: m.clone(), axe: new THREE.Vector3(0, 1, 0) }));
  const poseF = { pieds: pasF.pieds, cap: Math.PI / 2, bob: 0, mains: poste.mains.map((m) => m.clone().add(new THREE.Vector3(-0.07, 0.03, 0))), poids: [1, 1], prises: prF, serre: [0.8, 0.8], regard: new THREE.Vector3(), balance: null, souffle: 0 };

  /** Quarts de tour : angle vissé (rad) et angle des mains autour de la tige, main qui serre (0 → 1). */
  const quart = { ang: 0, main: 0, serre: 1 };
  function visse(t) {
    const u = Math.max(0, Math.min(QUARTS - 1e-6, t / T_QUART)), n = Math.floor(u), k = u - n;
    const tourne = lisse(k / 0.55), revient = lisse((k - 0.62) / 0.33);
    quart.ang = t <= 0 ? 0 : ((n + (t >= QUARTS * T_QUART ? 1 : tourne)) * Math.PI) / 2;
    quart.main = t <= 0 || t >= QUARTS * T_QUART ? 0 : (tourne - revient - 0.5 * (n === 0 ? lisse(k / 0.3) : 1) + 0.5 * (n === QUARTS - 1 ? revient : 0)) * (Math.PI / 2) * 0.9;
    quart.serre = 1 - 0.55 * Math.min(lisse((k - 0.55) / 0.08), 1 - lisse((k - 0.92) / 0.08)) * (t > 0 && t < QUARTS * T_QUART ? 1 : 0);
    return quart;
  }

  /**
   * s : { etape, t (s dans l'étape), temps (s, horloge), tau (s depuis le début de l'étape « Ajouter une tige », ou
   * null : l'aide attend au rack, sa tige debout près de lui), nb (rang de la tige à
   * poser ou qu'il vient de poser), tete (Vector3 : ce que l'équipe regarde) }
   * placer(base, quaternion, angle) reçoit la pose de la tige apportée (null quand il l'a lâchée, ou quand le rack est
   * vide : après la dernière, il revient les mains vides).
   */
  function poser(s, placer) {
    const t = s.tau ?? DUREE + 1;
    // (en attente : au bout du trajet de la tige d'avant, ou au départ de la première)
    if (s.tau === null && s.nb > 0) TR[s.nb - 1].a(t, st); else TR[s.nb].a(s.tau ?? 0, st);
    const attend = t >= DUREE;
    p.set(st.x, 0, st.z);
    pas.t = s.temps;
    dir.set(st.dx, 0, st.dz);
    allure(p, st.cap, st.d, st.v, sol, pas, st.recule ? dir : null, st.rho);
    pose.cap = st.cap; pose.souffle = s.temps;
    f.set(Math.sin(st.cap), 0, Math.cos(st.cap));
    // --- tige portée
    const rang = s.nb + (s.tau !== null && t >= D[9] ? 1 : 0), vide = rang >= NB; // (vide : plus de tige à prendre)
    let bas = PORTE, devant = DEVANT, kRack = 0, ang = angleTige(rang);
    if (t < D[1]) bas = PORTE * lisse((t - 0.2) / 0.5);
    else if (t >= D[2] && t < D[7]) {
      bas = mix(PORTE, filet.pose, lisse((t - D[2]) / (D[3] - D[2])));
      devant = mix(DEVANT, Xm - collet.x, lisse((t - D[3]) / (D[4] - D[3])));
      if (t >= D[4]) bas = mix(filet.pose, filet.contact, lisse((t - D[4]) / (D[5] - D[4] - 0.1)));
      if (t >= D[5]) { const v = visse(t - D[5]); ang -= v.ang; bas = mix(filet.contact, filet.engage, v.ang / ((QUARTS * Math.PI) / 2)); }
    } else if (t >= D[9]) {
      kRack = 1 - lisse((t - D[9] - 0.6) / 0.9);
      bas = PORTE * lisse((t - D[9] - 0.5) / 0.5) * (1 - lisse((t - D[12] - 0.1) / 0.7));
    }
    base.copy(p).addScaledVector(f, devant); base.y = bas;
    // il se baisse vers la tige appuyée au rack (genoux et dos), puis se redresse avec elle
    const baisse = t < D[8] || s.nb + 1 >= NB ? 0 : lisse((t - D[9] + 0.3) / 0.6) * (t < D[9] ? 1 : kRack);
    pose.penchePlus = 0.3 * baisse; pose.plie = 0.1 * baisse;
    q.identity();
    if (kRack > 0) {
      // il la redresse : le pied quitte le bac, la tige passe de l'appui à la verticale devant lui
      base.lerp(but.set(placeX(rang), 0.012, RACK.z), kRack);
      q.setFromAxisAngle(AX, -INCL * kRack);
    }
    if (!vide && (t < D[6] || t >= D[9])) placer(base, q, ang); else placer(null);
    // --- mains : poignets à 7,5 cm de l'axe de la tige, du côté du corps ; elles tournent avec elle pendant les quarts de tour
    let w = 1;
    if (t >= D[6] && t < D[9]) w = 1 - lisse((t - D[6]) / 0.5);
    else if (t >= D[9]) w = vide ? 0 : lisse((t - D[9]) / 0.5);
    const serre = t >= D[5] && t < D[6] ? quart.serre : 1, tourM = t >= D[5] && t < D[6] ? quart.main : 0;
    axe.copy(HAUT).applyQuaternion(q);
    // en attente, la tige est debout au sol : la main gauche la lâche
    const wG = w * (1 - (attend ? 1 : lisse((t - D[12] - 0.4) / 0.6))) * 1, repris = t < D[1] ? lisse(t / 0.5) : 1;
    const bassin = 1.32;
    poitrine.copy(p).setY(bassin);
    if (w > 0.001) {
      if (t >= D[6] && t < D[9]) { base.set(collet.x, filet.engage, collet.z); } // (il la lâche : elle reste où elle est)
      for (let i = 0; i < 2; i++) {
        const pt = pr[i].point.copy(base).addScaledVector(axe, PRISE[i]);
        pr[i].axe.copy(axe);
        vers.subVectors(poitrine, pt); vers.addScaledVector(axe, -vers.dot(axe)).normalize();
        vers.applyAxisAngle(axe, (i === 0 ? 0.5 : -0.5) - tourM);
        mains[i].copy(pt).addScaledVector(vers, 0.075);
        mains[i].y -= 0.01;
        pose.mains[i] = mains[i]; pose.prises[i] = pr[i];
        pose.poids[i] = i === 0 ? (t < D[1] ? repris : wG) : w;
        pose.serre[i] = i === 0 ? serre * pose.poids[0] : serre * w;
        if (pose.poids[i] < 0.02) { pose.mains[i] = null; pose.prises[i] = null; }
      }
    } else { pose.mains[0] = pose.mains[1] = pose.prises[0] = pose.prises[1] = null; pose.poids[0] = pose.poids[1] = 0; }
    pas.charge = 0.5 * w * (attend ? 0 : 1); pas.coteCharge = 0;
    // --- regard : la tige à poser, son chemin, le rack, sinon la tête de la foreuse
    if (t >= D[2] && t < D[4]) pose.regard.set(collet.x, 1.6, collet.z);
    else if (t >= D[4] && t < D[7]) pose.regard.set(collet.x, filet.engage + 0.1, collet.z);
    else if (t >= D[1] && t < D[2]) pose.regard.set(collet.x, 0.9, collet.z);
    else if (t >= D[8] + 0.6 && t < D[11]) pose.regard.set(apres(s.nb), 0.9, RACK.z - 0.2);
    else pose.regard.copy(s.tete);
    aide.poser(pose);

    // --- foreur : mains aux manipulateurs, sauf pendant que l'aide est au mât (foreuse au neutre, point 22)
    const pres = s.tau === null ? 0 : lisse((t - 0.1) / 0.6) * (1 - lisse((t - fin + 0.5) / 0.6));
    for (let i = 0; i < 2; i++) { poseF.poids[i] = 1 - pres; poseF.serre[i] = 0.8 * (1 - pres); }
    if (pres > 0.3 && pres < 1.1) poseF.regard.set(p.x, 1.3, p.z); else poseF.regard.copy(s.tete);
    poseF.souffle = s.temps + 40;
    foreur.poser(poseF);
    garnir(Math.min(NB, rang + 1));
  }
  return { objet, fin, duree: DUREE, poser, NB, pret: Promise.all([aide.pret, foreur.pret]), get arrive() { return arrive; } };
}
