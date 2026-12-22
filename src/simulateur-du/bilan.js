// Bilan d'une partie (fenêtre du résultat), le même pour la DU311 (main.js) et la DU311-T (t/main-t.js) : note, raison
// d'un échec dans l'ordre de la règle de réussite (scenarios.js, terminer), étapes à refaire avec leur page du manuel,
// fautes avec le geste juste, la page, l'étape et l'heure, règle de réussite, puis les boutons (Recommencer en premier
// tant que le scénario n'est pas réussi). Rend du HTML, sans toucher à la page : check-simulateur-du.mjs le contrôle.
import { t, en } from './i18n.js';
import { POINTS_INSPECTION } from './scenarios.js';

const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const mmss = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
const page = (n) => `${t('page')}\u00a0${n}`;

/** Raisons d'un échec : étapes pas finies, faute critique, note sous 70. crit : la faute critique. */
export function raisons(p, def, crit = critique(p)) {
  if (p.reussi || p.abandon) return [];
  const r = [];
  if (p.etape < def.etapes.length) r.push(t('raison_etapes'));
  if (crit) r.push(`${t('raison_critique')} ${t(crit.t)}`);
  if (p.note < 70) r.push(t('raison_note'));
  return r;
}
const critique = (p) => p.fautes.find((f) => f.id === p.arretCritique) || p.fautes.find((f) => f.critique);

/** Même faute, même geste juste, même objet : une seule ligne, avec chaque heure. */
export function grouper(fautes) {
  const g = new Map();
  for (const f of fautes) {
    const cle = JSON.stringify([f.id, f.geste, f.detail]);
    const x = g.get(cle);
    if (x) { x.pts += f.pts; x.temps.push(f.temps); } else g.set(cle, { ...f, temps: [f.temps] });
  }
  return [...g.values()];
}

/** Une faute : points, texte, étape et heure, page (si le texte ne la cite pas déjà), puis ce qu'il fallait faire. */
function ligne(f, def) {
  const geste = f.geste ? t(f.geste) : '';
  // point d'inspection en cause : ce qu'on y voyait (défaut manqué, ou pièce conforme signalée à tort) et sa page
  const q = f.detail && POINTS_INSPECTION.find((x) => x.id === f.detail);
  const cite = (n) => new RegExp(`\\bp\\. ?${n}\\b`).test(`${t(f.t)} ${geste}`);
  const infos = [f.page && !cite(f.page) ? page(f.page) : '', f.etape ? t('etape_no', Math.min(f.etape, def.etapes.length)) : '', f.temps.map(mmss).join(', ')].filter(Boolean);
  return `<li>−${f.pts} ${esc(t(f.t))}${f.temps.length > 1 ? ` (× ${f.temps.length})` : ''}${f.critique ? ' ⛔' : ''} <small>${esc(infos.join(' · '))}</small>${
    q ? `<br><small>${esc(t(q.t))}${en() ? ':' : ' :'} ${esc(t(f.id === 'insp-faux' ? q.ok : q.ko))} (${esc(page(q.page))})</small>` : ''}${
    geste ? `<span class="res-geste"><b>${esc(t('bon_geste'))}</b> ${esc(geste)}</span>` : ''}</li>`;
}
export const listeFautes = (p, def) => (p.fautes.length ? `<ul class="res-fautes">${grouper(p.fautes).map((f) => ligne(f, def)).join('')}</ul>` : `<p>${esc(t('aucune_faute'))}</p>`);

/**
 * Contenu de la fenêtre du résultat. p : partie finie ; def : son scénario ; suivant : y a-t-il un scénario après ;
 * demoJouee : la démonstration a joué une partie du scénario ; source : manuel des pages citées, si ce n'est pas celui
 * du modèle. Boutons : data-r = re, suiv, menu.
 */
export function htmlBilan(p, def, { suivant = false, demoJouee = false, source = '' } = {}) {
  const n = def.etapes.length, crit = critique(p);
  const arret = !!p.arretCritique && p.etape < n;   // « Partie arrêtée » nomme déjà la faute critique
  const R = raisons(p, def, arret ? null : crit), reste = def.etapes.slice(p.etape);
  const bouton = (r, lib, prim) => `<button class="btn${prim ? ' prim' : ''}" data-r="${r}">${esc(lib)}</button>`;
  return `<div class="f-tete"><b id="resultat-t">${esc(t(def.titre))}</b><button class="fermer" data-ferme="resultat" aria-label="${esc(t('fermer'))}">✕</button></div>
      <div class="res-tete ${p.reussi ? 'ok' : 'ko'}"><span class="res-note">${p.note}<small>/100</small></span><span>${esc(p.reussi ? t('reussi') : t('echoue'))}<br><small>${esc(t(p.aide ? 'avec_aide' : 'sans_aide'))} · ${esc(t('temps'))} ${mmss(p.temps)} · ${esc(t('etapes'))} ${p.etape}/${n}</small></span></div>
      ${p.abandon ? `<p class="note">${esc(t('abandon'))}</p>` : ''}
      ${demoJouee && !p.abandon ? `<p class="demo-note">${esc(t('demo_partie'))}</p>` : ''}
      ${arret ? `<p class="res-arret">⛔ ${esc(t('arret_critique'))} ${esc(t(crit.t))}</p>` : ''}${R.length ? `<ul class="res-raisons">${R.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
      ${reste.length ? `<h4>${esc(t('a_refaire'))}</h4><ol class="res-reste" start="${p.etape + 1}">${reste.map((x) => `<li>${esc(t(x.t))} <small>${esc(page(x.page))}</small></li>`).join('')}</ol>` : ''}
      <h4>${esc(t('fautes'))}</h4>${listeFautes(p, def)}
      ${p.reussi && p.aide && !demoJouee ? `<p class="note">${esc(t('refaire_seul'))}</p>` : ''}
      <p class="note">${esc(t('regle_reussite'))}${source ? `<br>${esc(source)}` : ''}</p>
      <div class="btns">${bouton('re', t('recommencer'), !p.reussi)}${suivant ? bouton('suiv', t('suivant'), p.reussi) : ''}${bouton('menu', t('menu'), p.reussi && !suivant)}</div>`;
}

/** « Derniers essais » du menu (progres.historique, le plus récent en tête) : date, scénario, note. '' s'il est vide. */
export function htmlHistorique(essais, scenarios) {
  if (!essais.length) return '';
  return `<h3>${esc(t('historique'))}</h3><ol class="histo">${essais.map((x) => {
    const sc = scenarios.find((y) => y.id === x.id), d = new Date(x.date);
    const quand = Number.isNaN(d.getTime()) ? '' : d.toLocaleString(en() ? 'en-CA' : 'fr-CA', { dateStyle: 'short', timeStyle: 'short' });
    return `<li><span>${esc(quand)}</span><b>${esc(sc ? t(sc.titre) : x.id)}</b><span>${x.reussi ? '✔ ' : ''}${x.score}/100${typeof x.aide === 'boolean' ? ` <small>${esc(t(x.aide ? 'avec_aide' : 'sans_aide'))}</small>` : ''}</span></li>`;
  }).join('')}</ol>`;
}

/** Aide « Pour commencer » : le scénario de démarrage id, avec son numéro dans le menu et ses étapes. Tiré de la liste, il
 *  reste juste quand un scénario est ajouté ou qu'une étape change. */
export function texteDebut(liste, id) {
  const n = liste.findIndex((d) => d.id === id), d = liste[n];
  const suite = d.etapes.map((x) => (/\bp\. ?\d/.test(t(x.t)) ? t(x.t) : `${t(x.t)} (${page(x.page)})`)).join(en() ? '; ' : '\u00a0; ');
  return t('debut_texte', n + 1, t(d.titre), suite);
}
