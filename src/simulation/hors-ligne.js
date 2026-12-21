// Usage sans réseau (sous terre) de la page Simulation : le bouton « Préparer pour le hors ligne » de l'accueil
// enregistre le service worker du site (sw.js du catalogue, portée : tout le site) et range dans son cache des
// fichiers « gardés au passage » tous les fichiers de la page (liste hors-ligne.json écrite au build par
// vite.simulation.config.js : code des trois machines, place de travail, vignettes, modèles des compresseurs).
// Sans réseau, le service worker sert alors la page (copie gardée) et chacun de ses fichiers depuis ce cache.
//   Nom du cache : celui du service worker (src/hors-ligne/service-worker.js, PREFIXE + 'consultes'), conservé d'une
//   version du site à l'autre. Clé de la page : son adresse sans recherche ni ancre (comme autrePage() du service
//   worker) ; clé d'un fichier : son adresse complète (avec ?v=…), comme la demande qu'en fait la page.
// Rien à faire dans l'APK Android ni dans l'app pour ordinateur : les fichiers y sont déjà.
const CACHE = 'pieces-3d-catalogue-consultes';
const CLE = 'sim-hors-ligne'; // empreinte de la liste déjà rangée sur l'appareil
let retirer = null;

const lire = () => { try { return localStorage.getItem(CLE); } catch { return null; } };
const ecrire = (v) => { try { localStorage.setItem(CLE, v); } catch { /* stockage bloqué */ } };

/** Empreinte courte d'un texte (liste des fichiers : change dès qu'un fichier de la page change). */
async function empreinte(txt) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)));
  return [...h.slice(0, 6)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Bloc « Utiliser sans réseau » de l'accueil, dans `el` (masqué là où il ne sert à rien). */
export function blocHorsLigne(el) {
  const utile = typeof caches !== 'undefined' && 'serviceWorker' in navigator && !window.Capacitor && !window.catalogueDesktop
    && import.meta.env.PROD;
  if (!utile) { el.hidden = true; return; }
  el.innerHTML = `
    <div class="txt"><strong>Utiliser sans réseau</strong><span id="hlEtat">Pour s'en servir sous terre : préparez l'appareil une fois, avec du réseau.</span></div>
    <button type="button" class="sm-hl-btn" id="hlBouton">Préparer pour le hors ligne</button>
    <i class="sm-hl-jauge" hidden><b id="hlJauge"></b></i>`;
  const etat = el.querySelector('#hlEtat'), bouton = el.querySelector('#hlBouton'), jauge = el.querySelector('.sm-hl-jauge'), barre = el.querySelector('#hlJauge');
  let liste = null, emp = null;

  const montrer = (txt, pret) => { etat.textContent = txt; el.classList.toggle('pret', !!pret); };
  async function verifier() {
    if (navigator.onLine === false) {
      bouton.hidden = true;
      montrer(lire() ? 'Sans réseau : les simulations préparées s\'ouvrent quand même.' : 'Sans réseau. Préparez l\'appareil la prochaine fois que vous aurez du réseau.', !!lire());
      return;
    }
    try {
      // liste publiée en ce moment (le service worker la laisse toujours passer au réseau)
      const txt = await (await fetch('hors-ligne.json', { cache: 'no-store' })).text();
      liste = JSON.parse(txt);
      if (!liste?.fichiers?.length) throw new Error('liste vide');
      emp = await empreinte(txt);
    } catch {
      // pas de réseau (même si l'appareil se croit connecté)
      liste = null;
      bouton.hidden = true;
      montrer(lire() ? 'Sans réseau : les simulations préparées s\'ouvrent quand même.' : 'Pas de réseau pour le moment.', !!lire());
      return;
    }
    bouton.hidden = !liste;
    // « Prête » seulement si les fichiers sont encore là : l'appareil peut vider ses copies (stockage plein, longue absence)
    if (lire() === emp && await copieLa()) { montrer('Prête : les simulations s\'ouvrent sans réseau sur cet appareil.', true); bouton.textContent = 'Préparer de nouveau'; }
    else if (lire() === emp) montrer('L\'appareil a effacé ses copies : préparez de nouveau pour s\'en servir sans réseau.');
    else if (lire()) montrer('Une nouvelle version est publiée : préparez de nouveau pour la garder sans réseau.');
  }

  /** Attend que le service worker soit en marche (il finit de ranger le catalogue), 60 s au plus. */
  function actif() {
    montrer('Dernière étape : mise en place…');
    return Promise.race([navigator.serviceWorker.ready, new Promise((r) => { setTimeout(r, 60000); })]);
  }

  /** Tous les fichiers de la liste sont-ils encore gardés sur l'appareil ? */
  async function copieLa() {
    try {
      const cles = new Set((await (await caches.open(CACHE)).keys()).map((q) => q.url));
      return liste.fichiers.every((f) => cles.has(new URL(f, location.href).href.split('#')[0]) || f === './');
    } catch { return false; }
  }

  bouton.addEventListener('click', async () => {
    if (!liste || bouton.disabled) return;
    bouton.disabled = true;
    barre.style.transform = 'scaleX(0)';
    jauge.hidden = false;
    const finir = (txt, pret) => { jauge.hidden = true; bouton.disabled = false; montrer(txt, pret); };
    navigator.storage?.persist?.().catch(() => {});
    // service worker du site : sert la page et ses fichiers sans réseau (il garde aussi le catalogue) ; sans lui, les
    // copies ne serviraient à rien
    let cache;
    try {
      await navigator.serviceWorker.register('../sw.js', { scope: '../' });
      cache = await caches.open(CACHE);
    } catch {
      finir('Cet appareil refuse de garder les fichiers (navigation privée ?). Ouvrez la page dans une fenêtre normale.');
      return;
    }
    const N = liste.fichiers.length;
    let fait = 0, rates = 0, plein = false;
    const un = async (f) => {
      const url = new URL(f, location.href).href.split('#')[0];
      try {
        const brut = await fetch(url, { cache: 'no-cache' });
        if (!brut.ok) throw new Error(String(brut.status));
        // copie sans en-tête Vary : la page demande ses modules avec d'autres en-têtes (Origin) que ce fetch, et
        // le cache refuserait alors de les resservir
        const h = new Headers(brut.headers);
        h.delete('vary');
        const r = new Response(await brut.blob(), { status: brut.status, statusText: brut.statusText, headers: h });
        // la page : clé sans recherche (comme le service worker) ; aussi sous index.html
        if (f === './') { const cle = url.split('?')[0]; await cache.put(cle, r.clone()); await cache.put(`${cle}index.html`, r); }
        else await cache.put(url, r);
      } catch (err) { rates++; plein ||= err?.name === 'QuotaExceededError'; }
      fait++;
      barre.style.transform = `scaleX(${(fait / N).toFixed(3)})`;
      montrer(`Téléchargement : ${fait} / ${N} fichiers…`);
    };
    // quatre téléchargements à la fois
    const file = [...liste.fichiers];
    await Promise.all(Array.from({ length: 4 }, async () => { while (file.length) await un(file.shift()); }));
    if (rates) finir(`${rates} fichier${rates > 1 ? 's' : ''} sur ${N} n'${rates > 1 ? 'ont' : 'a'} pas pu être téléchargé${rates > 1 ? 's' : ''}. ${plein ? 'L\'appareil n\'a plus de place : libérez-en, puis réessayez.' : 'Réessayez avec un meilleur réseau.'}`);
    else { ecrire(emp); await actif(); finir('Prête : les simulations s\'ouvrent sans réseau sur cet appareil.', true); bouton.textContent = 'Préparer de nouveau'; }
  });
  // un seul écouteur du réseau à la fois (l'accueil est reconstruit à chaque retour d'une simulation)
  retirer?.();
  window.addEventListener('online', verifier);
  window.addEventListener('offline', verifier);
  retirer = () => { window.removeEventListener('online', verifier); window.removeEventListener('offline', verifier); };
  verifier();
}
