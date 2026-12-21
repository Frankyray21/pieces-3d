// F001 — Foreuse BTI LP12 MRI 4845 en position de forage, d'après les trois photos de la machine au front
// (vue propre à l'unité, sans page du manuel). Même machine que P001 (mêmes lignes, mêmes sous-ensembles) ; la pose
// s'obtient en faisant jouer les articulations du bras GA035 (forage.js : POSE_FORAGE et chaîne des matrices).
// Ligne 14 (hors manuel) : tige de forage en place. Ligne 15 : pine d'ancrage (patte de stiff SA616 retournée, dans
// la fente du bas de la plaque d'ancrage).
import P001 from './P001.js';
import { MAST, TABLE_X } from './P014.js';
import { chaine, repereMat, POSE_FORAGE, TIGE } from '../forage.js';
import { boyauxTeteForage } from '../cassette/boyaux-forage.js';
import { ROUGE_4845 } from '../etat.js';
import { mat, withFinish } from '../../../viewer/materials.js';

// Couleurs et état de la machine au front (photos tete-de-forage et vue-ensemble), propres à cette vue : clones des
// matières de la bibliothèque, posés sur les seuls maillages de F001 ; les matières communes et la vue de transport ne
// changent pas.
//  - Mandrin Boyles 12HH (P022) : rouge sur les photos (le tambour à couronne de boulons entre le serre-tiges noir et
//    le boîtier de rotation), noir dans le modèle relevé à l'atelier : ses pièces noires reçoivent le rouge.
//  - Kit de plaque d'ancrage (P014 ligne 3) : acier brut rouillé, brun gris, sur les deux photos (rouge en transport).
//  - Tige NQ (ligne 14) : tige usée, brun rouille (photo de la tête : reflet clair sur le dessus).
//  - Pattes de stiff SA616 (P004 ligne 11) : tubes d'acier brut rouillés, sans collier rouge (vue d'ensemble : patte
//    arrière, brun gris) ; goupilles zinguées gardées.
//  - Pine d'ancrage (ligne 15) : même acier, plus sombre et plus lisse (elle luit sur la photo de la tête).
//  - Pieds GA063 (P004 ligne 12) : même acier, rouille plus orangée (pied de la patte arrière).
//  - Serre-tiges (P023) : noir sur les photos, comme dans le modèle : inchangé (la poussière le ternit).
const MATIERES = {
  mandrin: () => { const m = ROUGE_4845.clone(); m.name = 'rouge-4845-mandrin'; return m; },
  plaque: () => rouille('acier-4845-plaque', 0x60574d, { rust: 0.16, rs: 6, rz: 0.8, re: 0.3, rh: 0.9, rc: 0.25 }),
  tige: () => rouille('acier-4845-tige', 0x6d604f, { rust: 0.08, rs: 6, rz: 0.8, re: 0.2, rh: 0.9, rc: 0.2 }, 0.5, 0.45),
  patte: () => rouille('acier-4845-patte', 0x5c4f44, { rust: 0.14, rs: 7, rz: 0.8, re: 0.3, rh: 0.9, rc: 0.25 }),
  pine: () => rouille('acier-4845-pine', 0x4a3e33, { rust: 0.07, rs: 7, rz: 0.8, re: 0.2, rh: 0.9, rc: 0.2 }, 0.55, 0.38),
  pied: () => rouille('acier-4845-pied', 0x6a4430, { rust: 0.45, rs: 9, rz: 0.5, re: 0.4, rh: 0.8, rc: 0.6 }),
};
const CACHE = new Map();
const matiere = (cle) => { if (!CACHE.has(cle)) CACHE.set(cle, MATIERES[cle]()); return CACHE.get(cle); };
/** Acier brut rouillé : clone de l'acier bruni, terni et mat, taches de rouille (finition paintRust). */
function rouille(nom, couleur, reglages, metal = 0.35, rugo = 0.72) {
  const m = mat('darkSteel').clone();
  m.name = nom;
  m.color.setHex(couleur);
  m.metalness = metal;
  m.roughness = rugo;
  return withFinish(m, 'paintRust', { tint: 0.18, rough: 0.24, ...reglages });
}
// Ce qui change de matière : par sous-ensemble (repère dans sa liste), quelles matières d'origine.
const REGLES = [
  { asm: 'P022', noms: ['black'], cle: 'mandrin' },
  { dans: 'P014', ligne: '3', cle: 'plaque' },
  { asm: 'P011', sauf: ['zinc'], cle: 'patte' },
  { dans: 'P004', ligne: '12', cle: 'pied' },
];
// Pine d'ancrage (ligne 15) : acier plus sombre et plus lisse que la plaque (elle luit sur la photo) ; zinc gardé.
const REGLE_PINE = { sauf: ['zinc'], cle: 'pine' };
function repeindre(objets) {
  const poser = (o, regle) => o.traverse((m) => {
    if (!m.isMesh) return;
    const ok = (x) => x && (regle.noms ? regle.noms.includes(x.name) : !(regle.sauf || []).includes(x.name));
    if (Array.isArray(m.material)) m.material = m.material.map((x) => (ok(x) ? matiere(regle.cle) : x));
    else if (ok(m.material)) m.material = matiere(regle.cle);
  });
  const visiter = (o, parent) => {
    const asm = o.userData.assemblyId;
    const regle = o.userData.pine ? REGLE_PINE : REGLES.find((r) => (r.asm && r.asm === asm) || (r.dans && r.dans === parent && o.userData.partRef === r.ligne && !asm));
    if (regle) { poser(o, regle); return; }
    for (const c of o.children) visiter(c, asm || parent);
  };
  for (const o of objets) visiter(o, null);
}

// Saleté du front (photos) : pneus gris de poussière et de boue sur tout leur tour (hauteur d'usure fixe, comme au
// ras du sol).
function salir(objets) {
  for (const o of objets) o.traverse((m) => {
    if (m.isMesh && [].concat(m.material).some((x) => x?.name === 'pneu')) m.userData.hautUsure = 0.09;
  });
}

export default function F001(api) {
  const K = chaine(POSE_FORAGE);
  const RM = repereMat(K);
  const dansMat = (o) => { const g = api.S.group(o); RM.decompose(g.position, g.quaternion, g.scale); return g; };
  // (pièces posées par P001, relevées pour repeindre le mandrin une fois la vue construite)
  const poses = [];
  const apiF = { ...api, part: (...a) => { const o = api.part(...a); poses.push(o); return o; } };
  const vue = P001(apiF, {
    chaine: K,
    // Boyaux vers la tête refaits pour la pose (cassette/boyaux-forage.js).
    boyauxTete: (api) => boyauxTeteForage(api, K),
    ajouts(api) {
      const { S } = api;
      // 14 — tige NQ sur l'axe de la broche : de l'intérieur du boîtier de rotation à travers le mandrin, le
      // serre-tiges et la plaque d'ancrage, jusque dans le trou (bout arrêté là où la photo la voit entrer).
      const x0 = TABLE_X - 0.25, x1 = TIGE.sortie;
      const g = S.group(
        S.at(S.shell(TIGE.r, TIGE.ri, x1 - x0, matiere('tige'), { axis: 'x', seg: 32 }), [(x0 + x1) / 2, MAST.broche, 0]),
      );
      api.part('14', dansMat(g), [0.6, 0, 0]);
      // 15 — pine d'ancrage : patte de stiff SA616 retournée (P011, option pine), de sa pointe, passée dans la fente
      // du bas de la plaque d'ancrage, à son bout appuyé au pied de la paroi (forage.js : PINE).
      const V = (a) => new api.THREE.Vector3(...a);
      const h = V(K.pine.haut), b = V(K.pine.bas);
      const ey = h.clone().sub(b).normalize(), ez = V([0, 0, 1]), ex = ey.clone().cross(ez).normalize();
      const pine = S.group(api.sub('P011', { pine: { nq: K.pine.nq, bq: K.pine.bq, dehors: K.pine.dehors } }));
      new api.THREE.Matrix4().makeBasis(ex, ey, ez).setPosition(h).decompose(pine.position, pine.quaternion, pine.scale);
      pine.userData.pine = true;
      api.part('15', pine, [0.5, -0.3, -0.3]);
    },
    // Vue du côté gauche (côté de la tête de rotation), cadrée sur la machine et la tige.
    view: {
      dir: [0.75, 0.4, -1.0], cadre: { min: [-4.2, 0, -1.8], max: [8.6, 2.5, 1.2] },
      // Usure propre à cette vue (ajoutée à celle de la vue de transport : machine neuve et un peu sale) : sol de
      // référence relevé de 0,45 m, pour que la boue et les éclaboussures montent plus haut sur le bas de la machine
      // (stabilisateurs, pattes, roues, dessous du mât) ; dépôts un peu plus clairs (poussière grise des photos).
      usure: { solY: 0.45, ton: 1.4 },
    },
  });
  repeindre(poses);
  salir(poses);
  return vue;
}
