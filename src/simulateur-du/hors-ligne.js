// Usage hors ligne du simulateur (sous terre, sans réseau). La version publiée enregistre son service worker
// (simulateur-du/sw.js, écrit au build par vite.simulateur-du.config.js) : il garde sur l'appareil tout ce que la page
// charge, et ne devient actif qu'une fois tout gardé. Ce module dit où en est l'appareil : dans la fenêtre du code QR
// (« Cet appareil : prêt hors ligne. »), par un message quand il devient prêt ou qu'une nouvelle version est
// installée, et par la pastille « Hors ligne » de la barre quand l'appareil n'a aucun réseau.
import { t } from './i18n.js';
import { REGLAGES, niveauHabituel } from './qualite.js';

// Téléphone et tablette ne gardent que les fichiers allégés (travailleur, gaine), un ordinateur que les fichiers complets :
// le service worker lit « leger » dans sa propre adresse.
const SCRIPT = REGLAGES[niveauHabituel()].mobile ? 'sw.js?leger' : 'sw.js';

/**
 * toast(texte, ton) : message de la page. Appelé une fois la page chargée (rien n'est téléchargé deux fois).
 * version : celle de la page ouverte ; nouvelle(v) : une version v plus récente est installée sur l'appareil pendant
 * que la page est ouverte (la page l'ouvre tout de suite si rien n'est en cours, sinon propose de recharger).
 */
export function horsLigne({ toast, version = null, nouvelle = null }) {
  const etat = document.querySelector('#qr-etat');
  // data-t : le texte suit le changement de langue (majTextes)
  const dire = (cle) => { if (etat) { etat.dataset.t = cle; etat.textContent = t(cle); } };

  // pastille « Hors ligne » : l'appareil n'a aucun réseau ; le simulateur marche, les liens vers le site non
  const pastille = document.querySelector('#hors-ligne');
  const reseau = () => { if (pastille) pastille.hidden = navigator.onLine !== false; };
  window.addEventListener('online', reseau);
  window.addEventListener('offline', reseau);
  reseau();

  if (!import.meta.env.PROD) { dire('hl_dev'); return; } // serveur de développement : rien n'est gardé
  const sw = navigator.serviceWorker;
  if (!sw) { dire('hl_impossible'); return; } // navigateur sans service worker (navigation privée, adresse http…)

  // la page peut être servie par un autre service worker que le sien : celui du catalogue (adresse au-dessus) tient toute
  // page ouverte depuis lui, et ne garde rien du simulateur ; l'appareil n'est alors pas prêt
  const mien = (w) => !!w && new URL(w.scriptURL).pathname === new URL('sw.js', location.href).pathname;
  let pret = mien(sw.controller);
  // copie gardée : demander au navigateur de ne pas l'effacer quand l'appareil manque de place (une seule fois,
  // l'appareil prêt ; refusé sans rien changer là où le navigateur décide seul)
  let persistance = false;
  const garder = () => {
    if (persistance || !navigator.storage?.persist) return;
    persistance = true;
    navigator.storage.persisted().then((oui) => (oui ? oui : navigator.storage.persist())).catch(() => {});
  };
  const devenirPret = () => { pret = true; dire('hl_pret'); garder(); };
  if (pret) devenirPret(); else dire('hl_attente');
  sw.addEventListener('message', (e) => {
    if (e.data?.type !== 'du-sim-pret') return;
    const autre = version && String(e.data.version) !== String(version);
    if (autre && nouvelle) nouvelle(e.data.version);
    else if (autre || !pret) toast(pret ? t('hl_nouvelle', e.data.version) : t('hl_pret_toast'), 'ok');
    devenirPret();
  });
  sw.startMessages?.();

  // première mise en cache interrompue (réseau coupé, fichiers d'une publication en cours) : elle reprend à la
  // prochaine ouverture, au retour du réseau, et toutes les 30 s tant que la page reste ouverte (10 essais). Un seul
  // écouteur par service worker et par enregistrement, une seule relance programmée à la fois.
  let essais = 0, relance = 0;
  const suivis = new WeakSet();
  const suivre = (reg) => {
    const w = reg.installing;
    if (!w || suivis.has(w)) return;
    suivis.add(w);
    // installation échouée (réseau coupé, publication en cours) : nouvel essai dans 30 s, aussi quand une version
    // plus ancienne est déjà prête (sinon l'appareil resterait sur elle jusqu'à la prochaine ouverture)
    w.addEventListener('statechange', () => {
      if (w.state !== 'redundant') return;
      if (!pret) dire('hl_echec');
      if (relance || essais >= 10) return;
      essais++;
      relance = setTimeout(() => { relance = 0; verifier(); }, 30000);
    });
  };
  const enregistres = new WeakSet();
  const enregistrer = () => sw.register(SCRIPT, { scope: './' }).then((reg) => {
    if (reg.active) {
      devenirPret(); // (aussi pour une page rechargée sans passer par le service worker)
      // une version plus récente est-elle publiée ? Sans réseau, la vérification échoue sans rien changer.
      reg.update().catch(() => {});
    }
    suivre(reg);
    if (!enregistres.has(reg)) {
      enregistres.add(reg);
      reg.addEventListener('updatefound', () => suivre(reg));
    }
    return reg;
  });
  enregistrer().catch(() => { if (!pret) dire('hl_echec'); });
  // nouvelle version publiée : vérifiée aussi au retour du réseau et quand la page revient au premier plan.
  // Une première installation ratée efface l'enregistrement du simulateur : getRegistration rend alors celui du
  // catalogue, dont la portée couvre aussi cette page. Le nôtre est à refaire, sinon la préparation ne reprend jamais.
  const portee = new URL('./', location.href).href;
  const verifier = () => sw.getRegistration().then((reg) => (reg?.scope === portee ? reg.update() : enregistrer())).catch(() => {});
  window.addEventListener('online', verifier);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') verifier(); });
}
