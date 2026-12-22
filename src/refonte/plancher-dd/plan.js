// Plan du plancher de 16 × 32 pi (procédure PRO-DD-ST-003, révision juillet 2026) : cotes écrites, sol fictif, appuis.
//
// Repère (m), le même que celui des caméras, des notes et des unités : X le long de la galerie, de 0 (front de taille) à
// 32 pi (entrée) ; Z en travers, ± 8 pi ; Y vers le haut, 0 au dessous des madriers 6 × 6, qui est le point le plus haut du
// sol (étape 2). Dessus du plancher : 6 + 3 = 9 po.
export const IN = 0.0254, FT = 0.3048;
export const B66 = 6 * IN, P3 = 3 * IN, P8 = 8 * IN;            // bois brut : dimensions pleines
export const S24 = { t: 1.5 * IN, w: 3.5 * IN };                 // 2 × 4 raboté
export const R24 = { t: 2 * IN, w: 4 * IN };                     // 2 × 4 brut (plinthe)
export const W = 16 * FT, L = 32 * FT, SEC = 16 * FT, DECK = B66 + P3;
export const Z0 = -W / 2, Z1 = W / 2;

// Madriers : un sur chaque rive, 7 en tout, donc environ 31 po centre (voir la note de P04 dans data.json).
export const MADRIERS = Array.from({ length: 7 }, (_, k) => Z0 + B66 / 2 + (k * (W - B66)) / 6);
// Section 1 : 6 appuis par madrier. Section 2 : 6 soutiens 6 × 6 en travers, le dernier (madrier guide) au ras du bout.
export const APPUIS = Array.from({ length: 6 }, (_, k) => 0.16 + k * 0.8);
export const SOUTIENS = Array.from({ length: 6 }, (_, k) => SEC + ((k + 1) * (SEC - B66 / 2)) / 6);
export const CREUX = { x: SOUTIENS[4], z: MADRIERS[5] };          // creux du sol qui demande une cage (étape 11)
export const MUR = 9 * FT;                                        // paroi : 12 po plus loin que la rive (étape 17)
export const FRONT = -0.12, ENTREE = L + 8.6, HAUT_MUR = 2.7;
export const MARCHE = { z0: 0.35, w: 48 * IN, giron: 2 * P8, haut: 9 * IN };
export const PLANCHES = 24;                                       // 3 × 8 par section
export const planche = (i) => (i + 0.5) * P8;                     // milieu de la planche i, de 0 (front) à 47 (entrée)
// Ordre de pose (étape 6) : on avance sur ce qui est couvert. Section 1, de la jonction vers le front ; section 2, du bout
// côté entrée, d'où vient le bois, vers la jonction. Les planches 22 et 23 se posent à la fin (étape 8).
export const pose1 = (k) => 21 - k, pose2 = (k) => 47 - k;
export const SERREE = 10;                                         // planche vissée devant les coins (étape 7)
export const SECOND = { x0: 0.12, x1: 0.12 + 72 * IN, z0: -0.165, z1: -0.165 + 32 * IN, haut: 9 * IN }; // plancher secondaire

export const lisse = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- sol
// Sol fictif (note de P02) : il descend vers l'entrée pour qu'on voie les blocages, les soutiens, la cage et les marches.
// Réglages choisis pour que les appuis calculés plus bas donnent exactement les quantités de la liste.
export const REGLAGE = { D: 0.34668, a: 0.0348, b: 9.4756, c: 0.02003, n: 0.01188, p1: 1.6071, p2: 4.169, f: 0.3612 };
export function faireSol(r) {
  const brut = (x, z) => {
    const bosses = r.n * (Math.sin(1.9 * x + 1.3 * z + r.p1) * Math.cos(2.4 * z - 0.7 * x + r.p2) + 0.45 * Math.sin(4.9 * x - 1.7 * z + r.p2) * Math.sin(3.8 * z + r.p1));
    const q = Math.max(Math.abs(x - CREUX.x), Math.abs(z - CREUX.z) * 0.95);
    return -r.D * lisse((x - r.a) / r.b) - r.c * (z - Z0) / W + bosses * (1 - lisse((x - L + 0.3) / 0.5) * lisse((2.2 - Math.abs(z)) / 0.5) * lisse((L + 1.6 - x) / 0.5)) - r.f * (1 - lisse((q - 0.4) / 0.26));
  };
  let m = -9;
  for (let x = 0; x <= L; x += 0.05) for (let z = Z0; z <= Z1 + 1e-9; z += 0.05) m = Math.max(m, brut(x, z));
  return (x, z) => brut(x, z) - m;
}
export const sol = faireSol(REGLAGE);

/** Sol le plus haut sous une empreinte (centre, demi-tailles). */
export function solSous(x, z, hx, hz, s = sol) {
  let m = -9;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) m = Math.max(m, s(x + (i / 3) * hx, z + (j / 3) * hz));
  return m;
}
export const HAUTE = (() => {
  let b = { y: -9 };
  for (let x = 0; x <= SEC; x += 0.04) for (let z = Z0; z <= Z1; z += 0.04) { const y = sol(x, z); if (y > b.y) b = { x, z, y }; }
  return b;
})();

// ---------------------------------------------------------------- appuis
// Règle de chantier : un seul blocage posé dans le sens contraire de la pièce portée, puis un coin (ou deux opposés).
// Plus haut que ça : une cage, couches croisées de deux pièces, un 3 × 8 par-dessus et le coin (étape 11).
export const COIN = { long: 10 * IN, large: 3.5 * IN, gros: 2 * IN, bout: 0.004 };
const L38 = 24 * IN, L66 = 18 * IN, LC = 30 * IN, JEU = 0.006, SERRE = 3 * IN;
/** sens : axe du blocage et des coins ('x' ou 'z'). rive : décale le blocage pour rester sous le plancher (étape 13). */
export function appui(x, z, dessus, sens, { rive = true, s = sol } = {}) {
  const enZ = sens === 'z';
  const decale = (long) => (!rive ? 0 : enZ ? Math.min(Math.max(z, Z0 + long / 2), Z1 - long / 2) - z : Math.min(Math.max(x, long / 2), L - long / 2) - x);
  const place = (long, large) => { const d = decale(long); return [x + (enZ ? 0 : d), z + (enZ ? d : 0), (enZ ? large : long) / 2, (enZ ? long : large) / 2]; };
  let g = solSous(...place(L38, P8), s);
  let vide = dessus - g;
  const r = { genre: 'contact', pieces: [], sens, x, z };
  if (vide < JEU) return r;
  const bloc = (type, h, large, long) => {
    const [cx, cz] = place(long, large);
    r.pieces.push({ type, axe: enZ ? 2 : 0, long, large, haut: h, pos: [cx, g + h / 2, cz] });
    g += h; vide -= h;
  };
  if (vide <= SERRE) r.genre = 'coin';
  else if (vide <= P3 + SERRE) { r.genre = 'b38'; bloc('b38', P3, P8, L38); }
  else if (vide <= B66 + SERRE) { r.genre = 'b66'; bloc('b66', B66, B66, L66); }
  else {
    r.genre = 'cage';
    g = solSous(x, z, LC / 2, LC / 2, s); vide = dessus - g;
    const n = Math.max(2, Math.floor((vide - P3 - 0.008) / B66)), e = (LC - B66) / 2;
    // La couche du dessus est en travers du 3 × 8, qui repose donc sur ses deux pièces.
    for (let i = 0; i < n; i++) {
      const cz = ((n - 1 - i) % 2 === 0) !== enZ; // couche posée le long de Z
      for (const k of [-1, 1]) r.pieces.push({ type: 'cage', axe: cz ? 2 : 0, long: LC, large: B66, haut: B66, pos: [x + (cz ? k * e : 0), g + (i + 0.5) * B66, z + (cz ? 0 : k * e)] });
    }
    g += n * B66; vide -= n * B66;
    r.pieces.push({ type: 'b38', axe: enZ ? 2 : 0, long: LC, large: P8, haut: P3, pos: [x, g + P3 / 2, z] });
    g += P3; vide -= P3;
  }
  r.coin = { y: g, haut: vide, vers: enZ ? (z > 0 ? -1 : 1) : 1 }; // gros bout vers l'intérieur du plancher
  return r;
}
const croise = (xs, zs, f) => xs.flatMap((x) => zs.map((z) => f(x, z)));
export const appuis1 = (s = sol) => croise(APPUIS, MADRIERS, (x, z) => appui(x, z, 0, 'z', { s }));
export const appuisJonction = (s = sol) => MADRIERS.map((z) => appui(SEC, z, -B66, 'x', { s }));
export const appuis2 = (s = sol) => croise(SOUTIENS, MADRIERS, (x, z) => appui(x, z, -B66, 'x', { s }));
export const hauteurPlancher = (x, z) => DECK - sol(x, z);
