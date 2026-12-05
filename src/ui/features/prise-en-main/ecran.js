// Écran ERIS du simulateur (HTML) : disposition des copies d'écran du manuel (p. 122 à 147) — heure et modes en
// haut, voyants à droite, couches de la manette gauche en bas à gauche, fonctions de la manette droite en bas à
// droite, fonctions des axes autour des deux manettes dessinées, alarmes qui défilent en bas.
import { T, MODES, BOUTON, POSITION } from './eris.js';

const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Libellé court en français (première partie de la traduction). */
const COURT = {
  'tram-reverse': 'Déplacement arrière', 'tram-forward': 'Déplacement avant', control: 'Commande', 'tram-enable': 'Activation du déplacement',
  'field-left': 'Champ', 'field-right': 'Champ', 'value-up': 'Valeur +', 'value-down': 'Valeur −',
};
export const court = (id) => COURT[id] || String(T[id]?.[1] || id).split(/ [:(—]/)[0];
const lib = (id, fr) => esc(fr ? court(id) : T[id]?.[0] || id);

/**
 * Manette dessinée (contour, comme à l'écran) avec ses quatre fonctions ; flèches (pointeurs) seulement si
 * pointeurs est vrai (déplacement sans Tram Enable : libellés sans pointeurs, p. 138).
 */
function manette(axes, pos, fr, cls, pointeurs = true) {
  const { up, down, left, right } = axes;
  const on = (k) => pos && ((k === 'up' && pos.y > 0) || (k === 'down' && pos.y < 0) || (k === 'left' && pos.x < 0) || (k === 'right' && pos.x > 0));
  const fl = (k, id) => (id ? `${pointeurs ? `<span class="er-ar er-a-${k}${on(k) ? ' on' : ''}" aria-hidden="true"></span>` : ''}<span class="er-lb er-l-${k}${pointeurs && on(k) ? ' on' : ''}">${lib(id, fr)}</span>` : '');
  return `<div class="er-stick ${cls}">
    <svg viewBox="0 0 60 100" class="er-stick-svg" aria-hidden="true"><path d="M22 8c6-6 18-4 20 4l-2 10c4 2 6 6 4 10l-6 30h6v4H16v-4h6l-6-38c-1-6 1-12 6-16Z" /><rect x="12" y="70" width="36" height="5" rx="1"/><rect x="10" y="78" width="40" height="5" rx="1"/><rect x="12" y="86" width="36" height="5" rx="1"/><rect x="8" y="94" width="44" height="5" rx="1"/></svg>
    ${fl('up', up)}${fl('down', down)}${fl('left', left)}${fl('right', right)}
  </div>`;
}

/**
 * Vignette de manette d'un coin de l'écran : boutons de la tête utilisés dans cet écran, l'actif en orange
 * (comme sur les copies d'écran du manuel). ids : noms de la liste ; actif(id) : couche ou fonction active.
 */
const POS = {
  L: { HG: [36, 30], HD: [62, 24], MG: [32, 50], MD: [60, 45], B: [42, 66], C: [10, 38] },
  R: { HG: [40, 30], HD: [66, 24], MG: [42, 51], MD: [70, 45], B: [62, 66], C: [92, 38] },
};
function vignette(side, ids, actif, modeKey) {
  const pos = POS[side];
  const util = new Set(ids.map((id) => BOUTON[side][id]).filter(Boolean));
  const on = new Set(ids.filter(actif).map((id) => BOUTON[side][id]));
  if (side === 'L') { util.add('C'); if (modeKey) on.add('C'); }
  const el = [...util].map((k) => {
    const [x, y] = pos[k];
    return k === 'C' ? `<rect x="${x - 3}" y="${y - 7}" width="6" height="14" rx="3" class="${on.has(k) ? 'on' : ''}"/>`
      : `<ellipse cx="${x}" cy="${y}" rx="10" ry="7" class="${on.has(k) ? 'on' : ''}"/>`;
  }).join('');
  const contour = side === 'L' ? 'M14 18 Q50 4 86 14 L80 74 Q50 86 20 76 Z' : 'M14 14 Q50 4 86 18 L80 76 Q50 86 20 74 Z';
  return `<svg class="er-vig er-vig-${side}" viewBox="0 0 100 90" aria-hidden="true"><path class="er-vig-c" d="${contour}"/>${el}</svg>`;
}

/** Cadran (indications du simulateur, sans valeurs chiffrées). */
function cadran(v, label, unite) {
  const a = -120 + 240 * Math.min(1, Math.max(0, v));
  return `<div class="er-g"><svg viewBox="0 0 100 70" aria-hidden="true"><path class="er-g-arc" d="M14 62A40 40 0 1 1 86 62"/><line class="er-g-n" x1="50" y1="50" x2="50" y2="16" transform="rotate(${a.toFixed(1)} 50 50)"/></svg><span class="er-g-u">${esc(unite)}</span><span class="er-g-l">${esc(label)}</span></div>`;
}

// Cadrans d'angle du mode SETUP, dessinés comme sur U139 et U140 (p. 139-140) : anneau rouge, graduations de 15 en
// 15 (0 à 3 h et à 9 h, 15 … 90 … 15 au-dessus de l'horizontale), petits traits orange à 0, aiguille jaune à flèche
// devant la silhouette rouge du mât. Sous l'horizontale, les étiquettes diffèrent d'un cadran à l'autre (a : degrés,
// sens horaire depuis 3 h).
const SWING_BAS = (a) => -(90 - Math.abs(90 - a)); // -15 … -90 … -15
const DUMP_BAS = (a) => (a <= 90 ? a : a - 180); // 15 … 90, puis -75 … -15
// Parties de l'anneau plus vives sur les figures (de a1 à a2, sens horaire) : moitié basse du cadran Swing ; sur le
// cadran Dump, l'arc entre deux repères orange (vers 45° sous l'horizontale à droite et 30° à gauche, positions
// relevées sur U139 et U140). Le manuel n'en explique pas le rôle : dessin seulement, sans fonction dans le simulateur.
const SWING_VIF = [0, 180];
const DUMP_VIF = [44, 148];

/**
 * Cadran d'angle. v : valeur affichée (degrés) ; phi : direction de l'aiguille (degrés, sens horaire depuis 3 h) ;
 * bas : étiquettes des graduations sous l'horizontale ; vif : arc vif de l'anneau ; reperes : repères orange.
 */
function angle(v, label, phi, bas, vif, reperes = []) {
  const k = Math.PI / 180;
  const P = (a, r) => [50 + r * Math.cos(a * k), 50 + r * Math.sin(a * k)].map((n) => n.toFixed(1));
  // point (le long de l'aiguille, en travers) dans le repère de l'aiguille
  const Q = (l, t) => [50 + l * Math.cos(phi * k) - t * Math.sin(phi * k), 50 + l * Math.sin(phi * k) + t * Math.cos(phi * k)].map((n) => n.toFixed(1)).join(' ');
  let g = '';
  for (let a = 0; a < 360; a += 15) {
    const [x, y] = P(a, 45);
    g += `<text x="${x}" y="${y}">${a % 180 ? (a > 180 ? 90 - Math.abs(270 - a) : bas(a)) : 0}</text>`;
  }
  const traits = [0, 180, ...reperes].map((a) => { const [x1, y1] = P(a, 27), [x2, y2] = P(a, 39); return `M${x1} ${y1}L${x2} ${y2}`; }).join('');
  const [v1, v2] = vif, [ax, ay] = P(v1, 33.5), [bx, by] = P(v2, 33.5);
  const arc = `M${ax} ${ay}A33.5 33.5 0 ${v2 - v1 > 180 ? 1 : 0} 1 ${bx} ${by}`;
  const mat = `M${Q(-24, -5)}L${Q(13, -5)}L${Q(13, -6.5)}L${Q(20, -6.5)}L${Q(20, 6.5)}L${Q(13, 6.5)}L${Q(13, 5)}L${Q(-24, 5)}Z`;
  return `<div class="er-dial"><svg viewBox="-5 -5 110 110" aria-hidden="true"><circle cx="50" cy="50" r="33.5" class="er-dial-c"/>`
    + `<path d="${arc}" class="er-dial-v"/><g class="er-dial-t">${g}</g><path d="${traits}" class="er-dial-z"/><path d="${mat}" class="er-dial-m"/>`
    + `<path d="M${Q(-38, 0)}L${Q(38, 0)}" class="er-dial-q"/><path d="M${Q(-25, 0)}L${Q(21, 0)}" class="er-dial-n"/>`
    + `<path d="M${Q(27, 0)}L${Q(20, -3.6)}L${Q(20, 3.6)}Z" class="er-dial-f"/></svg>`
    + `<span>${esc(label)} : <b>${v.toFixed(1)}</b> DEG</span></div>`;
}

/**
 * HTML de l'écran. sim : createSim() ; opts.fr : libellés traduits ; opts.alarmes : liste des alarmes du manuel
 * (n → { nom, nom_en }) ; opts.en : page en anglais (simulateur de la DU311 en anglais : infobulles, voyants, noms
 * d'alarmes et écran éteint en anglais ; faux par défaut, la page Prise en main est en français).
 */
const POSITION_EN = { HG: 'top left', HD: 'top right', MG: 'middle left', MD: 'middle right', B: 'bottom', C: 'outer side' };
export function ecran(sim, { fr = false, en = false, alarmes = new Map(), img = (p) => p } = {}) {
  const s = sim.s;
  if (!s.power) return `<div class="er er-off"><span>${en ? 'Console off' : 'Console éteinte'}</span></div>`;
  const nomAlarme = (n) => (en && alarmes.get(n)?.nom_en) || alarmes.get(n)?.nom || '';
  const c = sim.couche();
  const { L, R, pointeursR } = sim.axes();
  const d = new Date();
  const heure = `${String(d.getHours()).padStart(2, '0')} : ${String(d.getMinutes()).padStart(2, '0')}`;
  const liste = (ids, side) => ids.map((id) => {
    const on = side === 'L' ? (id === c || sim.actif(id)) : sim.actif(id);
    return `<li class="${on ? 'on' : ''}" data-er-side="${side}" data-er-id="${esc(id)}" title="${esc(en ? `${T[id]?.[0] || ''} — ${POSITION_EN[BOUTON[side][id]] || ''} button` : `${T[id]?.[1] || ''} — bouton ${POSITION[BOUTON[side][id]] || ''}`)}">${lib(id, fr)}</li>`;
  }).join('');
  const voyant = (n, alt) => `<img src="${esc(img(`prise-en-main/voyant-${n}.webp`))}" alt="${esc(alt)}">`;
  let centre = '';
  let manettes = true;

  if (s.mode === 'system') {
    manettes = c === 'hole' || c === 'configuration';
    if (c === 'start') {
      manettes = false;
      centre = `<div class="er-start"><span class="er-box${s.pompe ? ' on' : ''}">${fr ? 'Pompe hydraulique' : 'Hydraulic Pump'}</span><span class="er-box${s.compresseur ? ' on' : ''}">${fr ? 'Compresseur' : 'Compressor'}</span></div>`;
    } else if (c === 'diagnostic') {
      manettes = false;
      const vmm = (n) => `<span class="er-vmm">VMM ${n}</span>`;
      centre = `<div class="er-diag">
        <div><b>Mast Control Panel</b>${vmm(13)}</div>
        <div><b>Front Control Panel</b>${vmm(10)}${vmm(12)}${vmm(7)}${vmm(8)}${vmm(9)}</div>
        <div><b>Rear Control Panel</b>${vmm(6)}${vmm(5)}</div>
        <div><b>Air Module Control Panel</b>${vmm(3)}</div>
        <div><b>Main Power Panel</b>${vmm(2)}${vmm(1)}</div></div>`;
    } else if (c === 'configuration') {
      manettes = false;
      centre = `<div class="er-pwd"><p>${fr ? 'Manette gauche gauche/droite : choisir le champ.' : 'Use left hand joystick left/right to select field.'}<br>${fr ? 'Manette droite haut/bas : changer la valeur.' : 'Use right hand joystick up/down to change value.'}</p>
        <div>${s.motDePasse.map((v, i) => `<span class="${i === s.champMdp ? 'on' : ''}">${v}</span>`).join('')}</div></div>`;
    } else if (c === 'error') {
      manettes = false;
      const src = s.vueAlarmes === 'history' ? s.historique : s.alarmes;
      centre = `<div class="er-alarms"><b>${s.vueAlarmes === 'history' ? (fr ? 'Historique des alarmes' : 'Alarm History') : (fr ? 'Alarmes actives' : 'Active Alarms')}</b>
        <ol>${src.map((a, i) => `<li class="${i === s.alarmeSel ? 'sel' : ''}">${a.n}. ${esc(nomAlarme(a.n))}</li>`).join('') || `<li class="none">${fr ? 'Aucune alarme' : '—'}</li>`}</ol></div>`;
    } else {
      centre = `<div class="er-hole">
        <div class="er-col"><i>Actual Hole Depth</i><b>${s.profondeur.toFixed(2)} ft</b><i>Total Drill Depth</i><b>${s.profondeurTotale.toFixed(1)} ft</b></div>
        <div class="er-fields">
          <span class="${s.champ === 0 ? 'sel' : ''}"><i>HOLE NUMBER</i><b>${sim.holes.map((h, i) => `<u class="${i === s.trou ? 'on' : ''}">${h}</u>`).join(' ')}</b></span>
          <span class="${s.champ === 1 ? 'sel' : ''}"><i>PRESET DEPTH</i><b>${s.preset.toFixed(1)} ft</b></span>
          <span class="${s.champ === 2 ? 'sel' : ''}"><i>ROD LENGTH</i><b>${s.longueurTige.toFixed(4)} In</b></span>
          <span><i>RODS IN HOLE</i><b>${s.tiges}</b></span>
        </div></div>`;
    }
  } else if (s.mode === 'tram') {
    const relevés = !s.stabAvant && !s.stabArriere;
    centre = `<div class="er-tram">
      <div class="er-carrier" style="transform:translateY(${(-s.position * 0.05).toFixed(2)}cqw) rotate(${s.cap.toFixed(1)}deg)"><i>Rear</i><span></span><span></span><span></span><i>Front</i><em class="l">Left</em><em class="r">Right</em></div>
      ${relevés ? '<span class="er-pill">Outrigger Up</span>' : ''}</div>`;
  } else if (s.mode === 'setup') {
    // aiguilles : celles du simulateur (pilote.js) ; à défaut (exercice de la page du modèle), déduites des valeurs.
    // Dump au-delà de la verticale (s.dump de 90 à 105, p. 173) : valeur de la graduation de U139 sous l'aiguille,
    // -89.9 à -75.0 (le manuel ne montre pas l'affichage dans cette zone : hypothèse)
    centre = `<div class="er-dials">${angle(s.swing, 'Swing', s.swingAig ?? -s.swing, SWING_BAS, SWING_VIF)}${angle(DUMP_BAS(s.dump), 'Dump', s.dumpAig ?? s.dump, DUMP_BAS, DUMP_VIF, DUMP_VIF)}</div>`;
  } else {
    const tourne = s.lock || (s.R.x !== 0 && !s.makeup);
    // pressions calculées par le simulateur de la DU311 (train.js : s.pressions, fractions de la pleine échelle) ; à
    // défaut (page du modèle 3D), les réglages de la console
    const P = s.pressions;
    const g = [
      cadran(P ? Math.max(0.02, P.abaissement) : s.lock || s.R.y > 0 ? s.pulldown / 100 : 0.02, 'Pulldown', 'PSI'),
      cadran(P ? Math.max(0.02, P.retenue) : s.lock || s.R.y < 0 ? s.holdback / 100 : 0.02, 'Holdback', 'PSI'),
      cadran(P ? Math.max(0.02, P.rotation) : tourne ? 0.3 + s.rotationVitesse / 250 : 0.02, 'Rotation', 'PSI'),
      cadran(s.air ? 0.55 : 0.02, 'Drill Air', 'PSI'),
      // vitesse de rotation réelle de la tête quand un simulateur la fournit (s.rpm), sinon la consigne
      cadran(s.rpm !== undefined ? Math.min(1, Math.abs(s.rpm) / 80) : tourne ? s.rotationVitesse / 100 : 0.02, 'Rotation', 'RPM'),
    ].join('');
    // vitesse de pénétration : celle du simulateur de forage (s.taux, pi/min) ou, à défaut (page du modèle 3D), l'ordre
    // de grandeur d'un marteau fond-de-trou en temps machine (0,01 m/s ≈ 1,97 pi/min, estimé comme ROP de train.js ;
    // la vitesse de rotation n'y change presque rien, p. 183)
    const taux = (s.taux !== undefined ? s.taux : s.lock ? 1.97 : 0).toFixed(2);
    centre = `<div class="er-drill">
      <div class="er-col"><i>Hole Number</i><b>A1B2C3D4</b><i>Preset Hole Depth</i><b>${s.preset.toFixed(1)} ft</b><i>Actual Hole Depth</i><b>${s.profondeur.toFixed(2)} ft</b><i>Penetration Rate</i><b>${taux} ft/min</b><i>Rods In Hole</i><b>${s.tiges}</b></div>
      <div class="er-gauges">${g}</div>
      <div class="er-stages"><span class="${s.stage === 1 ? 'on' : ''}">STAGE 1</span><span class="${s.stage === 2 ? 'on' : ''}">STAGE 2</span></div>
      ${c === 'carousel-water' ? `<div class="er-water">Water Flow <b>${Math.round(s.debitEau)} %</b></div>` : ''}
      ${s.recul > 0 && s.profondeurAtteinte ? '<div class="er-note">Preset Hole Depth Reached</div>' : ''}
    </div>`;
  }

  const ticker = s.alarmes.length && !(s.mode === 'system' && c === 'error')
    ? `<div class="er-ticker${s.silence ? '' : ' blink'}">⚠ ${s.alarmes.map((a) => `${a.n}. ${esc(nomAlarme(a.n))}`).join(' · ')}</div>` : '';
  const ctrl = s.control ? 11 : 10;
  return `<div class="er" data-mode="${s.mode}">
    <div class="er-top"><span class="er-clock">${heure}</span><span class="er-date">${d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
      <span class="er-modes">${MODES.map((m) => `<span class="${m === s.mode ? 'on' : ''}">${fr ? esc(T[m][1]) : T[m][0]}</span>`).join('')}</span></div>
    <div class="er-status">${voyant(1, en ? 'CANBUS: communication OK' : 'CANBUS : communication correcte')}${s.mode === 'drill' ? '' : voyant(8, en ? 'DRILL: drilling selected' : 'DRILL : forage sélectionné')}${voyant(ctrl, en ? (s.control ? 'CONTROL: control active' : 'CONTROL: control inactive') : (s.control ? 'CONTROL : commande active' : 'CONTROL : commande inactive'))}</div>
    <div class="er-centre">${centre}</div>
    ${manettes ? `<div class="er-sticks">${manette(L, s.L, fr, 'g')}${manette(R, s.R, fr, 'd', pointeursR)}</div>` : ''}
    <ul class="er-list er-left">${liste(sim.couches(), 'L')}</ul>
    <ul class="er-list er-right">${liste(sim.fonctions(), 'R')}</ul>
    ${vignette('L', sim.couches(), (id) => id === c || sim.actif(id), s.modeKey)}
    ${vignette('R', sim.fonctions(), (id) => sim.actif(id), false)}
    ${s.klaxon > 0 ? '<div class="er-horn">HORN</div>' : ''}
    ${ticker}
  </div>`;
}
