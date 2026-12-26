// Mise en page du simulateur selon l'écran de l'appareil. Rien ici ne touche à la simulation.
// - Écran ERIS : sa largeur est bornée pour qu'il tienne entre la barre du haut et la console (rapport 16/10),
//   à sa taille normale comme agrandi (variables CSS --h-barre, --h-vue et --l-ecran-max) ; agrandi sur un écran bas
//   d'ordinateur, il prend la hauteur de la page entre les deux manettes (eris-entre, --l-ecran-entre).
// - Tablette et téléphone (≤ 900 px) : le choix de la pénétration, Son, Aide, Code QR, la langue et la case « libellés
//   en français » passent dans le tiroir des réglages (☰). Les éléments sont déplacés, jamais copiés : chacun garde
//   ses écouteurs.
// - Tablette, téléphone et portable à l'écran bas : le bandeau d'état passe dans la console ; rien ne flotte sur le mât
//   ni entre le mât et le toit.
// - Panneau de mission : étape en cours gardée visible, zone d'action (cause d'alarme, liste d'inspection,
//   alerte) dépliée et montrée, étape en cours rappelée sous le titre quand le panneau est replié.
// - Téléphone : le panneau reste replié sur l'étape en cours (et son action), pour laisser voir la machine ; ▸ le
//   déplie, l'étape suivante ou une manette tenue le replient.
// - Tablette en portrait : messages (toasts) sous le panneau de mission ; message de la console tronqué signalé par un fondu.
import { t, en } from './i18n.js';

const $ = (s) => document.querySelector(s);
const PETIT = matchMedia('(max-width: 900px)');
/** Écran bas d'ordinateur (portable de 590 px de haut) : la vue 3D n'a qu'environ 400 px. */
const BAS = matchMedia('(min-width: 901px) and (max-height: 760px)');
/** Téléphone, debout ou couché (mêmes seuils que sim.css et guide.js). */
const TELEPHONE = matchMedia('(max-width: 600px), (max-width: 900px) and (orientation: landscape)');
const COUCHE = matchMedia('(max-width: 900px) and (orientation: landscape)');

export function creerMiseEnPage() {
  const racine = document.documentElement;
  const vue = $('#vue'), barre = $('#barre'), boite = $('#ce-ecran-boite');

  // ---------------------------------------------------------------- place de l'écran ERIS
  let cadre = 45; // hauteur de la boîte moins celle de l'écran (barre « ERIS », marges, bordure)
  function mesurer() {
    const hBarre = barre.offsetHeight;
    racine.style.setProperty('--h-barre', `${hBarre}px`);
    racine.style.setProperty('--h-vue', `${vue.clientHeight}px`); // fenêtres en portrait : jamais sur la console
    const ecran = boite?.querySelector('.ce-ecran-in');
    if (boite?.offsetHeight && ecran?.offsetHeight) cadre = boite.offsetHeight - ecran.offsetHeight;
    // 6 px sous la barre, 10 px au-dessus de la console ; largeur = hauteur de l'écran × 1,6 + marges et bordure
    const place = vue.clientHeight - hBarre - 16 - cadre;
    const dessus = Math.max(140, Math.floor(place * 1.6 + 14));
    racine.style.setProperty('--l-ecran-max', `${dessus}px`);
    // Agrandi au-dessus de la console, l'écran ne gagnerait presque rien sur un écran bas (470 à 499 px de large pour
    // 1560 × 590). S'il y gagne, il prend alors la hauteur de la page entre les deux manettes : elles s'écartent sur les
    // côtés (250 px au moins chacune) et restent entières, l'arrêt d'urgence aussi (sim.css, eris-entre). 136 px :
    // colonne de l'arrêt d'urgence, marges et écarts de la console.
    const haut = $('#demo-barre')?.offsetHeight || 0;
    const entre = Math.floor(Math.min((window.innerHeight - haut - 24 - cadre) * 1.6 + 14, window.innerWidth - 2 * 250 - 136));
    racine.style.setProperty('--haut-demo', `${haut}px`);
    racine.style.setProperty('--l-ecran-entre', `${entre}px`);
    document.body.classList.toggle('eris-entre', !PETIT.matches && entre > Math.min(900, dessus) * 1.15);
    placerEtat();
  }

  // ---------------------------------------------------------------- bandeau d'état sur la vue 3D (ordinateur, tablette en paysage)
  // Le bandeau flotte en haut à droite et l'écran ERIS monte du bas à droite : si l'écran ERIS montait jusque sous le
  // bandeau, il le cacherait. Le bandeau passe alors à gauche de l'écran ERIS ;
  // s'il n'y a pas la place (panneau de mission à gauche), c'est l'écran ERIS qui se réduit pour rester sous le bandeau.
  // Jamais l'un sur l'autre. Écran ERIS agrandi : il passe par-dessus tout, au choix de l'opérateur.
  function placerEtat() {
    racine.style.removeProperty('--etat-droite');
    const etatEl = $('#etat');
    if (PETIT.matches || !boite || !etatEl || etatEl.parentNode !== vue || boite.classList.contains('grand')) return;
    const v = vue.getBoundingClientRect(), b = boite.getBoundingClientRect(), e = etatEl.getBoundingClientRect();
    if (!b.height || !e.height || b.top >= e.bottom + 6) return; // l'écran ERIS reste sous le bandeau
    const m = $('#mission')?.getBoundingClientRect();
    const gauche = m && m.width ? m.right + 8 : v.left + 8;
    if (b.left - 8 - e.width >= gauche) {
      racine.style.setProperty('--etat-droite', `${Math.round(v.right - b.left + 8)}px`);
      return;
    }
    // pas de place à gauche : écran ERIS réduit à la hauteur libre sous le bandeau (rapport 16/10, cadre compris)
    const haut = b.bottom - e.bottom - 6 - cadre;
    const l = Math.max(140, Math.floor(haut * 1.6 + 14));
    const actuel = parseFloat(racine.style.getPropertyValue('--l-ecran-max')) || Infinity;
    if (l < actuel) racine.style.setProperty('--l-ecran-max', `${l}px`);
  }
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => mesurer());
    ro.observe(vue); ro.observe(barre);
    // l'écran ERIS change de taille (agrandi, réduit) ; le bandeau change de largeur avec ses valeurs
    if (boite) { const re = new ResizeObserver(() => placerEtat()); re.observe(boite); if ($('#etat')) re.observe($('#etat')); }
  }
  window.addEventListener('resize', mesurer);

  // ---------------------------------------------------------------- messages (toasts) en portrait
  // sous le panneau de mission (ou sous la barre quand il est caché), jamais sur ses étapes ni sur ses réponses ;
  // suit le panneau quand il change de taille (replié, question d'alarme, étape suivante) : --toasts-top (sim.css)
  const panneau = $('#mission');
  function placerToasts() {
    const v = vue.getBoundingClientRect(), m = panneau?.getBoundingClientRect();
    const bas = m && m.height ? m.bottom : barre.getBoundingClientRect().bottom;
    racine.style.setProperty('--toasts-top', `${Math.round(Math.min(bas - v.top + 8, v.height - 60))}px`);
  }
  // Téléphone debout : « Reprendre à cette étape » et « Arrêter le scénario » vont au bas de la vue 3D (sim.css, pied-bas)
  // tant que l'étape leur laisse la place ; sinon (petit téléphone, longue étape), ils restent sous elle.
  function placerPied() {
    const p = $('#mission .m-pied');
    // la place choisie est gardée quand ils sont cachés (manette tenue) et entre les deux touchers ; sous une question, ils
    // ne se montrent que s'ils tiennent là
    if (!TELEPHONE.matches || !panneau.classList.contains('plie') || !(p?.offsetHeight || panneau.classList.contains('action')) || p.querySelector('[data-confirmer]')) return;
    panneau.classList.add('pied-bas');
    panneau.classList.toggle('pied-bas', getComputedStyle(p).position === 'fixed' && panneau.getBoundingClientRect().bottom + 6 <= p.getBoundingClientRect().top);
  }
  if (typeof ResizeObserver !== 'undefined' && panneau) {
    const ro = new ResizeObserver(() => { placerPied(); placerToasts(); placerEtat(); });
    ro.observe(panneau); ro.observe(vue); ro.observe(barre);
  }

  // ---------------------------------------------------------------- message de la console (hauteur fixe)
  // message plus long que sa zone : fondu en bas tant qu'il reste une suite ; un toucher montre la partie suivante,
  // puis revient au début (le défilement au doigt marche aussi : la barre de défilement n'apparaît pas au toucher)
  const msg = $('#ce-msg');
  if (msg) {
    const suite = () => msg.scrollHeight - msg.clientHeight - msg.scrollTop > 2;
    const majMsg = () => msg.classList.toggle('deborde', suite());
    new MutationObserver(() => { msg.scrollTop = 0; majMsg(); }).observe(msg, { childList: true, characterData: true, subtree: true });
    msg.addEventListener('scroll', majMsg, { passive: true });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(majMsg).observe(msg);
    msg.addEventListener('click', () => {
      if (msg.scrollHeight <= msg.clientHeight + 2) return;
      const ligne = parseFloat(getComputedStyle(msg).lineHeight) || 15;
      msg.scrollTop = suite() ? msg.scrollTop + msg.clientHeight - ligne : 0;
    });
  }

  // Un message de la vue 3D (blocage, contact, faute) s'efface au bout de quelques secondes, même si la machine reste
  // bloquée : la console en garde le texte, à relire jusqu'au message suivant.
  new MutationObserver((l) => {
    const d = l.flatMap((x) => [...x.addedNodes]).find((n) => n.isConnected && n.classList?.contains('toast'));
    if (d && msg) { msg.textContent = d.textContent; msg.className = d.className.replace('toast', 'ce-msg'); }
  }).observe($('#toasts'), { childList: true });
  /** Nouveau scénario (main.js, lancer) : les messages du précédent ne restent ni sur la vue 3D ni dans la console.
   *  garder : sauf le dernier (« Reprise à l'étape n… », donné juste avant). */
  function oublierMessages(garder = false) {
    for (const d of [...$('#toasts').children].slice(garder ? 1 : 0)) d.remove();
    if (msg) { msg.textContent = ''; msg.className = 'ce-msg'; }
  }

  // ---------------------------------------------------------------- bandeau d'état et tiroir des réglages
  const etat = $('#etat'), centre = $('.ce-centre'), toasts = $('#toasts');
  const tiroir = $('#tiroir'), corps = $('#tiroir-corps'), btnTiroir = $('#btn-tiroir');
  // éléments déplacés dans le tiroir, avec leur place d'origine (le nœud qui les suit ne bouge jamais)
  const reglages = ['#seg-vitesse', '#btn-son', '#btn-langue', '#btn-aide', '#btn-qr', '.ce-trad'].map((s) => $(s)).filter(Boolean)
    .map((e) => ({ e, parent: e.parentNode, suivant: e.nextSibling }));
  function placer() {
    const petit = PETIT.matches;
    // écran bas : au-dessus de la vue, les cases couvraient le haut du mât, là où l'on surveille le toit ; dans la
    // console, elles sont entre les deux manettes, sous le message
    if (petit || BAS.matches) { if (etat.parentNode !== centre) centre.insertBefore(etat, $('#ce-cles')); } else vue.insertBefore(etat, toasts);
    if (petit) for (const r of reglages) corps.appendChild(r.e);
    else for (const r of [...reglages].reverse()) r.parent.insertBefore(r.e, r.suivant);
    if (!petit) tiroir.hidden = true;
    mesurer();
  }
  btnTiroir.addEventListener('click', () => {
    const ouvrir = tiroir.hidden;
    document.querySelectorAll('.fenetre').forEach((f) => { f.hidden = true; });
    tiroir.hidden = !ouvrir;
  });
  // état du bouton ☰ : le tiroir se ferme aussi par ✕, Échap ou l'ouverture d'une autre fenêtre
  new MutationObserver(() => btnTiroir.setAttribute('aria-expanded', String(!tiroir.hidden)))
    .observe(tiroir, { attributes: true, attributeFilter: ['hidden'] });
  PETIT.addEventListener('change', placer);
  BAS.addEventListener('change', placer);
  placer();

  // ---------------------------------------------------------------- panneau de mission
  let partieVue = null, etapeVue = -1, extraVu = '';
  function plier(on) {
    const m = $('#mission');
    if (m.classList.contains('plie') === on) return;
    m.classList.toggle('plie', on);
    $('#m-plier')?.setAttribute('aria-expanded', String(!on));
  }
  // déplié à la main : l'étape en cours est montrée ; au téléphone, une manette tenue le replie (il couvre la machine)
  new MutationObserver((l) => {
    const li = $('#m-etapes li.cours');
    if (!li || panneau.classList.contains('plie')) return;
    if (TELEPHONE.matches || (l.some((x) => /\bplie\b/.test(x.oldValue)) && !$('#m-extra').firstElementChild)) montrer(panneau, li, 30);
  }).observe(panneau, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  $('#console').addEventListener('pointerdown', (e) => { if (TELEPHONE.matches && e.target.closest?.('.ce-pad')) plier(true); }, true);
  // manette tenue : le panneau ne garde que l'étape (sim.css, tenue) ; ses boutons reviennent quand on la lâche
  const manettes = [...document.querySelectorAll('#console .ce-pad')];
  const tenue = new MutationObserver(() => panneau.classList.toggle('tenue', manettes.some((m) => m.classList.contains('on'))));
  for (const m of manettes) tenue.observe(m, { attributes: true, attributeFilter: ['class'] });
  TELEPHONE.addEventListener('change', () => { if (TELEPHONE.matches) plier(true); });
  // Bilan fermé (✕, Échap, autre fenêtre) : « Revoir le bilan » le rouvre tel quel, à la place de « Arrêter le scénario »
  // qui ne sert plus (le contenu de la fenêtre reste dans la page jusqu'au bilan suivant).
  const stop = $('#m-stop'), revoir = document.createElement('button');
  Object.assign(revoir, { type: 'button', id: 'm-bilan', className: 'btn petit', hidden: true });
  stop.before(revoir);
  revoir.addEventListener('click', () => {
    const f = $('#resultat');
    document.querySelectorAll('.fenetre').forEach((x) => { x.hidden = x !== f; });
    f.tabIndex = -1; f.focus({ preventScroll: true });
  });
  // Téléphone couché : l'étape « zone à vérifier » et ses boutons ne tiennent pas au-dessus de la console ; le panneau
  // descend alors sur la manette gauche (sim.css), qui ne sert pas à cette étape. 20 px : ligne que le « ? » peut ajouter.
  function descendre() {
    panneau.classList.remove('descend', 'serre');
    panneau.classList.toggle('descend', TELEPHONE.matches && !!$('#m-extra.tete #m-zone') && panneau.clientHeight > 0 && panneau.scrollHeight > panneau.clientHeight - 20);
  }
  // Téléphone couché, longue étape : « Reprendre à cette étape » passait à moitié sous le bas du panneau ; le texte de l'étape
  // se resserre alors (sim.css, serre). Suit aussi la ligne que le « ? » de la bulle ajoute après coup.
  function serrer() {
    const replie = COUCHE.matches && panneau.matches('.plie:not(.action):not(.descend)');
    if (!replie && !panneau.classList.contains('serre')) return;
    panneau.classList.remove('serre');
    panneau.classList.toggle('serre', replie && panneau.scrollHeight > panneau.clientHeight + 1);
  }
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(serrer).observe($('#m-etapes'));
  window.addEventListener('resize', () => { placerPied(); descendre(); serrer(); rappeler(); });
  /** Hauteur que les boutons collés au bas du panneau couvrent (0 : panneau replié). */
  const pied = () => { const p = $('#mission .m-pied'); return p && getComputedStyle(p).position === 'sticky' ? p.offsetHeight : 0; };
  /** Fait défiler le panneau (lui seul, pas la page) pour montrer el sous l'en-tête collant, s'il n'y est pas déjà.
   *  bas : place gardée dessous (le « ? » de la bulle, posé ensuite, peut ajouter une ligne à l'étape). */
  function montrer(m, el, marge = 8, bas = 4) {
    const mr = m.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (!mr.height || !r.height) return; // panneau caché : rien à mesurer
    const haut = mr.top + ($('#mission .m-tete')?.offsetHeight || 0) + marge;
    if (r.top >= haut && r.bottom <= mr.bottom - pied() - bas) return; // déjà visible
    m.scrollTop = Math.max(0, m.scrollTop + r.top - haut);
  }
  /** Rappel de l'étape en cours juste sous le titre (sim.css, rappel) quand elle ne tient plus au-dessus des boutons du
   *  bas : la zone d'action, en tête du panneau, la pousse ; au lancement, c'est une longue description (écran bas). */
  function rappeler() {
    const li = $('#m-etapes li.cours'), lancement = etapeVue === 0 && !TELEPHONE.matches;
    panneau.classList.remove('rappel');
    const cachee = !!li && li.offsetTop + li.offsetHeight > panneau.clientHeight - pied() - 30;
    panneau.classList.toggle('rappel', /\b(diag|insp-liste|alerte)\b/.test(extraVu) || (cachee && (!!extraVu || lancement)));
  }
  /** À appeler après chaque mise à jour du panneau (main.js, majMission). */
  function mission(partie, def) {
    const m = $('#mission');
    if (!m || !partie || !def) return;
    // nouvelle partie (premier scénario, Recommencer, Suivant, choix au menu) : panneau en haut, titre, chrono et
    // description visibles ; l'étape en cours (la première) y est déjà. Téléphone : replié sur l'étape en cours, à
    // chaque partie et à chaque étape.
    if (TELEPHONE.matches && (partie !== partieVue || partie.etape !== etapeVue)) plier(true);
    if (partie !== partieVue) { partieVue = partie; etapeVue = partie.etape; extraVu = ''; m.scrollTop = 0; }
    // numéro de l'étape en cours : les étapes cachées d'un panneau replié ne comptent pas dans la numérotation
    stop.hidden = !!partie.fini; revoir.hidden = !partie.fini;
    const texteRevoir = t('revoir_bilan');
    if (revoir.textContent !== texteRevoir) revoir.textContent = texteRevoir;
    const enCours = $('#m-etapes li.cours');
    if (enCours && enCours.value !== partie.etape + 1) enCours.value = partie.etape + 1;
    m.classList.toggle('avance', partie.etape > 0);
    const n = def.etapes.length, e = def.etapes[partie.etape];
    $('#m-cours').textContent = e ? `${t('etape_n', partie.etape + 1, n)}${en() ? ':' : ' :'} ${t(e.t)}` : '';
    // zone d'action nouvelle (cause d'alarme, liste d'inspection, alerte, bouton de l'étape : zone vérifiée, vanne,
    // signalement) : panneau déplié, zone montrée
    const extra = $('#m-extra').firstElementChild;
    const cle = !extra ? '' : /^m-(zone|vanne|signaler|corriger|cadenas|purger|retirer|feu-viser|feu-signaler)\b/.test(extra.id) ? `#${extra.id}`
      : /\b(diag|insp-liste|alerte)\b/.test(extra.className) ? extra.className : '';
    // question de la cause d'alarme : en paysage sur téléphone, le panneau descend alors sur la console (sim.css)
    m.classList.toggle('action', /\bdiag\b/.test(cle));
    if (cle && cle !== extraVu) {
      // téléphone : l'action (question, bouton) se montre sous l'étape, panneau replié (sim.css)
      if (!TELEPHONE.matches) plier(false);
      m.scrollTop = 0;
    } else if (partie.etape !== etapeVue) {
      // étape suivante : le panneau ne défile que si elle sort de sa zone visible
      if (cle) m.scrollTop = 0; else if (enCours) montrer(m, enCours, 30, 30);
    }
    extraVu = cle; etapeVue = partie.etape;
    placerPied();
    descendre();
    serrer();
    rappeler();
  }

  // ---------------------------------------------------------------- navigateurs sans « :has() » (iPadOS avant 15.4, Chrome avant 105)
  // ils ignorent les règles de sim.css qui l'emploient ; pour eux seulement, ces classes de body donnent les mêmes états
  if (!window.CSS?.supports?.('selector(:has(*))')) {
    const ouvert = (sel) => [...document.querySelectorAll(sel)].some((x) => !x.hidden);
    const poser = () => {
      for (const [nom, sel] of [['mission', '#mission'], ['action', '#mission.action'], ['point', '#point'], ['fenetre', '#menu, #aide, #resultat'], ['hors-ligne', '#hors-ligne'], ['reprise', '#m-reprise']]) document.body.classList.toggle(`ouvert-${nom}`, ouvert(sel));
    };
    new MutationObserver(poser).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
    new MutationObserver(poser).observe(panneau, { attributes: true, attributeFilter: ['class'] });
    poser();
  }

  // ---------------------------------------------------------------- textes (changement de langue)
  function majTextes() {
    btnTiroir.setAttribute('aria-label', t('reglages'));
    btnTiroir.title = t('reglages');
    tiroir.querySelector('.fermer')?.setAttribute('aria-label', t('fermer'));
    mesurer();
  }

  return { mesurer, mission, majTextes, oublierMessages };
}
