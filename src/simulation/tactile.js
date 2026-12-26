// Interface adaptée à l'appareil (téléphone debout ou couché, tablette, ordinateur), posée par-dessus l'écran de
// simulation (ecran.js) sans toucher à son état : on déplace au plus quelques éléments existants (avec leurs
// écouteurs) et on les remet en place quand l'écran change de forme ou que la simulation se ferme.
//   - téléphone (debout ou couché) : la rangée « vitesse + vues + outils » qui défilait de côté est rangée dans un
//     tiroir « Vues et outils » (grandes tuiles) ; il se ferme d'un glissement, d'un toucher à côté ou par Échap ;
//   - téléphone couché : commandes sur les côtés, la vue 3D reste dégagée au centre (tactile.css) ;
//   - tablette et ordinateur de moins de 1700 px : les vues se regroupent dans un menu « Vue : … » ;
//   - écran tactile : léger retour par vibration sur les boutons, pas de zoom de la page par double toucher ;
//   - vue 3D : un double toucher (ou double clic) revient à la vue de départ.
import './tactile.css';
import { ponctuer } from './outils.js';

const COMPACT = '(max-width: 720px), (max-height: 500px)';
const MENU_VUES = '(min-width: 721px) and (max-width: 1699px) and (min-height: 501px)';

const ICONE_OUTILS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
const ICONE_FERMER = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICONE_BAS = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';

/** Installe l'interface adaptée sur la racine .sm-sim ; rend une fonction qui retire tout. */
export function installerTactile(racine) {
  if (!racine) return () => {};
  const $ = (s) => racine.querySelector(s);
  const fins = [];
  const ecouter = (cible, type, f, opt) => { cible.addEventListener(type, f, opt); fins.push(() => cible.removeEventListener(type, f, opt)); };
  const media = (q, f) => { const mq = matchMedia(q); const g = () => f(mq.matches); mq.addEventListener('change', g); fins.push(() => mq.removeEventListener('change', g)); g(); return mq; };
  const tactile = matchMedia('(pointer: coarse)').matches;
  let detail = null; // commandes données par ecran.js (événement sim:pret)

  racine.classList.add('tc');
  fins.push(() => racine.classList.remove('tc', 'tc-compact', 'tc-menu-vues', 'tc-tiroir-ouvert'));

  // ---------------------------------------------------------------- déplacements d'éléments (et retour en place)
  const deplaces = [];
  const deplacer = (el, dest) => {
    if (!el || el.parentNode === dest) return;
    deplaces.push({ el, parent: el.parentNode, suivant: el.nextSibling });
    dest.appendChild(el);
  };
  const remettre = () => {
    for (let i = deplaces.length - 1; i >= 0; i--) {
      const { el, parent, suivant } = deplaces[i];
      if (suivant && suivant.parentNode === parent) parent.insertBefore(el, suivant); else parent.appendChild(el);
    }
    deplaces.length = 0;
  };
  fins.push(remettre);

  // ---------------------------------------------------------------- tiroir « Vues et outils » (téléphone)
  const commandes = $('.sm-commandes');
  const bOutils = document.createElement('button');
  bOutils.type = 'button';
  bOutils.className = 'sm-btn tc-outils';
  bOutils.id = 'tcOutils';
  bOutils.setAttribute('aria-expanded', 'false');
  bOutils.setAttribute('aria-controls', 'tcTiroir');
  bOutils.setAttribute('aria-haspopup', 'dialog');
  bOutils.innerHTML = `${ICONE_OUTILS}<span>Vues et outils</span><b class="tc-badge" id="tcVitesse" aria-hidden="true"></b>`;

  const voile = document.createElement('div');
  voile.className = 'tc-voile';
  voile.hidden = true;
  const tiroir = document.createElement('section');
  tiroir.className = 'tc-tiroir';
  tiroir.id = 'tcTiroir';
  tiroir.setAttribute('role', 'dialog');
  tiroir.setAttribute('aria-modal', 'false');
  tiroir.setAttribute('aria-labelledby', 'tcTitre');
  tiroir.hidden = true;
  tiroir.innerHTML = `
    <div class="tc-poignee" aria-hidden="true"><i></i></div>
    <div class="tc-tiroir-tete"><h2 id="tcTitre">Vues et outils</h2>
      <button type="button" class="sm-btn sm-icone tc-fermer" aria-label="Fermer">${ICONE_FERMER}</button></div>
    <div class="tc-tiroir-corps">
      <h3 class="tc-rubrique">Vue</h3><div class="tc-tuiles tc-vues"></div>
      <h3 class="tc-rubrique">Outils</h3><div class="tc-tuiles tc-boites"></div>
      <h3 class="tc-rubrique tc-r-vitesse">Vitesse du forage</h3><div class="tc-tuiles tc-vitesse"></div>
    </div>`;
  racine.append(voile, tiroir);
  fins.push(() => { voile.remove(); tiroir.remove(); bOutils.remove(); });

  let ouvert = false;
  function ouvrirTiroir(on) {
    if (on === ouvert) return;
    ouvert = on;
    tiroir.style.transform = '';
    if (on) {
      voile.hidden = false; tiroir.hidden = false;
      // une image plus tard : la transition d'entrée part de la position cachée
      requestAnimationFrame(() => racine.classList.add('tc-tiroir-ouvert'));
      (tiroir.querySelector('.tc-vues .sm-btn, .tc-tuiles .sm-btn:not([hidden])') || tiroir.querySelector('.tc-fermer')).focus({ preventScroll: true });
    } else {
      racine.classList.remove('tc-tiroir-ouvert');
      voile.hidden = true;
      setTimeout(() => { if (!ouvert) tiroir.hidden = true; }, 220);
      if (tiroir.contains(document.activeElement)) bOutils.focus({ preventScroll: true });
    }
    bOutils.setAttribute('aria-expanded', String(on));
  }
  ecouter(bOutils, 'click', () => ouvrirTiroir(!ouvert));
  ecouter(voile, 'click', () => ouvrirTiroir(false));
  ecouter(tiroir.querySelector('.tc-fermer'), 'click', () => ouvrirTiroir(false));
  // fin d'étape avec une question du quiz : le tiroir la cacherait, il se ferme
  ecouter(racine, 'sim:etape', () => { if ($('#quizCarte')?.hidden === false) ouvrirTiroir(false); });
  ecouter(racine, 'sim:fin', () => ouvrirTiroir(false)); // (carte de la fin de la séquence)
  // un choix de vue ou un outil referme le tiroir pour laisser voir le résultat ; la vitesse le laisse ouvert
  ecouter(tiroir, 'click', (ev) => {
    const b = ev.target.closest('.sm-btn');
    if (!b || b.classList.contains('tc-fermer') || b.closest('.tc-vitesse')) return;
    if (b.closest('.tc-vues') || b.closest('.tc-boites')) setTimeout(() => ouvrirTiroir(false), 120);
  });

  // glisser vers le bas (debout) ou vers la droite (couché) pour fermer
  let geste = null;
  ecouter(tiroir, 'touchstart', (ev) => {
    if (ev.touches.length !== 1) { geste = null; return; }
    const t = ev.touches[0];
    geste = { x: t.clientX, y: t.clientY, d: 0, actif: false, cote: matchMedia('(max-height: 500px)').matches };
  }, { passive: true });
  ecouter(tiroir, 'touchmove', (ev) => {
    if (!geste) return;
    const t = ev.touches[0];
    const dx = t.clientX - geste.x, dy = t.clientY - geste.y;
    const corps = tiroir.querySelector('.tc-tiroir-corps');
    if (!geste.actif) {
      const d = geste.cote ? dx : dy, autre = geste.cote ? dy : dx;
      // on prend la main seulement pour un geste franc dans le bon sens, et si le contenu est en haut
      if (d > 10 && d > Math.abs(autre) * 1.2 && (geste.cote || corps.scrollTop <= 0)) geste.actif = true;
      else if (Math.abs(dx) > 10 || Math.abs(dy) > 10) { geste = null; return; } else return;
    }
    if (ev.cancelable) ev.preventDefault();
    geste.d = Math.max(0, geste.cote ? dx : dy);
    tiroir.style.transition = 'none';
    tiroir.style.transform = geste.cote ? `translateX(${geste.d}px)` : `translateY(${geste.d}px)`;
  }, { passive: false });
  const finGeste = () => {
    if (!geste) return;
    const { actif, d, cote } = geste;
    geste = null;
    if (!actif) return;
    tiroir.style.transition = '';
    const taille = cote ? tiroir.offsetWidth : tiroir.offsetHeight;
    if (d > Math.min(110, taille * 0.3)) ouvrirTiroir(false);
    else tiroir.style.transform = '';
    // le doigt levé après un glissement ne doit pas « cliquer » une tuile
    const bloquer = (e) => { e.stopPropagation(); e.preventDefault(); };
    tiroir.addEventListener('click', bloquer, { capture: true, once: true });
    setTimeout(() => tiroir.removeEventListener('click', bloquer, { capture: true }), 350);
  };
  ecouter(tiroir, 'touchend', finGeste);
  ecouter(tiroir, 'touchcancel', finGeste);

  // vitesse en cours sur le bouton (×60…)
  const majBadge = () => {
    const b = racine.querySelector('#accel [aria-pressed="true"]');
    const badge = bOutils.querySelector('#tcVitesse');
    badge.textContent = b && !$('#vitesse')?.hidden ? b.textContent : '';
    badge.hidden = !badge.textContent;
  };
  const accel = $('#accel');
  if (accel && typeof MutationObserver !== 'undefined') {
    const mo = new MutationObserver(majBadge);
    mo.observe(accel, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed'] });
    fins.push(() => mo.disconnect());
  }

  // passage en mode téléphone : la rangée qui défilait va dans le tiroir ; retour en place sinon
  function compact(on) {
    racine.classList.toggle('tc-compact', on);
    if (on) {
      menuVues(false);
      const vues = $('.sm-vues');
      deplacer($('#vues'), tiroir.querySelector('.tc-vues'));
      if (vues) [...vues.children].forEach((el) => deplacer(el, tiroir.querySelector('.tc-boites')));
      deplacer($('#accel'), tiroir.querySelector('.tc-vitesse'));
      tiroir.querySelector('.tc-r-vitesse').hidden = !!$('#vitesse')?.hidden;
      if (commandes && bOutils.parentNode !== commandes) commandes.appendChild(bOutils);
    } else {
      ouvrirTiroir(false);
      tiroir.hidden = true;
      remettre();
      bOutils.remove();
    }
    majBadge();
  }

  // ---------------------------------------------------------------- menu des vues (tablette, ordinateur de moins de 1700 px)
  const bMenu = document.createElement('button');
  bMenu.type = 'button';
  bMenu.className = 'sm-btn tc-menu-btn';
  bMenu.setAttribute('aria-expanded', 'false');
  bMenu.setAttribute('aria-controls', 'vues');
  bMenu.title = 'Choisir la vue (touches 1 à 9)';
  bMenu.innerHTML = `<span>Vue : <b id="tcVueNom"></b></span>${ICONE_BAS}`;
  fins.push(() => bMenu.remove());
  let menuOuvert = false;
  const ouvrirMenu = (on) => {
    menuOuvert = on;
    racine.classList.toggle('tc-menu-ouvert', on);
    bMenu.setAttribute('aria-expanded', String(on));
    if (on) racine.querySelector('#vues .sm-btn')?.focus({ preventScroll: true });
  };
  fins.push(() => racine.classList.remove('tc-menu-ouvert'));
  ecouter(bMenu, 'click', () => ouvrirMenu(!menuOuvert));
  ecouter(document, 'pointerdown', (ev) => { if (menuOuvert && !ev.target.closest?.('#vues, .tc-menu-btn')) ouvrirMenu(false); });
  ecouter(racine, 'click', (ev) => { if (menuOuvert && ev.target.closest('#vues [data-vue]')) ouvrirMenu(false); });
  const nomVue = (k) => {
    const b = racine.querySelector(`#vues [data-vue="${k}"]`);
    bMenu.querySelector('#tcVueNom').textContent = b ? b.textContent : '';
    racine.querySelectorAll('#vues [data-vue]').forEach((x) => x.classList.toggle('tc-courante', x === b));
  };
  ecouter(racine, 'sim:vue', (ev) => nomVue(ev.detail?.cle));
  function menuVues(on) {
    on = on && !racine.classList.contains('tc-compact');
    racine.classList.toggle('tc-menu-vues', on);
    const vues = $('.sm-vues');
    if (on && vues && bMenu.parentNode !== vues) vues.insertBefore(bMenu, vues.firstChild);
    if (!on) { ouvrirMenu(false); bMenu.remove(); }
  }

  media(COMPACT, compact);
  media(MENU_VUES, menuVues);

  // ---------------------------------------------------------------- Échap : ferme d'abord le tiroir ou le menu
  ecouter(window, 'keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (ouvert) ouvrirTiroir(false);
    else if (menuOuvert) { ouvrirMenu(false); bMenu.focus(); } else return;
    ev.preventDefault();
    ev.stopPropagation();
  }, { capture: true });

  // ---------------------------------------------------------------- écran tactile : petite vibration au toucher
  if (tactile && typeof navigator.vibrate === 'function') {
    ecouter(racine, 'click', (ev) => {
      const b = ev.target.closest('button, a.sm-btn, .sm-retour');
      if (b && !b.disabled) { try { navigator.vibrate(10); } catch { /* refusé par le navigateur */ } }
    });
  }

  // ---------------------------------------------------------------- vue 3D : double toucher = vue de départ
  const vue = $('#vue');
  const recentrer = () => { if (detail && !detail.demo && detail.m?.vueDepart) detail.vue(detail.m.vueDepart); };
  if (vue) {
    const doigts = new Map();
    let multi = false, dernier = null;
    ecouter(vue, 'pointerdown', (ev) => {
      if (ev.pointerType !== 'touch') return;
      doigts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, t: ev.timeStamp });
      if (doigts.size > 1) { multi = true; dernier = null; }
    });
    const lever = (ev) => {
      const d = doigts.get(ev.pointerId);
      if (!d) return;
      doigts.delete(ev.pointerId);
      const toucher = !multi && ev.type === 'pointerup' && ev.timeStamp - d.t < 280 && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 12;
      if (doigts.size === 0) multi = false;
      if (!toucher) { dernier = null; return; }
      const t = ev.timeStamp;
      if (dernier && t - dernier.t < 350 && Math.hypot(ev.clientX - dernier.x, ev.clientY - dernier.y) < 40) { dernier = null; recentrer(); } else dernier = { t, x: ev.clientX, y: ev.clientY };
    };
    ecouter(vue, 'pointerup', lever);
    ecouter(vue, 'pointercancel', lever);
    ecouter(vue, 'dblclick', (ev) => { ev.preventDefault(); recentrer(); });
  }
  // l'aide le signale
  const gestes = $('.sm-gestes');
  if (gestes) {
    const li = document.createElement('li');
    li.className = 'tc-geste';
    li.innerHTML = ponctuer(`<b>Recentrer</b><span>${tactile ? 'Toucher deux fois la vue' : 'Double-clic sur la vue'} : retour à la vue de départ</span>`);
    const etapes = [...gestes.children].at(-1);
    gestes.insertBefore(li, etapes || null);
    fins.push(() => li.remove());
  }

  // ---------------------------------------------------------------- commandes de l'écran, une fois la scène prête
  ecouter(racine, 'sim:pret', (ev) => {
    detail = ev.detail;
    nomVue(detail.vueOuverture || detail.m?.vueDepart);
    tiroir.querySelector('.tc-r-vitesse').hidden = !!$('#vitesse')?.hidden;
    majBadge();
  });

  return () => {
    for (let i = fins.length - 1; i >= 0; i--) { try { fins[i](); } catch { /* déjà retiré */ } }
  };
}
