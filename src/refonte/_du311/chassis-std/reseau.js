// Pose des boyaux de la DU311 sur roues : tracés calculés par calculer.mjs (boyaux.data.js), bouts et tés de ../chassis-tvk/reseau.js.
import { G, M, S, T, V, fondre, versAxe, THREE } from '../outils.js';
import { bout, te } from '../chassis-tvk/reseau.js';
import { gaine } from './gaine.js';
import { POINTS } from './reglages.js';
import { DATA } from './boyaux.data.js';
import { ATTACHES } from './attaches.data.js';
import { mat, withFinish } from '../../../viewer/materials.js';
import { reperes, RAYON } from './faisceau.js';

const pr = (a) => ({ p: a.slice(0, 3), d: a.slice(3, 6) });
const lire = (a) => { const q = []; for (let i = 0; i < a.length; i += 3) q.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); return q; };
/** Té flottant en ligne (liens.js, NOEUDS) : corps et trois bouts mâles. */
export function noeud({ p, dirs }, r) {
  const d = 1.9 * r, o = [T(S.box(d, d, d, 'zinc', { r: 0.001 }), p)], q = [];
  for (const v of dirs) { const c = V(p).addScaledVector(V(v), d * 0.5), h = S.lathe([[0.98 * r, 0], [0.98 * r, 1.1 * r], [0.8 * r, 1.3 * r], [0.5 * r, 1.3 * r]], 'zinc', { seg: 10 }); versAxe(c.toArray(), v).decompose(h.position, h.quaternion, h.scale); o.push(G(h)); q.push({ p: c.addScaledVector(V(v), 0.5 * r), d: V(v), male: true }); }
  return { objet: G(...o), q };
}
/** Gros faisceau noir (U046) : gaine de nylon, un peu bosselée par les boyaux qu'elle serre, manchon à chaque bout et trois sangles. */
let nylon = null;
function gaineNoire() {
  nylon ||= (() => { const m = mat('rubber').clone(); m.name = 'nylonNoir'; m.color.set(0x1f2022); return withFinish(m, 'rubber', { fine: 0.12, wave: 0.02, fs: 60 }); })();
  const R = reperes(34), n = 14, g = new THREE.BufferGeometry(), P = [], I = [], ray = (i, a) => RAYON + 0.0012 * Math.sin(3 * a + 0.55 * i) + 0.0008 * Math.sin(1.7 * i);
  R.forEach(([p, , u, v], i) => { for (let j = 0; j < n; j++) { const a = (j / n) * 2 * Math.PI, q = p.clone().addScaledVector(u, Math.cos(a) * ray(i, a)).addScaledVector(v, Math.sin(a) * ray(i, a)); P.push(q.x, q.y, q.z); if (i) { const A = (i - 1) * n + j, B = (i - 1) * n + ((j + 1) % n); I.push(A, B, A + n, B, B + n, A + n); } } });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, nylon); m.userData.noEdges = true;
  const bande = (i, l, fond) => { const [p, t] = R[i], d = i ? t : t.clone().negate(), o = S.lathe([[RAYON + 0.001, -l], [RAYON + 0.0045, -l], [RAYON + 0.0045, l], ...(fond ? [[RAYON - 0.004, l + 0.008], [0, l + 0.008]] : [[RAYON + 0.001, l]])], 'black', { seg: 14 }); versAxe(p.clone().addScaledVector(d, fond ? -l : 0).toArray(), d.toArray()).decompose(o.position, o.quaternion, o.scale); return o; };
  return G(m, fondre(bande(0, 0.016, true), bande(R.length - 1, 0.016, true), ...[9, 18, 26].map((i) => bande(i, 0.008))));
}
/** Boyau d'air bleu : toile enduite plus mate que le caoutchouc, et son marquage clair, une ligne de courts traits le long du flanc (texte illisible sur U046 et U099). */
let bleu = null;
const matBleu = () => (bleu ||= (() => { const m = M.boyauBleu.clone(); m.name = 'hoseBleuToile'; m.roughness = 0.74; m.clearcoat = 0.08; return withFinish(m, 'rubber', { fine: 0.10, wave: 0.03, tint: 0.16, fs: 26 }); })());
function marquage(q, r) {
  const c = new THREE.CatmullRomCurve3(q, false, 'centripetal'), L = c.getLength(), P = [], H = new THREE.Vector3(0, 0, 1); let s = 0.16;
  for (let k = 0; s < L - 0.12; k++) { const l = [0.052, 0.016, 0.030, 0.012, 0.040][k % 5], e = []; for (const d of [0, l]) { const p = c.getPointAt((s + d) / L), t = c.getTangentAt((s + d) / L), n = H.clone().addScaledVector(t, -H.dot(t)).normalize(), b = t.clone().cross(n); for (const w of [-0.0035, 0.0035]) e.push(p.clone().addScaledVector(n, Math.sqrt((r * 1.012) ** 2 - w * w)).addScaledVector(b, w)); } for (const i of [0, 2, 1, 1, 2, 3]) P.push(...e[i].toArray()); s += l + (k % 5 === 4 ? 0.17 : 0.011); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, clair()); m.userData.noEdges = true; return m;
}
let encre = null; const clair = () => (encre ||= (() => { const m = mat('white').clone(); m.name = 'encreBoyau'; m.color.set(0x9db4cb); m.side = THREE.DoubleSide; return m; })());
const BLEU = 'P188.sortieForage>P028.air';
/** Un boyau calculé, d'une vraie prise à l'autre. */
export function boyau(id) {
  const x = DATA.boyaux[id], r = DATA.rayons[x.t], a = bout(pr(x.a), r, x.va, x.na, true), b = bout(pr(x.b), r, x.vb, x.nb, true), q = lire(x.p); q[0] = a.p; q[q.length - 1] = b.p;
  const g = gaine(q, r, r > 0.02 ? 12 : r > 0.014 ? 9 : 7, id === BLEU ? { matiere: matBleu() } : {});
  const [de, vers] = id.split('>'); Object.assign(g.userData, { circuit: `du-${x.c}`, circuitLabel: DATA.circuits[x.c] || x.c, circuitFrom: de, circuitTo: vers });
  // collet du nez pris dans l'écrou : ferme le jour entre l'écrou tournant et le filet mâle
  const collet = (q0, nue) => { if (nue) return []; const o = S.lathe([[0.55 * r, -0.35 * r], [1.2 * r, -0.35 * r]], 'zinc', { seg: 6 }); versAxe(q0.p, q0.d).decompose(o.position, o.quaternion, o.scale); return [o]; };
  return { gaine: g, bouts: [...a.objet, ...b.objet, ...collet(pr(x.a), x.na), ...collet(pr(x.b), x.nb)] };
}
/** Sangles des faisceaux (courroies P020-7), contour et sens calculés par attacher.mjs : une bande de 16 mm, bords fermés. */
function sangles(ou) {
  const P = [], n = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const [g, t, c] of ATTACHES) {
    if (g !== ou) continue; const q = lire(c), T0 = V(t), m = q.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(q.length);
    const ex = q.map((p) => p.clone().addScaledVector(p.clone().sub(m).normalize(), 0.0024)), quad = (a, b, d, e) => { for (const x of [a, b, d, a, d, e]) P.push(x.x, x.y, x.z); };
    q.forEach((p, i) => { const k = (i + 1) % q.length, w = 0.008; n[0].copy(ex[i]).addScaledVector(T0, w); n[1].copy(ex[i]).addScaledVector(T0, -w); n[2].copy(ex[k]).addScaledVector(T0, -w); n[3].copy(ex[k]).addScaledVector(T0, w); quad(n[0], n[1], n[2], n[3]);
      for (const s of [1, -1]) { const a = p.clone().addScaledVector(T0, s * w), b = q[k].clone().addScaledVector(T0, s * w); if (s > 0) quad(a, n[0], n[3], b); else quad(b, n[2], n[1], a); } });
  }
  if (!P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, mat('black'));
}
/** Bossages des prises de jauge de P402 et P394 : la fonte allégée de l'ensemble les omet et le coude flottait 4 mm au-dessus. */
const JAUGES = [1.3525, 1.1625].map((x) => [x, 1.3955, 0.6995]);
/** Boyaux d'un groupe (« c » châssis P208, « m » machine P010) et leurs tés. */
export function reseau(ou) {
  const o = [], zinc = [];
  for (const [id, x] of Object.entries(DATA.boyaux)) if (x.ou === ou) { const h = boyau(id); o.push(h.gaine); zinc.push(...h.bouts); }
  for (const x of DATA.tes) if (x.ou === ou) zinc.push(...te(pr(x.q), x.t, x.dirs, x.nue).objet);
  if (ou === 'c') for (const n of Object.values(DATA.noeuds || {})) zinc.push(noeud(n, DATA.rayons[n.t]).objet);
  if (zinc.length) o.push(fondre(...zinc));
  if (ou === 'c') o.push(fondre(...JAUGES.map((pos) => S.cyl(0.0095, 0.0055, 'castIron', { seg: 12, pos }))));
  if (ou === 'm') { const x = DATA.boyaux[BLEU]; o.push(gaineNoire(), marquage(lire(x.p), DATA.rayons[x.t])); }
  const s = sangles(ou); if (s) o.push(s);
  return G(...o);
}
/** Lignes de graisse de P410 et P196 : bouts sur les vraies pièces, boyaux tracés avec les autres. pose : place de la rampe. */
export const graisse = (f, pose, sans) => ({
  bouts: Object.fromEntries(Object.entries(POINTS[f]).map(([n, q]) => [n, { ...q, p: q.p.map((v, i) => v - pose[i]) }])),
  trace: (n) => { const id = `${f}.${n}_a>${f}.${n}_b`; if (sans || !DATA.boyaux[id]) return null; const h = boyau(id); return T(G(h.gaine, fondre(...h.bouts)), pose.map((v) => -v)); },
});
