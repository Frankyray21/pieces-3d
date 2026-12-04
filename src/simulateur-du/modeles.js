// Modèles de foreuses du simulateur DU : un seul simulateur, un menu de modèles (décision de François, 2026-12-03).
// Le modèle vient de l'adresse (?modele=du311t) ; en choisir un autre recharge la page avec le sien. Chaque modèle
// a sa page (main.js : DU311 sur roues ; t/main-t.js : DU311-T sur chenilles) et garde sa progression à part.
import * as progres from './progres.js';

export const MODELES = [
  { id: 'du311', t: 'modele_du311', etat: 'modele_dispo', pret: true },
  { id: 'du311t', t: 'modele_du311t', etat: 'modele_t', pret: true },
  { id: 'du411', t: 'modele_du411', etat: 'modele_manuel' },
  { id: 'du412i', t: 'modele_du412i', etat: 'modele_manuel' },
];

const demande = (() => { try { return new URLSearchParams(location.search).get('modele'); } catch (e) { return null; } })();
/** Modèle de la page : celui de l'adresse s'il est prêt, sinon la DU311. */
export const MODELE = MODELES.some((m) => m.pret && m.id === demande) ? demande : 'du311';

/** Adresse du simulateur pour un modèle (les autres réglages de l'adresse sont gardés). */
export function urlModele(id) {
  const u = new URL(location.href);
  if (id === 'du311') u.searchParams.delete('modele'); else u.searchParams.set('modele', id);
  return u.href;
}

/** Remplit le choix du modèle dans le menu (el) ; t et esc : traduction et échappement de la page. */
export function menuModeles(el, t, esc) {
  el.innerHTML = `<h3>${esc(t('modeles'))}</h3><div class="modeles">${MODELES.map((x) => `
    <button class="modele${x.id === MODELE ? ' on' : ''}" data-modele="${x.id}"${x.pret ? '' : ' disabled'}${x.id === MODELE ? ' aria-current="true"' : ''}><b>Sandvik ${esc(t(x.t))}</b><small>${esc(t(x.etat))}</small>${x.pret ? '' : `<em>${esc(t('bientot'))}</em>`}</button>`).join('')}</div>`;
  el.querySelectorAll('[data-modele]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.modele !== MODELE) location.href = urlModele(b.dataset.modele);
  }));
}

/**
 * Stockage de la progression d'un modèle : celui du navigateur, clés suffixées du modèle (la DU311 garde les clés
 * d'origine). À passer à progres.lire, progres.garder et progres.effacer.
 */
export function stockageModele(id) {
  let s = null;
  try { s = window.localStorage; } catch (e) { /* stockage refusé : rien n'est gardé */ }
  const k = (cle) => `${cle}-${id}`;
  return {
    getItem: (cle) => { try { return s ? s.getItem(k(cle)) : null; } catch (e) { return null; } },
    setItem: (cle, v) => { try { s?.setItem(k(cle), v); } catch (e) { /* plein ou refusé */ } },
    removeItem: (cle) => { try { s?.removeItem(k(cle)); } catch (e) { /* refusé */ } },
  };
}

/** « Effacer mes résultats » : la progression de tous les modèles (nouvel opérateur sur le même appareil). */
export function effacerProgression() {
  progres.effacer();
  for (const m of MODELES) if (m.id !== 'du311') progres.effacer(stockageModele(m.id));
}
