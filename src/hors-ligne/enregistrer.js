// Usage hors ligne du catalogue (sous terre, sans réseau). La version publiée enregistre son service worker (sw.js,
// écrit au build par vite.config.js) : il garde sur l'appareil la page et les équipements de la vitrine. Ce module
// suit où en est l'appareil et le dit : bloc « Sans réseau » de l'accueil (src/ui/features/sans-reseau.js, par
// suivre()), message quand l'appareil devient prêt, infobulle du numéro de version, et pastille « Hors ligne » à côté
// du numéro quand l'appareil n'a aucun réseau.
//
// Phases : « preparation » (faits / total fichiers), « pret », « echec » (téléchargement arrêté : repris tout seul au
// retour du réseau et toutes les 30 s, dix fois, ou par reessayer()), « impossible » (navigation privée, adresse
// http…), « appli » (APK Android, app pour ordinateur : les fichiers sont déjà dans l'app), « dev ».

export const DANS_APPLI = !!window.Capacitor || !!window.catalogueDesktop;
const etat = { phase: DANS_APPLI ? 'appli' : 'preparation', faits: 0, total: 0 };
const suiveurs = new Set();
const dire = (x) => { Object.assign(etat, x); for (const fn of suiveurs) fn(etat); };

/** fn(etat), tout de suite puis à chaque changement ; retourne la fonction qui arrête de suivre. */
export function suivre(fn) {
  suiveurs.add(fn);
  fn(etat);
  return () => suiveurs.delete(fn);
}

let essayer = () => {};
/** Nouvel essai demandé à la main après un échec. */
export const reessayer = () => { dire({ phase: 'preparation', faits: 0 }); essayer(); };

export function horsLigne({ toast }) {
  const badge = document.getElementById('version');
  const titre = badge?.title || '';
  const pastille = document.createElement('span');
  pastille.className = 'hors-ligne-pastille';
  pastille.textContent = 'Hors ligne';
  pastille.hidden = true;
  badge?.after(pastille);
  const reseau = () => { pastille.hidden = navigator.onLine !== false; };
  window.addEventListener('online', reseau);
  window.addEventListener('offline', reseau);
  reseau();

  if (DANS_APPLI) return;
  const sw = navigator.serviceWorker;
  // Serveur de développement, page autonome publiée en Artifact (scripts/build-artifact.mjs) : rien n'est gardé.
  if (!import.meta.env.PROD || document.getElementById('publication')) { dire({ phase: 'dev' }); return; }
  if (!sw) { dire({ phase: 'impossible' }); return; }

  const pret = (silencieux) => {
    if (badge) badge.title = `${titre} · prêt hors ligne`;
    if (!silencieux && etat.phase !== 'pret') toast('Catalogue prêt hors ligne : les équipements s’ouvrent maintenant sans réseau.');
    dire({ phase: 'pret' });
    navigator.storage?.persist?.().catch(() => {});
  };
  let arrete = false; // installation en échec : ses derniers fichiers arrivent encore, l'avancement n'est plus vrai
  sw.addEventListener('message', (e) => {
    if (e.data?.type === 'catalogue-pret') pret(e.data.silencieux);
    // une version plus récente qui s'installe ne change rien à ce qui est déjà prêt
    else if (e.data?.type === 'catalogue-progres' && etat.phase !== 'pret' && !arrete) dire({ phase: 'preparation', faits: e.data.faits, total: e.data.total });
  });
  sw.startMessages?.();

  let essais = 0, relance = 0;
  const suivis = new WeakSet();
  const installer = (reg) => {
    const w = reg.installing;
    if (!w || suivis.has(w)) return;
    suivis.add(w);
    arrete = false;
    w.addEventListener('statechange', () => {
      if (w.state !== 'redundant' || reg.active) return;
      echec();
    });
  };
  const echec = () => {
    if (etat.phase === 'pret') return;
    arrete = true;
    dire({ phase: 'echec' });
    if (relance || essais >= 10) return;
    essais++;
    relance = setTimeout(() => { relance = 0; essayer(); }, 30000);
  };
  essayer = () => sw.register('sw.js', { scope: './' }).then((reg) => {
    if (reg.active) { pret(true); reg.update().catch(() => {}); }
    installer(reg);
    reg.addEventListener('updatefound', () => installer(reg));
  }).catch(echec);
  if (sw.controller) pret(true); // visites suivantes : le catalogue vient déjà de l'appareil, dit tout de suite
  essayer();
  // nouvelle version publiée : vérifiée au retour du réseau ; première mise en réserve interrompue : reprise
  window.addEventListener('online', () => (etat.phase === 'pret' ? sw.getRegistration().then((r) => r?.update()).catch(() => {}) : essayer()));
}
