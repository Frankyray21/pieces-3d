// Couche « jeu » de la Simulation (formation santé-sécurité) : points, badges, progression gardée sur l'appareil et
// bilan de fin de cycle. Elle écoute les événements de l'écran (ecran.js) et ne touche pas à son état.
//
// Événements écoutés sur la racine .sm-sim :
//   « sim:pret », « sim:etape », « sim:quiz », « sim:vue », « sim:coupe », « sim:fermer » (émis par ecran.js) ;
//   « sim:points » (émis par le défi sécurité, defi.js) : detail = { points, raison, badge?, score? }
//     - points : nombre de points gagnés (ajoutés au compteur ; 0 à 2000) ;
//     - raison : courte phrase en français, montrée à côté du « +N » (ex. « Cadenas posé ») ;
//     - badge  : facultatif, identifiant d'un badge à donner (ex. 'consignes' quand le défi est réussi) ;
//     - score  : facultatif, score final du défi : seul le progrès sur le meilleur score de la machine rapporte des
//       points (rejouer le défi ne fait pas monter le compteur sans fin).
// Événement émis sur la racine :
//   « sim:defi-demande » (detail = { id }) : bouton « Défi sécurité » du bilan de fin de cycle (defi.js l'écoute).
//
// Progression (localStorage 'pieces3d.simulation.jeu', objet versionné v: 1, lecture tolérante aux erreurs) :
//   { v, points, serie (bonnes réponses de suite), badges { id: date }, machines { id: { etapes [indices vus], nbEtapes,
//     cycles, quizBons, vues [clés], nbVues, aCoupe, coupe, defi (meilleur score), defiReussi } } }.
// Points (+10) : étape terminée sans sauter (une fois par tige), bonne réponse au quiz (une fois par étape et par tige),
// nouvelle vue explorée, coupe du trou ouverte la première fois ; +20 pour un cycle complet (toutes les étapes d'une tige
// terminées sans sauter) ; points du défi. Rien en mode démo ni quand l'étape est répétée.
// La page d'accueil montre la progression (progressionAccueil, appelée par accueil.js).
import './jeu.css';
import { MACHINES } from './machines.js';
import { esc, ponctuer } from './outils.js';
import { compter } from './compte.js'; // (le bilan sans réponse se referme de lui-même)

const CLE = 'pieces3d.simulation.jeu';
const CLE_DEFI = 'pieces3d.simulation.defi'; // meilleur score du défi (defi.js), effacé avec le reste
const VERSION = 1;
const PTS = 10, PTS_CYCLE = 20;

// ---------------------------------------------------------------- progression gardée

const neuf = () => ({ v: VERSION, points: 0, serie: 0, badges: {}, machines: {} });
const entier = (x, max = 1e7) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : 0);
const liste = (x, bon) => (Array.isArray(x) ? [...new Set(x.filter(bon))] : []); // sans doublon ni valeur abîmée

/** Données d'une machine, complétées et nettoyées. */
function machineVide(o = {}) {
  const nbEtapes = entier(o.nbEtapes, 99);
  return {
    etapes: liste(o.etapes, (k) => Number.isInteger(k) && k >= 0 && k < (nbEtapes || 99)), nbEtapes, cycles: entier(o.cycles),
    quizBons: entier(o.quizBons), vues: liste(o.vues, (k) => typeof k === 'string'), nbVues: entier(o.nbVues, 99),
    aCoupe: !!o.aCoupe, coupe: !!o.coupe, defi: entier(o.defi), defiReussi: !!o.defiReussi,
  };
}

/** Lit la progression ; une valeur abîmée ou d'une autre version repart de zéro sans erreur. */
export function lireProgression() {
  let o;
  try { o = JSON.parse(localStorage.getItem(CLE) || 'null'); } catch { o = null; }
  if (!o || typeof o !== 'object' || o.v !== VERSION) return neuf();
  const p = neuf();
  p.points = entier(o.points);
  p.serie = entier(o.serie, 999);
  if (o.badges && typeof o.badges === 'object') for (const b of BADGES) if (o.badges[b.id]) p.badges[b.id] = String(o.badges[b.id]);
  if (o.machines && typeof o.machines === 'object') for (const id of Object.keys(MACHINES)) if (o.machines[id]) p.machines[id] = machineVide(o.machines[id]);
  return p;
}
function ecrire(p) { try { localStorage.setItem(CLE, JSON.stringify(p)); } catch { /* navigation privée, stockage plein */ } }
function effacer() { try { localStorage.removeItem(CLE); localStorage.removeItem(CLE_DEFI); } catch { /* rien à faire */ } }
const machine = (p, id) => (p.machines[id] ||= machineVide());

/** Étoiles d'une machine (0 à 3) : un cycle complet ; toutes les vues (et la coupe du trou s'il y en a une) ;
 *  la sécurité : 3 bonnes réponses au quiz ou le défi sécurité réussi. */
export function etoiles(d) {
  if (!d) return [false, false, false];
  const vues = d.nbVues > 0 && d.vues.length >= d.nbVues && (!d.aCoupe || d.coupe);
  return [d.cycles > 0, vues, d.quizBons >= 3 || d.defiReussi];
}

// ---------------------------------------------------------------- badges

const IDS = Object.keys(MACHINES);
export const BADGES = [
  { id: 'premier-cycle', nom: 'Premier cycle', comment: 'Suis un cycle complet : une tige entière, sans sauter d\'étape.', ico: '⟳' },
  { id: 'lynx', nom: 'Œil de lynx', comment: 'Regarde une machine sous toutes ses vues.', ico: '◉' },
  { id: 'sous-terre', nom: 'Sous la terre', comment: 'Ouvre la coupe du trou pour voir le carottier au fond.', ico: '▼' },
  { id: 'sans-faute', nom: 'Sans faute', comment: 'Donne 5 bonnes réponses de suite au quiz.', ico: '✓' },
  { id: 'consignes', nom: 'Consignes respectées', comment: 'Réussis le défi sécurité.', ico: '⛑' },
  { id: 'trois-machines', nom: 'Les trois machines', comment: `Termine un cycle complet sur chacune des ${IDS.length} machines.`, ico: '▦' },
  { id: 'cinq-tiges', nom: 'Cinq tiges', comment: 'Termine 5 cycles complets, toutes machines confondues.', ico: '≡' },
  { id: 'cinq-cents', nom: '500 points', comment: 'Atteins 500 points.', ico: '★' },
];
const BADGE = Object.fromEntries(BADGES.map((b) => [b.id, b]));

/** Badges mérités par la progression (sauf ceux que donnent directement les événements). */
function badgesMerites(p) {
  const ms = Object.values(p.machines);
  const r = [];
  if (ms.some((d) => d.cycles > 0)) r.push('premier-cycle');
  if (ms.some((d) => d.nbVues > 0 && d.vues.length >= d.nbVues)) r.push('lynx');
  if (ms.some((d) => d.coupe)) r.push('sous-terre');
  if (p.serie >= 5) r.push('sans-faute');
  if (ms.some((d) => d.defiReussi)) r.push('consignes');
  if (IDS.every((id) => p.machines[id]?.cycles > 0)) r.push('trois-machines');
  if (ms.reduce((s, d) => s + d.cycles, 0) >= 5) r.push('cinq-tiges');
  if (p.points >= 500) r.push('cinq-cents');
  return r;
}

// ---------------------------------------------------------------- son et vibration

const tactile = () => matchMedia('(pointer: coarse)').matches;
const vibrer = () => { if (tactile()) try { navigator.vibrate?.(35); } catch { /* non permis */ } };
const mouvementReduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- liste des badges (écran et accueil)

function htmlBadges(p) {
  return `<ul class="jeu-badges">${BADGES.map((b) => {
    const ok = !!p.badges[b.id];
    return `<li class="${ok ? 'gagne' : 'a-gagner'}"><span class="jeu-badge-ico" aria-hidden="true">${b.ico}</span>
      <span class="jeu-badge-txt"><strong>${esc(b.nom)}</strong><span>${ok ? 'Gagné' : esc(b.comment)}</span></span>
      <span class="jeu-cache">${ok ? ' (gagné)' : ' (à gagner)'}</span></li>`;
  }).join('')}</ul>`;
}

// ---------------------------------------------------------------- couche de l'écran de simulation

/** Installe la couche jeu sur la racine .sm-sim ; rend une fonction qui la retire. */
export function installerJeu(racine) {
  let P = lireProgression();
  let S = null; // commandes de l'écran (detail de « sim:pret »)
  let id = null, N = 0;
  let dernier = -1; // dernière étape connue
  let fin = null; // { avant, apres, saut, fin } : dernière fin d'étape annoncée par l'écran (saut : bouton Suivant ; fin : rack vide)
  let premiereTige = true; // tige qui compte aussi la mise en marche (au départ, et après « Recommencer »)
  let gagnees = new Set(); // étapes terminées sans sauter pendant cette tige (elles ont déjà rapporté leurs points)
  let tige = 0, finEtape = ''; // tiges finies ; dernière fin d'étape : « tige:étape » (question du quiz qui s'y rattache)
  const quizPayes = new Set(); // fins d'étape dont la bonne réponse a déjà rapporté des points
  const cycleVide = () => ({ points: 0, terminees: 0, quizBons: 0, quizTotal: 0, badges: [], revoir: [] });
  let cycle = cycleVide(); // pour le bilan (revoir : questions manquées)
  let bilanEnAttente = false;
  const fins = [];
  const ecouter = (cible, type, f, o) => { cible.addEventListener(type, f, o); fins.push(() => cible.removeEventListener(type, f, o)); };
  const minuteries = new Set();
  const plusTard = (f, ms) => { const t = setTimeout(() => { minuteries.delete(t); f(); }, ms); minuteries.add(t); return t; };

  // ---- éléments : compteur (dans le titre), annonces, carte de badge, bilan, liste des badges
  const compteur = document.createElement('button');
  compteur.type = 'button';
  compteur.className = 'jeu-compteur';
  compteur.hidden = true;
  compteur.setAttribute('aria-haspopup', 'dialog');
  compteur.innerHTML = '<i aria-hidden="true">★</i><b class="jeu-val">0</b><em aria-hidden="true">pts</em>';
  const annonce = document.createElement('p');
  annonce.className = 'sm-cache';
  annonce.setAttribute('aria-live', 'polite');
  annonce.setAttribute('aria-atomic', 'true');
  const carteBadge = document.createElement('div');
  carteBadge.className = 'jeu-toast';
  carteBadge.hidden = true;
  carteBadge.setAttribute('aria-hidden', 'true'); // annoncé par la zone aria-live
  const bilan = document.createElement('div');
  bilan.className = 'jeu-dialogue jeu-bilan';
  bilan.setAttribute('role', 'dialog');
  bilan.setAttribute('aria-modal', 'false');
  bilan.setAttribute('aria-labelledby', 'jeuBilanTitre');
  bilan.hidden = true;
  const mesBadges = document.createElement('div');
  mesBadges.className = 'jeu-dialogue jeu-mes-badges';
  mesBadges.setAttribute('role', 'dialog');
  mesBadges.setAttribute('aria-modal', 'false');
  mesBadges.setAttribute('aria-labelledby', 'jeuBadgesTitre');
  mesBadges.hidden = true;
  racine.append(annonce, carteBadge, bilan, mesBadges);
  fins.push(() => { compteur.remove(); annonce.remove(); carteBadge.remove(); bilan.remove(); mesBadges.remove(); });

  const majCompteur = () => {
    compteur.querySelector('.jeu-val').textContent = String(P.points);
    const nb = Object.keys(P.badges).length;
    compteur.setAttribute('aria-label', `${P.points} points, ${nb} badge${nb > 1 ? 's' : ''} : voir mes badges`);
    compteur.title = 'Points et badges';
  };
  majCompteur();

  // ---- gains
  const actif = () => S && !S.demo;
  function gagner(n, raison) {
    n = entier(n, 2000);
    if (!n) return;
    P.points += n;
    cycle.points += n;
    ecrire(P);
    majCompteur();
    // « +10 » qui monte du compteur (sans mouvement si l'utilisateur le demande)
    const f = document.createElement('b'); // pas de <span> : ecran.css cache les span du titre sur téléphone
    f.className = 'jeu-plus';
    f.setAttribute('aria-hidden', 'true');
    f.textContent = `+${n}`;
    if (raison) f.title = raison;
    compteur.append(f);
    compteur.classList.remove('gagne'); void compteur.offsetWidth; compteur.classList.add('gagne');
    plusTard(() => f.remove(), 1300);
    verifierBadges();
  }
  const fileBadges = [];
  let badgeAffiche = false;
  function donnerBadge(b) {
    if (!BADGE[b] || P.badges[b]) return;
    P.badges[b] = new Date().toISOString().slice(0, 10);
    cycle.badges.push(b);
    ecrire(P);
    majCompteur();
    fileBadges.push(b);
    if (!badgeAffiche) montrerBadge();
  }
  function verifierBadges() { badgesMerites(P).forEach(donnerBadge); }
  function montrerBadge() {
    const b = BADGE[fileBadges.shift()];
    if (!b) { badgeAffiche = false; return; }
    badgeAffiche = true;
    carteBadge.innerHTML = `<span class="jeu-badge-ico" aria-hidden="true">${b.ico}</span>
      <span class="jeu-toast-txt"><small>Nouveau badge</small><strong>${esc(b.nom)}</strong></span>`;
    carteBadge.hidden = false;
    carteBadge.classList.remove('sort');
    annonce.textContent = `Nouveau badge : ${b.nom}.`;
    S?.sons?.carillon?.(); // seulement si le son de la machine est en marche
    vibrer();
    plusTard(() => { carteBadge.classList.add('sort'); plusTard(() => { carteBadge.hidden = true; montrerBadge(); }, mouvementReduit() ? 0 : 250); }, 3000);
  }

  // ---- étapes : suivies à chaque image (les sauts par les boutons ne passent pas par « sim:etape »)
  function changementEtape(a, b) {
    const d = machine(P, id);
    if (!d.etapes.includes(b)) { d.etapes.push(b); d.etapes.sort((x, y) => x - y); }
    const finie = fin && fin.avant === a && fin.apres === b, sansSaut = finie && !fin.saut, finSeq = !!finie && fin.fin;
    fin = null;
    if (!actif()) { gagnees = new Set(); ecrire(P); return; }
    // étape « a » terminée par la machine elle-même : +10, une fois par tige
    if (sansSaut && !gagnees.has(a)) { gagnees.add(a); cycle.terminees++; gagner(PTS, 'Étape terminée'); }
    // Cycle complet : la dernière étape finit d'elle-même et la machine revient au début de la tige suivante (l'étape 2
    // sur la STM-1500 et la DR1500-U : la mise en marche n'a lieu qu'une fois). Il compte si toutes les étapes de la tige
    // ont été terminées sans sauter ; on peut revenir en arrière en cours de route. Un simple saut depuis la dernière
    // étape (Précédent, frise) ne finit pas la tige. Avec « Suivant », la tige finit sans compter de cycle : quiz en
    // marche, le bilan s'ouvre quand même, avec les réponses et les étapes vraiment regardées.
    // Dernière tige du rack (finSeq) : la machine reste sur la dernière étape, et la tige compte comme les autres.
    if (finie && a === N - 1 && (b < a || finSeq)) {
      const de = finSeq ? S.m.premiere || 0 : b; // première étape d'une tige
      let complet = true;
      for (let i = de; i < N; i++) complet &&= gagnees.has(i);
      const nb = complet ? gagnees.size : premiereTige ? N : N - de;
      gagnees = new Set();
      premiereTige = finSeq;
      tige++;
      if (complet) finCycle(nb);
      else if (quizActif()) { cycle.nbEtapes = nb; cycle.sautee = true; bilanEnAttente = true; }
    }
    ecrire(P);
  }
  function finCycle(nb) {
    cycle.nbEtapes = nb;
    const d = machine(P, id);
    d.cycles++;
    gagner(PTS_CYCLE, 'Cycle complet');
    verifierBadges();
    bilanEnAttente = true;
  }
  function suivre() {
    if (!S) return;
    const e = S.m.etape;
    if (e !== dernier || fin?.fin) { const a = dernier; dernier = e; if (a >= 0) changementEtape(a, e); }
    // le bilan attend que la question du quiz soit fermée (ou posée, si Réglages la retient : ecran.js)
    const q = racine.querySelector('#quizCarte');
    if (bilanEnAttente && q?.hidden !== false && q?.dataset.attend == null) { bilanEnAttente = false; ouvrirBilan(); }
  }

  // ---- bilan de fin de cycle
  let pauseAvant = false, pauseBadges = false, focusAvant = null;
  const quizActif = () => racine.querySelector('#quiz')?.getAttribute('aria-checked') === 'true';
  function ouvrirBilan() {
    fermerMesBadges();
    const avecDefi = !!racine.querySelector('.df-entree'); // défi : foreuses au diamant seulement (defi.js)
    const c = cycle;
    cycle = cycleVide();
    pauseAvant = S.enPause();
    S.mettrePause(true);
    S.carte?.(true);
    focusAvant = document.activeElement;
    const nomM = MACHINES[id]?.modele || MACHINES[id]?.titre || '';
    bilan.innerHTML = ponctuer(`
      <span class="jeu-dialogue-tete">${esc(nomM)} · ${c.sautee ? 'fin de la tige' : 'une tige entière'}</span>
      <h2 id="jeuBilanTitre">${c.sautee ? 'Bilan de la tige' : 'Cycle terminé'}</h2>
      <dl class="jeu-bilan-chiffres">
        <div><dt>Points</dt><dd>+${c.points}</dd></div>
        <div><dt>Étapes</dt><dd>${Math.min(c.terminees, c.nbEtapes || N)} / ${c.nbEtapes || N}<small>sans sauter</small></dd></div>
        <div><dt>Quiz</dt><dd>${c.quizTotal ? `${c.quizBons} / ${c.quizTotal}` : '—'}<small>${c.quizTotal ? 'bonnes réponses' : quizActif() ? 'sans réponse' : 'quiz non activé'}</small></dd></div>
      </dl>
      ${c.revoir.length ? `<div class="jeu-bilan-revoir"><p>À revoir</p><ul>${c.revoir.map((r) => `<li><button type="button" class="sm-btn" data-revoir="${r.etape}">Étape ${r.etape + 1}</button><span>${esc(r.question)} <strong>${esc(r.reponse)}</strong></span></li>`).join('')}</ul></div>` : ''}
      ${c.badges.length ? `<p class="jeu-bilan-badges"><span>Badge${c.badges.length > 1 ? 's' : ''} gagné${c.badges.length > 1 ? 's' : ''} :</span> ${c.badges.map((b) => `<strong>${BADGE[b].ico} ${esc(BADGE[b].nom)}</strong>`).join(' ')}</p>` : ''}
      <p class="jeu-bilan-total">Total : <strong>${P.points} points</strong> · ${Object.keys(P.badges).length} / ${BADGES.length} badges</p>
      ${c.sautee ? '<p class="jeu-bilan-conseil">Pour compter un cycle complet, regarde chaque étape jusqu\'au bout, sans toucher « Suivant ».</p>' : ''}
      ${!c.quizTotal && !quizActif() ? '<p class="jeu-bilan-conseil">Astuce : active le quiz dans les Réglages pour gagner plus de points.</p>' : ''}
      <div class="jeu-actions">
        ${avecDefi ? '<button type="button" class="sm-btn" data-jeu="defi">Défi sécurité</button>' : ''}
        <button type="button" class="sm-btn primaire" data-jeu="continuer">Continuer</button>
      </div>`);
    bilan.hidden = false;
    annonce.textContent = `${c.sautee ? 'Bilan de la tige' : 'Cycle terminé'} : ${c.points} points gagnés.`;
    const b = bilan.querySelector('[data-jeu="continuer"]');
    b.focus();
    if (!c.revoir.length) arretBilan = compter(bilan, b, 10, fermerBilan); // (rien à revoir : la tige suivante part d'elle-même)
  }
  let arretBilan = null;
  function fermerBilan() {
    if (bilan.hidden) return;
    arretBilan?.();
    bilan.hidden = true;
    if (S) { S.mettrePause(pauseAvant); S.carte?.(false); }
    if (focusAvant?.isConnected) focusAvant.focus(); else racine.querySelector('#lecture')?.focus();
  }
  bilan.addEventListener('click', (ev) => {
    const r = ev.target.closest('[data-revoir]');
    if (r) { const i = Number(r.dataset.revoir); fermerBilan(); S.aller(i); return; } // question manquée : son étape rejoue
    const b = ev.target.closest('[data-jeu]');
    if (!b) return;
    fermerBilan(); // la lecture reprend comme avant ; le défi la met en pause et la remettra
    if (b.dataset.jeu === 'defi') { racine.dispatchEvent(new CustomEvent('sim:defi-demande', { detail: { id } })); }
  });

  // ---- mes badges (depuis le compteur)
  function ouvrirMesBadges() {
    // la simulation attend derrière la liste (au téléphone, elle couvre l'étape), puis reprend comme elle était
    if (S) { pauseBadges = S.enPause(); S.mettrePause(true); S.carte?.(true); }
    focusAvant = document.activeElement;
    mesBadges.innerHTML = ponctuer(`
      <span class="jeu-dialogue-tete">${P.points} points · ${Object.keys(P.badges).length} / ${BADGES.length} badges</span>
      <h2 id="jeuBadgesTitre">Mes badges</h2>
      ${htmlBadges(P)}
      <div class="jeu-actions"><button type="button" class="sm-btn primaire" data-jeu="fermer">Fermer</button></div>`);
    mesBadges.hidden = false;
    compteur.setAttribute('aria-expanded', 'true');
    mesBadges.querySelector('[data-jeu="fermer"]').focus();
  }
  function fermerMesBadges() {
    if (mesBadges.hidden) return;
    mesBadges.hidden = true;
    if (S) { S.mettrePause(pauseBadges); S.carte?.(false); }
    compteur.setAttribute('aria-expanded', 'false');
    compteur.focus();
  }
  compteur.addEventListener('click', () => (mesBadges.hidden ? ouvrirMesBadges() : fermerMesBadges()));
  mesBadges.addEventListener('click', (ev) => { if (ev.target.closest('[data-jeu="fermer"]')) fermerMesBadges(); });

  // clavier : dans nos cartes, les touches restent aux boutons (pas de pause par Espace) ; Échap ferme
  ecouter(window, 'keydown', (ev) => {
    const ouverte = !bilan.hidden ? bilan : !mesBadges.hidden ? mesBadges : null;
    if (!ouverte || racine.classList.contains('defi-actif')) return; // (défi ouvert par-dessus : ses touches d'abord)
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (ouverte === bilan) fermerBilan(); else fermerMesBadges(); return; }
    if (ouverte.contains(ev.target)) ev.stopPropagation();
  }, true);

  // ---- événements de l'écran
  ecouter(racine, 'sim:pret', (ev) => {
    S = ev.detail;
    id = S.id;
    N = S.m.etapes?.length || 0;
    const d = machine(P, id);
    d.nbEtapes = N;
    d.nbVues = Object.keys(S.m.vues || {}).length;
    d.aCoupe = !!S.coupe;
    if (S.m.vueDepart && !d.vues.includes(S.m.vueDepart)) d.vues.push(S.m.vueDepart); // la vue de départ est déjà vue
    dernier = S.m.etape;
    if (!d.etapes.includes(dernier)) d.etapes.push(dernier);
    ecrire(P);
    const titre = racine.querySelector('.sm-titre');
    (titre || racine.querySelector('.sm-barre') || racine).append(compteur);
    compteur.hidden = false;
    fins.push(S.sc.surImage(suivre));
    if (S.coupe?.ouvert) coupeOuverte(); // ouverte par l'adresse (…+coupe), avant « sim:pret »
    verifierBadges();
  });
  ecouter(racine, 'sim:etape', (ev) => {
    const { avant, apres, demo, repete, saut, fin: derniere } = ev.detail || {};
    fin = !demo && !repete ? { avant, apres, saut: !!saut, fin: !!derniere } : null;
    finEtape = `${tige}:${avant}`;
  });
  ecouter(racine, 'sim:quiz', (ev) => {
    if (!actif()) return;
    const bonne = !!ev.detail?.bonne;
    cycle.quizTotal++;
    if (bonne) {
      cycle.quizBons++; machine(P, id).quizBons++; P.serie++;
      if (!quizPayes.has(finEtape)) { quizPayes.add(finEtape); gagner(PTS, 'Bonne réponse'); }
    } else {
      P.serie = 0;
      const { question, reponse, etape } = ev.detail || {};
      if (reponse && !cycle.revoir.some((r) => r.question === question)) cycle.revoir.push({ question, reponse, etape });
    }
    ecrire(P);
    verifierBadges();
  });
  ecouter(racine, 'sim:vue', (ev) => {
    const k = ev.detail?.cle;
    if (!actif() || !k) return;
    const d = machine(P, id);
    if (d.vues.includes(k)) return;
    d.vues.push(k);
    gagner(PTS, 'Nouvelle vue');
    verifierBadges();
  });
  function coupeOuverte() {
    if (!actif()) return;
    const d = machine(P, id);
    if (d.coupe) return;
    d.coupe = true;
    gagner(PTS, 'Coupe du trou ouverte');
    verifierBadges();
  }
  ecouter(racine, 'sim:coupe', (ev) => { if (ev.detail?.ouvert) coupeOuverte(); });
  ecouter(racine, 'sim:points', (ev) => {
    const { points, raison, badge, score } = ev.detail || {};
    if (!S || S.demo) return;
    const d = machine(P, id);
    let gain = points;
    if (Number.isFinite(score)) { gain = Math.max(0, entier(score) - d.defi); d.defi = Math.max(d.defi, entier(score)); }
    if (badge === 'consignes') d.defiReussi = true;
    if (ev.detail) ev.detail.gagnes = entier(gain); // relu par le bilan du défi
    gagner(gain, typeof raison === 'string' ? raison : 'Défi sécurité');
    if (typeof badge === 'string') donnerBadge(badge);
    ecrire(P);
    verifierBadges();
  });
  ecouter(racine, 'sim:fermer', () => ecrire(P));

  return () => {
    ecrire(P);
    fins.forEach((f) => { try { f(); } catch { /* déjà retiré */ } });
    minuteries.forEach(clearTimeout);
  };
}

// ---------------------------------------------------------------- page d'accueil

/** Progression sur l'accueil : résumé (points, badges, « Mes badges », « Remettre à zéro ») et étoiles des cartes. */
export function progressionAccueil(app) {
  const main = app.querySelector('.sm-accueil');
  if (!main) return;
  const bloc = document.createElement('section');
  bloc.className = 'jeu-accueil';
  bloc.setAttribute('aria-label', 'Ta progression');
  const choix = main.querySelector('.sm-choix');
  if (choix) choix.after(bloc); else main.prepend(bloc);

  function cartes(P) {
    app.querySelectorAll('.sm-carte [data-lien]').forEach((a) => {
      const id = a.dataset.lien;
      if (!MACHINES[id]) return;
      const cb = a.closest('.cb');
      cb.querySelector('.jeu-carte')?.remove();
      const d = P.machines[id];
      const et = etoiles(d);
      const n = et.filter(Boolean).length;
      const vus = d?.nbEtapes ? Math.min(1, d.etapes.length / d.nbEtapes) : 0;
      const div = document.createElement('div');
      div.className = 'jeu-carte';
      div.innerHTML = `<span class="jeu-etoiles" role="img" aria-label="${n} étoile${n > 1 ? 's' : ''} sur 3">${et.map((x) => `<i class="${x ? 'pleine' : ''}">★</i>`).join('')}</span>
        <span class="jeu-carte-jauge" aria-hidden="true"><b style="transform: scaleX(${vus.toFixed(3)})"></b></span>
        <span class="jeu-carte-txt">${d ? `${d.cycles} cycle${d.cycles > 1 ? 's' : ''} · ${d.etapes.length}/${d.nbEtapes || '?'} étapes` : 'Pas encore commencée'}</span>`;
      div.title = 'Étoiles : 1 cycle complet · toutes les vues (et la coupe du trou) · 3 bonnes réponses au quiz ou défi sécurité réussi';
      cb.querySelector('h3')?.after(div);
    });
  }

  function rendre(etat = 'repos') {
    const P = lireProgression();
    const nb = Object.keys(P.badges).length;
    const ouvert = etat === 'badges';
    bloc.innerHTML = ponctuer(`
      <div class="jeu-accueil-ligne">
        <p class="jeu-accueil-resume"><span class="jeu-accueil-ico" aria-hidden="true">★</span>Ta progression : <strong>${P.points} points</strong> · <strong>${nb} badge${nb > 1 ? 's' : ''}</strong></p>
        <div class="jeu-accueil-boutons">
          <button type="button" class="jeu-btn" data-jeu="badges" aria-expanded="${ouvert}" aria-controls="jeuListeBadges">Mes badges</button>
          <button type="button" class="jeu-btn discret" data-jeu="zero"${P.points || nb || Object.keys(P.machines).length ? '' : ' disabled'}>Remettre à zéro</button>
        </div>
      </div>
      ${etat === 'confirmer' ? `<div class="jeu-confirmer" role="group" aria-labelledby="jeuConfTxt">
        <p id="jeuConfTxt">Effacer les points, les badges et la progression des machines sur cet appareil ?</p>
        <div><button type="button" class="jeu-btn danger" data-jeu="oui">Oui, remettre à zéro</button><button type="button" class="jeu-btn" data-jeu="non">Annuler</button></div>
      </div>` : ''}
      <div id="jeuListeBadges" class="jeu-accueil-badges"${ouvert ? '' : ' hidden'}>${htmlBadges(P)}</div>
      <p class="jeu-cache" aria-live="polite" id="jeuAccAnnonce">${etat === 'efface' ? 'Progression remise à zéro.' : ''}</p>`);
    cartes(P);
  }
  bloc.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-jeu]');
    if (!b) return;
    const k = b.dataset.jeu;
    const focus = (s) => bloc.querySelector(s)?.focus();
    if (k === 'badges') { rendre(b.getAttribute('aria-expanded') === 'true' ? 'repos' : 'badges'); focus('[data-jeu="badges"]'); }
    else if (k === 'zero') { rendre('confirmer'); focus('[data-jeu="non"]'); }
    else if (k === 'non') { rendre('repos'); focus('[data-jeu="zero"]'); }
    else if (k === 'oui') { effacer(); rendre('efface'); focus('[data-jeu="badges"]'); }
  });
  bloc.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && bloc.querySelector('.jeu-confirmer')) { rendre('repos'); bloc.querySelector('[data-jeu="zero"]')?.focus(); } });
  rendre();
}
