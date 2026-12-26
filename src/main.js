// Polices embarquées (avant : Google Fonts, absentes hors ligne — APK, app pour ordinateur, sous terre — où les titres
// retombaient sur une police système). Mêmes familles et graisses qu'avant.
import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles.css';
import { Viewer } from './viewer/Viewer.js';
import { buildProcedural } from './viewer/assembly.js';
import { loadIndex, loadEquipment, sourceLabel, sheetLabel, sizeGroups, isPnText } from './data/equipment.js';
import { loadExtras } from './data/extras.js';
import { SECTEURS } from './data/vitrine.js';
import { buildersRefaits, idsRefaits, mentionRefonte, refonteDe } from './data/refonte.js';
import { unites, identifiant } from './data/registre.js';
import cleMoletteModels from './models/cle-a-molette/index.js';
import cleATubeModels from './models/cle-a-tube/index.js';
import clesModels from './models/cles-a-tuyau/index.js';
import clesMixtesModels from './models/cles-mixtes/index.js';
import cubexModels from './models/cubex-mri-5200/index.js';
import cubex6200Models from './models/cubex-mri-6200/index.js';
import cubex5200CaoModels, { USURE_CAO } from './models/cubex-5200-cao/index.js';
import { usureCubex } from './viewer/usure.js';
import airEauElecModels from './models/air-eau-electricite/index.js';
import bacRetentionModels from './models/bac-retention-100l/index.js';
import blocsDeBoisModels from './models/blocs-de-bois/index.js';
import boiteLunchModels from './models/boite-lunch-mineur/index.js';
import boschGll5020Models from './models/bosch-gll50-20/index.js';
import boulonAncrageModels from './models/boulon-ancrage-time/index.js';
import carteForageModels from './models/carte-forage-dd/index.js';
import ficheInspectionModels from './models/fiche-inspection-dd/index.js';
import chaudieresModels from './models/chaudieres-5-gal/index.js';
import deadManModels from './models/dead-man/index.js';
import dr1500uModels from './models/dr1500-u/index.js';
import dr600muModels from './models/dr600-mu/index.js';
import lp12Models from './models/lp12-4845/index.js';
import du311Models from './models/du311/index.js';
import du311StdModels, { overview as du311StdOverview } from './models/du311-std/index.js';
import epirocModels from './models/epiroc-ith/index.js';
import diamecU6Models from './models/epiroc-diamec-u6/index.js';
import etuiCleMoletteModels from './models/etui-cle-molette/index.js';
import graisseFiletsModels from './models/graisse-a-filets/index.js';
import grillageModels from './models/grillage-cage/index.js';
import makitaDjr183Models from './models/makita-djr183/index.js';
import milwaukee2656Models from './models/milwaukee-2656/index.js';
import pinceSertirModels from './models/pince-a-sertir/index.js';
import niveau4PiModels from './models/niveau-4-pi/index.js';
import niveauADegresModels from './models/niveau-a-degres/index.js';
import pinceMonseigneurModels from './models/pince-monseigneur/index.js';
import trainForageIthModels from './models/train-forage-ith/index.js';
import pinceTubeInterieurModels from './models/pince-tube-interieur/index.js';
import pistoletGraisseModels from './models/pistolet-graisse-1142/index.js';
import plancherModels from './models/plancher-dd/index.js';
import coffreModels from './models/coffre-dd/index.js';
import coreKnockerModels from './models/core-knocker/index.js';
import boutBoyauEauModels from './models/bout-boyau-eau/index.js';
import coupleurQuikLocModels from './models/coupleur-quik-loc/index.js';
import pompeBeanModels from './models/pompe-bean-420/index.js';
import da201Models from './models/da201/index.js';
import porteModels from './models/porte-1801020/index.js';
import posteSecoursModels from './models/poste-secours/index.js';
import securiteChantierModels from './models/securite-chantier/index.js';
import poubelleModels from './models/poubelle-dd/index.js';
import rackCoreBoxModels from './models/rack-core-box/index.js';
import rackOutilModels from './models/rack-outil/index.js';
import rackTransportBoisModels from './models/rack-transport-bois/index.js';
import rackModels from './models/rack-tiges-dd/index.js';
import rubanCerclageModels from './models/ruban-cerclage-s5736/index.js';
import stmModels from './models/stm-1500/index.js';
import supportPipewrenchModels from './models/support-pipewrench/index.js';
import trousseDeversementModels from './models/trousse-deversement-zenith/index.js';
import tubeEauModels from './models/tube-eau/index.js';
import tableCoreModels from './models/table-a-core/index.js';
import compresseurR55Models from './models/compresseur-r55/index.js';
import surcompresseurR55Models from './models/surcompresseur-r55/index.js';
import './ui/resize.js';
import './ui/atelier.css';
import { createHost } from './ui/host.js';
import { renderEquipmentHome } from './ui/eqhome.js';
import { systemOf } from './ui/systems.js';
import { icon } from './ui/icons.js';
import { keyRows } from './ui/rows.js';
import { horsLigne } from './hors-ligne/enregistrer.js';
import { secourir } from './hors-ligne/manuels.js';
import { filtreLignes } from './ui/features/recherche.js';

// Foreuses rendues « neuves et un peu sales » dans leur vue d'ensemble (vue : assemblage racine posé au sol ;
// sauf : repères des objets livrés à part et posés au sol à côté, laissés propres — roue de secours, télécommande).
const NEUVES = {
  'dr1500-u': { vue: 'P001' },
  'dr600-mu': { vue: 'P002', sauf: ['I'] },
  'stm-1500': { vue: 'P002' },
  du311: { vue: 'P010', poussiere: 0.5 },
  'du311-std': { vue: 'P010', sauf: ['3', '4', '5'], poussiere: 0.5 },
  da201: { vue: 'P01', poussiere: 0.75 },
  'coffre-dd': { vue: 'P01' },
  'epiroc-diamec-u6': { vue: 'P01' },
};

// Numéro de version du site (nombre de commits de main, fixé à la construction), affiché à côté du nom.
{
  const v = document.getElementById('version');
  if (v) {
    v.textContent = `v${__VERSION__}`;
    v.title = `Version ${__VERSION__}${__VERSION_DATE__ ? ` du ${__VERSION_DATE__}` : ''}`;
  }
  // hors ligne : service worker de la version publiée (src/hors-ligne/)
  horsLigne({ toast: (m) => toast(m, 5000) });
  secourir(); // applis : images qui n'y sont pas, prises dans les manuels gardés ou sur le site
}

// Fonctions de l'interface : chaque fichier src/ui/features/<nom>.js est chargé
// tout seul (export par défaut { id, order, init(ctx) }) ; ceux dont le nom
// commence par « _ » (exemples, brouillons) sont ignorés. Voir src/ui/features/README.md.
const FEATURES = import.meta.glob(['./ui/features/*.js', '!./ui/features/_*.js'], { eager: true });

// Modèles 3D disponibles par équipement (builders procéduraux).
const MODELS = { 'air-eau-electricite': airEauElecModels, 'bac-retention-100l': bacRetentionModels, 'blocs-de-bois': blocsDeBoisModels, 'boite-lunch-mineur': boiteLunchModels, 'bosch-gll50-20': boschGll5020Models, 'boulon-ancrage-time': boulonAncrageModels, 'bout-boyau-eau': boutBoyauEauModels, 'carte-forage-dd': carteForageModels, 'chaudieres-5-gal': chaudieresModels, 'cle-a-molette': cleMoletteModels, 'cle-a-tube': cleATubeModels, 'cles-a-tuyau': clesModels, 'cles-mixtes': clesMixtesModels, 'coffre-dd': coffreModels, 'compresseur-r55': compresseurR55Models, 'core-knocker': coreKnockerModels, 'coupleur-quik-loc': coupleurQuikLocModels, 'cubex-mri-5200': cubexModels, 'cubex-mri-6200': cubex6200Models, 'cubex-5200-cao': cubex5200CaoModels, da201: da201Models, 'dead-man': deadManModels, 'dr1500-u': dr1500uModels, 'dr600-mu': dr600muModels, du311: du311Models, 'du311-std': du311StdModels, 'epiroc-diamec-u6': diamecU6Models, 'epiroc-ith': epirocModels, 'etui-cle-molette': etuiCleMoletteModels, 'fiche-inspection-dd': ficheInspectionModels, 'graisse-a-filets': graisseFiletsModels, 'grillage-cage': grillageModels, 'lp12-4845': lp12Models, 'makita-djr183': makitaDjr183Models, 'milwaukee-2656': milwaukee2656Models, 'niveau-4-pi': niveau4PiModels, 'niveau-a-degres': niveauADegresModels,'pince-a-sertir': pinceSertirModels, 'pince-monseigneur': pinceMonseigneurModels, 'pince-tube-interieur': pinceTubeInterieurModels, 'pistolet-graisse-1142': pistoletGraisseModels, 'pompe-bean-420': pompeBeanModels, 'plancher-dd': plancherModels, 'porte-1801020': porteModels, 'poste-secours': posteSecoursModels, 'poubelle-dd': poubelleModels, 'rack-core-box': rackCoreBoxModels, 'rack-outil': rackOutilModels, 'rack-transport-bois': rackTransportBoisModels, 'rack-tiges-dd': rackModels, 'securite-chantier': securiteChantierModels, 'ruban-cerclage-s5736': rubanCerclageModels, 'stm-1500': stmModels, 'support-pipewrench': supportPipewrenchModels, 'surcompresseur-r55': surcompresseurR55Models, 'table-a-core': tableCoreModels, 'train-forage-ith': trainForageIthModels, 'trousse-deversement-zenith': trousseDeversementModels, 'tube-eau': tubeEauModels };
// Unités réelles du registre (machines modélisées d'après leurs photos ; fiche tools/unites/<id>.json, champ « unite »
// de leur data.json) : leur dossier src/models/<id>/ s'inscrit de lui-même, sans ligne à ajouter plus haut.
for (const [fichier, module] of Object.entries(import.meta.glob('./models/*/index.js', { eager: true }))) {
  const id = fichier.split('/')[2];
  if (!MODELS[id] && module.default) MODELS[id] = module.default;
}
// Modèles refaits à neuf (src/refonte/<id>/) : ils remplacent l'ancien dans le catalogue.
for (const id of idsRefaits()) MODELS[id] = buildersRefaits(id);
// Vue d'ensemble légère : sous-assemblages simplifiés affichés d'abord, remplacés
// un à un par leur version détaillée (facettes allégées) une fois la vue montrée.
const OVERVIEW = { 'du311-std': du311StdOverview };
// Appareils modestes (téléphone, peu de mémoire) : la vue d'ensemble reste simplifiée.
const LIGHT = (navigator.deviceMemory && navigator.deviceMemory < 4) || matchMedia('(pointer: coarse) and (max-width: 900px)').matches;
let detailToken = 0;
// Navigation la plus récente : une réponse plus lente d'une navigation abandonnée ne doit rien afficher.
let routeToken = 0; // adresse (données de l'équipement)
let viewToken = 0; // vue (construction du modèle 3D)

// Développement (npm run dev) : un fichier src/models/<eq>/parts/Pxxx.js pas
// encore inscrit dans parts/index.js (brouillon) s'affiche quand même, pour
// l'assemblage ouvert et ses sous-assemblages. Absent du site publié.
const DRAFTS = import.meta.env.DEV ? import.meta.glob('./models/*/parts/P*.js') : {};

async function loadDrafts(eq, id) {
  const ids = new Set();
  const walk = (k) => {
    if (ids.has(k) || !eq.assemblies.has(k)) return;
    ids.add(k);
    eq.assemblies.get(k).parts.forEach((r) => r.link && walk(r.link));
  };
  walk(id);
  const models = (MODELS[eq.id] = { ...(MODELS[eq.id] || {}) });
  await Promise.all([...ids].map(async (k) => {
    const load = DRAFTS[`./models/${eq.id}/parts/${k}.js`];
    if (load) models[k] = (await load()).default;
  }));
}

// Version complète du site (toutes les pages du manuel) : la publication
// allégée en Artifact y renvoie pour les pages qu'elle n'inclut pas.
const SITE = 'https://frankyray21.github.io/pieces-3d/';

// Publication allégée (Artifact, scripts/build-artifact.mjs) : pages du manuel
// non publiées, par équipement (« * » : toutes). Aucune requête n'est faite
// pour ces pages : un message en tient lieu.
const PUBLICATION = (() => {
  try { return JSON.parse(document.getElementById('publication')?.textContent || 'null') || {}; } catch { return {}; }
})();
function pageMissing(eqId, sheet) {
  const m = PUBLICATION.pagesAbsentes?.[eqId];
  return m === '*' || (Array.isArray(m) && m.includes(sheet));
}

// Page d'accueil 3D : consigne affichée sous la scène.
const HOME_HINT = "Clic : ouvrir la page de l'outil · glisser : tourner · clic droit : déplacer";
// Disposition en hauteur d'une page d'accueil quand la scène est plus haute que large d'au moins ce rapport
// (à l'ouverture) ; ensuite, hystérésis : on la quitte sous 1, on y revient au-delà de 1,4 (clavier, barre d'adresse).
const PORTRAIT_RATIO = 1.2;
const PORTRAIT_LEAVE = 1;
const PORTRAIT_ENTER = 1.4;

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const narrow = () => window.matchMedia('(max-width: 900px)').matches;
// Mouvement réduit (préférence du système) : défilements sans animation.
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const smooth = () => (REDUCED.matches ? 'auto' : 'smooth');
const keyOf = (path) => path.join('>');

const S = {
  index: [],
  eq: null,
  view: null, // { type: 'assembly' | 'document' | 'issues', id }
  selected: null, // chemin de repères depuis l'assemblage affiché, ex. ['F14', '1', '4']
  expanded: new Set(), // groupes éclatés sur place (clés de chemins)
  filter: '',
  labels: true,
  edges: false, // contours des pièces (traits du dessin) : en option, rendu réaliste par défaut
  isolate: false,
  explode: 0,
  section: { on: false, axis: 'z', pos: 0.5, flip: false, scope: 'all' },
  steps: { on: false, n: 0 }, // montage par étapes (vue qui le propose : model.view.steps)
  stepsList: null,
  stepsVideo: null, // vidéo de la procédure du montage (model.view.video)
};
let viewer = null;
let host = null; // socle des fonctions (createHost)

try { S.labels = localStorage.getItem('pieces3d.labels') !== '0'; } catch { /* préférence non disponible */ }
try { S.edges = localStorage.getItem('pieces3d.contours') === '1'; } catch { /* préférence non disponible */ }

// ------------------------------------------------------------------ démarrage

async function init() {
  bindChrome();
  host = createHost({
    state: () => S,
    viewer: () => viewer,
    is3d,
    has3d: (id) => !!(S.eq && (MODELS[S.eq.id] || {})[id]),
    go,
    navigate,
    follow,
    hashFor: (token, id) => hashFor(token, id ?? S.eq?.id ?? S.index[0]?.id),
    path3d: (path) => (path?.length && S.view ? path3d(path) : []),
    rowAt: (path) => (S.view ? rowAt(path) : null),
    select: (path, opts) => select(path, opts),
    openRow: jumpToRow,
    assemble: ({ animate = true } = {}) => explodeEverything(false, { animate, frame: false }),
    groups: {
      is: (path) => !!path.length && isGroupPath(path),
      isOpen: (path) => !!path.length && isGroupPath(path) && S.expanded.has(keyOf(path)),
      toggle: (path, force) => toggleGroup(path, force),
    },
    section: {
      canCut: (path) => !!path.length && !S.view?.home && !!viewer?.hasInterior(path3d(path)),
      isCut: () => S.section.on && S.section.scope === 'selection',
      cut: (path) => {
        if (!path) { setSection({ on: false }); return; }
        if (keyOf(path) !== keyOf(S.selected || [])) select(path);
        const p3 = path3d(path);
        setSection({ on: true, scope: 'selection', ...viewer.autoSection(p3) });
        viewer.focusPath(p3);
      },
    },
    openPage,
    setPane,
    pane: () => $('#workspace').dataset.pane,
    narrow,
    toast,
    // Vue sous une page plein écran (retour à la fermeture).
    viewToken: () => S.view?.id || S.eq?.root || '',
    leaveRoute,
    missingPage,
    exitFullscreen: () => { if (fullscreenEl() || document.body.classList.contains('stage-full')) toggleFullscreen(); },
  });
  host.ctx.registerRoute('apercu', (ctx) => showEquipmentHome(ctx));
  // Échap (une couche à la fois, voir host.js) : avis, visionneuse des pages, sélection, scène en plein écran.
  host.ctx.ui.onEscape(() => { if ($('#avis').hidden) return false; hideNotice(); return true; }, 130);
  host.ctx.ui.onEscape(() => { if ($('#modal').hidden) return false; closePage(); return true; }, 100);
  host.ctx.ui.onEscape(() => { if (!S.selected) return false; select(null); return true; }, 40);
  host.ctx.ui.onEscape(() => { if (!document.body.classList.contains('stage-full')) return false; toggleFullscreen(); return true; }, 20);
  try {
    S.index = await loadIndex();
  } catch (err) {
    loadError(err, null, () => location.reload());
    return;
  }
  await host.loadFeatures(FEATURES);
  window.addEventListener('hashchange', route);
  route();
}

/**
 * Chargement manqué : un avis reste à l'écran, par-dessus l'accueil comme par-dessus la machine déjà ouverte, avec
 * « Réessayer ». nom : la machine demandée (null : la liste des équipements elle-même).
 */
function loadError(err, nom, recommence) {
  console.warn('[catalogue] chargement manqué', err);
  const quoi = nom ? `« ${nom} »` : 'La liste des équipements';
  const texte = navigator.onLine === false
    ? `Pas de réseau, et ${nom ? quoi : 'la liste des équipements'} n’est pas sur cet appareil. À ouvrir une fois avec du réseau : ce sera ensuite consultable sans réseau.`
    : `${quoi} n’a pas pu se charger. Vérifiez le réseau, puis réessayez.`;
  // Lien direct : aucune machine derrière l'avis. L'accueil s'affiche, plutôt qu'une scène vide.
  if (S.index.length && !S.view && !host.pageOpen && ($('#catalogue').hidden || $('#demarrage'))) showHome();
  $('#demarrage')?.remove(); // liste des équipements non reçue : l'avis dit quoi faire
  failedHash = location.hash;
  showNotice(texte, [{ texte: 'Réessayer', fait: recommence, principal: true }], { reseau: true });
}

// Adresse : « #F05 » pour le premier équipement du catalogue (liens existants),
// « #du311.P024 » pour les autres (un lien d'Artifact claude.ai ne transmet que
// lettres, chiffres et « . _ ~ - » ; « / » reste accepté en lecture).
function hashFor(token, id = S.eq?.id ?? S.index[0]?.id) {
  return id === S.index[0]?.id ? token : `${id}.${token}`;
}

// Rang de l'entrée d'historique dans la session du site (history.state.idx) :
// une page liée à l'adresse qui n'est pas la première entrée se ferme par un
// retour d'historique (Retour, Échap), sans empiler d'entrée.
let lastIdx = -1;
let failedHash = null; // adresse d'une machine qui n'a pas pu se charger (loadError)
function stampHistory() {
  let idx = history.state?.idx;
  if (idx == null) {
    idx = lastIdx + 1;
    history.replaceState({ ...(history.state || {}), idx }, '');
  }
  lastIdx = idx;
}

/** Adresse demandée (« id.jeton »), décodée ; mal écrite (« #% »), elle est lue telle quelle. */
function addressToken() {
  const h = location.hash.replace(/^#/, '');
  try { return decodeURIComponent(h); } catch { return h; }
}

/** Accueil montré ou caché. L'espace de travail qu'il recouvre sort de la tabulation et des lecteurs d'écran. */
function showCatalogue(on) {
  $('#catalogue').hidden = !on;
  $('#workspace').inert = on;
  $('#mtabs').inert = on;
}

/** Accueil : la liste des équipements. Il ne dépend des données d'aucune machine. */
function showHome() {
  host.hidePage();
  showCatalogue(true);
  document.title = 'Catalogue équipement 3D';
  renderCatalogue();
}

/** Adresse d'aucune machine (lien mal copié, machine renommée) : l'accueil, et un avis qui nomme l'adresse. */
function unknownAddress(raw) {
  showHome();
  // « stm1500.P002 » : même identifiant, aux tirets et majuscules près → la bonne adresse est proposée.
  const [, id = raw, reste = ''] = /^([^./]+)(?:[./](.*))?$/.exec(raw) || [];
  const net = (x) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
  const proche = net(id) && S.index.find((e) => net(e.id) === net(id));
  showNotice(`Adresse introuvable : « ${raw.slice(0, 60)} ». ${proche ? 'Voici peut-être la bonne :' : 'Choisissez un équipement dans la liste.'}`,
    proche ? [{ texte: proche.name, fait: () => navigate(`#${proche.id}.${reste || 'equipement'}`), principal: true }] : []);
}

async function route() {
  // Adresse d'un équipement sans vue (#cubex-mri-5200, lien partagé) : la machine entière (vue « équipement seul »),
  // au lieu de la vue d'ensemble du premier équipement de la liste.
  const raw = addressToken();
  if (raw && S.index.some((e) => e.id === raw)) { location.replace(`#${raw}.equipement`); return; }
  stampHistory();
  hideNotice();
  failedHash = null;
  // Visionneuse des pages ouverte : l'adresse change (Retour, lien) ; elle se ferme.
  if (!$('#modal').hidden) closePage();
  const m = /^([^./]+)[./](.*)$/.exec(raw);
  const known = !!m && S.index.some((e) => e.id === m[1]);
  const token = known ? m[2] : raw;
  const tour = ++routeToken;
  // Page d'accueil (adresse sans « # ») : la liste des équipements, tout de suite.
  if (raw === '' || token === 'catalogue') {
    showHome();
    host.bus.emit('route', { hash: location.hash, equipmentId: S.eq?.id ?? null, token: 'catalogue', view: null });
    return;
  }
  if (m && !known) { unknownAddress(raw); return; }
  // Adresse sans machine (« #F05 », liens d'avant ; « #registre ») : celle du premier équipement de la liste.
  const id = known ? m[1] : S.index[0].id;
  let charge = S.eq;
  if (charge?.id !== id) {
    const nom = S.index.find((e) => e.id === id)?.name || id;
    // Réseau lent : l'appareil dit ce qu'il fait, au lieu de rester immobile après le toucher.
    const lent = setTimeout(() => { if (tour === routeToken) showNotice(`Chargement : ${nom}…`, [], { attente: true }); }, 500);
    try {
      // Données complémentaires déclarées par l'index (bulles, données, entretien, procédures), avec la liste.
      [charge] = await Promise.all([loadEquipment(id), loadExtras(id, S.index.find((e) => e.id === id)?.extras || [])]);
    } catch (err) {
      if (tour !== routeToken) return;
      if (known || host.routes.has(token)) loadError(err, nom, route);
      else unknownAddress(raw);
      return;
    } finally { clearTimeout(lent); }
    if (tour !== routeToken) return; // autre adresse demandée pendant le chargement
    hideNotice();
  }
  const vue = charge.assemblies.has(token) || charge.documents.has(token);
  if (!vue && !known && token !== 'controle' && !host.routes.has(token)) { unknownAddress(raw); return; }
  if (S.eq !== charge) {
    if (S.eq) MODELS[S.eq.id]?.liberer?.(); // géométrie gardée d'une vue à l'autre (modèle CAO, 130 Mo)
    S.eq = charge;
    // Pages non publiées (version allégée) : pas d'adresse d'image.
    const url = S.eq.pageUrl;
    S.eq.pageUrl = (sheet) => (pageMissing(id, sheet) ? null : url(sheet));
    S.view = null;
    S.selected = null;
    viewToken++;
    $('#loading').hidden = true;
    // Autre machine : elle s'ouvre assemblée (l'éclatement réglé sur la précédente ne la concerne pas).
    S.explode = 0;
    $('#explode').value = 0;
    // Rail et liste de l'équipement précédent effacés (une page plein écran peut s'afficher avant la vue).
    $('#rail').innerHTML = '';
    $('#panel').innerHTML = '';
    const doc = S.eq.docWord === 'catalogue' ? 'catalogue' : 'manuel';
    $('#btn-page').textContent = `Page du ${doc}`;
    $('#btn-page').title = `Voir la page du ${doc}`;
    $('#btn-labels').title = `Afficher les repères du ${doc}`;
    host.ctx.ui.sidePanel.closeAll();
    host.bus.emit('equipment', { equipment: S.eq, id: S.eq.id });
  }
  const eq = S.eq;
  const info = { hash: location.hash, equipmentId: eq.id, token };
  showCatalogue(false);
  const featureRoute = host.routes.has(token);
  if (!featureRoute) host.hidePage();
  let avis = null; // adresse de la machine, mais d'aucune de ses planches ni de ses pages : dit une fois la vue montrée
  if (featureRoute) {
    // Page d'une fonction (ou page de l'équipement) : affichée tout de suite. Sans vue en
    // place (lien direct), la vue d'ensemble n'est construite qu'à la fermeture de la page.
    await host.runRoute(token, info);
    // Page que cette machine n'a pas (« #dr600-mu.utilisation ») : sa vue d'ensemble, au lieu d'un écran vide.
    if (tour === routeToken && !host.pageOpen && location.hash === info.hash) avis = [`${eq.name} n’a pas de page « ${token} ».`];
  } else if (token === 'controle') await openIssues();
  else if (eq.assemblies.has(token)) await openAssembly(token);
  else if (eq.documents.has(token)) openDocument(token);
  else if (eq.sheetTitles[token]) {
    avis = [`La page ${token} n’a pas de vue 3D.`, [{ texte: `Voir la page ${token}`, fait: () => openPage(token), principal: true }]];
  } else avis = [`Planche ${token.slice(0, 40)} introuvable pour ${eq.name}.`];
  if (avis) {
    if (!S.view) await openAssembly(eq.root);
    // L'adresse affichée devient celle de la vue montrée.
    if (tour === routeToken) history.replaceState(history.state, '', `#${hashFor(S.view.id)}`);
  }
  if (tour !== routeToken) return; // autre adresse demandée entre-temps : elle s'annonce elle-même
  if (avis) showNotice(...avis);
  host.bus.emit('route', { ...info, view: S.view ? { ...S.view } : null });
}

/** Page de l'équipement (#<équipement>.apercu) : machine → systèmes → fiches. */
function showEquipmentHome(ctx) {
  const eq = S.eq;
  document.title = `${eq.name} · Catalogue équipement 3D`;
  ctx.ui.showPage(eq.name, renderEquipmentHome(eq, { has3d: ctx.has3d, badge, slot: ctx.ui.equipmentHome, top: ctx.ui.equipmentHomeTop }), { icon: 'accueil' });
}

/** Signale la vue affichée aux fonctions et applique la couleur de son système. */
function viewChanged() {
  const sys = isAsmView() ? systemOf(S.eq, S.view.id) : null;
  const shell = $('#shell');
  if (sys) shell.style.setProperty('--sys', sys.color);
  else shell.style.removeProperty('--sys');
  shell.dataset.system = sys ? sys.id : '';
  host.bus.emit('view', { ...S.view, system: sys });
}

/** Va à une adresse complète (« #du311.P032 ») ; attend la fin d'un retour d'historique en cours (couche fermée). */
function navigate(h) {
  host.whenSettled(() => {
    if (location.hash === h) { route(); return; }
    // Entrée d'une couche (page « Sur le dessin », visionneuse…) : remplacée, pour ne pas laisser d'entrée morte.
    if (history.state?.layer) location.replace(h);
    else location.hash = h;
  });
}

function go(token) {
  navigate(`#${hashFor(token)}`);
}

/**
 * Page liée à l'adresse fermée : retour à l'entrée précédente, sinon (lien direct) la vue d'en dessous à la place,
 * ou la page de repli de la page fermée (ex. « apercu » : page de l'équipement).
 */
function leaveRoute(repli = null) {
  host.whenSettled(() => {
    if ((history.state?.idx ?? 0) > 0) { history.back(); return; }
    const h = `#${hashFor(repli || host.ctx.view?.id || S.eq?.root || '')}`;
    if (location.hash === h) route();
    else location.replace(h);
  });
}

/** Suit un lien vers une page (sur téléphone, on passe à la vue 3D ou au dessin). */
function follow(token) {
  if ((S.eq?.assemblies.has(token) || S.eq?.documents.has(token)) && narrow()) setPane('stage');
  go(token);
}

// ------------------------------------------------------------------ chemins dans l'arbre des pièces

function isAsmView() {
  return S.view?.type === 'assembly';
}

/** Ligne de la liste désignée par un chemin (assemblage affiché → sous-groupes). */
function rowAt(path) {
  if (!path?.length) return null;
  if (S.view.type === 'document') return S.eq.documents.get(S.view.id).parts.find((r) => r.ref === path[0]) || null;
  let asm = S.eq.assemblies.get(S.view.id);
  let row = null;
  for (let i = 0; i < path.length; i++) {
    row = asm?.parts.find((p) => p.ref === path[i]) || null;
    if (!row) return null;
    if (i < path.length - 1) asm = S.eq.assemblies.get(row.link);
  }
  return row;
}

/**
 * Chemin des objets 3D. Les pièces gauches symétriques pointent vers la pièce
 * droite ; une ligne répétée (« same ») vers la première ; un ensemble (« A »,
 * groupe explicite) ou une plage de repères (« 1-5 », « B,2-14 ») vers toutes
 * ses pièces, sous la forme « 1|2|3|4|5 » que la visionneuse sait résoudre.
 */
function path3d(path) {
  const out = [];
  let asm = S.view?.type === 'assembly' ? S.eq.assemblies.get(S.view.id) : null;
  for (let i = 0; i < path.length; i++) {
    const row = rowAt(path.slice(0, i + 1));
    out.push(target3d(row, asm) || path[i]);
    asm = row?.link ? S.eq.assemblies.get(row.link) : null;
  }
  return out;
}

function target3d(row, asm) {
  if (!row) return null;
  if (row.group) return row.group.join('|');
  const t = row.mirrorOf || row.same || row.ref;
  const refs = expandRef(t, asm);
  return refs ? refs.join('|') : t;
}

const RANGE = /^(?:[A-Z]|\d+[A-Z]?)(?:[-,]\d+[A-Z]?)+$/;
/** Repères d'une plage « 12-22 », « B,2-14 » ou « 1-3-6 » présents dans la liste. */
function expandRef(ref, asm) {
  if (!asm || !RANGE.test(ref)) return null;
  const known = new Set(asm.parts.map((p) => p.ref));
  const out = [];
  for (const tok of ref.split(',')) {
    const n = tok.split('-');
    if (n.length === 2 && /^\d+$/.test(n[0]) && /^\d+$/.test(n[1])) {
      for (let k = +n[0]; k <= +n[1]; k++) out.push(String(k));
      for (const r of known) {
        const m = /^(\d+)[A-Z]$/.exec(r);
        if (m && +m[1] >= +n[0] && +m[1] <= +n[1]) out.push(r);
      }
    } else out.push(...n);
  }
  const res = out.filter((r) => known.has(r) && r !== ref);
  return res.length ? res : null;
}

/** Repère affiché (une ligne répétée garde le repère du catalogue). */
const refLabel = (r) => r.label ?? r.ref;

/** Badge d'une page : « P024 » (manuel) ou « 24 » (catalogue). */
function badge(s) {
  return S.eq.docWord === 'catalogue' ? String(parseInt(String(s).replace(/^\D+/, ''), 10)) : s;
}

/** Numéros d'une ligne de la liste : un par taille (regroupés), ou texte du catalogue. */
function pnHtml(r) {
  const val = (v) => (isPnText(v) ? `<span>${esc(v)}</span>` : `<span class="pnt">${esc(v === '-' ? '—' : v)}</span>`);
  if (r.sizes) {
    // Étiquette de plusieurs tailles (« NW · HW · HWT ») au-dessus du numéro.
    return sizeGroups(r).map(([v, ss]) => {
      const label = ss.join(' · ');
      return `<span class="szl${label.length > 5 ? ' stack' : ''}"><span class="sz">${esc(label)}</span>${val(v)}</span>`;
    }).join('');
  }
  if (r.pn) return esc(r.pn);
  if (r.pnText) return `<span class="pnt">${esc(r.pnText)}</span>`;
  return null;
}

function isGroupPath(path) {
  if (!is3d() || S.view.home) return false;
  const row = rowAt(path);
  return !!row?.link && viewer.isGroup(path3d(path));
}

// ------------------------------------------------------------------ assemblages 3D

function ensureViewer() {
  if (viewer) return viewer;
  viewer = new Viewer($('#viewport'), {
    insets: viewInsets,
    onHover: (path) => markRow(path, 'hov'),
    onSelect: (path, { double }) => {
      if (!path) { select(null); return; }
      // Page d'accueil : chaque outil ouvre sa page (pas de vue éclatée).
      if (S.view.home) { openLinked(path); return; }
      if (double && isGroupPath(path)) { toggleGroup(path); return; }
      select(path, { from3d: true });
    },
  });
  viewer.setLabels(S.labels);
  viewer.setEdges(S.edges);
  if (import.meta.env.DEV) window.viewer = viewer; // inspection (scripts de captures)
  return viewer;
}

// Vrai quand la vue courante est un assemblage modélisé en 3D (sinon : dessins du manuel).
function is3d() {
  return !!viewer && isAsmView() && S.view.is3d;
}

/** Page d'accueil (view.home) : l'objet cliqué ouvre la page liée de sa ligne. */
function openLinked(path) {
  const row = rowAt(path.slice(0, 1));
  if (row?.link) follow(row.link);
  else select(path.slice(0, 1), { from3d: true });
}

/**
 * Scène plus haute que large (téléphone tenu droit) : disposition en hauteur
 * des pages qui s'y prêtent. current : disposition actuelle (hystérésis).
 */
function portraitStage(current = null) {
  const st = $('#stage');
  const w = st.clientWidth || window.innerWidth, h = st.clientHeight || window.innerHeight;
  return h > w * (current == null ? PORTRAIT_RATIO : current ? PORTRAIT_LEAVE : PORTRAIT_ENTER);
}

let baseHint = null;

/** Page d'accueil dans une petite scène (téléphone) : le cartouche cacherait des outils, il est masqué. */
function fitHomeChrome() {
  const st = $('#stage');
  // Scène masquée (onglet Pièces ou Assemblages sur téléphone) : rien à mesurer.
  if (!is3d() || !st.clientWidth || !st.clientHeight) return;
  $('#titleblock').hidden = !!S.view.home && (st.clientWidth < 640 || st.clientHeight < 520);
}

/** Saisie en cours (le clavier du téléphone réduit la scène) : pas de nouvelle disposition. */
function typing() {
  const a = document.activeElement;
  return !!a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && a.type !== 'range'));
}

/**
 * Scène redimensionnée (rotation du téléphone, panneaux, onglets) : autre
 * disposition de la page d'accueil si la scène passe de large à haute, et
 * cartouche ajusté. Seul le modèle est refait : liste, filtre et sélection restent.
 */
function fitHome() {
  const st = $('#stage');
  if (!is3d() || !st.clientWidth || !st.clientHeight) return;
  if (S.view.portrait != null && !typing()) {
    const portrait = portraitStage(S.view.portrait);
    if (portrait !== S.view.portrait) {
      S.view.portrait = portrait;
      const model = buildProcedural(MODELS[S.eq.id] || {}, S.view.id, { portrait });
      if (model) {
        viewer.setModel(model);
        if (S.selected) viewer.setSelected(path3d(S.selected));
      }
    }
  }
  fitHomeChrome();
}

/**
 * Marges de cadrage d'un assemblage : hors de la barre d'outils (haut), du
 * cartouche et du montage par étapes (bas), du panneau latéral et des barres
 * des fonctions (host.insets).
 */
function viewInsets() {
  const vp = $('#viewport').getBoundingClientRect();
  const tools = $('#tools'), tb = $('#titleblock');
  const top = tools.hidden ? 0 : tools.getBoundingClientRect().bottom - vp.top + 6;
  const sb = $('#stepsbar');
  const above = (el) => (el.hidden || !el.offsetHeight ? 0 : vp.bottom - el.getBoundingClientRect().top + 6);
  const bottom = Math.max(above(tb), above(sb));
  return withFeatureInsets({ top, bottom });
}

/** Ajoute les marges des fonctions et du panneau latéral. */
function withFeatureInsets(ins) {
  const f = host?.insets() || {};
  return {
    ...ins,
    top: Math.max(ins.top || 0, f.top || 0),
    bottom: Math.max(ins.bottom || 0, f.bottom || 0),
    left: Math.max(ins.left || 0, f.left || 0),
    right: Math.max(ins.right || 0, f.right || 0),
  };
}

/**
 * Marges de cadrage de la page d'accueil : sous la barre d'outils, place pour
 * les légendes du bas et pour celles qui dépassent des outils en bout de rangée.
 */
function homeInsets() {
  const st = $('#stage').getBoundingClientRect(), tools = $('#tools').getBoundingClientRect();
  return withFeatureInsets({ top: Math.max(0, tools.bottom - st.top) + 6, bottom: 34, side: S.view?.portrait ? 40 : 0 });
}

async function openAssembly(id, { select: selPath = null } = {}) {
  const eq = S.eq;
  const asm = eq.assemblies.get(id);
  const prev = S.view;
  const same = isAsmView() && prev.id === id && !prev.echec;
  if (!same) viewToken++;
  const tour = viewToken;
  const refonte = refonteDe(eq.id);
  if (import.meta.env.DEV && !refonte) await loadDrafts(eq, id);
  const builders = MODELS[eq.id] || {};
  const builder = builders[id];
  let has3d = !!builder;
  // home : connu une fois le modèle construit (view.home) ; portrait : null si le builder ne s'adapte pas.
  S.view = { type: 'assembly', id, is3d: has3d, home: same && !!prev.home, portrait: same ? prev.portrait : (builder?.responsive ? portraitStage() : null) };
  S.filter = '';
  $('#docview').hidden = has3d;
  $('#viewport').hidden = !has3d;
  $('#tools').hidden = !has3d;
  $('#titleblock').hidden = !has3d;
  $('#hint').hidden = !has3d;
  $('#btn-page').hidden = !asm.page; // modèle sans page de manuel
  document.title = `${asm.titleFr} · ${eq.name} · Catalogue équipement 3D`;
  if (!has3d) {
    $('#loading').hidden = true;
    if (!same) { S.selected = null; S.expanded.clear(); showSheets(asm.sheets || [id]); }
    S.stepsList = null;
    S.stepsVideo = null;
    renderSectionBar();
  } else if (!same) {
    S.selected = null;
    S.expanded.clear();
    S.section = { ...S.section, on: false, scope: 'all' };
    const ov = !refonte && OVERVIEW[eq.id]?.root === id ? OVERVIEW[eq.id] : null;
    let v = null, model = null;
    $('#loading').hidden = false;
    try {
      v = ensureViewer();
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
      if (tour === viewToken && builders.preload) await builders.preload();
      if (tour !== viewToken) return false; // autre vue demandée pendant le chargement
      detailToken++;
      model = buildProcedural(ov ? { ...builders, ...ov.builders } : builders, id, S.view.portrait != null ? { portrait: S.view.portrait } : {});
    } catch (err) {
      // Modèle non chargé (réseau coupé) ou 3D indisponible sur l'appareil : la liste et les pages du manuel restent.
      console.error(`[3D] ${eq.id} ${id}`, err);
      if (tour !== viewToken) return false;
      has3d = false;
      S.view = { type: 'assembly', id, is3d: false, home: false, portrait: null, echec: true };
      S.stepsList = null;
      S.stepsVideo = null;
      for (const s of ['#viewport', '#tools', '#titleblock', '#hint']) $(s).hidden = true;
      showSheets(asm.sheets || (asm.page ? [asm.page] : []));
      showNotice(`${navigator.onLine === false
        ? 'Vue 3D non gardée sur cet appareil. À ouvrir une fois avec du réseau, avant de descendre.'
        : 'Vue 3D non chargée. Vérifiez le réseau, puis réessayez.'} La liste des pièces reste consultable.`,
      [{ texte: 'Réessayer', fait: () => openAssembly(id), principal: true }], { reseau: true });
    }
    $('#loading').hidden = true;
    renderTitleblock(asm); // avant le cadrage, qui évite le cartouche
    // Cubex : usure normale d'une foreuse en service sous terre (peinture, éclats, graisse, boue, poussière).
    if (model && refonte?.usure?.vue === id) usureCubex(model.root, refonte.usure.options || { neuve: true });
    if (model && !refonte && (eq.id === 'cubex-mri-5200' || eq.id === 'cubex-mri-6200')) usureCubex(model.root);
    if (model && !refonte && eq.id === 'cubex-5200-cao') usureCubex(model.root, { solY: -0.01, feuilles: USURE_CAO });
    // LP12 MRI 4845 : machine neuve et un peu sale, comme sur les photos de livraison (peinture intacte, voile de
    // poussière, un peu de boue en bas, graisse aux pièces mobiles) ; vues de la machine posée au sol seulement.
    if (model && !refonte && eq.id === 'lp12-4845' && (id === 'P001' || id === 'P028' || id === 'F001')) usureCubex(model.root, { neuve: true, solY: 0, ...(id === 'F001' ? model.view?.usure : null) });
    // Même rendu « neuve et un peu sale » pour la vue d'ensemble des autres foreuses (machine posée au sol).
    // Boyaux et câbles posés au sol (étiquetés userData.circuit) : hauteur d'usure fixe, quelques plaques de boue
    // au lieu d'une gaine uniformément terreuse.
    const neuve = model && !refonte && NEUVES[eq.id];
    if (neuve?.vue === id) {
      model.root.traverse((o) => {
        if (o.userData.circuit) o.traverse((m) => { if (m.isMesh && m.userData.hautUsure == null) m.userData.hautUsure = 0.16; });
      });
      if (!neuve.sauf) usureCubex(model.root, { neuve: true, ...(neuve.poussiere ? { poussiere: neuve.poussiere } : {}) });
      else for (const c of model.root.children) if (!neuve.sauf.includes(c.userData.partRef)) usureCubex(c, { neuve: true, reference: model.root, ...(neuve.poussiere ? { poussiere: neuve.poussiere } : {}) });
    }
    // Unité réelle du registre (data.json : champ « unite », écrit par tools/unites/genere.mjs) : sa vue d'ensemble est
    // usée comme la machine photographiée — « service » : en service sous terre (peinture écaillée, graisse, boue,
    // poussière) ; « neuve » : neuve et un peu sale. Un maillage peut fixer sa hauteur d'usure (userData.hautUsure).
    const unite = model && id === eq.root ? eq.unite : null;
    if (unite?.usure) {
      model.root.traverse((o) => {
        if (o.userData.circuit) o.traverse((m) => { if (m.isMesh && m.userData.hautUsure == null) m.userData.hautUsure = 0.16; });
      });
      usureCubex(model.root, { ...(unite.usure === 'neuve' ? { neuve: true } : {}), ...(unite.solY != null ? { solY: unite.solY } : {}), ...(unite.poussiere ? { poussiere: unite.poussiere } : {}) });
    }
    if (model) {
      S.view.home = !!model.view.home;
      v.insets = S.view.home ? homeInsets : viewInsets;
      v.setModel(model);
      v.setIsolate(S.isolate && !S.view.home);
      if (ov && !LIGHT) upgradeDetail(model, builders, ov);
      S.stepsList = model.view.steps || null;
      S.stepsVideo = model.view.video || null;
      S.steps = { on: false, n: 0 };
      // Vue qui s'ouvre directement en montage par étapes (view.stepsAuto) : étape 0, puis « Étape suivante ».
      if (S.stepsList && model.view.stepsAuto) setTimeout(() => { if (S.stepsList === model.view.steps && !S.steps.on) toggleSteps(true); }, 0);
      // Vue animée (view.stepsPlay, ex. la scène de sciage) : la lecture démarre d'elle-même, sauf si les animations sont réduites.
      if (S.stepsList && model.view.stepsAuto && model.view.stepsPlay && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setTimeout(() => { if (S.stepsList === model.view.steps && S.steps.on && S.steps.n === 0 && !stepTimer) $('#st-play').click(); }, 1500);
      }
      S.section.axis = model.view.section?.axis || 'z';
      S.section.pos = model.view.section?.pos ?? 0.5;
      planAuto = model.view.section?.pos == null;
      if (S.explode > 0 && !S.view.home) {
        v.setExplode(S.explode);
        v.frame();
      }
    }
    renderSectionBar();
  }
  renderSteps();
  // Page d'accueil : barre d'outils sans éclatement, consigne adaptée.
  $('#tools').classList.toggle('home', !!S.view.home);
  fitHomeChrome();
  baseHint ??= $('#hint').textContent;
  $('#hint').textContent = S.view.home ? HOME_HINT : baseHint;
  renderRail();
  renderTitleblock(asm);
  renderPanel();
  viewChanged();
  host.bus.emit('assembly', { id, assembly: asm, is3d: has3d, home: !!S.view.home, model: has3d ? viewer?.model ?? null : null, equipment: eq });
  if (selPath) select(selPath, { focus: true });
  return true;
}

/**
 * Vue d'ensemble : remplace un à un les sous-assemblages simplifiés par leur
 * version détaillée, entre deux images (la page reste utilisable) ; abandonné
 * si l'on change de vue.
 */
function upgradeDetail(model, builders, ov) {
  const token = detailToken;
  const queue = (model.root.userData.parts || []).filter((p) => p.userData.isAssembly && ov.builders[p.userData.assemblyId]);
  const badge = $('#loadingDetail');
  const live = () => token === detailToken && viewer?.model === model;
  badge.hidden = !queue.length;
  const step = () => {
    if (!live() || !queue.length) { if (token === detailToken) badge.hidden = true; return; }
    const p = queue.shift();
    const det = buildProcedural(builders, p.userData.assemblyId, { quality: ov.quality });
    // Même saleté que la version simplifiée qu'elle remplace : hauteurs mesurées une fois la pièce à sa place.
    const neuve = det && NEUVES[S.eq?.id];
    if (neuve && neuve.vue === S.view?.id && live() && !neuve.sauf?.includes(p.userData.partRef)) {
      det.root.position.copy(p.position); det.root.quaternion.copy(p.quaternion); det.root.scale.copy(p.scale);
      p.parent.add(det.root);
      usureCubex(det.root, { neuve: true, reference: model.root, ...(neuve.poussiere ? { poussiere: neuve.poussiere } : {}) });
    }
    if (det && live() && viewer.replacePart(p, det.root)) {
      // Les fonctions qui ont posé des marques sur le modèle les refont (pastilles, couleurs…).
      host.bus.emit('model-update', { model, old: p, part: det.root, done: !queue.length });
    }
    setTimeout(step, 60);
  };
  setTimeout(step, 400);
}

/** Éclate (ou rassemble) un groupe sur place, avec ses parents. */
function toggleGroup(path, force) {
  if (!viewer || !isGroupPath(path)) return;
  const key = keyOf(path);
  const open = force ?? !S.expanded.has(key);
  if (open) {
    if (S.explode < 0.99) setMainExplode(1, { frame: false });
    for (let i = 1; i <= path.length; i++) {
      const sub = path.slice(0, i);
      if (!isGroupPath(sub)) continue;
      S.expanded.add(keyOf(sub));
      viewer.setGroupExplode(path3d(sub), 1);
    }
    viewer.focusPath(path3d(path));
  } else {
    for (const k of [...S.expanded]) if (k === key || k.startsWith(`${key}>`)) S.expanded.delete(k);
    viewer.setGroupExplode(path3d(path), 0);
    viewer.focusPath(path3d(path));
  }
  renderRows();
  emitViewState();
}

function setMainExplode(t, { frame = true } = {}) {
  S.explode = t;
  $('#explode').value = Math.round(t * 100);
  viewer?.setExplode(t);
  if (frame) viewer?.frame();
  emitViewState();
}

function explodeEverything(on, { animate = true, frame = true } = {}) {
  if (!viewer) return;
  S.explode = on ? 1 : 0;
  $('#explode').value = on ? 100 : 0;
  viewer.explodeAll(on ? 1 : 0, { animate });
  S.expanded = new Set(on ? viewer.groupPaths().map(keyOf) : []);
  if (frame) viewer.frame();
  renderRows();
  emitViewState();
}

/** Signale aux fonctions l'état de la vue 3D (éclatement, groupes éclatés, coupe). */
function emitViewState() {
  host?.bus.emit('view-state', { explode: S.explode, expanded: [...S.expanded], section: { ...S.section } });
}

// ------------------------------------------------------------------ montage par étapes

// Vue qui le propose (model.view.steps, ex. le plancher de foreuse) : au départ,
// seulement le décor ; à chaque étape, ses pièces sont posées une à une dans
// l'ordre de pose (Viewer.setStep), en surbrillance, avec la caméra de l'étape
// (step.cam), ses outils et ses annotations. Le panneau donne le titre et le
// texte de l'étape et un lien vers sa page de la procédure.
const STEP_PAUSE = 2600; // lecture : pause après la pose d'une étape (ms)
const STEP_CAM_BACK = 1.55; // recul de la caméra de l'étape
let stepTimer = null;

function stopStepPlay() {
  clearTimeout(stepTimer);
  stepTimer = null;
  $('#st-play').setAttribute('aria-pressed', 'false');
  $('#st-play').textContent = 'Lecture';
}

function renderSteps() {
  const list = S.stepsList;
  const on = !!list && S.steps.on && is3d();
  $('#btn-steps').hidden = !list || !is3d();
  $('#btn-steps').setAttribute('aria-pressed', String(on));
  $('#stepsbar').hidden = !on;
  $('#stage').classList.toggle('stepping', on);
  if (!on) { stopStepPlay(); return; }
  const n = S.steps.n, st = list[n], last = list.length - 1;
  const range = $('#st-range');
  range.max = last;
  range.value = n;
  $('#st-num').textContent = st.label || (n === 0 ? 'Avant' : `Étape ${n} / ${last}`);
  $('#st-title').textContent = st.title;
  $('#st-text').textContent = st.text;
  const page = $('#st-page');
  page.hidden = !st.page;
  if (st.page) {
    page.dataset.page = st.page;
    page.textContent = `Voir la page ${st.page} de la procédure`;
  }
  // Vidéo de la procédure (view.video : adresse relative au site), proposée à côté de la page.
  const video = $('#st-video');
  video.hidden = !S.stepsVideo;
  if (S.stepsVideo) video.href = S.stepsVideo;
  $('#st-prev').disabled = n === 0;
  $('#st-next').disabled = n === last;
}

/** Va à l'étape n : pièces des étapes précédentes en place, celles de n posées une à une (animate). Retourne la durée de la pose. */
function setStepN(n, { animate = true } = {}) {
  const list = S.stepsList;
  if (!list || !viewer) return 0;
  S.steps.n = Math.max(0, Math.min(list.length - 1, n));
  const st = list[S.steps.n];
  const ms = viewer.setStep(S.steps.n, { animate });
  // Caméras de l'étape réglées pour la vidéo (cadre large) : reculées pour la scène du site, plus étroite.
  if (st.cam) viewer.lookAt(st.cam.pos.map((v, i) => st.cam.tgt[i] + (v - st.cam.tgt[i]) * STEP_CAM_BACK), st.cam.tgt);
  renderSteps();
  return ms;
}

function toggleSteps(on = !S.steps.on) {
  if (!S.stepsList || !viewer) return;
  S.steps.on = on;
  if (on) {
    if (S.explode > 0 || S.expanded.size) explodeEverything(false);
    // Au départ, rien : seulement la galerie ; puis l'étape 0 se pose.
    viewer.setStep(-1, { animate: false });
    setStepN(0);
  } else {
    stopStepPlay();
    viewer.setStep(null);
    renderSteps();
    viewer.resize(); // fenêtre basse : la scène reprend sa place entre les deux colonnes (atelier.css)
    viewer.frame();
  }
}

function playSteps() {
  if (!S.steps.on) { stopStepPlay(); return; }
  const last = S.stepsList.length - 1;
  if (S.steps.n >= last) { stopStepPlay(); return; }
  const ms = setStepN(S.steps.n + 1);
  stepTimer = setTimeout(playSteps, ms + STEP_PAUSE);
}

function bindSteps() {
  $('#btn-steps').addEventListener('click', () => toggleSteps());
  $('#st-close').addEventListener('click', () => toggleSteps(false));
  $('#st-prev').addEventListener('click', () => { stopStepPlay(); setStepN(S.steps.n - 1); });
  $('#st-next').addEventListener('click', () => { stopStepPlay(); setStepN(S.steps.n + 1); });
  $('#st-replay').addEventListener('click', () => { stopStepPlay(); setStepN(S.steps.n); });
  $('#st-range').addEventListener('input', (e) => { stopStepPlay(); setStepN(Number(e.target.value), { animate: false }); });
  $('#st-play').addEventListener('click', () => {
    if (stepTimer) { stopStepPlay(); return; }
    $('#st-play').setAttribute('aria-pressed', 'true');
    $('#st-play').textContent = 'Pause';
    if (S.steps.n >= S.stepsList.length - 1) {
      viewer.setStep(-1, { animate: false });
      stepTimer = setTimeout(playSteps, 0);
      S.steps.n = -1;
      return;
    }
    playSteps();
  });
}

// ------------------------------------------------------------------ plein écran

// Scène en plein écran (API Fullscreen, préfixe webkit sur iPad) ; sans elle
// (iPhone), la scène occupe toute la fenêtre.
function fullscreenEl() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

function renderFullscreen() {
  const on = !!fullscreenEl() || document.body.classList.contains('stage-full');
  $('#btn-full').setAttribute('aria-pressed', String(on));
  $('#btn-full').textContent = on ? 'Quitter le plein écran' : 'Plein écran';
}

function toggleFullscreen() {
  const st = $('#stage');
  if (fullscreenEl()) {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  } else if (document.body.classList.contains('stage-full')) {
    document.body.classList.remove('stage-full');
  } else if (st.requestFullscreen || st.webkitRequestFullscreen) {
    const req = (st.requestFullscreen || st.webkitRequestFullscreen).call(st);
    if (req?.catch) req.catch(() => document.body.classList.add('stage-full'));
  } else {
    document.body.classList.add('stage-full');
  }
  setTimeout(() => { renderFullscreen(); viewer?.resize(); }, 120);
}

function bindFullscreen() {
  $('#btn-full').addEventListener('click', toggleFullscreen);
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { renderFullscreen(); viewer?.resize(); });
}

// ------------------------------------------------------------------ documents (schémas + listes)

function openDocument(id) {
  const eq = S.eq;
  const doc = eq.documents.get(id);
  // Même schéma réaffiché (retour d'une page plein écran) : la pièce sélectionnée et sa fiche restent, comme pour un assemblage.
  const same = S.view?.type === 'document' && S.view.id === id;
  viewToken++;
  $('#loading').hidden = true;
  S.view = { type: 'document', id };
  if (!same) S.selected = null;
  S.filter = '';
  document.title = `${doc.titleFr} · ${eq.name} · Catalogue équipement 3D`;
  $('#viewport').hidden = true;
  $('#tools').hidden = true;
  $('#sectionbar').hidden = true;
  $('#hint').hidden = true;
  $('#titleblock').hidden = true;
  if (!same) showSheets(doc.sheets);
  renderRail();
  renderPanel();
  viewChanged();
  if (same && S.selected) select(S.selected);
}

// Pages du manuel affichées dans la scène (schémas, ou dessins d'un assemblage sans 3D).
function showSheets(sheets) {
  const eq = S.eq;
  const dv = $('#docview');
  dv.hidden = false;
  dv.innerHTML = sheets.map((s) => (eq.pageUrl(s) ? `
    <figure>
      <img src="${esc(eq.pageUrl(s))}" alt="Page ${s} du ${eq.docWord} : ${esc(eq.sheetTitles[s] || '')}" data-sheet="${s}" loading="lazy">
      <figcaption><span class="mono">${eq.docWord === 'catalogue' ? sheetLabel(eq, s) : `${eq.document.reference.split(',')[0]}-${s}`}</span> · ${esc(eq.sheetTitles[s] || '')} — cliquez pour agrandir</figcaption>
    </figure>` : `<figure>${missingPage(`La page ${s}`, ` ${esc(eq.sheetTitles[s] || '')} : sa liste de pièces est dans le panneau « Pièces ».`)}</figure>`)).join('') || `<p class="sub">Aucun dessin pour cette liste au ${eq.docWord}.</p>`;
  dv.querySelectorAll('img').forEach((img) => {
    img.addEventListener('click', () => openPage(img.dataset.sheet));
    img.addEventListener('load', () => img.closest('figure').classList.toggle('portrait', img.naturalHeight > img.naturalWidth));
    img.addEventListener('error', () => { img.closest('figure').innerHTML = missingPage(`La page ${img.dataset.sheet}`); });
  });
  dv.scrollTop = 0;
}

/**
 * Message à la place d'une page du manuel (« quoi » : « La page P012 ») : elle ne fait pas partie de la publication
 * allégée, ou elle n'est pas sur l'appareil et le réseau ne l'a pas donnée. Aussi pour les fonctions (ctx.missingPage).
 */
function missingPage(quoi, extra = '') {
  const site = location.href.startsWith(SITE) ? '' : ` <a href="${SITE}${esc(location.hash)}" target="_blank" rel="noopener">Voir la version complète du site</a>.`;
  if (PUBLICATION.pagesAbsentes) return `<p class="missing">${esc(quoi)} n'est pas incluse dans cette version du site.${extra}${site}</p>`;
  return `<p class="missing">${esc(quoi)} n'est pas sur cet appareil, et le réseau ne l'a pas donnée.${extra} Avec du réseau, vous pouvez <a href="#${esc(hashFor('sans-reseau'))}">garder tout le manuel</a> avant de descendre.${site}</p>`;
}

async function openIssues() {
  if (!S.view && !(await openAssembly(S.eq.root))) return;
  S.view = { type: 'issues', id: 'controle' };
  S.selected = null;
  viewer?.setSelected(null);
  renderRail();
  renderPanel();
  viewChanged();
  if (narrow()) setPane('panel');
}

// ------------------------------------------------------------------ rail

function renderRail() {
  const eq = S.eq;
  const cur = S.view?.id;
  const issueCount = (id) => eq.assemblies.get(id).parts.filter((p) => p.flags.some((f) => f.level === 'error')).length;
  // Grande arborescence : seule la branche de l'assemblage courant est dépliée.
  const big = eq.assemblies.size > 40;
  const models = MODELS[eq.id] || {};
  const n3d = [...eq.assemblies.keys()].filter((id) => models[id]).length;
  const partial = n3d > 0 && n3d < eq.assemblies.size;
  const path = new Set();
  for (let a = eq.assemblies.get(cur); a; a = eq.assemblies.get(a.parent)) path.add(a.id);
  const node = (id) => {
    const a = eq.assemblies.get(id);
    const err = issueCount(id);
    const open = !big || id === eq.root || path.has(id);
    const kids = a.children.length && open ? `<ul class="tree">${a.children.map(node).join('')}</ul>` : '';
    const sys = a.parent === eq.root ? systemOf(eq, id) : null; // bandeau de couleur des systèmes
    return `<li><button type="button" class="node ${id === cur ? 'cur' : ''}${sys ? ' sysnode' : ''}" data-go="${id}"${sys ? ` style="--sys:${sys.color}"` : ''}>
      <span class="sheet ${partial && models[id] ? 'm3d' : ''}">${badge(a.sheet)}</span><span class="t">${a.children.length && !open ? '▸ ' : ''}${esc(a.titleFr)}</span>
      <span class="n">${err ? `<span class="alert" title="Numéros à vérifier">!</span> ` : ''}${a.parts.length}</span></button>${kids}</li>`;
  };
  // Vues qu'aucune liste n'appelle (coffre ouvert, verso d'une fiche, autre montage, porteur…) : à la suite de
  // l'arborescence, sinon elles ne s'ouvriraient que par la recherche.
  const vues = new Set();
  const marque = (id) => { if (!vues.has(id)) { vues.add(id); eq.assemblies.get(id).children.forEach(marque); } };
  marque(eq.root);
  const autres = [];
  for (const boucle of [false, true]) {
    for (const a of eq.assemblies.values()) if (!vues.has(a.id) && (boucle || !a.parent)) { autres.push(a.id); marque(a.id); }
  }
  const docs = [...eq.documents.values()].map((d) => `<li><button type="button" class="node ${d.id === cur ? 'cur' : ''}" data-go="${d.id}">
    <span class="sheet">${badge(d.sheets[d.sheets.length - 1])}</span><span class="t">${esc(d.titleFr)}</span><span class="n">${d.parts.length || ''}</span></button></li>`).join('');
  const errors = eq.issues.filter((r) => r.flags.some((f) => f.level === 'error')).length;
  // Légende des assemblages en 3D : liens directs s'ils sont peu nombreux.
  const tops = [...eq.assemblies.values()].filter((a) => models[a.id] && !models[a.parent]);
  const open3d = tops.length <= 8
    ? ` Ouvrir : ${tops.map((a) => `<button type="button" class="lnk" data-go="${a.id}">${badge(a.sheet)} ${esc(a.titleFr)}</button>`).join('')}`
    : ' Leur numéro de page est encadré dans la liste.';
  $('#rail').innerHTML = `
    <div class="equip"><strong>${esc(eq.name)}</strong><span>${esc(eq.category)} · ${eq.serial ? esc(identifiant(eq)) : esc(eq.document.title)}</span>
      <button type="button" class="btn eq-over" data-go="apercu">${icon('accueil', { size: 16 })}Vue d'ensemble et systèmes</button></div>
    <div><h2>Assemblages${n3d && !partial ? ' 3D' : ''}</h2>${partial ? `<p class="legend"><span class="sheet m3d">3D</span><span>${n3d} assemblages en 3D, les autres avec les dessins du ${eq.docWord}.${open3d}</span></p>` : ''}<ul class="tree">${node(eq.root)}</ul></div>
    ${autres.length ? `<div><h2>Autres vues</h2><ul class="tree">${autres.map(node).join('')}</ul></div>` : ''}
    <div><h2>${esc(eq.labels?.documents || 'Schémas et listes')}</h2><ul class="tree">${docs}</ul></div>
    <div><h2>${eq.docWord === 'catalogue' ? 'Catalogue' : 'Manuel'}</h2><ul class="tree">
      <li><button type="button" class="node ${cur === 'controle' ? 'cur' : ''}" data-go="controle"><span class="sheet">QC</span><span class="t">Contrôle des listes</span><span class="n">${errors ? `<span class="alert">${errors}</span> / ` : ''}${eq.issues.length}</span></button></li>
      ${eq.document.sheets ? `<li><button type="button" class="node" data-page="${eq.sheetId(1)}"><span class="sheet">PDF</span><span class="t">Pages du ${eq.docWord} (${eq.document.sheets})</span><span class="n"></span></button></li>` : ''}
    </ul></div>
    <details class="more"><summary>Fiche technique</summary>
      <dl class="specs">${eq.specs.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}
      ${eq.weights.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    </details>`;
}

function renderTitleblock(asm) {
  const eq = S.eq;
  const ref = eq.document.reference.split(',')[0];
  // Numéro du dessin : « P15125-MRI-F05-03 » au manuel des Cubex (feuille, puis révision) ; ailleurs, la référence du
  // document et la page, sans composer un numéro qui n'existe pas.
  const rev = /révision\s+(\d+)/i.exec(eq.document.reference)?.[1];
  const dessin = rev && asm.page ? `${esc(ref)}-${asm.page}-${rev}` : [esc(ref), badge(asm.sheet)].filter(Boolean).join(' · ');
  $('#titleblock').innerHTML = `
    <button type="button" class="tb-page" ${asm.page ? `data-page="${asm.page}" title="Ouvrir la page ${asm.page} du ${eq.docWord}"` : 'disabled'}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2.5h8.5L19 7v14.5H6z"/><path d="M14.5 2.5V7H19"/><path d="M9 11h7M9 14h7M9 17h4.5"/></svg>
      <strong>${badge(asm.sheet)}</strong><small>${eq.docWord === 'catalogue' ? 'Catalogue' : 'Manuel'}</small>
    </button>
    <div class="tb-grid">
    <div><span class="k">Projet</span><span class="v">${esc(eq.name)}</span></div>
    <div><span class="k">${eq.document.client ? 'Client' : 'Fabricant'}</span><span class="v">${esc(eq.document.client || eq.manufacturer)}</span></div>
    ${refonteDe(eq.id) ? `<div class="wide"><span class="k">Modèle 3D</span><span class="v">Fait par Opus 5.6</span></div>` : ''}
    <div class="wide"><span class="k">Titre</span><span class="v">${esc(asm.title)}</span></div>
    <div${eq.document.date ? '' : ' class="wide"'}><span class="k">${eq.docWord === 'catalogue' ? 'Page' : 'Feuille'}</span><span class="v">${badge(asm.sheet)} · ${asm.parts.length} lignes</span></div>
    ${eq.document.date ? `<div><span class="k">Préparé</span><span class="v">${esc(eq.document.date)}</span></div>` : ''}
    <div class="wide"><span class="v dwg">${asm.pn ? `${esc(asm.pn)}${asm.rev ? ` rév. ${esc(asm.rev)}` : ''}` : dessin}</span></div>
    </div>`;
}

// ------------------------------------------------------------------ panneau des pièces

function renderPanel() {
  const eq = S.eq;
  const panel = $('#panel');
  panel.classList.remove('note-ouverte');
  if (S.view.type === 'issues') {
    const groups = eq.issues.slice().sort((a, b) => sevRank(b) - sevRank(a));
    panel.innerHTML = `
      <div class="phead"><h1>Contrôle des listes</h1>
        <p class="sub">${eq.issues.length} lignes du ${eq.docWord} méritent une vérification : même numéro avec des descriptions différentes, numéros presque identiques (une frappe d'écart), lignes ou numéros absents. Cliquez une ligne pour l'ouvrir.</p></div>
      <div class="tablewrap"><ul class="issues">${groups.map((r) => {
        const f = r.flags.find((x) => x.level === 'error') || r.flags.find((x) => x.level === 'warn');
        return `<li><button type="button" data-row="${esc(r.key)}">
          <span class="top"><span class="ico ${f.level}">${f.level === 'error' ? '✕' : '!'}</span><span class="mono">${esc(r.pns.join(' / ') || '—')}</span><span>${esc(r.desc)}</span></span>
          <span class="why">${esc(sourceLabel(eq, r.source))} · réf. ${esc(refLabel(r))} — ${esc(f.text)}</span></button></li>`;
      }).join('')}</ul></div>`;
    panel.querySelectorAll('[data-row]').forEach((b) => b.addEventListener('click', () => jumpToRow(b.dataset.row)));
    return;
  }
  const isAsm = isAsmView();
  const src = isAsm ? eq.assemblies.get(S.view.id) : eq.documents.get(S.view.id);
  const list = isAsm ? [src.sheet] : src.sheets;
  const cat = eq.docWord === 'catalogue';
  const shown = (isAsm ? [src.sheet, ...(src.sheets || [])] : list).filter((x, i, a) => a.indexOf(x) === i).map(badge);
  const sheets = shown.length > 3 ? `${shown[0]} à ${shown[shown.length - 1]}` : shown.join(' / ');
  const sub = [`${cat ? (shown.length > 1 ? 'Pages' : 'Page') : 'Feuille'} ${sheets}`, src.pn && `N° ${src.pn}`,
    src.sizes && `Tailles : ${src.sizes.join(', ')}`, src.title !== src.titleFr && src.title].filter(Boolean);
  const sys = isAsm ? systemOf(eq, src.id) : null;
  // Une longueur ou un volume (« 315 IN » de câble) ne compte pas comme 315 pièces
  const qtyTotal = src.parts.reduce((n, r) => n + (typeof r.qty === 'number' && !r.uom ? r.qty : 0), 0);
  // Schéma ou notice sans liste de pièces : ses pages à ouvrir, pas un tableau vide sous un filtre.
  if (!isAsm && !src.parts.length) {
    panel.innerHTML = `
      <div class="phead">
        <h1>${esc(src.titleFr)}</h1>
        <span class="sub">${sub.map(esc).join(' · ')}</span>
        <p class="sub">Pas de liste de pièces ici : ${list.length > 1 ? `${list.length} pages à lire. Touchez une page` : 'une page à lire. Touchez-la'} pour l'agrandir.</p>
      </div>
      <div class="tablewrap"><ul class="tree docpages">${list.map((s) => `<li><button type="button" class="node" data-page="${esc(s)}"><span class="sheet">${badge(s)}</span><span class="t">${esc(eq.sheetTitles[s] || `Page ${badge(s)}`)}</span></button></li>`).join('')}</ul></div>`;
    return;
  }
  const toCheck = src.parts.filter((r) => r.flags.some((f) => f.level === 'error')).length;
  panel.innerHTML = `
    <div class="phead">
      ${sys ? `<span class="syskick">${icon(sys.icon, { size: 15 })}${esc(sys.title)}</span>` : ''}
      <h1>${esc(src.titleFr)}</h1>
      <span class="sub">${sub.map(esc).join(' · ')}</span>
      <div class="pstats"><span><b>${src.parts.length}</b>ligne${src.parts.length > 1 ? 's' : ''}</span>${qtyTotal ? `<span><b>${qtyTotal}</b>pièce${qtyTotal > 1 ? 's' : ''}</span>` : ''}${toCheck ? `<span class="warn"><b>${toCheck}</b>à vérifier</span>` : ''}</div>
      ${src.note ? noteHtml(src.note) : ''}
      <label class="sr" for="filter">Filtrer la liste</label>
      <input class="filter" id="filter" type="search" placeholder="Filtrer cette liste…" value="${esc(S.filter)}">
    </div>
    <div class="tablewrap" id="tablewrap"><table class="parts">
      <thead><tr><th class="c-ref">Réf.</th><th>N° pièce</th><th class="c-qty">Qté</th><th>Description</th></tr></thead>
      <tbody id="rows"></tbody></table></div>`;
  $('#filter').addEventListener('input', (e) => { S.filter = e.target.value; renderRows(); });
  panel.querySelector('.note-suite')?.addEventListener('click', (e) => {
    const ouverte = panel.classList.toggle('note-ouverte');
    e.currentTarget.setAttribute('aria-expanded', String(ouverte));
    e.currentTarget.textContent = ouverte ? 'Réduire' : 'Lire la suite';
  });
  renderRows();
}

/**
 * Note d'un assemblage, au-dessus de sa liste. Longue, elle poussait le filtre et la liste sous le bas du panneau, hors
 * d'atteinte : ses premières lignes, puis « Lire la suite » (le panneau entier défile alors, liste comprise).
 */
function noteHtml(texte) {
  if (texte.length < 300) return `<div class="note">${esc(texte)}</div>`;
  return `<div class="note longue"><div class="note-txt">${esc(texte)}</div><button type="button" class="note-suite" aria-expanded="false">Lire la suite</button></div>`;
}

function sevRank(r) {
  return r.flags.some((f) => f.level === 'error') ? 2 : 1;
}

/** Lignes affichées : l'assemblage courant, et sous chaque groupe éclaté, ses propres pièces. */
function visibleRows() {
  // Même lecture que la recherche du site : accents, tirets et espaces indifférents, mots français du lexique.
  const garde = filtreLignes(S.filter);
  const out = [];
  const match = (r) => garde({
    ref: refLabel(r), pns: [...r.pns, r.pnText, r.supplier].filter(Boolean),
    textes: [r.desc, r.descFr, r.fr, r.link && (S.eq.assemblies.get(r.link) || S.eq.documents.get(r.link))?.titleFr].filter(Boolean),
  });
  if (S.view.type === 'document') {
    S.eq.documents.get(S.view.id).parts.forEach((r) => { if (match(r)) out.push({ r, path: [r.ref], depth: 0 }); });
    return out;
  }
  const walk = (asm, prefix, depth) => {
    for (const r of asm.parts) {
      const path = [...prefix, r.ref];
      const group = isGroupPath(path);
      const open = group && S.expanded.has(keyOf(path));
      if (match(r) || open) out.push({ r, path, depth, group, open });
      if (open) walk(S.eq.assemblies.get(r.link), path, depth + 1);
    }
  };
  walk(S.eq.assemblies.get(S.view.id), [], 0);
  return out;
}

function renderRows() {
  const tb = $('#rows');
  if (!tb) return;
  const selKey = S.selected ? keyOf(S.selected) : '';
  const rows = visibleRows();
  tb.innerHTML = rows.map(({ r, path, depth, group, open }) => {
    const f = r.flags.find((x) => x.level === 'error') || r.flags.find((x) => x.level === 'warn');
    const ico = f ? `<span class="ico ${f.level}" title="${esc(f.text)}">${f.level === 'error' ? '✕' : '!'}</span>` : '';
    const sub = r.ref.includes('.');
    const refTxt = sub ? '↳' : esc(refLabel(r));
    const pn = pnHtml(r) ?? (r.nss ? '<span title="Non vendu séparément">NSS</span>' : r.supplier ? `<span title="N° fournisseur">${esc(r.supplier)}</span>` : r.pseudo ? '' : '<span class="ico warn">—</span>');
    const key = keyOf(path);
    const tog = group
      ? `<button type="button" class="tog" data-tog="${esc(key)}" aria-expanded="${open}" title="${open ? 'Rassembler ce groupe' : 'Éclater ce groupe sur place'}" aria-label="${open ? 'Rassembler' : 'Éclater'} le groupe ${esc(r.desc)}">${open ? '▾' : '▸'}</button>`
      : '<span class="tog-sp"></span>';
    return `<tr data-key="${esc(key)}" data-key3d="${esc(keyOf(path3d(path)))}" class="${sub ? 'sub-row' : ''} ${depth ? 'nested' : ''} ${key === selKey ? 'sel' : ''}">
      <td class="c-ref" style="--d:${depth}">${tog}<span class="refb ${r.link ? 'link' : ''}">${refTxt}</span></td>
      <td class="c-pn">${pn}${ico}</td>
      <td class="c-qty">${r.qty ?? '—'}${r.qty != null && r.uom ? `<span class="q3d">${esc(r.uom)}</span>` : ''}${r.qty3d != null && r.qty3d !== r.qty ? `<span class="q3d" title="Le dessin du ${S.eq.docWord} en montre ${r.qty3d}">${r.qty3d} en 3D</span>` : ''}</td>
      <td class="c-desc">${esc(r.desc)}${r.link ? ` <button type="button" class="linkchip" data-go="${r.link}" title="Ouvrir la page ${r.link}">${badge(S.eq.assemblies.get(r.link)?.sheet || S.eq.documents.get(r.link)?.sheets[0] || r.link)} ›</button>` : ''}</td>
    </tr>`;
  }).join('') || '<tr><td colspan="4" style="padding:18px 14px;color:var(--muted)">Aucune ligne ne correspond au filtre.</td></tr>';
  const byKey = new Map(rows.map((x) => [keyOf(x.path), x]));
  tb.querySelectorAll('tr[data-key]').forEach((tr) => {
    const item = byKey.get(tr.dataset.key);
    tr.addEventListener('click', (e) => {
      if (e.target.closest('[data-tog], [data-go]')) return;
      // Page d'accueil (table des matières) : la ligne ouvre sa page.
      if (S.view.home && item.r.link) { follow(item.r.link); return; }
      select(item.path, { focus: true });
    });
    tr.addEventListener('dblclick', (e) => {
      if (e.target.closest('[data-tog], [data-go]')) return;
      if (item.group) toggleGroup(item.path);
    });
    tr.addEventListener('mouseenter', () => { if (is3d()) viewer.setHover(path3d(item.path)); });
    tr.addEventListener('mouseleave', () => viewer?.setHover(null));
  });
  tb.querySelectorAll('[data-tog]').forEach((b) => b.addEventListener('click', () => toggleGroup(byKey.get(b.dataset.tog).path)));
  // Clavier : flèches entre les lignes, Entrée ou Espace pour ouvrir la fiche (comme un clic).
  keyRows(tb, 'tr[data-key]', (tr) => tr.click());
}

function markRow(path, cls) {
  document.querySelectorAll(`#rows tr.${cls}`).forEach((tr) => tr.classList.remove(cls));
  if (!path) return;
  document.querySelectorAll(`#rows tr[data-key3d="${CSS.escape(keyOf(path))}"]`).forEach((tr) => tr.classList.add(cls));
}

function select(path, { focus = false, from3d = false } = {}) {
  S.selected = path?.length ? path : null;
  const row = S.selected ? rowAt(S.selected) : null;
  document.querySelectorAll('#rows tr.sel').forEach((tr) => tr.classList.remove('sel'));
  if (row) {
    const tr = document.querySelector(`#rows tr[data-key="${CSS.escape(keyOf(S.selected))}"]`);
    tr?.classList.add('sel');
    if (tr && from3d) tr.scrollIntoView({ block: 'nearest', behavior: smooth() });
  }
  const p3 = row && is3d() ? path3d(S.selected) : null;
  if (is3d()) viewer.setSelected(p3);
  renderSectionBar();
  // La fiche de la pièce (src/ui/features/fiche.js) s'ouvre dans le panneau latéral ;
  // le cadrage vient après, pour tenir compte du panneau ouvert.
  host?.bus.emit('select', {
    ref: row ? row.ref : null, path: row ? [...S.selected] : null, row, pn: row?.pn || null,
    path3d: p3, objects: p3 ? viewer.selectedObjs.slice() : [],
    source: from3d ? '3d' : 'list',
  });
  if (p3 && focus && viewer.resolve(p3).length) viewer.focusPath(p3);
}

/** Nouvelle entrée d'historique pour une vue ouverte directement (Retour revient à la vue d'avant). */
function pushView(id) {
  const h = `#${hashFor(id)}`;
  if (location.hash === h) return;
  if (history.state?.layer) history.replaceState({ idx: lastIdx }, '', h);
  else { lastIdx += 1; history.pushState({ idx: lastIdx }, '', h); }
}

function jumpToRow(key) {
  const eq = S.eq;
  const r = eq.rows.find((x) => x.key === key);
  if (!r) return;
  if (r.source.type === 'assembly') {
    if (isAsmView() && S.view.id === r.source.id) select([r.ref], { focus: true });
    else { pushView(r.source.id); openAssembly(r.source.id, { select: [r.ref] }); }
  } else {
    if (S.view?.type !== 'document' || S.view.id !== r.source.id) pushView(r.source.id);
    openDocument(r.source.id);
    select([r.ref]);
    document.querySelector(`#rows tr[data-key="${CSS.escape(r.ref)}"]`)?.scrollIntoView({ block: 'center' });
  }
  // Téléphone : la liste, sauf si la fiche de la pièce s'est ouverte sur la vue.
  if (narrow() && !host.ctx.ui.sidePanel.isOpen) setPane('panel');
}

// ------------------------------------------------------------------ vue en coupe

let planAuto = false; // plan de coupe jamais déplacé depuis l'ouverture de la page (ni placé par le modèle)
/** Place du plan (0 à 1) à l'allumage : vue d'ensemble d'une machine, le milieu de la foreuse (première ligne de la liste, un
 *  assemblage) et non celui de tout ce qui l'entoure (plancher, boyaux, console) : le plan passait à côté et la machine
 *  disparaissait. Ailleurs : le milieu. */
function milieuPlan(axis) {
  const r = S.view?.id === S.eq?.root ? S.eq.assemblies.get(S.view.id)?.parts?.[0] : null;
  return r?.link && viewer ? viewer.sectionPosOf(path3d([r.ref]), axis) : 0.5;
}

function setSection(patch) {
  S.section = { ...S.section, ...patch };
  if (S.view?.home) S.section.on = false; // page d'accueil : pas de coupe
  if (S.section.scope === 'selection' && !S.selected) S.section.scope = 'all';
  viewer?.setSection(S.section);
  renderSectionBar();
  emitViewState();
}

function renderSectionBar() {
  const bar = $('#sectionbar');
  const sec = S.section;
  $('#btn-section').setAttribute('aria-pressed', String(sec.on));
  bar.hidden = !sec.on || !is3d();
  bar.querySelectorAll('[data-axis]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.axis === sec.axis)));
  $('#secpos').value = Math.round(sec.pos * 100);
  const scope = $('#sec-scope');
  scope.disabled = !S.selected;
  scope.setAttribute('aria-pressed', String(sec.scope === 'selection'));
}

// ------------------------------------------------------------------ pages du manuel

let zoom = 'fit';
let modalLayer = null; // entrée d'historique de la visionneuse (Retour du navigateur la ferme)
let modalOpener = null;
function openPage(sheet) {
  const eq = S.eq;
  const m0 = $('#modal');
  if (m0.hidden) {
    // La visionneuse couvre toute la fenêtre : la scène quitte le plein écran, le reste sort de la tabulation.
    if (fullscreenEl() || document.body.classList.contains('stage-full')) toggleFullscreen();
    modalOpener = document.activeElement;
    modalLayer = host.historyLayer(() => closePage({ fromHistory: true }));
    $('#shell').inert = true;
  }
  // Pages ajoutées après le manuel (DR1500-U : P026, photo de la console) : comptées aussi.
  const n = Math.max(eq.document.sheets, ...Object.keys(eq.sheetTitles).map((x) => parseInt(x.replace(/^\D+/, ''), 10) || 0));
  const num = Math.min(n, Math.max(1, parseInt(sheet.replace(/^\D+/, ''), 10) || 1));
  const s = eq.sheetId(num);
  const owner = eq.sheetOwner.get(s);
  const owner3d = eq.assemblies.has(owner) && !!(MODELS[eq.id] || {})[owner];
  const m = $('#modal');
  // Page suivante ou précédente : le focus reste sur le même bouton de la barre.
  const focused = m.contains(document.activeElement) ? document.activeElement.id : '';
  m.hidden = false;
  m.innerHTML = `
    <div class="bar">
      <button type="button" class="btn" id="p-prev" ${num <= 1 ? 'disabled' : ''} aria-label="Page précédente">‹</button>
      <strong>${s}</strong><span class="p-title">${esc(eq.sheetTitles[s] || '')}</span>
      <button type="button" class="btn" id="p-next" ${num >= n ? 'disabled' : ''} aria-label="Page suivante">›</button>
      <span class="sp"></span>
      <button type="button" class="btn" id="p-zoom">${zoom === 'fit' ? 'Taille réelle' : 'Ajuster'}</button>
      ${owner ? `<button type="button" class="btn" id="p-open">${owner3d ? 'Ouvrir en 3D' : 'Ouvrir la liste'}</button>` : ''}
      <button type="button" class="btn" id="p-close" aria-label="Fermer la page"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg><span>Fermer</span></button>
    </div>
    <div class="canvas">${eq.pageUrl(s) ? `<img src="${esc(eq.pageUrl(s))}" alt="Page ${s} du ${eq.docWord}" id="p-img">` : ''}</div>`;
  $('#p-prev').addEventListener('click', () => openPage(eq.sheetId(num - 1)));
  $('#p-next').addEventListener('click', () => openPage(eq.sheetId(num + 1)));
  // Bouton : le milieu de la page à l'écran reste au milieu. Page touchée : elle grandit (ou revient) autour du doigt.
  const zoomer = (x, y) => {
    const c = m.querySelector('.canvas'), im = $('#p-img');
    zoom = zoom === 'fit' ? 'full' : 'fit';
    $('#p-zoom').textContent = zoom === 'fit' ? 'Taille réelle' : 'Ajuster';
    if (!im) return;
    const r = im.getBoundingClientRect(), part = (v, d, t) => Math.min(1, Math.max(0, (v - d) / (t || 1)));
    const fx = part(x, r.left, r.width), fy = part(y, r.top, r.height);
    fit();
    const q = im.getBoundingClientRect();
    c.scrollBy(q.left + fx * q.width - x, q.top + fy * q.height - y);
  };
  $('#p-zoom').addEventListener('click', () => { const r = m.querySelector('.canvas').getBoundingClientRect(); zoomer(r.left + r.width / 2, r.top + r.height / 2); });
  m.querySelector('.canvas').addEventListener('click', (e) => { if (e.target.id === 'p-img') zoomer(e.clientX, e.clientY); });
  $('#p-close').addEventListener('click', () => closePage());
  const keep = focused ? document.getElementById(focused) : null;
  (keep && !keep.disabled ? keep : $('#p-close')).focus({ preventScroll: true });
  $('#p-open')?.addEventListener('click', () => { closePage(); go(owner); });
  const img = $('#p-img');
  // Page absente (publication allégée : pages de liste laissées de côté) : un message à la place.
  const missing = () => { m.querySelector('.canvas').innerHTML = missingPage(`La page ${s}`, owner ? ' Sa liste de pièces est reprise dans « Ouvrir la liste ».' : ''); };
  if (!img) { missing(); return; }
  img.addEventListener('error', missing);
  const fit = () => {
    const c = m.querySelector('.canvas');
    if (!c || !img.isConnected) return; // visionneuse fermée (ou autre page) avant la fin du chargement
    const ratio = img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1.5;
    if (zoom === 'fit') {
      const w = Math.min(c.clientWidth - 32, (c.clientHeight - 16) * ratio);
      img.style.width = `${Math.max(200, w)}px`;
    } else img.style.width = `${img.naturalWidth || 2200}px`;
    img.classList.toggle('grande', zoom !== 'fit');
  };
  img.addEventListener('load', fit);
  fit();
}
function closePage({ fromHistory = false } = {}) {
  const m = $('#modal');
  if (m.hidden) return;
  m.hidden = true;
  m.innerHTML = '';
  $('#shell').inert = false;
  const release = modalLayer;
  modalLayer = null;
  if (!fromHistory) release?.();
  if (modalOpener?.isConnected && modalOpener !== document.body) modalOpener.focus?.({ preventScroll: true });
  modalOpener = null;
}

// ------------------------------------------------------------------ catalogue

// Liens de l'accueil (demande de François, 2026-12-10) : l'APK Android « Catalogue équipement 3D » construit par
// .github/workflows/apk.yml (publication « apk » des Releases). La simulation (Simulateur DU, équipements simulés)
// est séparée du catalogue (demande de François, 2026-12-11) : sa page est simulation/index.html (code : src/simulation/, simulations 3D animées des foreuses et des compresseurs).
const APP_APK = 'https://github.com/Frankyray21/pieces-3d/releases/download/apk/catalogue-equipement-3d.apk';
// App pour ordinateur (demande de François, 2026-12-11) : .github/workflows/desktop.yml, publication « desktop ».
const APP_PC = 'https://github.com/Frankyray21/pieces-3d/releases/download/desktop/catalogue-equipement-3d-windows.exe';
const APP_PC_TOUS = 'https://github.com/Frankyray21/pieces-3d/releases/tag/desktop';
// Dans l'APK Android (Capacitor) ou l'app pour ordinateur (desktop/preload.cjs), pas de lien de téléchargement ;
// les pages s'ouvrent par leur index.html.
const DANS_APK = !!window.Capacitor || !!window.catalogueDesktop;

/** Carte d'une machine de l'accueil (secteurs et registre) : image du catalogue, nom, fabricant ; sans image ni
 * vignette (unité dont vitrine.webp manque), la place de l'image reste vide plutôt qu'une image cassée. */
const carteMachine = (e) => `<a class="card" href="#${esc(e.id)}.equipement">
        <img src="equipment/${esc(e.id)}/vitrine.webp" alt="" loading="lazy" onerror="if(this.dataset.repli){this.onerror=null;this.style.visibility='hidden'}else{this.dataset.repli=1;this.src='${esc(e.thumbnail)}'}">
        <span class="cb"><strong>${esc(e.name)}</strong><span>${esc(e.manufacturer)}</span>${mentionRefonte(e.id)}</span></a>`;

function renderCatalogue() {
  const c = $('#catalogue');
  // Registre (src/ui/features/registre.js) : les machines réelles, modélisées d'après leurs propres photos (entrées
  // de l'index qui portent « unite »), après les secteurs.
  const reelles = unites(S.index);
  c.innerHTML = `<div class="cat-inner">
    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><h1>Équipements</h1>${S.view ? `<button type="button" class="btn" data-go="${S.eq.root}" style="margin-left:auto">Retour à ${esc(S.eq.name)}</button>` : ''}</div>
    <div class="cat-etat"></div>
    ${DANS_APK ? '' : `<section class="applis" aria-label="Application Catalogue équipement 3D">
      <div class="applis-texte"><strong>Catalogue équipement 3D</strong><span>L'app du catalogue des équipements, utilisable sans réseau : Android, ou ordinateur (Windows, Mac, Linux).</span></div>
      <div class="applis-liens"><a class="btn primary" href="${APP_APK}" download>Télécharger l'APK Android</a><a class="btn primary" href="${APP_PC}" download>Télécharger pour Windows</a><a class="btn" href="${APP_PC_TOUS}" target="_blank" rel="noopener">Mac et Linux</a></div>
    </section>`}
    ${/* page Simulation : version bêta privée, plus liée depuis le catalogue (François, 2026-12-12) */ ''}
    ${SECTEURS.map((sec) => {
      const eqs = sec.ids.map((id) => S.index.find((e) => e.id === id)).filter(Boolean);
      return `<section class="secteur"><h2>${esc(sec.titre)}</h2><div class="cards">
      ${eqs.map(carteMachine).join('')}
      </div></section>`;
    }).join('')}
    ${reelles.length ? `<section class="secteur secteur-registre" aria-label="Registre : machines réelles">
      <div class="secteur-tete"><h2>Registre : machines réelles</h2><a class="btn" href="#registre">Voir le registre</a></div>
      <div class="cards">${reelles.map(carteMachine).join('')}</div></section>` : ''}
  </div>`;
  host.bus.emit('accueil', { element: c.querySelector('.cat-etat') }); // état « sans réseau » (src/ui/features/sans-reseau.js)
}

// ------------------------------------------------------------------ chrome

function setPane(p) {
  if (host?.pageOpen) host.hidePage();
  $('#workspace').dataset.pane = p;
  document.querySelectorAll('#mtabs button').forEach((b) => b.classList.toggle('on', b.dataset.pane === p));
  if (p === 'stage') { viewer?.resize(); fitHome(); }
}

function bindChrome() {
  bindSteps();
  bindFullscreen();
  document.addEventListener('click', (e) => {
    // Même carte touchée de nouveau après un chargement manqué : l'adresse n'a pas changé, le navigateur ne signale
    // rien ; la machine est redemandée ici.
    if (failedHash && e.target.closest('a[href]')?.getAttribute('href') === failedHash) { e.preventDefault(); route(); return; }
    const g = e.target.closest('[data-go]');
    if (g) {
      e.preventDefault();
      follow(g.dataset.go);
      return;
    }
    const h = e.target.closest('[data-hash]');
    if (h) { e.preventDefault(); location.hash = h.dataset.hash; return; }
    const p = e.target.closest('[data-page]');
    if (p) { e.preventDefault(); openPage(p.dataset.page); }
  });
  $('#brand').addEventListener('click', () => go('catalogue'));
  document.querySelectorAll('#mtabs button').forEach((b) => b.addEventListener('click', () => {
    // Onglet touché sur une page plein écran : retour à la vue (adresse comprise).
    if (host?.pageOpen) host.closePage();
    setPane(b.dataset.pane);
  }));

  const slider = $('#explode');
  slider.addEventListener('input', () => {
    const avant = S.explode;
    S.explode = slider.value / 100;
    viewer?.setExplode(S.explode, { animate: false });
    // Les fonctions sont prévenues dès que la vue passe d'assemblée à éclatée (ou l'inverse), puis au relâcher.
    if ((avant < 0.02) !== (S.explode < 0.02)) emitViewState();
  });
  slider.addEventListener('change', () => {
    if (S.explode < 0.02 && S.expanded.size) { explodeEverything(false); return; }
    viewer?.frame();
    emitViewState();
  });
  $('#btn-assemble').addEventListener('click', () => explodeEverything(false));
  $('#btn-explode').addEventListener('click', () => setMainExplode(1));
  $('#btn-explode-all').addEventListener('click', () => explodeEverything(true));

  const lb = $('#btn-labels');
  lb.setAttribute('aria-pressed', String(S.labels));
  lb.addEventListener('click', () => {
    S.labels = !S.labels;
    lb.setAttribute('aria-pressed', String(S.labels));
    viewer?.setLabels(S.labels);
    try { localStorage.setItem('pieces3d.labels', S.labels ? '1' : '0'); } catch { /* ignoré */ }
  });
  const eb = $('#btn-edges');
  eb.setAttribute('aria-pressed', String(S.edges));
  eb.addEventListener('click', () => {
    S.edges = !S.edges;
    eb.setAttribute('aria-pressed', String(S.edges));
    viewer?.setEdges(S.edges);
    try { localStorage.setItem('pieces3d.contours', S.edges ? '1' : '0'); } catch { /* ignoré */ }
  });
  const iso = $('#btn-isolate');
  iso.addEventListener('click', () => {
    S.isolate = !S.isolate;
    iso.setAttribute('aria-pressed', String(S.isolate));
    viewer?.setIsolate(S.isolate);
    if (S.isolate && !S.selected) toast('Sélectionnez une pièce : les autres seront estompées.');
  });
  $('#btn-frame').addEventListener('click', () => viewer?.frame());
  // Page d'accueil adaptée à la scène (rotation, panneaux redimensionnés, onglets).
  let relayout;
  new ResizeObserver(() => {
    clearTimeout(relayout);
    relayout = setTimeout(fitHome, 250);
  }).observe($('#stage'));
  $('#btn-page').addEventListener('click', () => { const page = isAsmView() && S.eq.assemblies.get(S.view.id).page; if (page) openPage(page); });

  // Vue en coupe
  $('#btn-section').addEventListener('click', () => setSection({ on: !S.section.on, scope: S.section.on ? S.section.scope : 'all', ...(!S.section.on && planAuto ? { pos: milieuPlan(S.section.axis) } : {}) }));
  document.querySelectorAll('#sectionbar [data-axis]').forEach((b) => b.addEventListener('click', () => setSection({ axis: b.dataset.axis, ...(planAuto && S.section.scope === 'all' ? { pos: milieuPlan(b.dataset.axis) } : {}) })));
  $('#secpos').addEventListener('input', (e) => { planAuto = false; setSection({ pos: e.target.value / 100 }); });
  $('#sec-flip').addEventListener('click', () => setSection({ flip: !S.section.flip }));
  $('#sec-scope').addEventListener('click', () => setSection({ scope: S.section.scope === 'selection' ? 'all' : 'selection' }));
}

/**
 * Avis : reste à l'écran, par-dessus l'accueil, les pages et la scène, jusqu'à « Fermer », Échap ou l'adresse suivante
 * (chargement manqué, adresse introuvable). boutons : [{ texte, fait, principal }]. attente : travail en cours, sans
 * bouton ; reseau : le retour du réseau est annoncé dans l'avis.
 */
let noticeOpener = null;
let noticeNet = false;
function showNotice(texte, boutons = [], { attente = false, reseau = false } = {}) {
  const a = $('#avis');
  if (a.hidden) noticeOpener = document.activeElement;
  noticeNet = reseau;
  a.setAttribute('role', attente ? 'status' : 'alert');
  a.classList.toggle('attente', attente);
  a.innerHTML = `<p>${esc(texte)}</p>${attente ? '' : `<div class="avis-boutons">${boutons.map((b, i) => `<button type="button" class="btn ${b.principal ? 'primary' : ''}" data-avis="${i}">${esc(b.texte)}</button>`).join('')}<button type="button" class="btn" data-avis="fermer">Fermer</button></div>`}`;
  a.hidden = false;
  a.querySelectorAll('[data-avis]').forEach((b) => b.addEventListener('click', () => { hideNotice(); boutons[b.dataset.avis]?.fait(); }));
  document.body.style.setProperty('--avis-h', `${a.offsetHeight + 10}px`); // le message bref se place au-dessus
  a.querySelector('button')?.focus({ preventScroll: true });
}
function hideNotice() {
  const a = $('#avis');
  if (a.hidden) return;
  const focus = a.contains(document.activeElement);
  a.hidden = true;
  noticeNet = false;
  document.body.style.removeProperty('--avis-h');
  if (focus && noticeOpener?.isConnected && noticeOpener !== document.body) noticeOpener.focus?.({ preventScroll: true });
  noticeOpener = null;
}
window.addEventListener('online', () => { if (noticeNet) $('#avis p').textContent = 'Le réseau est revenu. Vous pouvez réessayer.'; });

let toastTimer;
function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}

init();
