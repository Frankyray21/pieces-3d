// Usage sans réseau (sous terre) de la page Simulation : le bouton « Préparer pour le hors ligne » de l'accueil
// enregistre le service worker du site (sw.js du catalogue, portée : tout le site) et range dans son cache des
// fichiers « gardés au passage » tous les fichiers de la page (liste hors-ligne.json écrite au build par
// vite.simulation.config.js : code des trois machines, place de travail, vignettes, modèles des compresseurs).
// Sans réseau, le service worker sert alors la page (copie gardée) et chacun de ses fichiers depuis ce cache. Le bouton
// enregistre aussi le service worker du simulateur DU, qui garde sa propre page (carte DU311 de l'accueil).
//   Nom du cache : celui du service worker (src/hors-ligne/service-worker.js, PREFIXE + 'consultes'), conservé d'une
//   version du site à l'autre. Clé de la page : son adresse sans recherche ni ancre (comme autrePage() du service
//   worker) ; clé d'un fichier : son adresse complète (avec ?v=…), comme la demande qu'en fait la page.
// Nouvelle version du site : dès que la page s'ouvre avec du réseau, le service worker range la nouvelle page à la place
// de la page préparée, sans ses fichiers ; sous terre, plus rien ne s'ouvrirait. entretenir() (appelé à chaque ouverture,
// main.js) remet donc d'abord la page préparée, télécharge ce qui a changé, puis bascule quand tout est là. Réseau coupé
// en route : la version d'avant s'ouvre encore, la suite se fait à la prochaine ouverture avec du réseau.
// Un fichier de la page manque quand même (vieil onglet après une publication, page gardée sans ses fichiers) :
// secourir() rouvre la page publiée ou la copie préparée, une fois. beta-k7r2q9/index.html fait le même geste quand le
// code de la page lui-même n'arrive pas.
// Rien à faire dans l'APK Android ni dans l'app pour ordinateur : les fichiers y sont déjà.
const CACHE = 'pieces-3d-catalogue-consultes';
const CLE = 'sim-hors-ligne'; // empreinte de la liste déjà rangée sur l'appareil
const CLE_SECOURS = 'sim-secours'; // (session) heure du dernier rechargement de secours, aussi lue par index.html
const BASE = new URL('./', location.href.split(/[?#]/)[0]).href; // la page, sans index.html, recherche ni ancre
// dernière version rangée au complet : sa page et sa liste, sous deux noms que personne ne demande au réseau
const COPIE = `${BASE}page-preparee.html`, COPIE_LISTE = `${BASE}page-preparee.json`;
const SITE = ['../sw.js', '../'], SIMULATEUR_DU = ['../simulateur-du/sw.js', '../simulateur-du/'];
const PREPARER = 'Préparer pour le hors ligne';

const adresse = (f) => new URL(f, BASE).href;
const lire = () => { try { return localStorage.getItem(CLE); } catch { return null; } };
const ecrire = (v) => { try { localStorage.setItem(CLE, v); } catch { /* stockage bloqué */ } };
const utile = () => typeof caches !== 'undefined' && 'serviceWorker' in navigator && !window.Capacitor && !window.catalogueDesktop
  && import.meta.env.PROD;

/** Empreinte courte d'un contenu (12 premiers chiffres de son SHA-256, comme au build). */
async function empreinte(contenu) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', typeof contenu === 'string' ? new TextEncoder().encode(contenu) : contenu));
  return [...h.slice(0, 6)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------- ce que montre l'accueil

// (gardé ici : l'accueil est reconstruit à chaque retour d'une simulation, un téléchargement en cours continue)
let etat = null;
let peindre = null;
const montrer = (txt, { pret = false, bouton = null, avance = null } = {}) => { etat = { txt, pret, bouton, avance }; peindre?.(); };

/** Bloc « Utiliser sans réseau » de l'accueil, dans `el` (masqué là où il ne sert à rien). */
export function blocHorsLigne(el) {
  if (!utile()) { el.hidden = true; return; }
  el.innerHTML = `
    <div class="txt"><strong>Utiliser sans réseau</strong><span id="hlEtat"></span></div>
    <button type="button" class="sm-hl-btn" id="hlBouton"></button>
    <i class="sm-hl-jauge" hidden><b id="hlJauge"></b></i>`;
  const txt = el.querySelector('#hlEtat'), bouton = el.querySelector('#hlBouton'), jauge = el.querySelector('.sm-hl-jauge'), barre = el.querySelector('#hlJauge');
  peindre = () => {
    txt.setAttribute('aria-live', etat.avance === null ? 'polite' : 'off'); // (le compte des fichiers n'est pas lu à voix haute)
    txt.textContent = etat.txt;
    el.classList.toggle('pret', etat.pret);
    bouton.hidden = !etat.bouton;
    if (etat.bouton) bouton.textContent = etat.bouton;
    jauge.hidden = etat.avance === null;
    barre.style.transform = `scaleX(${(etat.avance || 0).toFixed(3)})`;
  };
  bouton.addEventListener('click', () => entretenir({ demande: true }));
  if (etat) peindre();
  else if (lire()) montrer('Vérification de cet appareil…');
  else montrer('Pour t\'en servir sous terre\u00a0: prépare l\'appareil une fois, avec du réseau.', { bouton: PREPARER });
  entretenir();
}

// ---------------------------------------------------------------- copies gardées sur l'appareil

const reponse = (corps, type) => new Response(corps, { headers: { 'Content-Type': `${type}; charset=utf-8` } });
/** Code et styles demandés par une page publiée (chemins écrits comme dans la liste). */
const demandes = (html) => [...html.matchAll(/(?:src|href)="(\.\.\/assets\/[^"]+)"/g)].map((m) => m[1]);
/** Code de la page ouverte en ce moment. */
const codeOuvert = () => document.querySelector('script[type="module"][src*="/assets/simulation-"]')?.getAttribute('src') || '';

/** Dernière version rangée au complet, ou null : { html, liste, emp }. Liste et empreinte inconnues : appareil préparé
 *  par une version du site d'avant ces copies ; elle rangeait aussi la page sous index.html. */
async function copiePreparee(cache) {
  const page = await cache.match(COPIE), liste = await cache.match(COPIE_LISTE);
  if (page && liste) return { html: await page.text(), ...await liste.json() };
  const avant = lire() && await cache.match(`${BASE}index.html`);
  if (!avant) return null;
  const html = await avant.text(), code = demandes(html);
  const la = await Promise.all(code.map((f) => cache.match(adresse(f), { ignoreVary: true })));
  return code.length && la.every(Boolean) ? { html, liste: null, emp: null } : null;
}

/** Sans réseau, la page servie est celle-là (deux adresses : le dossier et index.html). */
async function poser(cache, html) {
  for (const cle of [BASE, `${BASE}index.html`]) await cache.put(cle, reponse(html, 'text/html'));
}

/** Fichiers de la liste qui ne sont pas gardés sur l'appareil. L'adresse du code et du dossier de la page porte une
 *  empreinte : ils sont bons dès qu'ils sont là. Les modèles partagés avec d'autres pages gardent leur nom d'une
 *  version à l'autre : avec `contenu`, leur copie est comparée à l'empreinte de la liste. */
async function manquants(cache, liste, contenu = false) {
  const cles = new Set((await cache.keys()).map((q) => q.url));
  const r = [];
  for (const f of liste.fichiers) {
    if (f === './') continue;
    const url = adresse(f), e = contenu && liste.empreintes?.[f];
    const copie = cles.has(url) && (e ? await cache.match(url, { ignoreVary: true }) : true);
    if (!copie || (e && await empreinte(await copie.arrayBuffer()) !== e)) r.push(f);
  }
  return r;
}

/** Demande un fichier au réseau lui-même, jamais à une copie : le service worker laisse passer les demandes d'une plage
 *  d'octets (Range), ici le fichier entier. */
const duReseau = (url) => fetch(url, { cache: 'no-store', headers: { Range: 'bytes=0-' } });

/** Range un fichier sans en-tête Vary : la page demande son code et ses styles avec un en-tête (Origin) que les demandes
 *  d'ici n'ont pas, et une copie marquée « Vary: Origin » ne lui serait pas resservie. */
async function ranger(cache, url, corps, entetes) {
  const h = new Headers(entetes);
  for (const k of ['vary', 'content-range']) h.delete(k);
  await cache.put(url, new Response(corps, { headers: h }));
}

/** Le service worker range aussi, tel quel, ce qu'il voit passer, parfois par-dessus la copie de telecharger(). Refait
 *  sans réseau les copies de code que la page ne pourrait pas relire ; rend leur nombre. */
async function reparer(cache, liste) {
  let n = 0;
  for (const f of liste.fichiers) {
    const r = /\.(js|css)$/.test(f) && await cache.match(adresse(f));
    if (r && /origin/i.test(r.headers.get('vary') || '')) { await ranger(cache, adresse(f), await r.arrayBuffer(), r.headers); n++; }
  }
  return n;
}

/** Télécharge un fichier de la liste et le range ; lève une erreur s'il n'est pas arrivé, ou pas dans la bonne version. */
async function telecharger(cache, f, liste) {
  const url = adresse(f), e = liste.empreintes?.[f];
  let brut = await fetch(url, { cache: 'no-cache' }), corps = brut.ok && await brut.arrayBuffer();
  if (e && corps && await empreinte(corps) !== e) { // copie d'une version d'avant, rendue par le service worker
    brut = await duReseau(url);
    corps = brut.ok && await brut.arrayBuffer();
    if (corps && await empreinte(corps) !== e) throw new Error(`${f} : contenu d'une autre version`);
  }
  if (!corps) throw new Error(`${f} : ${brut.status}`);
  await ranger(cache, url, corps, brut.headers);
}

/** Tout est arrivé : la nouvelle version devient celle qui s'ouvre sans réseau, puis les fichiers des versions plus
 *  vieilles que la précédente s'en vont (un autre onglet peut encore se servir de la précédente). */
async function basculer(cache, html, liste, emp, avant) {
  await cache.put(COPIE, reponse(html, 'text/html'));
  await cache.put(COPIE_LISTE, reponse(JSON.stringify({ emp, liste }), 'application/json'));
  await poser(cache, html);
  ecrire(emp);
  const gardes = new Set([...liste.fichiers, ...(avant?.liste?.fichiers || [])].map(adresse));
  for (const q of await cache.keys()) {
    const dossier = q.url.startsWith(BASE) && /\?v=/.test(q.url);
    if (!gardes.has(q.url) && (dossier || /\/assets\/simulation-[^/]+$/.test(q.url))) await cache.delete(q, { ignoreVary: true });
  }
}

// ---------------------------------------------------------------- service workers

/** Le service worker de cette portée est-il en marche ? (Il ne l'est qu'avec tous ses fichiers gardés.) */
async function enMarche([, portee]) {
  const reg = await navigator.serviceWorker.getRegistration(adresse(portee)).catch(() => null);
  return !!reg?.active && reg.scope === adresse(portee);
}

/** Attend la fin de l'installation d'un service worker ; faux si elle n'a pas pu se faire. */
function installe(reg) {
  const sw = reg.active ? null : reg.installing || reg.waiting;
  if (!sw) return !!reg.active;
  return new Promise((ok) => {
    const voir = () => { if (reg.active || sw.state === 'activated') ok(true); else if (sw.state === 'redundant') ok(false); };
    sw.addEventListener('statechange', voir);
    voir();
  });
}
const enregistrer = ([chemin, portee]) => navigator.serviceWorker.register(adresse(chemin), { scope: adresse(portee) });

// ---------------------------------------------------------------- préparation et entretien

/** Liste publiée en ce moment (le service worker la laisse toujours passer au réseau), ou null sans réseau. */
async function listePubliee() {
  if (navigator.onLine === false) return null;
  const arret = new AbortController(), delai = setTimeout(() => arret.abort(), 10000); // réseau présent mais muet
  try {
    const txt = await (await fetch(adresse('hors-ligne.json'), { cache: 'no-store', signal: arret.signal })).text();
    const liste = JSON.parse(txt);
    return liste?.fichiers?.length ? { liste, emp: await empreinte(txt) } : null;
  } catch { return null; } finally { clearTimeout(delai); }
}

let travail = null; // vérification ou téléchargement en cours : un seul à la fois
let relance = 0; // nouvel essai prévu
let ecoute = false;

/**
 * Accorde l'appareil à la version publiée. Sans demande, ne télécharge rien sur un appareil jamais préparé.
 * demande : bouton de l'accueil ; depart : la page vient de s'ouvrir.
 */
export function entretenir({ demande = false, depart = false } = {}) {
  if (!utile()) return Promise.resolve();
  if (!ecoute) {
    ecoute = true;
    for (const t of ['online', 'offline']) window.addEventListener(t, () => (travail || Promise.resolve()).then(() => entretenir()));
  }
  if (travail) return demande ? travail.then(() => entretenir({ demande })) : travail;
  clearTimeout(relance);
  travail = faire({ demande, depart })
    .catch((err) => { console.warn('hors ligne :', err); montrer('Les copies de cet appareil n\'ont pas pu être vérifiées. Recharge la page.'); })
    .finally(() => { travail = null; });
  return travail;
}

/** Nouvel essai dans quelques minutes si la page reste ouverte (publication en cours, réseau faible). */
const reessayer = () => { clearTimeout(relance); relance = setTimeout(() => entretenir(), 240000); };

/** Une simulation s'ouvre : l'entretien attend qu'elle soit prête (une minute au plus) pour ne pas la ralentir. */
async function laisserOuvrir() {
  const charge = () => location.hash.length > 1 && !document.querySelector('.sm-accueil')
    && (!window.__sim || !!document.querySelector('.sm-chargement:not(.fini)'));
  for (let i = 0; i < 60 && charge(); i++) await new Promise((r) => { setTimeout(r, 1000); });
}

async function faire({ demande, depart }) {
  let cache;
  try { cache = await caches.open(CACHE); } catch {
    montrer('Cet appareil refuse de garder les fichiers (navigation privée\u00a0?). Ouvre la page dans une fenêtre normale.');
    return;
  }
  const prete = await copiePreparee(cache);
  // page ouverte d'une autre version que la version préparée : le service worker vient de la ranger sans ses fichiers.
  // La page préparée reprend sa place tout de suite, et encore un peu plus tard (il range pendant que la page s'ouvre).
  const autre = !!prete && !prete.html.includes(codeOuvert());
  if (autre) {
    await poser(cache, prete.html);
    setTimeout(async () => { const p = await copiePreparee(cache); if (p) await poser(cache, p.html); }, 4000);
  }
  const publiee = await listePubliee();
  if (!publiee) { await sansReseau(cache, prete, autre && depart); return; }

  const { liste, emp } = publiee, deja = lire() || prete?.emp;
  const manque = await manquants(cache, liste, deja !== emp);
  const aJour = !manque.length && deja === emp && prete?.emp === emp;
  const du = await enMarche(SIMULATEUR_DU), economie = !!navigator.connection?.saveData; // économie de données : rien de lourd sans demande
  const fini = (duPret) => montrer(duPret
    ? 'Prête\u00a0: les simulations 3D et le simulateur DU s\'ouvrent sans réseau sur cet appareil.'
    : 'Prête\u00a0: les simulations 3D s\'ouvrent sans réseau sur cet appareil. Le simulateur DU\u00a0: ouvre-le une fois avec du réseau.', { pret: true });
  if (!demande) {
    if (!deja) { montrer('Pour t\'en servir sous terre\u00a0: prépare l\'appareil une fois, avec du réseau.', { bouton: PREPARER }); return; }
    if (aJour && (du || economie) && await enMarche(SITE)) { await reparer(cache, liste); fini(du); return; }
    if (economie) {
      montrer('Une nouvelle version est publiée. La version d\'avant s\'ouvre encore sans réseau.', { bouton: 'Mettre à jour' });
      return;
    }
    await laisserOuvrir();
  }

  if (demande) navigator.storage?.persist?.().catch(() => {});
  montrer(deja ? 'Mise à jour des copies…' : 'Téléchargement…', { avance: 0 });
  // service worker du site : sert la page et ses fichiers sans réseau (il garde aussi le catalogue) ; sans lui, les
  // copies ne serviraient à rien
  let reg;
  try { reg = await enregistrer(SITE); } catch {
    montrer(demande ? 'Cet appareil refuse de garder les fichiers (navigation privée\u00a0?). Ouvre la page dans une fenêtre normale.'
      : 'La mise en place n\'a pas pu se terminer. Réessaie avec un meilleur réseau.', { bouton: 'Réessayer' });
    return;
  }
  const rate = async (txt) => {
    if (prete) reessayer();
    if (navigator.onLine === false) await sansReseau(cache, prete);
    else montrer(prete ? `${txt} La version d'avant s'ouvre encore sans réseau.` : txt, { bouton: 'Réessayer' });
  };
  if (!aJour) {
    // la page d'abord, de la même version que la liste : juste après une publication, le réseau de diffusion peut encore
    // rendre la page d'avant
    let html = '';
    try { const r = await duReseau(BASE); if (r.ok) html = await r.text(); } catch { /* réseau coupé : dit plus bas */ }
    const code = demandes(html);
    if (!code.length || code.some((f) => !liste.fichiers.includes(f))) {
      await rate(html ? 'Le site vient d\'être mis à jour : réessaie dans quelques minutes.' : 'Réessaie avec un meilleur réseau.');
      return;
    }
    const file = [...manque], N = file.length;
    let fait = 0, rates = 0, plein = false;
    // quatre téléchargements à la fois
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (file.length) {
        try { await telecharger(cache, file.shift(), liste); } catch (err) { rates++; plein ||= err?.name === 'QuotaExceededError'; }
        fait++;
        montrer(`${deja ? 'Mise à jour des copies' : 'Téléchargement'} : ${fait} / ${N} fichiers…`, { avance: fait / N });
      }
    }));
    if (rates) {
      await rate(`${rates} fichier${rates > 1 ? 's' : ''} sur ${N} n'${rates > 1 ? 'ont' : 'a'} pas pu être téléchargé${rates > 1 ? 's' : ''}. ${plein ? 'L\'appareil n\'a plus de place : libères-en, puis réessaie.' : 'Réessaie avec un meilleur réseau.'}`);
      return;
    }
    await basculer(cache, html, liste, emp, prete);
  }
  // les service workers finissent de ranger leurs fichiers (catalogue, simulateur DU) : prête seulement quand le premier marche
  montrer('Dernière étape : mise en place. Garde cette page ouverte…', { avance: 1 });
  await reparer(cache, liste);
  if (!await installe(reg)) { reessayer(); montrer('La mise en place n\'a pas pu se terminer. Réessaie avec un meilleur réseau.', { bouton: 'Réessayer' }); return; }
  fini(du || await enregistrer(SIMULATEUR_DU).then(installe).catch(() => false));
}

/** Sans réseau : dit ce qui s'ouvre vraiment. `ouverture` : la page qui vient de s'ouvrir n'est pas la page préparée, elle
 *  a été gardée sans tous ses fichiers ; la copie préparée, déjà remise à sa place, la remplace. */
async function sansReseau(cache, prete, ouverture = false) {
  if (!prete && !lire()) {
    montrer(navigator.onLine === false ? 'Sans réseau\u00a0: cet appareil n\'est pas préparé. Fais-le dès que tu auras du réseau.' : 'Pas de réseau pour le moment.');
    return;
  }
  const complete = !!prete?.liste && await enMarche(SITE) && !(await manquants(cache, prete.liste)).length;
  if (prete?.liste) await reparer(cache, prete.liste);
  if (ouverture && (complete || !prete.liste) && recharger()) return;
  if (complete) montrer(`Sans réseau\u00a0: les simulations 3D${await enMarche(SIMULATEUR_DU) ? ' et le simulateur DU' : ''} s'ouvrent quand même.`, { pret: true });
  else montrer('Sans réseau\u00a0: il manque des copies sur cet appareil. Ouvre cette page avec du réseau pour les reprendre.');
}

// ---------------------------------------------------------------- secours

/** Recharge la page, une fois par minute au plus (jamais en boucle) ; faux si elle vient de l'être. */
function recharger() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(CLE_SECOURS) || 0) < 60000) return false;
    sessionStorage.setItem(CLE_SECOURS, String(Date.now()));
  } catch { return false; }
  location.reload();
  return true;
}

/** Un fichier de la page n'a pas pu se charger. Page d'une version dépassée : rouvre la page publiée ou, sans réseau, la
 *  copie préparée (l'adresse garde la simulation choisie). Vrai si la page se recharge. */
export async function secourir() {
  if (!utile()) return false;
  try {
    const ici = codeOuvert(), publiee = await listePubliee();
    if (publiee) return !publiee.liste.fichiers.includes(ici) && recharger();
    const cache = await caches.open(CACHE), prete = await copiePreparee(cache);
    if (!prete) return false;
    if (prete.html.includes(ici)) return !!prete.liste && await reparer(cache, prete.liste) > 0 && recharger();
    await poser(cache, prete.html);
    return recharger();
  } catch { return false; }
}
