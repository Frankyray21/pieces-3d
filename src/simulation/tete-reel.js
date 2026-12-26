// Vue « Tête » : vraies matières, tranches, lumière de studio et ombres de contact (tete-formes.js, tete-matieres.js),
// assemblées pour tete-carottier.js, qui n'en garde que des accroches (François, 2026-12-21 : « améliore aussi les
// graphiques, réalisme et détail », « montrer vue intérieure avec vrais matériaux »).
import * as THREE from 'three';
import { applyState, sectionPlane, FORCE_HACHURES, PAS_HACHURES } from '../viewer/materials.js';
import { formesFines, avecFormes, trancheDe } from './tete-formes.js';
import { creerMatieres, creerOmbrage, matiereTranche, matiereTrou, studioTete, teinteTranche } from './tete-matieres.js';

/** Formes fines pour les pièces de la coupe du trou (matières du catalogue gardées : coupe.js leur donne les siennes) :
 *  plus légères que dans la vue « Tête », on les y voit de plus loin. */
export const modelesFins = (builders, qualite) => avecFormes(builders, formesFines({ fin: qualite < 0.8 ? 0.4 : 0.6, matiere: matiereTrou }));

/**
 * basse : qualité basse (téléphone), pièces et carte des ombres plus légères. rayon : rayon du dessin (m) ; avant, apres : longueur couverte par
 * les ombres de contact, vers la couronne et vers le collet depuis le bas de la tête (m).
 */
export function creerReel({ basse = false, rayon = 0.045, avant = 0.25, apres = 1.35 } = {}) {
  const ombrage = creerOmbrage({ x0: -avant, x1: apres, rayon, basse });
  const matieres = creerMatieres(ombrage);
  const S = formesFines({ fin: basse ? 0.6 : 1, matiere: matieres.de });
  const coupees = new Map(); // matière → [sa variante coupée (tranche à part), sa variante coupée au capuchon]
  const coupee = (b, avecTranche) => {
    if (!coupees.has(b)) {
      coupees.set(b, [false, true].map((capuchon) => {
        const v = b.clone();
        v.onBeforeCompile = capuchon ? b.userData.capuchon : b.onBeforeCompile;
        v.customProgramCacheKey = b.customProgramCacheKey;
        v.clippingPlanes = [sectionPlane];
        if (capuchon) v.side = THREE.DoubleSide;
        return v;
      }));
    }
    return coupees.get(b)[avecTranche ? 0 : 1];
  };
  /** Comme applyState(objet, etat, coupe) du catalogue, mais les matières d'ici gardent leur programme. */
  function etat(objet, e, coupe = false) {
    objet.traverse((o) => {
      if (!o.isMesh || o.userData.tranche) return; // (tranches, copies des verrous vues à travers l'eau : elles gardent leur matière)
      const b = (o.userData.baseMaterial ||= o.material);
      if (!b.userData.reel) { applyState(o, e, coupe); return; }
      o.material = coupe ? coupee(b, o.userData.aTranche) : b;
    });
  }

  /**
   * Studio (lampes faites une fois, jamais ajoutées en route) : principale haute devant, à gauche ; contre-jour derrière, il
   * détache les bords ; appoint bas, du côté de l'œil ; ciel faible : le reste vient des reflets
   * (tete-matieres.js studioTete). Forces à l'œil, valeurs non validées. Rend l'appoint.
   */
  function eclairer(sc, cle, contre) {
    for (const l of sc.children) if (l.isHemisphereLight) { l.color.set(0xeef0f2); l.groundColor.set(0x3a3734); l.intensity = 0.35; }
    cle.color.set(0xfffaf2); cle.intensity = 2.1; cle.position.set(-0.55, 1.35, 1.25);
    contre.color.set(0xf4f2ee); contre.intensity = 1.1; contre.position.set(0.5, 0.9, -1);
    const a = new THREE.DirectionalLight(0xe9eef5, 0.35);
    a.position.set(0.7, -0.5, 1.4);
    sc.add(a);
    return a;
  }

  // { mesh, t (tranche), vu, rond (pièce de révolution : même tranche à tout angle), a0 (tour de la vue où elle a été faite) }
  const tranches = [];
  let scene = null, train = null, tete = null, lampe = null, appoint = null, repere = null;
  const posees = new Set();
  /**
   * Pièces de la vue : unites = [{ objs, coque, train }] (tete-carottier.js). Fait la tranche des pièces qui s'ouvrent et
   * les inscrit dans les ombres de contact. ouverte(u) : la pièce est-elle ouverte à cette image.
   */
  function* pieces(unites, o) { // (générateur : la main est rendue après chaque pièce)
    ({ scene, train, tete, repere, cle: lampe } = o);
    appoint = eclairer(scene, o.cle, o.contre);
    scene.updateMatrixWorld(true);
    const inv = train.matrixWorld.clone().invert(), m4 = new THREE.Matrix4();
    let n = 0;
    yield;
    for (const u of unites) for (const obj of u.objs) { yield; obj.traverse((m) => {
      if (!m.isMesh) return;
      const ouvrable = u.train || !!u.coque, vu = () => u.train || (!!u.coque && o.ouverte(u));
      const C = m.userData.profilAxe;
      let rond = false;
      if (C) { // pièce de révolution sur l'axe du train
        const e = m4.multiplyMatrices(inv, m.matrixWorld).elements;
        rond = Math.abs(e[4]) > 0.9 && Math.hypot(e[13], e[14]) < 0.0005;
        if (rond) ombrage.ajouter(m, [C], { ouverte: ouvrable ? vu : null, plein: m.userData.profilPart ?? 1 });
        rond &&= (m.userData.profilPart ?? 1) === 1; // (percée ou fendue : sa tranche change avec l'angle)
      }
      if (!ouvrable || !m.userData.baseMaterial?.userData.reel) return;
      const g = trancheDe(m, train);
      if (!g) return;
      const c = m.userData.baseMaterial.color;
      const mt = matiereTranche({ couleur: c, teinte: teinteTranche(u.id || u.coque), sens: n % 2 ? -1 : 1, forceHachures: FORCE_HACHURES, pasHachures: PAS_HACHURES, train: ombrage.uniformes.uTrainInv });
      // deux tranches l'une sur l'autre (bague dans un raccord) : toujours la même devant, sans scintiller
      mt.polygonOffset = true; mt.polygonOffsetUnits = -(n % 8);
      n++;
      const t = new THREE.Mesh(g, mt);
      t.matrixAutoUpdate = false; t.frustumCulled = false; t.raycast = () => {};
      t.visible = u.train; // (train toujours coupé : son programme est prêt dès la compilation d'essai)
      t.matrix.copy(m.matrixWorld);
      t.userData.verre = t.userData.tranche = true; // (jamais touchée ni soulignée, comme le verre)
      m.userData.aTranche = true;
      scene.add(t);
      posees.add(mt);
      tranches.push({ mesh: m, t, vu, rond, a0: 0, quand: 0 });
    }); }
    for (const u of unites) for (const obj of u.objs) if (u.train) etat(obj, 'base', true);
  }
  const _v = new THREE.Vector3(), _i = new THREE.Matrix4(), _A = new THREE.Matrix4(), _T = new THREE.Matrix4(), _r = new THREE.Matrix4();
  let suivante = 0; // tranche à refaire la prochaine
  const TEMPS_TRANCHES = 2.5; // ms par image pour refaire des tranches (toujours une au moins)
  /**
   * À chaque image, après les mouvements et le tour de la vue, avant le rendu : tranches et ombres de contact.
   * a : tour des pièces autour de l'axe dans le repère de la coupe (coupe-orientation.js ; le plan de coupe reste z = 0).
   * Une pièce de révolution garde sa tranche, qui reste dans le plan ; les autres (fenêtres des verrous, trous d'eau) sont
   * tranchées de nouveau quand la coupe a tourné d'un degré ou plus : autant que le temps le permet à chaque image, à tour de rôle.
   */
  function maj(a = 0) {
    if (!scene) return;
    scene.updateMatrixWorld();
    _A.copy(repere.matrixWorld);
    if (_A.determinant() < 0) _A.scale(_v.set(1, -1, 1)); // (repère de la coupe, sans son miroir haut-bas)
    _i.copy(_A).invert();
    let fin = 0;
    const premiere = suivante;
    for (let j = 0; j < tranches.length; j++) {
      const q = tranches[(premiere + j) % tranches.length], { mesh, t } = q;
      let v = q.vu();
      for (let o = mesh; v && o; o = o.parent) if (!o.visible) v = false;
      t.visible = v;
      if (!v) continue;
      if (!q.rond && Math.abs(a - q.a0) > 0.017 && (!fin || performance.now() < fin)) {
        fin ||= performance.now() + TEMPS_TRANCHES;
        const g = trancheDe(mesh, { matrixWorld: _A });
        if (g) { t.geometry.dispose(); t.geometry = g; }
        q.a0 = a; suivante = (premiere + j + 1) % tranches.length;
      }
      t.matrix.copy(mesh.matrixWorld);
      if (q.a0 !== a) t.matrix.premultiply(_T.copy(_A).multiply(_r.makeRotationX(q.a0 - a)).multiply(_i));
      t.matrixWorld.copy(t.matrix);
    }
    const U = ombrage.uniformes;
    _i.copy(train.matrixWorld).invert();
    _v.set(0, 0, 1).transformDirection(_i);
    U.uCoteM.value.set(_v.y, _v.z).normalize();
    U.uLampeM.value.copy(lampe.position).transformDirection(_i);
    ombrage.maj(train, _v.setFromMatrixPosition(tete.matrixWorld).applyMatrix4(_i).x);
  }
  return {
    S, etat, pieces, maj, modeles: (b) => avecFormes(b, S), studio: studioTete,
    /** Tranches des pièces ouvertes : [{ mesh, t }] (aides visuelles). */
    tranches,
    /** Appoint (lampe basse) : sa hauteur suit le sens de l'image (tete-carottier.js cote). */
    get appoint() { return appoint; },
    /** Matières et textures à libérer avec la scène (libererScene en fait autant pour ce qui est encore dedans). */
    liberer() {
      for (const m of [...matieres.toutes, ...[...coupees.values()].flat(), ...posees]) m.dispose();
      ombrage.texture.dispose();
    },
  };
}
