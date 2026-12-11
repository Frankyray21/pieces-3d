// Calage de la caméra d'une PHOTO sur le modèle (unités du registre, docs/registre.md) : à partir de points repérés à
// la fois sur le modèle (mètres, repère de la vue affichée) et sur la photo (pixels), le script retrouve la position
// du photographe, la direction visée, le champ et l'inclinaison de l'appareil, en réduisant l'écart de reprojection.
// Le résultat se passe tel quel à scripts/photo-vue.mjs (--cam, --cible, --fov, --roulis) pour rendre le modèle du
// même point de vue que la photo.
//
// Usage : node scripts/photo-calage.mjs points.json [--fov 70] [--sans-roulis] [--marques scratch/photo/x-marques.png]
//   points.json : {
//     "photo": "/chemin/photo.png",          // ou "taille": [largeur, hauteur] en pixels
//     "points": [ { "nom": "axe du pivot avant, côté droit", "p": [0.96, 0.60, 0.35], "px": [412, 655] }, … ],
//     "depart": { "cam": [4, 1.6, 3] }       // facultatif : position approximative du photographe
//   }
//   p  : point du modèle, en mètres, dans le repère de la vue (celui de --cam et --cible de photo-vue.mjs) ;
//   px : le même point sur la photo d'origine, en pixels (origine en haut à gauche, y vers le bas).
//   --fov          champ vertical imposé, en degrés (sinon il est cherché avec le reste)
//   --sans-roulis  appareil tenu de niveau (sinon l'inclinaison est cherchée aussi)
//   --marques      copie de la photo avec les points repérés (croix vertes) et leur reprojection (cercles rouges)
//
// Conseils : au moins 6 points (8 à 12 de préférence), répartis dans toute l'image et PAS tous dans un même plan,
// pris sur des pièces dont la position ne dépend pas de la pose cherchée (traîneau, poteaux, treuil posé au sol…) ;
// la pose (angle du mât, course de la tête) se lit ensuite en comparant le rendu à la photo. Avec peu de points ou
// des points presque coplanaires, le champ et la distance se compensent : imposer alors --fov (téléphone tenu
// debout, objectif principal : 65 à 75° ; grand-angle : 95 à 110° ; photo recadrée : moins). Un écart moyen de plus de
// 1 à 2 % du grand côté de la photo signale un point mal repéré (voir les écarts par point) ou une pose du modèle
// qui n'est pas celle de la photo.
import { readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';

const args = process.argv.slice(2);
const opt = (nom, def = null) => { const i = args.indexOf(`--${nom}`); return i >= 0 ? args.splice(i, 2)[1] : def; };
const drapeau = (nom) => { const i = args.indexOf(`--${nom}`); if (i >= 0) args.splice(i, 1); return i >= 0; };
const fovFixe = Number(opt('fov', 0)) || null;
const sansRoulis = drapeau('sans-roulis');
const marques = opt('marques');
const fichier = args[0];
if (!fichier) { console.error('usage : node scripts/photo-calage.mjs points.json [--fov 70] [--sans-roulis] [--marques sortie.png]'); process.exit(1); }
const donnees = JSON.parse(readFileSync(fichier, 'utf8'));
const py = (code, ...a) => execFileSync('python3', ['-I', '-c', code, ...a], { encoding: 'utf8' }).trim();
let [W, H] = donnees.taille || [];
if (!W && donnees.photo) [W, H] = py('import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]); print(im.size[0], im.size[1])', donnees.photo).split(' ').map(Number);
if (!W || !H) { console.error('points.json : « photo » ou « taille » manquant'); process.exit(1); }
const pts = donnees.points || [];
if (pts.length < 4) { console.error(`il faut au moins 4 points (6 ou plus de préférence) ; ${pts.length} donné(s)`); process.exit(1); }

const DEG = Math.PI / 180;
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norme = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };

/** Paramètres q = [x, y, z, lacet, tangage, roulis, champ vertical en degrés] → pixel du point P (null : derrière). */
function projette(P, q) {
  const [cx, cy, cz, lacet, tangage, roulis, fov] = q;
  const d = [Math.cos(tangage) * Math.sin(lacet), Math.sin(tangage), Math.cos(tangage) * Math.cos(lacet)];
  const dr = norme(croix(d, [0, 1, 0]));
  const ht = croix(dr, d);
  const v = [P[0] - cx, P[1] - cy, P[2] - cz];
  const z = scal(v, d);
  if (z <= 1e-4) return null;
  const t = Math.tan((fov * DEG) / 2);
  const dx = (scal(v, dr) / (z * t * (W / H))) * (W / 2), dy = (-scal(v, ht) / (z * t)) * (H / 2);
  const c = Math.cos(roulis), s = Math.sin(roulis); // roulis horaire, repère image (y vers le bas)
  return [W / 2 + dx * c - dy * s, H / 2 + dx * s + dy * c];
}
const residus = (q) => {
  const r = [];
  for (const pt of pts) {
    const uv = projette(pt.p, q);
    if (!uv) r.push(4 * W, 4 * H); else r.push(uv[0] - pt.px[0], uv[1] - pt.px[1]);
  }
  // Rappels doux : champ plausible (20 à 120°) et appareil à peu près de niveau (le roulis dépasse rarement 15°).
  r.push(Math.max(0, 20 - q[6], q[6] - 120) * W * 0.05, Math.max(0, Math.abs(q[5]) - 15 * DEG) * W);
  return r;
};
const cout = (q) => residus(q).reduce((s, x) => s + x * x, 0);
const libres = [0, 1, 2, 3, 4, ...(sansRoulis ? [] : [5]), ...(fovFixe ? [] : [6])];

/** Résolution d'un système linéaire dense (élimination de Gauss à pivot partiel). */
function resous(A, b) {
  const n = b.length, M = A.map((l, i) => [...l, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    if (Math.abs(M[p][i]) < 1e-14) return null;
    [M[i], M[p]] = [M[p], M[i]];
    for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
  return x;
}

/** Levenberg-Marquardt à jacobienne numérique sur les paramètres libres. */
function affine(q0) {
  let q = [...q0], c = cout(q), lambda = 1e-2;
  const pas = [1e-4, 1e-4, 1e-4, 1e-5, 1e-5, 1e-5, 1e-3];
  for (let it = 0; it < 250; it++) {
    const r = residus(q), m = r.length, n = libres.length;
    const J = Array.from({ length: m }, () => new Array(n).fill(0));
    libres.forEach((k, j) => {
      const qa = [...q]; qa[k] += pas[k];
      const ra = residus(qa);
      for (let i = 0; i < m; i++) J[i][j] = (ra[i] - r[i]) / pas[k];
    });
    const JtJ = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => { let s = 0; for (let i = 0; i < m; i++) s += J[i][a] * J[i][b]; return s; }));
    const Jtr = Array.from({ length: n }, (_, a) => { let s = 0; for (let i = 0; i < m; i++) s += J[i][a] * r[i]; return s; });
    let mieux = false;
    for (let essai = 0; essai < 12 && !mieux; essai++) {
      const A = JtJ.map((l, a) => l.map((x, b) => (a === b ? x * (1 + lambda) + 1e-12 : x)));
      const d = resous(A, Jtr.map((x) => -x));
      if (!d) { lambda *= 10; continue; }
      const qn = [...q];
      libres.forEach((k, j) => { qn[k] += d[j]; });
      const cn = cout(qn);
      if (cn < c) { const gain = c - cn; q = qn; c = cn; lambda = Math.max(lambda / 3, 1e-9); mieux = true; if (gain < 1e-10 * (1 + c)) return { q, c }; } else lambda *= 4;
    }
    if (!mieux) break;
  }
  return { q, c };
}

// Départs multiples autour des points (tour d'horizon, plusieurs hauteurs, distances et champs), puis le meilleur.
const centre = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p.p[k], 0) / pts.length);
const rayon = Math.max(0.5, ...pts.map((p) => Math.hypot(p.p[0] - centre[0], p.p[1] - centre[1], p.p[2] - centre[2])));
const vers = (cam, fov) => {
  const d = norme([centre[0] - cam[0], centre[1] - cam[1], centre[2] - cam[2]]);
  return [...cam, Math.atan2(d[0], d[2]), Math.asin(d[1]), 0, fovFixe || fov];
};
const departs = [];
const champs = fovFixe ? [fovFixe] : [45, 65, 90];
if (donnees.depart?.cam) for (const f of champs) departs.push(vers(donnees.depart.cam, f));
for (let a = 0; a < 16; a++) for (const el of [-5, 10, 25, 45]) for (const dist of [1.5 * rayon + 1, 2.5 * rayon + 2, 4 * rayon + 3]) for (const f of champs) {
  const az = (a / 16) * 2 * Math.PI, e = el * DEG;
  departs.push(vers([centre[0] + dist * Math.cos(e) * Math.sin(az), centre[1] + dist * Math.sin(e), centre[2] + dist * Math.cos(e) * Math.cos(az)], f));
}
let meilleur = null;
for (const q0 of departs) {
  const s = affine(q0);
  if (!meilleur || s.c < meilleur.c) meilleur = s;
}
const q = meilleur.q;
const ecarts = pts.map((pt) => { const uv = projette(pt.p, q); return uv ? Math.hypot(uv[0] - pt.px[0], uv[1] - pt.px[1]) : Infinity; });
const moyen = Math.sqrt(ecarts.reduce((s, e) => s + e * e, 0) / ecarts.length);
const d = [Math.cos(q[4]) * Math.sin(q[3]), Math.sin(q[4]), Math.cos(q[4]) * Math.cos(q[3])];
const recul = Math.max(0.5, scal([centre[0] - q[0], centre[1] - q[1], centre[2] - q[2]], d));
const cam = q.slice(0, 3), cible = cam.map((x, k) => x + d[k] * recul);
const f3 = (a) => a.map((x) => x.toFixed(3)).join(',');
console.log(`Calage sur ${pts.length} points (photo ${W} x ${H}) : écart moyen ${moyen.toFixed(1)} px (${((100 * moyen) / Math.max(W, H)).toFixed(2)} % du grand côté)`);
pts.forEach((pt, i) => console.log(`  ${ecarts[i].toFixed(1).padStart(7)} px  ${pt.nom || `point ${i + 1}`}`));
console.log(`Caméra à ${f3(cam)} m, à ${recul.toFixed(2)} m du centre des points ; champ vertical ${q[6].toFixed(1)}°${fovFixe ? ' (imposé)' : ''} ; roulis ${(q[5] / DEG).toFixed(1)}°`);
console.log(`  --cam ${f3(cam)} --cible ${f3(cible)} --fov ${q[6].toFixed(1)}${Math.abs(q[5]) > 0.2 * DEG ? ` --roulis ${(q[5] / DEG).toFixed(1)}` : ''}`);
if (pts.length < 6) console.log('  Attention : moins de 6 points, le calage est fragile (champ et distance se compensent).');

if (marques) {
  if (!donnees.photo) { console.error('--marques demande le champ « photo » de points.json'); process.exit(1); }
  const sortie = resolve(marques);
  mkdirSync(dirname(sortie), { recursive: true });
  const liste = pts.map((pt, i) => ({ nom: pt.nom || `point ${i + 1}`, px: pt.px, re: projette(pt.p, q) }));
  py(`
import sys, json
from PIL import Image, ImageDraw
photo, sortie, liste = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
im = Image.open(photo).convert('RGB')
k = max(1, round(max(im.size) / 1600))
d = ImageDraw.Draw(im)
for i, p in enumerate(liste):
    x, y = p['px']; r = 9 * k
    d.line([x - r, y, x + r, y], fill=(0, 255, 0), width=2 * k); d.line([x, y - r, x, y + r], fill=(0, 255, 0), width=2 * k)
    if p['re']:
        u, v = p['re']
        d.ellipse([u - r, v - r, u + r, v + r], outline=(255, 0, 0), width=2 * k)
        d.line([x, y, u, v], fill=(255, 255, 0), width=k)
    d.text((x + r + 2, y - r), str(i + 1), fill=(0, 255, 0))
im.save(sortie)
`, donnees.photo, sortie, JSON.stringify(liste));
  console.log(`  ${sortie} : points repérés (croix vertes, numérotées dans l'ordre du fichier) et reprojections (cercles rouges)`);
}
