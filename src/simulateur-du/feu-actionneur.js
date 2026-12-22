// Actionneur du système extincteur automatique sur la console ERIS à l'écran (manuel p. 121, repère 5), à côté de
// l'arrêt d'urgence comme sur la télécommande. Un couvercle rouge le protège : le soulever, puis tenir l'interrupteur
// 5 secondes (p. 54). Souris, doigt, ou touche F (Entrée aussi quand le bouton a le focus). Ce que le geste déclenche
// est dans feu.js.
//
// La barre du bouton se remplit pendant le maintien (une transition, sans boucle). Le couvercle soulevé le reste.
import { TENIR, actionneur } from './feu.js';
import { t } from './i18n.js';
import './feu.css';

const e = (fr, en) => ({ fr, en });
const NOM = e('Actionneur du système extincteur', 'Fire suppression system actuator');
const TEXTE = { ferme: e('Extincteur', 'Fire system'), ouvert: e('Tenir 5 s', 'Hold 5 s'), actif: e('Activé', 'Activated') };
const AIDE = {
  ferme: e('couvercle fermé, le soulever d’abord (touche F)', 'cover closed, lift it first (F key)'),
  ouvert: e('couvercle ouvert, tenir l’interrupteur 5 secondes (touche F)', 'cover open, hold the switch for 5 seconds (F key)'),
  actif: e('système activé', 'system activated'),
};

/**
 * Pose le bouton après apres. s : état de la console ERIS ; geste(nom) : 'couvercle', 'bref' ou 'actionner' (feu.js,
 * gesteActionneur) ; permis(ev) : la touche F est-elle à la console ? Renvoie { maj }.
 */
export function creerActionneur({ apres, s, geste, permis = () => true }) {
  const b = document.createElement('button');
  b.type = 'button'; b.id = 'ce-feu'; b.className = 'ce-feu';
  b.innerHTML = '<i class="ce-feu-c" aria-hidden="true"></i><i class="ce-feu-p" aria-hidden="true">🧯</i><span></span>';
  apres.after(b);

  let minuterie = 0, t0 = 0, neuf = false;
  const finir = () => { clearTimeout(minuterie); minuterie = 0; b.classList.remove('tenu'); };
  const actionner = () => { finir(); geste('actionner'); maj(); };
  // quand : heure de l'appui ou du lâcher (ev.timeStamp), même si la page était occupée
  function appuyer(quand) {
    finir();
    // le même appui ne soulève pas le couvercle et n'actionne pas : le lâcher d'abord
    if (!actionneur(s).ouvert) { neuf = true; geste('couvercle'); maj(); return; }
    if (actionneur(s).actif) { geste('actionner'); return; }
    t0 = quand;
    b.classList.add('tenu');
    minuterie = setTimeout(actionner, TENIR * 1000);
  }
  function lacher(quand) {
    neuf = false;
    if (!minuterie) return;
    // appareil lent : la minuterie peut passer après le lâcher ; le temps réellement tenu fait foi
    if (quand - t0 >= TENIR * 1000) { actionner(); return; }
    finir();
    geste('bref');
  }
  b.addEventListener('pointerdown', (ev) => {
    if (ev.button > 0) return;
    ev.preventDefault();
    try { b.setPointerCapture(ev.pointerId); } catch { /* pointeur déjà relâché */ }
    appuyer(ev.timeStamp);
  });
  for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, (ev) => lacher(ev.timeStamp));
  b.addEventListener('contextmenu', (ev) => ev.preventDefault());   // appui long au doigt
  // clavier : F, ou Entrée sur le bouton (Espace reste l'arrêt d'urgence, console.js)
  const touche = (ev) => ev.code === 'KeyF' || ((ev.code === 'Enter' || ev.code === 'NumpadEnter') && ev.target === b);
  window.addEventListener('keydown', (ev) => {
    if (!touche(ev) || ev.ctrlKey || ev.metaKey || ev.altKey || !permis(ev)) return;
    ev.preventDefault();
    if (!ev.repeat && !neuf && !minuterie) appuyer(ev.timeStamp);
  });
  window.addEventListener('keyup', (ev) => { if (touche(ev)) lacher(ev.timeStamp); });
  // fenêtre qui perd le focus : la touche ou le doigt n'est plus tenu
  window.addEventListener('blur', () => { neuf = false; if (minuterie) { finir(); geste('bref'); } });

  let vu = '';
  /** Couvercle, texte et nom du bouton, d'après l'état de la console (réécrits seulement s'ils changent). */
  function maj() {
    const X = actionneur(s), k = X.actif ? 'actif' : X.ouvert ? 'ouvert' : 'ferme', nom = `${t(NOM)} : ${t(AIDE[k])}`;
    if (!X.ouvert && minuterie) finir();   // scénario relancé pendant l'appui : couvercle de nouveau fermé
    if (vu === nom) return;
    vu = nom;
    b.dataset.etat = k;
    b.querySelector('span').textContent = t(TEXTE[k]);
    b.title = nom; b.setAttribute('aria-label', nom);
    b.setAttribute('aria-pressed', String(X.actif));
  }
  maj();
  return { maj };
}
