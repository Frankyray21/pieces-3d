// Contrôle de la mise en page du simulateur DU dans un vrai navigateur (Playwright), sans modèle 3D : la vraie page, les
// vrais styles, la vraie console ERIS et mise-en-page.js, dans les deux langues. À chaque taille d'écran :
//  - cases d'état (tablette couchée, petit portable) : les états de « Machine » et de « Train » se lisent en entier, aucun
//    texte ne sort de sa case, aucune case ne touche un nom de manette, un long message ne pousse rien hors de la console ;
//  - question au téléphone : un toucher au bord d'une réponse donne la réponse, jamais le chevron du panneau ;
//  - longue étape au téléphone : « Reprendre à cette étape » reste entier dessous (couché), et les messages de la vue 3D ne
//    descendent pas sur elle ;
//  - fiche d'un point : jamais sur le panneau de la mission, ni sur un texte qui se lirait au travers ;
//  - nouveau scénario : les messages du précédent sont effacés, sauf celui de « Reprendre à cette étape ».
//
// Usage : node scripts/check-ecrans-du.mjs      (Playwright n'est pas une dépendance du projet : scripts/outils/place.mjs)
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { OPTIONS, playwright } from './outils/place.mjs';

const R = join(import.meta.dirname, '..');
let echecs = 0;
const verifie = (ok, msg) => { console.log(`${ok ? '✓' : '✕'} ${msg}`); if (!ok) echecs++; };

// la page du simulateur, son programme remplacé par la console et la mise en page seules
const MODULE = `
import '@fontsource/barlow-condensed/600.css'; import '@fontsource/barlow-condensed/700.css'; import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css'; import '@fontsource/ibm-plex-mono/500.css';
import '/src/ui/features/prise-en-main.css'; import '/src/simulateur-du/sim.css';
import { createSim } from '/src/ui/features/prise-en-main/eris.js';
import { creerConsole } from '/src/simulateur-du/console.js';
import { creerMiseEnPage } from '/src/simulateur-du/mise-en-page.js';
const $ = (s) => document.querySelector(s), eris = createSim();
const consoleUI = creerConsole($('#console'), eris, { alarmes: new Map(), img: () => 'data:,' }), page = creerMiseEnPage();
eris.preparer('pret'); eris.s.mode = 'setup'; consoleUI.maj(true);
$('#chargement').hidden = true; $('#mission').hidden = false;
const image = () => new Promise((z) => requestAnimationFrame(() => requestAnimationFrame(z)));
document.fonts.ready.then(async () => { await image(); window.B = { page, image }; });
`;
const vite = await createServer({
  root: R, configFile: false, logLevel: 'error', cacheDir: join(tmpdir(), 'pieces-3d-check-ecrans-du'), appType: 'custom',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null, fs: { strict: false } }, // node_modules peut être un lien
});
vite.middlewares.use(async (q, r, suite) => {
  if (!q.url.startsWith('/simulateur-du/?')) { suite(); return; }
  const html = readFileSync(join(R, 'simulateur-du/index.html'), 'utf8').replace(/<script type="module" src="[^"]*main\.js"><\/script>/, `<script type="module">${MODULE}</script>`);
  r.setHeader('Content-Type', 'text/html; charset=utf-8');
  r.end(await vite.transformIndexHtml(q.url, html));
});
await vite.listen();
const navigateur = await playwright().chromium.launch(OPTIONS);
const pages = new Map();
/** La page dans cette langue, au doigt ou à la souris (une seule chargée par cas), mise à la taille l × h. */
const ouvrir = async (lang, l, h, tactile) => {
  const cle = `${lang} ${tactile}`;
  if (!pages.has(cle)) {
    const ctx = await navigateur.newContext({ viewport: { width: l, height: h }, hasTouch: tactile, isMobile: tactile, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${vite.httpServer.address().port}/simulateur-du/?lang=${lang}`, { waitUntil: 'commit', timeout: 120000 });
    await page.waitForFunction(() => window.B, null, { timeout: 180000 });
    pages.set(cle, page);
  }
  const page = pages.get(cle);
  await page.setViewportSize({ width: l, height: h });
  await page.waitForTimeout(150);
  await page.evaluate(() => window.B.image());
  return page;
};

// ---------------------------------------------------------------- dans la page
/** Cases d'état html et message : ce qui ne se lit pas en entier, ou qui touche un nom de manette. */
const cases = async ({ html, message }) => {
  const $ = (s) => document.querySelector(s), mal = new Set(), J = 1;
  $('#etat').innerHTML = html; $('#ce-msg').textContent = message;
  await window.B.image();
  const rects = (e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter((r) => r.width > 0.5); };
  const c = $('.ce-centre').getBoundingClientRect(), bas = Math.min(innerHeight, $('#console').getBoundingClientRect().bottom), haut = $('#console').getBoundingClientRect().top;
  for (const s of document.querySelectorAll('#etat > span')) {
    const b = s.getBoundingClientRect(), nom = s.querySelector('i').textContent;
    if (b.left < c.left - J || b.right > c.right + J || b.bottom > bas + J || b.top < haut - J) mal.add(`case « ${nom} » hors de sa colonne`);
    for (const x of s.children) if (x.textContent.trim() && rects(x).some((r) => r.left < b.left - J || r.right > b.right + J || r.bottom > b.bottom + 2)) mal.add(`« ${x.textContent} » coupé`);
    const v = s.querySelector('b'); if (v.scrollHeight > v.clientHeight + J && getComputedStyle(v).display !== 'inline') mal.add(`« ${v.textContent} » coupé`);
    for (const a of document.querySelectorAll('#console .ce-ax')) if (rects(a).some((r) => r.left < b.right - J && r.right > b.left + J && r.top < b.bottom - J && r.bottom > b.top + J)) mal.add(`case « ${nom} » sur « ${a.textContent} »`);
  }
  for (const s of ['#ce-msg', '#ce-etat']) { const r = $(s).getBoundingClientRect(); if (r.height && (r.top < haut - J || r.bottom > bas + J)) mal.add(`${s} hors de la console`); }
  return [...mal];
};
/** Panneau de la mission à l'étape 2, avec l'action extra. */
const mission = async ({ extra = '', etape = 'Étape en cours, avec une phrase assez longue pour prendre deux lignes au téléphone' }) => {
  const $ = (s) => document.querySelector(s), txt = (x) => ({ t: { fr: x, en: x } });
  const etapes = ['Étape faite', etape, 'Étape suivante', 'Autre étape', 'Encore une étape', 'Dernière étape'];
  $('#m-titre').textContent = 'Scénario'; $('#m-desc').textContent = 'Description du scénario, sur deux ou trois lignes dans le panneau de la mission.';
  $('#m-etapes').innerHTML = etapes.map((x, i) => `<li class="${i === 1 ? 'cours' : ''}">${x}</li>`).join(''); $('#m-extra').innerHTML = extra;
  window.B.page.mission({ etape: 1, fini: false }, { etapes: etapes.map(txt) });
  await window.B.image();
};
const reponses = () => {
  const mal = [];
  for (const b of document.querySelectorAll('#m-extra button')) {
    b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect();
    for (const p of [0.05, 0.12, 0.5, 0.88, 0.95]) { const q = document.elementFromPoint(r.left + r.width * p, r.top + r.height / 2); if (q !== b) mal.push(`« ${b.textContent.slice(0, 12)}… » à ${100 * p} % : ${q?.id || q?.className || q?.tagName}`); }
  }
  return mal;
};
/** Bouton du pied (demonstration.js l'ajoute dans la vraie page) et deux messages de deux lignes : ce qui couvre ou coupe l'étape. */
const pied = async () => {
  const $ = (s) => document.querySelector(s), mal = [];
  if (!$('#m-reprise')) { const b = document.createElement('button'); b.id = 'm-reprise'; b.className = 'btn petit'; b.textContent = '⟲ Reprendre à cette étape'; $('#m-stop').before(b); }
  for (const x of ['Premier message de la vue 3D, assez long pour prendre deux lignes au téléphone.', 'Deuxième message, donné aussitôt après, assez long lui aussi pour prendre deux lignes.']) { const d = document.createElement('div'); d.className = 'toast info'; d.textContent = x; $('#toasts').prepend(d); }
  dispatchEvent(new Event('resize')); await window.B.image();
  const m = $('#mission').getBoundingClientRect(), b = $('#m-reprise').getBoundingClientRect(), li = $('#m-etapes li.cours').getBoundingClientRect(), bas = Math.max(...[...$('#toasts').children].map((x) => x.getBoundingClientRect().bottom));
  if (getComputedStyle($('.m-pied')).position !== 'fixed' && b.bottom > m.bottom + 1) mal.push(`bouton coupé de ${Math.round(b.bottom - m.bottom)} px`);
  if (li.bottom > m.bottom + 1) mal.push('étape coupée');
  if (bas > li.top + 1) mal.push(`message sur l'étape (${Math.round(bas - li.top)} px)`);
  $('#toasts').replaceChildren(); $('#m-reprise').remove();
  return mal;
};
const fiche = async (html) => {
  const $ = (s) => document.querySelector(s), f = $('#point');
  f.innerHTML = html; f.hidden = false; await window.B.image();
  const a = f.getBoundingClientRect(), mal = [];
  for (const s of ['#mission', '#etat', '#ce-ecran-boite']) { const e = $(s), b = e.getBoundingClientRect(); if (b.width && getComputedStyle(e).visibility !== 'hidden' && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) mal.push(`fiche sur ${s}`); }
  if (f.scrollHeight > f.clientHeight + 2) mal.push('il faut défiler pour tout lire');
  f.hidden = true;
  return mal;
};
const messages = async () => {
  const $ = (s) => document.querySelector(s), P = window.B.page, lu = () => `${$('#ce-msg').textContent}|${[...$('#toasts').children].map((x) => x.textContent)}`;
  const dire = (x) => { const d = document.createElement('div'); d.className = 'toast warn'; d.textContent = x; $('#toasts').prepend(d); };
  dire('ancien'); await window.B.image(); const avant = lu();
  P.oublierMessages(); const vide = lu(); await window.B.image(); const reste = lu();
  dire('perdu'); P.oublierMessages(); await window.B.image(); const tache = lu();   // donné puis effacé dans la même tâche
  dire('ancien'); await window.B.image(); dire('reprise'); P.oublierMessages(true); await window.B.image(); const reprise = lu();
  P.oublierMessages(); dire('nouveau'); await window.B.image();
  return { avant, vide, reste, tache, reprise, nouveau: lu() };
};

// ---------------------------------------------------------------- contrôles
const c = (i, b, s) => `<span><i>${i}</i><b>${b}</b><small>${s}</small></span>`, etats = (i, l) => `<span class="cyc"><i>${i}</i><b>${l.join(' · ')}</b></span>`;
const LONGS = {
  fr: { machine: c('Dump', '−90°', 'Swing −12°') + c('Avance', '122 cm', 'glissière +30 cm') + c('Axe ↔ marquage', '28 cm', 'à portée de glissière') + etats('Machine', ['mât au-dessus du porteur', 'stabilisateurs arrière au sol', 'pied du mât au sol']),
    train: c('Profondeur', '112.3 pi', '34.23 m') + '<span><i>Pression rotation</i><b>1830 psi</b></span>' + etats('Train', ['45 tr/min', 'plaque engagée', 'pinces ouvertes']),
    message: 'Mât à l’horizontale, en fin de course, au-dessus de son support : le relever un peu (Dump Up), rentrer l’avance (Feed Retract), puis le poser (Dump Down).' },
  en: { machine: c('Dump', '−90°', 'Swing −12°') + c('Feed', '122 cm', 'slide +30 cm') + c('Axis ↔ marking', '28 cm', 'within slide reach') + etats('Rig', ['mast over the carrier', 'front outriggers down', 'mast foot on the ground']),
    train: c('Depth', '112.3 ft', '34.23 m') + '<span><i>Rotation pressure</i><b>1830 psi</b></span>' + etats('Rod string', ['45 rpm', 'flats aligned', 'clamp guiding']),
    message: 'Mast horizontal, at the end of its travel, above its support: raise it a little (Dump Up), retract the feed (Feed Retract), then lay it down (Dump Down).' },
};
const QUESTION = '<div class="diag"><b>Quelle est la cause ?</b><button class="btn">Première réponse, assez longue</button><button class="btn">Deuxième réponse</button><button class="btn">Troisième réponse</button></div>';
const LONGUE = 'Presser Setup, puis Feed, et pousser la manette droite vers l’avant jusqu’à ce que le pied du mât touche le sol ; relâcher et relire l’angle du mât.';
const FICHE = `<div class="f-tete"><b>Vanne d’entrée d’eau de la mine</b><button class="fermer">✕</button></div><p class="obs">${'Une observation de trois lignes sur la pièce à regarder. '.repeat(3)}</p><p class="note">page 169</p><div class="btns"><button class="btn ok">Conforme</button><button class="btn ko">Défaut</button></div>`;

for (const lang of ['fr', 'en']) for (const [l, h, tactile] of [[960, 640, true], [1024, 700, true], [1133, 744, true], [1180, 746, true], [1280, 720, false], [1366, 600, false], [1560, 590, false]]) {
  const p = await ouvrir(lang, l, h, tactile), X = LONGS[lang], mal = [];
  for (const [nom, html] of [['DU311-T', X.machine], ['DU311', X.train]]) for (const message of ['', X.message]) for (const m of await p.evaluate(cases, { html, message })) mal.push(`${nom} : ${m}`);
  verifie(!mal.length, `${l} × ${h}, ${lang} : cases d’état et message lisibles en entier${mal.length ? ` ; ${[...new Set(mal)].slice(0, 4).join(' ; ')}` : ''}`);
}
for (const [l, h] of [[360, 740], [740, 360], [640, 360], [390, 844]]) {
  const p = await ouvrir('fr', l, h, true);
  await p.evaluate(mission, { extra: QUESTION }); const mal = await p.evaluate(reponses);
  verifie(!mal.length, `${l} × ${h} : chaque réponse se touche d’un bord à l’autre${mal.length ? ` ; ${mal.slice(0, 3).join(' ; ')}` : ''}`);
  await p.evaluate(mission, { etape: LONGUE }); const coupe = await p.evaluate(pied);
  verifie(!coupe.length, `${l} × ${h} : longue étape, son bouton et les messages${coupe.length ? ` ; ${coupe.join(' ; ')}` : ''}`);
}
for (const [l, h, tactile] of [[960, 640, true], [1024, 768, true], [1133, 744, true], [1180, 820, true], [1240, 700, false], [1280, 720, false], [1560, 590, false], [800, 1280, true]]) {
  const p = await ouvrir('fr', l, h, tactile);
  await p.evaluate(mission, {}); const mal = await p.evaluate(fiche, FICHE);
  verifie(!mal.length, `${l} × ${h} : fiche d’un point à côté du panneau${mal.length ? ` ; ${mal.join(' ; ')}` : ''}`);
}
{
  const p = await ouvrir('fr', 1560, 590, false), m = await p.evaluate(messages).catch((e) => ({ erreur: e.message.split('\n')[0] }));
  verifie(m.avant === 'ancien|ancien' && m.vide === '|' && m.reste === '|' && m.tache === '|' && m.reprise === 'reprise|reprise' && m.nouveau === 'nouveau|nouveau', `nouveau scénario : messages du précédent effacés, celui de la reprise gardé ${JSON.stringify(m)}`);
  for (const f of ['main.js', 't/main-t.js']) {
    const src = readFileSync(join(R, 'src/simulateur-du', f), 'utf8'), i = src.indexOf('\n  function lancer('), corps = src.slice(i, src.indexOf('\n  }\n', i));
    verifie(/miseEnPage\.oublierMessages\(reprise\);\s+dernierMsg = null;/.test(corps), `${f} : lancer() efface les messages du scénario précédent`);
  }
}
await navigateur.close();
await vite.close();
console.log(echecs ? `✕ ${echecs} écart(s)` : '✓ simulateur DU : mise en page conforme à toutes les tailles');
process.exit(echecs ? 1 : 0);
