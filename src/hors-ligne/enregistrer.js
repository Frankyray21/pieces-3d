// Usage hors ligne du catalogue (sous terre, sans réseau). La version publiée enregistre son service worker (sw.js,
// écrit au build par vite.config.js) : il garde sur l'appareil la page et les équipements de la vitrine. Ce module
// le dit à l'utilisateur : message quand l'appareil devient prêt, infobulle du numéro de version, et pastille
// « Hors ligne » à côté du numéro quand l'appareil n'a aucun réseau.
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

  if (!import.meta.env.PROD) return; // serveur de développement : rien n'est gardé
  if (window.Capacitor || window.catalogueDesktop) return; // APK Android ou app pour ordinateur : les fichiers sont déjà dans l'app
  const sw = navigator.serviceWorker;
  if (!sw) return; // navigation privée, adresse http…
  const pret = (silencieux) => {
    if (badge) badge.title = `${titre} · prêt hors ligne`;
    if (!silencieux) toast('Catalogue prêt hors ligne : les équipements s’ouvrent maintenant sans réseau.');
    navigator.storage?.persist?.().catch(() => {});
  };
  sw.addEventListener('message', (e) => { if (e.data?.type === 'catalogue-pret') pret(e.data.silencieux); });
  sw.register('sw.js', { scope: './' }).then((reg) => {
    if (reg.active) { sw.controller?.postMessage({ type: 'catalogue-etat' }); reg.update().catch(() => {}); }
  }).catch(() => {});
  // nouvelle version publiée : vérifiée au retour du réseau
  window.addEventListener('online', () => sw.getRegistration().then((r) => r?.update()).catch(() => {}));
}
