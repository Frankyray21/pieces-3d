// Châssis complet (P186) : porteur sur chenilles (P328) et équipements montés, placés d'après les deux vues des
// pages 186 et 188, celles du surpresseur (276), du diesel (244), des capots (232) et du porteur (328, 330).
// Les grands ensembles sont ceux de leurs fiches (api.sub), préparés par parts/_ensemble.js ; les petits organes
// restent en formes simplifiées.
// Repère machine : X vers l'avant (côté avance), Y vers le haut, +Z à DROITE en regardant vers l'avant (X × Y).
// Sur les vues du manuel, l'enrouleur de câble et l'armoire électrique sont à gauche (−Z), le groupe de pompage, le
// réservoir de graisse et les filtres d'air à droite (+Z). Pont du porteur à y = 0.69.
// Le manuel ne cote pas le châssis : cotes prises sur la vue de côté et la vue de dessus de la page 330.
//
// Le mât se couche vers l'arrière pour le déplacement (basculement de 90°,
// P170) : la glissière occupe alors le dessus du pont de x = 0.88 à 1.90 sur
// toute la largeur entre les chenilles (dessous à y = 1.05), l'actionneur et
// la plaque de liaison le milieu jusqu'à x = 0.50, le mât repose sur l'appui
// 18 du porteur ; les vérins de basculement passent à z = ±0.29. Les petits
// organes de l'avant sont donc rangés bas sous la glissière couchée. Les
// étiquettes (P014, P020) suivent AVANT.
import { pourEnsemble, tasser } from './parts/_ensemble.js';
import { CACHEES } from './parts/_cachees.js';
import { LR } from './parts/_moteur_surpresseur.js';

const DECK = 0.69;

/** Implantation des équipements que les étiquettes repèrent (repère machine). */
export const AVANT = {
  armoire: [0.0, DECK + 0.5, -0.7], // armoire principale 18 (0.6 × 0.9 × 0.2), sur le bord gauche du pont
  porte: -0.108, // face de la porte de l'armoire (z de l'armoire − 0.108), vers l'extérieur
  panneau: [0.2, DECK + 0.62, 0.77], // panneau de manomètres 13, sur le poteau droit de l'appui de mât (face +Z)
  // bancs en travers : sections le long de Z (X du banc → +Z), chapeaux de tiroir vers l'arrière (−X)
  banc2: [0.71, 0.99, -0.38], // mise en place, 8 sections, sur le support 6 du porteur (à gauche)
  banc3: [0.71, 0.99, 0.26], // forage, 6 sections, sur le support 5 (à droite)
  banc1: [1.44, 0.96, 0.48], // forage, 1 section, sur le support 3 (sections le long de X)
  reservoir: [1.6, 0.48, 0], // réservoir d'air 32, Ø 14 po, axe Z, dans le ventre de la poutre
  pompe: [0.9, DECK + 0.12, -0.61], // pompe à eau 29, à gauche sur le pont (page 186), moteur vers l'extérieur
  brideAir: [1.66, 1.028, 0.404], // bride de la tuyauterie d'air 27 (vers +Z), où se branche le boyau 46 de l'avance
  purge: [1.33, DECK + 0.05, 0.15], // purge manuelle 23
  enrouleurLance: [-0.42, 1.372, 0.6], // enrouleur de lance de lavage 21 (semelle)
  groupe: [-1.08, 1.12, 0.715], // groupe de pompage 9 : axe du moteur, face d'accouplement
  diesel: [-0.3, 0.67, 0], // moteur 22 : origine du repère moteur (face du carter de volant)
  surpresseur: [0.46, DECK + 0.24, 0.32], // surpresseur 25 : vilebrequin, au droit du cylindre central
  moteur: [0.515, DECK, -0.38], // moteur 75 HP 31 : milieu du socle
  vanneAir: [-1.3, 1.87, 0.47], // vanne 3 voies de l'admission d'air (25)
};

/** Mâle -32 posé sur la bride d'air 27 (axe +Y, face de la bride à y = 0, épaulement à y = MALE_BRIDE) : contre-bride serrée par les demi-brides 21. */
export const MALE_BRIDE = 0.046;
const maleBride = ({ S }) => S.group(
  S.plate(0.1, 0.1, 0.016, 'steel', { pos: [0, 0.008, 0], holes: [[0, 0, 0.026]] }),
  S.nut(0.0699, 0.026, 'zinc', { pos: [0, 0.029, 0] }),
  S.cyl(0.0305, 0.03, 'zinc', { pos: [0, 0.057, 0], seg: 20 }),
);

export function P186(api) {
  const { box, cyl, ring, tube, lathe, fitting, gauge, enclosure, valveBank, bolt, boltSet, merged, at, group } = api.S;
  const { THREE } = api;
  const P = (ref, obj, e) => api.part(ref, obj, e);
  const UP = (dx = 0, dz = 0, h = 0.9) => [dx, h, dz];
  const PI = Math.PI, R90 = PI / 2;
  // Sous-assemblage détaillé : facettes q, pièces cachées retirées (_cachees.js), maillages fondus.
  // Détails de moins de 3,5 mm tassés (filets, chanfreins de vis). sans : pièces retirées en plus, chemins ou fonction.
  const q0 = api.S.setQuality(1);
  api.S.setQuality(q0); // facettes demandées par la page (téléphone, simulateur)
  const detail = (id, q, opts = {}, sans = null) => {
    const cachees = new Set([...(CACHEES[id] ?? []), ...(Array.isArray(sans) ? sans : [])]);
    const retirer = typeof sans === 'function' ? (k, p) => cachees.has(k) || sans(k, p) : cachees;
    return tasser(THREE, pourEnsemble(THREE, api.sub(id, { quality: q * q0, ...opts }), retirer), 0.0035);
  };
  const base = (obj, X, Y, Z, pos) => {
    obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...X), new THREE.Vector3(...Y), new THREE.Vector3(...Z)));
    obj.position.set(...pos);
    return obj;
  };

  // 30 — porteur sur chenilles (P328)
  P('30', detail('P328', 0.5), [0, 0, 0]);

  // Arrière droit : 9 groupe de pompage (60 HP, vertical sur la tôle 21 du porteur, pompes en bas), 10 adaptateurs
  // d'aspiration, 24 adaptateurs de pression, posés sur les pompes.
  const pose9 = (o) => base(o, [0, -1, 0], [0, 0, 1], [-1, 0, 0], AVANT.groupe);
  P('9', pose9(detail('P208', 0.5)), UP(0, 0.4, 1.1));
  // (seuls les adaptateurs des orifices de pompe : les autres sont au bout de flexibles hors liste)
  const pres = (o) => { const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); return c.x > 0.35 && c.x < 0.76 && c.z > -0.32; };
  P('10', pose9(detail('P212', 0.4, {}, (k, p) => !pres(p))), UP(-0.35, 0.3, 0.6));
  P('24', pose9(detail('P272', 0.4)), UP(0.3, 0.3, 0.6));
  // 11 — banc de translation, sous la garde des vannes du réservoir hydraulique, leviers vers la plateforme
  P('11', at(valveBank(7, { sw: 0.045, h: 0.14, d: 0.12 }), [-1.5, 1.25, 0], [0, -R90, 0]), UP(0, 0.15, 1.0));

  // Centre : 22 moteur diesel Deutz (soufflante et refroidisseur vers l'arrière), réservoir de gazole sous le pont,
  // batteries et sectionneur à gauche de la plateforme (page 244).
  {
    const [ox, oy, oz] = AVANT.diesel, L = (x, y, z) => [ox - x, y - oy, oz - z];
    P('22', at(detail('P242', 0.4, { chassis: { t7: L(0.52, 0.17, 0), bg: { pos: L(-1.72, 0.3, -0.62), rot: [0, 0, 0] } } }, ['7>1', '7>2', '7>8', '7>9', '12']),
      AVANT.diesel, [0, PI, 0]), UP(0, 0, 1.4));
  }
  // 25 — surpresseur, vilebrequin selon X, carter de courroies derrière lui (vers le moteur diesel), admission
  // d'air de mine : filtres à l'angle arrière droit, vanne, flexible jusqu'au collecteur.
  {
    const [cx, cy, cz] = AVANT.surpresseur, [vx, vy, vz] = AVANT.vanneAir;
    P('25', at(detail('P274', 0.35, { chassis: { pos14: [cx - vx, vy - cy, cz - vz], ry14: PI + 0.3 } }, ['11']),
      AVANT.surpresseur, [0, PI, 0]), UP(0, 0.45, 1.25));
  }
  // 31 — moteur 75 HP du surpresseur, poulie dans le carter de courroies ; 32 — réservoir d'air en travers dans le
  // ventre de la poutre (vues des pages 186 et 392)
  // (courroies tendues jusqu'à la poulie du surpresseur, dans le carter)
  P('31', at(detail('P390', 0.5, { poulie: { y: AVANT.surpresseur[1] - AVANT.moteur[1], z: AVANT.moteur[2] - AVANT.surpresseur[2], r: LR.sheaveR - 0.008, dx: 0.036 } }), AVANT.moteur, [0, PI, 0]), UP(0.3, -0.35, 1.0));
  P('32', at(detail('P392', 0.5, {}, ['3', '7', '11']), [AVANT.reservoir[0], AVANT.reservoir[1] - 0.19, 0], [0, R90, 0]), UP(0.6, 0, 0.2));

  // 16 refroidisseur d'huile, 15 refroidisseur final, 14 té de distribution, 21 enrouleur de lance de lavage
  P('16', at(detail('P224', 0.4), [-0.02, DECK, 0.64]), UP(0, 0.45, 0.6));
  P('15', at(detail('P222', 0.35, {}, ['6']), [1.14, DECK + 0.155, 0.6], [0, 0, 0]), UP(0, 0.45, 0.8));
  P('14', group(
    tube([[0.98, DECK + 0.1, 0.12], [1.18, DECK + 0.1, 0.12]], 0.04, 'steel', { sharp: true, seg: 2 }),
    tube([[1.08, DECK + 0.1, 0.12], [1.08, DECK + 0.26, 0.12]], 0.04, 'steel', { sharp: true, seg: 2 }),
  ), UP(0, 0.35, 0.5));
  P('21', at(detail('P238', 0.35, {}, ['6']), AVANT.enrouleurLance), UP(0, 0.3, 1.1));

  // Côté gauche (−Z) : 6 enrouleur de câble, bras pivotant vers l'avant ; 13 panneau de manomètres ; 18 armoires
  P('6', at(detail('P198', 0.6), [-1.52, 0.47, -0.493], [0, PI, 0]), [0, 0.3, -0.6]);
  P('13', group(
    at(box(0.32, 0.26, 0.04, 'grey', { r: 0.006 }), [0, 0, 0]),
    ...[-0.09, 0, 0.09].map((x) => at(gauge(0.035, { axis: 'z' }), [x, 0.04, 0.03])),
  ).translateX(AVANT.panneau[0]).translateY(AVANT.panneau[1]).translateZ(AVANT.panneau[2]), [0, 0.2, 0.5]);
  // 18 — capots (pages 232 et 234) sur leurs armoires : armoire principale au bord du pont, armoire de puissance
  // entre le réservoir hydraulique et la plateforme, deux coffrets de part et d'autre de la garde des vannes.
  {
    const t = 0.012;
    const capot = (w, h, d, [x, y, z]) => box(w, h, d, 'grey', { r: t, pos: [x, y, z] });
    P('18', group(
      at(enclosure(0.6, 0.9, 0.2, 'grey'), AVANT.armoire, [0, PI, 0]),
      // dessus de l'armoire (capot 4) débordant de 1 cm
      capot(0.62, 0.014, 0.23, [AVANT.armoire[0], AVANT.armoire[1] + 0.457, AVANT.armoire[2]]),
      capot(0.2, 0.68, 0.74, [-1.545, 0.72, 0]), // armoire de puissance (capot 5)
      capot(0.2, 0.32, 0.18, [-1.52, 1.34, -0.345]), // coffret de commande du moteur (7)
      capot(0.2, 0.32, 0.18, [-1.52, 1.34, 0.345]), // coffret de translation (6)
    ), UP(0, -0.45, 1.0));
  }

  // Avant : 2 banc de mise en place (8 sections), 3 banc de forage (6), 1 banc de forage (1),
  // 4 vanne auxiliaire du bras de tige, 7 bloc de vannes d'avance, 19 séquence de retenue.
  // Les bancs 2 et 3 sont en travers derrière la glissière couchée, sur les supports 6 et 5 du
  // porteur ; le banc 1 sur le support 3, dans la fenêtre du châssis de glissière couché. Les
  // petits organes sont posés sur le pont, sous la glissière couchée (y < 1.05), entre les vérins
  // de basculement ou le long des chenilles. Emplacements estimés.
  P('2', at(valveBank(8, { sw: 0.05, h: 0.16, d: 0.12 }), AVANT.banc2, [0, -R90, 0]), UP(0.2, -0.2, 1.0));
  P('3', at(valveBank(6, { sw: 0.05, h: 0.16, d: 0.12 }), AVANT.banc3, [0, -R90, 0]), UP(0, 0.3, 0.75));
  P('1', at(valveBank(1, { sw: 0.06, h: 0.16, d: 0.12 }), AVANT.banc1), UP(0.15, 0.35, 0.8));
  P('4', at(box(0.1, 0.12, 0.1, 'blue', { r: 0.006 }), [1.22, DECK + 0.06, -0.6]), UP(0.4, -0.2, 0.8));
  P('7', group(
    at(box(0.3, 0.12, 0.16, 'steel', { r: 0.008 }), [0, 0, 0]),
    ...[-0.1, 0, 0.1].map((x) => at(fitting(0.02, 0.04, 'steel', { axis: 'z' }), [x, 0, 0.09])),
  ).translateX(0.98).translateY(DECK + 0.06).rotateY(-Math.PI / 2), UP(0, -0.1, 1.1)); // en travers, raccords vers l'arrière
  P('19', at(box(0.1, 0.1, 0.08, 'steel', { r: 0.006 }), [1.37, DECK + 0.05, -0.01]), UP(0.2, -0.1, 1.15));
  // Air et eau à l'avant : 23 purge manuelle, 17 électrovannes d'air, 33 bloc de capteurs,
  // 27 tuyauterie de marche/arrêt d'air, 34 clapet d'injection de graisse, 29 pompe à eau,
  // 28 vanne 3 voies d'eau
  P('23', at(box(0.08, 0.1, 0.08, 'steel', { r: 0.006 }), AVANT.purge), UP(0, 0.1, 1.0));
  P('17', group(
    at(box(0.36, 0.04, 0.12, 'grey'), [0, 0, 0]),
    ...[-0.12, -0.04, 0.04, 0.12].map((x) => at(box(0.05, 0.08, 0.06, 'black'), [x, 0.06, 0])),
  ).translateX(0.6).translateY(DECK + 0.02).translateZ(0.03), UP(0, 0.1, 1.0));
  P('33', group(
    at(box(0.3, 0.06, 0.08, 'steel'), [0, 0, 0]),
    ...[-0.1, 0, 0.1].map((x) => at(cyl(0.012, 0.06, 'steel'), [x, 0.06, 0])),
  ).translateX(1.45).translateY(DECK + 0.03).translateZ(-0.13), UP(0.2, 0.1, 1.0));
  // 27 — fiche P322, en travers au-dessus du réservoir : la vanne et son vérin à gauche, la bride à droite. Sur la bride,
  // le mâle -32 du boyau 46. Son flexible 9 (vers le coude 7 du réservoir) et ceux des fiches P222 (6) et P392 (3) ne
  // sont pas dessinés ici : la page 186 ne montre pas leur parcours.
  P('27', group(
    at(detail('P322', 0.5, {}, ['9']), AVANT.brideAir, [0, -R90, 0]),
    at(maleBride(api), AVANT.brideAir, [R90, 0, 0]),
  ), UP(0.35, 0.3, 0.6));
  P('34', at(box(0.08, 0.06, 0.06, 'steel', { r: 0.006 }), [1.385, DECK + 0.03, 0.735]), UP(0.4, 0.2, 0.6));
  P('29', group(
    at(cyl(0.08, 0.2, 'blue', { axis: 'x' }), [0, 0, 0]),
    at(cyl(0.09, 0.08, 'darkSteel', { axis: 'x' }), [0.15, 0, 0]),
    at(box(0.3, 0.03, 0.18, 'grey'), [0.05, -0.1, 0]),
  ).translateX(AVANT.pompe[0]).translateY(AVANT.pompe[1]).translateZ(AVANT.pompe[2]).rotateY(R90), UP(0.2, -0.25, 0.7));
  P('28', group(
    at(box(0.08, 0.08, 0.08, 'brass'), [0, 0, 0]),
    at(cyl(0.008, 0.08, 'steel'), [0, 0.07, 0]),
    at(box(0.12, 0.012, 0.02, 'red'), [0.05, 0.11, 0]),
  ).translateX(1.4).translateY(DECK + 0.04).translateZ(-0.68), UP(0.45, -0.2, 0.6));

  // Arrière : 12 injecteur (sous les filtres, contre le montant droit de la plateforme), 26 graissage manuel (pompe
  // au bout gauche de la marche, enrouleur derrière le stabilisateur), 5 attelage, 8 support de transformateur,
  // 20 porte-fiche de l'enrouleur de câble
  P('12', at(detail('P218', 0.35), [-1.78, 1.12, 0.52]), UP(-0.3, 0.2, 0.9));
  P('26', at(detail('P318', 0.4), [-2.11, 0.32, -0.69], [0, PI, 0]), [-0.4, 0, -0.5]);
  // 5 — chape d'attelage : platine boulonnée au bord arrière de la marche, deux oreilles, broche
  P('5', group(
    merged([
      box(0.024, 0.13, 0.3, 'grey', { r: 0.004, pos: [-2.112, 0.33, 0] }),
      ...[-0.032, 0.032].map((y) => at(cyl(0.05, 0.02, 'grey', { seg: 24 }), [-2.2, 0.33 + y, 0])),
      ...[-0.032, 0.032].map((y) => box(0.08, 0.02, 0.1, 'grey', { pos: [-2.16, 0.33 + y, 0] })),
    ], 'grey'),
    at(cyl(0.017, 0.14, 'steel', { seg: 16 }), [-2.2, 0.335, 0]),
    boltSet([-0.12, 0.12].flatMap((z) => [-0.04, 0.04].map((y) => [-2.124, 0.33 + y, z])), 0.0127, 0.03, 'zinc', { axis: '-x' }),
  ), [-0.5, 0, 0]);
  // 8 — support de transformateur : équerre en tôle pliée à deux goussets, sur la marche
  P('8', merged([
    box(0.26, 0.008, 0.24, 'grey', { pos: [-1.84, 0.62, -0.36] }),
    box(0.008, 0.2, 0.24, 'grey', { pos: [-1.714, 0.52, -0.36] }),
    ...[-0.475, -0.245].map((z) => box(0.24, 0.06, 0.006, 'grey', { pos: [-1.836, 0.588, z] })),
  ], 'grey'), [-0.5, 0.4, -0.3]);
  // 20 — porte-fiche : prise Ø 4 po à collerette sur équerre, au montant gauche de la plateforme
  P('20', group(
    box(0.12, 0.16, 0.008, 'grey', { r: 0.004, pos: [-2.06, 1.28, -0.49] }),
    lathe([[0.03, 0], [0.066, 0], [0.066, 0.012], [0.052, 0.014], [0.052, 0.1], [0.044, 0.1], [0.044, 0.02], [0.03, 0.02]], 'castAlu', { axis: '-z', seg: 28, pos: [-2.06, 1.28, -0.494] }),
    boltSet([[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]].map(([x, y]) => [-2.06 + x * 0.9, 1.28 + y * 0.9, -0.506]), 0.008, 0.02, 'zinc', { axis: '-z' }),
  ), [-0.45, 0.3, -0.3]);
  void ring; void bolt;
  return { view: { dir: [0.95, 0.85, 1.15] } };
}
