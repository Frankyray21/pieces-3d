// « Suis la goutte » : le chemin de l'eau dans la tête (chapitre 4), en cinq arrêts nommés l'un après l'autre. Une goutte claire fait
// tout le trajet pendant le chapitre (eau-tete.js : la lueur blanche de l'eau) ; une étiquette, sous la pièce, dit où elle passe :
// « 4 · Through the bushing, past the ball (par la bague, autour de la bille) ». Anglais d'abord, comme les autres noms
// (coupe-noms.js). Le trait va de l'étiquette à la goutte : l'œil la retrouve toujours.
//
// L'étiquette reste sous le dessin, à l'écart des noms des pièces (posés au-dessus) ; elle ne bouge pas pendant un arrêt. À la fin,
// la caméra a reculé sur toute la tête : les cinq numéros se posent sur le trajet.
import * as THREE from 'three';
import './eau-etapes.css';

const borne = (v, a, b) => Math.max(a, Math.min(b, v));

// La goutte continue au début du chapitre 5, au bas du carottier : [part du chapitre, place le long du chemin de l'eau (coupe-jets.js,
// unités ; 0 : dans la bit)]. Entre les tubes, l'écart (elle y ralentit), la bit, puis elle remonte, brune, et tout est lu avant que la
// caméra parte vers l'écart (valeurs réglées à l'œil).
const AU_FOND = [[0.004, -1.35], [0.06, -0.36], [0.1, -0.2], [0.125, -0.03], [0.14, 0.07], [0.185, 0.5], [0.215, 1], [0.245, 1.01]];
// … et la suite des numéros du chapitre 4, qui restent où la goutte est passée : 6, dans la bit ; 7, l'eau brune qui remonte. [part du chapitre, place]
const SUITE = [[0.128, 0], [0.16, 0.3]];

export function creerGoutte(vue) {
  const calque = document.createElement('div');
  calque.className = 'sm-goutte';
  calque.setAttribute('aria-hidden', 'true');
  calque.innerHTML = `<u></u><i></i><p><span></span><b></b><small></small></p>${[1, 2, 3, 4, 5, 6, 7].map((n) => `<em>${n}${n === 7 ? '<q>back up <small>(remonte)</small></q>' : ''}</em>`).join('')}`;
  vue.appendChild(calque);
  const [trait, point, boite, ...tous] = calque.children, [num, en, fr] = boite.children, numeros = tous.slice(0, 5), suite = tous.slice(5);
  const _v = new THREE.Vector3();
  let n = -1, vu = false, w = 0, haut = 0, lVu = 0, x = 0, y = 0;
  const montrer = (on) => { if (on !== vu) { vu = on; calque.classList.toggle('vu', on); } };
  // '' : la goutte et son étiquette ; 'bilan' : fin du chapitre 4, les cinq arrêts numérotés sur tout le trajet ; 'seule' : chapitre 5
  let mode = '';
  const passer = (m) => {
    if (m === mode) return;
    if (mode) calque.classList.remove(mode);
    if (m) calque.classList.add(m);
    if (mode === 'seule') point.classList.remove('brune');
    mode = m;
  };
  /** Point (x, r) de l'eau à l'écran, du côté le plus bas (px du calque) ; null : hors de la vue. */
  function ecran(eau, camera, px, pr, l, h) {
    let b = null;
    for (const s of [1, -1]) {
      eau.lieu(_v, px, s * pr).project(camera);
      const p = { x: ((_v.x + 1) / 2) * l, y: ((1 - _v.y) / 2) * h };
      if (_v.z < 1 && (!b || p.y > b.y)) b = p;
    }
    return b;
  }
  return {
    cacher() { montrer(false); n = -1; },
    /** Chapitre 5 : la même goutte, sans étiquette (la phrase se lit). o : { u, eau (eauFond), camera, l, h }, ou null : rien. */
    fond(o) {
      const A = AU_FOND, on = !!o && o.u > A[0][0] && o.u < A[A.length - 1][0];
      if (on) {
        let i = 1;
        while (o.u > A[i][0]) i++;
        const [a, b] = [A[i - 1], A[i]], q = o.eau.lieu(a[1] + ((b[1] - a[1]) * (o.u - a[0])) / (b[0] - a[0])), brune = q[2] > 0.5;
        o.eau.temoin.localToWorld(_v.set(q[0], q[1], 0.0135)).project(o.camera);
        const x = ((_v.x + 1) / 2) * o.l, y = ((1 - _v.y) / 2) * o.h;
        point.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        point.style.opacity = _v.z < 1 && x > 4 && x < o.l - 4 && y > 4 && y < o.h - 4 ? 1 : 0;
        if (point.classList.contains('brune') !== brune) point.classList.toggle('brune', brune);
        suite.forEach((el, j) => {
          const la = o.u >= SUITE[j][0];
          if (el.classList.contains('la') !== la) el.classList.toggle('la', la);
          if (!la) return;
          const p = o.eau.lieu(SUITE[j][1]);
          o.eau.temoin.localToWorld(_v.set(p[0], p[1], 0.0135)).project(o.camera);
          el.style.transform = `translate(${(((_v.x + 1) / 2) * o.l).toFixed(1)}px, ${(((1 - _v.y) / 2) * o.h).toFixed(1)}px)`;
        });
      }
      if (on) passer('seule'); // (après, l'étiquette reste cachée tant que le calque s'efface)
      montrer(on);
      n = -1;
    },
    /** o : { on, eau (TT.eau), camera, l, h (calque), bords (bordsCylindre), zones (places prises), dt (s ; 0 : image arrêtée) }.
     *  Rend la place à laisser libre (sous le dessin), ou null. */
    maj(o) {
      const { eau, l, h } = o;
      if (!o.on || !o.bords) { this.cacher(); return null; }
      const E = eau.arrets, f = eau.front(), avant = n;
      n = Math.max(0, f.arret);
      passer(f.fin > 0.5 ? 'bilan' : ''); // (avant de mesurer l'étiquette : cachée, elle faisait 0 × 0)
      if (n !== avant || l !== lVu) {
        lVu = l;
        num.textContent = n + 1; en.textContent = E[n].en; fr.textContent = E[n].nom;
        w = boite.offsetWidth; haut = boite.offsetHeight;
      }
      const g = ecran(eau, o.camera, f.x, f.r, l, h), a = ecran(eau, o.camera, E[n].x, E[n].r, l, h);
      if (mode) numeros.forEach((el, i) => { const q = ecran(eau, o.camera, E[i].x, E[i].r, l, h); if (q) el.style.transform = `translate(${borne(q.x, 16, l - 16).toFixed(1)}px, ${q.y.toFixed(1)}px)`; });
      const dans = (q) => q && q.x > -40 && q.x < l + 40; // (l'arrêt, ou la goutte partie plus loin : l'étiquette reste au bord)
      if (!a || !(dans(a) || dans(g))) { montrer(false); return null; }
      // boîte : sous le dessin, toujours au même endroit (on sait où lire, et la goutte passe au-dessus), sans toucher les cartes posées en bas
      const bas = (b) => Math.min(h - haut - 8, Math.max(o.bords.bas(b), o.bords.bas(b + w)) + 15); // (de très près : l'étiquette reste dans la vue)
      let bx = borne(0.27 * l, 8, l - w - 8), by = bas(bx);
      const dessous = (bx, by) => o.zones.find((z) => z.dur && z.y0 > h * 0.5 && bx < z.x1 + 6 && bx + w > z.x0 - 6 && by < z.y1 + 6 && by + haut > z.y0 - 6);
      let z = dessous(bx, by);
      if (z) {
        const dessus = z.y0 - 6 - haut, cote = z.x0 > l / 2 ? z.x0 - w - 8 : z.x1 + 8; // (petite fenêtre : juste au-dessus de la légende si le dessin le permet, sinon à côté)
        if (dessus > bas(bx) - 24) { // (et à côté de la règle, si elle est là : elle couvrait le numéro)
          by = dessus - 1;
          const r = dessous(bx, by);
          if (r) { const c = r.x1 + 8; if (c + w <= l - 8 && !dessous(c, by)) bx = c; else by = r.y0 - 7 - haut; }
        }
        else if (cote >= 8 && cote + w <= l - 8 && !dessous(cote, bas(cote))) { bx = cote; by = bas(bx); }
        else { if (l < h) bx = 8; while ((z = dessous(bx, by))) by = z.y0 - 6 - haut; } // (téléphone debout : à gauche, au-dessus de la règle et de la légende ; l'étiquette reste entière)
      }
      const k = vu && o.dt > 0 ? 1 - Math.exp(-o.dt * 11) : 1;
      x += (bx - x) * k; y += (by - y) * k;
      montrer(true);
      boite.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      const p = g || a, gx = borne(p.x, 4, l - 4), x0 = borne(gx, x + 10, x + w - 10), dx = gx - x0, dy = p.y - y;
      trait.style.transform = `translate(${x0.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1)}deg)`;
      trait.style.width = `${Math.hypot(dx, dy).toFixed(1)}px`;
      point.style.opacity = trait.style.opacity = g && !f.cache && g.x > 4 && g.x < l - 4 ? 1 : 0; // (elle passe derrière un verrou, pas dessus)
      if (g) {
        let serre = 1; // (entre les deux verrous, la place est mince : la goutte s'y serre, elle les touche à peine)
        if (f.libre < 0.004 && !f.cache) { const q = ecran(eau, o.camera, f.x - 0.01, f.r, l, h); if (q) serre = borne(((Math.hypot(q.x - g.x, q.y - g.y) / 0.01) * f.libre - 0.5) / 8.5, l < 600 ? 0.7 : 0.5, 1); } // (téléphone : à 0,5 ce ne serait plus qu'un point)
        point.style.transform = `translate(${g.x.toFixed(1)}px, ${g.y.toFixed(1)}px) scale(${serre.toFixed(2)})`;
      }
      const y0 = Math.min(o.bords.bas(0), o.bords.bas(l));
      return { x0: 0, x1: l, y0, y1: h, trait: false };
    },
  };
}
