// Couche « jeu » de la Simulation (formation santé-sécurité) : points, badges, progression gardée sur l'appareil et
// bilan de fin de cycle. Elle écoute les événements de l'écran (ecran.js) et ne touche pas à son état.
//
// Événements écoutés sur la racine .sm-sim :
//   « sim:pret », « sim:etape », « sim:quiz », « sim:vue », « sim:coupe », « sim:fermer » (émis par ecran.js) ;
//   « sim:points » (émis par le défi sécurité, defi.js) : detail = { points, raison, badge?, score? }
//     - points : nombre de points gagnés (ajoutés au compteur ; 0 à 1000) ;
//     - raison : courte phrase en français, montrée à côté du « +N » (ex. « Cadenas posé ») ;
//     - badge  : facultatif, identifiant d'un badge à donner (ex. 'consignes' quand le défi est réussi) ;
//     - score  : facultatif, score final du défi : garde le meilleur score de la machine.
// Événement émis sur la racine :
//   « sim:defi-demande » (detail = { id }) : bouton « Défi sécurité » du bilan de fin de cycle (defi.js l'écoute).
//
// Progression (localStorage 'pieces3d.simulation.jeu', objet versionné v: 1, lecture tolérante aux erreurs) :
//   { v, points, serie (bonnes réponses de suite), badges { id: date }, machines { id: { etapes [indices vus], nbEtapes,
//     cycles, quizBons, vues [clés], nbVues, aCoupe, coupe, defi (meilleur score), defiReussi } } }.
// Points (+10) : étape terminée sans sauter, bonne réponse au quiz, nouvelle vue explorée, coupe du trou ouverte la
// première fois ; +20 pour un cycle complet ; points du défi. Rien en mode démo ni quand l'étape est répétée.
// La page d'accueil montre la progression (progressionAccueil, appelée par accueil.js).
import './jeu.css';
import { MACHINES } from './machines.js';
import { esc } from './outils.js';

const CLE = 'pieces3d.simulation.jeu';
const VERSION = 1;
const PTS = 10, PTS_CYCLE = 20;

// ---------------------------------------------------------------- progression gardée

const neuf = () => ({ v: VERSION, points: 0, serie: 0, badges: {}, machines: {} });
const entier = (x, max = 1e7) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : 0);
const liste = (x) => (Array.isArray(x) ? x.filter((k) => typeof k === 'string' || Number.isInteger(k)) : []);

/** Données d'une machine, complétées et nettoyées. */
function machineVide(o = {}) {
  return {
    etapes: liste(o.etapes).filter(Number.isInteger), nbEtapes: entier(o.nbEtapes, 99), cycles: entier(o.cycles),
    quizBons: entier(o.quizBons), vues: liste(o.vues).filter((k) => typeof k === 'string'), nbVues: entier(o.nbVues, 99),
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
function effacer() { try { localStorage.removeItem(CLE); } catch { /* rien à faire */ } }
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
  { id: 'premier-cycle', nom: 'Premier cycle', comment: 'Suis un cycle complet : une tige entière, toutes les étapes dans l\'ordre.', ico: '⟳' },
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

let ctxAudio = null;
/** Petit carillon de deux notes (0,3 s), seulement si le son de la machine est actif. */
function carillon(sons) {
  if (!sons?.actif) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctxAudio ||= new AC();
    if (ctxAudio.state === 'suspended') ctxAudio.resume();
    const t0 = ctxAudio.currentTime + 0.02;
    [[784, 0], [1175, 0.11]].forEach(([f, d]) => {
      const o = ctxAudio.createOscillator(), g = ctxAudio.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + d);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + d + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.22);
      o.connect(g).connect(ctxAudio.destination);
      o.start(t0 + d); o.stop(t0 + d + 0.25);
    });
  } catch { /* pas de son, tant pis */ }
}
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
  let naturel = null; // { avant, apres } : la dernière fin d'étape venait de la machine (sans saut)
  let ordre = null; // étapes vues dans l'ordre, consécutives (recommencée à chaque saut ; null en mode démo)
  let gagnees = new Set(); // étapes qui ont déjà rapporté des points pendant ce cycle
  let cycle = { points: 0, terminees: 0, quizBons: 0, quizTotal: 0, badges: [] }; // pour le bilan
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
    n = entier(n, 1000);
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
    carillon(S?.sons);
    vibrer();
    plusTard(() => { carteBadge.classList.add('sort'); plusTard(() => { carteBadge.hidden = true; montrerBadge(); }, mouvementReduit() ? 0 : 250); }, 3000);
  }

  // ---- étapes : suivies à chaque image (les sauts par les boutons ne passent pas par « sim:etape »)
  function changementEtape(a, b) {
    const d = machine(P, id);
    if (!d.etapes.includes(b)) { d.etapes.push(b); d.etapes.sort((x, y) => x - y); }
    const sansSaut = naturel && naturel.avant === a && naturel.apres === b;
    naturel = null;
    if (!actif()) { ordre = null; ecrire(P); return; }
    // étape « a » terminée par la machine elle-même : +10, une fois par cycle
    if (sansSaut && !gagnees.has(a)) { gagnees.add(a); cycle.terminees++; gagner(PTS, 'Étape terminée'); }
    // Cycle complet : après la dernière étape, la machine revient au début de la tige suivante (l'étape 2 sur la
    // STM-1500 : la mise en marche n'a lieu qu'une fois). Le cycle compte si toutes les étapes depuis ce retour ont été
    // vues dans l'ordre (ordre : suite d'étapes consécutives, recommencée à chaque saut).
    if (a === N - 1 && b < a) {
      if (ordre && ordre[0] <= b && ordre[ordre.length - 1] === N - 1) finCycle(ordre.length);
      ordre = [b];
      gagnees = new Set();
    } else if (ordre && b === ordre[ordre.length - 1] + 1) ordre.push(b);
    else ordre = [b];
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
    if (e !== dernier) { const a = dernier; dernier = e; if (a >= 0) changementEtape(a, e); }
    // le bilan attend que la question du quiz soit fermée
    if (bilanEnAttente && racine.querySelector('#quizCarte')?.hidden !== false) { bilanEnAttente = false; ouvrirBilan(); }
  }

  // ---- bilan de fin de cycle
  let pauseAvant = false, focusAvant = null;
  function ouvrirBilan() {
    fermerMesBadges();
    const c = cycle;
    cycle = { points: 0, terminees: 0, quizBons: 0, quizTotal: 0, badges: [] };
    pauseAvant = S.enPause();
    S.mettrePause(true);
    focusAvant = document.activeElement;
    const nomM = MACHINES[id]?.modele || MACHINES[id]?.titre || '';
    bilan.innerHTML = `
      <span class="jeu-dialogue-tete">${esc(nomM)} · une tige entière</span>
      <h2 id="jeuBilanTitre">Cycle terminé</h2>
      <dl class="jeu-bilan-chiffres">
        <div><dt>Points</dt><dd>+${c.points}</dd></div>
        <div><dt>Étapes</dt><dd>${Math.min(c.terminees, c.nbEtapes || N)} / ${c.nbEtapes || N}<small>sans sauter</small></dd></div>
        <div><dt>Quiz</dt><dd>${c.quizTotal ? `${c.quizBons} / ${c.quizTotal}` : '—'}<small>${c.quizTotal ? 'bonnes réponses' : 'quiz non activé'}</small></dd></div>
      </dl>
      ${c.badges.length ? `<p class="jeu-bilan-badges"><span>Badge${c.badges.length > 1 ? 's' : ''} gagné${c.badges.length > 1 ? 's' : ''} :</span> ${c.badges.map((b) => `<strong>${BADGE[b].ico} ${esc(BADGE[b].nom)}</strong>`).join(' ')}</p>` : ''}
      <p class="jeu-bilan-total">Total : <strong>${P.points} points</strong> · ${Object.keys(P.badges).length} / ${BADGES.length} badges</p>
      ${!c.quizTotal ? '<p class="jeu-bilan-conseil">Astuce : active le quiz dans les Réglages pour gagner plus de points.</p>' : ''}
      <div class="jeu-actions">
        ${racine.querySelector('.df-entree') ? '<button type="button" class="sm-btn" data-jeu="defi">Défi sécurité</button>' : ''}
        <button type="button" class="sm-btn primaire" data-jeu="continuer">Continuer</button>
      </div>`;
    bilan.hidden = false;
    annonce.textContent = `Cycle terminé : ${c.points} points gagnés.`;
    bilan.querySelector('[data-jeu="continuer"]').focus();
  }
  function fermerBilan(reprendre = true) {
    if (bilan.hidden) return;
    bilan.hidden = true;
    if (reprendre && S) S.mettrePause(pauseAvant);
    if (focusAvant?.isConnected) focusAvant.focus(); else racine.querySelector('#lecture')?.focus();
  }
  bilan.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-jeu]');
    if (!b) return;
    if (b.dataset.jeu === 'continuer') fermerBilan(true);
    else { fermerBilan(false); racine.dispatchEvent(new CustomEvent('sim:defi-demande', { detail: { id } })); }
  });

  // ---- mes badges (depuis le compteur)
  function ouvrirMesBadges() {
    focusAvant = document.activeElement;
    mesBadges.innerHTML = `
      <span class="jeu-dialogue-tete">${P.points} points · ${Object.keys(P.badges).length} / ${BADGES.length} badges</span>
      <h2 id="jeuBadgesTitre">Mes badges</h2>
      ${htmlBadges(P)}
      <div class="jeu-actions"><button type="button" class="sm-btn primaire" data-jeu="fermer">Fermer</button></div>`;
    mesBadges.hidden = false;
    compteur.setAttribute('aria-expanded', 'true');
    mesBadges.querySelector('[data-jeu="fermer"]').focus();
  }
  function fermerMesBadges() {
    if (mesBadges.hidden) return;
    mesBadges.hidden = true;
    compteur.setAttribute('aria-expanded', 'false');
    compteur.focus();
  }
  compteur.addEventListener('click', () => (mesBadges.hidden ? ouvrirMesBadges() : fermerMesBadges()));
  mesBadges.addEventListener('click', (ev) => { if (ev.target.closest('[data-jeu="fermer"]')) fermerMesBadges(); });

  // clavier : dans nos cartes, les touches restent aux boutons (pas de pause par Espace) ; Échap ferme
  ecouter(window, 'keydown', (ev) => {
    const ouverte = !bilan.hidden ? bilan : !mesBadges.hidden ? mesBadges : null;
    if (!ouverte) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (ouverte === bilan) fermerBilan(true); else fermerMesBadges(); return; }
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
    ordre = S.demo ? null : [dernier];
    ecrire(P);
    const titre = racine.querySelector('.sm-titre');
    (titre || racine.querySelector('.sm-barre') || racine).append(compteur);
    compteur.hidden = false;
    fins.push(S.sc.surImage(suivre));
    verifierBadges();
  });
  ecouter(racine, 'sim:etape', (ev) => {
    const { avant, apres, demo, repete } = ev.detail || {};
    naturel = !demo && !repete ? { avant, apres } : null;
  });
  ecouter(racine, 'sim:quiz', (ev) => {
    if (!actif()) return;
    const bonne = !!ev.detail?.bonne;
    cycle.quizTotal++;
    if (bonne) { cycle.quizBons++; machine(P, id).quizBons++; P.serie++; gagner(PTS, 'Bonne réponse'); } else { P.serie = 0; ecrire(P); }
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
  ecouter(racine, 'sim:coupe', (ev) => {
    if (!actif() || !ev.detail?.ouvert) return;
    const d = machine(P, id);
    if (d.coupe) return;
    d.coupe = true;
    gagner(PTS, 'Coupe du trou ouverte');
    verifierBadges();
  });
  ecouter(racine, 'sim:points', (ev) => {
    const { points, raison, badge, score } = ev.detail || {};
    if (!S || S.demo) return;
    const d = machine(P, id);
    if (Number.isFinite(score)) d.defi = Math.max(d.defi, entier(score));
    if (badge === 'consignes') d.defiReussi = true;
    gagner(points, typeof raison === 'string' ? raison : 'Défi sécurité');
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
    bloc.innerHTML = `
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
      <p class="jeu-cache" aria-live="polite" id="jeuAccAnnonce">${etat === 'efface' ? 'Progression remise à zéro.' : ''}</p>`;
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
