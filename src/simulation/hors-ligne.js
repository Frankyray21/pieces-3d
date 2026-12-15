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
      emp = await empreinte(txt);
    } catch {
      // pas de réseau (même si l'appareil se croit connecté)
      liste = null;
      bouton.hidden = true;
      montrer(lire() ? 'Sans réseau : les simulations préparées s\'ouvrent quand même.' : 'Pas de réseau pour le moment.', !!lire());
      return;
    }
    bouton.hidden = !liste;
    if (liste && lire() === emp) { montrer('Prête : les simulations s\'ouvrent sans réseau sur cet appareil.', true); bouton.textContent = 'Préparer de nouveau'; }
    else if (lire()) montrer('Une nouvelle version est publiée : préparez de nouveau pour la garder sans réseau.');
  }

  bouton.addEventListener('click', async () => {
    if (!liste) return;
    bouton.disabled = true;
    jauge.hidden = false;
    // service worker du site : sert la page et ses fichiers sans réseau (il garde aussi le catalogue)
    navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {});
    navigator.storage?.persist?.().catch(() => {});
    const cache = await caches.open(CACHE);
    const N = liste.fichiers.length;
    let fait = 0, rates = 0;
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
      } catch { rates++; }
      fait++;
      barre.style.transform = `scaleX(${(fait / N).toFixed(3)})`;
      montrer(`Téléchargement : ${fait} / ${N} fichiers…`);
    };
    // quatre téléchargements à la fois
    const file = [...liste.fichiers];
    await Promise.all(Array.from({ length: 4 }, async () => { while (file.length) await un(file.shift()); }));
    jauge.hidden = true;
    bouton.disabled = false;
    if (rates) montrer(`${rates} fichier${rates > 1 ? 's' : ''} sur ${N} n'${rates > 1 ? 'ont' : 'a'} pas pu être téléchargé${rates > 1 ? 's' : ''}. Réessayez avec un meilleur réseau.`);
    else { ecrire(emp); montrer('Prête : les simulations s\'ouvrent sans réseau sur cet appareil.', true); bouton.textContent = 'Préparer de nouveau'; }
  });
  // un seul écouteur du réseau à la fois (l'accueil est reconstruit à chaque retour d'une simulation)
  retirer?.();
  window.addEventListener('online', verifier);
  window.addEventListener('offline', verifier);
  retirer = () => { window.removeEventListener('online', verifier); window.removeEventListener('offline', verifier); };
  verifier();
}
