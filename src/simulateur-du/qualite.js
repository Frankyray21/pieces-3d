// Niveaux de qualité du rendu, comme dans le simulateur RodBot :
//  - haute : ordinateur, rendu complet (celui d'avant les niveaux, rien de retiré) ; sur un ordinateur modeste
//    (processeur graphique intégré Intel HD/UHD, 4 Go de mémoire ou moins, 2 cœurs), seul le rapport de pixels est
//    plafonné plus bas : le rendu d'un ordinateur n'est jamais allégé sans que l'utilisateur le choisisse ;
//  - moyenne : tablette ;
//  - basse : téléphone, tablette d'entrée de gamme ou rendu logiciel (sans processeur graphique).
// Le niveau vient de ?qualite=haute|moyenne|basse (une visite ; ?qualite=mobile : moyenne, l'ancien réglage des
// tablettes ; ?qualite=auto : la détection de l'appareil, même dans un navigateur piloté et quel que soit le choix
// gardé), sinon du choix gardé sur l'appareil (stockage local du-sim-qualite : auto, haute, moyenne, basse), sinon
// de l'appareil (écran tactile, taille de l'écran, cœurs, mémoire, processeur graphique).
// Le niveau est fixé au chargement : anticrénelage (contexte WebGL), lumières (leur nombre ne change jamais pendant une
// session : aucun programme recompilé en cours de route), ombres, détail du décor et de la machine. Changer de niveau
// dans le menu règle tout de suite le rapport de pixels ; le reste change au prochain chargement.
// En automatique, si l'image met plus de 50 ms pendant 3 s, le rapport de pixels descend à 1, une fois : il ne remonte
// jamais seul (pas d'oscillation). Un navigateur piloté par des essais (webdriver) n'est pas jugé sur son rendu
// logiciel et ne descend pas.

export const NIVEAUX = ['basse', 'moyenne', 'haute'];
export const CLE = 'du-sim-qualite';

/**
 * Réglages par niveau.
 * dpr : plafond du rapport de pixels ; aa : anticrénelage (MSAA) ; mobile : décor allégé (galerie et sol plus
 * grossiers, gaine simple, lampes de galerie allumées près du poste seulement, une seule ombre de projecteur, ombre
 * nette, dents des travailleurs masquées) ; machine : qualité des facettes du modèle (1 : celle de la fiche pièce) ;
 * carteOmbre : taille de la carte d'ombre des projecteurs ; lampesCasque : lampes des casques allumées ;
 * liberer : sommets des maillages fondus libérés de la mémoire JS une fois envoyés au processeur graphique (après une
 * perte du contexte WebGL, la page est alors à recharger) ; ips : images par seconde au plus (0 : sans plafond).
 */
export const REGLAGES = {
  haute: { dpr: 1.75, aa: true, mobile: false, machine: 1, carteOmbre: 1024, lampesCasque: true, liberer: false, ips: 0 },
  moyenne: { dpr: 1.5, aa: true, mobile: true, machine: 0.5, carteOmbre: 1024, lampesCasque: true, liberer: true, ips: 0 },
  basse: { dpr: 1.25, aa: false, mobile: true, machine: 0.5, carteOmbre: 512, lampesCasque: false, liberer: true, ips: 30 },
};

const LENT = 50;           // ms : au-delà, l'image est lente
const DUREE_LENTE = 3000;  // ms d'images lentes avant de baisser le rapport de pixels
const DPR_MODESTE = 1.25;  // plafond du rapport de pixels d'un ordinateur modeste (niveau haut)
const ECHAUFFEMENT = 2500; // ms ignorées au départ (premières images, compilation)
// Processeurs graphiques : logiciels, d'entrée de gamme (mobiles anciens), intégrés modestes (ordinateurs)
const LOGICIEL = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;
const FAIBLE = /Mali-[4T]|Mali-G(31|51|52)\b|Adreno[^0-9]*([2-5]\d\d|60\d|61[0-2])\b|PowerVR|SGX|Vivante|VideoCore|GMA/i;
const MODESTE = /Intel.*\bU?HD Graphics\b/i;

const lireChoix = () => { try { const v = localStorage.getItem(CLE); return v === 'auto' || REGLAGES[v] ? v : 'auto'; } catch (e) { return 'auto'; } };
const garderChoix = (v) => { try { localStorage.setItem(CLE, v); } catch (e) { /* stockage refusé : choix pour cette visite */ } };

/** Chaîne du processeur graphique, lue dans un contexte WebGL jetable, ou ''. */
function processeurGraphique() {
  try {
    const c = document.createElement('canvas'), o = { powerPreference: 'high-performance' };
    const gl = c.getContext('webgl2', o) || c.getContext('webgl', o);
    if (!gl) return '';
    let s = String(gl.getParameter(gl.RENDERER) || '');
    if (!s || /^(WebKit WebGL|Mozilla|Generic Renderer)$/i.test(s)) {
      const e = gl.getExtension('WEBGL_debug_renderer_info');
      if (e) s = String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL) || s);
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return s;
  } catch (e) { return ''; }
}

/** Ce qu'on sait de l'appareil. */
export function infosAppareil() {
  const n = navigator, ua = n.userAgent || '';
  const mm = (q) => { try { return matchMedia(q).matches; } catch (e) { return false; } };
  const touches = n.maxTouchPoints || 0;
  const mobile = /Android|iPhone|iPad|iPod|Mobi/i.test(ua) || (touches > 1 && /Macintosh/.test(ua)) || mm('(pointer: coarse)');
  const cote = Math.min(screen.width || 0, screen.height || 0) || Math.min(innerWidth, innerHeight);
  const gpu = processeurGraphique();
  return {
    coeurs: n.hardwareConcurrency || 0, memoire: n.deviceMemory || 0, touches, mobile, telephone: mobile && cote < 600, cote,
    dpr: devicePixelRatio || 1, gpu, logiciel: LOGICIEL.test(gpu), automatise: !!n.webdriver,
  };
}

/**
 * Niveau qui convient à l'appareil, et pourquoi ; dpr : plafond du rapport de pixels propre à l'appareil, plus bas
 * que celui du niveau (ordinateur modeste), ou absent.
 */
export function niveauAppareil(a) {
  // essais automatisés : le niveau d'origine du simulateur (le rendu logiciel n'est pas celui d'un appareil réel)
  if (a.automatise) return { niveau: a.mobile ? 'moyenne' : 'haute', raison: 'essais automatisés' };
  if (a.logiciel) return { niveau: 'basse', raison: 'rendu logiciel' };
  // ordinateur (ni tactile ni mobile) : toujours le rendu complet ; sur un poste modeste, le rapport de pixels seul
  // est plafonné plus bas (moins de pixels à calculer, rien de retiré de l'image)
  if (!a.mobile) {
    const modeste = (a.memoire && a.memoire <= 4) || (a.coeurs && a.coeurs <= 2) || MODESTE.test(a.gpu) || FAIBLE.test(a.gpu);
    return modeste ? { niveau: 'haute', raison: 'ordinateur modeste', dpr: DPR_MODESTE } : { niveau: 'haute', raison: 'ordinateur' };
  }
  if ((a.memoire && a.memoire <= 2) || (a.coeurs && a.coeurs <= 2)) return { niveau: 'basse', raison: 'peu de mémoire ou de cœurs' };
  if (FAIBLE.test(a.gpu)) return { niveau: 'basse', raison: 'processeur graphique d’entrée de gamme' };
  if (a.telephone) return { niveau: 'basse', raison: 'téléphone' };
  return { niveau: 'moyenne', raison: 'tablette' };
}

/** Réglages d'un niveau ; auto : réglages du niveau détecté, rapport de pixels plafonné pour l'appareil. */
export function reglagesDe(niveau, detecte = null) {
  const R = { ...REGLAGES[niveau] };
  if (detecte?.dpr && detecte.niveau === niveau) R.dpr = Math.min(R.dpr, detecte.dpr);
  return R;
}

function choisirDepart() {
  // hors d'une page (essais sous Node) : le niveau haut, sans détection
  if (typeof window === 'undefined') {
    const detecte = { niveau: 'haute', raison: 'hors navigateur' };
    return { niveau: 'haute', choix: 'auto', force: null, detecte, appareil: {}, R: { ...REGLAGES.haute } };
  }
  const p = new URLSearchParams(location.search).get('qualite');
  const force = p === 'mobile' ? 'moyenne' : REGLAGES[p] ? p : null;
  const appareil = infosAppareil();
  // ?qualite=auto : la détection telle qu'un vrai visiteur l'aurait (sans le niveau fixe des essais automatisés)
  if (p === 'auto') appareil.automatise = false;
  const detecte = niveauAppareil(appareil);
  const choix = p === 'auto' ? 'auto' : lireChoix();
  const niveau = force || (choix === 'auto' ? detecte.niveau : choix);
  const R = reglagesDe(niveau, !force && choix === 'auto' ? detecte : null);
  // sans anticrénelage seulement sur un écran dense (≥ 2 pixels par point), où l'escalier se voit peu
  if (niveau === 'basse') R.aa = appareil.dpr < 2;
  return { niveau, choix, force, detecte, appareil, R };
}

/** Niveau de cette session (fixé au chargement de la page). */
export const QUALITE = choisirDepart();
/** Fichier du foreur et de l'aide. Téléphone et tablette : version allégée (scripts/alleger-travailleur.mjs), 1,4 Mo au lieu
 *  de 6 : la première ouverture se fait souvent sur le réseau cellulaire. Ordinateur : fichier complet, rien de retiré. */
QUALITE.travailleur = QUALITE.R.mobile ? 'modeles/T1_Travailleur_leger.glb' : 'modeles/T1_Travailleur.glb';
/** Niveau habituel de l'appareil (choix gardé ou détection) : ?qualite=, qui ne vaut que pour une visite, n'y change rien. */
export const niveauHabituel = () => (QUALITE.choix === 'auto' ? QUALITE.detecte.niveau : QUALITE.choix);

/**
 * Suivi de la session : rapport de pixels, choix de l'utilisateur, descente automatique.
 * renderer : le rendu ; surDescente(ms) : appelé quand le rapport de pixels baisse seul.
 */
export function creerQualite(renderer, { surDescente = () => {} } = {}) {
  const Q = QUALITE;
  let choix = Q.choix;
  let dprMax = Q.R.dpr;
  const descenteAuto = !Q.force && !Q.appareil.automatise;
  let lent = 0, ema = 0, t0 = performance.now(), descendu = false;
  const appliquerDpr = () => {
    const d = Math.min(devicePixelRatio || 1, dprMax);
    if (renderer.getPixelRatio() !== d) renderer.setPixelRatio(d);
  };
  appliquerDpr();
  return {
    get niveau() { return Q.niveau; },
    get R() { return Q.R; },
    /** Durée de l'image dessinée (ms) quand l'image précédente l'était aussi ; descente automatique. */
    mesurer(ms, now = performance.now()) {
      if (descendu || !descenteAuto || choix !== 'auto' || now - t0 < ECHAUFFEMENT || !(ms > 0) || ms > 1000) return false;
      ema = ema ? ema + (ms - ema) * Math.min(1, ms / 500) : ms;   // moyenne glissante sur une demi-seconde environ
      lent = ema > LENT ? lent + ms : 0;
      if (lent < DUREE_LENTE || renderer.getPixelRatio() <= 1) return false;
      descendu = true; dprMax = 1; appliquerDpr();
      surDescente(Math.round(ema));
      return true;
    },
    /** Choix de l'utilisateur (gardé sur l'appareil) : le rapport de pixels change tout de suite, le reste au prochain chargement. */
    choisir(c) {
      if (c !== 'auto' && !REGLAGES[c]) return;
      choix = c; garderChoix(c);
      const n = c === 'auto' ? Q.detecte.niveau : c;
      dprMax = Math.min(reglagesDe(n, c === 'auto' ? Q.detecte : null).dpr, descendu ? 1 : Infinity);
      appliquerDpr();
    },
    /** Niveau qu'aurait le prochain chargement (sans ?qualite=). */
    prochain: () => (choix === 'auto' ? Q.detecte.niveau : choix),
    etat: () => ({ niveau: Q.niveau, choix, force: Q.force, detecte: Q.detecte, dpr: renderer.getPixelRatio(), descendu, msImage: Math.round(ema), R: Q.R, appareil: Q.appareil }),
  };
}
