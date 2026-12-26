// Crasse d'un plastique moulé qui a servi : tout est fondu. Rien n'est découpé : la poussière et la graisse se prennent dans
// de fines raclures couchées, par nuages sans bord, s'épaississent vers le bas et sous les nervures. Complète plastique.js.
import { bruit, hasard, lisse } from './plastique.js';

/**
 * Le même bruit que bruit(graine, p, q, o), calculé d'avance sur l × h points, rang par rang : bien plus vite qu'un appel par pixel.
 * Rend f(u, v), valeur du point le plus proche ; f.S : le tableau ; j0, j1 : rangs utiles (les autres restent à 0).
 */
export function champ(graine, p, q, o, l, h, j0 = 0, j1 = h) {
  const al = hasard(graine), S = new Float32Array(l * h); let w = 0, a = 1; for (let k = 0; k < o; k++) w += 0.56 ** k;
  for (let k = 0; k < o; k++, a *= 0.56) {
    const n = p << k, m = (q << k) + 1, t = new Float32Array(n * m), I = new Int32Array(l), J = new Int32Array(l), F = new Float32Array(l), rang = new Float32Array(n), e = a / w;
    for (let i = 0; i < t.length; i++) t[i] = al();
    for (let i = 0; i < l; i++) { const x = ((i + 0.5) / l) * n, b = Math.floor(x), f = x - b; I[i] = b % n; J[i] = (b + 1) % n; F[i] = f * f * (3 - 2 * f); }
    for (let j = j0; j < j1; j++) {
      const y = Math.min(0.9999, 1 - (j + 0.5) / h) * (m - 1), b = Math.floor(y), f = y - b, fy = f * f * (3 - 2 * f), c = b * n;
      for (let i = 0; i < n; i++) rang[i] = e * (t[c + i] * (1 - fy) + t[c + n + i] * fy);
      for (let i = 0, d = j * l; i < l; i++, d++) { const u = rang[I[i]]; S[d] += u + (rang[J[i]] - u) * F[i]; }
    }
  }
  const f = (u, v) => S[Math.min(h - 1, Math.max(0, ((1 - v) * h) | 0)) * l + Math.min(l - 1, ((u - Math.floor(u)) * l) | 0)];
  f.S = S; return f;
}
/** Remplit une bande de la toile : opacite(u, v, k) de 0 à 1, k : rang dans le tableau l × h. */
function remplir(g, L, H, rvb, opacite, l, h, j0, j1) {
  if (j1 <= j0) return;
  const c = document.createElement('canvas'); c.width = l; c.height = j1 - j0;
  const x = c.getContext('2d'), im = x.createImageData(l, j1 - j0), d = im.data;
  for (let j = j0; j < j1; j++) for (let i = 0; i < l; i++) {
    const k = ((j - j0) * l + i) * 4; d[k] = rvb[0]; d[k + 1] = rvb[1]; d[k + 2] = rvb[2];
    d[k + 3] = 255 * Math.min(1, Math.max(0, opacite((i + 0.5) / l, 1 - (j + 0.5) / h, j * l + i)));
  }
  x.putImageData(im, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, (j0 / h) * H, L, ((j1 - j0) / h) * H);
}
/** voile(), en rapide : mêmes réglages, même dessin ; bas et haut : hauteurs v entre lesquelles il y a quelque chose. */
export function nappe(g, L, H, rvb, force, { graine = 1, p = 8, q = 4, o = 5, l = 384, h = 192, bas = 0, haut = 1 } = {}) {
  const j0 = Math.max(0, Math.floor((1 - haut) * h)), j1 = Math.min(h, Math.ceil((1 - bas) * h)), { S } = champ(graine, p, q, o, l, h, j0, j1);
  remplir(g, L, H, rvb, (u, v, k) => force(u, v, S[k]), l, h, j0, j1);
}
/** ruissellement(), en rapide : mêmes réglages, même dessin. */
export function coulures(g, L, H, rvb, v0, { graine = 1, long = 0.2, force = 0.5, seuil = 0.55, paquets = 7, fins = 130, l = 2048, h = 512 } = {}) {
  const N = 4096, bande = (f) => { const t = Float32Array.from({ length: N }, (_, i) => f((i + 0.5) / N, 0)); return (u) => t[((u - Math.floor(u)) * N) | 0]; };
  const gros = bande(bruit(graine, paquets, 1, 2)), fin = bande(bruit(graine + 1, fins, 1, 2)), lg = bande(bruit(graine + 2, fins >> 1, 1, 2));
  const j0 = Math.max(0, Math.floor((1 - v0) * h)), j1 = Math.min(h, Math.ceil((1 - v0 + long) * h)), grain = champ(graine + 3, fins, 14, 2, l, h, j0, j1), { S } = champ(graine + 4, 24, 5, 2, l, h, j0, j1);
  remplir(g, L, H, rvb, (u, v, k) => {
    const q = u + 0.004 * (S[k] - 0.5), t = (v0 - v) / (long * (0.12 + 0.88 * lg(q) ** 1.6) * (0.35 + 0.65 * gros(q)));
    return t < 0 || t > 1 ? 0 : force * lisse(seuil, seuil + 0.22, fin(q) * 0.62 + gros(q) * 0.38) * (1 - t) ** 0.8 * lisse(0, 0.06, t) * (0.45 + 0.9 * grain(q, v));
  }, l, h, j0, j1);
}

/**
 * Nuages de raclures sales : traînées courtes, à peu près couchées, qui se serrent puis s'effacent. quantite(u, v) : 0 rien,
 * 1 presque partout. p × q : finesse des traînées (p < q : couchées ; p > q : debout) ; nuage : cases du grand dessin.
 */
export function raclures(g, L, H, rvb, quantite, { graine = 1, p = 34, q = 84, nuage = [8, 5], force = 0.4, onde = 0.05, l = 1024, h = 512 } = {}) {
  const trait = champ(graine, p, q, 3, l, h), fin = champ(graine + 1, p * 4, q * 2, 2, l, h).S, gros = champ(graine + 2, nuage[0], nuage[1], 3, l, h).S, derive = champ(graine + 3, 6, 4, 2, l, h).S;
  remplir(g, L, H, rvb, (u, v, k) => {
    const c = quantite(u, v); if (c <= 0) return 0;
    const e = lisse(0.74 - 0.52 * c, 1.02 - 0.5 * c, gros[k]); if (e <= 0) return 0;
    const w = derive[k] - 0.5, s = p < q ? trait(u, v + onde * w) : trait(u + onde * w, v);
    return force * e * (0.12 + 0.88 * lisse(0.4, 0.74, s)) * (0.45 + 0.95 * fin[k]);
  }, l, h, 0, h);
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
