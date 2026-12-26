// Scénarios de formation de l'opérateur du DU311 (manuel de l'utilisateur DU311 Tier3, fr-FR 7, 2026-08-04).
// Chaque scénario part d'un état de la machine (depart), suit des étapes vérifiées en continu, relève les fautes
// (événements du pilote et du train de tiges, ou veille continue) et donne une note sur 100 : la part des étapes
// faites, moins les fautes. Une faute critique fait échouer.
//
// Les étapes de forage suivent les procédures du manuel geste par geste : amorçage et forage (p. 232 à 234), ajout
// d'une tige (p. 200 à 202), désaccouplement et remontée des tiges (p. 204 à 207). Le contexte c donne l'état du
// train de tiges (c.e = train.etat()), les événements vus (c.vu, c.apres) et les tiges rangées (c.rangees).
//
// Les pages citées sont celles du manuel de l'utilisateur.
import { CHARGE_CONSEILLEE, EAU_LPM_MAX, EAU_LPM_MIN, PRES_CHARGE, RINCAGE, RPM_FORAGE } from './train.js';
import { toutArrete, isolee } from './intervention.js';
import { scenarioFeu } from './feu.js';

const DEG = Math.PI / 180;
const PI_M = 0.3048;

// Inspection avant démarrage (manuel 4.1.2, p. 155 à 158) : points à voir et défauts possibles. voir : le défaut se
// voit sur la machine (inspection-defauts.js) ; la fiche dit quoi regarder et ne nomme le défaut qu'après la réponse.
// Les autres points rapportent ce qu'un essai a donné, sans le juger (« la pompe tourne encore ») : rien que la machine à
// l'écran contredirait (pièce dite absente, usée ou mouillée alors qu'on la voit en place et propre).
export const POINTS_INSPECTION = [
  { id: 'huile', ou: [0.12, 0.6, -0.55], vue: [0.75, 1.4, -2.3], page: 157,
    t: { fr: 'Réservoir d’huile hydraulique', en: 'Hydraulic oil tank' },
    voir: { fr: 'Niveau au hublot : entre les repères MIN et MAX. Regarder le sol, sous le réservoir et les conduites.', en: 'Sight glass level: between MIN and MAX. Look at the floor under the tank and lines.' },
    ok: { fr: 'Le niveau est bon. Aucune flaque ni humidité sous le réservoir et les conduites.', en: 'The level is right. No puddle or moisture under the tank and lines.' },
    ko: { fr: 'Flaque d’huile au sol, sous le réservoir : il y a une fuite.', en: 'Oil puddle on the floor under the tank: there is a leak.' } },
  { id: 'pneus', ou: [1.65, 0.56, 0.9], vue: [1.84, 0.81, 1.52], page: 157,
    t: { fr: 'Pneus, roues et boulons', en: 'Tyres, wheels and bolts' },
    voir: { fr: 'Roue avant droite : regarder le pneu, la jante et les écrous.', en: 'Right front wheel: look at the tyre, the rim and the nuts.' },
    ok: { fr: 'Pneu et jante en bon état. Tous les écrous de roue sont en place.', en: 'Tyre and rim in good shape. All wheel nuts are in place.' },
    ko: { fr: 'Deux écrous manquent à la roue avant droite.', en: 'Two nuts are missing on the right front wheel.' } },
  { id: 'moteur', ou: [-1.9, 1.6, 1.0], vue: [-1.2, 1.8, 2.5], page: 158,
    t: { fr: 'Moteur diesel : huile, liquide de refroidissement, courroies', en: 'Diesel engine: oil, coolant, belts' },
    ok: { fr: 'Sous le capot : jauge d’huile au bon niveau, liquide de refroidissement visible au hublot. Courroie : les bords sont nets.', en: 'Under the hood: oil dipstick at the right level, coolant visible in the sight glass. Belt: the edges are clean.' },
    ko: { fr: 'Sous le capot : jauge d’huile au bon niveau, liquide de refroidissement visible au hublot. Courroie : des fils dépassent sur un bord.', en: 'Under the hood: oil dipstick at the right level, coolant visible in the sight glass. Belt: threads stick out along one edge.' } },
  // critique : conducteur de 600 V à nu
  { id: 'cable', ou: [-3.08, 1.65, 0.18], vue: [-3.14, 2.06, 0.78], page: 156, critique: true,
    t: { fr: 'Enrouleur et câble traînant 600 V', en: 'Cable reel and 600 V trailing cable' },
    voir: { fr: 'Fiche propre et fermée. Regarder la gaine du câble de 600 V, sur l’enrouleur.', en: 'Plug clean and closed. Look at the jacket of the 600 V cable, on the reel.' },
    ok: { fr: 'La gaine du câble est intacte.', en: 'The cable jacket is intact.' },
    ko: { fr: 'La gaine du câble est ouverte : le cuivre est à nu.', en: 'The cable jacket is open: bare copper is showing.' } },
  // critique : dispositif de sécurité (p. 39, § 2.5.2 : en place et en état avant d'utiliser la machine ; p. 40)
  { id: 'extincteur', ou: [-0.505, 1.86, -0.607], vue: [-0.52, 1.9, -0.83], page: 156, critique: true,
    t: { fr: 'Extincteur portatif et système automatique', en: 'Portable extinguisher and automatic system' },
    voir: { fr: 'Actionneur du système automatique : intact. Regarder l’aiguille du manomètre de l’extincteur portatif.', en: 'Automatic system actuator: intact. Look at the needle on the portable extinguisher gauge.' },
    ok: { fr: 'Aiguille au vert : l’extincteur est chargé.', en: 'Needle in the green: the extinguisher is charged.' },
    ko: { fr: 'Aiguille au rouge : l’extincteur n’est plus chargé.', en: 'Needle in the red: the extinguisher is no longer charged.' } },
  // arrêt d'urgence de la cabine (autocollant 24 autour du bouton, decals.js : [cab.x1, frameTop + 0.32, 0.9], face +x ;
  // p. 44-46), vu de devant la cabine ; repère posé 18 cm au-dessus du bouton pour ne pas le cacher
  { id: 'arrets', ou: [-0.15, 1.50, 0.9], vue: [1.4, 1.7, 2.0], page: 156, critique: true,
    t: { fr: 'Arrêts d’urgence et mise à la terre 600 V', en: 'Emergency stops and 600 V ground check' },
    ok: { fr: 'Arrêts d’urgence enfoncés un par un : la pompe s’arrête chaque fois. Contrôle de mise à la terre de 600 V : réussi.', en: 'Emergency stops pressed one by one: the pump stops every time. 600 V ground check: passed.' },
    ko: { fr: 'Arrêts d’urgence enfoncés un par un : avec celui de la cabine, la pompe tourne encore. Contrôle de mise à la terre de 600 V : réussi.', en: 'Emergency stops pressed one by one: with the one on the cab, the pump keeps running. 600 V ground check: passed.' } },
  // critique : garde-fou mal fixé (p. 39, § 2.5.1 : garde-fous en bon état et correctement en place avant chaque utilisation)
  { id: 'avance', part: ['8'], vue: [6.4, 2.4, 2.2], page: 156, critique: true,
    t: { fr: 'Avance, carrousel et tête de rotation', en: 'Feed, carousel and rotation head' },
    ok: { fr: 'Mâchoires du guide-mèche peu usées, pas de fuite à la tête. Caches de protection du joint secoués à la main : ils tiennent.', en: 'Centralizer jaws lightly worn, no leak at the head. Joint guards shaken by hand: they hold.' },
    ko: { fr: 'Mâchoires du guide-mèche peu usées, pas de fuite à la tête. Caches de protection du joint secoués à la main : l’un d’eux bouge.', en: 'Centralizer jaws lightly worn, no leak at the head. Joint guards shaken by hand: one of them moves.' } },
  // critique : l'anti-fouettement est un des dispositifs de protection de la p. 40 ; mal fixé, le flexible peut se
  // désaccoupler et fouetter (p. 154)
  { id: 'air-eau', ou: [-0.2, 0.9, -1.0], vue: [-0.5, 1.4, -2.4], page: 154, critique: true,
    t: { fr: 'Raccords d’air et d’eau, anti-fouettement', en: 'Air and water connections, whip checks' },
    ok: { fr: 'Raccords serrés. Dispositif anti-fouettement du flexible d’air tiré à la main : il tient.', en: 'Fittings tight. Whip check on the air hose pulled by hand: it holds.' },
    ko: { fr: 'Raccords serrés. Dispositif anti-fouettement du flexible d’air tiré à la main : il se détache.', en: 'Fittings tight. Whip check on the air hose pulled by hand: it comes off.' } },
  // câble de sécurité de l'avance (P102, repère 19 ; p. 41 : à tester avant chaque opération de forage) ; repère au
  // centre de l'ensemble (asm : assemblyId du modèle), dispositif de sécurité (p. 40) : critique ; indicateur vert armé,
  // jaune une fois le câble tiré (p. 43)
  { id: 'cable-avance', asm: 'P102', vue: [2.6, 2.9, 2.4], page: 41, critique: true,
    t: { fr: 'Câble de sécurité de l’avance', en: 'Feed safety cable' },
    ok: { fr: 'Câble tiré : l’indicateur passe au jaune, la rotation et l’avance s’arrêtent. Réarmé : il redevient vert.', en: 'Cable pulled: the indicator turns yellow, rotation and feed stop. Re-armed: it turns green again.' },
    ko: { fr: 'Câble tiré : l’indicateur reste vert, la rotation et l’avance continuent.', en: 'Cable pulled: the indicator stays green, rotation and feed keep going.' } },
  // siège de l'opérateur (P290) et sa ceinture de sécurité (p. 156 : poste de conduite, inspecter la ceinture)
  { id: 'ceinture', asm: 'P290', vue: [0.5, 2.0, 2.3], page: 156,
    t: { fr: 'Siège de l’opérateur et ceinture de sécurité', en: 'Operator seat and seat belt' },
    ok: { fr: 'Sangle en bon état. Boucle enclenchée, puis tirée : elle tient.', en: 'Strap in good condition. Buckle latched, then pulled: it holds.' },
    ko: { fr: 'Sangle en bon état. Boucle enclenchée, puis tirée : elle s’ouvre.', en: 'Strap in good condition. Buckle latched, then pulled: it opens.' } },
  // critique : un test de freinage échoué, le porteur ne s'utilise pas (p. 165). La conduite depuis la cabine n'est pas
  // simulée : la fiche rapporte les essais (p. 156 et 164 ; étiquette de la p. 165) et la règle (regle). Repère sur le pupitre
  { id: 'freins', ou: [-0.26, 1.68, 0.12], vue: [-0.5, 2.0, -1.7], page: 165, critique: true,
    t: { fr: 'Freins, direction, alarme de recul', en: 'Brakes, steering, backup alarm' },
    ok: { fr: 'Trois tests de freinage, moteur à 1 800 tr/min : la foreuse n’a pas bougé. La direction répond, l’alarme de recul sonne.', en: 'Three brake tests, engine at 1,800 rpm: the rig did not move. The steering responds, the backup alarm sounds.' },
    ko: { fr: 'Trois tests de freinage, moteur à 1 800 tr/min : au frein de stationnement, la foreuse a avancé. La direction répond, l’alarme de recul sonne.', en: 'Three brake tests, engine at 1,800 rpm: on the parking brake, the rig moved forward. The steering responds, the backup alarm sounds.' },
    regle: { fr: 'Si un test de freinage échoue : ne pas rouler, prévenir la maintenance.', en: 'If a brake test fails: do not tram, inform maintenance.' } },
];

// Préparation du poste, foreuse arrivée au trou, avant de la caler (p. 167-168 ; p. 33, 35, 187, 218 et 232) : mêmes fiches que
// l'inspection. Rien de tout cela ne se lit sur la foreuse : la fiche rapporte ce qu'on apprend en vérifiant (l'aide, la
// barre à écailler, le rapport de sautage, l'accès, le réservoir). Positions dans le repère de la machine (depart 'au-trou').
export const POINTS_PREPARATION = [
  // critique : utilisation interdite sans protection (p. 35) ; auditive et oculaire en permanence au forage (p. 232)
  { id: 'epi', ou: [8.9, 1.75, 1.9], vue: [6.9, 2.0, 0.5], page: 33, critique: true,
    t: { fr: 'Équipement de protection : vous et l’aide', en: 'Protective equipment: you and the helper' },
    ok: { fr: 'Vous et l’aide portez tout : casque, lunettes, protection des oreilles, appareil respiratoire, gants, chaussures et vêtements de sécurité visibles.', en: 'You and the helper wear everything: hard hat, glasses, hearing protection, respirator, gloves, safety shoes and high-visibility clothing.' },
    ko: { fr: 'L’aide vous dit qu’il a oublié sa protection des oreilles. La machine dépasse 80 dB(A) (p. 187).', en: 'The helper tells you the hearing protection was left behind. The rig exceeds 80 dB(A) (p. 187).' } },
  // critique : surface mal écaillée ou non soutenue, utilisation interdite (p. 35)
  { id: 'terrain', ou: [6.3, 2.2, 0], vue: [11.3, 1.9, 0.2], page: 168, critique: true,
    t: { fr: 'Terrain : toit, parois et sol', en: 'Ground: back (roof), walls and floor' },
    ok: { fr: 'Écaillage fait, toit et parois soutenus. Sol ferme et plat à la place des stabilisateurs, pas de gros morceaux de roche.', en: 'Scaling done, back and walls supported. Firm, flat floor where the outriggers will stand, no large pieces of rock.' },
    ko: { fr: 'La barre à écailler fait bouger un bloc au toit, au-dessus du poste : l’écaillage n’est pas fini (p. 35).', en: 'The scaling bar moves a block in the back above the work area: scaling is not finished (p. 35).' } },
  // critique : forer dans un trou qui n'a pas explosé occasionne la mort ou de graves blessures (p. 167)
  { id: 'trous-rates', ou: [6.2, 0.25, 0.1], vue: [7.9, 1.8, 1.3], page: 167, critique: true,
    t: { fr: 'Trous ratés et explosifs', en: 'Misfires and explosives' },
    ok: { fr: 'Rapport de sautage lu et sol visité : aucun trou raté. Aucun trou chargé pendant le forage.', en: 'Blast report read and floor checked: no misfire. No hole loaded while drilling.' },
    ko: { fr: 'Le rapport de sautage signale un trou qui n’a pas explosé, près du marquage.', en: 'The blast report mentions a hole that did not fire, near the marking.' } },
  // critique : l'opérateur doit essayer l'arrêt de sécurité de l'avance avant chaque opération de forage (p. 41)
  { id: 'essai-cable', asm: 'P102', vue: [2.6, 2.9, 2.4], page: 41, critique: true,
    t: { fr: 'Essai du câble de sécurité de l’avance', en: 'Test of the feed safety cable' },
    ok: { fr: 'Câble tiré : la pompe s’arrête et rien ne redémarre. Réarmé à la main : la foreuse peut redémarrer.', en: 'Cable pulled: the pump stops and nothing restarts. Re-armed by hand: the rig can be restarted.' },
    ko: { fr: 'Câble tiré : la pompe tourne encore, les commandes de forage répondent.', en: 'Cable pulled: the pump keeps running, the drilling controls respond.' } },
  { id: 'panneaux', ou: [-7.5, 1.7, -0.9], vue: [-5.2, 2.0, 0.9], page: 168,
    t: { fr: 'Panneaux à l’accès de la zone', en: 'Signs at the access to the area' },
    ok: { fr: 'À l’accès, les panneaux de la mine sont affichés : câble traînant de 600 V, équipement commandé à distance.', en: 'At the access, the mine’s signs are posted: 600 V trailing cable, remotely controlled equipment.' },
    ko: { fr: 'Vous revenez de l’accès : aucun panneau n’annonce le câble de 600 V ni la foreuse commandée à distance.', en: 'You are back from the access: no sign warns of the 600 V cable or of the remotely controlled rig.' } },
  // réservoir de graisse ou d'huile du marteau (P356) : compléter dès que le niveau passe sous le regard central (p. 218)
  { id: 'huile-marteau', asm: 'P356', vue: [1.0, 1.7, -2.4], page: 218,
    t: { fr: 'Lubrifiant du marteau', en: 'Hammer lubricant' },
    ok: { fr: 'Réservoir : le niveau se voit au regard central, aucune fuite.', en: 'Tank: the level shows in the centre sight glass, no leak.' },
    ko: { fr: 'Réservoir : le niveau est passé sous le regard central. Le marteau serait mal lubrifié (p. 187).', en: 'Tank: the level has dropped below the centre sight glass. The hammer would be poorly lubricated (p. 187).' } },
];
/** Points d'une liste de contrôle : ceux du scénario (points), sinon l'inspection avant démarrage. */
export const pointsDe = (def) => def?.points || POINTS_INSPECTION;
export const TOUS_POINTS = [...POINTS_INSPECTION, ...POINTS_PREPARATION];
/** Points qui peuvent être en défaut : tous ceux de la liste. */
export const pointsADefaut = (def) => pointsDe(def);
/** Défauts d'une partie, tirés au hasard : de n0 à n1 points (def.defauts ; 2 ou 3 sans rien). L'un d'eux au moins se voit
 *  sur la machine, s'il y en a dans la liste : l'inspection se fait d'abord avec les yeux. */
export function tirerDefauts(def, alea = Math.random) {
  const melange = (l) => l.map((p) => [alea(), p.id]).sort((a, b) => a[0] - b[0]).map(([, id]) => id);
  const l = pointsADefaut(def), [n0, n1] = def.defauts || [2, 3], n = n0 + Math.floor(alea() * (n1 - n0 + 1));
  return new Set([...melange(l.filter((p) => p.voir)).slice(0, 1), ...melange(l)].filter((id, i, t) => t.indexOf(id) === i).slice(0, n));
}

// Alarmes tirées au hasard pour le scénario des pannes (numéro, cause à reconnaître, leurres, correctif, ce qui
// s'arrête et qu'il faut redémarrer). Les leurres sont, si possible, des causes d'alarmes du manuel qui ont le même
// effet sur la machine (p. 132 à 134) : l'effet seul ne désigne pas la cause, il faut lire l'alarme. Correctifs tirés
// du manuel ; chacun finit par le signalement à la maintenance (p. 250 : l'opérateur signale tout problème apparent).
// circuit : celui où quelqu'un intervient (intervention.js : air et huile se purgent avant d'ouvrir un raccord, p. 48).
export const PANNES = [
  // alarme 3 : la pompe à eau s'arrête, puis le surpresseur à piston après un délai de 30 s environ (p. 132)
  { n: 3, circuit: 'eau', cause: { fr: 'Pression d’eau de la mine à 25 psi ou moins', en: 'Mine water pressure at 25 psi or less' }, faux: [{ fr: 'Filtre d’admission d’air colmaté', en: 'Clogged air intake filter' }, { fr: 'Câble électrique à son dernier enroulement', en: 'Electric cable at its last wraps' }],
    correctif: { fr: 'Faire rétablir l’eau de la mine : vanne d’alimentation ouverte, crépine en Y rincée (p. 156, 169) ; signaler à la maintenance (p. 250)', en: 'Have mine water restored: supply valve open, Y strainer flushed (p. 156, 169); report to maintenance (p. 250)' }, redemarrer: ['eau', 'compresseur', 'air'] },
  // alarme 4 : le compresseur s'éteint, comme aux alarmes 5 et 23 (p. 132, 134)
  { n: 4, circuit: 'air', cause: { fr: 'Pression d’entrée d’air à 60 psi ou moins', en: 'Air inlet pressure at 60 psi or less' }, faux: [{ fr: 'Pression différentielle du filtre d’admission à 10 psi', en: 'Intake filter differential pressure at 10 psi' }, { fr: 'Compresseur à 375 °F', en: 'Compressor at 375 °F' }],
    correctif: { fr: 'Vérifier la vanne et le flexible d’air de la mine : le surpresseur ne doit pas fonctionner avec une faible pression d’alimentation (p. 256) ; signaler à la maintenance (p. 250)', en: 'Check the mine air valve and hose: the booster must not run on a low supply pressure (p. 256); report to maintenance (p. 250)' }, redemarrer: ['compresseur', 'air'] },
  // alarmes 15 et 16 : la pompe hydraulique s'arrête (p. 133) ; l'une sert de leurre à l'autre
  { n: 15, circuit: 'huile', cause: { fr: 'Huile hydraulique à 200 °F', en: 'Hydraulic oil at 200 °F' }, faux: [{ fr: 'Niveau d’huile hydraulique sous le niveau acceptable', en: 'Hydraulic oil below the acceptable level' }, { fr: 'Pompe hydraulique surchargée', en: 'Hydraulic pump overloaded' }],
    correctif: { fr: 'Refroidisseur hydraulique propre et bien alimenté (p. 252) ; huile au-dessus de 150 °F (65 °C) : faire inspecter l’unité (p. 244) ; signaler à la maintenance (p. 250)', en: 'Hydraulic cooler clean and well supplied (p. 252); oil above 150 °F (65 °C): have the unit inspected (p. 244); report to maintenance (p. 250)' }, redemarrer: ['pompe'] },
  { n: 16, circuit: 'huile', cause: { fr: 'Niveau d’huile hydraulique sous le niveau acceptable', en: 'Hydraulic oil below the acceptable level' }, faux: [{ fr: 'Huile hydraulique à 200 °F', en: 'Hydraulic oil at 200 °F' }, { fr: 'Pas de retour du contacteur de la pompe hydraulique', en: 'No feedback from the hydraulic pump contactor' }],
    correctif: { fr: 'Chercher la fuite hydraulique et faire l’appoint d’huile (p. 244, points 4 et 7) ; signaler à la maintenance (p. 250)', en: 'Find the hydraulic leak and top up the oil (p. 244, items 4 and 7); report to maintenance (p. 250)' }, redemarrer: ['pompe'] },
  // alarmes 17, 18, 19, 20, 21 et 23 : le compresseur s'éteint (p. 133-134)
  { n: 17, circuit: 'electrique', cause: { fr: 'Moteur du compresseur surchargé', en: 'Compressor motor overloaded' }, faux: [{ fr: 'Pas de retour du contacteur du compresseur', en: 'No feedback from the compressor contactor' }, { fr: 'Ventilateur de refroidissement surchargé', en: 'Cooling fan overloaded' }],
    correctif: { fr: 'Faire vérifier par l’électricien de la mine les réglages de surcharge puis, une fois la foreuse remise en marche, la tension d’alimentation à pleine charge (p. 258) ; signaler à la maintenance (p. 250)', en: 'Have the mine electrician check the overload settings, then, once the rig is running again, the supply voltage at full load (p. 258); report to maintenance (p. 250)' }, redemarrer: ['compresseur', 'air'] },
  { n: 23, circuit: 'air', cause: { fr: 'Compresseur à 375 °F', en: 'Compressor at 375 °F' }, faux: [{ fr: 'Pression d’huile du compresseur à 10 psi ou moins', en: 'Compressor oil pressure at 10 psi or less' }, { fr: 'Pas de retour du contacteur du ventilateur de refroidissement', en: 'No feedback from the cooling fan contactor' }],
    correctif: { fr: 'Faire vérifier le surpresseur avant de le redémarrer (dépannage du surpresseur à piston, p. 256) ; signaler à la maintenance (p. 250)', en: 'Have the booster checked before restarting it (piston booster troubleshooting, p. 256); report to maintenance (p. 250)' }, redemarrer: ['compresseur', 'air'] },
];

// ------------------------------------------------------------------ définitions

const e = (fr, en) => ({ fr, en });

// Avertissements que le manuel met en tête de ses procédures (champ avis d'un scénario) : au début de la mission et dans
// la bulle de la première étape (guide.js)
const AVIS = {
  mat: e('Avant de bouger le mât : vérifier qu’il n’y a ni personne ni obstacle sur son passage (p. 39, 155).', 'Before moving the mast: check that nobody and nothing is in its path (p. 39, 155).'),
  rotation: e('Ne jamais toucher ni tenir une pièce qui tourne (p. 232). Rotation en marche : personne dans la zone de danger (p. 167).', 'Never touch or hold a rotating part (p. 232). Rotation on: nobody in the danger zone (p. 167).'),
  tiges: e('Risque d’être happé ou écrasé par la tête ou le carrousel : personne dans la zone de danger pendant toute la manœuvre (p. 200).', 'Risk of being caught or crushed by the head or the carousel: nobody in the danger zone during the whole operation (p. 200).'),
};

// Pente et aération (`regle` d'un déplacement) : au panneau de la mission, à la suite de la description ; pas au menu, dont la carte
// reste courte. P. 36 (déplacement, stationnement, utilisation), p. 37 (forage : 0°), p. 154. L'étiquette de l'unité fait foi :
// « Gradeability » au manuel de pièces des deux modèles (CX026498, CX026499). chenilles : pas de manuel de l'utilisateur de la
// DU311-T ici, le texte dit que les angles viennent de celui de la DU311.
const pente = (chenilles = false) => e(
  `Pente${chenilles ? ' (manuel de la DU311, p. 36)' : ''} : 15° au plus vers l’avant, 5° de côté ; au-delà, ne pas rouler, stationner ni forer${chenilles ? '' : ' (p. 36)'}. Valeurs exactes : étiquette « Gradeability » de l’unité. Sol glissant : beaucoup moins. Pour forer : foreuse de niveau (p. 37). Moteur diesel en marche : endroit bien aéré (p. 154).`,
  `Slope${chenilles ? ' (DU311 manual, p. 36)' : ''}: 15° forward at most, 5° sideways; beyond that, do not tram, park or drill${chenilles ? '' : ' (p. 36)'}. Exact values: “Gradeability” label on the unit. Slippery ground: much less. To drill: rig level (p. 37). Diesel engine running: well-ventilated place (p. 154).`);

// Mât dressé : Dump à 90 à l'écran (U139 : aiguille vers le bas), à 1,5° près ; Dump Up ou Dump Down tenu sur l'une
// des manettes (le mât bouge encore)
const matVertical = (c) => Math.abs(c.v('tilt')) < 1.5 * DEG;
const dumpTenu = (c) => ['L', 'R'].some((k) => c.pilote.fonctionsAxe(k).some((f) => f.startsWith('dump')));

// Swing et centrage de « Mettre le mât en place » : tolérances des étapes, revues à la fin (p. 241 : aligner correctement
// les trous ; p. 242, étape 4 : vérifier de nouveau une fois le trou positionné). L'étape devient verte au bord de sa
// tolérance : la revue de la fin laisse un peu de jeu (un dixième de degré, un demi-centimètre)
export const JEU_FIN = { swing: 1.1 * DEG, axe: 0.055 };
const swingBon = (c, max = 1 * DEG) => Math.abs(c.v('roll') - (c.def?.swingCible ?? 0)) < max;
const axeCentre = (c, max = 0.05) => Math.abs(c.ecartLateral?.() ?? 1) <= max;

// Joint de la tête cassé par une rotation inverse d'au moins 60° (p. 205, étape 5 : de 60 à 90°, pas plus d'un quart de
// tour ; au-delà, faute « quart-tour »). Le joint cède avant, à 15° (train.js, RUPT) : casser ne suffit pas.
export const quartFait = (c) => !!c.e.td?.casse && c.e.td.quart >= 60 * DEG;

// « Replier et finir le quart ». Pied du mât décollé du sol : avance rentrée de 15 cm au moins, où le cadre pose à plat
// sur le support (du311-std.js, tiltAppui) ; foreuse reculée de 3 m : trou, déblais et eau dégagés devant elle. Valeurs du
// simulateur : le manuel n'en donne pas.
export const PIED_LEVE = 0.15, RECUL_TROU = 3;
export const STABS = ['outL', 'outR', 'jackL', 'jackR'];
/** Stabilisateur relevé à fond : seuil du verrouillage de la translation (INTERLOCKS, du311-std.js). */
export const stabHaut = (c, b) => c.v(b) >= (b.startsWith('out') ? 0.23 : 0.17);
export const trouDegage = (c) => c.ecartCible() <= -RECUL_TROU;
// arrêt de fin de quart : arrêt d'urgence relâché et réinitialisé (console éteinte trop tôt : faute « console-avant »)
const sansUrgence = (c) => !c.s.estop && !c.s.alarmes.length;

// Réglages du forage (p. 233, étapes 6, 7, 10 et 13) : eau, 8 l/min au moins (p. 186), en % de la pompe ; charge sur le
// taillant conseillée pour un marteau de 4 po à 24 bar (p. 184) ; rotation d'un taillant de 121 mm, de la roche dure
// (45 tr/min) à mi-dure (52), lue sur le graphique de la p. 183. Choix du simulateur (le manuel ne chiffre pas) :
// abaissement « faible » de 5 % au plus, et charge acceptée à 20 % près.
export const REGLAGES = { eau: (100 * EAU_LPM_MIN) / EAU_LPM_MAX, faible: 5, charge: CHARGE_CONSEILLEE.forage, pres: PRES_CHARGE, rpm: RPM_FORAGE };
export const chargeBonne = (c) => Math.abs(c.e.chargeReglee / REGLAGES.charge - 1) <= REGLAGES.pres;
export const rotationBonne = (c) => c.e.rpmReglee >= REGLAGES.rpm[0] && c.e.rpmReglee <= REGLAGES.rpm[1];

// Étape du Swing de « Mettre le mât en place » : texte d'après l'angle tiré (swingCible). Écran U139 : « Swing » vaut
// |roll| − 90 ; l'aiguille du cadran est à droite du bas pour roll > 0, à gauche pour roll < 0 (pilote.js).
const TEXTE_SWING = {
  get fr() {
    const r = SCENARIOS.find((x) => x.id === 'mise-en-place').swingCible / DEG;
    return `Balancement : Swing à ${(Math.abs(r) - 90).toFixed(1).replace('.', ',').replace('-', '−')}° ± 1° à l’écran (limite du simulateur), aiguille ${r > 0 ? 'à droite' : 'à gauche'} du bas (trou incliné de ${Math.abs(r).toFixed(0)}° côte à côte)`;
  },
  get en() {
    const r = SCENARIOS.find((x) => x.id === 'mise-en-place').swingCible / DEG;
    return `Swing: ${(Math.abs(r) - 90).toFixed(1).replace('-', '−')}° ± 1° on the screen (simulator limit), needle ${r > 0 ? 'right' : 'left'} of bottom (hole angled ${Math.abs(r).toFixed(0)}° side to side)`;
  },
};

// Refus du train de tiges qui signalent une manœuvre hors séquence (bras, pinces, carrousel, plaque) ; les simples
// arrêts au contact (filets qui se touchent, train posé sur la plaque) n'en sont pas.
const MANOEUVRES = new Set(['stage2', 'axe-encombre', 'bras-ouvrir', 'bras-guide', 'bras-lie', 'bras-td', 'td-bras', 'stage1',
  'alveole', 'fourche', 'car-bras', 'car-pinces', 'plaque-rot', 'vis-libre', 'pinces-chute']);

// Champs d'une faute pour le bilan (bilan.js) : page, celle du manuel de l'utilisateur ; geste, ce qu'il fallait faire,
// quand le texte de la faute ne le dit pas déjà (repris des étapes et des messages du pilote et du train de tiges). Un
// refus porte le sien : le message affiché au moment de la commande (événement « verrou », ev.refus).

/** La foreuse avance jusqu'à une personne : le pilote l'arrête (événement « collision », quoi : personne). Même faute sur
 *  la DU311-T (t/scenarios-t.js). */
export const PERSONNE = { id: 'personne', pts: 100, critique: true, page: 39, evt: 'collision', si: (c, ev) => ev.quoi === 'personne',
  geste: e('Arrêt d’urgence dès qu’une personne est devant la foreuse. Repartir quand la zone est libre.', 'Emergency stop as soon as a person is in front of the rig. Move off again when the area is clear.'),
  t: e('La foreuse a avancé jusqu’à une personne', 'The rig was trammed right up to a person') };

// Fautes communes aux déplacements (« Déplacer », « Replier et finir le quart »).
// chaque départ (premier mouvement, ou reprise après au moins 3 s d'arrêt : pilote.js, événement 'depart') doit être
// précédé d'un avertissement (p. 161, étapes 7-8) ; le manuel ne donne pas de délai depuis le klaxon
const SANS_KLAXON = { id: 'sans-klaxon', pts: 25, repete: true, max: 2, page: 161, t: e('Départ sans avertir (Horn, p. 161, étape 7)', 'Moving off without warning (Horn, p. 161, step 7)'), evt: 'depart', si: (c) => !c.klaxonDepuisArret,
  geste: e('Avant chaque départ : SYSTEM, couche Start, Horn.', 'Before each start: SYSTEM, Start layer, Horn.') };
// la vérification de la zone vient avant de rouler (p. 161, étape 4) : faite une fois arrivé, elle ne protège personne
const SANS_ZONE = { id: 'sans-zone', pts: 25, page: 161, evt: 'depart', si: (c) => !c.zoneLibre,
  t: e('Départ sans avoir vérifié la zone autour de la foreuse (p. 161, étape 4 ; p. 39)', 'Moving off without checking the area around the rig (p. 161, step 4; p. 39)'),
  geste: e('Avant de rouler : regarder devant et derrière la foreuse, faire écarter toute personne, puis klaxonner.', 'Before moving: look in front of and behind the rig, have anyone there move away, then sound the horn.') };
// télécommande et câble posés au sol devant le trou : le pilote arrête la foreuse avant de les toucher (obstacle)
const PAROI = { id: 'paroi', pts: 20, page: 161, t: e('Contact avec la paroi de la galerie ou un obstacle', 'Contact with the gallery wall or an obstacle'), evt: 'collision', si: (c, ev) => ev.quoi === 'paroi' || ev.quoi === 'obstacle', repete: true,
  geste: e('S’arrêter avant, s’éloigner de la paroi ou de l’obstacle dans l’autre sens, braquer, puis repartir.', 'Stop before it, move away from the wall or obstacle, steer, then go on.') };
// vérification de la zone (inspection-zone.js) : l'aide est sur le trajet et l'apprenant dit la voie libre
const ZONE_MANQUE = { id: 'zone-manque', pts: 25, repete: true, max: 2, evt: 'zone-manque', page: 161,
  t: e('Voie dite libre alors que quelqu’un est sur le trajet (p. 161, étape 4 ; p. 39)', 'Way said to be clear while someone is standing in it (p. 161, step 4; p. 39)'),
  geste: e('Regarder devant et derrière la foreuse, faire écarter la personne, puis regarder de nouveau.', 'Look in front of and behind the rig, have the person move away, then look again.') };
const ZONE_FAUX = { id: 'zone-faux', pts: 5, repete: true, max: 2, evt: 'zone-faux', page: 161,
  t: e('Personne ou obstacle signalé où il n’y a rien', 'Person or obstacle reported where there is nothing'),
  geste: e('Regarder d’abord tout le trajet de ce côté, puis répondre.', 'First look along the whole way on that side, then answer.') };
const MAT_DRESSE = { id: 'mat-dresse', pts: 40, page: 161, t: e('Déplacement avec le mât dressé (p. 161)', 'Tramming with the mast raised (p. 161)'), evt: 'mat-dresse',
  geste: e('Coucher le mât sur son support avant de rouler : SETUP, couche Feed, Dump Down.', 'Lay the mast on its support before tramming: SETUP, Feed layer, Dump Down.') };
const VERROU = { id: 'verrou', pts: 5, t: e('Commande refusée par un verrouillage', 'Command refused by an interlock'), evt: 'verrou', repete: true, max: 3 };

// Fautes communes aux scénarios de forage.
const F = {
  // le pilote refuse le mouvement (rien ne bouge) : c'est la commande qui est fautive
  matTrain: { id: 'mat-train', pts: 30, critique: true, evt: 'mat-train', page: 171,
    geste: e('Remonter d’abord le train de tiges ; ensuite seulement, bouger le mât, le porteur ou les stabilisateurs.', 'Pull the drill string first; only then move the mast, the carrier or the outriggers.'),
    t: e('Commande du mât, du porteur ou des stabilisateurs avec le train dans le trou : le mât reste en place pendant le forage (p. 171, Remarque de 4.4.8)', 'Mast, carrier or outrigger command with the string in the hole: the mast stays set while drilling (p. 171, note to 4.4.8)') },
  // même règle partout où l'étape ne le demande pas (p. 46 : « ne constitue pas une procédure d'arrêt standard »)
  estop: { id: 'estop', pts: 10, evt: 'estop', page: 44, t: e('Arrêt d’urgence sans danger : il sert en cas d’urgence, pas à arrêter la machine (p. 44, 46)', 'Emergency stop with no danger: it is for emergencies, not for stopping the machine (p. 44, 46)'),
    geste: e('Sans danger, relâcher les manettes et désactiver Drill Lock.', 'With no danger, release the joysticks and turn Drill Lock off.') },
  // p. 171, étape 6 : le compresseur et la pompe s'arrêtent avec leur bouton, l'interrupteur de la console vient après
  consoleAvant: { id: 'console-avant', pts: 10, evt: 'eteinte', page: 171, si: (c, ev) => ev.compresseur || ev.pompe,
    t: e('Console éteinte avant d’arrêter le compresseur et la pompe (p. 171, étape 6)', 'Console turned off before stopping the compressor and the pump (p. 171, step 6)'),
    geste: e('D’abord Compressor et Hydraulic Pump (SYSTEM, couche Start), ensuite l’interrupteur de la console.', 'First Compressor and Hydraulic Pump (SYSTEM, Start layer), then the console switch.') },
  // eau ouverte sans air vers le marteau (p. 217 : toujours activer l'air avant de mettre la pompe à eau en marche)
  eauAvantAir: { id: 'eau-avant-air', pts: 10, evt: 'eau-avant-air', page: 217,
    t: e('Eau ouverte avant l’air : toujours activer l’air d’abord (p. 217)', 'Water turned on before the air: always turn the air on first (p. 217)') },
  eauAir: { id: 'eau-air', pts: 10, evt: 'eau-air', page: 204,
    t: e('Air coupé avant l’eau : toujours couper l’eau d’abord (p. 204, étape 3)', 'Air cut before the water: always cut the water first (p. 204, step 3)') },
  aSec: { id: 'a-sec', pts: 15, evt: 'a-sec', page: 217,
    t: e('Foré à sec, sans eau : la poussière de silice est dangereuse à respirer (p. 77-78)', 'Drilled dry, without water: silica dust is dangerous to breathe (p. 77-78)'),
    geste: e('Ouvrir l’eau (Water) après l’air et régler son débit (Water Flow Increase) avant de forer.', 'Turn on the water (Water) after the air and set its flow (Water Flow Increase) before drilling.') },
  tropPoids: { id: 'trop-poids', pts: 10, evt: 'trop-poids', page: 233,
    t: e('Foré avec plus du double de la charge conseillée sur le taillant (p. 184 ; p. 233, étape 10)', 'Drilled with more than twice the recommended load on the bit (p. 184; p. 233, step 10)'),
    geste: e('Forage manuel, couche Pulldown/Holdback : baisser l’abaissement (Pulldown Decrease) ; plus de poids n’avance presque pas plus vite.', 'Manual Drilling, Pulldown/Holdback layer: lower the pulldown (Pulldown Decrease); more weight hardly drills faster.') },
  // premier contact avec le roc : charge réglée au-dessus de celle conseillée pour forer (p. 184), au lieu d'une faible
  approche: { id: 'approche-forte', pts: 10, evt: 'trou', page: 233, si: (c) => c.train.E.chargeReglee > REGLAGES.charge,
    t: e('Roc abordé avec un fort abaissement : l’approcher avec une faible pression d’abaissement (p. 233, étape 7)', 'Rock approached with a strong pulldown: approach it with low pulldown pressure (p. 233, step 7)'),
    geste: e('Forage manuel, couche Pulldown/Holdback : baisser l’abaissement (Pulldown Decrease) avant d’avancer jusqu’au roc.', 'Manual Drilling, Pulldown/Holdback layer: lower the pulldown (Pulldown Decrease) before feeding down to the rock.') },
  // fin de course atteinte sans les réglages de l'étape 13 (p. 233)
  reglages: { id: 'reglages-oublies', pts: 10, evt: 'fin-course', page: 233, si: (c) => !chargeBonne(c) || !rotationBonne(c),
    t: e('Foré jusqu’en fin de course sans avoir réglé l’abaissement et la rotation (p. 233, étape 13)', 'Drilled to the end of the stroke without setting the pulldown and the rotation (p. 233, step 13)'),
    geste: e('Dès que Drill Lock est actif : charge d’environ 10 500 N sur le taillant (p. 184), rotation de 45 à 52 tr/min (p. 183).', 'As soon as Drill Lock is on: about 10,500 N on the bit (p. 184), rotation at 45 to 52 rpm (p. 183).') },
  airTot: { id: 'air-tot', pts: 10, evt: 'air-tot', page: 233,
    t: e('Air de forage avant le collier de roche : amorcer à l’air de collier (p. 233, étapes 5 et 11)', 'Drill air before the rock collar: collar with collar air (p. 233, steps 5 and 11)') },
  guideOuvert: { id: 'guide-ouvert', pts: 15, evt: 'guide-ouvert', page: 232,
    geste: e('Couche Glissement/Guide-mèche : fermer les mâchoires sur le marteau (Centralizer In) avant d’avancer.', 'Slip/Centralizer layer: close the jaws on the hammer (Centralizer In) before feeding.'),
    t: e('Amorçage sans les mâchoires du guide-mèche fermées sur le marteau (p. 232, étape 3)', 'Collaring without the centralizer jaws closed on the hammer (p. 232, step 3)') },
  jointLache: { id: 'joint-lache', pts: 15, evt: 'joint-lache', page: 203,
    geste: e('Serrer le joint avec Makeup avant de reprendre le forage.', 'Tighten the joint with Makeup before drilling again.'),
    t: e('Forage avec un joint fileté pas serré (p. 203)', 'Drilling with a threaded joint not made up (p. 203)') },
  chargee: { id: 'plaque-chargee', pts: 5, repete: true, max: 3, evt: 'plaque-chargee', page: 202,
    geste: e('Avance en marche arrière, un peu, puis Slip Out.', 'Feed reverse a little, then Slip Out.'),
    t: e('Plaque dégagée sous le poids du train : la soulager d’abord (p. 202, étape 14)', 'Slip plate released under the string weight: lift it off first (p. 202, step 14)') },
  chute: { id: 'chute', pts: 20, repete: true, max: 2, evt: 'chute', page: 207,
    geste: e('Visser d’abord la tête sur le train (Makeup), puis dégager la plaque.', 'Make up the head on the string first (Makeup), then release the plate.'),
    t: e('Plaque ouverte sans tête vissée : le train serait tombé dans le trou (p. 207, étapes 16 et 17)', 'Slip plate opened with the head not made up: the string would have dropped into the hole (p. 207, steps 16-17)') },
  quartTour: { id: 'quart-tour', pts: 10, repete: true, max: 2, evt: 'quart-tour', page: 205,
    geste: e('Tourner de 60 à 90° seulement, puis relâcher la manette.', 'Turn only 60 to 90°, then release the joystick.'),
    t: e('Rotation inverse de plus d’un quart de tour au cassage du joint (p. 205, étape 5)', 'More than a quarter turn of reverse rotation when breaking the joint (p. 205, step 5)') },
  cannelure: { id: 'cannelure-avant', pts: 15, repete: true, max: 2, evt: 'cannelure-avant', page: 203,
    geste: e('Désengager d’abord le piston cannelé (Spline Piston).', 'Disengage the spline piston first (Spline Piston).'),
    t: e('Rotation vers l’avant avec le piston cannelé engagé (p. 203)', 'Forward rotation with the spline piston engaged (p. 203)') },
  manoeuvre: { id: 'manoeuvre', pts: 3, repete: true, max: 5, evt: 'verrou', si: (c, ev) => MANOEUVRES.has(ev.cle),
    t: e('Manœuvre refusée : bras, pinces, carrousel ou plaque hors séquence', 'Refused move: arm, clamp, carousel or slip plate out of sequence') },
  // mât, haut de l'avance (tête de rotation, boucle de flexibles) ou porteur contre le toit (p. 155 : mât assez bas
  // pour dégager les obstacles aériens) ; une élinde supérieure calée au toit y appuie sans faute
  toit: { id: 'toit', pts: 20, repete: true, evt: 'collision', si: (c, ev) => ev.quoi === 'toit', page: 155,
    t: e('Le mât a touché le toit', 'The mast hit the back (roof)'),
    geste: e('Arrêter, puis sortir l’avance (Feed Extend) pour abaisser le haut du mât. Pour le déplacement, le mât est couché sur son support (p. 161).', 'Stop, then extend the feed (Feed Extend) to lower the top of the mast. For tramming, the mast lies on its support (p. 161).') },
};

// Arrêt d'urgence sans danger hors forage : les manettes relâchées arrêtent tout mouvement
const ESTOP_MANETTES = { ...F.estop, geste: e('Sans danger, relâcher les manettes et Tram Enable : tout mouvement s’arrête.', 'With no danger, release the joysticks and Tram Enable: all movement stops.') };

/** Règles que la DU311-T suit aussi (t/scenarios-t.js) : mêmes fautes, mêmes points, mêmes pages (manuel de la DU311). */
export const COMMUNES_T = { AVIS, pente, SANS_KLAXON, SANS_ZONE, ZONE_MANQUE, ZONE_FAUX, MAT_DRESSE, ESTOP: F.estop, ESTOP_MANETTES };

export const SCENARIOS = [
  {
    id: 'inspection', page: 155, icone: '🔍',
    titre: e('Inspection avant démarrage', 'Pre-start inspection'),
    desc: e('Faire le tour de la foreuse et inspecter les points principaux de la liste de pré-démarrage (p. 155-158). Chaque point est conforme ou en défaut : bien regarder la machine et bien lire le résultat des essais.',
      'Walk around the rig and inspect the main points of the pre-start checklist (p. 155-158). Each point is either OK or defective: look carefully at the rig and read the test results.'),
    depart: 'transport', console: 'eteint', inspection: true,
    etapes: [
      { t: e('Inspecter les points principaux de la liste de pré-démarrage (cliquer les repères sur la machine)', 'Inspect the main points of the pre-start checklist (click the markers on the rig)'), ok: (c) => c.insp.faits >= POINTS_INSPECTION.length, page: 155 },
      { t: e('Rendre la liste de contrôle', 'Hand in the checklist'), ok: (c) => c.insp.rendu, page: 156 },
    ],
    fautes: [
      // dispositif de sécurité ou garde-fou défectueux, frein qui ne tient pas (p. 165), câble de 600 V à nu : la machine ne
      // doit pas être utilisée (p. 39, § 2.5.1 et 2.5.2 ; p. 155 : tous les éléments de la liste corrects avant de démarrer)
      { id: 'insp-manque-securite', pts: 25, repete: true, critique: true, evt: 'insp-manque', page: 39, si: (c, ev) => !!ev.critique,
        t: e('Défaut dangereux non signalé (dispositif de sécurité, garde-fou, freins ou câble de 600 V) : ne pas démarrer la machine (p. 39 et 155)', 'Dangerous defect not reported (safety device, guard, brakes or 600 V cable): do not start the rig (p. 39 and 155)') },
      { id: 'insp-manque', pts: 25, repete: true, evt: 'insp-manque', page: 35, si: (c, ev) => !ev.critique,
        t: e('Défaut non signalé : ne pas démarrer la machine avec un défaut (p. 35 et 155) ; signaler à la maintenance (p. 250)', 'Defect not reported: do not start the rig with a defect (p. 35 and 155); report to maintenance (p. 250)') },
      { id: 'insp-faux', pts: 10, repete: true, page: 155, t: e('Point conforme signalé en défaut', 'OK point reported as defective'), evt: 'insp-faux' },
    ],
  },
  {
    id: 'demarrer', page: 125, icone: '⏻',
    titre: e('Démarrer la console ERIS', 'Start the ERIS console'),
    desc: e('Allumer la console, prendre le contrôle, tester l’arrêt d’urgence, démarrer la pompe hydraulique, ouvrir l’eau de la mine, démarrer le compresseur, allumer l’éclairage de la foreuse.',
      'Turn the console on, take control, test the emergency stop, start the hydraulic pump, open the mine water, start the compressor, turn on the drill lights.'),
    depart: 'transport', console: 'eteint', vanneEau: true,
    etapes: [
      { t: e('Allumer la console (interrupteur marche/arrêt)', 'Turn the console on (on/off switch)'), ok: (c) => c.s.power, page: 121 },
      { t: e('SYSTEM, couche Start : appuyer sur Control (voyant CONTROL orange)', 'SYSTEM, Start layer: press Control (CONTROL light orange)'), ok: (c) => c.s.control, page: 125 },
      // p. 45 : vérifier chaque jour les arrêts d'urgence ; p. 156 : « commencer par tester les arrêts d'urgence » ;
      // visites posées par eris.js (estop, reset-estop), remises à zéro à chaque partie (preparer)
      { t: e('Tester l’arrêt d’urgence : l’enfoncer, le relâcher, puis réinitialiser l’alarme (SYSTEM, couche Error, Reset ; p. 40, 45, 156)', 'Test the emergency stop: press it, release it, then reset the alarm (SYSTEM, Error layer, Reset; p. 40, 45, 156)'),
        ok: (c) => c.s.visite.has('estop') && c.s.visite.has('reset-estop') && !c.s.estop && !c.s.alarmes.length, page: 45 },
      { t: e('Démarrer la pompe hydraulique (Hydraulic Pump)', 'Start the hydraulic pump (Hydraulic Pump)'), ok: (c) => c.s.pompe, page: 125 },
      // AVIS p. 152 : ouvrir l'alimentation en eau avant de démarrer le compresseur (refroidisseur final) ; vanne
      // d'entrée d'eau de l'unité (arrivée d'eau P474, p. 169, étapes 4 et 5), cliquable sur la machine (main.js)
      { t: e('Ouvrir la vanne d’entrée d’eau de la mine sur l’unité (p. 169, étapes 4-5 ; AVIS p. 152)', 'Open the mine water inlet valve on the unit (p. 169, steps 4-5; NOTICE p. 152)'), ok: (c) => c.eauMine, page: 169 },
      { t: e('Démarrer le compresseur (Compressor ; p. 125, 171)', 'Start the compressor (Compressor; p. 125, 171)'), ok: (c) => c.s.compresseur, page: 125 },
      { t: e('Allumer l’éclairage de la foreuse (Drill Light)', 'Turn on the drill lights (Drill Light)'), ok: (c) => c.s.eclairage, page: 125 },
    ],
    fautes: [
      // p. 171 : ne pas arrêter le compresseur tous les jours par l'arrêt d'urgence (il l'abîme). Le test demandé
      // (p. 156) n'est pas fautif : la faute ne compte qu'une fois le test fait (réinitialisation déjà vue).
      { id: 'estop', pts: 10, evt: 'estop', si: (c, ev) => ev.compresseur && c.s.visite.has('reset-estop'), page: 171,
        t: e('Arrêt d’urgence utilisé pour arrêter le compresseur sans danger (il l’abîme, p. 171)', 'Emergency stop used to stop the running compressor with no danger (it damages it, p. 171)'),
        geste: e('Arrêter le compresseur avec son bouton : SYSTEM, couche Start, Compressor.', 'Stop the compressor with its own button: SYSTEM, Start layer, Compressor.') },
      // compresseur arrêté, le test déjà fait : rien ne le justifie non plus
      { ...F.estop, id: 'estop-sans-danger', si: (c, ev) => !ev.compresseur && c.s.visite.has('reset-estop'),
        geste: e('Le test est fait : utiliser les boutons de SYSTEM, couche Start, pour démarrer et arrêter.', 'The test is done: use the SYSTEM, Start layer buttons to start and stop.') },
      // AVIS p. 152 (main.js : événement au démarrage du compresseur, vanne d'eau fermée)
      { id: 'comp-sans-eau', pts: 10, evt: 'comp-sans-eau', page: 152,
        t: e('Compresseur démarré sans l’eau de la mine : ouvrir l’alimentation en eau avant (AVIS p. 152)', 'Compressor started without mine water: open the water supply first (NOTICE p. 152)') },
      PERSONNE,
    ],
  },
  {
    id: 'deplacer', page: 137, icone: '🚜',
    titre: e('Déplacer la foreuse jusqu’au trou', 'Tram the rig to the hole'),
    // Tram Enable est une commande de maintien en marche (p. 40) : tenu pendant tout le déplacement ; relâché, les
    // pointeurs disparaissent et le déplacement est désactivé (p. 138)
    desc: e('Vérifier que la zone est libre, avertir, passer en mode TRAM et amener la foreuse jusqu’au marquage orange du trou sans toucher les parois. Klaxonner de nouveau avant chaque reprise après un arrêt (p. 161, étape 7). Tenir Tram Enable (bouton du bas de la manette gauche, ou touche 5 ; à la souris, un clic le verrouille) pendant tout le déplacement et tirer la manette droite : l’unité vient vers vous ; relâché, le déplacement s’arrête.',
      'Check that the area is clear, warn people, select TRAM mode and bring the rig to the orange hole marking without touching the walls. Sound the horn again before moving off after each stop (p. 161, step 7). Hold Tram Enable (bottom button of the left joystick, or key 5; with the mouse, a click locks it) during the whole move and pull the right joystick: the unit comes towards you; released, tramming stops.'),
    regle: pente(),
    depart: 'transport', console: 'pret',
    etapes: [
      // zone : boutons du panneau de la mission à cette étape, un par côté à regarder (inspection-zone.js ; main.js,
      // ctx.zoneLibre : numéro d'ordre de la vérification parmi les événements, ctx.quand) ; l'avertissement compte s'il
      // suit la vérification (p. 161, étapes 4 puis 7)
      { zone: true, t: e('Vérifier que la zone est exempte de personnes et d’obstacles, devant et derrière la foreuse (p. 161, étape 4 ; p. 39), et le câble de 600 V déroulé, hors du passage des roues (p. 169, 228)', 'Check that the area is clear of people and obstacles, in front of and behind the rig (p. 161, step 4; p. 39), and that the 600 V cable is unwound and out of the way of the wheels (p. 169, 228)'), ok: (c) => !!c.zoneLibre, page: 161 },
      { t: e('Avertir avant de bouger : SYSTEM, couche Start, Horn (p. 125 ; p. 161, étape 7)', 'Warn before moving: SYSTEM, Start layer, Horn (p. 125; p. 161, step 7)'), ok: (c) => c.klaxon && (c.quand?.get('klaxon') ?? 0) > (c.zoneLibre || 0), page: 161 },
      { t: e('Passer en mode TRAM (touche Mode + manette gauche)', 'Select TRAM mode (Mode key + left joystick)'), ok: (c) => c.s.mode === 'tram', page: 124 },
      { t: e('Maintenir Tram Enable (bouton du bas de la manette gauche ou touche 5)', 'Hold Tram Enable (bottom button of the left joystick or key 5)'), ok: (c) => c.s.tramEnable, page: 138 },
      { t: e('Amener l’axe de forage au-dessus du marquage (à 30 cm près, limite du simulateur) ; klaxonner avant chaque reprise après un arrêt (p. 161, étape 7)', 'Bring the drill axis over the marking (within 30 cm, simulator limit); sound the horn before moving off after each stop (p. 161, step 7)'), ok: (c) => c.surCible(0.3) && Math.abs(c.etat.mouvement) < 0.02, page: 138 },
      { t: e('Relâcher Tram Enable : les pointeurs disparaissent, le déplacement est désactivé', 'Release Tram Enable: the pointers disappear, tramming is disabled'), ok: (c) => !c.s.tramEnable && c.surCible(0.3), page: 138 },
    ],
    fautes: [
      ZONE_MANQUE, ZONE_FAUX, SANS_ZONE, SANS_KLAXON, PAROI, PERSONNE, MAT_DRESSE, F.toit, VERROU,
      // justifié avec quelqu'un sur le trajet : l'aide pas encore écarté, ou marquage dépassé vers l'opérateur (p. 39)
      { ...ESTOP_MANETTES, si: (c) => !c.zone?.qui && c.ecartCible() < 1 },
    ],
  },
  {
    // foreuse arrivée au trou, avant de caler et de dresser le mât : sol et toit vérifiés d'abord (p. 168 : les
    // stabilisateurs se posent sur un sol ferme ; p. 35), panneaux affichés à l'arrivée (p. 168, 4.4.2). Mêmes fiches que
    // l'inspection, sur la personne, le terrain et les explosifs (p. 167)
    id: 'preparer', page: 168, icone: '🦺',
    titre: e('Préparer le poste de forage', 'Prepare the drilling site'),
    desc: e('La foreuse est arrivée au trou : mât couché, stabilisateurs relevés. Avant de caler la foreuse et de dresser le mât, vérifier la zone de travail et les protections, et essayer le câble de sécurité de l’avance (p. 41) : ouvrir chaque fiche, lire ce que la vérification a donné, puis dire si c’est en ordre ou à corriger.',
      'The rig has reached the hole: mast down, outriggers up. Before lowering the outriggers and raising the mast, check the work area and the protective equipment, and test the feed safety cable (p. 41): open each card, read what the check showed, then say whether it is in order or needs fixing.'),
    depart: 'au-trou', console: 'pret', inspection: true, points: POINTS_PREPARATION, defauts: [1, 2],
    reponses: { ok: e('En ordre', 'In order'), ko: e('À corriger d’abord', 'Fix first') },
    etapes: [
      { t: e('Vérifier les protections, le terrain, les trous ratés, le câble de sécurité de l’avance (à essayer avant chaque forage, p. 41), les panneaux et le lubrifiant du marteau (repères ou liste)', 'Check the protective equipment, the ground, misfires, the feed safety cable (to be tested before each drilling job, p. 41), the signs and the hammer lubricant (markers or list)'), ok: (c) => c.insp.faits >= POINTS_PREPARATION.length, page: 168 },
      { t: e('Rendre la liste : tout est en ordre, ou ce qu’il faut corriger est signalé', 'Hand in the list: everything is in order, or what must be fixed is reported'), ok: (c) => c.insp.rendu, page: 168 },
    ],
    fautes: [
      { id: 'prep-danger', pts: 25, repete: true, critique: true, evt: 'insp-manque', page: 167, si: (c, ev) => !!ev.critique,
        t: e('Danger pas signalé : ne pas installer la foreuse, ne pas forer (trou raté : p. 167 ; terrain et protections : p. 35 ; câble de sécurité : p. 41)', 'Danger not reported: do not set up the rig, do not drill (misfire: p. 167; ground and protective equipment: p. 35; safety cable: p. 41)') },
      { id: 'prep-oubli', pts: 25, repete: true, evt: 'insp-manque', page: 168, si: (c, ev) => !ev.critique,
        t: e('Oubli pas signalé : à corriger d’abord', 'Omission not reported: fix it first') },
      { id: 'insp-faux', pts: 10, repete: true, page: 168, t: e('Point en ordre signalé à corriger', 'Point in order reported as needing a fix'), evt: 'insp-faux' },
    ],
  },
  {
    id: 'mise-en-place', page: 139, icone: '📐',
    titre: e('Mettre le mât en place', 'Set up the mast'),
    desc: e('Sol et toit vérifiés, la foreuse est près du trou. Abaisser les stabilisateurs, dresser le mât, le pivoter à l’angle côte à côte demandé (Swing), le centrer sur le marquage par le glissement (Mast Slide), amener le pied du mât au sol, puis caler les élindes gauche et droite au sol et au toit.',
      'Ground and back (roof) checked, the rig is near the hole. Lower the outriggers, stand the mast up, swing it to the requested side-to-side angle (Swing), centre it on the marking with Mast Slide, bring the mast foot to the ground, then set the left and right stingers on the floor and the back (roof).'),
    // swingCible : angle côte à côte du trou (rad, signe de roll), tiré à chaque lancement (main.js) : le manuel
    // permet le trou angulaire, position « côte à côte » réglée par le pivotement du mât (p. 171, 4.4.8, étape 3)
    depart: 'sur-cible', console: 'pret', swingCible: 0, avis: AVIS.mat,
    etapes: [
      { t: e('Passer en mode SETUP', 'Select SETUP mode'), ok: (c) => c.s.mode === 'setup', page: 139 },
      // stabilisateurs avant gauche et droit séparés (p. 104 et 118), mêmes libellés sur les deux manettes (figure U140) :
      // chaque manette mène celui qui est de son côté pour l'opérateur face à l'unité (p. 138 ; pilote.js, PAR_COTE)
      { t: e('Couche Outrigger : abaisser les deux stabilisateurs avant (face à l’unité, chaque manette mène celui qui est de son côté)', 'Outrigger layer: lower both front outriggers (facing the unit, each joystick drives the one on its side)'), ok: (c) => c.v('outL') < 0.02 && c.v('outR') < 0.02, page: 140 },
      { t: e('Abaisser les stabilisateurs arrière', 'Lower the rear outriggers'), ok: (c) => c.v('jackL') < 0.02 && c.v('jackR') < 0.02, page: 140 },
      // mât arrêté dans la fenêtre, Dump relâché : un mât qui la traverse sans s'y arrêter (poussé jusqu'à 15° au-delà
      // de la verticale, p. 173) ne compte pas
      { t: e('Couche Feed : Dump Up jusqu’à 90° à l’écran (aiguille vers le bas, à 1,5° près, limite du simulateur), puis relâcher', 'Feed layer: Dump Up to 90° on the screen (needle pointing down, within 1.5°, simulator limit), then release'), ok: (c) => matVertical(c) && !dumpTenu(c), page: 139 },
      // valeur affichée : |roll| − 90 (pilote.js) ; aiguille du cadran à droite du bas pour roll > 0 (swingAig = 90 − roll)
      { t: TEXTE_SWING, ok: (c) => swingBon(c), page: 139 },
      // glissement du mât (p. 171, 4.4.8, étape 1 ; p. 172 : « facilite le positionnement final du mât sur le trou ») ;
      // fait après le Swing, qui déplace aussi le point où l'axe coupe le sol ; 5 cm : valeur du simulateur (le manuel
      // n'en donne pas)
      // Mast Slide ne corrige que l'écart latéral (l'écart dans l'axe de la machine relève du déplacement, à 30 cm près)
      { t: e('Couche Feed, Mast Slide : centrer l’axe de forage sur le marquage, de côté, à 5 cm près (limite du simulateur ; p. 171, étape 1 ; p. 98, 172)', 'Feed layer, Mast Slide: centre the drill axis sideways on the marking, within 5 cm (simulator limit; p. 171, step 1; p. 98, 172)'), ok: (c) => axeCentre(c), page: 171 },
      // pied du mât au sol, mât resté dressé (p. 171)
      { t: e('Feed Extend jusqu’au contact du sol (Dump toujours à 90°, à 1,5° près, limite du simulateur)', 'Feed Extend until it touches the ground (Dump still at 90°, within 1.5°, simulator limit)'), ok: (c) => c.sol() < 0.03 && matVertical(c), page: 171 },
      // élindes gauche et droite indépendantes (p. 176) : les quatre calées contre le roc (p. 171, étape 5 ; p. 176), le
      // pied du mât resté au sol (p. 175) ; c.contact : appui posé et patin qui touche encore (main.js)
      { t: e('Couche Stinger : les deux élindes inférieures au sol (chaque manette mène celle de son côté)', 'Stinger layer: both lower stingers on the floor (each joystick drives the one on its side)'), ok: (c) => c.contact('stingDnL') && c.contact('stingDnR'), page: 140 },
      { t: e('Les deux élindes supérieures au toit, le pied du mât et les élindes inférieures restant au sol', 'Both upper stingers against the back (roof), with the mast foot and the lower stingers still on the floor'),
        ok: (c) => ['stingUpL', 'stingUpR', 'stingDnL', 'stingDnR'].every((a) => c.contact(a)) && c.sol() < 0.03, page: 171 },
    ],
    fautes: [
      { id: 'mat-avant-stab', pts: 20, page: 37, t: e('Mât relevé sans que tous les stabilisateurs soient au sol (p. 37)', 'Mast raised while not all outriggers were on the ground (p. 37)'),
        geste: e('Stabilisateurs avant et arrière au sol d’abord (couche Outrigger), puis Dump Up ; ils y restent tant que le mât est dressé.', 'Front and rear outriggers on the ground first (Outrigger layer), then Dump Up; they stay there while the mast is up.'), veille: (c) => c.v('tilt') < 70 * DEG && ['outL', 'outR', 'jackL', 'jackR'].some((b) => c.v(b) > 0.05) },
      F.toit, PERSONNE, ESTOP_MANETTES,
      { id: 'axe', pts: 15, page: 171, t: e('Axe de forage à plus de 30 cm du marquage (limite du simulateur ; Mast Slide, p. 171, étape 1)', 'Drill axis more than 30 cm from the marking (simulator limit; Mast Slide, p. 171, step 1)'), fin: (c) => !c.surCible(0.3),
        geste: e('Ramener l’axe sur le marquage avec Mast Slide avant de poser le pied du mât.', 'Bring the axis back over the marking with Mast Slide before setting the mast foot down.') },
      // mât dérangé après l'étape verte : la faute donne l'écart mesuré (étape 5, Swing ; étape 6, centrage)
      { id: 'axe-cote', pts: 20, page: 171, fin: (c, p) => p.etape >= 6 && c.surCible(0.3) && !axeCentre(c, JEU_FIN.axe), t: e('Axe de forage laissé à plus de 5 cm du marquage, de côté (limite du simulateur ; Mast Slide, p. 171, étape 1)', 'Drill axis left more than 5 cm sideways from the marking (simulator limit; Mast Slide, p. 171, step 1)'),
        valeur: (c) => { const x = Math.round(100 * Math.abs(c.ecartLateral())); return e(`${x} cm`, `${x} cm`); },
        geste: e('Avant de caler les élindes, vérifier de nouveau l’axe et le recentrer avec Mast Slide (p. 242, étape 4).', 'Before setting the stingers, check the axis again and re-centre it with Mast Slide (p. 242, step 4).') },
      { id: 'swing-fin', pts: 20, page: 171, fin: (c, p) => p.etape >= 5 && !swingBon(c, JEU_FIN.swing), t: e('Mât laissé à plus de 1° de l’angle Swing demandé (limite du simulateur ; p. 171, étape 3)', 'Mast left more than 1° from the requested Swing angle (simulator limit; p. 171, step 3)'),
        valeur: (c) => { const x = (Math.abs(c.v('roll') - (c.def?.swingCible ?? 0)) / DEG).toFixed(1); return e(`${x.replace('.', ',')}° d’écart`, `${x}° off`); },
        geste: e('Avant de caler les élindes, relire Swing à l’écran et ramener le mât à l’angle demandé (p. 242, étape 4).', 'Before setting the stingers, read Swing on the screen again and bring the mast back to the requested angle (p. 242, step 4).') },
      { id: 'hors-verticale', pts: 15, page: 139, t: e('Mât hors de la verticale à la fin (Dump pas à 90° à 1,5° près, limite du simulateur)', 'Mast off vertical at the end (Dump not within 1.5° of 90°, simulator limit)'), fin: (c) => !matVertical(c),
        geste: e('Couche Feed : Dump Up ou Dump Down jusqu’à 90° à l’écran, puis relâcher.', 'Feed layer: Dump Up or Dump Down to 90° on the screen, then release.') },
      VERROU,
    ],
  },
  {
    id: 'forer', page: 232, icone: '⛏',
    titre: e('Amorcer le trou et forer le marteau', 'Collar the hole and drill the hammer down'),
    desc: e('Mât en place sur le trou, marteau rangé dans le centreur, roche dure à mi-dure. L’eau, l’abaissement et la rotation sont encore réglés pour un autre trou : les reprendre. Régler la profondeur prédéfinie, puis suivre la procédure de forage manuel : guide-mèche fermé sur le marteau, air de collier et eau, avance lente jusqu’au roc avec un faible abaissement, remise à zéro de la profondeur du trou, rotation lente jusqu’au collier de roche, puis air de forage et Drill Lock, réglage du poids et de la rotation, jusqu’en fin de course de l’avance.',
      'Mast set over the hole, hammer stored in the centralizer, hard to medium-hard rock. Water, pulldown and rotation are still set for another hole: set them again. Set the preset depth, then follow the manual drilling procedure: centralizer closed on the hammer, collar air and water, slow feed to the rock with low pulldown, hole depth reset, slow rotation until a rock collar forms, then drill air and Drill Lock, weight and rotation settings, to the end of the feed stroke.'),
    // réglages de la console laissés par le trou précédent (elle les garde : p. 145, 146 et 202, remarque de l'étape 15)
    reglages: { debitEau: 20, pulldown: 30, holdback: 0, rotationVitesse: 90 },
    // presetCible : profondeur du trou à forer (pi), réglée dans Hole Configuration (p. 137 ; départ de la console à 40)
    depart: 'forage', console: 'pret', presetCible: 36, avis: AVIS.rotation,
    etapes: [
      // p. 137 : nommer le trou, définir la profondeur à forer (manette gauche : champ, puis valeur)
      { t: e('SYSTEM, couche Hole Configuration : régler Preset Depth à 36 pi (manette gauche)', 'SYSTEM, Hole Configuration layer: set Preset Depth to 36 ft (left joystick)'), ok: (c) => c.s.preset === c.def?.presetCible, page: 137 },
      { t: e('Passer en mode DRILL', 'Select DRILL mode'), ok: (c) => c.s.mode === 'drill', page: 232 },
      { t: e('Couche Glissement/Guide-mèche : fermer les mâchoires sur le marteau (Centralizer In)', 'Slip/Centralizer layer: close the jaws on the hammer (Centralizer In)'), ok: (c) => c.e.guide < 0.008, page: 232 },
      { t: e('Activer le forage manuel (Manual Drilling)', 'Turn on Manual Drilling'), ok: (c) => c.s.manual, page: 233 },
      { t: e('Activer l’air de collier (Collar Air)', 'Turn on Collar Air'), ok: (c) => c.s.collar, page: 233 },
      // p. 233, étape 6 ; débit lu à l'écran (couche Carousel/Water, p. 146)
      { t: e('Ouvrir l’eau (Water), couche Carrousel/Eau : débit à 40 % ou plus (8 l/min au moins, p. 186)', 'Turn on the water (Water), Carousel/Water layer: flow at 40% or more (at least 8 l/min, p. 186)'), ok: (c) => c.s.eau && c.s.debitEau >= REGLAGES.eau, page: 233 },
      { t: e('Couche Abaissement/Retenue : faible abaissement (Pulldown Decrease), 5 % ou moins', 'Pulldown/Holdback layer: low pulldown (Pulldown Decrease), 5% or less'), ok: (c) => c.s.pulldown <= REGLAGES.faible || !!c.e.trou, page: 233 },
      { t: e('Avancer lentement jusqu’au roc : la percussion commence', 'Feed forward slowly to the rock: percussion starts'), ok: (c) => c.e.percussion || c.e.trou, page: 233 },
      // p. 137 : avancer le foret au contact de la surface, puis Reset Hole Depth ; la profondeur affichée et la profondeur
      // prédéfinie partent de là (train.js, origine). Remise à zéro faite avant le contact : elle est à refaire (resetAuRoc)
      { t: e('Taillant au contact du roc : SYSTEM, couche Hole Configuration, Reset Hole Depth (p. 137)', 'Bit touching the rock: SYSTEM, Hole Configuration layer, Reset Hole Depth (p. 137)'), ok: (c) => c.e.resetAuRoc, page: 137 },
      { t: e('Tourner lentement en avançant jusqu’au collier de roche (25 cm)', 'Rotate slowly while feeding until a rock collar forms (25 cm)'), ok: (c) => c.e.collet, page: 233 },
      { t: e('Activer l’air de forage (Drill Air)', 'Turn on Drill Air'), ok: (c) => c.s.air, page: 233 },
      { t: e('Rotation et avance vers l’avant maintenues, puis Drill Lock', 'Hold rotation and feed forward, then Drill Lock'), ok: (c) => c.s.lock || c.vu('fin-course'), page: 233 },
      // p. 233, étapes 10 et 13 ; bandeau d'état : charge (abaissement + poids − retenue) et rotation réglées
      { t: e('Drill Lock actif : augmenter l’abaissement (Pulldown Increase) jusqu’à 10 500 N environ sur le taillant (marteau de 4 po à 24 bar, p. 184)', 'Drill Lock on: raise the pulldown (Pulldown Increase) to about 10,500 N on the bit (4 in hammer at 24 bar, p. 184)'), ok: (c) => chargeBonne(c) || c.vu('fin-course'), page: 233 },
      { t: e('Drill Lock actif : régler la rotation entre 45 et 52 tr/min (manette droite, Rotation Decrease ou Increase) : roche dure à mi-dure', 'Drill Lock on: set the rotation between 45 and 52 rpm (right joystick, Rotation Decrease or Increase): hard to medium-hard rock'), ok: (c) => rotationBonne(c) || c.vu('fin-course'), page: 183 },
      { t: e('Forer jusqu’en fin de course de l’avance', 'Drill to the end of the feed stroke'), ok: (c) => c.vu('fin-course'), page: 233 },
      { t: e('Désactiver Drill Lock : l’avance recule pendant deux secondes', 'Turn Drill Lock off: the feed backs off for two seconds'), ok: (c) => !c.s.lock && c.apres('recul', 'fin-course') && c.train.E.recul === 0, page: 233 },
      // p. 233, étape 16 : après le recul, ajuster l'avance à la main (train.js, ajuste) jusqu'aux méplats alignés
      { t: e('Ajuster l’avance à la main : méplats de l’embout du marteau alignés sur la plaque coulissante', 'Adjust the feed by hand: hammer top sub flats aligned with the slip plate'), ok: (c) => c.e.aligne && c.e.ajuste, page: 233 },
      // p. 200, étapes 1 à 3 : aligner les méplats, arrêter la rotation et rincer le trou, puis couper l'eau et l'air.
      // Le manuel ne donne pas de durée de rinçage : RINCAGE, valeur du simulateur (train.js), dite comme telle.
      { t: e(`Rotation arrêtée, taillant décollé du fond : laisser l’air rincer le trou ${RINCAGE} secondes (durée du simulateur, le manuel n’en donne pas)`, `Rotation stopped, bit off bottom: let the air flush the hole for ${RINCAGE} seconds (simulator duration, the manual gives none)`), ok: (c) => c.e.rince >= RINCAGE, page: 200 },
      { t: e('Couper l’eau, puis l’air', 'Turn off the water, then the air'), ok: (c) => !c.s.eau && !c.s.air && !c.s.collar, page: 204 },
    ],
    fautes: [F.guideOuvert, F.approche, F.airTot, F.aSec, F.tropPoids, F.reglages, F.jointLache, F.eauAir, F.eauAvantAir, F.manoeuvre, F.matTrain, F.toit, F.estop],
  },
  {
    id: 'ajouter', page: 200, icone: '🔩',
    titre: e('Ajouter une tige', 'Add a drill rod'),
    desc: e('Le marteau est foré sur toute la course, méplats alignés sur la plaque, eau et air coupés ; la tige 1 attend dans les pinces du bras. L’ajouter avec la plaque coulissante, le bras et Makeup/Breakout, reprendre le forage jusqu’en fin de course, puis relire les angles du mât.',
      'The hammer has been drilled down the full stroke, flats aligned with the slip plate, water and air off; rod 1 waits in the arm clamp. Add it with the slip plate, the arm and Makeup/Breakout, resume drilling to the end of the stroke, then read the mast angles again.'),
    depart: 'fin-marteau', console: 'pret', avis: AVIS.tiges,
    // réglages du marteau (« Amorcer le trou et forer le marteau »), que la foreuse reprend (p. 233, étape 22)
    reglages: { debitEau: 44, pulldown: 9, holdback: 0, rotationVitesse: 70 },
    etapes: [
      { t: e('Couche Glissement/Guide-mèche : engager la plaque coulissante sur les méplats (Slip In)', 'Slip/Centralizer layer: engage the slip plate on the flats (Slip In)'), ok: (c) => c.e.plaque === 'engagee', page: 200 },
      { t: e('Désactiver le forage manuel, activer Makeup/Breakout', 'Turn Manual Drilling off, turn Makeup/Breakout on'), ok: (c) => !c.s.manual && c.s.makeup, page: 201 },
      { t: e('Breakout (tirer la manette droite) jusqu’à ce que la tête soit dévissée du marteau', 'Breakout (pull the right joystick) until the head is unscrewed from the hammer'), ok: (c) => !c.e.td, page: 201 },
      { t: e('Désactiver Makeup/Breakout, avance en marche arrière jusqu’à STAGE 2', 'Turn Makeup/Breakout off, feed reverse until STAGE 2'), ok: (c) => c.e.stage === 2 && !c.s.makeup, page: 201 },
      { t: e('Couche Bras/Pince : pinces serrées, rentrer le bras (Arm In) : tige sur l’axe', 'Arm/Clamp layer: clamp closed, Arm In: rod on the drill axis'), ok: (c) => c.e.bras < 0.01 && c.e.axe.some((a) => a.id === 1), page: 201 },
      { t: e('Avancer jusqu’à la tige, puis Makeup : tête vissée sur la tige', 'Feed down to the rod, then Makeup: head made up on the rod'), ok: (c) => c.e.td?.id === 1 && c.e.td.eng >= 1, page: 201 },
      // p. 202, étapes 10 à 12 : pinces légèrement ouvertes, bras sur l'axe, elles guident la tige pendant la descente
      // et le vissage du raccordement final ; elles ne s'ouvrent complètement qu'à l'étape 13
      { t: e('Desserrer légèrement les pinces : elles guident la tige', 'Loosen the clamp slightly: it guides the rod'), ok: (c) => c.e.bras < 0.01 && c.e.pinceSur === 1 && c.e.pince === 'guide', page: 202 },
      { t: e('Pinces toujours en guidage : descendre jusqu’au filet du marteau, puis Makeup : joint serré', 'Clamp still guiding: lower onto the hammer thread, then Makeup: joint made up'), ok: (c) => c.e.axe.find((a) => a.id === 1)?.bas?.eng >= 1 && c.e.bras < 0.01 && c.e.pinceSur === 1 && c.e.pince === 'guide', page: 202 },
      // n'importe quelle tige du carrousel convient (le manuel ne désigne pas d'alvéole) : un apprenant qui tourne le
      // carrousel vers l'extérieur, ou de deux alvéoles, prend la tige 17 ou 3 ; exiger la tige 2 le bloquait ici
      { t: e('Pinces ouvertes, bras sorti, carrousel tourné : tige suivante serrée dans les pinces', 'Clamp open, Arm Out, carousel rotated: next rod clamped'), ok: (c) => c.e.bras > 0.99 && c.e.pinceSur > 1 && c.e.pince === 'serree', page: 202 },
      { t: e('Forage manuel ; avance en marche arrière pour soulager la plaque, puis la dégager (Slip Out)', 'Manual Drilling; feed reverse to take the weight off the plate, then Slip Out'), ok: (c) => c.e.plaque === 'ouverte', page: 202 },
      // trou vers le bas : la tige ajoutée pèse sur le taillant (p. 234, remarque de l'étape 26)
      { t: e('Couche Abaissement/Retenue : augmenter un peu la retenue (Holdback Increase) pour compenser le poids de la tige ajoutée', 'Pulldown/Holdback layer: raise the holdback a little (Holdback Increase) to offset the weight of the added rod'), ok: (c) => c.s.holdback > 0 && chargeBonne(c), page: 234 },
      { t: e('Air de forage, eau ; rotation et avance jusqu’au contact : percussion', 'Drill air, water; rotation and feed down to contact: percussion'), ok: (c) => c.e.percussion && c.s.air && c.s.eau, page: 202 },
      { t: e('Drill Lock, puis forer jusqu’en fin de course', 'Drill Lock, then drill to the end of the stroke'), ok: (c) => c.vu('fin-course'), page: 234 },
      { t: e('Désactiver Drill Lock : l’avance recule pendant deux secondes', 'Turn Drill Lock off: the feed backs off for two seconds'), ok: (c) => !c.s.lock && c.apres('recul', 'fin-course') && c.train.E.recul === 0, page: 233 },
      // p. 242, étapes 4 et 5 : angles vérifiés une fois le trou positionné, puis de nouveau après la première tige. Ils
      // s'affichent en mode SETUP (U139). Trou dévié : avance relevée du trou avant de réaligner (p. 238)
      { t: e('Première tige forée : mode SETUP, relire les angles Dump et Swing à l’écran, sans bouger le mât (p. 242, étape 5)', 'First rod drilled: SETUP mode, read the Dump and Swing angles on the screen again, without moving the mast (p. 242, step 5)'), ok: (c) => c.s.mode === 'setup', page: 242 },
      { t: e('Angles inchangés : mode DRILL, prêt pour la tige suivante. Sinon : remonter le train, relever l’avance, puis réaligner (p. 238) ; ne jamais bouger le mât avec le train dans le trou (p. 171)', 'Angles unchanged: DRILL mode, ready for the next rod. Otherwise: pull the string, lift the feed, then realign (p. 238); never move the mast with the string in the hole (p. 171)'), ok: (c) => c.s.mode === 'drill', page: 238 },
    ],
    fautes: [F.chargee, F.chute, F.aSec, F.tropPoids, F.jointLache, F.cannelure, F.eauAir, F.eauAvantAir, F.manoeuvre, F.matTrain, F.toit, F.estop,
      // guidage jugé au début du vissage du raccordement final (tige 1 sur le marteau), pas après coup : les pinces,
      // bras sur l'axe, guident la tige pendant la descente et le vissage (p. 202, étapes 10 à 12) et ne s'ouvrent
      // complètement qu'à l'étape 13. État relu à l'événement (c.e date du pas précédent).
      { id: 'sans-guidage', pts: 10, evt: 'engage', page: 202,
        geste: e('Bras sur l’axe, desserrer légèrement les pinces : elles guident la tige pendant la descente et le vissage.', 'Arm on the axis, loosen the clamp slightly: it guides the rod while lowering and making up.'),
        si: (c, ev) => { const x = c.train.etat(); return ev.item === 0 && ev.dessus === 1 && !(x.bras < 0.01 && x.pinceSur === 1 && x.pince === 'guide'); },
        t: e('Raccordement final vissé sans que les pinces guident la tige (p. 202, étapes 10 à 12)', 'Final connection made up without the clamp guiding the rod (p. 202, steps 10 to 12)') }],
  },
  {
    id: 'remonter', page: 204, icone: '⬆',
    titre: e('Remonter le train de tiges', 'Pull the drill string'),
    desc: e('Le trou est foré : marteau et deux tiges dans le trou, méplats de la tige 2 alignés sur la plaque, rotation arrêtée, eau et air encore ouverts (le trou se rince), forage manuel actif. Couper l’eau puis l’air, désactiver le forage manuel, désaccoupler chaque tige avec la rotation inverse et le piston cannelé, la ranger au carrousel, remonter le marteau dans le centreur, puis rentrer les élindes.',
      'The hole is drilled: hammer and two rods in the hole, rod 2 flats aligned with the slip plate, rotation stopped, water and air still on (the hole is being flushed), Manual Drilling on. Turn off the water then the air, turn Manual Drilling off, break out each rod with reverse rotation and the spline piston, store it in the carousel, raise the hammer into the centralizer, then retract the stingers.'),
    // départ : état laissé par la p. 204, étapes 1-2 (méplats alignés, rotation arrêtée, trou rincé ; main.js)
    depart: 'fore', tiges: 2, console: 'pret', avis: AVIS.tiges,
    etapes: [
      { t: e('Couper l’eau, puis l’air (p. 204, étapes 2-3)', 'Turn off the water, then the air (p. 204, steps 2-3)'), ok: (c) => !c.s.eau && !c.s.air && !c.s.collar, page: 204 },
      { t: e('Mode DRILL, forage manuel désactivé (p. 204, étape 4)', 'DRILL mode, Manual Drilling off (p. 204, step 4)'), ok: (c) => c.s.mode === 'drill' && !c.s.manual && !c.s.accrafeed, page: 204 },
      { t: e('Plaque coulissante engagée sur les méplats de la tige 2 (Slip In)', 'Slip plate engaged on the flats of rod 2 (Slip In)'), ok: (c) => c.e.plaqueSur === 2, page: 204 },
      { t: e('Rotation inverse de 60 à 90° (pas plus d’un quart de tour) : joint de la tête cassé', 'Reverse rotation of 60 to 90° (no more than a quarter turn): head joint broken'), ok: quartFait, page: 205 },
      { t: e('Engager le piston cannelé (Spline Piston) : un déclic', 'Engage the spline piston (Spline Piston): a click'), ok: (c) => c.e.spline, page: 205 },
      { t: e('Dégager la plaque, relever le train jusqu’aux méplats de la tige 1, réengager la plaque', 'Slip Out, raise the string to the flats of rod 1, Slip In again'), ok: (c) => c.e.plaqueSur === 1, page: 206 },
      { t: e('Pinces ouvertes, alvéole vide au transfert (Carousel Rotate Out)', 'Clamp open, empty slot at the transfer position (Carousel Rotate Out)'), ok: (c) => c.e.pinceSur === null && c.e.o >= 1 && !c.e.alveolePleine, page: 206 },
      { t: e('Bras rentré sur la tige 2, pinces serrées puis légèrement desserrées', 'Arm In on rod 2, clamp closed then slightly loosened'), ok: (c) => c.e.bras < 0.01 && c.e.pinceSur === 2 && c.e.pince === 'guide', page: 206 },
      { t: e('Rotation inverse puis Breakout : joint inférieur (tige 2 – tige 1) séparé', 'Reverse rotation then Breakout: lower joint (rod 2 – rod 1) separated'), ok: (c) => c.vu('separe-train'), page: 207 },
      { t: e('Avance jusqu’à STAGE 1, piston cannelé désengagé, pinces serrées', 'Feed to STAGE 1, spline piston off, clamp closed'), ok: (c) => c.e.stage === 1 && !c.s.spline && c.e.pince === 'serree', page: 207 },
      { t: e('Breakout : tête séparée de la tige 2, puis avance jusqu’à STAGE 2', 'Breakout: head separated from rod 2, then feed to STAGE 2'), ok: (c) => !c.e.td && c.e.stage === 2, page: 207 },
      { t: e('Bras sorti, pinces ouvertes : tige 2 rangée au carrousel', 'Arm Out, clamp open: rod 2 stored in the carousel'), ok: (c) => c.rangees.includes(2), page: 207 },
      { t: e('Abaisser la tête sur la tige 1, Makeup : tête vissée', 'Lower the head onto rod 1, Makeup: head made up'), ok: (c) => c.e.td?.id === 1 && c.e.td.eng >= 1, page: 207 },
      { t: e('Répéter pour la tige 1 : tige rangée, tête vissée sur le marteau', 'Repeat for rod 1: rod stored, head made up on the hammer'), ok: (c) => c.rangees.includes(1) && c.e.td?.id === 0 && c.e.td.eng >= 1, page: 207 },
      // marteau gardé vissé à la tête, taillant sous les racleurs (p. 189, étapes 11 et 12) ; la p. 194 (retrait
      // manuel du marteau, qu'on laisse tomber au sol) ne s'applique pas ici
      { t: e('Soulager et dégager la plaque, remonter le marteau dans le centreur', 'Take the weight off and release the plate, raise the hammer into the centralizer'), ok: (c) => c.e.marteauRange, page: 189 },
      // élindes gauche et droite indépendantes (p. 176) : chaque manette mène celle de son côté (p. 138 ; pilote.js, PAR_COTE)
      { t: e('Mode SETUP, couche Stinger : rentrer les quatre élindes (les deux manettes)', 'SETUP mode, Stinger layer: retract all four stingers (both joysticks)'), ok: (c) => ['stingUpL', 'stingUpR', 'stingDnL', 'stingDnR'].every((b) => c.v(b) < 0.02), page: 140 },
    ],
    fautes: [F.eauAir, F.quartTour, F.cannelure, F.chute, F.chargee, F.manoeuvre, F.matTrain, F.toit, F.estop],
  },
  {
    // repli : ordre inverse de la mise en place (p. 171, 4.4.8) jusqu'à la position de déplacement (p. 161), puis
    // stationnement (p. 176-177) et arrêt par les boutons (p. 171, étape 6 ; p. 121)
    id: 'replier', page: 176, icone: '📦',
    titre: e('Replier et finir le quart', 'Pack up and end the shift'),
    desc: e('Le trou est fini, le train de tiges est rangé, l’eau et l’air sont coupés. Rentrer les élindes, relever le pied du mât, coucher le mât sur son support, relever les stabilisateurs. Vérifier la zone, avertir, puis reculer pour dégager le trou. Stationner : stabilisateurs au sol, compresseur et pompe arrêtés avec leur bouton, console éteinte. Règles de stationnement de la mine d’abord (p. 176). En pente : contre la paroi (p. 177, étape 2), jamais à plus de 15° vers l’avant ou de 5° de côté (p. 36). Sur la machine : frein de stationnement serré avant les stabilisateurs (p. 177, étape 3) ; à la fin, interrupteur principal et coupe-batterie (étapes 8 et 9).',
      'The hole is finished, the drill string is stored, water and air are off. Retract the stingers, raise the mast foot, lay the mast on its support, raise the outriggers. Check the area, warn people, then back up to clear the hole. Park: outriggers down, compressor and pump stopped with their own buttons, console off. The mine’s parking rules come first (p. 176). On a slope: against the wall (p. 177, step 2), never more than 15° forward or 5° sideways (p. 36). On the rig: parking brake applied before the outriggers (p. 177, step 3); at the end, main switch and battery disconnect (steps 8 and 9).'),
    depart: 'train-range', tiges: 2, console: 'pret', avis: AVIS.mat,
    etapes: [
      { t: e('Passer en mode SETUP', 'Select SETUP mode'), ok: (c) => c.s.mode === 'setup', page: 139 },
      { t: e('Couche Stinger : rentrer les deux élindes supérieures (chaque manette mène celle de son côté)', 'Stinger layer: retract both upper stingers (each joystick drives the one on its side)'), ok: (c) => c.v('stingUpL') < 0.02 && c.v('stingUpR') < 0.02, page: 176 },
      { t: e('Rentrer les deux élindes inférieures', 'Retract both lower stingers'), ok: (c) => c.v('stingDnL') < 0.02 && c.v('stingDnR') < 0.02, page: 176 },
      { t: e('Couche Feed, Feed Retract : décoller le pied du mât du sol, sans monter le haut du mât jusqu’au toit', 'Feed layer, Feed Retract: lift the mast foot off the ground, without raising the top of the mast up to the back (roof)'), ok: (c) => c.v('ext') >= PIED_LEVE, page: 175 },
      { t: e('Dump Down : coucher le mât jusqu’à ce qu’il repose sur son support', 'Dump Down: lay the mast down until it rests on its support'), ok: (c) => c.pilote.matPose(), page: 161 },
      { t: e('Couche Outrigger : relever à fond les deux stabilisateurs avant (p. 161, étape 1)', 'Outrigger layer: raise both front outriggers fully (p. 161, step 1)'), ok: (c) => c.pilote.matPose() && stabHaut(c, 'outL') && stabHaut(c, 'outR'), page: 161 },
      { t: e('Relever à fond les stabilisateurs arrière', 'Raise the rear outriggers fully'), ok: (c) => c.pilote.matPose() && STABS.every((b) => stabHaut(c, b)), page: 161 },
      { zone: true, t: e('Vérifier que la zone est exempte de personnes et d’obstacles, surtout derrière la foreuse (p. 161, étape 4 ; p. 39)', 'Check that the area is clear of people and obstacles, above all behind the rig (p. 161, step 4; p. 39)'), ok: (c) => !!c.zoneLibre, page: 161 },
      { t: e('Avertir avant de bouger : SYSTEM, couche Start, Horn (p. 161, étape 7)', 'Warn before moving: SYSTEM, Start layer, Horn (p. 161, step 7)'), ok: (c) => c.klaxon && (c.quand?.get('klaxon') ?? 0) > (c.zoneLibre || 0), page: 161 },
      { t: e('Mode TRAM, Tram Enable tenu : reculer (Tram Reverse) pour dégager le trou, à l’écart de la circulation (p. 177, étape 1)', 'TRAM mode, Tram Enable held: back up (Tram Reverse) to clear the hole, away from traffic (p. 177, step 1)'), ok: (c) => trouDegage(c) && c.pilote.matPose(), page: 177 },
      { t: e('Relâcher Tram Enable : le déplacement est désactivé', 'Release Tram Enable: tramming is disabled'), ok: (c) => !c.s.tramEnable && Math.abs(c.etat.mouvement) < 0.02, page: 138 },
      // le frein de stationnement est un bouton du tableau de bord de la cabine (p. 163, 164), pas de la télécommande : dit, pas simulé
      { t: e('Stationner : sur la machine, frein de stationnement serré d’abord (p. 177, étape 3 ; pas simulé). Puis mode SETUP, couche Outrigger : abaisser les quatre stabilisateurs (étape 4)', 'Park: on the rig, parking brake applied first (p. 177, step 3; not simulated). Then SETUP mode, Outrigger layer: lower all four outriggers (step 4)'), ok: (c) => STABS.every((b) => c.v(b) < 0.02), page: 177 },
      { t: e('Arrêter le compresseur avec son bouton (SYSTEM, couche Start, Compressor), pas avec l’arrêt d’urgence (p. 171, étape 6)', 'Stop the compressor with its own button (SYSTEM, Start layer, Compressor), not with the emergency stop (p. 171, step 6)'), ok: (c) => sansUrgence(c) && !c.s.compresseur, page: 171 },
      { t: e('Arrêter la pompe hydraulique avec son bouton (Hydraulic Pump)', 'Stop the hydraulic pump with its own button (Hydraulic Pump)'), ok: (c) => sansUrgence(c) && !c.s.compresseur && !c.s.pompe, page: 171 },
      { t: e('Éteindre la console (interrupteur marche/arrêt)', 'Turn the console off (on/off switch)'), ok: (c) => !c.s.power && !c.s.estop, page: 121 },
    ],
    fautes: [
      // c'est l'arrêt de fin de quart qui est évalué : fait autrement que par les boutons, le scénario n'est pas réussi
      { id: 'estop', pts: 35, evt: 'estop', page: 171,
        t: e('Arrêt d’urgence utilisé pour arrêter la foreuse sans danger : il abîme le compresseur (p. 171, étape 6 ; p. 46)', 'Emergency stop used to stop the rig with no danger: it damages the compressor (p. 171, step 6; p. 46)'),
        geste: e('Arrêter le compresseur, puis la pompe, chacun avec son bouton : SYSTEM, couche Start, Compressor et Hydraulic Pump.', 'Stop the compressor, then the pump, each with its own button: SYSTEM, Start layer, Compressor and Hydraulic Pump.') },
      { ...F.consoleAvant, pts: 35 },
      { id: 'stab-avant-mat', pts: 20, page: 101, t: e('Stabilisateurs relevés avant que le mât soit couché : ils soutiennent la foreuse et la gardent de niveau (p. 101, 168)', 'Outriggers raised before the mast was laid down: they support the rig and keep it level (p. 101, 168)'),
        geste: e('Coucher d’abord le mât sur son support (Dump Down), puis relever les stabilisateurs.', 'Lay the mast on its support first (Dump Down), then raise the outriggers.'), veille: (c) => c.v('tilt') < 70 * DEG && STABS.some((b) => c.v(b) > 0.05) },
      ZONE_MANQUE, ZONE_FAUX, SANS_ZONE, SANS_KLAXON, PAROI, PERSONNE, MAT_DRESSE, F.toit, VERROU,
    ],
  },
  {
    // trou qui se bloque en terrain fracturé (p. 239 à 241 ; train.js, bloquer) : signes, percussion coupée, avance reculée
    // en tournant, trou nettoyé, reprise
    id: 'blocage', page: 241, icone: '🕳️',
    titre: e('Dégager un trou qui se bloque', 'Clear a hole that is blocking up'),
    desc: e('Forage en cours. Un peu plus bas, la roche est fracturée : le trou va se bloquer. Surveiller les débris qui sortent du trou et la pression de rotation. Au premier signe : couper la percussion, réduire l’air, reculer doucement l’avance en gardant la rotation, nettoyer le trou, former un collet, puis reprendre (p. 239 à 241).',
      'Drilling in progress. A little deeper, the rock is fractured: the hole is going to block up. Watch the cuttings coming out of the hole and the rotation pressure. At the first sign: stop the percussion, reduce the air, reverse the feed gently while keeping the rotation on, clean the hole, form a collar, then resume (p. 239 to 241).'),
    depart: 'forage-en-cours', console: 'pret', fracture: true,
    etapes: [
      // p. 240 : une hausse de la pression de rotation indique un blocage ; p. 241 : débris qui diminuent, inverser l'avance
      // et désactiver l'impact immédiatement (Drill Lock coupé, la percussion s'arrête : p. 233, étape 15)
      { t: e('Surveiller les débris et la pression de rotation. Débris qui diminuent, pression qui monte : désactiver Drill Lock tout de suite, la percussion s’arrête (p. 240, 241)', 'Watch the cuttings and the rotation pressure. Fewer cuttings, rising pressure: turn Drill Lock off at once, the percussion stops (p. 240, 241)'), ok: (c) => c.vu('blocage') && !c.s.lock, page: 241 },
      // p. 241 : air de rinçage réduit quand le foret recule dans une roche fracturée, ou coupé. À pleine capacité, il détache la
      // roche, forme une cavité et tasse le bouchon. Réduit : air de collier (p. 237) ; coupé : l'eau d'abord (p. 204, étape 3)
      { t: e('Réduire l’air avant de reculer : Collar Air à la place de Drill Air, ou couper l’eau, puis l’air. À fond, l’air creuse la roche fracturée et tasse le bouchon (p. 241)', 'Reduce the air before reversing: Collar Air instead of Drill Air, or turn off the water, then the air. At full capacity, the air hollows out the fractured rock and packs the blockage (p. 241)'), ok: (c) => c.vu('blocage') && !c.s.air, page: 241 },
      // 15 cm : valeur du simulateur (le manuel n'en donne pas), au-delà du recul automatique de deux secondes
      { t: e('Reculer doucement l’avance en gardant la rotation : taillant décollé du fond de 15 cm ou plus (distance du simulateur, le manuel n’en donne pas)', 'Reverse the feed gently while keeping the rotation on: bit 15 cm or more off bottom (simulator distance, the manual gives none)'), ok: (c) => c.vu('trou-propre') || (c.e.hFond >= 0.15 && c.e.rpm > 5), page: 241 },
      { t: e('Garder la rotation jusqu’à ce que la pression de rotation retombe ; avec de l’air, les débris ressortent', 'Keep the rotation on until the rotation pressure drops; with air on, the cuttings come out again'), ok: (c) => c.vu('trou-propre'), page: 241 },
      // p. 241 : former un collet au niveau de la roche fracturée, à l'air et à l'eau ; circuit de collier (faible impact) engagé
      // (p. 237, 238). 5 cm et 20 cm : valeurs du simulateur. Collet sauté et 20 cm forés : le trou est reparti, l'étape ne
      // retient plus (en fin de course, il n'y a plus de quoi le former)
      { t: e('Trou propre : former un collet dans la roche fracturée, à l’air de collier et à l’eau. Redescendre lentement en tournant et forer 5 cm (distance du simulateur ; p. 241)', 'Clean hole: form a collar in the fractured rock, with collar air and water. Feed back down slowly while rotating and drill 5 cm (simulator distance; p. 241)'), ok: (c) => c.vu('trou-propre') && (c.e.profondeur >= c.e.propre + 0.2 || (c.s.collar && c.s.eau && c.e.percussion && c.e.profondeur >= c.e.propre + 0.05)), page: 241 },
      { t: e('Collet formé : air de forage (Drill Air) et Drill Lock, puis forer jusqu’à 20 cm sous le blocage (distance du simulateur) : les débris sortent, la pression de rotation reste basse', 'Collar formed: drill air (Drill Air) and Drill Lock, then drill to 20 cm below the blockage (simulator distance): the cuttings come out, the rotation pressure stays low'), ok: (c) => c.vu('trou-propre') && c.s.lock && c.e.profondeur >= c.e.propre + 0.2, page: 145 },
    ],
    fautes: [
      // 35 points, comme l'arrêt de fin de quart (« Replier ») : le train coincé, le scénario est à reprendre
      { id: 'coince', pts: 35, evt: 'coince', page: 241,
        t: e('Percussion gardée trop longtemps dans un trou qui se bloque : le train s’est coincé (p. 241)', 'Percussion kept on too long in a hole that is blocking up: the string got stuck (p. 241)'),
        geste: e('Dès que les débris diminuent ou que la pression de rotation monte : désactiver Drill Lock et reculer l’avance.', 'As soon as the cuttings decrease or the rotation pressure rises: turn Drill Lock off and reverse the feed.') },
      { id: 'force', pts: 20, repete: true, max: 2, evt: 'force', page: 241,
        t: e('Avance poussée et percussion remise dans un trou pas encore nettoyé (p. 241)', 'Feed pushed and percussion turned back on in a hole that is not clean yet (p. 241)'),
        geste: e('Garder le taillant décollé et la rotation active jusqu’à ce que les débris ressortent, puis redescendre.', 'Keep the bit off bottom and the rotation on until the cuttings come out again, then feed back down.') },
      { id: 'sans-rotation', pts: 10, evt: 'sans-rotation', page: 241,
        t: e('Avance reculée sans rotation dans un trou qui se bloque (p. 241)', 'Feed reversed without rotation in a hole that is blocking up (p. 241)'),
        geste: e('Manette droite en bas à gauche : avance en marche arrière et rotation vers l’avant ensemble.', 'Right joystick down and left: feed reverse and forward rotation together.') },
      F.aSec, F.eauAvantAir, F.eauAir, F.matTrain, F.toit, F.estop,
    ],
  },
  {
    id: 'alarme', page: 130, icone: '⚠',
    titre: e('Réagir à une alarme', 'Respond to an alarm'),
    desc: e('Forage en cours. Une alarme va se déclencher : la lire dans la couche Error, faire taire le signal, trouver la cause. Avant que quelqu’un touche à la foreuse : tout arrêter avec les boutons, faire cadenasser, faire purger l’air ou l’huile (p. 47 à 50). Faire corriger, retirer le verrou, réinitialiser, puis redémarrer.',
      'Drilling in progress. An alarm will go off: read it in the Error layer, silence it, find the cause. Before anyone touches the rig: stop everything with the buttons, have it locked out, have the air or oil bled off (p. 47 to 50). Have it corrected, the lock removed, reset, then restart.'),
    depart: 'forage-en-cours', console: 'pret', panne: true,
    etapes: [
      { t: e('Attendre et surveiller le forage (p. 137)', 'Wait and watch the drilling (p. 137)'), ok: (c) => c.panne.declenchee, page: 137 },
      { t: e('Mode SYSTEM, couche Error : lire l’alarme', 'SYSTEM mode, Error layer: read the alarm'), ok: (c) => c.s.mode === 'system' && c.eris.couche() === 'error', page: 130 },
      // la p. 130 donne la fonction Silence sans l'imposer : étape facultative (le Reset la valide aussi), sans faute
      { t: e('Faire taire l’alarme (Silence) — facultatif', 'Silence the alarm (Silence) — optional'), ok: (c) => c.s.silence || !c.s.alarmes.length, page: 130 },
      { t: e('Trouver la cause de l’alarme (panneau de la mission)', 'Find the cause of the alarm (mission panel)'), ok: (c) => c.panne.trouvee, page: 131 },
      // p. 47 : la machine doit être isolée avant tout travail d'entretien ; p. 48 à 50 : panneaux haute tension et batteries
      // verrouillés, interrupteur à l'arrêt, air et huile purgés avant d'ouvrir un raccord (intervention.js)
      { t: e('Avant tout travail sur la foreuse (p. 47) : couper l’eau, puis l’air ; arrêter le compresseur et la pompe hydraulique avec leur bouton (SYSTEM, couche Start)', 'Before any work on the rig (p. 47): turn off the water, then the air; stop the compressor and the hydraulic pump with their own buttons (SYSTEM, Start layer)'), ok: (c) => c.panne.trouvee && toutArrete(c.s), page: 171 },
      { t: e('Faire cadenasser les panneaux haute tension et les batteries (p. 48 à 50) ; circuit d’air ou d’huile : faire aussi purger la pression (p. 48)', 'Have the high-voltage panels and the batteries locked out (p. 48 to 50); air or oil circuit: also have the pressure bled off (p. 48)'), ok: (c) => c.panne.corrigee || isolee(c.panne), page: 49 },
      { t: e('Faire corriger la cause par des personnes formées (p. 48)', 'Have trained people correct the cause (p. 48)'), ok: (c) => c.panne.corrigee, page: 250 },
      { t: e('Travail de tous terminé : faire retirer le verrou (p. 49, étape 4)', 'Everyone’s work done: have the lock removed (p. 49, step 4)'), ok: (c) => c.panne.corrigee && !c.panne.cadenas, page: 49 },
      { t: e('Réinitialiser l’alarme (Reset)', 'Reset the alarm (Reset)'), ok: (c) => c.panne.corrigee && !c.s.alarmes.length, page: 130 },
      { t: e('Redémarrer ce qui s’est arrêté et reprendre le forage (Drill Lock)', 'Restart what stopped and resume drilling (Drill Lock)'), ok: (c) => c.panne.corrigee && !c.s.alarmes.length && c.s.pompe && c.s.compresseur && c.s.air && c.s.eau && c.s.lock, page: 145 },
    ],
    fautes: [
      { id: 'reset-avant', pts: 15, page: 130, t: e('Réinitialisation avant d’avoir corrigé la cause', 'Reset before the cause was corrected'), evt: 'reset-tot',
        geste: e('Lire l’alarme (SYSTEM, couche Error), faire corriger la cause, puis Reset.', 'Read the alarm (SYSTEM, Error layer), have the cause corrected, then Reset.') },
      // un mauvais choix : 15 points ; le second (main.js : ev.n, nombre de mauvais choix) montre une cause devinée au
      // lieu d'être lue à l'écran : critique
      { id: 'mauvaise-cause', pts: 15, page: 131, t: e('Mauvaise cause choisie', 'Wrong cause chosen'), evt: 'mauvaise-cause', si: (c, ev) => !(ev.n > 1),
        geste: e('Lire le numéro et le nom de l’alarme dans la couche Error avant de choisir.', 'Read the alarm number and name in the Error layer before choosing.') },
      { id: 'cause-devinee', pts: 15, critique: true, page: 130, evt: 'mauvaise-cause', si: (c, ev) => ev.n > 1,
        t: e('Cause devinée : lire l’alarme dans la couche Error (p. 130-134)', 'Cause guessed: read the alarm in the Error layer (p. 130-134)') },
      // travail demandé sur une foreuse pas cadenassée, ou sur un circuit encore sous pression (intervention.js) : personne
      // ne commence. 35 points, comme l'arrêt de fin de quart (« Replier ») : sans cadenas, le scénario est à reprendre
      { id: 'sans-cadenas', pts: 35, evt: 'sans-cadenas', page: 48,
        t: e('Travail demandé sur la foreuse sans la faire cadenasser : elle peut démarrer pendant qu’on y travaille (p. 48 à 50)', 'Work requested on the rig without having it locked out: it can start while someone is working on it (p. 48 to 50)'),
        geste: e('Arrêter le compresseur et la pompe avec leur bouton, faire cadenasser les panneaux haute tension et les batteries, puis faire corriger.', 'Stop the compressor and the pump with their own buttons, have the high-voltage panels and the batteries locked out, then have it corrected.') },
      { id: 'sans-purge', pts: 25, evt: 'sans-purge', page: 48,
        t: e('Travail demandé sur un circuit d’air ou d’huile encore sous pression (p. 48)', 'Work requested on an air or oil circuit still under pressure (p. 48)'),
        geste: e('Foreuse cadenassée, faire purger la pression avant qu’on ouvre un raccord.', 'With the rig locked out, have the pressure bled off before anyone opens a fitting.') },
      // reprise : air avant l'eau (p. 217) ; à l'arrêt, eau coupée avant l'air (p. 204)
      F.eauAvantAir, F.eauAir,
      F.matTrain,
      F.consoleAvant,
      { ...F.estop, geste: e('Arrêter avec les boutons : eau, air, puis Compressor et Hydraulic Pump (SYSTEM, couche Start).', 'Stop with the buttons: water, air, then Compressor and Hydraulic Pump (SYSTEM, Start layer).') },
    ],
  },
  {
    id: 'urgence', page: 44, icone: '🛑',
    titre: e('Arrêt d’urgence', 'Emergency stop'),
    desc: e('Forage en cours. Si une personne entre dans la zone de danger, arrêter tout de suite avec le bouton d’arrêt d’urgence de la console. Puis remettre en marche correctement et signaler le quasi-accident.',
      'Drilling in progress. If a person enters the danger zone, stop at once with the console emergency stop. Then restart correctly and report the near miss.'),
    depart: 'forage-en-cours', console: 'pret', intrusion: true,
    etapes: [
      // zone de danger : p. 39 (2.4) ; arrêt d'urgence en cas de danger : p. 44 (2.6.1). Rien n'annonce le travailleur :
      // l'étape n'est validée que par l'arrêt d'urgence pendant son approche (main.js, intrusion.arret)
      { t: e('Surveiller la zone de danger : arrêt d’urgence dès qu’une personne y entre', 'Watch the danger zone: emergency stop as soon as someone enters it'), ok: (c) => c.intrusion.arret, page: 39 },
      { t: e('Attendre que la zone soit dégagée, puis relâcher le bouton', 'Wait for the zone to clear, then release the button'), ok: (c) => c.intrusion.degagee && !c.s.estop, page: 46 },
      { t: e('Réinitialiser l’alarme (SYSTEM, couche Error, Reset ; p. 45)', 'Reset the alarm (SYSTEM, Error layer, Reset; p. 45)'), ok: (c) => c.intrusion.arret && !c.s.alarmes.length && !c.s.estop, page: 130 },
      { t: e('Redémarrer la pompe hydraulique et le compresseur', 'Restart the hydraulic pump and the compressor'), ok: (c) => c.intrusion.arret && c.s.pompe && c.s.compresseur && !c.s.estop, page: 45 },
      // p. 32 : signaler au superviseur responsable toute situation de quasi-accident (bouton du panneau, main.js)
      { t: e('Signaler le quasi-accident au superviseur (p. 32)', 'Report the near miss to the supervisor (p. 32)'), ok: (c) => c.intrusion.arret && c.signale, page: 32 },
    ],
    fautes: [
      // 4 s : délai du simulateur (le manuel n'en donne pas) ; arrêt immédiat en cas d'urgence (p. 44, 2.6.1)
      { id: 'lent', pts: 40, critique: true, page: 39, t: e('Arrêt d’urgence trop tard (plus de 4 s, limite du simulateur) : personne ne doit être dans la zone de danger (p. 39, 44)', 'Emergency stop too late (more than 4 s, simulator limit): nobody may be in the danger zone (p. 39, 44)'), evt: 'intrusion-lente',
        geste: e('Bouton rouge (ou barre d’espace) dès qu’une personne entre dans la zone.', 'Red button (or space bar) as soon as a person enters the zone.') },
      { id: 'relache-tot', pts: 25, page: 46, t: e('Bouton relâché avant que la zone soit dégagée', 'Button released before the zone was clear'), evt: 'relache-tot',
        geste: e('Attendre que la personne soit sortie de la zone, puis relâcher le bouton.', 'Wait until the person has left the zone, then release the button.') },
      // arrêt d'urgence sans danger, avant que personne ne s'approche (p. 44, 46 : il sert en cas de danger)
      { ...F.estop, si: (c) => !c.intrusion.declenchee },
      F.matTrain,
    ],
  },
  scenarioFeu(F),
];

export const IDS = SCENARIOS.map((x) => x.id);

// Faute commune à tous les scénarios : l'opérateur qui se déplace (bouton « Se déplacer ») entre dans la zone de
// danger de la foreuse pendant qu'elle fonctionne (manuel p. 39 et 159). Critique, comme « Machine commandée avec une
// personne dans la zone » du simulateur RodBot.
const COMMUNES = [
  { id: 'operateur-zone', pts: 30, critique: true, evt: 'operateur-zone', page: 39,
    geste: e('Rester à la télécommande, hors de la zone, tant que la foreuse fonctionne.', 'Stay at the remote, outside the zone, while the rig is running.'),
    t: e('Opérateur dans la zone de danger de la foreuse en marche (p. 39)', 'Operator in the danger zone of the running rig (p. 39)') },
];

// ------------------------------------------------------------------ partie en cours

export function creerPartie(def, ctx) {
  const p = {
    def, etape: 0, temps: 0, fautes: [], fini: false, reussi: false, abandon: false, note: 100, comptes: {}, arretCritique: null,
  };
  // detail : id de l'objet en cause (point d'inspection, ev.id) ; page : page du manuel de la faute, sinon celle que
  // cite le message du refus ; geste : ce qu'il fallait faire (message du refus, ou champ geste de la faute) ; etape :
  // numéro de l'étape en cours, comme à l'écran ; arretCritique : id de la faute critique qui clôt la partie (bilan.js)
  const compter = (f, ev = {}) => {
    const n = (p.comptes[f.id] || 0) + 1;
    if (!f.repete && n > 1) return;
    if (f.max && n > f.max) return;
    p.comptes[f.id] = n;
    const critique = !!(f.critique || ev.critique);
    const geste = ev.refus ?? f.geste ?? null;
    const cite = Number(/\bp\. ?(\d+)/.exec(ev.refus?.fr ?? '')?.[1]) || null;
    // valeur mesurée au moment de la faute, ajoutée à son texte
    const val = f.valeur?.(ctx);
    p.fautes.push({ id: f.id, t: val ? e(`${f.t.fr} : ${val.fr}`, `${f.t.en}: ${val.en}`) : f.t, pts: f.pts, critique, temps: p.temps, etape: p.etape + 1, page: f.page ?? cite, geste, detail: ev.id ?? null });
    if (critique && !p.arretCritique) p.arretCritique = f.id;
    ctx.surFaute?.(f);
  };

  p.evenement = (ev) => {
    if (p.fini) return;
    for (const f of [...(def.fautes || []), ...COMMUNES]) {
      if (f.evt && f.evt === ev.type && (!f.si || f.si(ctx, ev))) compter(f, ev);
    }
  };

  p.pas = (dt) => {
    if (p.fini) return;
    p.temps += dt;
    for (const f of def.fautes || []) if (f.veille && f.veille(ctx)) compter(f);
    while (p.etape < def.etapes.length && def.etapes[p.etape].ok(ctx)) {
      p.etape += 1;
      ctx.surEtape?.(p.etape);
    }
    if (p.etape >= def.etapes.length || p.fautes.some((f) => f.critique)) terminer();
  };

  /** Fin de la partie. abandon : arrêtée par l'apprenant (le résultat n'est pas enregistré). */
  function terminer(abandon = false) {
    if (p.fini) return;
    for (const f of def.fautes || []) if (f.fin && f.fin(ctx, p)) compter(f);
    p.fini = true;
    p.abandon = abandon;
    // la note : la part des étapes faites, moins les fautes
    const fait = Math.round((100 * p.etape) / def.etapes.length);
    p.note = Math.max(0, fait - p.fautes.reduce((s, f) => s + f.pts, 0));
    p.reussi = !abandon && p.etape >= def.etapes.length && !p.fautes.some((f) => f.critique) && p.note >= 70;
    ctx.surFin?.(p);
  }
  p.terminer = () => terminer(false);
  p.abandonner = () => terminer(true);
  return p;
}
