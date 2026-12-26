// Coupe du trou : ce que l'écran (ecran.js) lui ajoute pour qu'elle obéisse, devant une classe : le bouton « Précédent »
// du navigateur, le lien de la vue montrée, les touches du clavier et de la télécommande de présentation ; l'étape gardée,
// le bouton « Trou », « Revoir le coup », la page du catalogue. Styles : coupe-commandes.css.
import './coupe-commandes.css';

/**
 * Bouton « Précédent » (navigateur, téléphone) : il réduit la coupe agrandie, ferme la coupe ouverte, et seulement ensuite
 * quitte la page. Chaque ouverture ou agrandissement ajoute une entrée à l'historique, à la même adresse (main.js n'en
 * sait rien : pas de rechargement) ; ×, « Réduire » et Échap reculent dans l'historique au lieu d'y ajouter : un seul
 * « Précédent » suffit toujours. Une coupe ouverte par un lien direct n'ajoute qu'une entrée : « Précédent » la ferme.
 * niveau() : 0 fermée, 1 ouverte, 2 agrandie ; poser(n) : amène la coupe là. Entrée : { coupe: niveau, sous: [niveaux d'en dessous] }.
 */
export function creerRetour({ niveau, poser }) {
  const adresse = () => location.href.replace(/\+defi\b/, ''), ici = adresse(); // (defi.js retire son option en route)
  let enRoute = 0; // recul demandé ici, pas encore arrivé (minuterie : un recul perdu ne bloque pas la suite)
  let pose = false; // la coupe est en train d'être amenée au niveau de l'historique
  function suivre() {
    if (enRoute || pose) return;
    if (history.state?.coupe == null) history.replaceState({ ...history.state, coupe: 0, sous: [] }, '');
    const n = niveau(), { coupe: a, sous = [] } = history.state;
    if (n > a) history.pushState({ coupe: n, sous: [...sous, a] }, '');
    else if (n < a) {
      const i = sous.lastIndexOf(n);
      if (i < 0) { history.replaceState({ coupe: n, sous }, ''); return; }
      enRoute = setTimeout(() => { enRoute = 0; history.replaceState({ coupe: niveau(), sous: [] }, ''); }, 1500);
      history.go(i - sous.length);
    }
  }
  const surRetour = () => {
    if (adresse() !== ici) return; // autre page : main.js
    if (enRoute) { clearTimeout(enRoute); enRoute = 0; suivre(); return; }
    if (history.state?.coupe != null) { pose = true; poser(history.state.coupe); pose = false; }
    suivre();
  };
  window.addEventListener('popstate', surRetour);
  return { suivre, detruire() { clearTimeout(enRoute); window.removeEventListener('popstate', surRetour); } };
}

/** Options d'adresse qui rouvrent la vue montrée (main.js les laisse passer, ouvrirVue les lit). */
export function optionsVue(coupe) {
  if (!coupe?.ouvert) return [];
  const o = ['coupe'], p = coupe.pose;
  if (coupe.grande) o.push('grande');
  if (coupe.enSequence) {
    o.push('sequence');
    if (coupe.chapitreEnCours > 1) o.push(`chap${coupe.chapitreEnCours}`);
    if (coupe.enPasAPas) o.push('pasapas');
  } else if (coupe.vueCouronne) o.push('couronne', ...(coupe.couronneOuverte ? ['ouverte'] : coupe.couronneDeFace ? ['face'] : []));
  else if (coupe.vuePieces) o.push('pieces');
  else if (coupe.vueTete) o.push('tete');
  if (coupe.vueTete && coupe.teteEntiere) o.push('entiere');
  if (coupe.avecCarotte === coupe.vueCouronne) o.push(coupe.avecCarotte ? 'aveccarotte' : 'sanscarotte'); // (la vue « Bit » l'enlève d'elle-même)
  if (!coupe.enTransparence) o.push('hachure');
  if (!coupe.avecAides) o.push('sansaides');
  // vue tournée à la main : angles (degrés), zoom (%), déplacement (millièmes)
  if (p.prise || p.tournee) o.push(`cam${[p.voulu.lacet, p.voulu.tangage].map((a) => Math.round((a * 180) / Math.PI)).concat(Math.round(p.voulu.zoom * 100), p.voulu.decal.map((v) => Math.round(v * 1000))).join('_')}`);
  return o;
}
/** Options remplacées par optionsVue (celles du lien d'origine ne comptent plus). */
export const OPTION_VUE = /^(coupe|grande|sequence|chap\d+|pasapas|couronne|ouverte|face|pieces|tete|entiere|sanscarotte|aveccarotte|hachure|sansaides|cam[-\d_]+)$/;

/** Ouvre la vue demandée par l'adresse ; ouvrir() : ouvre la coupe. Rend l'angle de vue à poser quand la vue sera prête, ou null. */
export function ouvrirVue(coupe, options, ouvrir) {
  const a = (x) => options.includes(x), n = options.map((o) => /^chap(\d+)$/.exec(o)).find(Boolean), seq = a('sequence') || !!n;
  if (!seq && !['coupe', 'tete', 'couronne', 'pieces'].some(a)) return null;
  ouvrir();
  if (a('grande')) coupe.agrandir(true);
  if (seq || a('pasapas')) coupe.pasAPas(a('pasapas'));
  if (seq) coupe.sequence(true, n ? Number(n[1]) - 1 : 0);
  else if (a('couronne')) { coupe.couronne(true); if (a('ouverte') || a('face')) coupe.cadrerCouronne(a('face') ? 'face' : 'ouverte'); }
  else if (a('pieces')) coupe.eclater(true);
  else if (a('tete')) coupe.tete(true);
  if (a('sanscarotte') || a('aveccarotte')) coupe.carotte(a('aveccarotte'));
  if (a('entiere')) coupe.entiere(true);
  if (a('hachure')) coupe.transparent(false);
  if (a('sansaides')) coupe.aides(false);
  const c = options.map((o) => /^cam(-?\d+(?:_-?\d+){5})$/.exec(o)).find(Boolean)?.[1].split('_').map(Number);
  return c ? { lacet: (c[0] * Math.PI) / 180, tangage: (c[1] * Math.PI) / 180, zoom: Math.max(0.02, c[2] / 100), decal: c.slice(3).map((v) => v / 1000) } : null;
}

/** Ce que montre la coupe, en mots (« Lien copié : … »). */
export function nomVue(coupe) {
  if (!coupe?.ouvert) return '';
  if (coupe.enSequence) return `étape ${coupe.chapitreEnCours} de la séquence (${coupe.chapitres[coupe.chapitreEnCours - 1].titre})`;
  return `vue « ${coupe.vueCouronne ? 'Bit' : coupe.vuePieces ? 'Pièces' : coupe.vueTete ? 'Head' : 'Trou'} »`;
}

// ---------------------------------------------------------------- l'étape gardée
/** Bouton « Séquence » : l'étape où il ramène, à côté du mot (« Séquence 12/20 ») ; i : comptée de 0 ; null : le début. */
export function direEtapeGardee(b, i, chapitres) {
  let n = b.querySelector('.sm-seq-n');
  if (!n) { n = document.createElement('span'); n.className = 'sm-seq-n'; b.append(n); b.dataset.mot = b.title; }
  n.textContent = i == null ? '' : ` ${i + 1}/${chapitres.length}`;
  b.title = i == null ? b.dataset.mot : `Séquence, étape ${i + 1} sur ${chapitres.length} : ${chapitres[i].titre}. Elle reprend où on l'a quittée, en pause si elle l'était ; le premier point de la ligne repart du début`;
}

const CLE_MEMOIRE = 'pieces3d.simulation.coupe';
/**
 * Ce que l'onglet retient de la coupe (sessionStorage) : l'étape gardée et le pas à pas, les mêmes d'une machine à l'autre
 * (elles ont les mêmes étapes), et la vue laissée sur chaque machine. Écrit à chaque étape et en quittant la page : une étape
 * ne se perd ni par F5 (bouton « diaporama » de bien des télécommandes), ni en changeant la qualité ou la profondeur.
 */
export function creerMemoire(id, coupe, options) {
  const lire = () => { try { return JSON.parse(sessionStorage.getItem(CLE_MEMOIRE)) || {}; } catch { return {}; } };
  const garder = () => {
    try { sessionStorage.setItem(CLE_MEMOIRE, JSON.stringify({ etape: coupe.etapeGardee, pas: coupe.enPasAPas, vues: { ...lire().vues, [id]: optionsVue(coupe) } })); } catch { /* stockage refusé : rien n'est retenu */ }
  };
  const { etape, pas, vues } = lire();
  coupe.garderEtape(etape);
  if (pas && (history.state?.coupe > 0 || !options.some((o) => OPTION_VUE.test(o)))) coupe.pasAPas(true); // (un lien rouvre exactement ce qu'il dit)
  coupe.panneau.addEventListener('etapegardee', garder);
  window.addEventListener('pagehide', garder);
  return {
    /** Vue laissée ici, en options d'adresse, quand la page revient d'elle-même (niveau : creerRetour, history.state) ; ou null. */
    vue(niveau) {
      if (!(niveau > 0) || !vues?.[id]?.length) return null;
      return [...vues[id].filter((x) => x !== 'grande'), ...(niveau > 1 ? ['grande'] : [])];
    },
    detruire() { garder(); window.removeEventListener('pagehide', garder); },
  };
}

// ---------------------------------------------------------------- quelle vue est ouverte
/** Suit les boutons des vues (leur aria-pressed) : « Trou » est allumé quand aucune autre ne l'est ; panneau.dataset.ici : la
 *  vue ouverte (sequence, descente, tete, couronne, eclatee, trou). surAutre() : une autre vue que le trajet vient de s'ouvrir. */
export function suivreVues(panneau, surAutre) {
  const bs = [...panneau.querySelectorAll('.sm-coupe-modes [data-sequence], .sm-coupe-modes [data-descente], .sm-coupe-modes [data-tete], .sm-coupe-modes [data-couronne], .sm-coupe-modes [data-eclatee]')];
  const bTrou = panneau.querySelector('[data-trou]');
  const voir = () => {
    const b = bs.find((x) => x.getAttribute('aria-pressed') === 'true'), ici = b ? ['sequence', 'descente', 'tete', 'couronne', 'eclatee'].find((n) => n in b.dataset) : 'trou';
    bTrou.setAttribute('aria-pressed', String(!b));
    if (panneau.dataset.ici === ici) return;
    panneau.dataset.ici = ici;
    if (b && ici !== 'descente') surAutre();
  };
  const mo = new MutationObserver(voir);
  for (const b of bs) mo.observe(b, { attributes: true, attributeFilter: ['aria-pressed'] });
  voir();
}

// ---------------------------------------------------------------- « Revoir le coup »
export const AVANT_COUP = 0.5; // s avant le ralenti (valeur à l'œil)
/** Débuts (s) des coups d'une étape : ses ralentis (rythmes : coupe-coups.js). */
export const coupsDe = (c) => (c.rythme || []).filter((q, i, l) => q.marque && !l[i - 1]?.marque).map((q) => q.t0);
/** Où reprendre (s dans l'étape c, au temps t) pour revoir son coup : un peu avant le dernier ralenti commencé, ou avant le
 *  premier. Deux appuis de suite : le coup d'avant. null : pas de coup dans cette étape. (Rythmes : coupe-coups.js.) */
export function coupARevoir(c, t = 0) {
  const debuts = coupsDe(c), d = debuts.filter((x) => t > x + 1).at(-1) ?? debuts[0];
  return d == null ? null : Math.max(0, d - AVANT_COUP);
}

// ---------------------------------------------------------------- page du catalogue
const CATALOGUE = { BQ: { tete: 'P010', overshot: 'P017' }, NQ: { tete: 'P022', overshot: 'P032' } }; // (../#epiroc-ith : data.json)
/** Vues « Head » et « Pièces » : les pages du catalogue des pièces montrées, à côté de « Détails », dans un nouvel onglet. */
export function lienCatalogue(panneau, serie) {
  const P = CATALOGUE[serie], b = panneau.querySelector('.sm-coupe-suite');
  if (!P || !b) return;
  const el = document.createElement('span'), a = (p, nom) => `<a href="../#epiroc-ith.${p}" target="_blank" rel="noopener" title="Page du catalogue 3D : ${nom} (nouvel onglet)">${nom}</a>`;
  el.className = 'sm-coupe-cat';
  el.innerHTML = `Page du catalogue :${a(P.tete, 'head (tête)')}${a(P.overshot, 'overshot')}`;
  b.before(el);
}

const VUES = ['face', 'dos', 'dessus', 'dessous', 'bout'];
/** Coupe agrandie : elle cache la grande vue, les touches de la caméra sont donc à elle (1 à 5, W A S D, R et V, + et −, 0) ;
 *  pendant la séquence, R : revoir le coup. Rend vrai si la touche est prise. */
export function toucheCoupe(coupe, ev) {
  if (!coupe?.ouvert || !coupe.grande || ev.ctrlKey || ev.metaKey || ev.altKey) return false;
  if (ev.target?.closest?.('input, select, textarea, [contenteditable=""], [contenteditable="true"]')) return false;
  if (/^[1-9]$/.test(ev.key)) { const v = VUES[Number(ev.key) - 1]; if (v && !(v === 'bout' && coupe.pose.scene === 'tete')) coupe.vueRapide(v); return true; }
  if (ev.code === 'KeyR' && coupe.enSequence) { if (!ev.repeat) coupe.revoir(); return true; }
  if (/^Key[WASDRV]$/.test(ev.code)) return coupe.touche(ev.code);
  // ↑ ↓ tournent la vue ; ← → sont aux étapes, sauf si l'on tient déjà une vue hors séquence : ils la tournent (ils la faisaient perdre)
  if (/^Arrow(Up|Down)$/.test(ev.key) || (/^Arrow(Left|Right)$/.test(ev.key) && !coupe.enSequence && !coupe.descente && coupe.pose.prise)) return !ev.target?.closest?.('[role="radiogroup"]') && coupe.touche(ev.key, ev.shiftKey);
  return /^([-+=_0]|Home)$/.test(ev.key) && coupe.touche(ev.key);
}
