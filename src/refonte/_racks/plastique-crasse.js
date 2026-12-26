// Crasse d'un plastique moulé qui a servi : tout est fondu. Rien n'est découpé : la poussière et la graisse se prennent dans
// de fines raclures couchées, par nuages sans bord, s'épaississent vers le bas et sous les nervures. Complète plastique.js.
import { bruit, hasard, lisse, voile } from './plastique.js';

/**
 * Nuages de raclures sales : traînées courtes, à peu près couchées, qui se serrent puis s'effacent. quantite(u, v) : 0 rien,
 * 1 presque partout. p × q : finesse des traînées (p < q : couchées ; p > q : debout) ; nuage : cases du grand dessin.
 */
export function raclures(g, L, H, rvb, quantite, { graine = 1, p = 34, q = 84, nuage = [8, 5], force = 0.4, onde = 0.05, l = 1024, h = 512 } = {}) {
  const trait = bruit(graine, p, q, 3), fin = bruit(graine + 1, p * 4, q * 2, 2), gros = bruit(graine + 2, nuage[0], nuage[1], 3), derive = bruit(graine + 3, 6, 4, 2);
  voile(g, L, H, rvb, (u, v) => {
    const c = quantite(u, v); if (c <= 0) return 0;
    const e = lisse(0.74 - 0.52 * c, 1.02 - 0.5 * c, gros(u, v)); if (e <= 0) return 0;
    const w = derive(u, v) - 0.5, s = p < q ? trait(u, v + onde * w) : trait(u + onde * w, v);
    return force * e * (0.12 + 0.88 * lisse(0.4, 0.74, s)) * (0.45 + 0.95 * fin(u, v));
  }, { graine, p: 1, q: 1, o: 1, l, h });
}

/** Bruit de valeur (0 à 1) sur un treillis de 64 × 64, sans couture ni unité : pour des dessins tournés dans tous les sens. */
function treillis(graine) {
  const h = hasard(graine), t = Float32Array.from({ length: 4096 }, h);
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), k = (p, q) => t[((q & 63) << 6) | (p & 63)];
    return (k(i, j) * (1 - u) + k(i + 1, j) * u) * (1 - v) + (k(i, j + 1) * (1 - u) + k(i + 1, j + 1) * u) * v;
  };
}

/**
 * Frottements salis : la saleté reste où la surface a été dépolie. Chaque marque est un nuage de traits fins, couché dans son propre
 * sens, dense par endroits et fondu tout autour. n marques d'une demi-longueur allant jusqu'à `taille` px ; zone(u, v) : où elles
 * tombent (0 à 1) ; sens et jeu : direction moyenne et écart (radians) ; plat : hauteur sur longueur ; grain : finesse des traits (px).
 */
export function frottements(g, L, H, rvb, n, taille, { graine = 1, zone = () => 1, force = 0.4, sens = 0, jeu = 0.6, plat = 0.34, grain = 2.4 } = {}) {
  const h = hasard(graine), b = treillis(graine + 1), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (let i = 0; i < n; i++) {
    let u = h(), v = h(); for (let k = 0; k < 24 && h() > zone(u, v); k++) { u = h(); v = h(); }
    const A = Math.max(6, taille * (0.16 + 0.84 * h() ** 2)), B = Math.max(4, A * plat * (0.55 + 0.9 * h())), a = sens + (h() - 0.5) * 2 * jeu, f = force * (0.14 + 0.86 * h() ** 1.7), l = Math.ceil(A), m = Math.ceil(B), ox = 64 * h(), oy = 64 * h(), courbe = (h() - 0.5) * 0.5;
    c.width = l; c.height = m; const im = x.createImageData(l, m), d = im.data;
    for (let j = 0; j < m; j++) for (let k = 0; k < l; k++) {
      const s = (2 * (k + 0.5)) / l - 1, t0 = (2 * (j + 0.5)) / m - 1, q = (j * l + k) * 4, r = Math.hypot(s, t0) + 0.95 * (b(ox + s * 2.3, oy + t0 * 1.7) - 0.5) + 0.3 * (b(oy + s * 7, ox + t0 * 5) - 0.5);
      const e = lisse(0.95, 0.1, r) * lisse(1, 0.82, Math.max(Math.abs(s), Math.abs(t0))); if (e <= 0) continue;
      const X = s * A, Y = t0 * B + courbe * (s * s) * B, trait = 0.44 * b(ox + X / (grain * 5), oy + Y / grain) + 0.32 * b(oy + X / (grain * 1.9), ox + Y / (grain * 0.62)) + 0.24 * b(ox + X / (grain * 0.75), ox + Y / (grain * 0.5));
      d[q] = rvb[0]; d[q + 1] = rvb[1]; d[q + 2] = rvb[2]; d[q + 3] = 255 * Math.min(1, f * e * (0.2 + 1.1 * lisse(0.36, 0.76, trait)));
    }
    x.putImageData(im, 0, 0);
    for (const dx of [0, u * L < A ? L : u * L > L - A ? -L : null]) { if (dx === null) continue; g.save(); g.translate(u * L + dx, (1 - v) * H); g.rotate(a); g.drawImage(c, -A, -B, 2 * A, 2 * B); g.restore(); }
  }
}

/**
 * Faisceaux d'éraflures : l'objet a glissé contre une arête rugueuse ; traits presque parallèles, inégaux, interrompus, plus
 * serrés au milieu du faisceau. sens(u, v) : angle du glissement (0 : couché). lmax en px.
 */
export function faisceaux(g, L, H, n, lmax, couleur, { graine = 1, zone = () => 1, force = 0.4, e = 1.2, sens = null, serre = 0.16, traits = 12 } = {}) {
  const h = hasard(graine); g.lineCap = 'butt';
  for (let i = 0; i < n; i++) {
    let u = h(), v = h(); for (let k = 0; k < 24 && h() > zone(u, v); k++) { u = h(); v = h(); }
    const a = (sens ? sens(u, v) : 0) + (h() - 0.5) * (sens ? 0.35 : 0.9), D = lmax * (0.25 + 0.75 * h() ** 1.6), m = 3 + Math.floor(traits * h() ** 1.4), c = Math.cos(a), s = Math.sin(a), b = (h() - 0.5) * 0.16;
    for (let k = 0; k < m; k++) {
      const t = (h() + h() - 1), y0 = t * D * serre, d = D * (0.15 + 0.85 * h()) * (1 - 0.6 * Math.abs(t)), x0 = (h() - 0.5) * (D - d) - d / 2, f = force * (0.2 + 0.8 * h()) * (1 - 0.5 * Math.abs(t)), w = e * (0.35 + 0.9 * h() ** 2), da = (h() - 0.5) * 0.07;
      const N = Math.max(4, Math.round(d / 9)); let coupe = h();
      for (let j = 0; j < N; j++) { // le trait s'appuie, s'allège, se coupe
        const q0 = j / N, q1 = (j + 1.05) / N, o = Math.sin(Math.PI * (q0 + 0.5 / N)) ** 0.6; coupe = 0.7 * coupe + 0.3 * h();
        const P = (q) => { const X = x0 + d * q, Y = y0 + da * d * (q - 0.5) + b * (d * (q - 0.5)) ** 2 / D; return [u * L + X * c - Y * s, (1 - v) * H + X * s + Y * c]; };
        g.strokeStyle = `rgba(${couleur},${f * o * lisse(0.25, 0.6, coupe)})`; g.lineWidth = w * (0.7 + 0.6 * o); g.beginPath(); g.moveTo(...P(q0)); g.lineTo(...P(q1)); g.stroke();
      }
    }
  }
}

/** Gouttes d'eau sale séchées : centre pâle, pourtour à peine plus chargé, bord fondu ; parfois une courte coulure. r en px. */
export function gouttes(g, L, H, n, r, couleur, { graine = 1, zone = () => 1, force = 0.4, coule = 0.3 } = {}) {
  const h = hasard(graine);
  for (let i = 0; i < n; i++) {
    let u = h(), v = h(); for (let k = 0; k < 24 && h() > zone(u, v); k++) { u = h(); v = h(); }
    const t = r * (0.18 + 0.82 * h() ** 3), a = force * (0.35 + 0.65 * h()), x = u * L, y = (1 - v) * H, d = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    d.addColorStop(0, `rgba(${couleur},${0.55 * a})`); d.addColorStop(0.55, `rgba(${couleur},${0.7 * a})`); d.addColorStop(0.76, `rgba(${couleur},${a})`); d.addColorStop(1, `rgba(${couleur},0)`);
    g.save(); g.translate(x, y); g.rotate((h() - 0.5) * 1.2); g.scale(t * (0.8 + 0.5 * h()), t * (0.7 + 0.4 * h())); g.fillStyle = d; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
    if (h() < coule && t > r * 0.3) { const lg = t * (3 + 9 * h()), q = g.createLinearGradient(0, y, 0, y + lg); q.addColorStop(0, `rgba(${couleur},${0.5 * a})`); q.addColorStop(1, `rgba(${couleur},0)`); g.fillStyle = q; g.fillRect(x - t * 0.22, y, t * 0.44, lg); }
  }
}

/** Traînée floue de doigts ou de graisse, sans contour : l × e px, tournée de `angle`. */
export function trace(g, x, y, l, e, angle, couleur, a) {
  g.save(); g.translate(x, y); g.rotate(angle); g.scale(l, e);
  const d = g.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, `rgba(${couleur},${a})`); d.addColorStop(0.5, `rgba(${couleur},${a * 0.55})`); d.addColorStop(1, `rgba(${couleur},0)`);
  g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore();
}
