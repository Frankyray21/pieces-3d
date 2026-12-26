// Démonstration (formation) : le simulateur prend les commandes de la console ERIS et joue le scénario au complet,
// geste par geste, pendant que l'apprenant regarde (demande de François, 2026-12-04 : « prendre le contrôle pour
// montrer la séquence au complet avec indications sur manette »).
//
// La démonstration ne connaît aucun scénario. Elle exécute, l'un après l'autre, les gestes que la bulle d'aide
// propose (guide.js : prérequis compris), par les commandes mêmes de la console de la page : un clic sur le bouton,
// la touche Mode ou Tram Enable verrouillés comme à la souris (tenus d'un doigt sur un écran tactile), la manette
// poussée là où la bulle met son point orange, avec la course que cette position donne. La machine réagit donc comme
// si l'apprenant faisait les gestes : étapes et fautes du scénario se comptent de la même façon. Une partie où la
// démonstration a joué n'est pas enregistrée dans la progression de l'apprenant (finPartie().joue).
//
// Ce que l'apprenant voit pendant qu'elle joue :
//  - la bulle « Comment faire » de chaque geste, toujours affichée, et son anneau sur la commande (guide.demo) ;
//  - un doigt qui va à la commande ; le bouton qui s'enfonce, son nom affiché en entier par-dessus le doigt ; le
//    pouce de la manette qui part dans le sens voulu et y reste, le nom de la fonction commandée affiché en clair
//    par-dessus, avec la flèche du sens ;
//  - un bandeau « Démonstration » en haut de la page : scénario et étape en cours, « Pause » (tout se fige : la
//    machine, l'aide, le chrono ; la vue reste libre), « Reprendre les commandes ».
// Toute action de l'apprenant sur la console (souris, doigt, clavier) lui rend les commandes : la démonstration
// s'arrête, manettes relâchées, et le scénario continue de là.
//
// « Démonstration complète » : les scénarios du modèle joués à la suite ; quand la machine est déjà dans l'état de
// départ du scénario suivant, la page l'y laisse (lancer(id, { suite: true })) et la séquence se suit sans coupure.
import './demonstration.css';
import { t, en } from './i18n.js';
import { TENIR } from './feu.js';

const LIRE = 2.4;        // s : la bulle est lue avant le geste, au moins ce temps
const MOTS_S = 4;        // mots lus par seconde : une bulle plus longue reste d'autant plus longtemps
const SUITE = 0.6;       // s : entre deux gestes qui s'enchaînent sur la même commande
const REACTION = 0.9;    // s : arrêt d'urgence noté au temps de réaction
const APPUI = 0.34;      // s : appui montré sur un bouton
const COUP = { on: 0.3, off: 0.55 };   // petits coups brefs sur une manette
// Fonctions de manette qui règlent une valeur de l'écran ERIS sans rien faire bouger (Hole Configuration, p. 137)
const REGLAGES = new Set(['increase', 'decrease', 'scroll-left', 'scroll-right']);
const POUSSEE_MODE = 0.45;             // s : manette gauche poussée pour changer de mode
const ENTRE_SCENARIOS = 4.5;           // s : entre deux scénarios d'une démonstration complète
const TENIR_ESTOP = 1;                 // s : arrêt d'urgence tenu pour le relâcher (console.js, TENIR_ESTOP)
const ABSENT = 4;                      // s : commande d'une suite d'appuis qui ne paraît pas (la page a changé)
// Geste qui ne change plus rien : la démonstration rend les commandes plutôt que d'insister sans fin.
//   axe       s, manette tenue sur le même geste ;
//   immobile  s, manette tenue sans que la machine bouge (verrouillage, butée) ;
//   retours   fois où le même geste revient dans une même étape (la consigne alterne sans avancer) ;
//   bouton    s sans effet après un appui, puis nouvel essai ; essais : nombre d'essais.
const PATIENCE = { axe: 240, immobile: 12, retours: 60, bouton: 2.2, essais: 3 };
// Course d'une manette d'après la position du doigt, comme console.js : zone morte de 35 %, course pleine à 95 %.
const course = (d) => 0.12 + 0.88 * Math.min(1, Math.max(0, (Math.abs(d) - 0.35) / 0.6));
// Touches de la console (console.js) : les presser rend les commandes à l'apprenant.
const TOUCHES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'KeyF', 'KeyP', 'Space',
  'Digit0', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9']);
const e = (fr, an) => ({ fr, en: an });
/** Délai (s) avant le geste g : le temps de lire les mots de sa bulle. Arrêt d'urgence noté : le temps de réaction. */
export function delaiGeste(g, mots = 0) {
  if (g.k === 'relacher') return 0;
  if (g.k === 'estop' && g.on && g.discret) return REACTION;
  return Math.max(LIRE, mots / MOTS_S);
}
// Pictogrammes dessinés (« pause » manque à bien des polices)
const ICONE = {
  pause: '<svg class="dm-ic" viewBox="0 0 10 10" aria-hidden="true"><rect x="1" width="3" height="10"/><rect x="6" width="3" height="10"/></svg>',
  jouer: '<svg class="dm-ic" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 0l8 5-8 5z"/></svg>',
  stop: '<svg class="dm-ic" viewBox="0 0 10 10" aria-hidden="true"><rect x="1" y="1" width="8" height="8"/></svg>',
};

/**
 * opts :
 *   eris, guide           console ERIS et bulle d'aide de la page ;
 *   partie(), def()       partie et scénario en cours ;
 *   scenarios()           scénarios du modèle, dans l'ordre : [{ id, titre }] ;
 *   lancer(id, { suite, reprise }) lance un scénario ; suite : la machine reste où elle est si son état convient au
 *                         départ ; reprise : le même qu'en cours, avec ce qu'il a tiré au hasard (alarme) ;
 *   figer(on)             suspend ou reprend la simulation (pause de la démonstration) ;
 *   pret()                vrai quand l'opérateur est à la télécommande ; sinon 'marche' (l'apprenant marche dans la
 *                         galerie) ou 'retour' (il y revient à pied) : la démonstration attend, manettes relâchées ;
 *   preparer()            avant de commencer : l'opérateur quitte la marche et revient à la télécommande ;
 *   menu()                ouvre le menu des scénarios ;
 *   son(nom), toast(texte, ton), apresAction()   comme la console de la page ;
 *   actions               gestes hors console (repère d'inspection, bouton du panneau de la mission) : { insp(g), ui(g) }
 *                         → la suite d'appuis qui fait le geste, { id, fenetre, etapes: [{ el(), lire, faire(el) }], fin() } :
 *                         le doigt va à el(), y attend lire secondes (le temps de lire la bulle ou la fiche ; par défaut, celui
 *                         de la bulle au premier appui, 2,4 s ensuite), puis appuie (faire, sinon un clic) ;
 *                         fenetre : id de la fenêtre que la suite ouvre elle-même (elle ne met pas la démonstration en
 *                         attente) ; fin() : appelée la suite faite ; id : la même suite qui revient sans effet arrête la
 *                         démonstration. Sans action fournie (ou suite nulle), l'apprenant fait le geste ;
 *                         ext(geste) : actionneur du système extincteur, 'couvercle' ou 'actionner' (feu.js) ;
 *   attendre(g)           vrai tant que le geste g ne doit pas encore être fait (arrêt d'urgence : personne dans la zone) ;
 *   bouge()               la machine a bougé au dernier pas de la simulation (manette tenue sans effet : on rend la main) ;
 *   surEtat()             la démonstration commence, s'arrête ou change (boutons de la page à rafraîchir) ;
 *   avancer(sec)          fait avancer la simulation de sec secondes d'un coup, sans attendre l'affichage : sert à
 *                         « Reprendre à cette étape » (sortie sûre de l'apprenant bloqué, voir reprendre()).
 * La page appelle pas(dt) à chaque pas de la simulation (avant le pilote), image(now) à chaque image, oublier() quand
 * elle lance un scénario et finPartie(p) quand un scénario finit.
 */
export function creerDemonstration({ eris, guide, partie, def, scenarios = () => [], lancer = () => {}, figer = () => {}, pret = () => true,
  preparer = () => {}, menu = () => {}, son = () => {}, toast = () => {}, apresAction = () => {}, actions = {}, attendre = () => false,
  bouge = null, surEtat = () => {}, avancer = null }) {
  const s = eris.s;
  const q = (sel) => document.querySelector(sel);
  const pad = (side) => q(`#console .ce-pad[data-side="${side}"]`);
  const boutonEl = (side, pos) => q(`#console .ce-b[data-side="${side}"][data-pos="${pos}"]`);

  let etat = 'arret';       // 'arret' | 'joue' | 'transition' (entre deux scénarios d'une démonstration complète)
  let pauseU = false;       // mise en pause par l'apprenant
  let fenetre = false;      // une fenêtre est ouverte (menu, aide…) : la démonstration attend
  let gele = false;         // simulation figée par la démonstration (figer)
  let joue = false;         // elle a fait au moins un geste dans la partie en cours
  let cour = null;          // geste en cours : { cle, g, etape, t, attente, fait, tFait, essais, attendApprenant }
  const tenu = { L: null, R: null };   // manette tenue : { x, y, lent, mode, dx, dy (doigt), ax, ay (course), t }
  let tientMode = false, tientTram = false;   // écran tactile : commande tenue d'un doigt par la démonstration
  let suite = null;         // démonstration complète : { ids, i }
  let transition = null;    // { id, reste (s) } : scénario suivant d'une démonstration complète
  let lancement = false;    // la démonstration lance elle-même le scénario suivant
  let attendOp = '';        // personne à la télécommande : 'marche' (l'apprenant marche) ou 'retour' (il y revient)
  let gen = 0;              // change quand tout est relâché : un geste en cours d'exécution s'arrête là
  let cible = null;         // où va le doigt : { el } ou { side, x, y, lent }
  let appuiFin = 0;         // le doigt reste enfoncé jusqu'à cet instant (ms)
  let doigtTenu = false;    // le doigt tient une commande enfoncée (arrêt d'urgence qu'on relâche)
  let cleEtape = '';        // étape du scénario en cours, et combien de fois chaque geste y est revenu
  const retours = new Map();
  let tPrec = performance.now();

  // Écran tactile ou souris, comme la bulle (guide.js) : au doigt, la touche Mode et Tram Enable se tiennent ; à la
  // souris, un clic les verrouille (console.js).
  let tactile = !!window.matchMedia?.('(pointer: coarse)').matches;
  window.addEventListener('pointerdown', (ev) => {
    if (ev.isTrusted && ev.pointerType) tactile = ev.pointerType === 'touch' || ev.pointerType === 'pen';
  }, { capture: true, passive: true });

  // ---------------------------------------------------------------- bandeau, doigts, bouton du panneau de la mission
  const barre = document.createElement('div');
  barre.id = 'demo-barre';
  barre.hidden = true;
  barre.innerHTML = '<b class="dm-titre"><i aria-hidden="true"></i><span></span></b><span class="dm-texte" role="status" aria-live="polite"></span>'
    + '<button type="button" class="btn petit dm-pause"></button><button type="button" class="btn petit dm-main"></button>';
  (q('#app') || document.body).prepend(barre);
  const mkDoigt = (cls) => { const d = document.createElement('div'); d.className = cls; d.hidden = true; document.body.appendChild(d); return d; };
  const doigt = mkDoigt('dm-doigt'), doigt2 = mkDoigt('dm-doigt dm-second');
  // nom de la fonction commandée par une manette tenue, par-dessus le doigt (deux au plus par manette : diagonale)
  const noms = { L: [mkDoigt('dm-nom'), mkDoigt('dm-nom')], R: [mkDoigt('dm-nom'), mkDoigt('dm-nom')] };
  const FLECHE = { u: '↑', d: '↓', l: '←', r: '→' };
  // nom du bouton sous chaque doigt (le doigt couvre son libellé) : repris tel qu'il est écrit sur le bouton
  const nomsB = [mkDoigt('dm-nom'), mkDoigt('dm-nom')];
  const bMission = document.createElement('button');
  bMission.type = 'button'; bMission.id = 'm-demo'; bMission.className = 'btn petit';
  q('#m-stop')?.before(bMission);
  bMission.addEventListener('click', () => demarrer());
  // Sortie sûre quand l'apprenant est bloqué : le scénario repart du début et la démonstration le rejoue, en accéléré
  // et sans rien montrer, jusqu'au début de l'étape où il en était ; elle lui rend alors les commandes, la machine
  // dans l'état voulu pour cette étape. Comme pour la démonstration, la partie ne compte pas dans la progression.
  const bReprise = document.createElement('button');
  bReprise.type = 'button'; bReprise.id = 'm-reprise'; bReprise.className = 'btn petit';
  q('#m-stop')?.before(bReprise);
  bReprise.addEventListener('click', () => reprendre());
  barre.querySelector('.dm-pause').addEventListener('click', () => { pauseU = !pauseU; majGel(); majBarre(true); surEtat(); });
  barre.querySelector('.dm-main').addEventListener('click', () => {
    if (etat === 'transition') { arreter('autre'); menu(); } else arreter('main');
  });

  const titreDe = (id) => { const x = scenarios().find((y) => y.id === id); return x ? t(x.titre) : ''; };
  const h = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Texte du bandeau en deux parts : l'essentiel, toujours affiché, et le détail (.dm-long), retiré sur téléphone où
  // l'étape en cours se lit déjà dans le panneau de la mission et dans la bulle.
  const part = (court, long = '', avant = '') => `${avant ? `<span class="dm-long">${h(avant)}</span>` : ''}${h(court)}${long ? `<span class="dm-long">${h(long)}</span>` : ''}`;
  let dernierTexte = '';
  /** Bouton « Démonstration » du panneau de la mission : offert tant qu'un scénario est en cours sans démonstration. */
  function majVisibleMission() {
    const P = partie(), cache = etat !== 'arret' || !P || P.fini || !def();
    if (bMission.hidden !== cache) bMission.hidden = cache;
    const cacheR = cache || !avancer || enReprise || !(P.etape >= 1);
    if (bReprise.hidden !== cacheR) bReprise.hidden = cacheR;
  }
  function majBarre(force = false) {
    const P = partie(), D = def();
    if (force) majVeille(); // la démonstration commence, s'arrête, se met en pause ou en repart
    majVisibleMission();
    if (etat === 'arret') { barre.hidden = true; return; }
    const ids = suite?.ids || [];
    const rang = suite ? `${t(e('Scénario', 'Scenario'))} ${suite.i + 1}/${ids.length} · ` : '';
    let texte = '';
    if (etat === 'transition') {
      const n = ids.indexOf(transition.id) + 1;
      texte = part(`${t(e('Suite', 'Next'))} : ${n}. ${titreDe(transition.id)}`, '', `✔ ${D ? t(D.titre) : ''} · `);
    } else if (pauseU) texte = part(t(e('En pause', 'Paused')), t(e(' : la machine et le chrono sont figés. La vue reste libre.', ': the rig and the clock are frozen. The view stays free.')));
    else if (fenetre) texte = part(t(e('En attente', 'Waiting')), t(e(' : fermer la fenêtre pour continuer.', ': close the window to go on.')));
    else if (attendOp === 'marche') texte = part(t(e('En attente de votre retour', 'Waiting for you')), t(e(' : vous marchez dans la galerie. La démonstration reprend quand vous revenez à la télécommande.', ': you are walking in the drift. The demonstration resumes when you are back at the remote.')));
    else if (attendOp) texte = part(t(e('L’opérateur revient à la télécommande.', 'The operator is walking back to the remote.')));
    else if (cour?.attendApprenant) texte = part(t(e('À vous pour ce geste', 'Your turn for this one')), t(e(' : la démonstration reprend ensuite.', ': the demonstration then goes on.')));
    else if (D && P && !P.fini && D.etapes[P.etape]) texte = part(`${rang}${t(e('Étape', 'Step'))} ${P.etape + 1}/${D.etapes.length}`, ` · ${t(D.etapes[P.etape].t)}`);
    const cle = `${etat}|${texte}|${pauseU}|${en()}`;
    if (!force && cle === dernierTexte && !barre.hidden) return;
    dernierTexte = cle;
    const court = h(t(e('Démonstration', 'Demonstration')));
    barre.querySelector('.dm-titre span').innerHTML = suite ? `<span class="dm-t-long">${h(t(e('Démonstration complète', 'Full demonstration')))}</span><span class="dm-t-court">${court}</span>` : court;
    barre.querySelector('.dm-texte').innerHTML = texte;
    const bp = barre.querySelector('.dm-pause'), bm = barre.querySelector('.dm-main');
    bp.innerHTML = pauseU ? `${ICONE.jouer}${t(e('Continuer', 'Resume'))}` : `${ICONE.pause}${t(e('Pause', 'Pause'))}`;
    bp.setAttribute('aria-pressed', String(pauseU));
    if (etat === 'transition') {
      bm.innerHTML = `${ICONE.stop}${t(e('Arrêter', 'Stop'))}`;
      bm.title = t(e('Arrêter la démonstration et revenir au menu des scénarios', 'Stop the demonstration and go back to the scenario menu'));
    } else {
      bm.innerHTML = `✋ <span class="dm-long">${h(t(e('Reprendre les commandes', 'Take the controls')))}</span><span class="dm-court">${h(t(e('Reprendre', 'Take over')))}</span>`;
      bm.title = t(e('Arrêter la démonstration et continuer le scénario vous-même (toucher une commande de la console fait de même)', 'Stop the demonstration and carry on with the scenario yourself (touching a console control does the same)'));
      bm.setAttribute('aria-label', t(e('Reprendre les commandes', 'Take the controls')));
    }
    if (etat === 'transition') bm.removeAttribute('aria-label');
    barre.classList.toggle('pause', pauseU || fenetre);
    barre.hidden = false;
  }
  function majBoutonMission() {
    bMission.textContent = `▶ ${t(e('Démonstration', 'Demonstration'))}`;
    bMission.title = t(e('Le simulateur prend les commandes et montre la suite du scénario, geste par geste', 'The simulator takes the controls and shows the rest of the scenario, one action at a time'));
    bReprise.textContent = `⟲ ${t(e('Reprendre à cette étape', 'Restart from this step'))}`;
    bReprise.title = t(e('Bloqué ? Le scénario repart, la machine remise telle qu’elle doit être au début de l’étape en cours ; à vous les commandes (partie non enregistrée)',
      'Stuck? The scenario restarts with the rig set as it should be at the start of the current step; you have the controls (not saved in your progress)'));
  }
  majBoutonMission();

  const centre = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const visible = (el) => { if (!el || el.hidden) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  /** Où le doigt appuie sur la manette pour le sens (x, y), en fractions du rayon (dx vers la droite, dy vers le bas) :
   *  le point orange de la bulle (guide.js), plus près du centre pour un geste lent. */
  function pointPad(side, x, y, lent) {
    const P = pad(side);
    if (P && guide.pointManette) {
      const r = P.getBoundingClientRect(), rr = Math.min(r.width, r.height) / 2;
      if (rr > 4) { const c = guide.pointManette(side, x, y, lent); return { dx: (c.px - c.cx) / rr, dy: (c.py - c.cy) / rr }; }
    }
    const n = Math.sqrt((x ? 1 : 0) + (y ? 1 : 0)) || 1, k = (lent ? 0.5 : 0.85) / n;
    return { dx: Math.sign(x) * k, dy: -Math.sign(y) * k };
  }
  const viserEl = (el) => { cible = el ? { el } : null; };
  const viserPad = (side, x, y, lent) => { cible = { side, x, y, lent }; };
  /** Les doigts suivent leur commande à chaque image (la page peut changer de taille, la console se déplier). */
  const libelleBouton = (el) => (el?.matches?.('.ce-b, .ce-power, .ce-estop, .ce-feu') ? el.textContent.replace(/\u200b/g, '').replace(/\s+/g, ' ').trim() : '');
  /** Où le doigt se pose sur un bouton nommé : sous le milieu, pour dépasser du nom affiché par-dessus. */
  const sousLibelle = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2 + Math.min(16, r.height * 0.36)]; };
  /** Où le doigt se pose sur une commande de la page (bouton du panneau, choix d'une fenêtre) : vers le bout droit
   *  d'un bouton large, pour laisser lire son texte ; au milieu d'un petit repère. */
  const surPage = (el) => { const r = el.getBoundingClientRect(); return r.width > 90 ? [r.right - Math.min(26, r.width * 0.16), r.top + r.height * 0.68] : [r.left + r.width / 2, r.top + r.height / 2]; };
  /** Hauteur que les boutons collés au bas du panneau de la mission couvrent (0 : autre panneau, ou replié). */
  const pied = (p) => { const x = p.querySelector('.m-pied'); return x && getComputedStyle(x).position === 'sticky' ? x.offsetHeight : 0; };
  /** Fait défiler le panneau qui contient el (lui seul, pas la page) pour le montrer en entier. */
  function amener(el) {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const st = getComputedStyle(p);
      if (!/auto|scroll/.test(st.overflowY)) continue;
      const f = p.getBoundingClientRect(), r = el.getBoundingClientRect(), tete = p.querySelector(':scope > .m-tete')?.offsetHeight || 0, m = 6, bas = f.bottom - pied(p) - m;
      if (r.top < f.top + tete + m) p.scrollTop -= f.top + tete + m - r.top;
      else if (r.bottom > bas) p.scrollTop += Math.min(r.bottom - bas, r.top - (f.top + tete + m));
      return;
    }
  }
  /** el est-il à l'écran, sans être rogné par un panneau qui défile ? */
  function aLecran(el) {
    if (!visible(el)) return false;
    const r = el.getBoundingClientRect();
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (!/auto|scroll/.test(getComputedStyle(p).overflowY)) continue;
      const f = p.getBoundingClientRect();
      if (Math.min(r.bottom, f.bottom - pied(p)) - Math.max(r.top, f.top) < r.height * 0.6) return false;
    }
    return true;
  }
  /** Nom du bouton, en entier, sur le bouton et par-dessus le doigt. */
  function nommerBouton(n, el) {
    const texte = el && visible(el) ? libelleBouton(el) : '';
    if (!texte) { n.hidden = true; return; }
    if (n.textContent !== texte) n.textContent = texte;
    const r = el.getBoundingClientRect();
    n.style.maxWidth = `${Math.max(96, Math.round(r.width + 24))}px`;
    n.hidden = false;
    const w = n.offsetWidth, hh = n.offsetHeight;
    const x = Math.min(window.innerWidth - w - 4, Math.max(4, r.left + r.width / 2 - w / 2));
    const y = Math.min(window.innerHeight - hh - 4, Math.max(4, r.top + r.height / 2 - hh / 2 - (r.height > 60 ? 0 : 2)));
    n.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
  function placerDoigts(now) {
    const poser = (d, p, appui) => {
      if (!p) { d.hidden = true; return; }
      d.hidden = false;
      d.style.transform = `translate(${(p[0] - 17).toFixed(1)}px, ${(p[1] - 17).toFixed(1)}px) scale(${appui ? 0.72 : 1})`;
    };
    let p = null, elB = null;
    if (etat === 'joue' && cible?.el) {
      if (visible(cible.el)) { elB = libelleBouton(cible.el) ? cible.el : null; p = elB ? sousLibelle(elB) : cible.el.closest('#console') ? centre(cible.el) : surPage(cible.el); }
    } else if (etat === 'joue' && cible) {
      const P = pad(cible.side);
      if (visible(P)) {
        const r = P.getBoundingClientRect(), T = tenu[cible.side];
        const k = T && T.x === cible.x && T.y === cible.y ? T : pointPad(cible.side, cible.x, cible.y, cible.lent);
        p = [r.left + r.width / 2 + k.dx * (r.width / 2), r.top + r.height / 2 + k.dy * (r.height / 2)];
      }
    }
    poser(doigt, p, now < appuiFin || doigtTenu);
    nommerBouton(nomsB[0], elB);
    // écran tactile : un second doigt reste sur la commande tenue (touche Mode, Tram Enable)
    let el2 = etat !== 'joue' ? null : tientTram && s.tramEnable ? boutonEl('L', 'B') : tientMode && s.modeKey ? boutonEl('L', 'C') : null;
    if (el2 && (!visible(el2) || el2 === elB)) el2 = null;
    poser(doigt2, el2 ? sousLibelle(el2) : null, true);
    nommerBouton(nomsB[1], el2);
    placerNoms();
  }
  /** Nom de chaque fonction commandée par une manette tenue : sur son libellé au bord de la manette, par-dessus le
   *  point orange et le doigt qui le couvrent, avec la flèche du sens. */
  function placerNoms() {
    for (const side of ['L', 'R']) {
      const T = etat === 'joue' ? tenu[side] : null, P = pad(side);
      const sens = T && visible(P) ? [T.y > 0 && 'u', T.y < 0 && 'd', T.x < 0 && 'l', T.x > 0 && 'r'].filter(Boolean) : [];
      noms[side].forEach((n, i) => {
        const lib = sens[i] ? P.querySelector(`.ce-${sens[i]}`) : null;
        const texte = lib ? lib.textContent.replace(/\u200b/g, '').trim() : '';
        if (!texte) { n.hidden = true; return; }
        const tx = `${FLECHE[sens[i]]} ${texte}`;
        if (n.textContent !== tx) n.textContent = tx;
        n.hidden = false;
        const r = lib.getBoundingClientRect(), w = n.offsetWidth, h = n.offsetHeight;
        const x = Math.min(window.innerWidth - w - 4, Math.max(4, r.left + r.width / 2 - w / 2));
        const y = Math.min(window.innerHeight - h - 4, Math.max(4, r.top + r.height / 2 - h / 2));
        n.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      });
    }
  }
  function cacherDoigts() { for (const d of [doigt, doigt2, ...nomsB, ...noms.L, ...noms.R]) d.hidden = true; }
  /** Appui montré sur une commande (bouton, interrupteur, arrêt d'urgence). */
  function enfoncer(el) {
    if (!el) return;
    el.classList.add('dm-appui');
    appuiFin = performance.now() + APPUI * 1000;
    setTimeout(() => el.classList.remove('dm-appui'), APPUI * 1000);
  }

  /** Arrêt d'urgence tenu par le doigt pour le relâcher (l'anneau s'éclaircit, comme sous le doigt de l'apprenant). */
  function tenirEstop(on) {
    if (doigtTenu === on) return;
    doigtTenu = on;
    const el = q('#ce-estop');
    el?.classList.toggle('tourne', on);
    el?.classList.toggle('dm-appui', on);
  }
  /** Actionneur du système extincteur tenu par le doigt : sa barre se remplit comme sous le doigt de l'apprenant. */
  function tenirActionneur(on) { for (const c of ['tenu', 'dm-appui']) q('#ce-feu')?.classList.toggle(c, on); }

  // ---------------------------------------------------------------- commandes tenues
  /** Clic de souris sur une commande qui se verrouille (touche Mode, Tram Enable : console.js). */
  const clicSouris = (el) => el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse', pointerId: 1, isPrimary: true, button: 0 }));
  function toucheMode(on) {
    if (!!s.modeKey === on) return;
    const el = boutonEl('L', 'C');
    if (tactile || !el) { eris.modeKey(on); tientMode = on; son('clic'); apresAction(); } else clicSouris(el);
    if (!on) tientMode = false;
  }
  function tramEnable(on) {
    if (!!s.tramEnable === on) return;
    const el = boutonEl('L', 'B');
    if (tactile || !el || eris.fonctionBouton('L', 'B') !== 'tram-enable') { eris.tramEnable(on); tientTram = on && !!s.tramEnable; son('clic'); apresAction(); } else clicSouris(el);
    if (!on) tientTram = false;
  }
  /** Pouce de la manette et nom de la fonction en surbrillance, d'après ce que la démonstration tient. */
  function dessinerPad(side) {
    const p = pad(side);
    if (!p) return;
    const T = tenu[side];
    const pouce = p.querySelector('.ce-pouce');
    if (pouce) pouce.style.transform = T ? `translate(${(T.dx * 34).toFixed(1)}%, ${(T.dy * 34).toFixed(1)}%)` : '';
    p.classList.toggle('dm-tenu', !!T);
  }
  /** Manette poussée et tenue dans le sens (x, y). mode : poussée de changement de mode (touche Mode tenue). */
  function pousser(side, x, y, lent = false, mode = false) {
    const T = tenu[side], meme = !!T && T.x === x && T.y === y;
    // la console a pu recentrer la manette d'elle-même (changement de mode, arrêt) : on la repousse
    const change = !meme || s[side].x !== x || s[side].y !== y;
    const p = meme && T.lent === lent ? T : pointPad(side, x, y, lent);
    tenu[side] = { x, y, lent, mode, dx: p.dx, dy: p.dy, ax: x ? course(p.dx) : 1, ay: y ? course(p.dy) : 1, t: meme ? T.t : 0 };
    joue = true;
    dessinerPad(side);
    viserPad(side, x, y, lent);
    if (change) { eris.stick(side, x, y); apresAction(); }
  }
  function relacher(side) {
    if (!tenu[side]) return;
    tenu[side] = null;
    dessinerPad(side);
    if (s[side].x || s[side].y) { eris.stick(side, 0, 0); apresAction(); }
  }
  /** Tout est relâché : manettes au centre, commandes tenues d'un doigt (écran tactile) lâchées. La console garde son
   *  état (mode, couche, commandes verrouillées d'un clic). */
  function lacher() {
    gen++;
    if (cour?.g.k === 'ext') tenirActionneur(false);
    cour = null; cible = null;
    tenirEstop(false);
    relacher('L'); relacher('R');
    if (tientMode) { tientMode = false; if (s.modeKey) { eris.modeKey(false); apresAction(); } }
    if (tientTram) { tientTram = false; if (s.tramEnable) { eris.tramEnable(false); apresAction(); } }
  }

  // ---------------------------------------------------------------- gestes
  const deplacement = (ids) => ids.every((i) => i.startsWith('tram-') || i.startsWith('steering-'));
  /** Le geste g prolonge-t-il celui que la démonstration tient déjà sur la même manette ? (conduite : la direction
   *  change sans cesse ; même fonction dont seule la vitesse change) */
  function prolonge(g, avant, memeEtape) {
    if (!memeEtape || g.k !== 'axe' || avant?.k !== 'axe' || avant.side !== g.side || !tenu[g.side]) return false;
    return g.ids.some((i) => avant.ids.includes(i)) || (deplacement(g.ids) && deplacement(avant.ids));
  }
  /** Délai avant d'agir : le temps de lire la bulle, sauf quand le geste prolonge le précédent. */
  function delai(g, enSuite) {
    // « Reprendre à cette étape » : rejoué en accéléré, personne ne lit
    return enSuite ? 0 : delaiGeste(g, enReprise ? 0 : guide.mots(g));
  }
  function nouveau(g, cle, etape) {
    const avant = cour?.g || null, enSuite = !!g && prolonge(g, avant, cour?.etape === etape);
    tenirEstop(false);
    if (avant?.k === 'ext') tenirActionneur(false);
    if (!g) { relacher('L'); relacher('R'); cour = null; cible = null; return; }
    // le même geste revient sans cesse dans la même étape : la consigne alterne sans que le scénario avance
    const ce = `${def()?.id}:${etape}`;
    if (ce !== cleEtape) { cleEtape = ce; retours.clear(); }
    const n = (retours.get(cle) || 0) + 1;
    retours.set(cle, n);
    if (n > PATIENCE.retours) { arreter('bloque'); return; }
    // Arrêt d'urgence noté au temps de réaction : les mains restent où elles sont jusqu'au bouton, qui arrête tout.
    const reflexe = g.k === 'estop' && g.on && g.discret;
    // Manette tenue qui ne sert pas au nouveau geste : relâchée tout de suite (une poussée de changement de mode
    // garde la gauche le temps de la poussée).
    const garde = enSuite ? g.side : g.k === 'tp' ? 'R' : (g.k === 'mode' || g.k === 'modeOff') && tenu.L?.mode ? 'L' : null;
    if (!reflexe) for (const side of ['L', 'R']) if (side !== garde) relacher(side);
    cour = { cle, g, etape, t: 0, attente: delai(g, enSuite), fait: false, tFait: 0, essais: 0, attendApprenant: false, immobile: 0, tenuDepuis: -1, suite: null, derniere: null, repos: 0 };
    guide.maj();   // la bulle du nouveau geste, tout de suite
  }
  /** Commande actionnée sans effet (verrouillage, bouton sans état) : on réessaie, puis on rend les commandes. */
  function insister(c) {
    if (c.t - c.tFait < PATIENCE.bouton) return;
    if (++c.essais >= PATIENCE.essais) { arreter('bloque'); return; }
    c.fait = false; c.t = Math.max(0, c.attente - 0.7);
  }
  /** Un appui : le doigt y va, puis la commande est actionnée une fois le délai de lecture passé. */
  function appuyer(c, el, action) {
    if (c.fait) { insister(c); return; }
    viserEl(el);
    if (c.t < c.attente) return;
    enfoncer(el);
    c.fait = true; c.tFait = c.t; joue = true;
    action(el);
  }
  /** Poussée de la manette gauche en cours pour changer de mode : tenue un instant, puis relâchée. */
  function pousseeMode(c) {
    if (!tenu.L) return false;
    if (tenu.L.t >= POUSSEE_MODE) { relacher('L'); c.t = 0; c.attente = SUITE; c.fait = false; viserEl(boutonEl('L', 'C')); }
    return true;
  }
  function executer(c, dt) {
    const g = c.g, mur = c.t >= c.attente, g0 = gen;
    switch (g.k) {
      case 'power': appuyer(c, q('#ce-power'), (el) => el.click()); break;
      case 'estop': {
        const el = q('#ce-estop');
        if (g.attendre) { viserEl(el); break; }   // zone pas encore dégagée : le bouton reste enfoncé
        if (g.on) {
          appuyer(c, el, () => {
            // enfoncé aussitôt (console.js : un clic sans pointeur l'enfonce, comme la touche Entrée sur le bouton)
            if (!s.estop) { el?.click(); if (!s.estop) { eris.estop(true); son('estop'); apresAction(); } }
            // l'arrêt d'urgence a tout arrêté : les manettes sont relâchées
            if (gen === g0 && s.estop) { relacher('L'); relacher('R'); }
          });
          break;
        }
        // relâcher : le bouton se tient 1 s (console.js), comme on le tourne ou on le tire sur la machine (p. 46)
        viserEl(el);
        if (c.fait) { insister(c); break; }
        if (!mur) break;
        if (c.tenuDepuis < 0) { c.tenuDepuis = c.t; tenirEstop(true); joue = true; break; }
        if (c.t - c.tenuDepuis < TENIR_ESTOP) break;
        tenirEstop(false);
        c.fait = true; c.tFait = c.t; c.tenuDepuis = -1;
        if (s.estop) { eris.estop(false); son('clic'); apresAction(); }
        break;
      }
      case 'ext': {
        // actionneur du système extincteur (feu-actionneur.js) : le couvercle, puis l'interrupteur tenu 5 s (p. 54)
        const el = q('#ce-feu');
        if (!g.tenir) { appuyer(c, el, () => actions.ext?.('couvercle')); break; }
        viserEl(el);
        if (c.fait) { insister(c); break; }
        if (!mur) break;
        if (c.tenuDepuis < 0) { c.tenuDepuis = c.t; tenirActionneur(true); joue = true; break; }
        if (c.t - c.tenuDepuis < TENIR) break;
        tenirActionneur(false);
        c.fait = true; c.tFait = c.t; c.tenuDepuis = -1;
        actions.ext?.('actionner');
        break;
      }
      case 'modeOff':
        if (pousseeMode(c)) break;
        appuyer(c, boutonEl('L', 'C'), () => toucheMode(false));
        break;
      case 'mode':
        // touche Mode tenue, puis une poussée de la manette gauche par mode à franchir (p. 124) ; la bulle suit
        if (!s.modeKey) { appuyer(c, boutonEl('L', 'C'), () => toucheMode(true)); break; }
        if (pousseeMode(c)) break;
        if (c.fait) { insister(c); break; }
        viserPad('L', g.dir, 0, false);
        if (mur) { c.fait = true; c.tFait = c.t; pousser('L', g.dir, 0, false, true); }
        break;
      case 'btn':
        // Tram Enable se tient (p. 138) : verrouillé d'un clic à la souris, tenu d'un doigt sur un écran tactile,
        // jusqu'au geste qui le relâche
        appuyer(c, boutonEl(g.side, g.pos), (el) => {
          if (g.id === 'tram-enable') tramEnable(g.on !== false);
          else if (el && !el.disabled && eris.fonctionBouton(g.side, g.pos) === g.id) el.click();
          else { eris.bouton(g.side, g.id); son('clic'); apresAction(); }
        });
        break;
      case 'axe':
        if (!mur) { viserPad(g.side, g.x, g.y, g.lent); break; }
        if (c.t > PATIENCE.axe) { arreter('bloque'); break; }
        // manette tenue sans que rien ne bouge (verrouillage, butée, machine à l'arrêt) : on rend les commandes
        if (bouge && !g.bref && tenu[g.side]) {
          c.immobile = bouge() ? 0 : c.immobile + dt;
          if (c.immobile > PATIENCE.immobile) { arreter('bloque'); break; }
        }
        if (g.bref) {
          // petits coups : poussée courte, retour au centre, et ainsi de suite tant que le geste est demandé
          const k = (c.t - c.attente) % (COUP.on + COUP.off);
          if (k < COUP.on) {
            // coups qui ne font plus rien bouger (butée, verrouillage) : on rend les commandes. Seul le temps de poussée
            // compte ; les réglages de l'écran (Hole Configuration) ne font pas bouger la machine.
            if (bouge && !g.ids?.some((i) => REGLAGES.has(i))) {
              c.immobile = bouge() ? 0 : c.immobile + dt;
              if (c.immobile > PATIENCE.immobile) { arreter('bloque'); break; }
            }
            pousser(g.side, g.x, g.y, g.lent);
          } else { relacher(g.side); if (gen === g0) viserPad(g.side, g.x, g.y, g.lent); }
        } else pousser(g.side, g.x, g.y, g.lent);
        break;
      case 'tp':
        // manette droite tenue, puis le bouton pendant ce temps (Drill Lock, p. 144)
        if (!mur) { viserPad('R', g.x, g.y, false); break; }
        pousser('R', g.x, g.y);
        if (gen !== g0) break;
        if (c.fait) insister(c);
        else if (c.t >= c.attente + 0.9) {
          const el = boutonEl('R', g.pos);
          enfoncer(el);
          c.fait = true; c.tFait = c.t;
          if (el && !el.disabled && eris.fonctionBouton('R', g.pos) === g.id) el.click(); else { eris.bouton('R', g.id); son('clic'); apresAction(); }
        }
        break;
      case 'relacher': relacher(g.side); break;
      default: {
        // geste hors console (repère d'inspection, bouton du panneau de la mission) : la page en donne la suite des
        // appuis ; sinon l'apprenant le fait et la démonstration reprend ensuite
        const fn = actions[g.k];
        if (!c.suite) {
          if (c.t < c.repos) break;   // court répit entre deux suites (deux points d'inspection)
          const S = fn ? fn(g) : null;
          if (!S?.etapes?.length) { viserEl(guide.cibles()[0] || null); c.attendApprenant = true; break; }
          // la même suite revient alors que rien n'a changé : on rend les commandes
          if (S.id === c.derniere) { if (++c.essais >= PATIENCE.essais) { arreter('bloque'); break; } } else { c.essais = 0; c.derniere = S.id; }
          c.suite = { ...S, i: 0, absent: 0, vu: 0 };
          c.attendApprenant = false;
        }
        const S = c.suite, E = S.etapes[S.i], el = E.el();
        if (!el || !aLecran(el)) {
          // la commande n'est pas (encore) à l'écran : fenêtre qui s'ouvre, panneau à faire défiler ; si elle ne
          // paraît pas (l'apprenant l'a actionnée lui-même, la page a changé), la suite est reprise du début
          if (el && visible(el)) amener(el);
          viserEl(null);
          S.absent += dt;
          if (S.absent > ABSENT) { c.suite = null; c.t = 0; c.repos = SUITE; }
          break;
        }
        S.absent = 0;
        viserEl(el);
        S.vu += dt;
        if (S.vu < (E.lire ?? (S.i ? LIRE : delai(g, false)))) break;
        enfoncer(el);
        joue = true;
        if (E.faire) E.faire(el); else el.click();
        if (gen !== g0) break;
        apresAction();
        S.i += 1; S.vu = 0;
        if (S.i >= S.etapes.length) { c.suite = null; c.t = 0; c.repos = SUITE; S.fin?.(); }
      }
    }
  }

  // ---------------------------------------------------------------- boucle
  /** À chaque pas de la simulation (avant le pilote) : dt en secondes. */
  function pas(dt) {
    if (etat !== 'joue' || gele) return;
    const P = partie();
    if (!P || P.fini || !def()) return;   // la fin du scénario arrive par finPartie()
    // l'apprenant est parti marcher, l'opérateur revient à la télécommande, ou la console est repliée : rien n'est
    // commandé (personne ne tient la télécommande)
    const op = pret();
    attendOp = op === true ? '' : (typeof op === 'string' && op) || 'retour';
    if (attendOp || document.body.classList.contains('console-pliee')) { if (cour || tenu.L || tenu.R || tientMode || tientTram) lacher(); return; }
    // course des manettes tenues (console.js la remet à 1 à chaque image : ni doigt ni touche ne les tient)
    for (const side of ['L', 'R']) {
      const T = tenu[side];
      if (!T) continue;
      T.t += dt;
      if (s.ampli?.[side]) { s.ampli[side].x = T.ax; s.ampli[side].y = T.ay; }
    }
    const g = guide.evaluer();
    const cle = g ? JSON.stringify(g) : '';
    if ((cour?.cle || '') !== cle) nouveau(g, cle, P.etape);
    if (!cour) return;
    // geste à ne pas faire encore (arrêt d'urgence : la personne n'est pas dans la zone) : le doigt attend à la commande
    if (attendre(cour.g)) { cour.t = 0; if (cour.g.k === 'estop') viserEl(q('#ce-estop')); return; }
    cour.t += dt;
    executer(cour, dt);
  }
  function majGel() {
    const g = etat !== 'arret' && (pauseU || fenetre);
    if (g === gele) return;
    gele = g;
    figer(g);
  }
  // Écran gardé allumé pendant que la démonstration joue : personne ne touche l'appareil, qui se mettait en veille, et la
  // page cachée met la partie en pause. En pause ou à l'arrêt, la veille normale revient. Le navigateur retire ce verrou de
  // lui-même quand la page passe à l'arrière-plan : il est redemandé à son retour. Refusé (batterie faible) ou absent :
  // l'écran s'éteint comme d'habitude.
  let veille = null; // verrou demandé (promesse)
  function majVeille() {
    const oui = etat !== 'arret' && !pauseU && document.visibilityState !== 'hidden' && !!navigator.wakeLock;
    if (oui === !!veille) return;
    const v = oui ? navigator.wakeLock.request('screen') : veille;
    veille = oui ? v : null;
    if (!oui) { v.then((x) => x.release()).catch(() => {}); return; }
    const perdu = () => { if (veille === v) veille = null; };
    v.then((x) => x.addEventListener('release', perdu), perdu);
  }
  document.addEventListener('visibilitychange', majVeille);
  /** Scénario suivant d'une démonstration complète. */
  function suivant() {
    const id = transition.id;
    transition = null;
    lancement = true;
    try { lancer(id, { suite: true }); } finally { lancement = false; }
    const P = partie();
    if (!P || P.fini || !def()) { arreter('autre'); return; }
    etat = 'joue'; cour = null; cible = null;
    suite.i = suite.ids.indexOf(id);
    guide.demo(true); guide.maj();
    majBarre(true);
    surEtat();
  }
  /** À chaque image de la page. */
  function image(now = performance.now()) {
    const dt = Math.min(0.25, Math.max(0, (now - tPrec) / 1000));
    tPrec = now;
    if (etat === 'arret') { majVisibleMission(); return; }
    // fenêtre ouverte par l'apprenant (menu, aide…) : la démonstration attend ; pas celle qu'ouvre sa propre suite
    // d'appuis (fiche d'un point d'inspection)
    const ouverte = q('.fenetre:not([hidden])');
    const f = !!ouverte && !(cour?.suite?.fenetre && ouverte.id === cour.suite.fenetre);
    if (f !== fenetre) { fenetre = f; majGel(); }
    if (etat === 'transition') {
      if (!pauseU && !fenetre) { transition.reste -= dt; if (transition.reste <= 0) { suivant(); return; } }
    } else if (!gele && !attendOp && document.body.classList.contains('console-pliee')) q('#btn-console')?.click();   // commandes à montrer
    placerDoigts(now);
    majBarre();
  }

  // l'apprenant touche la console : il reprend les commandes
  const reprise = (ev) => {
    if (etat !== 'joue' || !ev.isTrusted) return;
    if (ev.type === 'keydown') {
      if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || !TOUCHES.has(ev.code) || ev.target.matches?.('input, select, textarea') || fenetre) return;
    } else if (!ev.target.closest?.('#console .ce-pad, #console .ce-b, #ce-power, #ce-estop, #ce-feu, #ce-ecran [data-er-id]')) return;
    arreter('main');
  };
  window.addEventListener('pointerdown', reprise, { capture: true });
  window.addEventListener('keydown', reprise, { capture: true });
  window.addEventListener('resize', () => { if (etat !== 'arret') { dessinerPad('L'); dessinerPad('R'); } });

  /** La démonstration prend les commandes à partir de l'état actuel du scénario en cours. */
  function demarrer() {
    const P = partie();
    if (etat !== 'arret' || !P || P.fini || !def()) return false;
    preparer();
    etat = 'joue'; pauseU = false; cour = null; cible = null; attendOp = ''; suite = null; transition = null;
    document.body.classList.add('demo');
    guide.demo(true); guide.maj();
    majBarre(true);
    surEtat();
    return true;
  }
  /** Rend les commandes. pourquoi : 'main' (l'apprenant les reprend), 'fin' (scénario fini), 'bloque', 'autre'. */
  function arreter(pourquoi = 'autre') {
    if (etat === 'arret') return;
    lacher();
    etat = 'arret'; pauseU = false; suite = null; transition = null; attendOp = ''; cleEtape = ''; retours.clear();
    majGel();
    document.body.classList.remove('demo');
    cacherDoigts();
    guide.demo(false); guide.maj();
    majBarre(true);
    if (pourquoi === 'main') toast(t(e('Vous avez les commandes : continuez le scénario.', 'You have the controls: carry on with the scenario.')), 'info');
    if (pourquoi === 'bloque') toast(t(e('La démonstration s’est arrêtée : la machine ne répond plus à ce geste. À vous les commandes.', 'The demonstration stopped: the rig no longer responds to this action. You have the controls.')), 'warn');
    surEtat();
  }
  let enReprise = false;
  /**
   * Reprendre à cette étape : relance le scénario en cours, le fait rejouer par la démonstration en accéléré (par
   * tranches d'une seconde simulée, l'affichage suit entre deux tranches) jusqu'au début de l'étape où en était
   * l'apprenant, puis lui rend les commandes. Retourne une promesse : vrai si l'étape est atteinte.
   */
  async function reprendre() {
    const P = partie(), D = def();
    if (enReprise || !avancer || !P || P.fini || !D || !(P.etape >= 1)) return false;
    const n = P.etape, id = D.id;
    enReprise = true; majVisibleMission();
    toast(t(e(`Reprise à l’étape ${n + 1} : la machine est remise en place…`, `Restarting from step ${n + 1}: the rig is being set up…`)), 'info');
    arreter('autre');
    lancer(id, { reprise: true });
    if (document.body.classList.contains('console-pliee')) q('#btn-console')?.click();   // la démonstration commande à la console
    let ok = demarrer();
    // un autre scénario (ou sa démonstration) choisi au menu pendant ce temps : la reprise s'arrête là, sans rien en dire
    const rejouee = partie();
    figer(true); // la boucle de la page ne fait plus de pas : seuls ceux de reprendre (sons coupés pendant la pause)
    try {
      let t0 = performance.now();
      for (let k = 0; ok && k < 1200; k++) {
        const p = partie();
        if (p !== rejouee || !p || p.fini || p.etape >= n || etat === 'arret') break;
        avancer(1);
        // une image toutes les 0,3 s environ : la page reste vivante et la machine bouge à l'écran
        if (performance.now() - t0 > 300) { await new Promise((r) => requestAnimationFrame(() => r())); t0 = performance.now(); }
      }
    } finally {
      figer(false);
      enReprise = false;
    }
    const p = partie();
    if (p !== rejouee) { majVisibleMission(); return false; }
    ok = !!(p && !p.fini && p.etape >= n);
    arreter('autre');
    toast(ok ? t(e(`Étape ${n + 1} : à vous les commandes. Cette partie ne compte pas dans la progression.`, `Step ${n + 1}: you have the controls. This attempt does not count in your progress.`))
      : t(e('La reprise n’a pas pu rejoindre cette étape : relancer le scénario depuis le menu.', 'Could not get back to this step: restart the scenario from the menu.')), ok ? 'ok' : 'warn');
    majVisibleMission();
    return ok;
  }
  /** Lance le scénario id et le joue en démonstration. */
  function demontrer(id) {
    arreter('autre');
    lancer(id);
    return demarrer();
  }
  /** Démonstration complète : tous les scénarios du modèle à la suite. */
  function toutDemontrer() {
    const ids = scenarios().map((x) => x.id);
    if (!ids.length || !demontrer(ids[0])) return false;
    suite = { ids, i: 0 };
    majBarre(true);
    return true;
  }
  /**
   * Fin d'un scénario, à appeler par la page avant d'afficher le résultat. Retourne :
   *   joue    la démonstration a joué dans cette partie (elle ne compte pas dans la progression) ;
   *   demo    elle avait encore les commandes à la fin ;
   *   suite   id du scénario qu'elle va lancer d'elle-même (démonstration complète) : pas de fenêtre de résultat ;
   *   fin     la démonstration complète vient de finir.
   */
  function finPartie(p) {
    const info = { joue, demo: etat === 'joue', suite: null, fin: false };
    if (etat !== 'joue') return info;
    const proch = suite ? suite.ids[suite.i + 1] : null;
    if (suite && p.reussi && !p.abandon && proch) {
      lacher();
      etat = 'transition'; transition = { id: proch, reste: ENTRE_SCENARIOS };
      info.suite = proch;
      cacherDoigts();
      guide.maj();
      majBarre(true);
      surEtat();
      return info;
    }
    info.fin = !!suite && !!p.reussi && !p.abandon;
    arreter('fin');
    return info;
  }

  return {
    demarrer, arreter, demontrer, toutDemontrer, pas, image, finPartie, reprendre,
    actif: () => etat !== 'arret',
    enPause: () => etat !== 'arret' && pauseU,
    /** Simulation figée par la démonstration (pause, fenêtre ouverte). */
    fige: () => gele,
    /** Nouvelle partie : à appeler quand la page lance un scénario. */
    oublier: () => { if (lancement) lacher(); else arreter('autre'); joue = false; },
    majTextes: () => { majBoutonMission(); majBarre(true); },
    /** Pour les essais : geste en cours et ce que la démonstration tient. */
    etat: () => ({ etat, pause: pauseU, gele, joue, geste: cour?.g || null, fait: !!cour?.fait, retours: Math.max(0, ...retours.values()), tenu: { L: tenu.L && { ...tenu.L }, R: tenu.R && { ...tenu.R } }, suite: suite && { ...suite }, transition: transition && { ...transition } }),
  };
}
