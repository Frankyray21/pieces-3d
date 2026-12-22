// Feux de la machine, d'après le manuel : feux de travail à utilisation intensive, utilisés pendant le perçage
// (p. 101, rep. 8 : optiques P194 à l'avant de la glissière) ; feu arrière rouge et feu de recul à DEL blanc, allumé
// en marche arrière (p. 110, rep. 5 et 6) ; stroboscope de déplacement orange (p. 113, rep. 4), allumé seulement
// pendant que la machine se déplace (p. 30 : « le témoin orange clignote lorsque la machine se déplace ») ; voyants DEL
// des panneaux. Le stroboscope reste allumé fixe pendant le déplacement (pas d'animation en boucle) : le clignotement
// attend l'accord du formateur. L'arrêt d'urgence ne les éteint pas : il
// coupe l'alimentation des pièces mobiles, « les feux et les indicateurs restent allumés » (p. 132, rep. 8 à 10). Chaque classe d'optiques reçoit son propre
// matériau avant la fusion (fusion.js fond par matériau) : les classes s'allument donc séparément, et rien n'est
// allumé machine arrêtée. Les deux feux de travail éclairent par un projecteur posé à leur optique, dirigé vers le
// pied du mât ; il suit le châssis avant (il est accroché à l'optique). Le nombre de lumières ne change jamais
// pendant la session (un feu éteint garde sa lumière, à intensité nulle) : aucun programme n'est recompilé.
import * as THREE from 'three';

// (à 1,8 m du collet, 60 à 1,4 brûlaient le sol de blanc : ni gravier ni boue. Moins fort, et moins vite éteint : de
// près le sol garde ses gris, au loin l'éclairage change peu.)
const PROJECTEUR = { couleur: 0xfff4e0, intensite: 8, portee: 22, angle: 0.75, penombre: 0.55, decroissance: 0.75 };

/** Corps du rig d'un objet (étiquette body du plus proche parent qui en a une), ou null. */
function corpsDe(o, racine) {
  for (let a = o; a && a !== racine; a = a.parent) if (a.userData.body !== undefined) return a.userData.body;
  return null;
}

/**
 * Optiques (matériaux lamp, lampRed, lampAmber) classées par feu, chacune avec le clone de matériau de sa classe.
 * À appeler machine posée à l'origine, avant la fusion. Renvoie { classes: { travail, recul, arriere, deplacement,
 * voyants }, materiaux }. Le stroboscope de déplacement est le globe orange (beacon, lights.js) : seule optique
 * lampAmber de plus de 5 cm, les autres sont les voyants DEL des panneaux. L'assemblage P010 n'en porte pas encore
 * (le stroboscope du module d'air, p. 113, rep. 4, reste à modéliser) : la classe est alors vide.
 */
export function classerOptiques(racine) {
  racine.updateMatrixWorld(true);
  const classes = { travail: [], recul: [], arriere: [], deplacement: [], voyants: [] };
  const taille = new THREE.Vector3();
  const clones = new Map();
  const b = new THREE.Box3();
  racine.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || !/^lamp/.test(o.material?.name || '')) return;
    const nom = o.material.name, c = b.setFromObject(o).getCenter(new THREE.Vector3());
    const classe = nom === 'lampRed' ? 'arriere'
      : nom === 'lamp' && corpsDe(o, racine) === 'front' ? 'travail'
        : nom === 'lamp' && c.x < -4 ? 'recul'
          : nom === 'lampAmber' && corpsDe(o, racine) !== 'front' && b.getSize(taille).x > 0.05 ? 'deplacement' : 'voyants';
    const cle = `${classe}|${o.material.uuid}`;
    if (!clones.has(cle)) {
      const base = o.material, m = base.clone();
      m.name = base.name;
      m.onBeforeCompile = base.onBeforeCompile;
      m.customProgramCacheKey = base.customProgramCacheKey;
      m.userData.feu = classe;
      m.userData.allume = base.emissiveIntensity;
      m.emissiveIntensity = 0;
      clones.set(cle, m);
    }
    o.material = clones.get(cle);
    if (o.userData.baseMaterial) o.userData.baseMaterial = o.material;
    classes[classe].push(o);
  });
  return { classes, materiaux: [...clones.values()] };
}

/**
 * Feux : projecteurs des feux de travail (accrochés à leurs optiques, dirigés vers vise, point du repère de la
 * racine) et allumage progressif de chaque classe. maj(dt, état) renvoie vrai quand un feu a changé (image à refaire).
 */
export function creerFeux({ racine, optiques, vise }) {
  racine.updateMatrixWorld(true);
  const lumieres = [];
  const b = new THREE.Box3();
  for (const o of optiques.classes.travail) {
    // centre de l'optique à la pose actuelle (la fusion lui a laissé sa boîte englobante)
    const centre = b.setFromObject(o).getCenter(new THREE.Vector3());
    const P = PROJECTEUR;
    const l = new THREE.SpotLight(P.couleur, 0, P.portee, P.angle, P.penombre, P.decroissance);
    const cible = new THREE.Object3D();
    const parent = o.parent;
    l.position.copy(parent.worldToLocal(centre));
    cible.position.copy(parent.worldToLocal(racine.localToWorld(vise.clone())));
    parent.add(l, cible);
    l.target = cible;
    l.name = 'feu de travail';
    lumieres.push(l);
  }
  const etat = { travail: false, recul: false, arriere: false, deplacement: false, voyants: false };
  /** Rapproche v de cible (lissage exponentiel), exactement atteinte en dessous de tol. */
  const vers = (v, cible, k, tol) => (Math.abs(cible - v) < tol ? cible : v + (cible - v) * k);
  return {
    lumieres,
    /** Allumage : travail = power && eclairage (l'arrêt d'urgence ne l'éteint pas, p. 132) ; recul = power && marche
     *  arrière ; déplacement = power && la machine se déplace (avant ou arrière) ; arrière et voyants = power. */
    maj(dt, { power, eclairage, mouvement }) {
      etat.travail = !!(power && eclairage);
      etat.recul = !!(power && mouvement < -0.01);
      etat.deplacement = !!(power && Math.abs(mouvement) > 0.01);
      etat.arriere = !!power;
      etat.voyants = !!power;
      const k = Math.min(1, dt * 8);
      let change = false;
      for (const m of optiques.materiaux) {
        const v = vers(m.emissiveIntensity, etat[m.userData.feu] ? m.userData.allume : 0, k, 0.005);
        if (v !== m.emissiveIntensity) { m.emissiveIntensity = v; change = true; }
      }
      for (const l of lumieres) {
        const v = vers(l.intensity, etat.travail ? PROJECTEUR.intensite : 0, k, 0.05);
        if (v !== l.intensity) { l.intensity = v; change = true; }
      }
      return change;
    },
  };
}
