// Recherche globale : numéros de pièce (tirets, espaces et casse indifférents),
// mots de la description (anglais du manuel, ou français grâce à un petit
// lexique de correspondances), repères des schémas (« réf 12 »), titres
// d'assemblage et de page — sur l'équipement affiché et sur tous les
// équipements du catalogue (data.json chargés à la demande, une fois).
//
// Seule recherche du site : elle prend le champ #q de l'en-tête (index.html).
// Raccourcis : « / » ou Ctrl+K pour ouvrir, flèches, Entrée, Échap.
// Sur téléphone, la recherche s'ouvre en plein écran (au toucher du champ, à
// la frappe ou par Entrée, pas à la simple prise du focus par Tab) ; le reste
// du site sort alors de la tabulation, et Retour du navigateur la ferme.
// L'index du catalogue n'est chargé qu'à la première ouverture.
// Noms des équipements (nom, fabricant, catégorie : « foreuse », « R-55 », « DU311 ») : en tête des résultats, ils
// ouvrent la machine entière (vue « équipement seul », vitrine.js), celles du catalogue des équipements d'abord.
// Unités réelles du registre (champ « unite » de l'index, src/data/registre.js) : trouvées comme machines par leur
// numéro (« 2877 », « MRI 2877 »), leur type ou « registre ». Une unité qui a un modèle de base reprend toutes ses
// listes : ses pièces, assemblages et pages ne sont donc pas indexés (ils doubleraient ceux du modèle), sauf quand
// l'unité est l'équipement affiché, et alors c'est son modèle de base qui cède la place.

import { a3d } from '../../data/modeles.js';
import './recherche.css';
import { systemOf } from '../systems.js';
import { SECTEURS } from '../../data/vitrine.js';
import { assemblyPage, ownPages } from '../../data/equipment.js';
import { estUnite, numeroDe, typeDe } from '../../data/registre.js';

/** Machines du catalogue des équipements (foreuses, power packs et compresseurs), dans son ordre. */
const VITRINE = SECTEURS.flatMap((s) => s.ids);
/** Modèle de base d'une unité du registre (ses listes sont celles de ce modèle), ou null. */
const baseDe = (e) => (estUnite(e) && e.unite.base) || null;
/** Mots qui trouvent une unité du registre comme machine : « MRI 2877 », son type, « registre », « unité réelle ». */
const motsUnite = (e) => (estUnite(e) ? [numeroDe(e), typeDe(e), 'registre unite reelle machine reelle'] : []);

// ------------------------------------------------------------------ texte

/** Minuscules sans accents (« œ » et « æ » écrits « oe », « ae »). */
const fold = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae');
/** Numéro de pièce comparable : lettres et chiffres seulement (« hcpe-211 » = « HCPE 211 »). */
const normPn = (s) => fold(s).replace(/^\*/, '').replace(/[^a-z0-9]/g, '');
/** Mots composés français écrits collés, dans la requête comme dans les listes : « tire-fond » n'est pas un pneu (TIRE), ni
 * « main courante » une pièce principale (MAIN). */
const colle = (t) => t.replace(/\btire[\s-]?fonds?\b/g, 'tirefond').replace(/\bmains?[\s-]courantes?\b/g, 'maincourante');
/** Suite de mots repliés, encadrée d'espaces (recherche de préfixes par « includes(' mot') »). */
const hayOf = (...parts) => ` ${parts.filter(Boolean).map((p) => colle(fold(p)).replace(/[^a-z0-9]+/g, ' ').trim()).join(' ')} `;
const isPnText = (v) => /^\d[\d -]{5,12}\d$/.test(String(v || ''));

// Mots français → débuts de mots anglais des listes de pièces (aide à la saisie
// en français ; les descriptions restent celles du manuel). « a+b » : les deux mots, dans n'importe quel ordre
// (« VALVE, CHECK »). Un mot anglais de 4 lettres ou moins doit être entier : « cab » n'est pas CABLE, ni « pin » PINION,
// ni « coil » COILED. Un mot français du lexique, de 4 lettres ou moins, aussi : « bras » n'est pas BRASS.
const LEX = {
  verin: ['cylinder', 'cyl', 'ram', 'jack'], pompe: ['pump'], moteur: ['motor', 'engine'],
  flexible: ['hose'], boyau: ['hose'], tuyau: ['hose', 'pipe', 'tube'], conduite: ['line', 'pipe', 'tube'],
  filtre: ['filter', 'strainer', 'element'], valve: ['valve'], soupape: ['valve', 'pressure+relief', 'relief+cartridge'], clapet: ['check', 'valve'],
  distributeur: ['valve', 'directional', 'manifold'], electrovanne: ['solenoid', 'valve'], bobine: ['coil', 'solenoid'],
  joint: ['seal', 'sealing', 'gasket', 'o-ring', 'oring', 'packing'], torique: ['o-ring', 'oring', 'ring'], garniture: ['packing', 'seal'], roulement: ['bearing'], palier: ['bearing', 'bushing'],
  ecrou: ['nut', 'locknut', 'hnut'], boulon: ['bolt', 'hhcs', 'capscrew', 'screw'], vis: ['screw', 'bolt', 'capscrew', 'shcs', 'hhcs'],
  rondelle: ['washer', 'lockwasher', 'wshr'],
  raccord: ['fitting', 'adapter', 'adaptor', 'connector', 'union', 'elbow', 'tee', 'nipple', 'coupling', 'quick+disconnect', 'quick+coupler'],
  coude: ['elbow'], bouchon: ['plug', 'cap'], couvercle: ['cover', 'cap', 'lid'], reservoir: ['tank', 'reservoir', 'air+receiver'],
  treuil: ['winch', 'hoist'], cable: ['cable', 'wire'], fil: ['wire'], chenille: ['track', 'crawler'], mat: ['mast'],
  tete: ['head'], accouplement: ['coupling'], ressort: ['spring'], plaque: ['plate'], support: ['bracket', 'support', 'mount'],
  goupille: ['pin', 'cotterpin', 'hairpin'], axe: ['pin', 'shaft', 'axle'], arbre: ['shaft'], engrenage: ['gear', 'gearbox', 'gearcase'], pignon: ['pinion', 'sprocket', 'gear'],
  manometre: ['gauge', 'gage'], interrupteur: ['switch'], capteur: ['sensor', 'transducer', 'transmitter'], relais: ['relay'],
  fusible: ['fuse'], faisceau: ['harness'], collier: ['clamp', 'collar'], autocollant: ['decal', 'label', 'sticker', 'decl'],
  etiquette: ['decal', 'label', 'tag', 'decl'], bague: ['bushing', 'ring', 'sleeve'], douille: ['bushing', 'sleeve', 'socket'],
  accumulateur: ['accumulator'], refroidisseur: ['cooler', 'aftercooler'], radiateur: ['radiator'], batterie: ['battery'],
  phare: ['light', 'lamp'], lampe: ['lamp', 'light'], lumiere: ['light', 'lamp'], eclairage: ['light', 'lamp'],
  ventilateur: ['fan'], courroie: ['belt'], poulie: ['pulley', 'sheave'], chaine: ['chain'], roue: ['wheel'], pneu: ['tire', 'tyre'],
  siege: ['seat'], frein: ['brake'], machoire: ['jaw'], mandrin: ['chuck'], serre: ['clamp', 'holder', 'chuck'], tige: ['rod'],
  patin: ['pad', 'shoe', 'slide'], glissiere: ['slide', 'guide'], chassis: ['frame', 'chassis'], cadre: ['frame'], cabine: ['cab'],
  reducteur: ['reducer', 'gearbox'], huile: ['oil'], eau: ['water'], graisseur: ['grease', 'lubricator', 'zerk'],
  compresseur: ['compressor'], demarreur: ['starter'], alternateur: ['alternator'], poignee: ['handle', 'grip'], levier: ['lever'],
  manette: ['lever', 'joystick', 'handle'], bouton: ['button', 'knob', 'push', 'pushbutton'], voyant: ['indicator', 'light', 'lamp'],
  commande: ['control'], panneau: ['panel'], boite: ['box'], carter: ['housing', 'case', 'cover'], corps: ['body'],
  marche: ['step'], echelle: ['ladder'], protecteur: ['guard', 'cover', 'shield'], protection: ['guard', 'cover', 'shield'],
  emerillon: ['swivel'], carottier: ['core barrel', 'barrel'], connecteur: ['connector', 'plug'], clavette: ['key'],
  anneau: ['ring', 'circlip'], entretoise: ['spacer'], cale: ['shim', 'spacer'], moyeu: ['hub'], tambour: ['drum'], bras: ['arm'],
  pied: ['foot', 'leg'], plancher: ['floor', 'deck'], toit: ['roof', 'canopy'], porte: ['door'], vitre: ['glass', 'window'],
  fenetre: ['window'], klaxon: ['horn'], alarme: ['alarm'], avertisseur: ['horn', 'alarm', 'beacon'], tableau: ['panel', 'board'],
  hydraulique: ['hydraulic', 'hyd'], electrique: ['electric', 'elec'], pneumatique: ['pneumatic', 'air'],
  avant: ['front', 'fwd'], arriere: ['rear', 'back'], gauche: ['left', 'lh'], droit: ['right', 'rh', 'straight', 'str'], droite: ['right', 'rh'],
  superieur: ['upper', 'top'], inferieur: ['lower', 'bottom'], haut: ['upper', 'top', 'haute'], bas: ['lower', 'bottom', 'basse'], haute: ['high', 'upper', 'top'], basse: ['low', 'lower', 'bottom'],
  interieur: ['inner', 'inside'], exterieur: ['outer', 'outside'], principal: ['main'], securite: ['safety'], urgence: ['emergency', 'e-stop', 'estop'],
  arret: ['stop', 'estop', 'shut+off'], estop: ['estop', 'e-stop', 'emergency+stop', 'arret+urgence'], pression: ['pressure'], retour: ['return'], aspiration: ['suction'], vidange: ['drain'], niveau: ['level'],
  avance: ['feed'], foreuse: ['drill'], forage: ['drill'], boue: ['mud'], carburant: ['fuel'], echappement: ['exhaust'],
  silencieux: ['muffler', 'silencer'], vitesse: ['speed'], debit: ['flow'],
  lubrificateur: ['lubricator'], graisse: ['grease'], air: ['air'], tube: ['tube'], piston: ['piston'], console: ['console'],
  vanne: ['valve'], robinet: ['valve', 'ball valve', 'cock'], reniflard: ['breather'], thermometre: ['thermometer'],
  transformateur: ['transformator', 'transformer'], broche: ['spindle'], capot: ['shield', 'cover', 'guard'], mamelon: ['nipple'],
  manchon: ['sleeve', 'coupling'], bati: ['frame', 'base frame'], detendeur: ['reducer', 'reducing', 'regulator'], chape: ['clevis'],
  embrayage: ['clutch'], trappe: ['inspection', 'cover', 'hatch'], inspection: ['inspection'], cartouche: ['cartridge', 'element'],
  oeil: ['eye', 'rod end'], rouleau: ['roller'], poteau: ['post', 'column'], chapeau: ['cap'], poussee: ['thrust'], helice: ['propeller', 'impeller', 'helix'],
  guide: ['guide'], palan: ['hoist'], soufflet: ['bellows', 'boot'], jauge: ['gauge', 'gage', 'dipstick'],
  // Mots de l'atelier et de la place de forage, tels qu'on les dit.
  oring: ['oring', 'o-ring'], etancheite: ['seal', 'sealing', 'gasket', 'o-ring', 'oring', 'packing'], levre: ['lip'], racleur: ['wiper', 'scraper'],
  presseetoupe: ['presse etoupe', 'packing', 'gland'], appui: ['backup', 'back up'], circlip: ['snap+ring', 'retaining+ring'],
  elastique: ['snap+ring', 'retaining+ring', 'circlip', 'roll+pin', 'spring+pin', 'spring+washer'],
  fendue: ['cotter', 'cotterpin', 'split'], fendu: ['cotter', 'cotterpin', 'split'], epingle: ['hair+pin', 'hairpin'],
  foret: ['bit'], trepan: ['bit'], taillant: ['bit'], meche: ['bit'], couronne: ['bit', 'ring+gear'], carotte: ['core'], marteau: ['hammer'],
  bille: ['ball'], antiretour: ['anti retour', 'check+valve', 'load+check'], antifouet: ['anti fouet', 'whip'], papillon: ['butterfly', 'wing', 'wingnut'],
  decharge: ['relief+valve', 'relief+cartridge', 'pressure+relief', 'unloader', 'discharge'], surete: ['safety', 'relief+valve', 'pressure+relief'],
  purge: ['bleed', 'purge', 'drain'], crepine: ['strainer'], tamis: ['strainer'], gicleur: ['orifice', 'nozzle'], buse: ['nozzle'],
  cylindre: ['cylinder', 'cyl'], chemise: ['sleeve', 'liner'], solenoide: ['solenoid', 'coil'], bride: ['flange'], collerette: ['flange'],
  rapide: ['quick'], coupleur: ['coupler', 'coupling'], reduction: ['reducer', 'reducing'], durite: ['hose'], femelle: ['female'],
  collant: ['decal', 'label', 'sticker', 'decl'], decal: ['label', 'sticker', 'decl'], label: ['decal', 'sticker', 'decl'], sticker: ['decal', 'label', 'decl'],
  blocage: ['lock', 'locking', 'locknut', 'lockwasher', 'nordlock'], verrou: ['latch'], verrouillage: ['lock', 'locking', 'latch'], loquet: ['latch'], arretoir: ['set+screw'],
  contreecrou: ['contre ecrou', 'locknut', 'lock+nut', 'jam+nut'], autobloquant: ['locknut', 'lock+nut', 'nyloc', 'nylon+nut'], aplat: ['flat', 'flt'], nylon: ['nyl', 'nyloc'],
  allen: ['socket', 'shcs'], usure: ['wear'], coussinet: ['bushing'], butee: ['thrust', 'bumper', 'stopper'], butoir: ['bumper', 'stopper'],
  amortisseur: ['shock', 'damper', 'isolator'], rotule: ['spherical', 'ball joint', 'rod end'],
  separateur: ['separator', 'separation'], trousse: ['kit'], ensemble: ['kit', 'assembly', 'assy'], assemblage: ['assembly', 'assy'],
  disjoncteur: ['breaker'], sectionneur: ['disconnect'], contacteur: ['contactor'], commutateur: ['switch'], selecteur: ['selector'], poussoir: ['push', 'pushbutton'],
  borne: ['terminal'], bornier: ['terminal'], cosse: ['terminal', 'lug'], prise: ['receptacle', 'connector+socket'], harnais: ['harness'], minuterie: ['timer'],
  gyrophare: ['beacon', 'strobe'], sirene: ['horn', 'siren'], telecommande: ['remote control'], ecran: ['screen', 'display'], extincteur: ['extinguisher'], incendie: ['fire'],
  refroidissement: ['coolant', 'cooling'], crochet: ['hook'], manille: ['shackle'], sangle: ['strap'], attache: ['clamp', 'strap', 'tie'],
  cle: ['wrench', 'key'], cadenas: ['padlock', 'lockout'], cadenassage: ['lockout'], aimant: ['magnet'], ceinture: ['belt'],
  inox: ['stainless'], inoxydable: ['stainless'], acier: ['steel'], laiton: ['brass'], cuivre: ['copper'], caoutchouc: ['rubber'],
  collierserrage: ['collier+serrage', 'hose+clamp', 't bolt+clamp', 'u bolt+clamp', 'band clamp', 'cac+clamp', 'coolant+clamp', 'muffler+clamp'],
  serrage: ['clamp', 'torque'], collet: ['collar', 'clamp'], pince: ['clamp', 'clip'], mors: ['jaw', 'slips', 'machoire'], retenue: ['retainer', 'retaining'],
  gasoil: ['fuel', 'carburant'], gazole: ['fuel', 'carburant'], mazout: ['fuel', 'carburant'], essence: ['fuel', 'gas cap'], filtrant: ['filter'],
  centreur: ['centralizer', 'centraliser'], centralizer: ['centraliser'], centraliser: ['centralizer'], ampoule: ['bulb', 'lamp', 'light', 'lampe'], del: ['led'],
  levage: ['lift', 'lifting', 'hoist', 'jack', 'relevage'], cric: ['jack'], bequille: ['jack', 'leg'], stabilisateur: ['outrigger', 'stabilizer'],
  grue: ['crane', 'hiab'], tour: ['tower'], bascule: ['tilt', 'dump'], inclinaison: ['tilt', 'dump'], pivotement: ['swing', 'pivot'], articulation: ['pivot'],
  translation: ['tram', 'tramming', 'travelling'], propulsion: ['tram', 'tramming'], deplacement: ['tram', 'tramming', 'travelling'], entrainement: ['drive'],
  carrousel: ['carousel'], tubage: ['casing'], aleseur: ['reaming'], extracteur: ['lifter', 'puller'], grappin: ['grapple'], poussiere: ['dust'],
  soude: ['weld', 'weldment', 'weldt', 'welded'], soudee: ['weld', 'weldment', 'weldt', 'welded'], soudure: ['weld', 'weldment', 'weldt', 'welded'],
  filet: ['thread'], filetage: ['thread'], cannelure: ['spline'], cannele: ['spline'], rainure: ['groove'], gorge: ['groove'],
  bloc: ['block', 'blk'], barre: ['bar'], coin: ['corner', 'wedge'], outil: ['tool'], outillage: ['tool'], maillon: ['link'], goujon: ['stud', 'dowel'],
  charniere: ['hinge'], penture: ['hinge'], serrure: ['latch'], tendeur: ['tensioner', 'tension', 'binder', 'turn+buckle'],
  devidoir: ['reel'], enrouleur: ['reel'], derouleur: ['reel'], rallonge: ['extension'], cordon: ['cord'], gaine: ['sleeve', 'loom', 'heatshrink', 'heat+shrink', 'wrap'],
  cloison: ['bulkhead'], passecloison: ['passe cloison', 'bulkhead'], passefil: ['passe fil', 'grommet'], oeillet: ['grommet'], tuyauterie: ['piping', 'plumbing', 'hose', 'pipe', 'tube'],
  adaptateur: ['adapter', 'adaptor'], tournant: ['swivel'], pointeau: ['needle'], aiguille: ['needle'], navette: ['shuttle'], tiroir: ['spool'], plongeur: ['plunger'],
  regulateur: ['regulator'], reglage: ['adjust'], ajustement: ['adjust'], event: ['vent', 'breather'], remplissage: ['fill', 'filler'], gaz: ['gas'],
  actionneur: ['actuator'], pedale: ['pedal'], accelerateur: ['throttle'], volant: ['flywheel', 'handwheel'], couple: ['torque'], dynamometrique: ['torque'],
  sonde: ['sender', 'sensor', 'probe', 'transducer'], detecteur: ['detector', 'detection', 'sensor', 'proximity'], proximite: ['proximity'],
  tension: ['voltage', 'tensioner'], puissance: ['power'], resistance: ['resistor'], jonction: ['junction'], connexion: ['connection', 'connector'], raccordement: ['connection'],
  branchement: ['connection'], terre: ['ground', 'grounding'], surcharge: ['overload'], antenne: ['antenna'], moniteur: ['monitor'], clavier: ['keyboard'],
  boitier: ['enclosure', 'housing', 'box', 'case'], coffret: ['enclosure', 'box'], coffre: ['tool box'], conduit: ['duct'], chicane: ['baffle'], deflecteur: ['deflector', 'divertor', 'diverter'],
  gardeboue: ['garde boue', 'fender', 'mud flap'], aile: ['fender'], bavette: ['mud flap'], garde: ['guard'], parechocs: ['pare chocs', 'bumper'], marchepied: ['step'],
  maincourante: ['main courante', 'hand rail'], tirefond: ['tire fond'], attelage: ['hitch'], remorquage: ['tow', 'towing'], essieu: ['axle'], cardan: ['driveshaft', 'universal'], jante: ['rim'],
  barbotin: ['sprocket'], galet: ['roller'], vilebrequin: ['crankshaft'], bielle: ['connecting+rod'], culasse: ['cylinder+head'], came: ['cam'], palette: ['vane', 'paddle'],
  chauffage: ['heater'], chauffant: ['heater'], mousse: ['foam'], insonorisant: ['acoustical'], isolant: ['acoustical'], disque: ['disc'], plaquette: ['pad'],
  lavage: ['wash'], reparation: ['repair', 'service+kit'], rechange: ['spare', 'replacement'], avertissement: ['warning', 'danger'], fixation: ['mount', 'mounting'],
  direction: ['steer', 'steering'], echangeur: ['exchanger', 'cooler'], differentiel: ['differential'], injecteur: ['injector', 'injection'],
  priseelectrique: ['prise electrique', 'receptacle', 'connector+socket'],
  // Pièces qu'aucune liste ne porte : la réponse est « rien trouvé », pas une voisine (« miroir » n'est pas une faute de
  // frappe pour « tiroir », ni « essuie-glace » un racleur de tige).
  miroir: ['mirror'], retroviseur: ['mirror'], essuieglace: ['windshield+wiper'],
};
/** Écritures d'un même mot ramenées à une seule, avant la découpe : « O-ring », « o ring » et « orings » ; « e-stop » ; « anti-retour ». */
const ECRITURES = [
  [/\bo[\s-]?rings?\b/g, 'oring'], [/\be[\s-]?stops?\b/g, 'estop'], [/\b(?:anti|non)[\s-]?retours?\b/g, 'antiretour'], [/\banti[\s-]?fouets?\b/g, 'antifouet'],
  [/\bcontre[\s-]?ecrous?\b/g, 'contreecrou'], [/\bpresse[\s-]?etoupes?\b/g, 'presseetoupe'], [/\bauto[\s-]?bloquant(?:e?s?)\b/g, 'autobloquant'],
  [/\brondelles?[\s-]+(?:frein|grower)s?\b/g, 'rondelle blocage'], [/\brondelles?\s+plates?\b/g, 'rondelle aplat'],
  [/\bvis\s+(?:de\s+)?(?:pression|blocage|sans\s+tete)\b/g, 'vis arretoir'],
  [/\bcolliers?\s+(?:de\s+)?serrages?\b/g, 'collierserrage'], [/\bcles?\s+(?:anglaises?|ajustables?|reglables?)\b/g, 'cle molette'],
  // « filtre à diesel », « pompe à diesel » : le carburant ; « moteur diesel » reste tel quel.
  [/\b(filtres?|pompes?|reservoirs?|boyaux?|tuyaux?|conduites?|bouchons?|jauges?|separateurs?)\s+(?:(?:a|au|de|du|d)\s+)?diesel\b/g, '$1 carburant'],
  [/\bgarde[\s-]?boues?\b/g, 'gardeboue'], [/\bpare[\s-]?chocs?\b/g, 'parechocs'], [/\bpasse[\s-]?cloisons?\b/g, 'passecloison'], [/\bpasse[\s-]?fils?\b/g, 'passefil'],
  [/\bmises?\s+a\s+la\s+terre\b/g, 'terre'], [/\bessuies?[\s-]?glaces?\b/g, 'essuieglace'], [/\bprises?\s+(?:electriques?|de\s+courant)\b/g, 'priseelectrique'],
];
const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'a', 'au', 'aux', 'et', 'en', 'pour', 'sur', 'un', 'une', 'avec', 'page', 'pages', 'p']);
/** Numéro de page du manuel tel qu'il est imprimé (« 2.4 », « 1.04 », « 4.4.2 »). */
const PAGE_NUM = /^\d{1,2}(?:\.\d{1,2}){1,2}$/;

const LEX_KEYS = Object.keys(LEX);
/** Formes du mot tel qu'il est saisi : le mot et son singulier (« pompes » → pompe, « clés » → cle, « boyaux » → boyau,
 * « signaux » → signal). */
const literal = (w) => {
  if (w.length > 4 && /[aeo]ux$/.test(w)) return [w, w.slice(0, -1), ...(w.endsWith('aux') ? [`${w.slice(0, -3)}al`] : [])];
  return w.length > 3 && w.endsWith('s') ? [w, w.slice(0, -1)] : [w];
};
/** Mot du lexique, au singulier ou au pluriel. */
export const connu = (w) => literal(w).some((m) => Object.hasOwn(LEX, m));
/** Traduction du lexique → texte cherché dans les descriptions (repliées, encadrées d'espaces) ; « a+b » : liste, tous présents. */
const versTexte = (t) => {
  if (t.includes('+')) return [t.split('+').map((x) => ` ${x}`)];
  const mot = fold(t).replace(/[^a-z0-9]+/g, ' ');
  return mot.length <= 4 ? [` ${mot} `, ` ${mot}s `] : [` ${mot}`];
};
/** Mot écrit collé (« whipcheck », « checkvalve ») : ses coupures en deux mots entiers (au pluriel aussi), à trouver tous les deux. */
function coupures(w) {
  const out = [];
  if (!/^[a-z]{6,}$/.test(w) || Object.hasOwn(LEX, w)) return out;
  for (let i = 3; i <= w.length - 3; i++) {
    const [a, b] = [w.slice(0, i), w.slice(i)];
    if (STOP.has(a) || STOP.has(b)) continue; // « surcompresseur » n'est pas « sur » et « compresseur »
    out.push([` ${a} `, ` ${b} `], [` ${a} `, b.endsWith('s') ? ` ${b.slice(0, -1)} ` : ` ${b}s `]);
  }
  return out;
}
/** Traductions d'un mot de la requête et de son singulier ; typing : mot en cours de frappe (« filt » → filtre). Un mot du
 * lexique est déjà entier : « pneu » n'est pas « pneumatique », ni « porte » « porteur ». */
function traductions(w, typing = false) {
  const keys = literal(w);
  if (typing && w.length >= 4 && !connu(w)) keys.push(...LEX_KEYS.filter((k) => k.startsWith(w)));
  return [...new Set(keys)].flatMap((k) => (Object.hasOwn(LEX, k) ? LEX[k] : [])).flatMap(versTexte);
}

/** Requête analysée : mots, numéro normalisé, repère demandé. */
function parse(q) {
  // « n° 55-0200 », « P/N 55-0200 », « réf 55-0200 » : le numéro seul (cinq chiffres et plus ; « réf 12 » reste un repère).
  const tel = fold(q).trim();
  const numero = /^(?:p\s*\/\s*n|n\s*[°º]|no\.?|numero|piece|ref(?:erence)?\.?|#)\s*:?\s*([a-z]{0,5}[\d\s.-].*)$/.exec(tel)?.[1];
  const raw = numero && numero.replace(/\D/g, '').length >= 5 ? numero : tel;
  const propre = ECRITURES.reduce((t, [de, vers]) => t.replace(de, vers), colle(raw));
  let words = propre.split(/[^a-z0-9#]+/).filter(Boolean);
  let ref = null;
  // « réf 12 », « repère 12 », « #12 » : repère d'un schéma ou d'une liste.
  const m = /^(?:#\s*|(?:ref(?:erence)?|rep(?:ere)?)\.?\s+#?)([a-z0-9]+(?:[-.][a-z0-9]+)?)\b\s*(.*)$/.exec(propre);
  if (m) { ref = m[1].toUpperCase(); words = m[2].split(/[^a-z0-9]+/).filter(Boolean); }
  // « 2.4 », « page 8.3 » : numéro de page imprimé, comparé au numéro entre parenthèses des titres de page.
  const pageTok = raw.split(/\s+/).filter((w) => !STOP.has(w));
  const pageNum = pageTok.length === 1 && PAGE_NUM.test(pageTok[0]) ? pageTok[0] : null;
  const meaningful = words.filter((w) => !STOP.has(w));
  if (meaningful.length) words = meaningful;
  const last = words.length - 1;
  return {
    raw,
    qn: normPn(raw),
    pageNum,
    ref,
    // Les mots courts doivent être complets : 2 lettres ou moins (sauf le dernier, en cours de frappe), 4 lettres ou moins au
    // lexique (« clé » n'est pas CLEANER, « vis » pas VISCOSITY, « came » pas CAMERA) et singulier de 3 lettres (« clés »).
    // lit : le mot tel qu'il est saisi (et son singulier), sans les traductions du lexique. Deux mots voisins sont aussi
    // cherchés collés (« lock washer » → LOCKWASHER), et un mot collé en deux mots (« whipcheck » → WHIP CHECK).
    words: words.map((w, i) => {
      const lit = literal(w).flatMap((a) => ((a.length <= 4 && Object.hasOwn(LEX, a)) || (a !== w && a.length <= 3) ? [` ${a} `, ...(a.endsWith('s') ? [] : [` ${a}s `])] : [` ${a}${w.length <= 2 && i !== last ? ' ' : ''}`]));
      if (w === 'oring') lit.push(' o ring');
      if (w === 'estop') lit.push(' e stop');
      for (const [a, b] of [[words[i - 1], w], [w, words[i + 1]]]) if (/^[a-z]{3,}$/.test(a || '') && /^[a-z]{3,}$/.test(b || '')) lit.push(` ${a}${b}`);
      const coupes = coupures(w);
      return { w, alts: [...new Set([...lit, ...traductions(w, i === last)]), ...coupes], lit, coupes };
    }),
  };
}
/** Une des écritures (texte, ou liste de textes tous présents) est-elle dans la description ? */
const contient = (hay, alts) => alts.some((a) => (typeof a === 'string' ? hay.includes(a) : a.every((x) => hay.includes(x))));
const matchAll = (hay, words) => words.length > 0 && words.every((w) => contient(hay, w.alts));
/** Tous les mots trouvés sous leur forme saisie (« pompe » dans « Pompe à eau »), pas seulement par une traduction. */
const matchLit = (hay, words) => words.length > 0 && words.every((w) => contient(hay, w.lit));
/** Comme matchAll, mais un mot de 5 lettres ou plus peut aussi être au milieu d'un mot (« compresseur » trouve
 * « Surcompresseur ») : pour les noms d'équipements, peu nombreux. */
const matchIn = (hay, words) => words.length > 0 && words.every((w) => contient(hay, w.alts) || w.alts.some((a) => typeof a === 'string' && a.trim().length >= 5 && hay.includes(a.trim())));
/**
 * Filtre d'une liste de pièces (main.js), lu comme la recherche : accents, tirets et espaces des numéros indifférents,
 * mots français du lexique (« boulon » garde BOLT). Rend une fonction ({ ref, pns, textes }) → garder la ligne ?
 */
export function filtreLignes(saisie) {
  const P = parse(saisie);
  if (!P.raw) return () => true;
  // Mot court du lexique : au début d'un mot seulement (« oring » n'est pas CORING, ni « air » REPAIR).
  const court = P.raw.length < 6 && connu(P.raw);
  return ({ ref, pns, textes }) => {
    if (P.ref && ref.toUpperCase() === P.ref && (!P.words.length || matchAll(hayOf(...textes), P.words))) return true;
    return (!court && fold([ref, ...pns, ...textes].join(' ')).includes(P.raw))
      || (P.qn.length >= 3 && pns.some((v) => normPn(v).includes(P.qn)))
      || (!P.ref && matchAll(hayOf(ref, ...pns, ...textes), P.words));
  };
}
/** Bonus d'une correspondance par la forme saisie : à score égal, elle passe devant une traduction (« pompe » → PUMP). */
const LIT = 60;

// ------------------------------------------------------------------ faute de frappe

/** Écart entre deux mots (lettre ajoutée, oubliée, changée, ou deux voisines inversées), Infinity au-delà de max. */
function ecart(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return Infinity;
  let avant = null;
  let ligne = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const l = [i];
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(ligne[j] + 1, l[j - 1] + 1, ligne[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (avant && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, avant[j - 2] + 1);
      l.push(v);
    }
    if (Math.min(...l) > max) return Infinity;
    avant = ligne;
    ligne = l;
  }
  return ligne[b.length] <= max ? ligne[b.length] : Infinity;
}
/** Mot du vocabulaire (Map mot → nombre d'entrées) le plus proche d'un mot mal tapé, ou null : une faute dans un mot
 * de 4 à 7 lettres, deux au-delà ; même première lettre d'abord, puis mot entier, puis mot le plus courant. */
export function motProche(w, vocab) {
  const max = w.length >= 8 ? 2 : 1;
  let best = null;
  for (const [m, n] of vocab) {
    // Mot en cours de frappe (« hidrau » → hydraulique) : comparé aussi au début du mot.
    const entier = ecart(w, m, max);
    const d = Math.min(entier, m.length > w.length + max && w.length >= 5 ? ecart(w, m.slice(0, w.length), 1) + 0.5 : Infinity);
    if (d === Infinity) continue;
    const cout = d + (m[0] === w[0] ? 0 : 0.4) - Math.min(n, 999) / 10000;
    if (!best || cout < best.cout) best = { mot: m, cout };
  }
  return best?.mot || null;
}

// ------------------------------------------------------------------ données

/** Normalisation légère d'un data.json (sans le contrôle qualité de main.js). */
export function prepare(data) {
  const eq = {
    id: data.id, name: data.name, root: data.root, sheetTitles: data.sheetTitles || {},
    docWord: data.document?.kind === 'catalogue' ? 'catalogue' : 'manuel',
    assemblies: new Map(), documents: new Map(), sheetOwner: new Map(),
  };
  const rows = (parts, source) => {
    const seen = new Map();
    return (parts || []).map((raw) => {
      const [ref0, pn, qty, desc, extra = {}] = raw;
      const n = (seen.get(String(ref0)) || 0) + 1;
      seen.set(String(ref0), n);
      const ref = n === 1 ? String(ref0) : `${ref0}#${n}`;
      const r = { ...extra, ref, pn: pn || '', qty: qty ?? null, desc: desc || '', source, key: `${source.id}:${ref}` };
      if (n > 1) r.label = String(ref0);
      r.pns = [...new Set([r.pn, ...Object.values(r.sizes || {}).filter(isPnText)].filter(Boolean))];
      return r;
    });
  };
  for (const [id, a] of Object.entries(data.assemblies || {})) {
    const sheet = a.sheet || id;
    eq.assemblies.set(id, { ...a, id, sheet, page: assemblyPage(a, id, eq.sheetTitles), parts: rows(a.parts, { type: 'assembly', id, sheet }), parent: null, children: [] });
  }
  for (const asm of eq.assemblies.values()) {
    for (const p of asm.parts) {
      if (p.link && eq.assemblies.has(p.link)) {
        const c = eq.assemblies.get(p.link);
        if (!c.parent) c.parent = asm.id;
        if (!asm.children.includes(p.link)) asm.children.push(p.link);
      }
    }
  }
  ownPages(eq, data.documents || []);
  for (const d of data.documents || []) {
    eq.documents.set(d.id, { ...d, parts: rows(d.parts, { type: 'document', id: d.id, sheet: d.sheets[d.sheets.length - 1] }) });
  }
  return eq;
}

const sheetLabel = (eq, s) => (eq.docWord === 'catalogue' ? `p. ${parseInt(String(s).replace(/^\D+/, ''), 10)}` : s);

/** Index de recherche d'un équipement (normalisé par main.js ou par prepare). */
export function buildIndex(eq) {
  const parts = new Map();
  const asms = [];
  const pages = [];
  const titleOf = (src) => (src.type === 'assembly' ? eq.assemblies.get(src.id) : eq.documents.get(src.id));
  const sysCache = new Map();
  const sysOf = (id) => {
    if (!sysCache.has(id)) sysCache.set(id, eq.assemblies.has(id) ? systemOf(eq, id) : null);
    return sysCache.get(id);
  };
  const addRows = (list) => {
    for (const r of list) {
      if (!r.desc && !r.pns.length) continue;
      // Sans numéro, le manuel (ou la fiche) met un mot à la place : « Nom CAO », « non publié », « Tire-fond 6 po ». Il ne
      // réunit que les lignes de même nom : 226 pièces de la Cubex CAO n'en faisaient qu'une, sous le nom de la première.
      const main = r.pns[0] || r.supplier || '';
      const k = main ? `pn:${normPn(main)}` : r.pnText ? `mot:${normPn(r.pnText)}:${fold(r.desc)}` : `row:${r.key}`;
      let e = parts.get(k);
      if (!e) {
        e = { kind: 'part', eq, pn: r.pns.join(' / ') || r.supplier || r.pnText || '', desc: r.desc, uses: [], keys: new Set(), descs: new Set(), ctx: new Set() };
        parts.set(k, e);
      }
      const src = titleOf(r.source);
      const use = { type: r.source.type, id: r.source.id, sheet: r.source.sheet, ref: r.ref, label: r.label || r.ref, qty: r.qty != null && r.uom ? `${r.qty} ${r.uom}` : r.qty, title: src?.titleFr || src?.title || r.source.id, has3d: r.source.type === 'assembly' && a3d(eq.id, r.source.id) && !r.no3d, sys: r.source.type === 'assembly' ? sysOf(r.source.id) : null };
      e.uses.push(use);
      // Ancien numéro écrit dans le nom (« BASE FRAME (OLD NUMBER: 131F) ») : il ouvre cette pièce, pas UM-032-131FB qui le contient.
      const anciens = [...String(r.desc || '').matchAll(/OLD NUMBER: ([^)]+)/g)].map((m) => m[1]);
      for (const p of [...r.pns, r.supplier, r.pnText, r.sandvik, ...anciens]) if (p && p !== 'N/A') e.keys.add(normPn(p));
      e.descs.add(r.desc);
      // Repère qui est une taille de tige ou de casing (« HW/HWL/HQ ROD / NW CSG ») : « mâchoires HQ » trouve la ligne.
      if (/\b(?:ROD|CSG)\b/.test(r.ref || '')) e.ctx.add(r.ref);
      e.ctx.add(src?.titleFr); e.ctx.add(src?.title);
    }
  };
  for (const a of eq.assemblies.values()) {
    addRows(a.parts);
    asms.push({
      kind: 'asm', eq, id: a.id, sheet: a.sheet, title: a.titleFr || a.title, sub: a.title !== a.titleFr ? a.title : '', pn: a.pn || '',
      n: a.parts.length, has3d: a3d(eq.id, a.id), sys: sysOf(a.id), doc: false,
      hay: hayOf(a.titleFr, a.title, a.id, a.pn), key: normPn(a.pn), idn: normPn(a.id),
    });
  }
  for (const d of eq.documents.values()) {
    addRows(d.parts);
    asms.push({
      kind: 'asm', eq, id: d.id, sheet: d.sheets[0], title: d.titleFr || d.title, sub: d.title !== d.titleFr ? d.title : '', pn: d.pn || '',
      n: d.parts.length, has3d: false, sys: null, doc: true,
      hay: hayOf(d.titleFr, d.title, d.id, d.pn), key: normPn(d.pn), idn: normPn(d.id),
    });
  }
  for (const [s, t] of Object.entries(eq.sheetTitles || {})) {
    pages.push({ kind: 'page', eq, sheet: s, title: t, owner: eq.sheetOwner.get(s) || null, hay: hayOf(t, s, sheetLabel(eq, s)), idn: normPn(s) });
  }
  const list = [...parts.values()].map((e) => {
    e.hay = hayOf(...e.descs);
    if (e.descs.size > 1) e.noms = [...e.descs].map((d) => hayOf(d)); // même numéro, plusieurs noms au manuel
    e.ctxHay = hayOf(...e.descs, ...e.ctx);
    e.keys = [...e.keys].filter(Boolean);
    e.has3d = e.uses.some((u) => u.has3d);
    e.qty = e.uses[0].qty;
    delete e.descs; delete e.ctx;
    return e;
  });
  // Lignes de chaque liste (pour « réf 12 ») : repère → lignes.
  return { eq, parts: list, asms, pages };
}

// ------------------------------------------------------------------ recherche

const LIMITS = { eq: 8, part: 30, asm: 12, page: 10 }; // eq : les 8 foreuses du catalogue pour « foreuse »
// Places gardées à chaque autre équipement avant la coupe (tour à tour) : à score égal, l'ordre de l'index ne doit
// pas évincer un équipement entier (« pompe » depuis l'accueil). L'équipement affiché passe d'abord.
const PER_EQ = { eq: 1, part: 4, asm: 3, page: 2 };
/** Résultats gardés d'un groupe : l'équipement affiché d'abord, puis les autres tour à tour, puis par score. */
function keep(list, k, cur, more) {
  list.sort((a, b) => b.s - a.s);
  const limit = LIMITS[k] + (more[k] || 0);
  if (list.length <= limit) return list;
  const byEq = new Map();
  for (const r of list) {
    const id = r.e.eq.id;
    if (!byEq.has(id)) byEq.set(id, []);
    byEq.get(id).push(r);
  }
  const mine = byEq.get(cur) || [];
  byEq.delete(cur);
  const room = limit - Math.min(mine.length, limit); // places laissées aux autres équipements
  const chosen = new Set();
  for (let rank = 0; rank < PER_EQ[k] && chosen.size < room; rank++) {
    for (const g of byEq.values()) if (g[rank] && chosen.size < room) chosen.add(g[rank]);
  }
  for (const r of list) { if (chosen.size >= limit) break; chosen.add(r); }
  return list.filter((r) => chosen.has(r));
}
/**
 * Résultats d'une requête dans les index déjà chargés (indexes : id → buildIndex), l'équipement affiché (cur) d'abord.
 * index : liste des équipements ; view : vue affichée ; enErreur(id) : listes non chargées ; more : « Afficher plus ».
 * Rend { P : requête analysée, out : résultats gardés par groupe, total : nombre avant la coupe }.
 */
export function chercher(q, { indexes, index, cur, view = null, enErreur = () => false, more = {} }) {
  const P = parse(q);
  const out = { eq: [], part: [], asm: [], page: [] };
  const n = P.qn.length;
  // « 2.4 », « page 8.3 » : pages dont le titre porte ce numéro (« … (2.4) ») ; aucune : recherche ordinaire.
  let pageHits = null;
  if (P.pageNum) {
    const re = new RegExp(`\\(${P.pageNum.replace(/\./g, '\\.')}(?:\\)|\\s|[,;])`);
    const hits = [...indexes.values()].flatMap((ix) => ix.pages.filter((p) => re.test(p.title)));
    if (hits.length) pageHits = new Set(hits);
  }
  // Équipements (machines entières) : nom, fabricant ou numéro d'abord, catégorie ensuite ; ceux du catalogue
  // des équipements avant le reste (outils, formulaires, matériel de la place de travail). Toujours en tête.
  if (!P.ref && !pageHits) {
    for (const e of index) {
      // Hors ligne, un équipement dont les données manquent (chargement en erreur) n'est pas proposé.
      if (enErreur(e.id)) continue;
      const nom = hayOf(e.name, e.id, e.manufacturer, ...motsUnite(e));
      let s = 0;
      if (matchAll(nom, P.words)) s = 2000 + (matchLit(nom, P.words) ? LIT : 0);
      else if (matchIn(hayOf(e.name, e.id, e.manufacturer, e.category, ...motsUnite(e)), P.words)) s = 1800;
      // Rang : celui de la machine au catalogue ; une unité du registre suit de près son modèle de base.
      const rang = VITRINE.indexOf(e.id) >= 0 ? VITRINE.indexOf(e.id) : VITRINE.indexOf(baseDe(e) || '');
      if (s) out.eq.push({ e: { kind: 'eq', eq: e }, s: s + (rang >= 0 ? 300 - rang - (baseDe(e) ? 0.5 : 0) : 0) });
    }
  }
  // Unité du registre affichée : ses listes remplacent celles de son modèle de base (pas de pièce en double) ;
  // une autre unité qui a une base n'est jamais fouillée pièce par pièce.
  const parId = new Map(index.map((e) => [e.id, e]));
  const cede = baseDe(parId.get(cur));
  for (const ix of indexes.values()) {
    if (ix.eq.id === cede || (ix.eq.id !== cur && baseDe(parId.get(ix.eq.id)))) continue;
    const here = ix.eq.id === cur ? 200 : 0; // l'équipement affiché d'abord
    if (P.ref) {
      // Repère : lignes des schémas et listes (et de la vue affichée), filtrées par les mots restants.
      for (const e of ix.parts) {
        for (const u of e.uses) {
          if (u.label.toUpperCase() !== P.ref && u.ref.toUpperCase() !== P.ref) continue;
          const inView = ix.eq.id === cur && view?.id === u.id;
          if (!(u.type === 'document' || inView)) continue;
          if (P.words.length && !matchAll(hayOf(u.title, u.id, ...e.hay.split(' ')), P.words)) continue;
          out.part.push({ e, s: (inView ? 900 : 500) + here, use: u });
        }
      }
      continue;
    }
    if (pageHits) {
      // Numéro de page imprimé trouvé dans un titre de page : seules ces pages sont proposées.
      for (const p of ix.pages) if (pageHits.has(p)) out.page.push({ e: p, s: 1000 + here });
      continue;
    }
    for (const e of ix.parts) {
      let s = 0;
      if (n >= 2) {
        for (const k of e.keys) {
          const v = k === P.qn ? 1000 : k.startsWith(P.qn) && n >= 3 ? 800 : n >= 4 && k.includes(P.qn) ? 600 : 0;
          if (v > s) s = v;
        }
      }
      if (!s && matchAll(e.hay, P.words)) {
        s = 300 + (e.hay.startsWith(P.words[0].alts[0]) ? 20 : 0) + (matchLit(e.hay, P.words) ? LIT : 0);
        // Même numéro sous deux noms au manuel (AIR FILTER ELEMENT, OIL LEVEL PROBE) : les mots pris un peu dans l'un, un
        // peu dans l'autre ne font pas un « filtre à huile » ; la pièce reste trouvée, après les vraies.
        if (P.words.length > 1 && e.noms && !e.noms.some((nom) => matchAll(nom, P.words))) s -= 100;
      }
      else if (!s && (P.words.length > 1 ? matchAll(e.ctxHay, P.words) : P.words.length && contient(e.ctxHay, P.words[0].coupes))) s = 150;
      if (s) out.part.push({ e, s: s + here + (e.has3d ? 5 : 0) });
    }
    for (const a of ix.asms) {
      let s = 0;
      if (n >= 2 && (a.idn === P.qn || (a.key && a.key === P.qn))) s = 1000;
      else if (n >= 3 && a.key && a.key.startsWith(P.qn)) s = 700;
      else if (matchAll(a.hay, P.words)) s = 400 + (matchLit(a.hay, P.words) ? LIT : 0);
      if (s) out.asm.push({ e: a, s: s + here + (a.doc ? 0 : 3) });
    }
    for (const p of ix.pages) {
      let s = 0;
      if (n >= 2 && p.idn === P.qn) s = 1000;
      else if (matchAll(p.hay, P.words)) s = 300 + (matchLit(p.hay, P.words) ? LIT : 0);
      if (s) out.page.push({ e: p, s: s + here });
    }
  }
  const total = {};
  for (const k of Object.keys(out)) {
    total[k] = out[k].length;
    out[k] = keep(out[k], k, cur, more);
  }
  return { P, out, total };
}

// ------------------------------------------------------------------ module

export default {
  id: 'recherche',
  order: 20,

  init(ctx) {
    const { esc } = ctx;
    const { icon } = ctx.icons;
    const input = document.querySelector('#q');
    const box = input?.closest('.search');
    if (!input || !box) return; // en-tête absent : rien à faire

    // ---------------------------------------------------------------- champ de l'en-tête
    // Téléphone : l'invite tient en entier dans le champ.
    const etroit = window.matchMedia('(max-width: 600px)');
    const invite = () => { input.placeholder = etroit.matches ? 'Pièce, n°…' : 'Équipement, pièce, assemblage…'; };
    etroit.addEventListener('change', invite);
    invite();
    input.title = 'Rechercher dans tout le catalogue (raccourci : « / » ou Ctrl+K)';
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', 'rch-list');
    input.setAttribute('enterkeyhint', 'search');
    const kbd = document.createElement('kbd');
    kbd.className = 'rch-kbd';
    kbd.textContent = '/';
    kbd.title = 'Raccourci : « / » ou Ctrl+K';
    box.appendChild(kbd);
    box.classList.add('rch-box');

    // ---------------------------------------------------------------- fenêtre des résultats
    const pop = document.createElement('div');
    pop.className = 'rch-pop';
    pop.hidden = true;
    pop.innerHTML = `
      <div class="rch-head">
        <button type="button" class="rch-back" aria-label="Fermer la recherche">${icon('gauche', { size: 20 })}</button>
        <div class="rch-field">${icon('recherche', { size: 16 })}<input type="search" class="rch-input" autocomplete="off" enterkeyhint="search"
          placeholder="Équipement, n° de pièce, description…" aria-label="Rechercher" role="combobox" aria-controls="rch-list" aria-expanded="true"></div>
      </div>
      <div class="rch-list" id="rch-list" role="listbox" aria-label="Résultats de la recherche"></div>
      <div class="rch-foot"><span class="rch-status"></span><span class="rch-keys"><kbd>↑</kbd><kbd>↓</kbd> choisir · <kbd>Entrée</kbd> ouvrir · <kbd>Échap</kbd> fermer</span></div>`;
    document.body.appendChild(pop);
    const list = pop.querySelector('.rch-list');
    const inner = pop.querySelector('.rch-input');
    const status = pop.querySelector('.rch-status');
    let full = false; // plein écran (téléphone)
    const field = () => (full ? inner : input);

    // ---------------------------------------------------------------- index (une fois par équipement)
    const indexes = new Map(); // id → index
    const state = new Map(); // id → 'loading' | 'ready' | 'error'
    const ensureCurrent = () => {
      const eq = ctx.equipment;
      if (eq && !indexes.has(eq.id)) { indexes.set(eq.id, buildIndex(eq)); state.set(eq.id, 'ready'); }
    };
    let loadingAll = null;
    let enCours = false; // listes de pièces pas encore toutes arrivées : « rien trouvé » n'est pas encore vrai
    /** Listes de pièces de tous les équipements, quatre à la fois (réseau lent : une par une, l'attente se comptait en minutes). */
    const loadAll = () => {
      if (loadingAll) return loadingAll;
      // Unité du registre : listes de son modèle de base, déjà indexées avec lui. En erreur : redemandé.
      const file = ctx.index.filter((e) => !baseDe(e) && (!state.has(e.id) || state.get(e.id) === 'error'));
      for (const e of file) state.set(e.id, 'loading');
      const ouvrier = async () => {
        while (file.length) {
          const e = file.shift();
          if (!indexes.has(e.id)) {
            try {
              const res = await fetch(`equipment/${e.id}/data.json`);
              if (!res.ok) throw new Error(String(res.status));
              const data = await res.json();
              if (!indexes.has(e.id)) indexes.set(e.id, buildIndex(prepare(data)));
              state.set(e.id, 'ready');
            } catch (err) {
              state.set(e.id, 'error');
              console.warn(`[recherche] ${e.id} : données non chargées`, err);
            }
          }
          redessine();
          await new Promise((r) => setTimeout(r, 0)); // laisse respirer la page entre deux équipements
        }
      };
      enCours = !!file.length;
      loadingAll = Promise.all([1, 2, 3, 4].map(ouvrier)).finally(() => {
        enCours = false;
        redessine();
        if ([...state.values()].includes('error')) loadingAll = null; // réseau revenu : nouvel essai à la prochaine ouverture
      });
      return loadingAll;
    };
    let prevu = 0;
    /** Une liste est arrivée : résultats redessinés (quatre fois par seconde au plus), sans bouger ce qu'on regarde. */
    const redessine = () => {
      prevu ||= setTimeout(() => { prevu = 0; if (!pop.hidden) render(true); }, 250);
    };
    ctx.on('equipment', () => { ensureCurrent(); if (!pop.hidden) render(true); });

    // ---------------------------------------------------------------- recherche
    // « Afficher plus » : résultats ajoutés à chaque groupe (remis à zéro à chaque nouvelle requête).
    const more = { eq: 0, part: 0, asm: 0, page: 0 };
    const find = (q) => chercher(q, { indexes, index: ctx.index, cur: ctx.equipment?.id, view: ctx.view, enErreur: (id) => state.get(id) === 'error', more });

    /** Mots de l'index (4 lettres et plus, sans chiffre), des noms d'équipements et du lexique français → nombre
     * d'entrées. Complété seulement par les équipements arrivés depuis le dernier appel (la recherche se redessine à
     * chacun pendant le chargement). */
    const vocab = new Map(LEX_KEYS.filter((k) => k.length >= 4).map((k) => [k, 500]));
    const lus = new Set();
    const vocabulaire = () => {
      const ajoute = (hay) => { for (const m of hay.split(' ')) if (m.length >= 4 && !/[0-9]/.test(m)) vocab.set(m, (vocab.get(m) || 0) + 1); };
      for (const [id, ix] of indexes) {
        if (lus.has(id)) continue;
        lus.add(id);
        for (const l of [ix.parts, ix.asms, ix.pages]) for (const e of l) ajoute(e.hay);
      }
      if (!lus.has(ctx.index)) {
        lus.add(ctx.index);
        for (const e of ctx.index) ajoute(hayOf(e.name, e.manufacturer, e.category, ...motsUnite(e)));
      }
      return vocab;
    };
    /**
     * Requête sans résultat dont un mot est mal tapé : la même, avec le mot connu le plus proche (« verrin » → verin).
     * null si tout est connu ou si rien n'est assez proche. Jamais un numéro de pièce : un chiffre deviné donnerait
     * une autre pièce.
     */
    function corrige(q) {
      const P = parse(q);
      if (P.ref || P.pageNum || !P.words.length) return null;
      const connus = [...vocabulaire().keys()];
      let change = false;
      const mots = P.words.map(({ w }) => {
        if (w.length < 4 || /[0-9#]/.test(w) || connus.some((m) => m.startsWith(w)) || connu(w)) return w;
        const m = motProche(w, vocab);
        if (m) change = true;
        return m || w;
      });
      return change ? mots.join(' ') : null;
    }

    // ---------------------------------------------------------------- affichage
    let flat = []; // résultats (indices des options)
    let ordre = []; // indices dans l'ordre affiché
    let active = -1;
    let lastQ = null;
    let focusAfter = null; // « Afficher plus » : option à activer après le nouveau rendu ({ group, n })
    const hl = (text, P) => {
      const ws = P.words.flatMap((w) => w.alts.flat().map((a) => a.trim())).filter((a) => a.length >= 2 && /^[a-z0-9 -]+$/.test(a));
      if (!ws.length) return esc(text);
      const re = new RegExp(`\\b(${ws.map((w) => w.replace(/[ -]/g, '[^a-z0-9]+')).join('|')})`, 'gi');
      // Texte découpé avant d'être échappé : « amp » ou « 39 » ne doivent pas marquer l'intérieur de « &amp; », « &#39; ».
      return String(text ?? '').split(re).map((t, i) => (i % 2 ? `<mark>${esc(t)}</mark>` : esc(t))).join('');
    };
    const eqTag = (eq) => (eq.id === ctx.equipment?.id ? '' : `<span class="rch-eq">${esc(eq.name)}</span>`);
    const dot = (sys) => `<span class="rch-dot" style="--c:${sys ? sys.color : 'var(--sys-0)'}" title="${esc(sys ? `Système : ${sys.title}` : 'Hors système')}"></span>`;
    const usesHtml = (e, eq) => {
      const max = 3;
      const chips = e.uses.slice(0, max).map((u, i) => `<span class="rch-use" data-use="${i}" title="Ouvrir ${esc(u.title)} et sélectionner la pièce">${esc(sheetLabel(eq, u.sheet))} · ${esc(u.title)} · réf. ${esc(u.label)}${u.qty != null ? ` ×${esc(u.qty)}` : ''}</span>`).join('');
      return chips + (e.uses.length > max ? `<span class="rch-more">+ ${e.uses.length - max} autre${e.uses.length - max > 1 ? 's' : ''}</span>` : '');
    };

    /** Même résultat d'un rendu à l'autre (les entrées de l'index ne changent pas ; celles des machines sont refaites). */
    const meme = (a, b) => (a.more || b.more ? a.more === b.more : a.use === b.use && (a.e === b.e || (a.e.kind === 'eq' && b.e.kind === 'eq' && a.e.eq === b.e.eq)));
    /** suite : même requête, des listes viennent d'arriver ; l'option choisie et le défilement restent où ils sont. */
    function render(suite = false) {
      ensureCurrent();
      const q = field().value;
      const garde = suite && q === lastQ && (list.scrollTop > 0 || active !== ordre[0]) ? { option: flat[active], top: list.scrollTop } : null;
      const t0 = performance.now();
      flat = [];
      ordre = [];
      active = -1;
      if (q.trim().length < 2) {
        list.innerHTML = `<div class="rch-help">
          <p><strong>Cherchez dans ${ctx.index.length > 1 ? `les ${ctx.index.length} équipements du catalogue` : 'le catalogue'}</strong>, l'équipement affiché en premier :</p>
          <ul><li>le <b>nom d'un équipement</b> (foreuse, compresseur, DU311…) : la machine entière s'ouvre ;</li>
          <li>un <b>numéro de pièce</b>, entier ou partiel — tirets, espaces et majuscules facultatifs ;</li>
          <li>des <b>mots de la description</b>, en anglais comme au manuel ou en français (vérin, pompe, flexible…) ;</li>
          <li>un <b>repère de schéma</b> : « réf 12 » ou « #12 », suivi au besoin d'un mot du titre (« réf 12 hydraulique ») ;</li>
          <li>un <b>titre d'assemblage</b>, de schéma ou de page, ou son numéro (P042).</li></ul></div>`;
        updateStatus(0);
        setExpanded(true);
        return;
      }
      // Nouvelle requête : les groupes reprennent leur longueur d'origine.
      if (q !== lastQ) Object.keys(more).forEach((k) => { more[k] = 0; });
      let { P, out, total } = find(q);
      let corrigee = null; // rien trouvé, un mot mal tapé : résultats du mot le plus proche, annoncés comme tels
      if (!Object.values(total).some(Boolean) && !enCours) {
        const c = corrige(q);
        const r = c && find(c);
        if (r && Object.values(r.total).some(Boolean)) { corrigee = c; ({ P, out, total } = r); }
      }
      pop.dataset.find = (performance.now() - t0).toFixed(1);
      const html = { eq: [], part: [], asm: [], page: [] };
      /** Nombre affiché dans l'en-tête d'un groupe : « 12 sur 40 » quand la liste est coupée. */
      const count = (k) => `${out[k].length}${total[k] > out[k].length ? ` sur ${total[k]}` : ''}`;
      /** Dernière option d'un groupe coupé : « Afficher plus ». */
      const moreOpt = (k) => {
        const left = total[k] - out[k].length;
        if (left <= 0) return;
        const i = flat.push({ more: k, n: out[k].length }) - 1;
        html[k].push(`<div class="rch-opt rch-moreopt" role="option" id="rch-o${i}" data-i="${i}" aria-selected="false">
            <span class="rch-ico">${icon('droite', { size: 16 })}</span>
            <div class="rch-main"><div class="rch-l1"><span class="rch-title">Afficher ${Math.min(left, LIMITS[k])} de plus</span><span class="rch-qty">${left} autre${left > 1 ? 's' : ''}</span></div></div></div>`);
      };
      let groups = html.eq;
      if (out.eq.length) {
        groups.push(`<div class="rch-group" role="presentation">Équipements <span>${count('eq')}</span></div>`);
        for (const r of out.eq) {
          const e = r.e.eq;
          const i = flat.push(r) - 1;
          const img = VITRINE.includes(e.id) || estUnite(e) ? `equipment/${e.id}/vitrine.webp` : e.thumbnail;
          groups.push(`<div class="rch-opt rch-machine" role="option" id="rch-o${i}" data-i="${i}" aria-selected="false">
            ${img ? `<img class="rch-img" src="${esc(img)}" alt="" loading="lazy" onerror="${img !== e.thumbnail && e.thumbnail ? `if(this.dataset.repli){this.onerror=null;this.style.visibility='hidden'}else{this.dataset.repli=1;this.src='${esc(e.thumbnail)}'}` : `this.onerror=null;this.style.visibility='hidden'`}">` : `<span class="rch-ico">${icon('cube', { size: 16 })}</span>`}
            <div class="rch-main">
              <div class="rch-l1"><span class="rch-title">${hl(e.name, P)}</span></div>
              <div class="rch-uses">${esc((estUnite(e) ? [`Registre · unité réelle ${numeroDe(e)}`, e.manufacturer] : [e.manufacturer, e.category]).filter(Boolean).join(' · '))}</div>
            </div></div>`);
        }
        moreOpt('eq');
      }
      groups = html.part;
      if (out.part.length) {
        groups.push(`<div class="rch-group" role="presentation">${P.ref ? `Repère ${esc(P.ref)}` : 'Pièces'} <span>${count('part')}</span></div>`);
        for (const r of out.part) {
          const { e } = r;
          const i = flat.push(r) - 1;
          const u = r.use || bestUse(e);
          const sys = u.sys;
          groups.push(`<div class="rch-opt" role="option" id="rch-o${i}" data-i="${i}" aria-selected="false">
            ${dot(sys)}
            <div class="rch-main">
              <div class="rch-l1"><span class="rch-pn mono">${esc(e.pn || '—')}</span>${e.has3d ? '<span class="rch-3d" title="La pièce a un objet 3D">3D</span>' : ''}${eqTag(e.eq)}
                <span class="rch-qty">${r.use ? (r.use.qty != null ? `qté ${esc(r.use.qty)}` : '') : e.qty != null ? `qté ${esc(e.qty)}` : ''}</span></div>
              <div class="rch-desc">${hl(e.desc, P)}</div>
              <div class="rch-uses">${r.use ? `<span class="rch-use" data-use="${e.uses.indexOf(r.use)}">${esc(sheetLabel(e.eq, r.use.sheet))} · ${esc(r.use.title)} · réf. ${esc(r.use.label)}</span>` : usesHtml(e, e.eq)}</div>
            </div></div>`);
        }
        moreOpt('part');
      }
      groups = html.asm;
      if (out.asm.length) {
        groups.push(`<div class="rch-group" role="presentation">Assemblages et schémas <span>${count('asm')}</span></div>`);
        for (const r of out.asm) {
          const a = r.e;
          const i = flat.push(r) - 1;
          groups.push(`<div class="rch-opt" role="option" id="rch-o${i}" data-i="${i}" aria-selected="false">
            ${dot(a.sys)}
            <div class="rch-main">
              <div class="rch-l1"><span class="rch-sheet mono">${esc(sheetLabel(a.eq, a.sheet))}</span><span class="rch-title">${hl(a.title, P)}</span>${a.has3d ? '<span class="rch-3d" title="Assemblage en 3D">3D</span>' : ''}${eqTag(a.eq)}</div>
              <div class="rch-uses">${a.doc ? 'Schéma / liste' : 'Assemblage'} · ${a.n} ligne${a.n > 1 ? 's' : ''}${a.pn ? ` · <span class="mono">${esc(a.pn)}</span>` : ''}${a.sub ? ` · ${esc(a.sub)}` : ''}${a.sys ? ` · ${esc(a.sys.title)}` : ''}</div>
            </div></div>`);
        }
        moreOpt('asm');
      }
      groups = html.page;
      if (out.page.length) {
        groups.push(`<div class="rch-group" role="presentation">Pages du manuel <span>${count('page')}</span></div>`);
        for (const r of out.page) {
          const p = r.e;
          const i = flat.push(r) - 1;
          groups.push(`<div class="rch-opt" role="option" id="rch-o${i}" data-i="${i}" aria-selected="false">
            <span class="rch-ico">${icon('page', { size: 16 })}</span>
            <div class="rch-main">
              <div class="rch-l1"><span class="rch-sheet mono">${esc(sheetLabel(p.eq, p.sheet))}</span><span class="rch-title">${hl(p.title, P)}</span>${eqTag(p.eq)}</div>
            </div></div>`);
        }
        moreOpt('page');
      }
      // Groupes dans l'ordre de leur meilleur résultat (à égalité : pièces, assemblages, pages).
      const order = ['eq', 'part', 'asm', 'page'].filter((k) => out[k].length).sort((a, b) => (out[b][0].s - out[a][0].s) || 0);
      const all = order.flatMap((k) => html[k]).join('');
      // Navigation au clavier dans l'ordre affiché.
      list.innerHTML = (all && corrigee ? `<div class="rch-corr" role="presentation">Rien trouvé pour « ${esc(q)} ». Voici « <b>${esc(corrigee)}</b> » :</div>` : '') + all
        || (enCours ? `<div class="rch-empty">Recherche en cours de « ${esc(q)} » : des listes de pièces arrivent encore.</div>` : '')
        || `<div class="rch-empty">Rien trouvé pour « ${esc(q)} ». Essayez un numéro partiel, un autre mot de la description ou « réf 12 » pour un repère de schéma.</div>`;
      const shown = [...list.querySelectorAll('.rch-opt')].map((o) => +o.dataset.i);
      ordre = shown;
      lastQ = q;
      // Après « Afficher plus » : le premier résultat ajouté devient l'option active, la liste garde sa position.
      const after = focusAfter;
      focusAfter = null;
      const next = after && flat.findIndex((r) => !r.more && out[after.group].indexOf(r) === after.n);
      if (after && next >= 0) {
        list.scrollTop = after.top;
        setActive(next, true);
      } else {
        const rang = garde?.option ? flat.findIndex((r) => meme(r, garde.option)) : -1;
        if (shown.length) setActive(rang >= 0 ? rang : shown[0], false); // sans défilement : pas de mise en page forcée à chaque frappe
        list.scrollTop = garde ? garde.top : 0;
      }
      updateStatus(performance.now() - t0);
      setExpanded(true);
    }
    function updateStatus(ms) {
      const tous = ctx.index;
      const etat = (e) => state.get(baseDe(e) || e.id); // unité du registre : listes de son modèle de base
      const ready = tous.filter((e) => etat(e) === 'ready').length;
      const err = tous.filter((e) => etat(e) === 'error').length;
      // Hors ligne, les équipements non gardés par le service worker manquent : c'est normal, on le dit ainsi.
      const manque = navigator.onLine === false ? `${err} non gardé${err > 1 ? 's' : ''} hors ligne` : `${err} indisponible${err > 1 ? 's' : ''}`;
      status.textContent = `${enCours ? `Chargement du catalogue : ${ready + err}/${tous.length}…` : `${ready} équipement${ready > 1 ? 's' : ''} indexé${ready > 1 ? 's' : ''}`}${err ? ` · ${manque}` : ''}`;
      pop.dataset.ms = ms.toFixed(1);
    }
    function setExpanded(on) {
      input.setAttribute('aria-expanded', String(on && !full));
    }
    function setActive(i, scroll = true) {
      const opts = list.querySelectorAll('.rch-opt');
      opts.forEach((o) => { o.classList.remove('on'); o.setAttribute('aria-selected', 'false'); });
      active = i;
      const o = list.querySelector(`#rch-o${i}`);
      if (!o) { field().removeAttribute('aria-activedescendant'); return; }
      o.classList.add('on');
      o.setAttribute('aria-selected', 'true');
      field().setAttribute('aria-activedescendant', o.id);
      if (scroll) o.scrollIntoView({ block: 'nearest' });
    }

    // ---------------------------------------------------------------- ouverture / fermeture
    function place() {
      if (full) return;
      const r = box.getBoundingClientRect();
      const w = Math.min(640, window.innerWidth - 32);
      const left = Math.max(16, Math.min(r.right - w, window.innerWidth - 16 - w));
      pop.style.left = `${left}px`;
      pop.style.top = `${Math.round(r.bottom + 6)}px`;
      pop.style.width = `${w}px`;
    }
    let layer = null; // entrée d'historique du plein écran (Retour du navigateur le ferme)
    const shell = document.getElementById('shell');
    function open({ focus = true } = {}) {
      const was = !pop.hidden && full;
      full = ctx.narrow();
      pop.classList.toggle('full', full);
      document.body.classList.toggle('rch-full', full);
      if (full) {
        inner.value = input.value;
        // Plein écran : la scène quitte son propre plein écran, le reste du site sort de la tabulation.
        ctx.ui.exitFullscreen();
        if (shell) shell.inert = true;
        if (!was) layer = ctx.ui.historyLayer(() => close({ fromHistory: true }));
      } else ctx.ui.exitFullscreen();
      pop.hidden = false;
      place();
      loadAll();
      // Plein écran : le champ de l'en-tête est recouvert (inert), la saisie passe au champ de la couche.
      if (full) inner.focus();
      else if (focus && document.activeElement !== input) input.focus();
      render(true); // même requête : des listes ont pu arriver pendant que la fenêtre était fermée
    }
    function close({ blur = true, fromHistory = false, refocus = false } = {}) {
      if (pop.hidden) return;
      if (full) input.value = inner.value;
      pop.hidden = true;
      document.body.classList.remove('rch-full');
      if (shell) shell.inert = false;
      const rel = layer;
      layer = null;
      if (!fromHistory) rel?.();
      setExpanded(false);
      if (blur) { input.blur(); inner.blur(); }
      // Clavier (Échap en plein écran) : le focus revient au champ de l'en-tête, qui ne rouvre plus la couche.
      if (refocus && full) input.focus({ preventScroll: true });
      full = false;
    }
    window.addEventListener('resize', () => {
      if (pop.hidden) return;
      if (full !== ctx.narrow()) close();
      else place();
    });

    // ---------------------------------------------------------------- saisie et clavier
    const onInput = (e) => {
      if (full && e.target === input) inner.value = input.value; // saisie arrivée dans le champ de l'en-tête
      if (pop.hidden) open({ focus: false }); else render();
    };
    input.addEventListener('input', onInput);
    inner.addEventListener('input', onInput);
    // Ordinateur : la liste s'ouvre à la prise du focus. Téléphone : au toucher (ou à la frappe, Entrée) ;
    // un Tab qui passe par le champ ne doit pas ouvrir le plein écran (il retiendrait le focus).
    input.addEventListener('focus', () => { if (!ctx.narrow()) open({ focus: false }); });
    input.addEventListener('click', () => { if (pop.hidden) open(); });
    const onKey = (e) => {
      const n = flat.length;
      const pos = ordre.indexOf(active);
      if (e.key === 'ArrowDown') { e.preventDefault(); if (n) setActive(ordre[(pos + 1) % n]); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (n) setActive(ordre[(pos - 1 + n) % n]); }
      else if (e.key === 'Enter') { e.preventDefault(); if (pop.hidden) open(); else if (n) pick(active >= 0 ? active : ordre[0]); }
      else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation(); // ne pas désélectionner la pièce ni fermer la page en même temps
        if (!pop.hidden) close({ refocus: true });
        else { input.value = ''; input.blur(); }
      } else if (e.key === 'Tab' && !full) close({ blur: false });
      else if (e.key === 'Tab' && full) {
        // Plein écran : le focus reste dans la couche (retour ‹ ↔ champ).
        if (e.target === inner) { e.preventDefault(); pop.querySelector('.rch-back').focus(); }
      }
    };
    input.addEventListener('keydown', onKey);
    inner.addEventListener('keydown', onKey);
    pop.querySelector('.rch-back').addEventListener('click', () => close());
    pop.querySelector('.rch-back').addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); inner.focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close({ refocus: true }); }
    });
    // Échap hors du champ (fenêtre ouverte, focus ailleurs) : la fenêtre d'abord.
    ctx.ui.onEscape(() => { if (pop.hidden) return false; close(); return true; }, 120);

    // Raccourcis globaux : « / » (hors champ de saisie) ou Ctrl+K / Cmd+K. Visionneuse des pages ouverte (fenêtre
    // modale : le champ de l'en-tête est hors d'atteinte, #shell inerte) : rien.
    document.addEventListener('keydown', (e) => {
      if (shell?.inert && pop.hidden) return;
      const t = e.target;
      const typing = t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey) && !e.altKey) {
        e.preventDefault();
        open();
        field().select();
      } else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        open();
        field().select();
      }
    });

    // Clic dans la liste (sans perdre le focus du champ sur ordinateur).
    pop.addEventListener('mousedown', (e) => { if (!full && e.target !== inner) e.preventDefault(); });
    list.addEventListener('mousemove', (e) => {
      const o = e.target.closest('.rch-opt');
      if (o && +o.dataset.i !== active) setActive(+o.dataset.i, false);
    });
    list.addEventListener('click', (e) => {
      const o = e.target.closest('.rch-opt');
      if (!o) return;
      const chip = e.target.closest('[data-use]');
      pick(+o.dataset.i, chip ? +chip.dataset.use : null);
    });
    // Clic ailleurs : fermer (ordinateur).
    document.addEventListener('pointerdown', (e) => {
      if (pop.hidden || full) return;
      if (pop.contains(e.target) || box.contains(e.target)) return;
      close({ blur: false });
    });

    // ---------------------------------------------------------------- navigation
    /** Usage préféré d'une pièce : vue affichée, puis objet 3D, puis le premier. */
    function bestUse(e) {
      const v = ctx.view;
      const cur = e.eq.id === ctx.equipment?.id;
      return (cur && v && e.uses.find((u) => u.id === v.id)) || e.uses.find((u) => u.has3d) || e.uses[0];
    }
    let pending = null;
    /** Ouvre la vue (équipement, assemblage ou document), puis appelle then(). */
    function openView(eqId, viewId, then) {
      pending?.();
      pending = null;
      const hash = ctx.hashFor(viewId, eqId);
      const pageOpen = document.body.classList.contains('page-open');
      if (ctx.equipment?.id === eqId && ctx.view?.id === viewId && decodeURIComponent(location.hash) === hash) {
        // Vue déjà affichée (sous une page sans adresse propre, comme « Sur le dessin ») : la page se ferme.
        if (pageOpen) ctx.ui.closePage();
        then?.();
        return;
      }
      if (then) {
        const off = ctx.on('route', (d) => {
          if (d.equipmentId !== eqId || d.view?.id !== viewId) return;
          stop();
          // Laisse la vue finir de s'afficher (liste, 3D) avant de sélectionner.
          requestAnimationFrame(() => then());
        });
        const timer = setTimeout(() => stop(), 20000);
        const stop = () => { off(); clearTimeout(timer); if (pending === stop) pending = null; };
        pending = stop;
      }
      ctx.go(hash);
    }
    /** Après un choix au clavier, le focus va au résultat (titre de la fiche, ligne choisie ou liste) plutôt qu'au <body>. */
    function focusResult(kind = 'part') {
      const a = document.activeElement;
      if (a && a !== document.body && a !== input && !a.closest('[inert]')) return; // déjà placé (visionneuse, page)
      const title = document.querySelector('#panel .phead h1');
      const el = kind === 'asm' ? title
        : (ctx.ui.sidePanel.isOpen && ctx.ui.sidePanel.owner === 'fiche' && ctx.ui.sidePanel.element.querySelector('.sp-title'))
          || document.querySelector('#rows tr.sel') || title;
      if (!el || !el.isConnected || el.closest('[inert]') || !el.getClientRects().length) return;
      if (!el.hasAttribute('tabindex')) el.tabIndex = -1;
      el.focus({ preventScroll: true });
    }
    function selectUse(u) {
      // La fiche de la pièce s'ouvre (sur téléphone : volet bas de la vue, la pièce cadrée au-dessus).
      ctx.viewer.select(u.ref);
      document.querySelector('#rows tr.sel')?.scrollIntoView({ block: 'center' });
      if (ctx.narrow() && !ctx.ui.sidePanel.isOpen) ctx.ui.setPane(ctx.viewer.is3d ? 'stage' : 'panel');
      focusResult();
    }
    function pick(i, useIdx = null) {
      const r = flat[i];
      if (!r) return;
      if (r.more) {
        // « Afficher plus » : le groupe s'allonge, la recherche reste ouverte.
        more[r.more] += LIMITS[r.more];
        focusAfter = { group: r.more, n: r.n, top: list.scrollTop };
        render();
        return;
      }
      const e = r.e;
      close();
      input.value = '';
      lastQ = null;
      if (e.kind === 'part') {
        const u = useIdx != null ? e.uses[useIdx] : r.use || bestUse(e);
        openView(e.eq.id, u.id, () => selectUse(u));
      } else if (e.kind === 'asm') {
        openView(e.eq.id, e.id, () => { if (ctx.narrow()) ctx.ui.setPane(ctx.viewer.is3d ? 'stage' : 'panel'); focusResult('asm'); });
      } else if (e.kind === 'page') {
        if (e.eq.id === ctx.equipment?.id) ctx.openPage(e.sheet);
        else openView(e.eq.id, e.owner || e.eq.root, () => ctx.openPage(e.sheet));
      } else if (e.kind === 'eq') {
        // Machine entière : vue « équipement seul » (vitrine.js), ou l'aperçu de l'équipement sans 3D.
        pending?.();
        pending = null;
        ctx.go(ctx.hashFor('equipement', e.eq.id));
      }
    }

    // Index du catalogue : chargé à la première ouverture de la recherche (open → loadAll), pas avant.
  },
};
