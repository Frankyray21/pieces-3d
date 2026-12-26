// Coupe du trou (coupe.js) : règle de lecture. Le tube intérieur de 10 pi (3,05 m), avec sa tête, sa carotte et la
// couronne, dessiné tout entier et à l'échelle (mêmes proportions que la coupe) dans un petit schéma fixe, au bas de la
// vue. Le tube est si long (environ 80 fois l'épaisseur de la carotte) qu'une vue de près n'en montre qu'un bout : la
// règle dit combien il y a de carotte (0 à 3 m) et, avec un cadre orange, quel bout du tube la caméra regarde. On peut
// glisser le cadre : la caméra va voir là (aller). Le schéma est attaché au tube : quand le tube remonte dans les tiges
// ou sort à la surface, il montre toujours le même tube.
//
// Et la marque « Accéléré » des trajets abrégés (coupe-trajet.js), avec la profondeur et la tige qui défilent.
//
// creerRegle(vue, { R, L_TUBE, ech, aller }) rend { el, maj(o), acceler(txt), effacer(on), place(l, g), visibles(), liberer() }. R : rayons (unités), L_TUBE :
// longueur du tube (unités), ech : unités par mètre, aller(x) : la caméra va voir x (unités, repère du tube : 0 à la face
// de la couronne, négatif vers le collet).
import './coupe-regle.css';

const NS = 'http://www.w3.org/2000/svg';
const H = 37, Y = 11; // hauteur du schéma et de son axe (px, avant grossissement)
const f1 = (v) => v.toFixed(1);
const fm = (v) => v.toFixed(2).replace('.', ',');

export function creerRegle(vue, { R, L_TUBE, ech, aller = null }) {
  const el = document.createElement('div');
  el.className = 'sm-regle';
  el.hidden = true;
  el.title = 'L\'inner tube (tube intérieur) de 10 pi, à l\'échelle. Cadre orange : ce que la caméra regarde ; glisser pour aller voir ailleurs le long du tube';
  el.innerHTML = '<p><b></b><span></span></p>';
  const elG = el.querySelector('b'), elD = el.querySelector('span');
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  el.appendChild(svg);
  const acc = document.createElement('p');
  acc.className = 'sm-accelere';
  acc.setAttribute('aria-hidden', 'true');
  acc.innerHTML = '<svg viewBox="0 0 16 16" width="1.1em" height="1.1em" aria-hidden="true"><path d="M2 3l6 5-6 5zM8 3l6 5-6 5z" fill="currentColor"/></svg>Accéléré <b></b> <small>rods (tiges) toutes pareilles</small>';
  const elAcc = acc.querySelector('b');
  vue.append(el, acc);

  // dessin fixe (refait seulement quand la largeur, le sens ou la tête changent), pièces mobiles gardées en main
  let cle = '', px = (x) => x, inverse = (p) => p, W = 0, carotte = null, cadre = null, fleche = null;
  const vu = {}; // dernières valeurs écrites (on ne touche au document que si ça change)
  const pose = (o, a, v) => { const k = `${o.dataset.k}${a}`; if (vu[k] !== v) { vu[k] = v; o.setAttribute(a, v); } };
  const ecrire = (o, k, t) => { if (vu[k] !== t) { vu[k] = t; o.textContent = t; } };
  function dessiner(larg, sens, xLance) {
    W = larg;
    const M = 5, x0 = xLance - 0.35, x1 = 0.35, s = (W - 2 * M) / (x1 - x0);
    px = (x) => (sens > 0 ? M + (x - x0) * s : W - M - (x - x0) * s);
    inverse = (p) => (sens > 0 ? x0 + (p - M) / s : x0 + (W - M - p) / s);
    const e = (r, min) => Math.max(min, 2 * r * s); // épaisseur vraie (au moins min px)
    const bloc = (a, b, h, coul, plus = '') => `<rect x="${f1(Math.min(px(a), px(b)))}" y="${f1(Y - h / 2)}" width="${f1(Math.abs(px(b) - px(a)))}" height="${f1(h)}" fill="${coul}" ${plus}/>`;
    const hE = e(R.extD, 5.4), hI = e(R.intD, 4.2), hC = e(R.carotte, 3.4);
    let t = bloc(xLance - 0.35, 0, hE, '#4b535c', 'rx="1"') // tiges et tube extérieur
      + bloc(xLance + 0.25, -L_TUBE, hI * 0.72, '#aeb6be') + bloc(xLance, xLance + 0.3, hI * 0.4, '#aeb6be') // tête, lance
      + bloc(-L_TUBE, -0.55, hI, '#8d969f') + bloc(-L_TUBE, -0.55, hC, '#15191e') // tube intérieur, vide
      + `<rect data-k="c" y="${f1(Y - hC / 2)}" height="${f1(hC)}" fill="#e3cdbd"/>` // carotte
      + bloc(-0.34, 0.02, hE + 1.4, '#e2b431', 'rx="1"'); // couronne
    for (let m = 0; m <= 3; m++) {
      const x = px(-m * ech), bord = m === 0 ? (sens > 0 ? -3 : 3) : m === 3 ? 4 : 0;
      t += `<path d="M${f1(x)} ${f1(Y + hE / 2 + 2)}v4" stroke="#dfe6ee" stroke-width="1.2"/><text x="${f1(x + bord)}" y="${H - 4}">${m === 3 ? '3 m' : m}</text>`;
    }
    t += '<rect data-k="f" class="cadre" y="1.5" height="19" rx="3"/><path data-k="a" class="fleche" d=""/>';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = t;
    carotte = svg.querySelector('[data-k="c"]'); cadre = svg.querySelector('[data-k="f"]'); fleche = svg.querySelector('[data-k="a"]');
    for (const k of Object.keys(vu)) delete vu[k];
  }
  const largeur = (l) => Math.round(Math.max(252, Math.min(420, l * 0.3)));
  /** Place que prend la règle dans une vue large de l (px avant grossissement g), même cachée : [largeur, hauteur] (px à l'écran ; marges de coupe-regle.css). */
  const place = (l, g) => [Math.max(Math.round(largeur(l) * g) + 14 * g, el.offsetWidth), (16.25 + H + 5) * g];
  /** o : { l (largeur de la vue, px avant grossissement), g (grossissement), sens (1 : la couronne à droite de l'écran ;
   *  −1 : vue de l'autre côté), xLance, xc et demi (centre et demi-largeur vus, repère du tube), carotte (longueur,
   *  unités), sans (carotte cachée, bouton « Carotte »), vide (tube vide), loin (texte : la caméra est loin du tube) } ; null : cachée. */
  function maj(o) {
    if (el.hidden !== !o) el.hidden = !o;
    if (!o) return;
    const larg = largeur(o.l), c = `${larg}|${o.sens}|${o.xLance.toFixed(2)}`;
    if (c !== cle) { cle = c; dessiner(larg, o.sens, o.xLance); el.classList.toggle('droite', o.sens < 0); el.classList.toggle('etroite', o.l < larg + 250); }
    const w = `${Math.round(larg * o.g)}px`;
    if (vu.w !== w) { vu.w = w; svg.style.width = w; svg.style.height = `${Math.round(H * o.g)}px`; }
    const a = px(-Math.max(0.001, o.carotte)), b = px(0);
    pose(carotte, 'x', f1(Math.min(a, b))); pose(carotte, 'width', f1(o.vide ? 0 : Math.abs(b - a)));
    // cadre de la caméra, gardé dans le schéma ; la caméra regarde ailleurs : une pointe au bout
    let p = px(o.xc - o.demi), q = px(o.xc + o.demi);
    if (p > q) [p, q] = [q, p];
    const dedans = q > 3 && p < W - 3;
    p = Math.max(1, Math.min(W - 9, p)); q = Math.min(W - 1, Math.max(p + 8, q));
    pose(cadre, 'x', f1(p)); pose(cadre, 'width', f1(q - p)); pose(cadre, 'visibility', dedans ? 'visible' : 'hidden');
    const gauche = px(o.xc) < W / 2, xf = gauche ? 3 : W - 3, d = gauche ? 6 : -6;
    pose(fleche, 'd', dedans ? '' : `M${xf + d} ${Y - 6}L${xf} ${Y}l${d} 6`);
    pose(carotte, 'opacity', o.sans ? 0.3 : 1);
    ecrire(elG, 'tg', o.vide ? 'Empty inner tube (vide)' : `Core (carotte) ${fm(o.carotte / ech)} m${o.sans ? ', caché' : ''}`);
    ecrire(elD, 'td', larg < 330 && o.loin ? o.loin.replace('la caméra est', larg < 280 ? '' : 'vue').trim() : o.loin || 'tube de 10 pi'); // (règle courte, mots courts : elle garde sa largeur, la légende ne bouge pas)
  }
  /** Marque « Accéléré » : txt (profondeur et tige) ou null. */
  function acceler(txt) {
    if (vu.acc !== !!txt) { vu.acc = !!txt; acc.classList.toggle('visible', !!txt); }
    if (txt) ecrire(elAcc, 'ta', txt);
  }
  // glisser le cadre (ou toucher le schéma) : la caméra va voir ce bout du tube
  const ici = (ev) => { const b = svg.getBoundingClientRect(); aller?.(inverse(((ev.clientX - b.left) / b.width) * W)); };
  let pris = false;
  el.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); ev.preventDefault(); pris = true; el.setPointerCapture?.(ev.pointerId); ici(ev); });
  el.addEventListener('pointermove', (ev) => { if (pris) { ev.stopPropagation(); ici(ev); } });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { pris = false; });
  el.addEventListener('dblclick', (ev) => ev.stopPropagation());
  /** Éléments montrés en ce moment (aucun nom de pièce ne se pose dessus). */
  const visibles = () => [el, acc].filter((x) => (x === el ? !el.hidden && !vu.efface : acc.classList.contains('visible')));
  /** Règle effacée (on) : les pièces passent dessous (petite fenêtre, vue de près). */
  function effacer(on) { if (vu.efface !== on) { vu.efface = on; el.classList.toggle('efface', on); } }
  return { el, maj, acceler, effacer, place, visibles, liberer() { el.remove(); acc.remove(); } };
}
