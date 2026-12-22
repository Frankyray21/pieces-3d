// Contrôle chiffré des clés mixtes refaites (src/refonte/cles-mixtes) : chaque grandeur est mesurée sur son maillage
// final et comparée aux cotes publiées (page P001) : longueur hors tout, largeur et épaisseur de la tête à fourche,
// ouverture et parallélisme de la fourche, largeur, épaisseur, cote sur plats et inclinaison de l'œil, masse, manche.
// Usage : node scripts/check-cles-mixtes.mjs
import { COTES, FOURCHE, GRANDEURS, IN, INCLINAISON, JEU, cotes, forge, nominale, pans } from '../src/refonte/cles-mixtes/forme.js';
import { volume } from '../src/refonte/_molette/solide.js';

const LB = 0.45359237, RHO = 7.85e-3; // kg/cm³
let failed = 0, count = 0;
const check = (g, nom, mesure, voulu, tol, unite) => {
  count++;
  if (Math.abs(mesure - voulu) <= tol) return; // (NaN : échec)
  failed++;
  console.log(`✕ ${g} — ${nom} : ${mesure.toFixed(4)} ${unite}, attendu ${voulu.toFixed(3)} ± ${tol} ${unite}`);
};
const etendue = (pts, f) => { let a = Infinity, b = -Infinity; for (const p of pts) { const v = f(p); a = Math.min(a, v); b = Math.max(b, v); } return b - a; };
const sommets = (geo) => { const P = geo.attributes.position.array, out = []; for (let i = 0; i < P.length; i += 3) out.push([P[i] * 1000, P[i + 1] * 1000, P[i + 2] * 1000]); return out; }; // mm
for (const g of GRANDEURS) {
  const [, L, W, T, Wb, Tb, lb] = COTES[g], c = cotes(g), S = nominale(g), peau = forge(c), oeil = pans(c), F = sommets(peau), O = sommets(oeil);
  const tete = F.filter((p) => p[2] < c.zf + c.R);
  check(g, 'longueur hors tout', etendue([...F, ...O], (p) => p[2]) / IN, L, 0.005, 'po');
  check(g, 'largeur de la tête à fourche', etendue(tete, (p) => p[0]) / IN, W, 0.005, 'po');
  check(g, 'épaisseur de la tête à fourche', etendue(tete, (p) => p[1]) / IN, T, 0.005, 'po');
  // Ouverture : les deux plats des mâchoires (sommets de la paroi, devant le centre de l'écrou, hors arrondi des becs),
  // distance mesurée perpendiculairement au premier.
  const cf = Math.cos(FOURCHE), sf = Math.sin(FOURCHE), plats = [[], []];
  for (const p of F) { const a = (p[2] - c.zf) * cf - p[0] * sf, b = (p[2] - c.zf) * sf + p[0] * cf; if (a < 0.02 * c.S && a > -0.6 * c.S && p[1] > 0 && Math.abs(Math.abs(b) - c.w / 2) < 0.002 * c.S) plats[b > 0 ? 0 : 1].push(p); }
  if (plats[0].length < 2 || plats[1].length < 2) throw new Error(`${g} : plats de la fourche introuvables`);
  const a = plats[0][0], b = plats[0].reduce((m, p) => (Math.hypot(p[0] - a[0], p[2] - a[2]) > Math.hypot(m[0] - a[0], m[2] - a[2]) ? p : m), a);
  const tx = b[0] - a[0], tz = b[2] - a[2], tl = Math.hypot(tx, tz), d = (p) => ((p[0] - a[0]) * tz - (p[2] - a[2]) * tx) / tl;
  const ouverture = Math.abs(plats[1].reduce((s, p) => s + d(p), 0) / plats[1].length);
  check(g, 'ouverture de la fourche', ouverture / IN, S * JEU, 0.002, 'po');
  check(g, 'parallélisme des mâchoires', (etendue(plats[1], d) / ouverture) * 100, 0, 0.2, "% de l'ouverture");
  // Œil : pointes rentrantes des 12 pans (haut et bas), rayon autour de leur centre, dans le plan de l'anneau.
  const c1 = Math.cos(INCLINAISON), s1 = Math.sin(INCLINAISON), rel = (p, o) => { const y = p[1] - o[1], z = p[2] - o[2]; return [p[0] - o[0], z * c1 + y * s1, -z * s1 + y * c1]; };
  const o0 = [0, 1, 2].map((k) => { const v = O.map((p) => p[k]); return (Math.min(...v) + Math.max(...v)) / 2; }), rMin = Math.min(...O.map((p) => Math.hypot(...rel(p, o0).slice(0, 2))));
  const pointes = O.filter((p) => { const q = rel(p, o0); return Math.hypot(q[0], q[1]) < rMin * 1.0005 && Math.abs(q[2]) > c.Tb * 0.2; });
  if (pointes.length < 24) throw new Error(`${g} : pointes des 12 pans introuvables (${pointes.length})`);
  const o = [0, 1, 2].map((k) => pointes.reduce((s, p) => s + p[k], 0) / pointes.length), loc = (p) => rel(p, o);
  const rMoy = pointes.reduce((s, p) => s + Math.hypot(loc(p)[0], loc(p)[1]), 0) / pointes.length;
  const anneau = F.filter((p) => { const q = loc(p); return q[1] > -0.2 * c.Ro && Math.hypot(q[0], q[1]) < c.Ro + 0.2; });
  check(g, "cote sur plats de l'œil", (2 * Math.cos(Math.PI / 12) * rMoy) / IN, S * JEU, 0.002, 'po');
  check(g, "largeur de l'œil", etendue(anneau, (p) => p[0]) / IN, Wb, 0.005, 'po');
  check(g, "épaisseur de l'œil (perpendiculaire à l'anneau)", etendue(anneau, (p) => loc(p)[2]) / IN, Tb, 0.005, 'po');
  // Inclinaison : pente des pointes de la couronne du haut.
  const haut = pointes.filter((p) => loc(p)[2] > 0), mz = haut.reduce((s, p) => s + p[2], 0) / haut.length, my = haut.reduce((s, p) => s + p[1], 0) / haut.length;
  let sn = 0, sd = 0; for (const p of haut) { sn += (p[2] - mz) * (p[1] - my); sd += (p[2] - mz) ** 2; }
  check(g, "inclinaison de l'œil", (Math.atan(sn / sd) * 180) / Math.PI, 15, 0.1, '°');
  check(g, 'poids', ((volume(peau) + volume(oeil)) * RHO) / LB, lb, 0.002, 'lb');
  // Manche : pas plus épais que la tête à fourche.
  const zm = (c.zf + c.zp) / 2, manche = F.filter((p) => p[2] > zm - 0.1 * c.L && p[2] < zm + 0.1 * c.L);
  check(g, 'épaisseur du manche, au plus celle de la tête', Math.max(etendue(manche, (p) => p[1]) / IN - T, 0), 0, 1e-9, 'po');
  if (process.argv.includes('--manche')) console.log(`${g} : manche ${etendue(manche, (p) => p[0]).toFixed(1)} × ${etendue(manche, (p) => p[1]).toFixed(1)} mm`);
}
console.log(failed ? `✕ ${failed} mesure(s) hors tolérance sur ${count}` : `✓ ${GRANDEURS.length} clés, ${count} mesures conformes aux cotes publiées`);
process.exit(failed ? 1 : 0);
