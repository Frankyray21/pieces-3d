// Leçons sur les mécanismes des foreuses : rôle, étapes animées, signes extérieurs, foreuses qui le portent, sources, question.
// Chaque famille a son fichier (l-*.js) ; celui-ci les range par catégorie, dans l'ordre du menu.
// etapes : [titre, texte, [t0, t1] (fenêtre de l'horloge du mécanisme, jouée en boucle ; null : mouvement continu), repères [[pièce, étiquette], ...], vitesse]
//   sixième élément, facultatif : le cadrage de l'étape (cadre.js), 'pres' ou { sur: [pièces], dir: [x, y, z], marge }.
// vue : direction de l'œil ; zoom : cadrage serré d'un mécanisme long (les bouts sortent de l'image).
// sur : [foreuse, composant, statut, feuille du manuel, précision, place]. place : repère dans la feuille, « VUE:a>b » depuis la vue de la
// machine, ou « ! » quand la pièce n'est pas posée sur le modèle entier. Statuts : 'c' confirmé (manuel, fabricant ou photo), 'p' probable
// (déduit de la construction ou du type), 'v' à vérifier sur la machine.
// trajet : chemin du fluide, dans l'ordre (trajetSur : propre à une foreuse) ; fluide : quand ce n'est pas l'huile ; allure : vitesse réduite pour suivre des yeux ;
// plein : dans la vue translucide, engrenages, chaînes et arbres restent pleins.
import { LECON_COMMANDE } from './commande.js';
import actionneurs from './l-actionneurs.js';
import bancs from './l-bancs.js';
import boucle from './l-boucle.js';
import cartouches from './l-cartouches.js';
import eauAir from './l-eau-air.js';
import electricite from './l-electricite.js';
import freins from './l-freins.js';
import groupes from './l-groupes.js';
import manutention from './l-manutention.js';
import moteurs from './l-moteurs.js';
import pompes from './l-pompes.js';
import positionneurs from './l-positionneur.js';
import reducteurs from './l-reducteurs.js';
import serrage from './l-serrage.js';
import tetes from './l-tetes.js';
import treuils from './l-treuils.js';
import valves from './l-valves.js';
import verins from './l-verins.js';

export const FOREUSES = { 'dr600-mu': 'DR600-MU', 'dr1500-u': 'DR1500-U', 'stm-1500': 'STM-1500', 'lp12-4845': 'BTI 4845 (LP12)', 'cubex-mri-5200': 'Cubex 5200', 'cubex-mri-6200': 'Cubex 6200', 'epiroc-diamec-u6': 'Diamec U6', du311: 'DU311 à chenilles', 'du311-std': 'DU311 sur roues' };
export const STATUTS = { c: ['Confirmé', 'Nommé par une feuille du manuel ou par le fabricant, ou visible sur une photo de la machine.'], p: ['Probable', "Déduit de la construction ou du type de composant, sans numéro de pièce qui le prouve."], v: ['À vérifier', "Supposé. Une plaque signalétique ou une photo trancherait."] };

const TOUTES = new Map([LECON_COMMANDE, ...actionneurs, ...bancs, ...boucle, ...cartouches, ...eauAir, ...electricite, ...freins, ...groupes, ...manutention, ...moteurs, ...pompes, ...positionneurs, ...reducteurs, ...serrage, ...tetes, ...treuils, ...valves, ...verins].map((l) => [l.id, l]));
/** Catégories du menu, dans l'ordre ; une leçon sans catégorie ne s'affiche pas : la construction de la page le refuse. */
const RANGEMENT = [
  ["L'électricité", ['alim600', 'commande']],
  ['Créer la pression', ['pompe', 'engrenages', 'groupe-electrique', 'groupe-diesel', 'hydrostatique', 'triplex', 'surcompresseur']],
  ["Diriger et protéger l'huile", ['circuit', 'distributeur', 'banc-ouvert', 'banc-ferme', 'banc-ls', 'bloc-fore', 'decharge', 'equilibrage', 'accumulateur', 'filtre']],
  ['Produire le mouvement', ['verin-corps', 'verin-double', 'verin-tele', 'orbital', 'axe-brise', 'radial', 'helice', 'cremaillere']],
  ['Transmettre et retenir', ['reducteur', 'chenille', 'frein', 'vis', 'tete-chaine', 'tete-engrenage', 'direction']],
  ['Forer', ['mandrin', 'porte-tige', 'treuil', 'marteau', 'emerillon', 'carrousel', 'positionneur']],
];
export const FAMILLES = RANGEMENT.map(([nom, ids]) => [nom, ids.map((id) => { const l = TOUTES.get(id); if (!l) throw new Error(`Leçon inconnue : ${id}`); return l; })]);
const perdues = [...TOUTES.keys()].filter((id) => !RANGEMENT.some(([, ids]) => ids.includes(id))); if (perdues.length) throw new Error(`Leçons sans catégorie : ${perdues.join(', ')}`);
export const LECONS = FAMILLES.flatMap(([famille, l]) => l.map((x) => Object.assign(x, { famille, o: x.o || {}, trajetSur: x.trajetSur || {}, fluide: x.fluide || "l'huile", allure: x.allure || 1, plein: !!x.plein })));
