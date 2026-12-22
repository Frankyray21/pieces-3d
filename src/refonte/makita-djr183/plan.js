// Géométrie plane de la découpe libre : le dessus de la planche est un polygone [x, z] en millimètres, dans le sens
// direct ; le trait de scie y entre par un bord, en ressort (deux morceaux) ou s'y arrête (entaille).

const moins = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const avance = (a, d, k) => [a[0] + d[0] * k, a[1] + d[1] * k];
const vect = (a, b) => a[0] * b[1] - a[1] * b[0];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const unite = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l]; };
export const longueur = (L) => { let s = 0; for (let i = 1; i < L.length; i++) s += dist(L[i], L[i - 1]); return s; };
export const aire = (P) => { let s = 0; for (let i = 0; i < P.length; i++) s += vect(P[i], P[(i + 1) % P.length]); return s / 2; };
export function contient(P, [x, z]) {
  let d = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) d = !d;
  }
  return d;
}
/** Position sur ab (0 à 1) où ab croise cd, ou −1. */
function croisement(a, b, c, d) {
  const r = moins(b, a), s = moins(d, c), k = vect(r, s);
  if (Math.abs(k) < 1e-9) return -1;
  const t = vect(moins(c, a), s) / k, u = vect(moins(c, a), r) / k;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
}
/** Premier bord du polygone croisé par ab après t0 : { bord, t, p }. */
function heurt(P, a, b, t0 = 0) {
  let h = null;
  for (let i = 0; i < P.length; i++) {
    const t = croisement(a, b, P[i], P[(i + 1) % P.length]);
    if (t > t0 && (!h || t < h.t)) h = { bord: i, t, p: avance(a, moins(b, a), t) };
  }
  return h;
}
/** Même ligne, points à intervalles réguliers (environ pas). */
export function reechantillonner(L, pas) {
  const total = longueur(L), n = Math.max(1, Math.round(total / pas)), out = [L[0]];
  let i = 1, fait = 0;
  for (let k = 1; k < n; k++) {
    const s = (total * k) / n;
    while (i < L.length - 1 && fait + dist(L[i], L[i - 1]) < s) { fait += dist(L[i], L[i - 1]); i++; }
    const d = dist(L[i], L[i - 1]) || 1;
    out.push(avance(L[i - 1], moins(L[i], L[i - 1]), (s - fait) / d));
  }
  out.push(L[L.length - 1]);
  return out;
}
/** Direction de la ligne au point i. */
export const direction = (L, i) => unite(moins(L[Math.min(L.length - 1, i + 1)], L[Math.max(0, i - 1)]));

/** Adoucit le tracé de la main jusqu'à ce que son rayon de courbure ne descende plus sous rayon. */
export function adoucir(L, rayon) {
  let q = reechantillonner(L, 5);
  const passe = () => { q = q.map((p, i) => (i && i < q.length - 1 ? [(q[i - 1][0] + 2 * p[0] + q[i + 1][0]) / 4, (q[i - 1][1] + 2 * p[1] + q[i + 1][1]) / 4] : p)); };
  const serre = () => {
    for (let i = 3; i < q.length - 3; i++) {
      const a = unite(moins(q[i], q[i - 3])), b = unite(moins(q[i + 3], q[i]));
      if (Math.abs(Math.asin(Math.max(-1, Math.min(1, vect(a, b))))) * rayon > dist(q[i + 3], q[i - 3]) / 2) return true;
    }
    return false;
  };
  for (let k = 0; k < 5; k++) passe();
  for (let k = 0; k < 600 && serre(); k++) { passe(); if (k % 10 === 9) q = reechantillonner(q, 5); }
  return reechantillonner(q, 3);
}

/**
 * Prépare la coupe du morceau P le long du trait : { chemin, entree, sortie } (numéros de bords ; sortie null pour une
 * entaille) ou { erreur }. limite : la coupe reste à z ≥ limite.
 */
export function preparer(P, trait, { rayon, limite }) {
  if (trait.length < 2 || longueur(trait) < 12) return { erreur: 'Trait trop court : glissez sur la planche pour tracer la coupe.' };
  let L = adoucir(trait, rayon);
  if (contient(P, L[0])) {
    // Une lame ne plonge pas dans le bois : le trait est prolongé en arrière jusqu'au bord.
    const d = unite(moins(L[0], L[Math.min(5, L.length - 1)])), loin = avance(L[0], d, 1500), h = heurt(P, L[0], loin);
    if (!h) return { erreur: 'Le trait ne rejoint aucun bord de la planche.' };
    L = [...reechantillonner([avance(h.p, d, 4), L[0]], 3), ...L.slice(1)];
  }
  let i = 0, e = null;
  for (; i < L.length - 1 && !e; i++) e = heurt(P, L[i], L[i + 1]);
  if (!e) return { erreur: 'Le trait ne touche pas la planche.' };
  if (e.p[1] < limite) return { erreur: 'Tracez dans la partie en porte-à-faux, à l\'écart des cales : la lame dépasse sous la planche.' };
  const C = [e.p];
  let s = null, fini = false;
  for (let k = i; k < L.length && !fini; k++) {
    const a = C[C.length - 1];
    let b = L[k];
    if (dist(a, b) < 0.05) continue;
    if (b[1] < limite) { b = avance(a, moins(b, a), (a[1] - limite) / (a[1] - b[1])); fini = true; }
    // Un trait qui se recoupe détacherait un morceau au milieu du bois : la coupe s'arrête juste avant.
    for (let j = 0; j < C.length - 5; j++) {
      const t = croisement(a, b, C[j], C[j + 1]);
      if (t >= 0) { b = avance(a, moins(b, a), Math.max(0, t - 3 / dist(a, b))); fini = true; }
    }
    const h = heurt(P, a, b, C.length === 1 ? 1e-6 : 0);
    if (h) { s = h; b = h.p; fini = true; }
    C.push(b);
  }
  if (longueur(C) < 8) return { erreur: 'Trait trop court dans le bois.' };
  return { chemin: reechantillonner(C, 3), entree: e.bord, sortie: s && s.bord };
}

/** Les deux parois du trait (gauche, droite), de largeur l ; au bord e du morceau, elles glissent le long du bord. */
function parois(P, C, l, entree, sortie) {
  const G = [], D = [], m = C.length - 1;
  C.forEach((p, i) => {
    const t = direction(C, i), n = [-t[1], t[0]], bord = i === 0 ? entree : i === m ? sortie : null;
    let d = n, k = l / 2;
    if (bord !== null && bord !== undefined) {
      d = unite(moins(P[(bord + 1) % P.length], P[bord]));
      if (d[0] * n[0] + d[1] * n[1] < 0) d = [-d[0], -d[1]];
      k /= Math.max(0.35, d[0] * n[0] + d[1] * n[1]);
    }
    G.push(avance(p, d, k)); D.push(avance(p, d, -k));
  });
  return [G, D];
}
/** Sommets du polygone en allant du bord a au bord b dans le sens direct. */
function tour(P, a, b, boucle) {
  const out = [];
  if (a === b && !boucle) return out;
  let i = a;
  do { i = (i + 1) % P.length; out.push(P[i]); } while (i !== b);
  return out;
}
/** Morceau entamé par le trait ouvert C (entré par le bord entree). */
export function entailler(P, C, entree, l) {
  if (C.length < 2) return P;
  const [G, D] = parois(P, C, l, entree, null);
  // Sens direct : le bord d'entrée arrive du côté gauche ou droit du trait, selon le signe du croisement.
  const e = moins(P[(entree + 1) % P.length], P[entree]), t = direction(C, 0), versGauche = e[0] * -t[1] + e[1] * t[0] > 0;
  const [A, B] = versGauche ? [D, G] : [G, D];
  return [...P.slice(0, entree + 1), ...A, ...B.reverse(), ...P.slice(entree + 1)];
}
/** Les deux morceaux séparés par le trait traversant C. */
export function separer(P, C, entree, sortie, l) {
  const [G, D] = parois(P, C, l, entree, sortie), e = P[entree];
  const meme = entree === sortie, apres = meme && dist(e, C[C.length - 1]) > dist(e, C[0]);
  // En polygone direct, l'intérieur est à gauche du bord : en repartant de la sortie, on longe le côté gauche du trait.
  const gauche = [...G, ...tour(P, sortie, entree, meme && apres)];
  const droite = [...D.slice().reverse(), ...tour(P, entree, sortie, meme && !apres)];
  return [gauche, droite];
}
