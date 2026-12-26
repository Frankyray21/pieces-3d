// Coupe du trou (coupe.js) : la barre orange de la séquence est une barre de vidéo. On clique, ou on glisse : la classe y va
// tout de suite, et une bulle dit l'étape. Un repère clair marque chaque coup (« clac ! », « casse ! ») ; tout près de lui,
// la barre s'y accroche, un peu avant le ralenti. La séquence attend pendant qu'on glisse, puis reprend comme elle était.
import './coupe-avance.css';
import { AVANT_COUP } from './coupe-coups.js';

const AIMANT = 7; // px : on s'accroche au coup d'aussi près (valeur à l'œil)

/** el : la barre (.sm-seq-barre) ; etapes() : [{ nom, duree (s), coups: [s] }] ; aller(i, t) : au temps t de l'étape i ;
 *  tenir(on) : la séquence attend pendant qu'on glisse (on), puis reprend comme elle était. */
export function creerAvance(el, { etapes, aller, tenir }) {
  const bulle = document.createElement('p'), reperes = document.createElement('div');
  bulle.className = 'sm-avance-bulle'; bulle.hidden = true;
  reperes.className = 'sm-avance-reperes';
  el.append(reperes, bulle);
  let l = [], total = 1, cle = '';
  /** Place des étapes et de leurs coups (elle change avec la profondeur du trou : durée des trajets). */
  function placer() {
    l = etapes(); total = 0;
    for (const e of l) { e.debut = total; total += e.duree; }
    const k = l.map((e) => e.duree.toFixed(2)).join();
    if (k === cle) return;
    cle = k;
    const place = (t) => `left:${((100 * t) / total).toFixed(3)}%`;
    reperes.innerHTML = l.map((e, i) => (i ? `<span style="${place(e.debut)}"></span>` : '') + e.coups.map((t) => `<b style="${place(e.debut + t)}"></b>`).join('')).join('');
  }
  /** Étape et moment sous le pointeur ; coup : on y est accroché. */
  function viser(x) {
    const b = el.getBoundingClientRect(), pas = total / (b.width || 1);
    let T = Math.max(0, Math.min(total - 1e-3, (x - b.left) * pas)), coup = false, mieux = AIMANT * pas;
    for (const e of l) for (const t of e.coups) { const d = Math.abs(e.debut + t - T); if (d < mieux) { mieux = d; coup = e.debut + t; } }
    if (coup) T = coup;
    const i = Math.max(0, l.findLastIndex((e) => e.debut <= T + 1e-6)), t = T - l[i].debut;
    return { i, t: coup ? Math.max(0, t - AVANT_COUP) : t, coup: !!coup, x: T / pas, large: b.width };
  }
  function dire(v) {
    bulle.hidden = !v;
    if (!v) return;
    bulle.innerHTML = `<b>${v.i + 1}</b> ${l[v.i].nom}${v.coup ? ' <em>le coup</em>' : ''}`;
    const e = el.offsetWidth ? v.large / el.offsetWidth : 1, w = bulle.offsetWidth;
    bulle.style.left = `${Math.max(4, Math.min(el.offsetWidth - w - 4, v.x / e - w / 2)).toFixed(0)}px`;
  }
  let doigt = null, vu = null;
  const suivre = (ev) => { const v = viser(ev.clientX); dire(v); if (vu && v.i === vu.i && Math.abs(v.t - vu.t) < 0.02) return; aller(v.i, v.t, !vu); vu = v; };
  el.addEventListener('pointerenter', placer);
  el.addEventListener('pointerdown', (ev) => {
    if (ev.button || doigt !== null) return;
    ev.preventDefault(); ev.stopPropagation(); // (le clavier reste où il était)
    placer(); doigt = ev.pointerId; vu = null;
    try { el.setPointerCapture(doigt); } catch { /* pointeur déjà parti */ }
    el.classList.add('tenue'); tenir(true); suivre(ev);
  });
  el.addEventListener('pointermove', (ev) => { if (ev.pointerId === doigt) suivre(ev); else if (doigt === null && ev.pointerType === 'mouse') dire(viser(ev.clientX)); });
  const finir = (ev) => {
    if (ev.pointerId !== doigt) return;
    doigt = null; el.classList.remove('tenue'); tenir(false);
    if (ev.pointerType !== 'mouse' || !el.matches(':hover')) dire(null);
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, finir);
  el.addEventListener('pointerleave', () => { if (doigt === null) dire(null); });
  /** Lâche la barre tenue (aide ou Réglages ouverts au clavier : le film reprenait dessous). */
  return { placer, lacher() { if (doigt !== null) finir({ pointerId: doigt }); } };
}
