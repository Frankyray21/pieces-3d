// Boyaux du modèle reliés à chaque mécanisme, du banc de commande jusqu'à lui.
// Chaque boyau porte sa fonction et ses deux bouts (userData.circuit, circuitLabel, circuitFrom, circuitTo) ; la règle d'une leçon les lit
// sous la forme « système|étiquette|départ > arrivée ». Une règle par foreuse passe avant la règle générale ; null : aucun boyau au modèle.
import { fluideDe, lireSystemes } from '../systemes.js';

const TETE = /^rotation\|(?!Rotation de la table)|HEADSPEED|\|Drain, 3\/4 po\||Piston à cannelures|^graissage\|(Lubrification du boîtier|H\d)/;
const CHENILLE = /^translation\|(Chenille|Translation|Pression, translation|Retour, translation)/;
const COMPRESSEUR = /Culasse|surpresseur|compresseur|Collecteur de refoulement|Refroidisseur final|P282\.|Bloc du filtre/i;
const AVANCE = /^avance\|/;
const RELIES = {
  'groupe-electrique': { '*': /^groupe\|(Aspiration|Pression|Fuites) des pompes|\|[^|]*(Pompe A1[01]VO|la pompe A1[01]VO|Pompe (de rotation 47|de gavage 67|principale|auxiliaire|45)|Carter de la pompe 4|Compensateur de la pompe 45|pompe hydrostatique)[^|]*$/, 'du311-std': /P380\.|P376\.sortie/, du311: /P272\.sortie|P208\.T/ },
  'groupe-diesel': { 'lp12-4845': /\|[^|]*(Pompe 1013338|Pompe, (orifice|prise|huile))[^|]*$/, 'du311-std': /P246\.(pompe|aspiration|filtre)/ },
  chenille: { '*': CHENILLE }, orbital: { '*': /^treuil\|/, 'cubex-mri-6200': CHENILLE, 'cubex-mri-5200': CHENILLE },
  radial: { '*': /^translation\|(Boucle fermée|Cylindrée)|\|Moteur (avant|arrière)/ }, reducteur: { 'lp12-4845': /, PB[12]|Té des freins/ },
  direction: { '*': /^translation\|Direction/ }, vis: { '*': /couronne|Double vis/i },
  'tete-chaine': { '*': TETE }, 'tete-engrenage': { '*': TETE, du311: /^rotation\||\|c[12] >/ },
  'porte-tige': { '*': /porte-tige/i },
  'verin-corps': { '*': AVANCE }, 'verin-double': { '*': AVANCE }, 'verin-tele': { '*': AVANCE, du311: /^avance\||\|c[3467] >|P156\.derive2/ },
  treuil: { '*': /^treuil\|/ }, triplex: { '*': /^eau\||triplex|\|Moteur hydraulique White|P338\.drain|P326\.drain/ },
  emerillon: { '*': /émerillon|(Raccord|Joint) tournant|P188\.sortieForage|P322\.sortieAir|piston cannelé/i },
  marteau: { '*': /^air\|Air comprimé|Air de forage|Air haute pression|Huile du marteau/ },
  equilibrage: { '*': /^stabilisateurs\|/, 'stm-1500': /\|Bascule :/, 'cubex-mri-5200': /\|Vérin d'appui/ },
  filtre: { 'stm-1500': /RTF-47/, 'lp12-4845': /Filtre de pression/, du311: /Bloc du filtre/ },
  'banc-ouvert': { 'stm-1500': /coupleur ROTATION/ }, 'banc-ferme': { 'stm-1500': /coupleur (WIRE LINE|INCL|AVANCE)/ }, 'bloc-fore': { 'stm-1500': /coupleur AVANCE/, 'du311-std': /\|P092 / },
  'banc-ls': { 'lp12-4845': /Distributeur 1007088/, 'dr1500-u': /orifice de travail/, 'du311-std': /P402\./, du311: /P190\./ },
  distributeur: { 'cubex-mri-6200': /Banc de forage/, 'cubex-mri-5200': /\|[^|]*Banc 16/ },
  decharge: { 'cubex-mri-5200': /Valve de séquence 8/, du311: /P204\./ },
  helice: { 'cubex-mri-5200': /\|Pivotement/, du311: /^tiges\||\|(c2[0-3]|m2[0-3]|u\d|coudeT|P126\.\w+) >/, 'epiroc-diamec-u6': /^tiges\|/ },
  cremaillere: { 'du311-std': /P168\.(act_|pcG[12](av|ar)\b)/ }, carrousel: { '*': /^tiges\|/ }, positionneur: { '*': /^positionnement\|/ },
  surcompresseur: { '*': COMPRESSEUR },
};
// Mandrin et serre-tiges partagent la même leçon : le bout du boyau dit lequel.
const MANDRIN = [[/^Serre/, /\|[^|]*(serre-tige|CLAMP)[^|]*$/i], [/^Mandrin/, /\|[^|]*(mandrin|CHUCK)[^|]*$/i]];

/** Boyaux d'une foreuse montée, avec leur fluide : [{ texte, meshes, fluide }]. */
export const lireBoyaux = (root) => lireSystemes(root, () => null).flatMap((s) => s.boyaux.map((h) => ({ texte: `${s.id}|${h.label}|${h.o.userData.circuitFrom || ''} > ${h.o.userData.circuitTo || ''}`, meshes: h.meshes.filter((o) => !o.isInstancedMesh), fluide: fluideDe(s, h) }))).filter((h) => h.fluide && h.meshes.length);
/** Ceux d'un mécanisme : nom affiché, leçon, foreuse. */
export function boyauxRelies(boyaux, id, lecon, nom) {
  const r = lecon === 'mandrin' ? MANDRIN.find(([n]) => n.test(nom))?.[1] : RELIES[lecon]?.[id] ?? RELIES[lecon]?.['*'];
  return r ? boyaux.filter((h) => r.test(h.texte)) : [];
}
