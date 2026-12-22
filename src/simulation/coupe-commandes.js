// Coupe du trou : ce que l'écran (ecran.js) lui ajoute pour qu'elle obéisse, devant une classe : le bouton « Précédent »
// du navigateur, le lien de la vue montrée, les touches du clavier et de la télécommande de présentation.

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
  // vue tournée à la main : angles (degrés), zoom (%), déplacement (millièmes)
  if (p.prise) o.push(`cam${[p.voulu.lacet, p.voulu.tangage].map((a) => Math.round((a * 180) / Math.PI)).concat(Math.round(p.voulu.zoom * 100), p.voulu.decal.map((v) => Math.round(v * 1000))).join('_')}`);
  return o;
}
/** Options remplacées par optionsVue (celles du lien d'origine ne comptent plus). */
export const OPTION_VUE = /^(coupe|grande|sequence|chap\d+|pasapas|couronne|ouverte|face|pieces|tete|entiere|sanscarotte|aveccarotte|hachure|cam[-\d_]+)$/;

/** Ouvre la vue demandée par l'adresse ; ouvrir() : ouvre la coupe. Rend l'angle de vue à poser quand la vue sera prête, ou null. */
export function ouvrirVue(coupe, options, ouvrir) {
  const a = (x) => options.includes(x), n = options.map((o) => /^chap(\d+)$/.exec(o)).find(Boolean), seq = a('sequence') || !!n;
  if (!seq && !['coupe', 'tete', 'couronne', 'pieces'].some(a)) return null;
  ouvrir();
  if (a('grande')) coupe.agrandir(true);
  if (a('pasapas')) coupe.pasAPas(true);
  if (seq) coupe.sequence(true, n ? Number(n[1]) - 1 : 0);
  else if (a('couronne')) { coupe.couronne(true); if (a('ouverte') || a('face')) coupe.cadrerCouronne(a('face') ? 'face' : 'ouverte'); }
  else if (a('pieces')) coupe.eclater(true);
  else if (a('tete')) coupe.tete(true);
  if (a('sanscarotte') || a('aveccarotte')) coupe.carotte(a('aveccarotte'));
  if (a('entiere')) coupe.entiere(true);
  if (a('hachure')) coupe.transparent(false);
  const c = options.map((o) => /^cam(-?\d+(?:_-?\d+){5})$/.exec(o)).find(Boolean)?.[1].split('_').map(Number);
  return c ? { lacet: (c[0] * Math.PI) / 180, tangage: (c[1] * Math.PI) / 180, zoom: Math.max(0.02, c[2] / 100), decal: c.slice(3).map((v) => v / 1000) } : null;
}

/** Ce que montre la coupe, en mots (« Lien copié : … »). */
export function nomVue(coupe) {
  if (!coupe?.ouvert) return '';
  if (coupe.enSequence) return `étape ${coupe.chapitreEnCours} de la séquence (${coupe.chapitres[coupe.chapitreEnCours - 1].titre})`;
  return `vue « ${coupe.vueCouronne ? 'Bit' : coupe.vuePieces ? 'Pièces' : coupe.vueTete ? 'Head' : 'Coupe du trou'} »`;
}

const VUES = ['face', 'dos', 'dessus', 'dessous', 'bout'];
/** Coupe agrandie : elle cache la grande vue, les touches de la caméra sont donc à elle (1 à 5, W A S D, R et V, + et −, 0).
 *  Rend vrai si la touche est prise. */
export function toucheCoupe(coupe, ev) {
  if (!coupe?.ouvert || !coupe.grande || ev.ctrlKey || ev.metaKey || ev.altKey) return false;
  if (ev.target?.closest?.('input, select, textarea, [contenteditable=""], [contenteditable="true"]')) return false;
  if (/^[1-9]$/.test(ev.key)) { const v = VUES[Number(ev.key) - 1]; if (v && !(v === 'bout' && coupe.pose.scene === 'tete')) coupe.vueRapide(v); return true; }
  if (/^Key[WASDRV]$/.test(ev.code)) return coupe.touche(ev.code);
  return /^([-+=_0]|Home)$/.test(ev.key) && coupe.touche(ev.key);
}

/** Ligne des étapes : l'étape la plus proche du doigt (ou de la souris) montre son nom, et s'ouvre quand on lâche ; on peut
 *  glisser de l'une à l'autre (au téléphone, une étape fait 12 px de large). */
export function viserEtapes(ligne) {
  const pts = [...ligne.querySelectorAll('[data-chap]')];
  let id = null, vise = null;
  const ecart = (b, x) => { const r = b.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - x); };
  const viser = (x) => {
    const b = x == null ? null : pts.reduce((a, c) => (ecart(c, x) < ecart(a, x) ? c : a));
    if (b !== vise) { vise?.classList.remove('vise'); b?.classList.add('vise'); vise = b; }
  };
  ligne.addEventListener('pointerdown', (ev) => { if (ev.button || !ev.isPrimary) return; id = ev.pointerId; try { ligne.setPointerCapture(id); } catch { /* pointeur parti */ } viser(ev.clientX); });
  ligne.addEventListener('pointermove', (ev) => { if (ev.pointerId === id) viser(ev.clientX); });
  const fin = (ev) => {
    if (ev.pointerId !== id) return;
    const b = vise;
    id = null; viser(null);
    if (ev.type === 'pointerup') b?.click();
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) ligne.addEventListener(t, fin);
  // (le vrai clic qui suit l'appui a déjà été fait ci-dessus ; au clavier, detail vaut 0)
  ligne.addEventListener('click', (ev) => { if (ev.isTrusted && ev.detail) ev.stopImmediatePropagation(); }, true);
}
