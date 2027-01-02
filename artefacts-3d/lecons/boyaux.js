// Boyaux du modèle reliés à chaque mécanisme, du banc de commande jusqu'à lui.
// Chaque boyau porte sa fonction et ses deux bouts (userData.circuit, circuitLabel, circuitFrom, circuitTo) ; la règle d'une leçon les lit
// sous la forme « système|étiquette|départ > arrivée ». Une règle par foreuse passe avant la règle générale ; null : aucun boyau au modèle.
import { FEUILLES } from 'virtual:machines';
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
  helice: { du311: /^tiges\||\|(c2[0-3]|m2[0-3]|u\d|coudeT|P126\.\w+) >/, 'epiroc-diamec-u6': /^tiges\|/ },
  cremaillere: { 'cubex-mri-5200': /\|Pivotement/, du311: /P168\.act_/, 'du311-std': /P168\.(act_|pcG[12](av|ar)\b)/ }, carrousel: { '*': /^tiges\|/ }, positionneur: { '*': /^positionnement\|/ },
  surcompresseur: { '*': COMPRESSEUR },
};
// Mandrin et serre-tiges partagent la même leçon : le bout du boyau dit lequel.
const MANDRIN = [[/^Serre/, /\|[^|]*(serre-tige|CLAMP)[^|]*$/i], [/^Mandrin/, /\|[^|]*(mandrin|CHUCK)[^|]*$/i]];

// Rangés avec l'eau ou l'air par leur fonction, ces boyaux portent pourtant l'huile du moteur de pompe ou de l'actionneur de vanne.
const HYDRAULIQUE = /moteur hydraulique|Moteur de la (pompe|triplex)|Vanne d'air de forage \(actionneur\)|^Commande des vannes d'air/i;
/** Boyaux d'une foreuse montée, avec leur fluide et leur fonction : [{ texte, etiquette, de, a, systeme, meshes, fluide }]. */
export const lireBoyaux = (root) => lireSystemes(root, () => null).flatMap((s) => s.boyaux.map((h) => { const { circuitFrom: de = '', circuitTo: a = '' } = h.o.userData; return { texte: `${s.id}|${h.label}|${de} > ${a}`, etiquette: h.label, de, a, systeme: s, meshes: h.meshes.filter((o) => !o.isInstancedMesh), fluide: HYDRAULIQUE.test(`${h.label}|${de} > ${a}`) ? { cle: 'pression', couleur: '#f0382c', inverse: false } : fluideDe(s, h) }; })).filter((h) => h.fluide && h.meshes.length);

// ------------------------------------------------------------------ fiche d'un boyau touché
const FLUIDES = { pression: 'Huile sous pression', retour: "Huile de retour ou d'aspiration", drain: 'Huile de drain, presque sans pression', graissage: 'Huile ou graisse de lubrification', eau: 'Eau', air: 'Air comprimé' };
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** Nom lisible d'un bout ; les DU311 notent « feuille.orifice » (P402.A1) ou un numéro de raccord (m6). */
function bout(e, id) {
  const t = e.replace(/\s*\((?:affectation |rang )?suppos[^)]*\)/i, '').replace(/, (té )?supposé\b/i, '').trim(), f = /^(P\d{3})\w*?(?:[ .](.+))?$/.exec(t), titre = f && FEUILLES[id]?.[f[1]];
  if (titre) return `${titre}${f[2] ? `, ${/^[A-Z]{1,4}\d{0,2}T?$/.test(f[2]) ? 'orifice' : 'raccord'} ${f[2].replace(/_/g, ' ')}` : ''} (feuille ${f[1]})`;
  const c = /^[cmkjh](\d+)$/.exec(t); if (c) return `Raccord ${t} de la cloison`;
  return !t ? 'Pas relevé' : / /.test(t) || t.length > 9 ? majuscule(t.replace(/_|\/(?!\d)|(?<!\d)\//g, ' ')) : `Raccord ${t}`;
}
// Le groupe hydraulique réunit plusieurs rôles : l'étiquette dit lequel.
const ROLES = [[/\bLS\b|pilotage/i, "Petit boyau de commande : il dit à la pompe ou à une valve combien de pression il faut."], [/drain|fuites/i, "Ramène au réservoir l'huile qui fuit normalement dans un carter. Bouché, il fait éclater le joint d'arbre."], [/aspiration/i, "Amène l'huile du réservoir à la pompe. S'il aspire de l'air ou s'écrase, la pompe se détruit vite."], [/retour|refroidisseur/i, "Ramène l'huile au réservoir, par le refroidisseur ou les filtres."], [/pression|refoulement/i, "Mène l'huile de la pompe vers les filtres et les distributeurs."]];
/** Ce qu'on dit d'un boyau : { titre, lignes: [[nom, valeur]], role, suppose }. */
export function ficheBoyau(h, id, { L, D }) {
  const incertain = /suppos|hypoth/i.test(h.texte), titre = h.etiquette && !/^du-/.test(h.etiquette) ? majuscule(h.etiquette) : h.systeme.nom, service = /^(pression|retour)$/.test(h.fluide.cle) && h.systeme.id !== 'groupe', haute = service || h.fluide.cle === 'pression';
  return { titre, role: (h.systeme.id === 'groupe' && ROLES.find(([r]) => r.test(h.etiquette))?.[1]) || h.systeme.texte, lignes: [['Contient', service ? 'Huile hydraulique, sous pression ou en retour selon le mouvement' : FLUIDES[h.fluide.cle] || 'Fluide'], ['Part de', bout(h.de, id)], ['Va à', bout(h.a, id)],
    ...(L > 0.05 ? [['Dans le modèle 3D', `environ ${L < 1 ? `${Math.round(L * 100)} cm` : `${L.toFixed(1).replace('.', ',')} m`} de long${D ? `, ${Math.round(D * 1000)} mm de diamètre extérieur` : ''}`]] : [])],
    notes: [...(incertain ? ['Une partie de ce branchement est supposée.'] : []), ...(haute ? ["Avant de le desserrer : machine arrêtée et cadenassée, pression à zéro. Ne cherche jamais une fuite avec la main."] : [])] };
}
/** Ceux d'un mécanisme : nom affiché, leçon, foreuse. */
export function boyauxRelies(boyaux, id, lecon, nom) {
  const r = lecon === 'mandrin' ? MANDRIN.find(([n]) => n.test(nom))?.[1] : RELIES[lecon]?.[id] ?? RELIES[lecon]?.['*'];
  return r ? boyaux.filter((h) => r.test(h.texte)) : [];
}
