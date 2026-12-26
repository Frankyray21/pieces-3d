// Contrôle de la recherche et du filtre des listes (src/ui/features/recherche.js), sans navigateur, sur les vraies
// listes de pièces : accents, tirets et espaces indifférents, mots français, mots du métier, faute de frappe.
//
// Usage : node scripts/check-recherche.mjs
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const RACINE = join(import.meta.dirname, '..');
globalThis.location ??= { search: '', hash: '', href: 'http://localhost/' }; // lu par src/data/refonte.js, absent de Node
const vite = await createServer({
  root: RACINE, configFile: false, appType: 'custom', logLevel: 'error', cacheDir: join(tmpdir(), 'pieces-3d-check-recherche'),
  server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] },
});
let failed = false;
const verifie = (ok, msg) => { console.log(`${ok ? '✓' : '✕'} ${msg}`); if (!ok) failed = true; };
try {
  const { filtreLignes, motProche, connu, chercher, buildIndex, prepare } = await vite.ssrLoadModule('/src/ui/features/recherche.js');
  const lis = (...f) => JSON.parse(readFileSync(join(RACINE, 'public', 'equipment', ...f), 'utf8'));
  const { assemblies: A, documents } = lis('stm-1500', 'data.json');
  const lignes = (id) => A[id].parts.map(([ref, pn, , desc, x]) => ({ ref: String(ref), pns: [pn].filter(Boolean), textes: [desc, A[x?.link]?.titleFr].filter(Boolean) }));
  const garde = (id, q) => { const f = filtreLignes(q); return lignes(id).filter(f).map((l) => l.ref); };

  // Filtre d'une liste.
  const tout = lignes('P010').map((l) => l.ref);
  verifie(garde('P010', '').length === tout.length, 'filtre vide : toute la liste');
  const verins = garde('P010', 'vérin');
  verifie(['6', '8', '18'].every((r) => verins.includes(r)), `« vérin » trouve les vérins (CYLINDER) : ${verins.join(', ')}`);
  for (const q of ['verin', 'VÉRIN', ' verin ']) verifie(garde('P010', q).join() === verins.join(), `« ${q} » : même résultat que « vérin »`);
  for (const q of ['UM-064-800AA', 'um064800aa', 'UM 064 800 AA']) verifie(garde('P010', q).join() === '22', `numéro « ${q} » : ligne 22 seulement`);
  verifie(garde('P027', 'écrou').join() === '5' && garde('P027', 'boulon').includes('1'), 'P027 : « écrou » et « boulon » trouvent NUT et BOLT');
  verifie(garde('P010', 'zzzz').length === 0, 'mot inconnu : aucune ligne');
  verifie(garde('P022', 'oring').length === 3 && garde('P022', 'oring').join() === garde('P022', 'O-ring').join(), `P022 : « oring » garde les 3 O-RING : ${garde('P022', 'oring').join(', ')}`);
  verifie(!filtreLignes('oring')({ ref: '1', pns: [], textes: ['Coring bit'] }) && filtreLignes('nut')({ ref: '1', pns: [], textes: ['LOCKNUT'] }), '« oring » ne garde pas CORING BIT ; « nut » garde toujours LOCKNUT');

  // Recherche globale, sur les listes de tous les équipements : les mots du métier, comme on les dit ou les écrit.
  const { equipment } = lis('index.json');
  const indexes = new Map(equipment.filter((e) => !e.unite?.base).map((e) => [e.id, buildIndex(prepare(lis(e.id, 'data.json')))]));
  const pieces = (q) => chercher(q, { indexes, index: equipment, more: { part: 1e6 } }).out.part;
  const toutes = [...indexes.values()].flatMap((ix) => ix.parts);
  for (const [q, autant] of [['oring', 'o-ring'], ['O ring', 'o-ring'], ['whipcheck', 'whip check'], ['checkvalve', 'check valve'], ['foret', 'bit'], ['trépan', 'bit'], ['taillant', 'bit'], ['collant', 'decal'],
    ['boyaux', 'boyau'], ['tuyaux', 'tuyau'], ['clés', 'clé'], ['panneaux', 'panneau'], ['clé anglaise', 'clé à molette'], ['centreur', 'centralizer'], ['ampoule', 'lampe'],
    ['filtre à gasoil', 'filtre à carburant'], ['filtre à diesel', 'filtre à carburant'], ['n° 55-0200', '55-0200'], ['P/N 55-0200', '55-0200']]) {
    const [a, b] = [q, autant].map((x) => new Set(pieces(x).map((r) => r.e)));
    verifie(a.size > 0 && a.size === b.size && [...a].every((e) => b.has(e)), `« ${q} » : les mêmes pièces que « ${autant} » (${a.size} et ${b.size})`);
  }
  // [mot tapé, descriptions qui doivent toutes sortir, descriptions admises] ; une pièce trouvée seulement par le titre de
  // son ensemble (score sous 300) passe après et n'est pas jugée. Textes repliés : minuscules, sans accent ni tiret.
  for (const [q, attendues, admises] of [
    ['vanne à bille', /ball valve|valve ball/, /ball|bille/],
    ['clapet anti-retour', /check valve|valve check/, /check/],
    ["joint d'étanchéité", / (seals?|gaskets?|o ring|oring) /, / (seal|gasket|o ring|oring|packing|joint|etancheite)/],
    ['rondelle de blocage', /lock ?washer/, /(lock.*(washer|wshr))|((washer|wshr).*lock)/],
    ["plaque d'usure", /wear plate/, /wear.*plate|plate.*wear|plaque.*usure/],
    ['anneau élastique', / (snap|retaining) ring | circlip /, /(snap|retaining).*ring|ring.*retaining|circlip|anneau/],
    ["trousse d'étanchéité", /seal kit/, /kit|trousse/],
    ["séparateur d'eau", /water separator/, /water separat|separateur d eau/],
    ['goupille fendue', /cotter/, /cotter|split.*pin|pin.*split|fendue/],
    ['coussinet', / bushings? /, /bushing|coussinet/],
    ['disjoncteur', / breakers? /, /breaker|disjoncteur/],
    ['roulement à billes', /ball bearing/, /ball.*bearing|bearing.*ball|roulement/],
    ['raccord rapide', /quick (coupler|coupling|disconnect)|disconnect quick/, /quick|rapide/],
    ['cabine', / cab /, / cabs? | cabine/], // jamais CABLE
    ['goupille', / pin /, / pins? |cotterpin|hairpin|goupille/], // jamais PINION
    ['clé', / keys? | wrench/, / keys? | wrench| cles? /], // jamais CLEANER ni CLEVIS
    ['collier de serrage', / hose clamp | (t|u) bolt clamp | band clamp /, /clamp/],
    ['vérin de levage', / corner jack | jacks assembles /, /jack|( cyl.*(lift|hoist))|((lift|hoist).* cyl)|verins? de relevage/],
    ['mors', / jaws? | slips /, / jaws? | slips |machoire/],
    ['centreur', / centrali[sz]er/, /centrali[sz]er|centreur/],
    ['ampoule', / lamps? | lights? /, / lamps? | lights? |lampe/],
    ['carrousel', / carousel/, /carousel|carrousel/],
    ['vérin de direction', /steer cylinder/, /steer.*cyl|cyl.*steer/],
    ['échangeur', / heat exchanger /, /exchanger|cooler|echangeur/],
    ['injecteur', / injectors? /, /inject/],
    ['prise électrique', / receptacle /, /receptacle|socket|prise/],
    ['grappin', / grapple /, /grapple|grappin/],
    ['pneu', / tires? /, / tires? | pneus? /], // ni TIRE-FOND, ni « pneumatique »
    ['bras', / arms? /, / arms? | bras /], // jamais BRASS
    ['came', / cam /, / cams? | cames? /], // jamais CAMERA
    ['couple', / torque /, / torque |couple/], // jamais COUPLING
    ['main courante', / hand rail /, / hand rail |maincourante/], // jamais MAIN PANEL
  ]) {
    const r = pieces(q);
    const la = new Set(r.map((x) => x.e));
    const absentes = toutes.filter((e) => attendues.test(e.hay) && !la.has(e));
    const fausses = r.filter((x) => x.s >= 300 && !admises.test(x.e.hay));
    verifie(r.length > 0 && !absentes.length && !fausses.length, `« ${q} » : ${r.length} pièces${absentes.length ? ` ; absentes : ${absentes.slice(0, 4).map((e) => e.desc).join(' | ')}` : ''}${fausses.length ? ` ; de trop : ${fausses.slice(0, 4).map((x) => x.e.desc).join(' | ')}` : ''}`);
  }

  // Arrêt d'urgence, comme il est écrit partout ou comme on le dit.
  const urgence = ['estop', 'e-stop', 'E Stop'].map((q) => pieces(q).map((r) => r.e)), dit = pieces("arrêt d'urgence").map((r) => r.e);
  verifie(urgence.every((l) => l.length === urgence[0].length && l.every((e) => urgence[0].includes(e))) && [urgence[0], dit].every((l) => ['CP005966', 'CX028952', '2700202', 'XY2-CH'].every((pn) => l.some((e) => e.pn === pn))),
    `« estop », « e-stop » et « e stop » : les mêmes ${urgence[0].length} pièces (E-STOP, ESTOP, EMERGENCY STOP) ; « arrêt d'urgence » les trouve aussi`);

  // [numéro tapé, équipement affiché, page ou liste qui s'ouvre, numéro de la pièce] : la première pièce trouvée est la bonne.
  // Anciens numéros du treuil STM (pages 8.1, 8.3 et 8.4) : « 131F » est le bâti, pas UM-032-131FB. Transmission Funk (P054 à P056).
  for (const [q, cur, id, ...pns] of [
    ['101F', 'stm-1500', 'P039', 'SP250-1250'], ['168F', 'stm-1500', 'P039', 'SP375-3000'], ['143F', 'stm-1500', 'P041', 'UM-032-105A'], ['151F', 'stm-1500', 'P041', 'UM-041-014F', 'UM-041-020F'],
    ['131F', 'stm-1500', 'P042', 'UM-032-101A'], ['133F', 'stm-1500', 'P042', 'UM-032-131FB'], ['198F', 'stm-1500', 'P042', 'UM-041-208F'],
    ['F65024', 'stm-1500', 'P053', 'F65024'], ['F65022', 'stm-1500', 'P053', 'F65022'], ['4023372', 'stm-1500', 'P053', '4023372'], ['34H282', 'stm-1500', 'P053', 'F2518716'],
    // LP12 : mâchoires et bagues selon la taille des tiges (P022, P023), numéros Copco et Mirow compris ; fusibles et disjoncteurs (P240, P256).
    ['30-16-02', 'lp12-4845', 'T022', '30-16-02'], ['30-200', 'lp12-4845', 'T022', '30-200'], ['55-0052', 'lp12-4845', 'T022', '55-0052'], ['55-0059', 'lp12-4845', 'T022', '55-0059'],
    ['2920392', 'lp12-4845', 'T022', '30-16-01'], ['3506867', 'lp12-4845', 'T022', '55-0048'], ['18100145', 'lp12-4845', 'T022', '30-16-03'],
    ['ATDR25', 'lp12-4845', 'T240', 'ATDR25'], ['GGM10', 'lp12-4845', 'T256', 'GGM10'], ['GGM8', 'lp12-4845', 'T256', 'GGM8'], ['SSW070200T5SZ', 'lp12-4845', 'T240', 'SSW070200T5SZ'], ['M9F22116', 'lp12-4845', 'T256', 'M9F22116'],
    // Listes imprimées sur les dessins de la Cubex 6200 (toit F02, réservoir F11) et planches P07, P09 et P12 de la pompe Bean : « 39- » de TIME compris.
    ['10062102', 'cubex-mri-6200', 'F02', '10062102'], ['10071903', 'cubex-mri-6200', 'F02', '10071903'], ['12642', 'cubex-mri-6200', 'F11', '12642'], ['0700050', 'cubex-mri-6200', 'F11', '0700050'],
    ['39-1255266', 'pompe-bean-420', 'P07', '39-1255266'], ['1255266', 'pompe-bean-420', 'P03', 'PPFMC 1255266'], ['1256641', 'pompe-bean-420', 'P07', '1256641'], ['A5034M', 'pompe-bean-420', 'P07', '39-A5034M'], ['1101418', 'pompe-bean-420', 'P07', '39-1101418'],
    ['1280024F', 'pompe-bean-420', 'P07', '39-1280024F'], ['18743', 'pompe-bean-420', 'P07', '39-18743'], ['3269370', 'pompe-bean-420', 'P09', 'PPFMC 3269370'], ['3546492', 'pompe-bean-420', 'P12', 'PPFMC 3546492'],
  ]) {
    const r = chercher(q, { indexes, index: equipment, cur }).out.part.slice(0, pns.length).map((x) => x.e);
    verifie(r.map((e) => e.pn).sort().join() === pns.sort().join() && r.every((e) => e.eq.id === cur && e.uses.some((u) => u.id === id)), `« ${q} » : ${r.map((e) => `${e.pn} ${e.desc}`).join(' ; ') || 'rien'} (${cur}, ${id})`);
  }

  for (const [q, ...pns] of [['fusible', 'ATDR25', 'ATDR1/2', 'ATDR20', 'ATDR30', 'GGM1/4', 'GGM1', 'GGM2', 'GGM6', 'GGM8', 'GGM10'], ['disjoncteur', 'M9F22116', 'M9F22106', 'M9F22110', 'M9F22170']]) {
    const r = chercher(q, { indexes, index: equipment, cur: 'lp12-4845', more: { part: 1e6 } }).out.part.map((x) => x.e), lp = r.filter((e) => e.eq.id === 'lp12-4845').map((e) => e.pn);
    verifie(r[0]?.eq.id === 'lp12-4845' && pns.every((pn) => lp.includes(pn)), `« ${q} » sur la LP12 : ${lp.length} pièces, dont ${pns.join(', ')}`);
  }

  // « PLAQUE » seul ne dit pas que deux numéros voisins sont la même pièce : pas d'alerte « erreur de saisie » entre 10071903 et 10071904.
  const { loadEquipment } = await vite.ssrLoadModule('/src/data/equipment.js');
  globalThis.fetch = async (u) => ({ ok: true, json: async () => lis(...String(u).split('equipment/')[1].split('/')) });
  const plaques = (await loadEquipment('cubex-mri-6200')).rows.filter((r) => r.desc === 'PLAQUE'), alertes = plaques.filter((r) => r.flags.some((f) => /très proche/.test(f.text)));
  verifie(plaques.some((r) => r.pn === '10071903') && plaques.some((r) => r.pn === '10071904') && !alertes.length, `Cubex 6200 : ${plaques.length} lignes « PLAQUE », aucune prise pour une faute de frappe d'une autre${alertes.map((r) => ` ; ${r.pn}`).join('')}`);

  // Pièces qu'aucune liste ne porte : rien, et le mot est connu (pas pris pour une faute de frappe de « tiroir »).
  for (const q of ['miroir', 'rétroviseur', 'essuie-glace']) verifie(!pieces(q).length && connu(q.normalize('NFD').replace(/[^a-z]/g, '')), `« ${q} » : aucune pièce, et le mot n'est pas corrigé`);
  // Lignes sans numéro (« Nom CAO », « non publié ») : chacune garde son nom, au lieu d'une seule pièce au nom de la première.
  verifie(pieces('pédale').some((x) => /^PÉDALE/.test(x.e.desc)) && new Set(indexes.get('cubex-5200-cao').parts.map((e) => e.desc)).size > 200, `« pédale » : la pédale de l'Epiroc U6 porte son nom ; ${indexes.get('cubex-5200-cao').parts.length} pièces de la Cubex CAO`);

  // Les premières lignes de la liste, comme on les lit au téléphone : la pièce demandée, pas une voisine.
  for (const [q, cur, voulu] of [['filtre à huile', 'lp12-4845', / oil filter /], ['filtre à air', 'cubex-mri-5200', / air filter /]]) {
    const r = chercher(q, { indexes, index: equipment, cur }).out.part.slice(0, 5).map((x) => x.e);
    verifie(r.length === 5 && r.every((e) => (e.noms || [e.hay]).some((nom) => voulu.test(nom))), `« ${q} » : les cinq premières sont les bonnes (${r.slice(0, 2).map((e) => e.desc).join(', ')}…)`);
  }

  // Faute de frappe : le mot connu le plus proche, ou rien.
  const vocab = new Map(['verin', 'filtre', 'roulement', 'hydraulique', 'compresseur', 'pompe', 'treuil', 'foreuse'].map((m) => [m, 10]));
  for (const [tape, voulu] of [['verrin', 'verin'], ['flitre', 'filtre'], ['rouleman', 'roulement'], ['hidraulique', 'hydraulique'], ['compreseur', 'compresseur'], ['pomp', 'pompe'], ['zzzzqq', null], ['table', null]]) {
    const m = motProche(tape, vocab);
    verifie(m === voulu, `« ${tape} » → ${m ? `« ${m} »` : 'rien'}`);
  }

  // Pages du manuel jointes par une ligne de leur ensemble.
  const liens = (id) => A[id].parts.map((r) => r[4]?.link).filter(Boolean);
  for (const [de, vers] of [['P010', 'P027'], ['P010', 'P034'], ['P010', 'P036'], ['P023', 'P024']]) verifie(liens(de).includes(vers), `STM-1500 : ${de} mène à ${vers}`);
  verifie(documents.length > 0, 'STM-1500 : schémas et notices présents');
} finally { await vite.close(); }
process.exit(failed ? 1 : 0);
