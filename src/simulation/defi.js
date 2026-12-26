// Défi sécurité : petit jeu de formation santé-sécurité par-dessus l'écran de simulation des foreuses au diamant
// (STM-1500 et DR1500-U, posées sur le même plancher de forage). Huit manches courtes (2 à 4 minutes en tout) :
//   - « Touche le bon endroit » : la caméra va sur une vue, la lecture est en pause, on touche un endroit de la scène
//     (le point 3D est projeté à l'écran ; un toucher à moins de ~60 px, plus sur un écran tactile, est accepté) ;
//   - « Que fais-tu ? » : une situation, trois choix ;
//   - un réflexe : un gros bouton d'arrêt à toucher en moins de 3 s (temps affiché, sans valeur réglementaire).
// Points par bonne réponse, bonus de rapidité, 3 vies (casques), explication après chaque réponse. Bilan : score,
// temps, meilleur score gardé sur l'appareil ; « sim:points » est émis sur la racine pour le score global (jeu.js).
//
// Seules les consignes données par le formateur (CONSIGNES ci-dessous) servent de règles. Une question ajoutée qu'il n'a
// pas encore validée porte « aValider: true » (la carte de réponse le dit). La Cubex n'a pas de défi : ces consignes
// (enceinte, porte interverrouillée, dead man) sont celles des foreuses au diamant ; il faudra celles de l'ITH.
//
// Entrées : bouton « Défi sécurité » de la barre du haut, événement « sim:defi-demande » sur la racine (bilan de
// jeu.js), adresse …#stm-1500+defi. Pendant le défi : lecture en pause, panneaux de l'écran masqués ; à la sortie,
// la pause et la caméra d'avant sont remises. Échap quitte ; tout se fait aussi au clavier (1-2-3, Espace, Entrée).
import * as THREE from 'three';
import { ponctuer } from './outils.js';
import './defi.css';

const MACHINES_DEFI = ['stm-1500', 'dr1500-u'];
const CLE = 'pieces3d.simulation.defi'; // meilleur score, gardé sur l'appareil
const NB_MANCHES = 8;
const VIES = 3;
const POINTS = 100; // par bonne réponse
const BONUS = 50; // bonus de rapidité maximal
const LIMITE_REFLEXE = 3000; // ms

// Consignes du formateur (seules règles sûres du défi).
const CONSIGNES = {
  porte: 'Porte ouverte = aucune fonction hydraulique.',
  deadman: 'Sortir de l\'enceinte ou tenir le dead man (à plus de 1,5 m).',
  cable: 'Remontée au câble : l\'aide-foreur sort et ferme la porte.',
  sortir: 'Travailleur dans l\'enceinte : le foreur le fait sortir avant de démarrer.',
};

// ---------------------------------------------------------------- endroits de la scène
// Repère de la simulation (= décor du plancher, plancher.js). Les points sont repris des maillages du décor quand on
// les trouve (par leur matière), sinon les valeurs relevées ci-dessous servent.
const ENDROITS = {
  deadman: { nom: 'Dead man', matiere: 'dead-man-jaune', defaut: [-0.39, 1.45, -2.38] },
  // porte : le battant (ouvert ou fermé), et l'ouverture de la clôture (porte fermée, dans le plan x ≈ −3,0)
  porte: { nom: 'Porte de l\'enceinte', matiere: 'M_Porte_Battant', defaut: [-3.5, 1.3, 0.2], aussi: [[-3.0, 1.3, -0.33]] },
  // console : STM-1500, boîtier de la console 63 ; DR1500-U (clé par machine : ses valeurs remplacent les communes),
  // boîtier gris de la console P026 et, devant lui, la télécommande à leviers (pont, dr1500.js)
  console: { nom: 'Console du foreur', matiere: 'con63_boitier', defaut: [-3.78, 1.54, 1.70],
    'dr1500-u': { matiere: 'console-gris', defaut: [-3.61, 0.98, 1.60], aussi: [[-4.1, 1.05, 1.61]] } },
  secours: { nom: 'Poste de premiers soins', matiere: 'croix-rouge', defaut: [-3.2, 1.4, -1.55] },
  rack: { nom: 'Rack à tiges', defaut: [0.95, 1.5, -1.9] },
};

// Vues des manches « touche » (caméra dans l'enceinte), vérifiées par capture : la cible est près du centre, donc
// visible aussi sur un écran en hauteur (téléphone).
const VUES = {
  deadman: { pos: [-1.9, 2.0, 0.6], cible: [-0.2, 1.3, -2.3] },
  porte: { pos: [-1.6, 1.9, -1.6], cible: [-3.2, 1.2, -0.1] },
  console: { pos: [-1.4, 2.1, -0.6], cible: [-3.8, 1.4, 1.6],
    // DR1500-U : console P026 plus basse (boîtier de 0,7 à 1,2 m) : visée plus bas, la console reste au-dessus du retour
    'dr1500-u': { cible: [-3.7, 0.85, 1.6] } },
};

// ---------------------------------------------------------------- manches

const TOUCHER = {
  deadman: {
    titre: 'Touche le dead man',
    aide: 'Le boîtier jaune que tient l\'aide-foreur pour rester dans l\'enceinte pendant que la foreuse marche.',
    explication: 'Au treillis, près du rack, loin de la foreuse.',
    consigne: 'deadman',
  },
  porte: {
    titre: 'Touche la porte de l\'enceinte',
    aide: 'La porte de la clôture qui entoure la foreuse.',
    explication: 'Porte ouverte : rien ne bouge.',
    consigne: 'porte',
  },
  console: {
    titre: 'Touche la console du foreur',
    aide: 'Le poste de commande de la foreuse.',
    explication: 'Hors de l\'enceinte : le foreur commande de l\'extérieur.',
    consigne: 'deadman',
  },
};

// Situations « Que fais-tu ? » : la première réponse est la bonne (les choix sont mélangés à l'affichage).
// danger : une mauvaise réponse mettrait quelqu'un en danger, le verdict le dit (comme dans quiz.js).
const CHOIX = [
  {
    id: 'sortir',
    situation: 'L\'aide-foreur est encore dans l\'enceinte. Le foreur veut démarrer la rotation.',
    question: 'Que fait le foreur ?',
    choix: ['Il lui indique de sortir avant la mise en marche.', 'Il démarre lentement : l\'aide-foreur va s\'écarter.', 'Il démarre : l\'aide-foreur connaît bien la machine.'],
    explication: 'On fait sortir avant de démarrer.',
    consigne: 'sortir',
    danger: true,
  },
  {
    id: 'cable',
    situation: 'Le treuil va remonter l\'inner tube (tube intérieur) au câble, avec l\'overshot.',
    question: 'Que fait l\'aide-foreur ?',
    choix: ['Il sort de l\'enceinte et ferme la porte.', 'Il reste près de la tête pour guider le câble.', 'Il sort mais laisse la porte ouverte pour revenir plus vite.'],
    explication: 'Dehors, porte fermée.',
    consigne: 'cable',
    danger: true,
  },
  {
    id: 'porte',
    situation: 'La porte de l\'enceinte est ouverte. Le foreur actionne l\'avance de la tête.',
    question: 'Que doit-il se passer ?',
    choix: ['Rien : l\'hydraulique est bloquée.', 'La tête avance, mais lentement.', 'L\'avance marche ; la rotation est bloquée.'],
    explication: 'Porte ouverte : rien ne bouge.',
    consigne: 'porte',
  },
  {
    id: 'deadman',
    situation: 'L\'aide-foreur doit rester dans l\'enceinte pendant que la rotation marche.',
    question: 'Comment est-ce permis ?',
    choix: ['Il tient le dead man, à plus de 1,5 m de la foreuse.', 'Il se tient près du mandrin pour surveiller.', 'Il garde la porte ouverte pour pouvoir sortir vite.'],
    explication: 'Seulement en tenant le dead man.',
    consigne: 'deadman',
    danger: true,
  },
  {
    id: 'deux-facons',
    situation: 'Le foreur veut faire marcher la rotation, l\'avance ou le treuil.',
    question: 'Quelles sont les façons permises ?',
    choix: ['Tout le monde dehors et porte fermée, ou l\'aide-foreur tient le dead man.', 'Porte ouverte, si tout le monde recule de quelques pas de la foreuse.', 'Aide-foreur près de la tête, si le foreur crie « attention » avant.'],
    explication: 'Dehors porte fermée, ou dead man.',
    consigne: 'deadman',
    danger: true,
  },
  {
    id: 'aide',
    situation: 'Tu es aide-foreur, dans l\'enceinte, loin du dead man. Le foreur se prépare à démarrer.',
    question: 'Que fais-tu ?',
    choix: ['Je sors et je ferme la porte, ou je vais tenir le dead man.', 'Je reste où je suis, sans bouger, jusqu\'à la fin du forage.', 'Je passe près de la tête de la foreuse pour sortir plus vite.'],
    explication: 'Dehors porte fermée, ou dead man.',
    consigne: 'sortir',
    danger: true,
  },
];

// Questions de bon sens SST ajoutées (validées par le formateur le 18 déc. 2026).
const BON_SENS = [
  {
    id: 'tige',
    situation: 'Une tige tourne. Un outil est tombé juste à côté.',
    question: 'Que fais-tu ?',
    choix: ['J\'attends l\'arrêt complet pour le prendre.', 'Je le ramasse vite, la main loin de la tige.', 'Je le pousse du pied pour le ramener vers moi.'],
    explication: 'Jamais la main près d\'une tige qui tourne.',
    consigne: 'deadman',
    danger: true,
  },
  {
    id: 'epi',
    situation: 'Tu arrives sur la place de forage pour ton quart.',
    question: 'Quels équipements de protection portes-tu ?',
    choix: ['Tous : casque, lunettes, protecteurs auditifs, bottes…', 'Seulement le casque et les bottes : le reste est au choix.', 'Seulement le casque, si je reste derrière la console.'],
    explication: 'Tous les EPI, en tout temps.',
    source: 'question validée par le formateur',
  },
];

const REFLEXES = [
  {
    id: 'porte',
    situation: 'La porte est ouverte et la rotation va démarrer :',
    ordre: 'ARRÊTE !',
    explication: 'Ça ne doit pas bouger : on arrête tout.',
    consigne: 'porte',
  },
  {
    id: 'treuil',
    situation: 'L\'aide-foreur est encore près de la tête et le treuil va démarrer :',
    ordre: 'ARRÊTE !',
    explication: 'Personne près de la foreuse : on arrête.',
    consigne: 'sortir',
  },
];

// ---------------------------------------------------------------- petites aides

const ICONE = (d, t = 20) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const BOUCLIER = '<path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>';
const CASQUE = (plein) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M3 17h18v2H3z" fill="${plein ? '#ffd166' : 'none'}" stroke="${plein ? '#ffd166' : '#5b6775'}" stroke-width="1.5"/><path d="M5 17a7 7 0 0114 0" fill="${plein ? '#ffd166' : 'none'}" stroke="${plein ? '#ffd166' : '#5b6775'}" stroke-width="1.5"/><path d="M12 10v4" stroke="${plein ? '#1a0d03' : '#5b6775'}" stroke-width="1.5"/></svg>`;
const ICONES = {
  bouclier: ICONE(BOUCLIER),
  fermer: ICONE('<path d="M6 6l12 12M18 6L6 18"/>'),
  cible: ICONE('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>', 28),
  choix: ICONE('<path d="M4 6h16M4 12h16M4 18h10"/>', 28),
  arret: ICONE('<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M8 12h8"/>', 28),
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
const melanger = (t) => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const choisir = (t, n) => melanger(t).slice(0, n);
const duree = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`; };
/** Meilleur score gardé (0 si rien, ou si la valeur est abîmée). */
const lireMeilleur = () => { try { const n = Number(JSON.parse(localStorage.getItem(CLE))?.meilleur); return n > 0 && n < 1e5 ? Math.round(n) : 0; } catch { return 0; } };
const ecrire = (v) => { try { localStorage.setItem(CLE, JSON.stringify(v)); } catch { /* stockage bloqué */ } };

/** Installe le défi sur la racine .sm-sim ; rend une fonction qui retire tout. */
export function installerDefi(racine) {
  if (!racine) return () => {};
  const tactile = matchMedia('(pointer: coarse)');
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const defaire = [];
  const ecouter = (c, t, f, o) => { c.addEventListener(t, f, o); defaire.push(() => c.removeEventListener(t, f, o)); };
  let D = null; // detail de « sim:pret »
  let bouton = null; // bouton de la barre du haut
  let couche = null; // couche du défi (null : défi fermé)
  let partie = null; // état de la partie en cours
  let avant = null; // état de l'écran à remettre à la sortie
  let demande = false; // demande reçue avant « sim:pret »

  const vibrer = (motif) => { if (tactile.matches && navigator.vibrate) try { navigator.vibrate(motif); } catch { /* refusé */ } };

  // ------------------------------------------------------------ endroits de la scène (repère du monde)
  function point(cle) {
    const E = { ...ENDROITS[cle], ...ENDROITS[cle][D?.id] }; // valeurs propres à la machine (DR1500-U), s'il y en a
    const pts = [];
    let trouve = null;
    if (E.matiere && D) {
      D.sc.scene.traverse((o) => {
        if (trouve || !o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        if (mats.some((m) => m?.name === E.matiere)) trouve = o;
      });
    }
    if (trouve) {
      trouve.updateWorldMatrix(true, false);
      if (!trouve.geometry.boundingBox) trouve.geometry.computeBoundingBox();
      pts.push(trouve.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(trouve.matrixWorld));
    } else pts.push(new THREE.Vector3(...E.defaut));
    (E.aussi || []).forEach((p) => pts.push(new THREE.Vector3(...p)));
    return pts;
  }
  /** Point 3D → position à l'écran (px, repère de la racine) ; null s'il est derrière la caméra ou hors de l'écran. */
  function projeter(p) {
    const cam = D.sc.camera;
    const r = racine.getBoundingClientRect();
    const v = p.clone().project(cam);
    if (v.z > 1 || v.z < -1) return null;
    const x = (v.x + 1) / 2 * r.width, y = (1 - v.y) / 2 * r.height;
    if (x < 0 || y < 0 || x > r.width || y > r.height) return null;
    return { x, y };
  }

  // Travailleur debout contre la caméra d'une manche « touche » (l'aide-foreur circule dans l'enceinte) : il cacherait la
  // cible. Ses mailles sont cachées le temps de la manche ; pas son groupe, qui porte sa lampe de casque (le nombre de
  // lumières ne change jamais).
  let ecartes = [];
  function ecarter(pos, cible) {
    const O = new THREE.Vector3(...pos).setY(0), ligne = new THREE.Vector3(...cible).setY(0).sub(O), L = ligne.length(), p = new THREE.Vector3();
    D.sc.scene.traverse((o) => {
      if (!o.isSkinnedMesh || !o.visible) return;
      const os = o.skeleton.bones.find((b) => b.name === 'spine_03') || o.skeleton.bones[0];
      p.setFromMatrixPosition(os.matrixWorld).setY(0).sub(O);
      const le = p.dot(ligne) / L, cote = Math.sqrt(Math.max(0, p.lengthSq() - le * le));
      if (p.length() < 1.4 || (le > 0 && le < L - 0.9 && cote < 0.5)) ecartes.push(o);
    });
    ecartes.forEach((o) => { o.visible = false; });
  }
  const ramener = () => { ecartes.forEach((o) => { o.visible = true; }); ecartes = []; };

  // ------------------------------------------------------------ bouton de la barre du haut
  function ajouterBouton() {
    const outils = racine.querySelector('.sm-barre-outils');
    if (!outils || bouton) return;
    bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'sm-btn df-entree';
    bouton.title = 'Défi sécurité : un petit jeu sur les consignes de la place de forage';
    bouton.innerHTML = `${ICONES.bouclier}<span>Défi sécurité</span>`;
    bouton.setAttribute('aria-label', 'Défi sécurité');
    bouton.addEventListener('click', () => ouvrir());
    outils.insertBefore(bouton, racine.querySelector('#reglages') || null);
  }

  // ------------------------------------------------------------ ouverture / fermeture
  function ouvrir() {
    if (!D) { demande = true; return; }
    if (couche) return;
    if (D.demo) racine.querySelector('#demoStop')?.click(); // le mode démo bougerait la caméra
    const cam = D.sc.camera, cible = D.sc.controls?.target;
    avant = {
      pause: D.enPause(),
      pos: cam.position.toArray(),
      cible: cible ? cible.toArray() : null,
      focus: document.activeElement,
      suivi: racine.querySelector('#suivre[aria-pressed="true"]'), // « Suivre la tête » tirerait la caméra hors des vues du défi
    };
    avant.suivi?.click();
    D.mettrePause(true);
    D.carte?.(true);
    racine.classList.add('defi-actif');
    couche = document.createElement('div');
    couche.className = 'df';
    couche.setAttribute('role', 'dialog');
    couche.setAttribute('aria-modal', 'true');
    couche.setAttribute('aria-label', 'Défi sécurité');
    racine.appendChild(couche);
    if (calme.matches) couche.classList.add('calme');
    accueil();
  }
  function fermer() {
    if (!couche) return;
    finManche();
    ramener();
    couche.remove();
    couche = null;
    partie = null;
    racine.classList.remove('defi-actif');
    if (D && avant) {
      D.mettrePause(avant.pause);
      D.carte?.(false);
      if (avant.cible) D.sc.allerA(avant.pos, avant.cible, false, 1);
      else D.allerVue(D.m.vues[D.m.vueDepart]);
      if (avant.suivi?.getAttribute('aria-pressed') === 'false') avant.suivi.click();
    }
    // adresse …+defi : retirée sans relancer la simulation (pas d'événement hashchange)
    if (/\+defi\b/.test(location.hash)) history.replaceState(history.state, '', location.href.replace(/\+defi\b/, ''));
    (avant?.focus?.isConnected ? avant.focus : bouton)?.focus?.();
    avant = null;
  }

  // ------------------------------------------------------------ écrans
  // Chaque écran remplace le contenu de la couche ; « touches » reçoit le clavier.
  let touches = null;
  function ecran(html, cls, surClavier) {
    couche.className = `df ${cls}${calme.matches ? ' calme' : ''}${partie?.clavier ? ' clavier' : ''}`;
    couche.innerHTML = ponctuer(html);
    D.lire?.(''); // la voix ne finit pas l'écran d'avant
    touches = surClavier || null;
    const f = couche.querySelector('[data-focus]') || couche.querySelector('button');
    f?.focus({ preventScroll: true });
  }
  const barreHaut = () => {
    if (!partie) return '';
    const vies = Array.from({ length: VIES }, (_, i) => CASQUE(i < partie.vies)).join('');
    return `<div class="df-hud">
      <span class="df-manche">Manche <b>${Math.min(partie.i + 1, partie.manches.length)}</b>/${partie.manches.length}</span>
      <span class="df-vies" role="img" aria-label="${partie.vies} casque${partie.vies > 1 ? 's' : ''} sur ${VIES}">${vies}</span>
      <span class="df-score" aria-label="Score">${partie.score} pts</span>
      <button type="button" class="sm-btn df-quitter" data-quitter aria-label="Quitter le défi (Échap)" title="Quitter le défi (Échap)">${ICONES.fermer}</button>
    </div>`;
  };
  const brancherQuitter = () => couche.querySelectorAll('[data-quitter]').forEach((b) => b.addEventListener('click', fermer));

  function accueil() {
    const meilleur = lireMeilleur();
    ecran(`
      <div class="df-carte df-accueil">
        <button type="button" class="sm-btn df-quitter df-coin" data-quitter aria-label="Fermer (Échap)" title="Fermer (Échap)">${ICONES.fermer}</button>
        <p class="df-sur">${ICONES.bouclier} Formation santé-sécurité</p>
        <h2>Défi sécurité</h2>
        <p class="df-intro">${NB_MANCHES} manches courtes sur les consignes de la place de forage. Tu as 3 casques : une erreur en coûte un.</p>
        <ul class="df-types">
          <li>${ICONES.cible}<span><b>Touche le bon endroit</b>dans la scène</span></li>
          <li>${ICONES.choix}<span><b>Que fais-tu ?</b>une situation, trois choix</span></li>
          <li>${ICONES.arret}<span><b>Réflexe d'arrêt</b>moins de 3 secondes</span></li>
        </ul>
        <p class="df-meilleur">${meilleur ? `Meilleur score sur cet appareil : <b>${meilleur} pts</b>` : 'Environ 3 minutes. Plus tu réponds vite, plus tu gagnes de points.'}</p>
        <div class="df-actions">
          <button type="button" class="sm-btn primaire df-gros" data-commencer data-focus>Commencer</button>
        </div>
        <p class="df-clavier-aide">Clavier : Entrée pour commencer, 1-2-3 pour choisir, Espace pour l'arrêt, Échap pour quitter.</p>
      </div>`, 'df-centre', (k) => { if (k === 'Enter' || k === ' ') { commencer(); return true; } return false; });
    couche.querySelector('[data-commencer]').addEventListener('click', commencer);
    brancherQuitter();
  }

  /** Tire les manches d'une partie : le dead man et la porte toujours, un réflexe, une question de bon sens. */
  function tirer() {
    const q = choisir(CHOIX, 3);
    const bs = choisir(BON_SENS, 1)[0];
    return [
      { type: 'toucher', cle: 'deadman' },
      { type: 'choix', q: q[0] },
      { type: 'toucher', cle: 'porte' },
      { type: 'choix', q: q[1] },
      { type: 'reflexe', r: choisir(REFLEXES, 1)[0] },
      { type: 'choix', q: bs },
      { type: 'toucher', cle: 'console' },
      { type: 'choix', q: q[2] },
    ].slice(0, NB_MANCHES);
  }

  function commencer() {
    partie = { manches: tirer(), i: 0, score: 0, vies: VIES, bonnes: 0, revoir: [], debut: performance.now(), clavier: partie?.clavier || false };
    manche();
  }

  // ------------------------------------------------------------ manches
  let finSurImage = null, minuterie = null;
  function finManche() {
    finSurImage?.(); finSurImage = null;
    clearTimeout(minuterie); clearInterval(minuterie); minuterie = null;
  }

  function manche() {
    finManche();
    ramener();
    const M = partie.manches[partie.i];
    if (!M || partie.vies <= 0) { bilan(); return; }
    if (M.type === 'toucher') mancheToucher(M);
    else if (M.type === 'choix') mancheChoix(M);
    else mancheReflexe(M);
  }

  /** Bonus de rapidité : plein jusqu'à t0, nul à t1 (ms). */
  const bonus = (t, t0, t1) => Math.round(BONUS * Math.max(0, Math.min(1, 1 - (t - t0) / (t1 - t0))));

  /** revoir : [question, bonne réponse], rappelés au bilan quand la manche est manquée. */
  function repondre(bonne, { bonusPts = 0, explication, consigne, source, aValider, detail = '', revoir, danger = false }) {
    finManche();
    const pts = bonne ? POINTS + bonusPts : 0;
    if (bonne) { partie.score += pts; partie.bonnes++; vibrer(15); } else { partie.vies--; partie.revoir.push(revoir); vibrer([70, 50, 70]); }
    const fin = partie.vies <= 0;
    if (danger) detail = 'Une pièce en mouvement peut blesser gravement ou tuer.';
    const html = `
      <div class="df-retour ${bonne ? 'bonne' : 'mauvaise'}" role="status">
        <p class="df-verdict">${bonne ? 'Bonne réponse' : danger ? 'Non, c\'est dangereux' : fin ? 'Plus de casques' : 'Pas tout à fait'}
          <span>${bonne ? `+${POINTS}${bonusPts ? ` <small>+${bonusPts} rapidité</small>` : ''}` : danger && fin ? 'Plus de casques' : '−1 casque'}</span></p>
        ${detail ? `<p class="df-detail">${detail}</p>` : ''}
        <p class="df-explication">${esc(explication)}</p>
        ${consigne ? `<blockquote class="df-consigne"><span>Consigne</span>${esc(CONSIGNES[consigne])}</blockquote>` : ''}
        ${source ? `<p class="df-source">Source : ${esc(source)}</p>` : ''}
        ${aValider ? '<p class="df-avalider">Question de bon sens ajoutée, à valider par le formateur.</p>' : ''}
        <button type="button" class="sm-btn primaire df-gros" data-suite data-focus>${fin || partie.i + 1 >= partie.manches.length ? 'Voir le bilan' : 'Manche suivante'}</button>
      </div>`;
    // le retour s'ajoute à l'écran de la manche (la cible reste visible derrière)
    const zone = couche.querySelector('.df-zone-retour') || couche;
    zone.insertAdjacentHTML('beforeend', ponctuer(html));
    couche.classList.add('repondu');
    D.lire?.(`${bonne ? 'Bonne réponse.' : danger ? `Non, c'est dangereux. ${detail}` : 'Pas tout à fait.'} ${explication}`);
    couche.querySelectorAll('.df-hud').forEach((h) => h.outerHTML = barreHaut());
    brancherQuitter();
    // un toucher qui vient de répondre ne doit pas « cliquer » aussi le bouton apparu sous le doigt
    const tCree = performance.now();
    const suite = () => { if (performance.now() - tCree < 400) return; partie.i++; manche(); };
    couche.querySelector('[data-suite]').addEventListener('click', suite);
    const bSuite = couche.querySelector('[data-suite]');
    bSuite.focus({ preventScroll: true });
    bSuite.scrollIntoView?.({ block: 'nearest' }); // petit écran : le bouton reste visible
    touches = (k) => { if (k === 'Enter' || k === ' ') { suite(); return true; } return false; };
  }

  // (a) Touche le bon endroit
  function mancheToucher(M) {
    const T = TOUCHER[M.cle];
    const V = { ...VUES[M.cle], ...VUES[M.cle][D.id] }; // vue propre à la machine (DR1500-U), s'il y en a
    D.sc.allerA(V.pos, V.cible, false, 1);
    ecarter(V.pos, V.cible);
    const cibles = point(M.cle);
    // leurres pour le clavier : deux autres endroits de la scène visibles depuis la vue
    const autres = Object.keys(ENDROITS).filter((k) => k !== M.cle);
    const leurres = melanger(autres).map((k) => ({ k, p: point(k)[0] }));
    ecran(`
      ${barreHaut()}
      <div class="df-scene" data-scene aria-hidden="true"></div>
      <div class="df-consigne-haut">
        <p class="df-type">${ICONES.cible} Touche le bon endroit${T.aValider ? ' <i title="À valider par le formateur">★</i>' : ''}</p>
        <h2>${esc(T.titre)}</h2>
        <p>${esc(T.aide)}</p>
        <p class="df-clavier-aide">Au clavier : 1, 2 ou 3 (repères numérotés).</p>
      </div>
      <div class="df-marques" data-marques></div>
      <div class="df-zone-retour"></div>`, 'df-toucher', (k) => {
      if (/^[1-3]$/.test(k)) {
        if (!partie.clavier) { partie.clavier = true; couche.classList.add('clavier'); return true; }
        const c = choixClavier[Number(k) - 1];
        if (c) verifier(c.xy, c.bonne);
        return true;
      }
      if (k === 'Tab' && !partie.clavier) { partie.clavier = true; couche.classList.add('clavier'); }
      return false;
    });
    brancherQuitter();
    const t0 = performance.now() + (calme.matches ? 0 : 900); // la caméra se déplace pendant ~1 s
    const marques = couche.querySelector('[data-marques]');
    D.lire?.(`${T.titre}. ${T.aide}`);
    // repères numérotés (clavier) : la bonne cible et deux leurres visibles, dans un ordre mélangé
    let choixClavier = [];
    const placer = () => {
      const pc = cibles.map(projeter).find(Boolean);
      const pl = leurres.map((l) => projeter(l.p)).filter(Boolean);
      const liste = [];
      if (pc) liste.push({ xy: pc, bonne: true });
      pl.slice(0, 2).forEach((xy) => liste.push({ xy, bonne: false }));
      if (!choixClavier.length || choixClavier.length !== liste.length) {
        choixClavier = melanger(liste);
        marques.innerHTML = choixClavier.map((_, i) => `<span class="df-repere">${i + 1}</span>`).join('');
      } else {
        // garde l'ordre tiré, met à jour les positions
        const bon = liste.find((c) => c.bonne), mauv = liste.filter((c) => !c.bonne);
        let j = 0;
        choixClavier.forEach((c) => { const n = c.bonne ? bon : mauv[j++]; if (n) c.xy = n.xy; });
      }
      [...marques.children].forEach((el, i) => { const c = choixClavier[i]; el.style.transform = `translate(${c.xy.x}px, ${c.xy.y}px)`; });
    };
    finSurImage = D.sc.surImage(placer);
    let fini = false;
    const verifier = (xy, bonneClavier) => {
      if (fini) return;
      fini = true;
      const tol = Math.max(tactile.matches ? 90 : 60, racine.clientHeight * .075); // (grand écran : la même marge par rapport à l'objet)
      const proj = cibles.map(projeter).filter(Boolean);
      const dist = proj.length ? Math.min(...proj.map((p) => Math.hypot(p.x - xy.x, p.y - xy.y))) : Infinity;
      const bonne = bonneClavier ?? dist <= tol;
      const t = performance.now() - t0;
      // marque du toucher et anneau de la bonne cible, suivis pendant le retour (la caméra peut finir sa course)
      const scene = couche.querySelector('[data-scene]');
      scene.innerHTML = `<span class="df-touche ${bonne ? 'bonne' : 'mauvaise'}" style="transform:translate(${xy.x}px, ${xy.y}px)"></span>
        <span class="df-anneau"><b>${esc(ENDROITS[M.cle].nom)}</b></span>`;
      const anneau = scene.querySelector('.df-anneau');
      const suivre = () => { const p = cibles.map(projeter).find(Boolean); anneau.hidden = !p; if (p) anneau.style.transform = `translate(${p.x}px, ${p.y}px)`; };
      suivre();
      repondre(bonne, {
        bonusPts: bonne ? bonus(t, 2000, 10000) : 0,
        explication: T.explication, consigne: T.consigne, aValider: T.aValider,
        detail: bonne ? '' : `La bonne cible est entourée : ${esc(ENDROITS[M.cle].nom.toLowerCase())}.`,
        revoir: [`${T.titre}.`, T.explication],
      });
      couche.querySelector('[data-marques]')?.remove();
      finSurImage = D.sc.surImage(suivre);
    };
    // le toucher sur la scène : la couche couvre la vue 3D (la caméra ne tourne pas pendant la manche)
    // « click » (et non pointerdown) : le retour apparaît après le toucher, sans clic fantôme sur ses boutons
    couche.addEventListener('click', function toucher(ev) {
      if (fini || !couche?.classList.contains('df-toucher')) { couche?.removeEventListener('click', toucher); return; }
      if (ev.target.closest('button, .df-consigne-haut, .df-hud')) return;
      const r = racine.getBoundingClientRect();
      ev.preventDefault();
      couche.removeEventListener('click', toucher);
      verifier({ x: ev.clientX - r.left, y: ev.clientY - r.top });
    });
    // test (scripts d'essai) : position à l'écran de la bonne cible
    partie.cibleEcran = () => cibles.map(projeter).find(Boolean) || null;
  }

  // (b) Que fais-tu ?
  function mancheChoix(M) {
    const Q = M.q;
    const ordre = melanger(Q.choix.map((t, i) => ({ t, bonne: i === 0 })));
    ecran(`
      ${barreHaut()}
      <div class="df-carte df-question">
        <p class="df-type">${ICONES.choix} Que fais-tu ?${Q.aValider ? ' <i title="À valider par le formateur">★</i>' : ''}</p>
        <p class="df-situation">${esc(Q.situation)}</p>
        <h2>${esc(Q.question)}</h2>
        <div class="df-choix" role="group" aria-label="Choix de réponse">
          ${ordre.map((c, i) => `<button type="button" class="sm-btn df-choix-btn" data-i="${i}"${i === 0 ? ' data-focus' : ''}><kbd>${i + 1}</kbd><span>${esc(c.t)}</span></button>`).join('')}
        </div>
        <div class="df-zone-retour"></div>
      </div>`, 'df-centre df-q', (k) => {
      if (/^[1-3]$/.test(k)) { choisirRep(Number(k) - 1); return true; }
      return false;
    });
    brancherQuitter();
    D.lire?.(`${Q.situation} ${Q.question} ${ordre.map((c, i) => `Choix ${i + 1} : ${c.t}`).join('. ')}`);
    const t0 = performance.now();
    let fini = false;
    function choisirRep(i) {
      if (fini || !ordre[i]) return;
      fini = true;
      const bouts = couche.querySelectorAll('.df-choix-btn');
      bouts.forEach((b, j) => { b.disabled = true; if (ordre[j].bonne) b.classList.add('bonne'); else if (j === i) b.classList.add('mauvaise'); });
      repondre(ordre[i].bonne, {
        bonusPts: ordre[i].bonne ? bonus(performance.now() - t0, 3000, 12000) : 0,
        explication: Q.explication, consigne: Q.consigne, source: Q.source, aValider: Q.aValider, danger: Q.danger && !ordre[i].bonne,
        revoir: [`${Q.situation} ${Q.question}`, Q.choix[0]],
      });
    }
    couche.querySelectorAll('.df-choix-btn').forEach((b) => b.addEventListener('click', () => choisirRep(Number(b.dataset.i))));
  }

  // (c) Réflexe d'arrêt
  function mancheReflexe(M) {
    const R = M.r;
    ecran(`
      ${barreHaut()}
      <div class="df-reflexe">
        <p class="df-type">${ICONES.arret} Réflexe</p>
        <p class="df-situation">${esc(R.situation)}</p>
        <p class="df-ordre">${esc(R.ordre)}</p>
        <button type="button" class="df-arret" data-arret data-focus aria-label="Arrêt d'urgence (Espace)"><span>ARRÊT</span></button>
        <div class="df-temps" aria-hidden="true"><b></b></div>
        <p class="df-clavier-aide">Clavier : Espace</p>
        <div class="df-zone-retour"></div>
      </div>`, 'df-centre df-r', (k) => {
      if (k === ' ' || k === 'Enter') { arreter(); return true; }
      return false;
    });
    brancherQuitter();
    D.lire?.(R.situation);
    // le temps de lire la situation, puis le signal « ARRÊTE ! » : le chrono part avec lui (la lecture mangeait les 3 s,
    // et un double toucher sur « Manche suivante » gagnait la manche)
    let t0 = Infinity;
    partie.relancerChrono = () => { t0 = performance.now(); }; // scripts d'essai (captures lentes)
    const limite = () => racine.__defi?.limiteReflexe || LIMITE_REFLEXE; // (les scripts d'essai peuvent l'allonger)
    const jauge = couche.querySelector('.df-temps b');
    let fini = false;
    const tic = () => {
      if (document.hidden) return;
      const k = Math.min(1, Math.max(0, performance.now() - t0) / limite());
      if (performance.now() >= t0) couche.classList.add('signal');
      jauge.style.transform = `scaleX(${1 - k})`;
      if (k >= 1 && !fini) {
        fini = true;
        couche.querySelector('[data-arret]').disabled = true;
        repondre(false, { explication: R.explication, consigne: R.consigne, detail: 'Trop tard : plus de 3 secondes.', revoir: [`${R.situation} ${R.ordre}`, R.explication] });
      }
    };
    // page cachée (appel, écran éteint) : la manche s'arrête, et repart d'avant le signal au retour (le chrono courait sans que
    // personne voie le signal : un casque perdu)
    const lancer = () => {
      clearTimeout(minuterie);
      if (fini || document.hidden) return;
      const attente = 1500 + Math.random() * 1000;
      t0 = performance.now() + attente;
      couche.classList.remove('signal');
      // la boucle de rendu peut ralentir : une minuterie garantit la fin à 3 s après le signal
      minuterie = setTimeout(tic, attente + limite() + 30);
    };
    const finTic = D.sc.surImage(tic);
    document.addEventListener('visibilitychange', lancer);
    finSurImage = () => { finTic(); document.removeEventListener('visibilitychange', lancer); };
    lancer();
    function arreter() {
      if (fini || performance.now() < t0) return;
      fini = true;
      const t = performance.now() - t0;
      const b = couche.querySelector('[data-arret]');
      b.disabled = true; b.classList.add('appuye');
      repondre(true, {
        bonusPts: bonus(t, 400, limite()),
        explication: R.explication, consigne: R.consigne,
        detail: `Temps de réaction : <b>${(t / 1000).toFixed(2).replace('.', ',')} s</b> <small>(indicatif, sans valeur réglementaire)</small>`,
      });
    }
    couche.querySelector('[data-arret]').addEventListener('pointerdown', (ev) => { ev.preventDefault(); arreter(); });
    couche.querySelector('[data-arret]').addEventListener('click', arreter);
  }

  // ------------------------------------------------------------ bilan
  function bilan() {
    finManche();
    const P = partie;
    const temps = performance.now() - P.debut;
    const total = P.manches.length;
    const taux = P.bonnes / total;
    const ancien = lireMeilleur();
    const record = P.score > ancien;
    if (record) ecrire({ meilleur: P.score, le: new Date().toISOString().slice(0, 10) });
    const meilleur = Math.max(P.score, ancien);
    if (!P.emis) {
      P.emis = true;
      const detail = { points: P.score, score: P.score, raison: 'Défi sécurité', ...(taux >= 0.8 ? { badge: 'consignes' } : {}) };
      racine.dispatchEvent(new CustomEvent('sim:points', { detail }));
      P.gagnes = detail.gagnes; // points vraiment ajoutés au compteur (jeu.js)
    }
    const message = P.vies <= 0 ? 'Plus de casques : relis les consignes et réessaie.'
      : taux >= 0.8 ? 'Bravo : les consignes de la place de forage sont bien connues.'
        : 'Pas mal ! Rejoue pour connaître toutes les consignes.';
    ecran(`
      <div class="df-carte df-bilan">
        <p class="df-sur">${ICONES.bouclier} Défi sécurité · bilan</p>
        <h2>${P.score} pts${record && P.score > 0 ? ' <span class="df-record">Nouveau record</span>' : ''}</h2>
        <p class="df-intro">${message}${P.gagnes === 0 && P.score > 0 ? ' Bats ton meilleur score pour ajouter des points.' : ''}</p>
        <dl class="df-stats">
          <div><dt>Bonnes réponses</dt><dd>${P.bonnes} / ${total}</dd></div>
          <div><dt>Casques restants</dt><dd>${Math.max(0, P.vies)} / ${VIES}</dd></div>
          <div><dt>Temps</dt><dd>${duree(temps)}</dd></div>
          <div><dt>Meilleur score</dt><dd>${meilleur} pts</dd></div>
        </dl>
        ${taux >= 0.8 ? '<p class="df-badge">' + ICONES.bouclier + ' Badge « Consignes respectées » gagné</p>' : ''}
        ${P.revoir.length ? `<div class="df-revoir"><p>À revoir</p><ul>${P.revoir.map(([q, r]) => `<li>${esc(q)} <b>${esc(r)}</b></li>`).join('')}</ul></div>` : ''}
        <div class="df-rappel"><p>Les consignes</p><ul>${Object.values(CONSIGNES).map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div>
        <div class="df-actions">
          <button type="button" class="sm-btn primaire df-gros" data-rejouer data-focus>Rejouer</button>
          <button type="button" class="sm-btn df-gros" data-quitter>Retour à la simulation</button>
        </div>
      </div>`, 'df-centre df-fin', (k) => { if (k === 'Enter') { commencer(); return true; } return false; });
    couche.querySelector('[data-rejouer]').addEventListener('click', commencer);
    brancherQuitter();
  }

  // ------------------------------------------------------------ clavier (avant les raccourcis de l'écran)
  ecouter(window, 'keydown', (ev) => {
    if (!couche || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const k = ev.key === 'Spacebar' ? ' ' : ev.key;
    if (k === 'Tab') { touches?.(k); return; } // navigation entre les boutons
    // Entrée ou Espace sur un bouton déjà en focus : le bouton s'en charge (pas de double action)
    const surBouton = ev.target?.closest?.('button') && couche.contains(ev.target);
    if (k === 'Escape') fermer();
    else if (surBouton && (k === 'Enter' || k === ' ') && !ev.target.matches('[data-arret]')) { ev.stopImmediatePropagation(); return; }
    else touches?.(k);
    ev.preventDefault();
    ev.stopImmediatePropagation(); // les raccourcis de l'écran (Espace : lecture, 1-9 : vues…) restent muets
  }, true);

  // ------------------------------------------------------------ branchements
  ecouter(racine, 'sim:pret', (ev) => {
    D = ev.detail;
    if (!MACHINES_DEFI.includes(D.id)) { D = null; return; }
    ajouterBouton();
    const opts = decodeURIComponent(location.hash.slice(1)).split('+').slice(1);
    if (demande || opts.includes('defi')) { demande = false; ouvrir(); }
  });
  ecouter(racine, 'sim:defi-demande', () => ouvrir());
  ecouter(racine, 'sim:fermer', () => { finManche(); });
  // essais (scripts) : état de la partie
  racine.__defi = { ouvrir, fermer, get partie() { return partie; } };

  return () => {
    finManche();
    defaire.forEach((f) => f());
    couche?.remove();
    bouton?.remove();
    racine.classList.remove('defi-actif');
    delete racine.__defi;
  };
}
