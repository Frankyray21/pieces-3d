// Défauts montrés sur la machine à l'inspection avant démarrage (p. 155-158) : la fiche d'un point dit quoi regarder,
// la machine montre ce qu'il y a, et la fiche ne nomme le défaut qu'une fois la réponse donnée (main.js, remplirPoint).
// Montrés : flaque d'huile sous le réservoir, écrous de roue manquants, gaine du câble de 600 V ouverte, aiguille de
// l'extincteur au rouge (champ « voir », scenarios.js). Les autres points en défaut se lisent sur leur fiche : résultat d'un
// essai, que rien à l'écran ne contredit.
// Tout est posé au lancement d'un scénario et ne change plus pendant la partie : rien n'apparaît ni ne disparaît.
// Les écrous sont ceux du modèle ; le cadran est sur la machine dans tous les scénarios.
import * as THREE from 'three';
import { AXLE, WHEEL } from '../models/du311-std/layout.js';
import { REEL } from '../models/du311-std/reardeck.js';

/** Décalque posé sur une pièce ou au sol : il passe devant sans scintiller. */
const DEVANT = { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 };
const X = new THREE.Vector3(1, 0, 0);

// Roue avant droite (wheel1200, parts/_carrier.js) : dix écrous à 167,5 mm de l'axe, en un seul maillage, bout du goujon
// compris. fond, haut, bout : voile, dessus de l'écrou et bout du goujon, dans le repère de la roue.
const ROUE = { corps: 'wFR', n: 10, r: 0.1675, goujon: 0.3 * 0.0254, fond: -0.047, haut: -0.047 + 1.1 * 0.0254, bout: -0.047 + 1.58 * 0.0254 };
/** Défaut : deux écrous voisins manquent, à gauche de qui regarde la roue ; leurs goujons restent. */
export const SANS_ECROU = [5, 6];
const axeEcrou = (i, z) => { const a = (i / ROUE.n) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * ROUE.r, Math.sin(a) * ROUE.r, z); };

/**
 * À appeler avant la fusion des pièces (fusion.js) : les écrous qui peuvent manquer sont mis à part, à leur place sur la
 * roue. Retourne leur maillage (null si la roue du modèle a changé : check-guide-du.mjs le signale, la page s'ouvre).
 */
export function detacherEcrous(racine) {
  // maillage des écrous : la seule pièce de la roue qui s'arrête au cercle des goujons
  let o = null;
  racine.traverse((x) => {
    if (o || !x.isMesh || x.parent.userData.body !== ROUE.corps || !x.geometry.attributes.position) return;
    if (!x.geometry.boundingBox) x.geometry.computeBoundingBox();
    if (Math.abs(x.geometry.boundingBox.max.x - ROUE.r) < 0.03) o = x;
  });
  if (!o) { console.warn('Inspection : écrous de la roue avant droite introuvables dans le modèle'); return null; }
  // triangles des écrous qui peuvent manquer : autour de leur goujon, et plus larges que lui
  const g = o.geometry, p = g.attributes.position, ix = g.index, axes = SANS_ECROU.map((i) => axeEcrou(i, 0)), pris = [], reste = [];
  for (let t = 0; t < (ix || p).count; t += 3) {
    const v = [0, 1, 2].map((k) => (ix ? ix.getX(t + k) : t + k));
    const r = (a) => Math.max(...v.map((k) => Math.hypot(p.getX(k) - a.x, p.getY(k) - a.y)));
    (axes.some((a) => r(a) > 0.01 && r(a) < 0.03) ? pris : reste).push(...v);
  }
  const partie = (l) => { const c = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) c.setAttribute(k, g.attributes[k]); c.setIndex(l); c.computeBoundingBox(); c.computeBoundingSphere(); return c; };
  const ecrous = new THREE.Mesh(partie(pris), o.material);
  ecrous.name = 'écrous qui peuvent manquer';
  ecrous.geometry.setDrawRange(0, pris.length);   // plage donnée : la fusion laisse cette pièce à part
  o.geometry = partie(reste);
  o.parent.add(ecrous);
  return ecrous;
}

// Câble de 600 V : un tour du dessus de l'enrouleur (P416, repère 2 : tours de 34 cm de rayon, câble de 42 mm), vu
// au-dessus de la porte droite du capot. Gaine ouverte : l'isolant clair, puis le cuivre.
const TOUR = { x: REEL.x - REEL.w / 2 + 0.03 + 2 * 0.05, r: 0.34, angle: 0.6 };
const surTour = (r) => new THREE.Vector3(TOUR.x, REEL.y + Math.cos(TOUR.angle) * r, Math.sin(TOUR.angle) * r);

// Extincteur portatif (P278, repère 18) : cadran de son manomètre, face vers -z. Angle de l'aiguille : 0 en haut,
// négatif vers la gauche de qui regarde (rouge : à recharger).
const CADRAN = { ou: new THREE.Vector3(-0.505, 1.86, -0.6075), r: 0.0122 };
const AIGUILLE = { vert: 0, rouge: -1.3 };

// Flaque d'huile : au sol sous le bord gauche du réservoir (P326), dégagé jusqu'à la paroi.
const FLAQUE = { x: 0.12, z: -0.72, rx: 0.46, rz: 0.34 };

/** Fiche d'un point, réponse donnée. */
export const VERDICT = {
  juste: { fr: 'Bien vu.', en: 'Correct.' }, faux: { fr: 'Ce n’est pas ça.', en: 'Not quite.' }, suite: { fr: 'Continuer', en: 'Continue' },
};

/** Endroits à voir pour juger de chaque point (repère machine) : check-guide-du.mjs vérifie que rien ne les cache. */
export const A_VOIR = {
  huile: [-0.6, 0, 0.6].map((k) => new THREE.Vector3(FLAQUE.x + FLAQUE.rx * k, 0.03, FLAQUE.z)),
  pneus: Array.from({ length: ROUE.n }, (_, i) => axeEcrou(i, ROUE.bout + 0.002).add(new THREE.Vector3(AXLE.front, AXLE.y, WHEEL.z))),
  cable: [surTour(TOUR.r + 0.026)],
  extincteur: [CADRAN.ou.clone().setZ(CADRAN.ou.z - 0.002)],
};

/** Arc de cadran entre deux angles (0 en haut, positif vers la droite de qui regarde). */
function secteur(r0, r1, a0, a1, couleur, z) {
  const g = new THREE.RingGeometry(r0, r1, 24, 1, Math.PI / 2 - a1, a1 - a0);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: couleur, ...DEVANT })).translateZ(z);
}

/**
 * Objets de l'inspection, posés sur la machine. racine : racine du modèle ; ecrous : detacherEcrous() ; hSol(x, z) :
 * hauteur du sol. poser(defauts) : état du lancement, ensemble des points en défaut.
 */
export function creerDefauts({ racine, ecrous, scene, hSol }) {
  // goujons des écrous qui peuvent manquer : le modèle n'en dessine que le bout, devant l'écrou
  const goujon = new THREE.CylinderGeometry(ROUE.goujon, ROUE.goujon, ROUE.haut - ROUE.fond, 8).rotateX(Math.PI / 2);
  const goujons = (ecrous ? SANS_ECROU : []).map((i) => {
    const m = new THREE.Mesh(goujon, ecrous.material);
    m.position.copy(axeEcrou(i, (ROUE.haut + ROUE.fond) / 2)); m.receiveShadow = true;
    ecrous.parent.add(m);
    return m;
  });

  // gaine ouverte : isolant clair, puis cuivre au milieu, à fleur de la gaine (câble de 21 mm de rayon)
  const coupe = new THREE.Group();
  coupe.name = 'gaine ouverte';
  const arc = (tube, saillie, a, m) => new THREE.Mesh(new THREE.TorusGeometry(TOUR.r + 0.021 + saillie - tube, tube, 14, 24, a).rotateZ(-a / 2), new THREE.MeshStandardMaterial(m));
  coupe.add(arc(0.019, 0.001, 0.25, { color: 0xcfc8b4, roughness: 0.75 }), arc(0.0165, 0.0016, 0.15, { color: 0xc8703f, roughness: 0.35, metalness: 0.6 }));
  // tore dans le plan (y, z), milieu de l'arc à l'angle voulu depuis le haut
  coupe.position.set(TOUR.x, REEL.y, 0);
  coupe.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, Math.cos(TOUR.angle), Math.sin(TOUR.angle)), new THREE.Vector3(0, -Math.sin(TOUR.angle), Math.cos(TOUR.angle)), X));
  racine.add(coupe);

  // cadran : fond blanc, rouge à gauche, vert en haut, aiguille
  const cadran = new THREE.Group();
  cadran.name = 'cadran de l’extincteur';
  const fond = new THREE.Mesh(new THREE.CircleGeometry(CADRAN.r, 32), new THREE.MeshBasicMaterial({ color: 0xf2f2ee, ...DEVANT }));
  const aiguille = new THREE.Group();
  const brin = new THREE.Mesh(new THREE.PlaneGeometry(0.0013, CADRAN.r * 0.86), new THREE.MeshBasicMaterial({ color: 0x161616, ...DEVANT }));
  brin.position.set(0, CADRAN.r * 0.36, 0.0009);
  aiguille.add(brin, new THREE.Mesh(new THREE.CircleGeometry(0.0016, 16), brin.material).translateZ(0.001));
  cadran.add(fond, secteur(CADRAN.r * 0.5, CADRAN.r * 0.94, -2.1, -0.5, 0xc62828, 0.0003), secteur(CADRAN.r * 0.5, CADRAN.r * 0.94, -0.5, 0.5, 0x2e9e3f, 0.0003), aiguille);
  cadran.position.copy(CADRAN.ou);
  cadran.rotation.y = Math.PI;   // face vers -z
  racine.add(cadran);

  // flaque : contour irrégulier, chaque sommet à la hauteur du sol
  const N = 40, bord = (k) => 1 + 0.16 * Math.sin(3 * k + 0.7) + 0.1 * Math.sin(5 * k + 2.1) + 0.05 * Math.sin(9 * k);
  const gFlaque = new THREE.CircleGeometry(1, N);
  const forme = Array.from({ length: N + 2 }, (_, i) => { const p = gFlaque.attributes.position, r = i ? bord(Math.atan2(p.getY(i), p.getX(i))) : 0; return [p.getX(i) * r * FLAQUE.rx, -p.getY(i) * r * FLAQUE.rz]; });
  const flaque = new THREE.Mesh(gFlaque, new THREE.MeshStandardMaterial({ color: 0x1c1206, roughness: 0.08, metalness: 0, ...DEVANT }));
  flaque.name = 'flaque d’huile'; flaque.receiveShadow = true; flaque.frustumCulled = false;
  flaque.matrixAutoUpdate = false;
  scene.add(flaque);

  const v = new THREE.Vector3();
  function poser(defauts = new Set()) {
    if (ecrous) ecrous.visible = !defauts.has('pneus');
    coupe.visible = defauts.has('cable');
    aiguille.rotation.z = -(defauts.has('extincteur') ? AIGUILLE.rouge : AIGUILLE.vert);
    flaque.visible = defauts.has('huile');
    if (flaque.visible) {
      const p = gFlaque.attributes.position;
      racine.updateMatrixWorld(true);
      for (let i = 0; i < forme.length; i++) {
        v.set(FLAQUE.x + forme[i][0], 0, FLAQUE.z + forme[i][1]).applyMatrix4(racine.matrixWorld);
        p.setXYZ(i, v.x, hSol(v.x, v.z) + 0.004, v.z);
      }
      p.needsUpdate = true;
      gFlaque.computeVertexNormals();
    }
  }
  poser();
  return { poser, objets: { ecrous, goujons, coupe, cadran, aiguille, flaque } };
}
