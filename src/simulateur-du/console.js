// Console ERIS à l'écran : écran de la console (copies d'écran du manuel), deux manettes avec leurs boutons de
// tête, touche Mode, interrupteur marche/arrêt et arrêt d'urgence. Souris, doigt (tactile) et clavier.
//
// Clavier : manette gauche W A S D ; manette droite flèches ; touche Mode : Q (maintenue, ou appui bref = verrouillée) ;
// boutons de la manette gauche 1 à 5 (HG, HD, MG, MD, B) ; manette droite 6 à 0 (HG, HD, MG, MD, B), E (côté) ;
// Tram Enable (bouton du bas de la manette gauche en mode TRAM) : 5 maintenue, ou appui bref = verrouillé ;
// arrêt d'urgence : barre d'espace ; marche/arrêt : P.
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
import { t, en } from './i18n.js';

const POS = ['HG', 'HD', 'MG', 'MD', 'B'];
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function creerConsole(el, eris, { alarmes, img, apresAction = () => {}, son = () => {} }) {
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
      <div class="ce-cles" id="ce-cles"></div>
    </div>
    <div class="ce-ecran" id="ce-ecran-boite">
      <div class="ce-ecran-barre"><b>ERIS</b><label class="ce-trad"><input type="checkbox" id="ce-trad"> <span></span></label><button type="button" class="ce-taille" id="ce-taille" aria-label="Taille de l’écran">⤢</button></div>
      <div class="ce-ecran-in" id="ce-ecran"></div>
    </div>
    <div class="ce-manette" data-side="R">
      <div class="ce-tete">${POS.map((p) => `<button type="button" class="ce-b" data-side="R" data-pos="${p}"></button>`).join('')}
        <button type="button" class="ce-b ce-c" data-side="R" data-pos="C"></button></div>
      <div class="ce-pad" data-side="R" role="application"><i class="ce-pouce"></i><span class="ce-ax ce-u"></span><span class="ce-ax ce-d"></span><span class="ce-ax ce-l"></span><span class="ce-ax ce-r"></span></div>
    </div>`;

  const $ = (sel) => el.querySelector(sel);
  const ecr = $('#ce-ecran');
  const agir = (f) => { f(); apresAction(); maj(true); };
  let verrouMode = false;   // touche Mode verrouillée enfoncée (clic de souris, appui bref sur Q)
  let t0Q = 0, modeAvantQ = null;
  let verrouTram = false, t05 = 0;   // Tram Enable verrouillé enfoncé (clic de souris, appui bref sur 5)

  // ------------------------------------------------------------------ boutons
  $('#ce-estop').addEventListener('click', () => agir(() => { eris.estop(!s.estop); son(s.estop ? 'estop' : 'clic'); }));
  $('#ce-power').addEventListener('click', () => agir(() => { eris.power(); son('clic'); }));
  $('#ce-trad').addEventListener('change', (e) => { ecranFr = e.target.checked; maj(true); });
  $('#ce-taille').addEventListener('click', () => { $('#ce-ecran-boite').classList.toggle('grand'); maj(true); });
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
  window.addEventListener('keydown', (e) => {
    if (e.target.matches?.('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!actif()) return;
    const c = e.code;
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
    if (c === 'Space') { e.preventDefault(); agir(() => eris.estop(!s.estop)); son(s.estop ? 'estop' : 'clic'); return; }
    if (c === 'KeyP') { e.preventDefault(); agir(() => eris.power()); son('clic'); }
  });
  window.addEventListener('keyup', (e) => {
    const c = e.code;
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

  // ------------------------------------------------------------------ affichage
  let dernier = '';
  function maj(force = false) {
    const html = ecran(eris, { fr: ecranFr, alarmes, img });
    if (force || html !== dernier) { ecr.innerHTML = html; dernier = html; }
    $('#ce-estop').setAttribute('aria-pressed', String(s.estop));
    $('#ce-estop span').textContent = s.estop ? t('estop_rel') : t('estop');
    $('#ce-power').setAttribute('aria-pressed', String(s.power));
    $('#ce-power span').textContent = t('marche');
    $('.ce-trad span').textContent = en() ? 'Translated labels' : 'Libellés en français';
    $('.ce-trad').hidden = en();
    $('#ce-cles').textContent = en()
      ? 'Keyboard: left joystick W A S D · right joystick arrows · Mode key Q (hold, or tap to lock) · buttons 1–5 / 6–0, E · Tram Enable: hold 5, or tap to lock · emergency stop Space · on/off P · walk M (I J K L)'
      : 'Clavier : manette gauche W A S D · manette droite flèches · touche Mode Q (tenir, ou appui bref pour verrouiller) · boutons 1–5 / 6–0, E · Tram Enable : 5 maintenue, ou appui bref pour verrouiller · arrêt d’urgence Espace · marche/arrêt P · se déplacer M (I J K L)';
    el.querySelectorAll('.ce-b').forEach((b) => {
      const side = b.dataset.side, pos = b.dataset.pos;
      if (side === 'L' && pos === 'C') {
        if (!s.modeKey) verrouMode = false;
        b.textContent = s.modeKey && verrouMode ? `${t('touche_mode')} 🔒` : t('touche_mode');
        b.title = en() ? 'Mode key: hold it (touch), or click once to lock it down and click again to release'
          : 'Touche Mode : la tenir (tactile), ou cliquer une fois pour la verrouiller enfoncée, recliquer pour la relâcher';
        b.setAttribute('aria-pressed', String(!!s.modeKey));
        b.classList.toggle('on', !!s.modeKey);
        b.classList.toggle('verrou', !!s.modeKey && verrouMode);
        return;
      }
      const id = s.power ? eris.fonctionBouton(side, pos) : null;
      b.textContent = id ? (ecranFr && !en() ? court(id) : T[id][0]) : '';
      // infobulle : libellé de la console, avec sa traduction en français ; Tram Enable se tient (p. 138) : Entrée ne
      // fait qu'un clic et Espace est l'arrêt d'urgence, seuls le bouton enfoncé ou la touche 5 le maintiennent
      b.title = id ? (en() ? T[id][0] : `${T[id][0]} — ${T[id][1]}`) + (id === 'tram-enable' ? `${en() ? ':' : ' :'} ${t('tram_maintenir')}` : '') : '';
      b.disabled = !id;
      b.classList.toggle('on', !!id && (side === 'L' ? (id === eris.couche() || eris.actif(id)) : eris.actif(id)));
      // Tram Enable : bouton tenu ou relâché (lecteurs d'écran)
      if (side === 'L' && pos === 'B') {
        if (!s.tramEnable) verrouTram = false;
        if (id === 'tram-enable') {
          if (s.tramEnable && verrouTram) b.textContent += ' 🔒';
          b.setAttribute('aria-pressed', String(!!s.tramEnable)); b.setAttribute('aria-label', b.title);
        }
        b.classList.toggle('verrou', id === 'tram-enable' && !!s.tramEnable && verrouTram);
        else { b.removeAttribute('aria-pressed'); b.removeAttribute('aria-label'); }
      }
    });
    // pointeurs des axes actifs
    for (const side of ['L', 'R']) {
      const pad = el.querySelector(`.ce-pad[data-side="${side}"]`);
      const ax = s.power ? eris.axes()[side] : {};
      const on = side === 'R' ? eris.axes().pointeursR : true;
      for (const [k, cls] of [['up', 'u'], ['down', 'd'], ['left', 'l'], ['right', 'r']]) {
        const sp = pad.querySelector(`.ce-${cls}`);
        const id = s.power && on && !(side === 'L' && s.modeKey) ? ax[k] : null;
        sp.textContent = side === 'L' && s.modeKey ? (k === 'left' ? '◀ MODE' : k === 'right' ? 'MODE ▶' : '') : id ? (ecranFr && !en() ? court(id) : T[id][0]) : '';
      }
      pad.classList.toggle('mode', side === 'L' && !!s.modeKey);
    }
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

  return { maj, majAmpli, setActif: (f) => { actif = f; }, el, ecranFr: () => ecranFr };
}

export { BOUTON };
