// Console ERIS à l'écran : écran de la console (copies d'écran du manuel), deux manettes avec leurs boutons de
// tête, touche Mode, interrupteur marche/arrêt et arrêt d'urgence. Souris, doigt (tactile) et clavier.
//
// Clavier : manette gauche W A S D ; manette droite flèches ; touche Mode : Q (maintenue, ou appui bref = verrouillée) ;
// boutons de la manette gauche 1 à 5 (HG, HD, MG, MD, B) ; manette droite 6 à 0 (HG, HD, MG, MD, B), E (côté) ;
// Tram Enable (bouton du bas de la manette gauche en mode TRAM) : 5 maintenue, ou appui bref = verrouillé ;
// arrêt d'urgence : barre d'espace ; actionneur du système extincteur : F (feu-actionneur.js) ; marche/arrêt : P.
//
// Tram Enable est une commande de maintien en marche (p. 40) : il n'agit que tant qu'il est tenu (p. 138), comme la
// touche Mode. Au doigt : appui sur le bouton, relâché au lever (ou si le navigateur annule l'appui) ;
// clavier : touche 5 tenue, relâchée au lâcher de la touche ou quand la fenêtre perd le focus. Au doigt : un doigt sur
// Tram Enable, un autre sur la manette. À la souris, on ne peut pas tenir un bouton et glisser la manette : un clic le
// verrouille enfoncé (un second le relâche), de même qu'un appui bref sur 5.
//
// Course de la manette (s.ampli) : une manette ERIS est proportionnelle, la section du distributeur s'ouvre en
// proportion de la course. Au doigt ou à la souris, la course est la distance au centre au-delà de la zone morte
// (35 %) ; au clavier, elle monte de 15 % à 100 % en 1,5 s de maintien (un appui bref = un petit mouvement).
import { T, BOUTON } from '../ui/features/prise-en-main/eris.js';
import { ecran, court } from '../ui/features/prise-en-main/ecran.js';
import { morph } from './morph.js';
import { t, en } from './i18n.js';
import { creerActionneur } from './feu-actionneur.js';

const POS = ['HG', 'HD', 'MG', 'MD', 'B'];
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** extincteur(geste) : geste sur l'actionneur du système extincteur (feu.js, gesteActionneur). */
export function creerConsole(el, eris, { alarmes, img, apresAction = () => {}, son = () => {}, extincteur = () => {} }) {
  const s = eris.s;
  let ecranFr = false;

  el.innerHTML = `
    <div class="ce-cote ce-g">
      <button type="button" class="ce-estop" id="ce-estop" aria-pressed="false"><span></span></button>
      <button type="button" class="ce-power" id="ce-power" aria-pressed="false"><i aria-hidden="true"></i><span></span></button>
    </div>
    <div class="ce-manette" data-side="L">
      <div class="ce-tete">${POS.map((p) => `<button type="button" class="ce-b" data-side="L" data-pos="${p}"></button>`).join('')}
        <button type="button" class="ce-b ce-c" data-side="L" data-pos="C" aria-pressed="false"></button></div>
      <div class="ce-pad" data-side="L" role="application"><i class="ce-pouce"></i><span class="ce-ax ce-u"></span><span class="ce-ax ce-d"></span><span class="ce-ax ce-l"></span><span class="ce-ax ce-r"></span></div>
    </div>
    <div class="ce-centre">
      <div class="ce-msg" id="ce-msg" role="status" aria-live="polite"></div>
      <div class="ce-etat" id="ce-etat" aria-live="off"></div>
      <div class="ce-cles" id="ce-cles"></div>
    </div>
    <div class="ce-ecran" id="ce-ecran-boite">
      <div class="ce-ecran-barre"><i class="ce-temoin-dep" id="ce-temoin-dep" role="img"></i><b>ERIS</b><label class="ce-trad"><input type="checkbox" id="ce-trad"> <span></span></label><button type="button" class="ce-taille" id="ce-taille" aria-expanded="false" aria-label="Taille de l’écran">⤢</button></div>
      <div class="ce-ecran-in" id="ce-ecran"></div>
    </div>
    <div class="ce-manette" data-side="R">
      <div class="ce-tete">${POS.map((p) => `<button type="button" class="ce-b" data-side="R" data-pos="${p}"></button>`).join('')}
        <button type="button" class="ce-b ce-c" data-side="R" data-pos="C"></button></div>
      <div class="ce-pad" data-side="R" role="application"><i class="ce-pouce"></i><span class="ce-ax ce-u"></span><span class="ce-ax ce-d"></span><span class="ce-ax ce-l"></span><span class="ce-ax ce-r"></span></div>
    </div>`;

  const $ = (sel) => el.querySelector(sel);
  const ecr = $('#ce-ecran');
  const boite = $('#ce-ecran-boite');
  const trad = $('.ce-trad');   // la case peut être déplacée dans le tiroir des réglages (mise-en-page.js)
  const agir = (f) => { f(); apresAction(); maj(true); };
  let verrouMode = false;   // touche Mode verrouillée enfoncée (clic de souris, appui bref sur Q)
  let t0Q = 0, modeAvantQ = null;
  let verrouTram = false, t05 = 0;   // Tram Enable verrouillé enfoncé (clic de souris, appui bref sur 5)
  /** Écran ERIS agrandi (on) ou à sa taille normale ; il se réduit par ⤢, Échap ou en repliant la console. */
  const agrandir = (on) => {
    boite.classList.toggle('grand', !!on);
    document.body.classList.toggle('eris-grand', !!on);   // écran bas : les manettes s'écartent de part et d'autre (sim.css, eris-entre)
    maj(true);
  };

  // ------------------------------------------------------------------ boutons
  // Arrêt d'urgence : l'enfoncer est immédiat ; le relâcher se fait en le tournant ou en le tirant (p. 46), donc par un
  // geste tenu : 1 s (souris, doigt ou Espace). Pendant ce temps, l'anneau jaune s'éclaircit (transition, sans boucle).
  // Un appui bref sur le bouton enfoncé ne le relâche pas et dit comment faire.
  const TENIR_ESTOP = 1000;
  let minuteEstop = 0, t0Estop = 0;
  const btnEstop = $('#ce-estop');
  const enfoncerEstop = () => agir(() => { eris.estop(true); son('estop'); });
  const relacherEstop = () => { clearTimeout(minuteEstop); minuteEstop = 0; btnEstop.classList.remove('tourne'); agir(() => { eris.estop(false); son('clic'); }); };
  // t : horodatage de l'événement (e.timeStamp, heure de l'appui ou du lâcher, même si la page était occupée)
  const debutRelache = (t) => {
    clearTimeout(minuteEstop);
    btnEstop.classList.add('tourne');
    t0Estop = t;
    minuteEstop = setTimeout(relacherEstop, TENIR_ESTOP);
  };
  const finRelache = (t) => {
    if (!minuteEstop) return;
    // appareil lent : la minuterie peut passer après le lâcher ; le temps réellement tenu fait foi
    if (t - t0Estop >= TENIR_ESTOP) { relacherEstop(); return; }
    clearTimeout(minuteEstop); minuteEstop = 0;
    btnEstop.classList.remove('tourne');
    s.message = { texte: 'Pour relâcher : tenir le bouton 1 s (on le tourne ou on le tire, p. 46).', ton: 'info', page: 46, t: Date.now() };
    maj(true);
  };
  btnEstop.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    if (!s.estop) { enfoncerEstop(); return; }
    try { btnEstop.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ }
    debutRelache(e.timeStamp);
  });
  btnEstop.addEventListener('pointerup', (e) => finRelache(e.timeStamp));
  btnEstop.addEventListener('pointercancel', (e) => finRelache(e.timeStamp));
  // clavier sur le bouton (Entrée) : enfoncer ; relâcher se fait en tenant Espace
  btnEstop.addEventListener('click', (e) => { if (e.detail === 0 && !s.estop) enfoncerEstop(); });
  $('#ce-power').addEventListener('click', () => agir(() => { eris.power(); son('clic'); }));
  $('#ce-trad').addEventListener('change', (e) => {
    ecranFr = e.target.checked; maj(true);
    if (!e.target.matches(':focus-visible')) e.target.blur();   // cochée à la souris : le clavier revient à la console
  });
  $('#ce-taille').addEventListener('click', () => agrandir(!boite.classList.contains('grand')));
  el.querySelectorAll('.ce-b').forEach((b) => {
    const side = b.dataset.side, pos = b.dataset.pos;
    if (side === 'L' && pos === 'C') {
      // Touche Mode : maintenue au doigt (comme la vraie console). À la souris, on ne peut pas tenir un bouton et
      // pousser la manette en même temps : un clic la verrouille enfoncée, un second clic la relâche.
      const on = (e) => {
        e.preventDefault();
        if (e.pointerType === 'mouse') { agir(() => eris.modeKey(!s.modeKey)); verrouMode = s.modeKey; son('clic'); return; }
        b.setPointerCapture?.(e.pointerId); verrouMode = false; agir(() => eris.modeKey(true)); son('clic');
      };
      const off = () => { if (s.modeKey && !verrouMode) agir(() => eris.modeKey(false)); };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      return;
    }
    if (side === 'L' && pos === 'B') {
      // Bouton du bas de la manette gauche : Tram Enable en mode TRAM, tenu (p. 138) ; ailleurs, un clic (Hole
      // Configuration en SYSTEM, Slip/Centralizer en DRILL).
      const tram = () => eris.fonctionBouton('L', 'B') === 'tram-enable';
      // appui commencé sur Tram Enable, et instant de son relâchement : le clic qui suit ne compte pas, même si le mode
      // a changé pendant l'appui
      let tenu = false, finTenu = -1e9;
      b.addEventListener('pointerdown', (e) => {
        if (!tram()) return;
        e.preventDefault();
        // souris : on ne peut pas tenir le bouton et pousser la manette en même temps ; un clic le verrouille enfoncé,
        // un second le relâche (comme la touche Mode)
        if (e.pointerType === 'mouse') {
          finTenu = performance.now();
          agir(() => eris.tramEnable(!s.tramEnable)); verrouTram = s.tramEnable; son('clic');
          return;
        }
        tenu = true; verrouTram = false;
        try { b.setPointerCapture(e.pointerId); } catch (err) { /* pointeur inconnu (événement simulé) : sans capture */ }
        agir(() => eris.tramEnable(true)); son('clic');
      });
      const off = () => {
        if (!tenu) return;
        tenu = false; finTenu = performance.now();
        if (s.tramEnable && !verrouTram) agir(() => eris.tramEnable(false));
      };
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      b.addEventListener('click', () => {
        if (tram() || performance.now() - finTenu < 600) return;
        agir(() => { eris.appuyer(side, pos); son('clic'); });
      });
      return;
    }
    b.addEventListener('click', () => agir(() => { eris.appuyer(side, pos); son('clic'); }));
  });
  // appui long sur une commande tenue (touche Mode, Tram Enable) : pas de menu contextuel du navigateur
  el.addEventListener('contextmenu', (e) => { if (e.target.closest?.('.ce-b')) e.preventDefault(); });
  // Noms de la liste à l'écran : un clic équivaut au bouton, sauf Tram Enable, qui se tient (p. 138)
  ecr.addEventListener('click', (e) => {
    // tablette et téléphone (écran tactile, en paysage aussi) : l'écran est trop petit pour viser une ligne au doigt ;
    // le premier toucher l'agrandit
    if (matchMedia('(max-width: 900px), (pointer: coarse)').matches && !boite.classList.contains('grand')) { agrandir(true); return; }
    const li = e.target.closest('[data-er-id]');
    if (!li) return;
    if (li.dataset.erId === 'tram-enable') {
      s.message = { texte: 'Tram Enable se tient : garder enfoncé le bouton du bas de la manette gauche (ou la touche 5) pendant tout le déplacement.', ton: 'info', page: 138, t: Date.now() };
      maj(true);
      return;
    }
    agir(() => { eris.bouton(li.dataset.erSide, li.dataset.erId); son('clic'); });
  });

  // ------------------------------------------------------------------ manettes
  const etatPad = { L: { x: 0, y: 0 }, R: { x: 0, y: 0 } };
  const clavier = { L: { x: 0, y: 0 }, R: { x: 0, y: 0 } };
  const coursePad = { L: { x: 1, y: 1 }, R: { x: 1, y: 1 } };   // course au doigt (0,12 à 1)
  const t0Clavier = { L: { x: 0, y: 0 }, R: { x: 0, y: 0 } };   // début du maintien d'une touche (ms)
  const course = (d) => 0.12 + 0.88 * Math.min(1, Math.max(0, (Math.abs(d) - 0.35) / 0.6));
  function envoyer(side) {
    const p = etatPad[side], k = clavier[side];
    const x = p.x || k.x, y = p.y || k.y;
    if (s[side].x === x && s[side].y === y) return;
    agir(() => eris.stick(side, x, y));
  }
  el.querySelectorAll('.ce-pad').forEach((pad) => {
    const side = pad.dataset.side;
    const pouce = pad.querySelector('.ce-pouce');
    let id = null;
    const lire = (e) => {
      const r = pad.getBoundingClientRect();
      let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const n = Math.hypot(dx, dy);
      if (n > 1) { dx /= n; dy /= n; }
      pouce.style.transform = `translate(${(dx * 34).toFixed(1)}%, ${(dy * 34).toFixed(1)}%)`;
      // deux axes indépendants, seuil 35 % ; une diagonale franche tient les deux
      const x = Math.abs(dx) > 0.35 ? Math.sign(dx) : 0;
      const y = Math.abs(dy) > 0.35 ? -Math.sign(dy) : 0;
      etatPad[side] = { x, y };
      coursePad[side] = { x: course(dx), y: course(dy) };
      envoyer(side);
    };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; pad.setPointerCapture(id); pad.classList.add('on'); lire(e); });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === id) lire(e); });
    const fin = (e) => {
      if (e.pointerId !== id) return;
      id = null; pad.classList.remove('on'); pouce.style.transform = '';
      etatPad[side] = { x: 0, y: 0 }; envoyer(side);
    };
    pad.addEventListener('pointerup', fin); pad.addEventListener('pointercancel', fin); pad.addEventListener('lostpointercapture', fin);
  });

  // ------------------------------------------------------------------ clavier
  const TOUCHES_L = { KeyW: ['y', 1], KeyS: ['y', -1], KeyA: ['x', -1], KeyD: ['x', 1] };
  const TOUCHES_R = { ArrowUp: ['y', 1], ArrowDown: ['y', -1], ArrowLeft: ['x', -1], ArrowRight: ['x', 1] };
  const BOUTONS = { Digit1: ['L', 'HG'], Digit2: ['L', 'HD'], Digit3: ['L', 'MG'], Digit4: ['L', 'MD'], Digit5: ['L', 'B'],
    Digit6: ['R', 'HG'], Digit7: ['R', 'HD'], Digit8: ['R', 'MG'], Digit9: ['R', 'MD'], Digit0: ['R', 'B'], KeyE: ['R', 'C'] };
  const tenues = new Set();
  function clavierAxes() {
    for (const [side, table] of [['L', TOUCHES_L], ['R', TOUCHES_R]]) {
      const k = { x: 0, y: 0 };
      for (const [code, [ax, d]] of Object.entries(table)) if (tenues.has(code)) k[ax] += d;
      k.x = Math.sign(k.x); k.y = Math.sign(k.y);
      for (const ax of ['x', 'y']) if (k[ax] !== clavier[side][ax]) t0Clavier[side][ax] = k[ax] ? performance.now() : 0;
      clavier[side] = k;
      envoyer(side);
    }
  }
  // Vrai champ de saisie (texte, liste) : le clavier lui appartient. Les radios de vitesse, la case des libellés et
  // les curseurs ne le sont pas : après un simple clic, Espace doit encore arrêter la machine.
  const saisieTexte = (n) => !!n && (n.isContentEditable
    || !!n.matches?.('textarea, select, input:not([type=radio]):not([type=checkbox]):not([type=range]):not([type=button])'));
  // Commande de page atteinte au clavier (Tab, :focus-visible), hors console : Espace et Entrée l'activent
  // (bouton, lien, radio) et les flèches gardent leur rôle sur une radio. Après un clic de souris, :focus-visible
  // est faux et les touches restent celles de la console.
  // navTab : la dernière navigation s'est faite par Tab (et non par un clic ou un toucher) ; sans elle, un focus rendu
  // après Échap ne détourne pas Espace de l'arrêt d'urgence
  let navTab = false;
  window.addEventListener('pointerdown', () => { navTab = false; }, true);
  const focusClavier = (n) => navTab && !!n && n !== document.body && !n.closest?.('#console')
    && !!n.matches?.(':focus-visible') && !!n.closest?.('button, a, summary, label, input[type=radio], input[type=checkbox]');
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') navTab = true;
    if (saisieTexte(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    const c = e.code;
    if (focusClavier(e.target)) {
      if (c === 'Space' || c === 'Enter' || c === 'NumpadEnter') return;
      if (TOUCHES_R[c] && e.target.matches('input[type=radio]')) return;
    }
    // Espace : arrêt d'urgence, toujours disponible, même fenêtre ouverte (la simulation continue) ; « utiliser le
    // dispositif d'arrêt d'urgence le plus proche », manuel p. 44
    // Espace enfonce ; tenu 1 s sur un bouton déjà enfoncé, il le relâche (les répétitions de touche sont ignorées)
    if (c === 'Space') {
      e.preventDefault();
      if (!e.repeat) { if (!s.estop) enfoncerEstop(); else debutRelache(e.timeStamp); }
      return;
    }
    if (!actif()) return;
    if (TOUCHES_L[c] || TOUCHES_R[c]) { e.preventDefault(); if (!tenues.has(c)) { tenues.add(c); clavierAxes(); } return; }
    if (e.repeat) return;
    // Q : maintenue, comme la touche Mode ; un appui bref la verrouille enfoncée (Q de nouveau pour la relâcher)
    if (c === 'KeyQ') {
      e.preventDefault();
      if (verrouMode && s.modeKey) { verrouMode = false; agir(() => eris.modeKey(false)); t0Q = 0; return; }
      t0Q = performance.now(); modeAvantQ = s.mode; agir(() => eris.modeKey(true)); return;
    }
    // touche 5 en mode TRAM : Tram Enable tenu tant que la touche est enfoncée (p. 138) ; un appui bref le verrouille
    // (5 de nouveau pour le relâcher). Console éteinte, le mode reste celui d'avant l'arrêt : la touche passe alors au
    // bouton (message « console éteinte »)
    if (c === 'Digit5' && s.power && eris.fonctionBouton('L', 'B') === 'tram-enable') {
      e.preventDefault();
      if (verrouTram && s.tramEnable) { verrouTram = false; t05 = 0; agir(() => eris.tramEnable(false)); son('clic'); return; }
      t05 = performance.now(); verrouTram = false; agir(() => eris.tramEnable(true)); son('clic'); return;
    }
    if (BOUTONS[c]) { e.preventDefault(); agir(() => eris.appuyer(...BOUTONS[c])); son('clic'); return; }
    if (c === 'KeyP') { e.preventDefault(); agir(() => eris.power()); son('clic'); }
  });
  window.addEventListener('keyup', (e) => {
    const c = e.code;
    if (c === 'Space') finRelache(e.timeStamp);
    if (TOUCHES_L[c] || TOUCHES_R[c]) { tenues.delete(c); clavierAxes(); }
    if (c === 'KeyQ' && s.modeKey && t0Q) {
      const bref = performance.now() - t0Q < 350 && s.mode === modeAvantQ;
      t0Q = 0;
      if (bref) { verrouMode = true; agir(() => {}); } else agir(() => eris.modeKey(false));
    }
    if (c === 'Digit5' && s.tramEnable && t05) {
      const bref = performance.now() - t05 < 350;
      t05 = 0;
      if (bref) { verrouTram = true; agir(() => {}); } else agir(() => eris.tramEnable(false));
    }
  });
  // fenêtre qui perd le focus : les touches tenues sont relâchées (manettes, touche Mode, Tram Enable), sauf celles
  // verrouillées enfoncées
  window.addEventListener('blur', () => {
    tenues.clear(); clavierAxes();
    if (s.modeKey && !verrouMode) eris.modeKey(false);
    if (s.tramEnable && !verrouTram) agir(() => eris.tramEnable(false));
  });
  let actif = () => true;
  const actionneur = creerActionneur({ apres: btnEstop, s, geste: (g) => agir(() => { son('clic'); extincteur(g); }), permis: (e) => actif() && !saisieTexte(e.target) });

  // ------------------------------------------------------------------ affichage
  let dernier = '', dernierEtat = '';
  const ecrire = (n, p, v) => { if (n[p] !== v) n[p] = v; };
  const attr = (n, a, v) => { if (n.getAttribute(a) !== v) n.setAttribute(a, v); };
  // libellé d'un bouton ou d'un axe ; une coupure est permise après « / » (Arm/Clamp, Slip/Centralizer) pour passer
  // sur deux lignes sans couper un mot
  const libelle = (id) => (ecranFr && !en() ? court(id) : T[id][0]).replace(/\//g, '/\u200b');
  // Libellés toujours lisibles en entier (François, 2026-12-04) : jamais tronqués ni coupés au milieu d'un mot. Les
  // boutons passent sur plusieurs lignes entre les mots ; les côtés des manettes s'étendent du pouce vers l'extérieur,
  // hors du cercle s'il le faut, jusqu'au bord de la colonne de la manette. Si un mot ne tient toujours pas, la police
  // est réduite (jusqu'à 7 px).
  const POLICE_MIN = 7;
  const reduire = (n, deborde) => {
    n.style.fontSize = '';
    if (!n.textContent) return;
    let f = parseFloat(getComputedStyle(n).fontSize);
    while (deborde(n) && f > POLICE_MIN) { f -= 0.5; n.style.fontSize = `${f}px`; }
  };
  // largeur du mot le plus long d'un libellé, à sa police de départ
  const motLong = (n) => {
    if (!n.textContent) return 0;
    n.style.fontSize = ''; n.style.maxWidth = 'none'; n.style.width = 'min-content';
    const l = n.offsetWidth;
    n.style.width = '';
    return l;
  };
  // Téléphone debout : les deux manettes sont côte à côte et leurs libellés du milieu se font face (« Swing
  // Counterclockwise », « Mast Slide Left »). Ils se partagent toute la place entre les deux pouces selon le mot le plus
  // long de chacun, au lieu de s'arrêter au bord de leur colonne (8,5 px sinon). Rend la place de chacun, null ailleurs.
  function partageMilieu() {
    const [G, D] = ['L', 'R'].map((c) => el.querySelector(`.ce-pad[data-side="${c}"]`));
    const g = G.getBoundingClientRect(), d = D.getBoundingClientRect();
    const cg = G.parentElement.getBoundingClientRect(), cd = D.parentElement.getBoundingClientRect();
    if (!g.width || !d.width || cd.left - cg.right > 40 || cd.left < cg.right - 1) return null;
    const place = d.left + 0.3 * d.width - (g.left + 0.7 * g.width) - 4 - 10;
    const a = motLong(G.querySelector('.ce-r')), b = motLong(D.querySelector('.ce-l'));
    if (!a || !b) return { L: a ? place : 0, R: b ? place : 0 };
    const reste = place - a - b;
    return reste >= 0 ? { L: a + reste / 2, R: b + reste / 2 } : { L: (place * a) / (a + b), R: (place * b) / (a + b) };
  }
  function ajusterLibelles() {
    if (!el.isConnected || !el.offsetParent) return;
    // sans les zones de toucher qui débordent des boutons (sim.css) : elles comptent dans scrollWidth et scrollHeight
    el.classList.add('mesure');
    for (const b of el.querySelectorAll('.ce-b')) reduire(b, (n) => n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1);
    el.classList.remove('mesure');
    const milieu = partageMilieu();
    for (const pad of el.querySelectorAll('.ce-pad')) {
      const P = pad.getBoundingClientRect(), C = pad.parentElement.getBoundingClientRect();
      if (!P.width) continue;
      const cote = 0.3 * P.width - 4, side = pad.dataset.side;
      const g = pad.querySelector('.ce-l'), d = pad.querySelector('.ce-r');
      g.style.maxWidth = `${milieu?.R && side === 'R' ? milieu.R : Math.max(cote, cote + P.left - C.left - 2)}px`;
      d.style.maxWidth = `${milieu?.L && side === 'L' ? milieu.L : Math.max(cote, cote + C.right - P.right - 2)}px`;
      for (const sp of [g, d]) reduire(sp, (n) => n.scrollWidth > n.clientWidth + 1 || n.offsetHeight > P.height * 0.42);
      for (const sp of pad.querySelectorAll('.ce-u, .ce-d')) {
        // nom que la bulle a rangé sur deux lignes (guide.js, rangerNoms) : mesuré d'un trait, comme il s'écrira sans elle
        const { whiteSpace, width } = sp.style;
        sp.style.whiteSpace = sp.style.width = '';
        sp.style.maxWidth = `${C.width - 4}px`;
        reduire(sp, (n) => n.scrollWidth > n.clientWidth + 1);
        Object.assign(sp.style, { whiteSpace, width });
      }
    }
  }
  let ajustDemande = false;
  const demanderAjustement = () => { if (!ajustDemande) { ajustDemande = true; requestAnimationFrame(() => { ajustDemande = false; ajusterLibelles(); }); } };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(demanderAjustement).observe(el);
  const textes = () => [...el.querySelectorAll('.ce-b, .ce-ax')].map((n) => n.textContent).join('|');
  let textesAvant = '';
  function maj(force = false) {
    // en anglais, l'écran garde les libellés de la machine, comme les boutons et les manettes
    const fr = ecranFr && !en();
    let html = ecran(eris, { fr, en: en(), alarmes, img });
    // libellés français : une coupure est permise après « / » dans les textes (pas dans les balises ni les adresses
    // des images), pour que « Mise en place/Désaccouplement » passe sur deux lignes dans la liste (sim.css)
    if (fr) html = html.replace(/>([^<]*)</g, (m, x) => `>${x.replace(/\//g, '/\u200b')}<`);
    // seules les valeurs qui changent sont réécrites (morph.js), pas tout l'écran
    if (force || html !== dernier) { morph(ecr, html); dernier = html; ecr.classList.toggle('fr', fr); }
    // ligne d'état lisible sous le message : mode, couche et alarmes actives, comme à l'écran (son texte est petit)
    const al = s.alarmes.map((a) => { const x = alarmes.get(a.n); return `${a.n}. ${(en() && x?.nom_en) || x?.nom || ''}`.trim(); });
    const c = s.power ? eris.couche() : null;
    const etat = !s.power ? esc(t('ecran_eteint'))
      : `<b>${esc(fr ? T[s.mode][1] : T[s.mode][0])}</b>${c ? ` · ${esc(fr ? court(c) : T[c]?.[0] || c)}` : ''}${al.length ? ` <span class="al">⚠ ${esc(al.join(' · '))}</span>` : ''}`;
    if (force || etat !== dernierEtat) {
      dernierEtat = etat;
      const ce = $('#ce-etat');
      ce.innerHTML = etat;
      ce.title = `${t('ecran_etat')} — ${ce.textContent}`;
    }
    const grand = boite.classList.contains('grand'), taille = $('#ce-taille'), lib = t(grand ? 'ecran_reduire' : 'ecran_agrandir');
    if (taille.title !== lib) { taille.title = lib; taille.setAttribute('aria-label', lib); }
    // (chaque texte, attribut ou état n'est écrit que s'il change : maj() tourne dix fois par seconde)
    attr(taille, 'aria-expanded', String(grand));
    attr($('#ce-estop'), 'aria-pressed', String(s.estop));
    ecrire($('#ce-estop span'), 'textContent', s.estop ? t('estop_rel') : t('estop'));
    actionneur.maj();
    attr($('#ce-power'), 'aria-pressed', String(s.power));
    ecrire($('#ce-power span'), 'textContent', t('marche').replace('/', '/\u200b')); // « Marche/arrêt » sur deux lignes si la colonne est étroite
    ecrire(trad.querySelector('span'), 'textContent', en() ? 'Translated labels' : 'Libellés en français');
    ecrire(trad, 'hidden', en());
    ecrire($('#ce-cles'), 'textContent', en()
      ? 'Keyboard: left joystick W A S D · right joystick arrows · Mode key Q (hold, or tap to lock) · buttons 1–5 / 6–0, E · Tram Enable: hold 5, or tap to lock · emergency stop Space (hold 1 s to release) · fire system F (cover, then hold 5 s) · on/off P · walk M (then W A S D or arrows)'
      : 'Clavier : manette gauche W A S D · manette droite flèches · touche Mode Q (tenir, ou appui bref pour verrouiller) · boutons 1–5 / 6–0, E · Tram Enable : 5 maintenue, ou appui bref pour verrouiller · arrêt d’urgence Espace (tenir 1 s pour relâcher) · système extincteur F (couvercle, puis tenir 5 s) · marche/arrêt P · se déplacer M (puis W A S D ou flèches)');
    el.querySelectorAll('.ce-b').forEach((b) => {
      const side = b.dataset.side, pos = b.dataset.pos;
      if (side === 'L' && pos === 'C') {
        if (!s.modeKey) verrouMode = false;
        ecrire(b, 'textContent', s.modeKey && verrouMode ? `${t('touche_mode')} 🔒` : t('touche_mode'));
        ecrire(b, 'title', en() ? 'Mode key: hold it (touch), or click once to lock it down and click again to release'
          : 'Touche Mode : la tenir (tactile), ou cliquer une fois pour la verrouiller enfoncée, recliquer pour la relâcher');
        attr(b, 'aria-pressed', String(!!s.modeKey));
        b.classList.toggle('on', !!s.modeKey);
        b.classList.toggle('verrou', !!s.modeKey && verrouMode);
        return;
      }
      const id = s.power ? eris.fonctionBouton(side, pos) : null;
      if (!s.tramEnable) verrouTram = false;
      const verrou = id === 'tram-enable' && !!s.tramEnable && verrouTram;
      ecrire(b, 'textContent', id ? libelle(id) + (verrou ? ' 🔒' : '') : '');
      // infobulle : libellé de la console, avec sa traduction ; Tram Enable se tient (p. 138) : Entrée ne fait qu'un clic
      // et Espace est l'arrêt d'urgence, seuls le bouton enfoncé, la touche 5 ou le verrou (clic, appui bref) le maintiennent
      ecrire(b, 'title', id ? (en() ? T[id][0] : `${T[id][0]} — ${T[id][1]}`) + (id === 'tram-enable' ? `${en() ? ':' : ' :'} ${t('tram_maintenir')}` : '') : '');
      ecrire(b, 'disabled', !id);
      b.classList.toggle('on', !!id && (side === 'L' ? (id === eris.couche() || eris.actif(id)) : eris.actif(id)));
      b.classList.toggle('verrou', verrou);
      // Tram Enable : bouton tenu ou relâché (lecteurs d'écran)
      if (side === 'L' && pos === 'B') {
        if (id === 'tram-enable') { attr(b, 'aria-pressed', String(!!s.tramEnable)); attr(b, 'aria-label', b.title); }
        else { b.removeAttribute('aria-pressed'); b.removeAttribute('aria-label'); }
      }
    });
    // pointeurs des axes actifs
    for (const side of ['L', 'R']) {
      const pad = el.querySelector(`.ce-pad[data-side="${side}"]`);
      const ax = s.power ? eris.axes()[side] : {};
      const on = side === 'R' ? eris.axes().pointeursR : true;
      const noms = [];
      for (const [k, cls, fl] of [['up', 'u', '↑'], ['down', 'd', '↓'], ['left', 'l', '←'], ['right', 'r', '→']]) {
        const sp = pad.querySelector(`.ce-${cls}`);
        const id = s.power && on && !(side === 'L' && s.modeKey) ? ax[k] : null;
        ecrire(sp, 'textContent', side === 'L' && s.modeKey ? (k === 'left' ? '◀ MODE' : k === 'right' ? 'MODE ▶' : '') : id ? libelle(id) : '');
        if (sp.textContent) noms.push(`${fl} ${sp.textContent.replace(/\u200b/g, '')}`);
      }
      // nom complet de chaque direction (survol, lecteur d'écran)
      const nom = `${t(side === 'L' ? 'manette_g' : 'manette_d')}${noms.length ? `${en() ? ':' : ' :'} ${noms.join(' · ')}` : ''}`;
      if (pad.title !== nom) { pad.title = nom; pad.setAttribute('aria-label', nom); }
      pad.classList.toggle('mode', side === 'L' && !!s.modeKey);
    }
    // libellés changés : les réajuster (police) à l'image suivante
    const tx = textes();
    if (tx !== textesAvant) { textesAvant = tx; demanderAjustement(); }
  }
  setInterval(() => maj(), 1000);

  /** Course actuelle de chaque axe des deux manettes (s.ampli), à appeler à chaque image. */
  function majAmpli(now = performance.now()) {
    const a = {};
    for (const side of ['L', 'R']) {
      const p = etatPad[side], k = clavier[side];
      const axe = (ax) => (p[ax] ? coursePad[side][ax] : k[ax] ? Math.min(1, 0.15 + (0.85 * (now - t0Clavier[side][ax])) / 1500) : 1);
      a[side] = { x: axe('x'), y: axe('y') };
    }
    s.ampli = a;
  }

  // Témoin orange des signaux de déplacement du panneau ERIS (p. 30) : allumé tant que la machine se déplace, éteint à
  // l'arrêt. Allumé fixe : le manuel le dit clignotant, le clignotement attend l'accord du formateur (pas d'animation
  // en boucle). Classe changée seulement à la bascule.
  const temoin = $('#ce-temoin-dep');
  let temoinOn = null;
  function temoinDeplacement(on) {
    on = !!on;
    if (on === temoinOn) return;
    temoinOn = on;
    temoin.classList.toggle('on', on);
    majTemoin();
  }
  function majTemoin() {
    const txt = t(temoinOn ? 'temoin_dep_on' : 'temoin_dep_off');
    temoin.title = txt;
    temoin.setAttribute('aria-label', txt);
  }

  return { maj, majAmpli, temoinDeplacement, majTemoin, setActif: (f) => { actif = f; }, el, ecranFr: () => ecranFr, agrandir, agrandi: () => boite.classList.contains('grand') };
}

export { BOUTON };
