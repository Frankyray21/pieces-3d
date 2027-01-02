// Actionneurs rotatifs : à piston hélicoïdal (DU311, feuille P080) et à deux crémaillères (DU311, feuilles P172 et P174).
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, cercle, denture, estFerme, exemplaires, groupe, horsTaille, huileSuivie, maille, ouvert, part, phase, plaque, polaire, revol, stade, teinter, volume } from './outils.js';
import { conique, couronneVis, ecrou, plaquette, semis, souder, vis } from './quincaillerie.js';
import { bloc, foret, pave, quartier, soustraire, unir } from './solide.js';
import { boyau, filetMobile, tailler as tailleBrute } from './appoints.js';

const TOLE = new THREE.MeshStandardMaterial({ color: 0xd9a514, roughness: 0.48, metalness: 0.1 }); // tôle peinte, sans le grain de fonte de M.jaune
/** Tranche hachurée comme M.coupe, d'une autre teinte : deux pièces coupées l'une contre l'autre se distinguent. */
const TRANCHE = Object.assign(M.coupe.clone(), { onBeforeCompile: M.coupe.onBeforeCompile, customProgramCacheKey: M.coupe.customProgramCacheKey }); TRANCHE.color.set(0x7f93a8);
const retrancher = (o) => { o.traverse((c) => { if (c.isMesh && c.material === M.coupe) c.material = TRANCHE; }); return o; };

/* ---------- Solides taillés, sans fente ---------- */
const moins = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]], scal = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], lon = (a) => Math.sqrt(scal(a, a));
const vect = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], unite = (a) => { const l = lon(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const arete = (i, j) => (i < j ? i * 1e6 + j : j * 1e6 + i), ajouter = (m, k, v) => { if (m.has(k)) m.get(k).push(v); else m.set(k, [v]); };
/**
 * Recoud un solide taillé. La taille laisse des sommets au milieu d'arêtes voisines : le fond passe au travers en points clairs d'un pixel, et les faces plates sont hachées menu.
 * Les sommets à moins de e l'un de l'autre n'en font plus qu'un, chaque arête est coupée là où un sommet la touche, puis alleger() retire les sommets inutiles.
 */
function coudre(b, e) {
  const G = b.geometry, P = G.attributes.position, R = G.attributes.normal, I = G.index, lots = G.groups.length ? G.groups : [{ start: 0, count: I ? I.count : P.count, materialIndex: 0 }];
  const S = [], C = 0.02, fin = new Map(), gros = new Map(), rangs = new Map(), coupes = new Map(), F = [], brut = [];
  const ranger = (i) => { // numéro du sommet, le même que celui d'un voisin confondu
    if (rangs.has(i)) return rangs.get(i); const v = [P.getX(i), P.getY(i), P.getZ(i)], c = v.map((x) => Math.floor(x / e)); let n = -1;
    for (let k = 0; k < 27 && n < 0; k++) n = (fin.get(`${c[0] + (k % 3) - 1},${c[1] + (((k / 3) | 0) % 3) - 1},${c[2] + ((k / 9) | 0) - 1}`) || []).find((j) => lon(moins(v, S[j])) < e) ?? -1;
    if (n < 0) { n = S.push(v) - 1; ajouter(fin, c.join(), n); ajouter(gros, v.map((x) => Math.floor(x / C)).join(), n); } rangs.set(i, n); return n;
  };
  const milieu = (p, q) => { // sommet posé sur l'arête p q, le plus près de son milieu ; -1 si elle est libre. Même réponse pour ses deux faces.
    const cle = arete(p, q); if (coupes.has(cle)) return coupes.get(cle);
    const A = S[Math.min(p, q)], B = S[Math.max(p, q)], d = moins(B, A), l2 = scal(d, d), [lo, hi] = [[Math.min, -e], [Math.max, e]].map(([f, j]) => A.map((x, a) => Math.floor((f(x, B[a]) + j) / C))); let bon = -1, ecart = 0.5;
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (const k of gros.get(`${x},${y},${z}`) || []) {
      if (k === p || k === q) continue; const w = moins(S[k], A), t = scal(w, d) / l2, u = Math.abs(t - 0.5); if (u < ecart && lon(moins(w, d.map((v) => v * t))) < e) { bon = k; ecart = u; }
    }
    coupes.set(cle, bon); return bon;
  };
  const poser = (k, n, m, fond) => {
    if (k[0] === k[1] || k[1] === k[2] || k[0] === k[2]) return;
    if (fond < 60) for (const [a] of [0, 1, 2].map((a) => [a, lon(moins(S[k[a]], S[k[(a + 1) % 3]]))]).sort((x, y) => y[1] - x[1])) { // la plus longue arête d'abord
      const c = (a + 1) % 3, d = (a + 2) % 3, v = milieu(k[a], k[c]); if (v < 0) continue;
      const da = lon(moins(S[v], S[k[a]])), dc = lon(moins(S[v], S[k[c]])), nv = unite(n[a].map((x, q) => x * dc + n[c][q] * da));
      poser([k[a], v, k[d]], [n[a], nv, n[d]], m, fond + 1); poser([v, k[c], k[d]], [nv, n[c], n[d]], m, fond + 1); return;
    }
    F.push({ k, n, m });
  };
  lots.forEach(({ start, count }, m) => { for (let i = start; i < start + count; i += 3) { const v = [0, 1, 2].map((q) => (I ? I.getX(i + q) : i + q)); brut.push([v.map(ranger), v.map((q) => unite([R.getX(q), R.getY(q), R.getZ(q)])), m]); } });
  for (const f of brut) poser(...f, 0); // tous les sommets ont maintenant leur numéro
  alleger(S, F);
  const pos = [], nor = [], g = new THREE.BufferGeometry();
  lots.forEach(({ materialIndex }, m) => { const de = pos.length / 3; for (const f of F) if (f?.m === m) f.k.forEach((k, q) => { pos.push(...S[k]); nor.push(...f.n[q]); }); g.addGroup(de, pos.length / 3 - de, materialIndex); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex([...Array(pos.length / 3).keys()]); b.geometry = g; return b;
}
/** Retire les sommets inutiles : chacun glisse sur un voisin si toutes ses faces restent dans leur plan, sans se retourner. S : sommets ; F : faces { k : sommets, n : normales, m : matière }. */
function alleger(S, F) {
  const aire = (k) => vect(moins(S[k[1]], S[k[0]]), moins(S[k[2]], S[k[0]])), haut = (k) => lon(aire(k)) / Math.max(...k.map((a, q) => lon(moins(S[a], S[k[(q + 1) % 3]])))), dans = (k, p, o) => Math.abs(scal(moins(S[k], S[o]), p)) < 8e-5;
  const faces = S.map(() => new Set()), aretes = new Map(), fixe = new Set(); F.forEach((f, i) => f.k.forEach((a, q) => { faces[a].add(i); ajouter(aretes, arete(a, f.k[(q + 1) % 3]), i); }));
  for (const f of F) f.p = scal(f.n[0], f.n[1]) > 0.99999 && scal(f.n[1], f.n[2]) > 0.99999 ? f.n[0] : haut(f.k) > 3e-4 ? unite(aire(f.k)) : null; // plan : la normale d'une face plate, sinon la géométrie
  for (let encore = true; encore;) { encore = false; for (const L of aretes.values()) for (const i of L) for (const j of L) { // une aiguille prend le plan d'une voisine
    const f = F[i], g = F[j]; if (f.p || !g.p || f.m !== g.m) continue; const o = f.k.find((k) => !g.k.includes(k));
    if (o != null && dans(o, g.p, g.k[0]) && f.k.every((k, q) => k === o || scal(f.n[q], g.n[g.k.indexOf(k)]) > 0.9995)) { f.p = g.p; encore = true; }
  } }
  for (const [c, L] of aretes) if (L.length !== 2) { fixe.add(Math.floor(c / 1e6)); fixe.add(c % 1e6); } for (const f of F) if (!f.p) for (const k of f.k) fixe.add(k);
  const voisins = (v) => { const s = new Set(); for (const i of faces[v]) for (const k of F[i].k) if (k !== v) s.add(k); return s; };
  const glisser = (v) => {
    const V = [...voisins(v)].map((u) => [u, lon(moins(S[u], S[v]))]).sort((a, b) => a[1] - b[1]), T = [...faces[v]];
    for (const [u] of V) {
      const D = T.filter((i) => F[i].k.includes(u)), autour = voisins(u), neuf = []; if (D.length !== 2 || V.filter(([w]) => autour.has(w)).length !== 2) continue; // sinon la peau se pincerait
      if (T.every((i) => {
        if (D.includes(i)) return true; const f = F[i], q = f.k.indexOf(v), d = D.find((j) => F[j].m === f.m && scal(F[j].p, f.p) > 0.99999 && scal(F[j].n[F[j].k.indexOf(v)], f.n[q]) > 0.9995); if (d == null) return false;
        const k = f.k.slice(), n = f.n.slice(); k[q] = u; n[q] = F[d].n[F[d].k.indexOf(u)]; neuf.push([i, k, n]);
        return dans(u, f.p, f.k[(q + 1) % 3]) && scal(aire(k), f.p) > 0 && haut(k) >= Math.min(2e-4, haut(f.k));
      })) { for (const i of D) { for (const k of F[i].k) faces[k].delete(i); F[i] = null; } for (const [i, k, n] of neuf) { Object.assign(F[i], { k, n }); faces[u].add(i); } faces[v].clear(); return true; }
    }
    return false;
  };
  for (let tour = 0, n = 1; n && tour < 8; tour++) { n = 0; S.forEach((_, v) => { if (!fixe.has(v) && faces[v].size && glisser(v)) n++; }); }
}
/** Trois tours, de la tolérance la plus fine à la plus large : les plus petits éclats partent avant qu'on réunisse ce qui est un peu plus loin. */
const recoudre = (b) => [2e-6, 1.2e-5, 4e-5].reduce(coudre, b);
const tailler = (cle, f) => tailleBrute(cle, () => recoudre(f()));

/* ---------- Dents ---------- */
/** Contour de z dents à flancs droits, la première centrée sur l'angle 0 : rayons au pied et à la tête, demi-largeurs (longueurs d'arc) au pied et à la tête, jeu j laissé tout autour. */
const dents = (z, rp, rt, bp, bt, j = 0) => Array.from({ length: z }, (_, i) => [[rp, -bp], [rt, -bt], [rt, bt], [rp, bp]].map(([r, b]) => polaire(r + j, (i * TAU) / z + (b + Math.sign(b) * j) / r))).flat();
/**
 * Solide d'axe X, de x0 à x1, entre deux contours [[y, z], ...] vrillés chacun à son pas (longueur d'un tour, signée ; 0 : droit). Sans contour dedans, il est plein.
 * Les flancs restent plats et sont lissés le long de l'hélice. peinte : [matière, numéro] d'une dent à suivre des yeux.
 */
function torsade(x0, x1, dehors, p1, dedans, p2, m, [peinte, k0] = []) {
  const L = [m, peinte].map(() => ({ P: [], N: [], I: [] })), tourne = ([y, z], a) => { const c = Math.cos(a), s = Math.sin(a); return [y * c - z * s, y * s + z * c]; }, angle = (x, p) => (p ? (TAU * x) / p : 0);
  const paroi = (C, p, s) => C.forEach((a, i) => {
    const n = p ? Math.ceil(Math.abs((x1 - x0) / p) * 72) : 1, b = C[(i + 1) % C.length], dy = b[0] - a[0], dz = b[1] - a[1], { P, N, I } = L[peinte && s > 0 && i >= 4 * k0 && i < 4 * k0 + 3 ? 1 : 0], v0 = P.length / 3;
    for (let j = 0; j <= n; j++) {
      const x = x0 + ((x1 - x0) * j) / n, t = angle(x, p), v = v0 + 2 * j;
      for (const q of [a, b]) { const nx = (p ? TAU / p : 0) * (q[0] * dy + q[1] * dz), l = s * Math.hypot(nx, dy, dz); P.push(x, ...tourne(q, t)); N.push(nx / l, ...tourne([dz / l, -dy / l], t)); }
      if (j < n) I.push(...(s > 0 ? [v, v + 1, v + 2, v + 1, v + 3, v + 2] : [v, v + 2, v + 1, v + 1, v + 2, v + 3]));
    }
  });
  paroi(dehors, p1, 1); if (dedans) paroi(dedans, p2, -1);
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    const C = dehors.map((q) => tourne(q, angle(x, p1))), D = (dedans || []).map((q) => tourne(q, angle(x, p2))), T = [...C, ...D], V = (l) => l.map((q) => new THREE.Vector2(...q)), { P, N, I } = L[0], v = P.length / 3;
    for (const q of T) { P.push(x, ...q); N.push(s, 0, 0); }
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V(C), dedans ? [V(D)] : [])) { const k = (T[b][0] - T[a][0]) * (T[c][1] - T[a][1]) - (T[b][1] - T[a][1]) * (T[c][0] - T[a][0]); I.push(v + a, ...(k * s > 0 ? [v + b, v + c] : [v + c, v + b])); }
  }
  const M2 = L.map(({ P, N, I }, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); return maille(g, k ? peinte : m); });
  return peinte ? groupe(...M2) : M2[0];
}

/* ---------- Piston hélicoïdal ---------- */
// Cotes en millimètres, relevées sur l'éclaté de P080 redressé (corps de 5 po pris comme échelle) : u, distance depuis la face du corps, côté bride.
// Les dents dessinées penchent de 54 degrés sur le piston et de 31 degrés sur l'arbre, en sens contraires. Leurs pas donnent, avec la course que
// le corps permet (57 mm), les 180 degrés que le titre de la feuille annonce : le piston tourne de 114 degrés, l'arbre de 180. Les nombres de dents sont supposés.
const E = 0.0065, H = { pas1: -180 * E, pas2: 310 * E, course: 57, tete: 32, z1: 24, z2: 26 };
const ux = (u) => (u - 110) * E, pro = (c) => c.map(([u, r, a]) => (a == null ? [ux(u), r * E] : [ux(u), r * E, a * E]));
const tourner = (c, m, o = {}, r = 0.6) => revol(arrondir(pro(c), r * E, 2), m, { n: 60, ...o }), rondin = (u0, u1, r0, r1, m, o = {}) => bague(ux(u0), ux(u1), r0 * E, r1 * E, m, { n: 60, ...o });
const mmE = (l) => l.map((v) => v * E), DP = (j = 0) => dents(H.z1, ...mmE([37, 41, 4.15, 0.95, j])), DA = (j = 0) => dents(H.z2, ...mmE([27, 31, 2.87, 0.63, j]));
const OH = [0, 104]; // ouverture du corps, en degrés depuis le haut vers l'œil

/** Corps à pattes : tube alésé, deux pattes soudées en travers, méplat et trous d'huile sous la valve. */
const corpsHelice = () => tailler(['actionneur hélice : corps', estFerme()], () => {
  const Y = (u, r, y0, y1, z = 0) => foret('y', y0 * E, y1 * E, r * E, ux(u), z * E, M.usine, 30), X = (u0, u1, r) => foret('x', ux(u0), ux(u1), r * E, 0, 0, M.usine, 66);
  const tube = revol(pro([[0, 0], [0, 61], [2.5, 63.5], [217.5, 63.5], [220, 61], [220, 0]]), M.gris, { n: 66 }), pattes = [33.5, 191].map((u) => bloc(ux(u - 21.5), ux(u + 21.5), -82.5 * E, -42 * E, -98.5 * E, 98.5 * E, 2.4 * E, M.gris));
  const cordons = [33.5, 191].flatMap((u) => [-1, 1].map((s) => foret('x', ux(u - 20), ux(u + 20), 5 * E, -43 * E, s * 47 * E, M.gris, 14)));
  const trous = [33.5, 191].flatMap((u) => [-1, 1].map((s) => Y(u, 10.7, -90, -30, s * 85)));
  return soustraire(unir(tube, ...pattes, ...cordons), X(-1, 119.5, 52.7), X(-1, 4, 56.6), X(119, 178.5, 46.5), X(178, 221, 52.7), X(216, 221, 56.6), ...trous,
    pave(ux(27), ux(132), 62.2 * E, 70 * E, -13 * E, 13 * E, M.usine), Y(39.5, 3.2, 48, 66), Y(115.5, 3.2, 48, 66), ...(estFerme() ? [] : [quartier(...OH, -1, 1, 1)]));
});
/** Couronne dentée en hélice, taillée dans le corps : le creux des dents du piston, avec un peu de jeu. */
const couronneHelice = () => tailler(['actionneur hélice : couronne', estFerme()], () => { const c = torsade(ux(119), ux(178.5), cercle(46.5 * E, 66), 0, DP(0.16), H.pas1, M.usine); return estFerme() ? c : soustraire(c, quartier(...OH, -1, 1, 1)); });
/** Bloc de la valve d'équilibrage : 94 × 82 × 33 mm, tenu par trois vis ; une cartouche s'y visse à chaque bout. */
const blocHelice = () => tailler(['actionneur hélice : bloc', estFerme()], () => {
  const perce = (axe, a, b, r, u, v) => foret(axe, a, b, r * E, u, v, M.usine, 30);
  return soustraire(bloc(ux(31.5), ux(125.5), 62.2 * E, 95 * E, -41 * E, 41 * E, 1.6 * E, M.noir), ...[[39.5, -1], [115.5, 1]].flatMap(([u]) => [perce('y', 50 * E, 80 * E, 3.2, ux(u), 0), perce('z', -50 * E, 0.5 * E, 3.2, ux(u), 78 * E)]),
    ...[59, 78.5, 98].map((u) => perce('y', 87 * E, 99 * E, 6.4, ux(u), 0)), ...(estFerme() ? [] : [quartier(0, 90, -1, 1, 1)]));
});

/** Coude d'acier vissé au point p d'une face tournée vers -Z, le nez en l'air ; r : rayon du tube. Rend [pièces, nez]. */
function coude([x, y, z], r) {
  const pan = ecrou(0, r * 1.5, r * 0.8, M.zingue, r * 1.9); pan.rotation.y = Math.PI / 2; pan.position.set(x, y, z);
  const c = new THREE.CatmullRomCurve3([[0, 0], [0, -1.6], [0.25, -2.5], [1.1, -2.9], [3.4, -2.9]].map(([a, b]) => new THREE.Vector3(x, y + a * r, z + b * r)), false, 'catmullrom', 0.3);
  return [[pan, maille(new THREE.TubeGeometry(c, 14, r, 12), M.zingue)], [x, y + 3.4 * r, z - 2.9 * r]];
}
/** Demi-veine d'huile dans un trou droit que le plan z = 0 coupe en deux : de y0 à y1, à l'abscisse x. */
const veine = (x, y0, y1, r) => { const v = revol([[y0, 0], [y1, 0], [y1, r], [y0, r]], M.huile, { a0: Math.PI, da: Math.PI, n: 24, coupe: M.huile }); v.rotation.z = Math.PI / 2; v.position.x = x; return v; };
/** Objets dont la matière reste pleine : le volume clair d'une huile se lit mal devant une pièce brillante. */
const pleins = (...L) => { for (const q of L) q.traverse((c) => { c.userData.net = true; }); return L; };
/** Pièces enfermées dans la fonte : boîtier fermé, on ne les dessine pas. */
const dedans = (...L) => (estFerme() ? [groupe()] : L);
/** Petites vis sans tête, à ras de la face : pastille claire et six pans noir. sauf(angle) : celles d'un secteur ouvert ne sont pas posées. */
const pastilles = (n, r, x, sens, a0, d, sauf = () => false) => Array.from({ length: n }, (_, i) => a0 + (i * TAU) / n).filter((a) => !sauf(a)).map((a) => { const [y, z] = polaire(r, a), g = groupe(maille(new THREE.CylinderGeometry(d / 2, d / 2, d * 0.1, 16).rotateZ(Math.PI / 2), M.zingue), maille(new THREE.CylinderGeometry(d * 0.27, d * 0.27, d * 0.12, 6).rotateZ(Math.PI / 2), M.joint)); g.position.set(x + sens * d * 0.02, y, z); return g; });

function helice({ P, T }, { charge = 'Bras', place = false }) {
  const clos = estFerme(), oH = ouvert(OH[0] - 0.8, OH[1] + 0.8), orifices = [39.5, 115.5];
  // Corps, sa couronne taillée dans la masse, et la valve posée sur son méplat
  const cote = (u) => { const b = groupe(vis({ d: 9 * E, genre: 'chc', rondelle: false })); b.rotation.y = -Math.PI / 2; b.position.set(ux(u), 0, 62.9 * E); return b; }; // orifices bouchés (repères 7 et 8)
  P('Corps à pattes', corpsHelice(), souder(groupe(plaquette([ux(112), -61.5 * E, 17.5 * E], [0, -0.962, 0.274], 32 * E, 15 * E, [0, 1, 0]), ...(clos ? orifices.map(cote) : []), ...(place ? [] : [semis([33.5, 191].flatMap((u) => [-85, 85].map((z) => [ux(u), -42 * E, z * E])), [0, 1, 0], { d: 19 * E })]))));
  P('Couronne dentée fixe', ...dedans(couronneHelice()));
  const nez = (u, s) => { const g = groupe(revol(pro([[110, 0], [110, 9.5], [118, 9.5, 1], [118, 0]]), M.zingue, { n: 6 }), revol(pro([[118, 0], [118, 4], [126, 4, 0.8], [126, 0]]), M.sombre, { n: 16 })); g.position.set(ux(u), 78 * E, s * 16 * E); g.scale.x = s; return g; };
  P("Valve d'équilibrage", blocHelice(), souder(groupe(nez(31.5, -1), ...(clos ? [nez(125.5, 1)] : []), semis([59, 78.5, 98].map((u) => [ux(u), 87 * E, 0]), [0, 1, 0], { d: 8 * E, L: 32 * E, genre: 'chc', rondelle: false }))));

  // Ce qui tourne avec l'arbre : la bride d'un bout, le couvercle vissé de l'autre ; chacun porte un guide, un joint, une rondelle de butée et un racleur
  const garni = (s, k = {}) => [[8.4, 9.9, 47.8, 52.5, M.teflon], [9.9, 15.6, 47.8, 52.9, M.joint], [19.4, 27.1, 50, 52.6, M.bronze], [0.3, 3.7, 53, 56.2, M.teflon], [-1.3, 0.3, 56.5, 63, M.joint]].map(([a, b, r0, r1, m]) => rondin(...(s > 0 ? [a, b] : [220 - b, 220 - a]), r0, r1, m, { ...k, n: 48, coupe: m }));
  const filet = (fond, tete) => Array.from({ length: 15 }, (_, i) => [203 + (19 * i) / 14, i % 2 ? tete : fond, 0]); // filetage du bout de l'arbre et du couvercle : mêmes abscisses, donc filet dans filet
  const fut = [[8, 52.4, 0], [8, 47.6, 0], [16, 47.6, 0], [16, 52.4, 0], [19, 52.4, 0], [19, 49.8, 0], [27.5, 49.8, 0], [27.5, 52.4, 0]];
  const ar = souder(groupe(tourner([[20, 0], [20, 17], [-13, 17], [-14, 18], [-14, 43], [-13.2, 44], [-13.2, 45], [-14, 46], [-14, 66, 2], [-1.3, 66], [-1.3, 52.4], ...fut, [31, 52.4], [31, 31, 1.5], [93.5, 31], [95.5, 27], [99, 27], [99, 0]], M.acier),
    torsade(ux(99), ux(181), DA(), H.pas2, null, 0, M.acier, [M.teflon, 6]), tourner([[181, 0], [181, 27], [202.5, 27, 0], ...filet(25.7, 27.2), [222.5, 25.5], [224, 24.5], [224, 0]], M.acier, { n: 44 }), rondin(33, 92, 30.9, 31.25, M.teflon, { a0: 168 * RAD, da: 7 * RAD }), ...garni(1), ...pastilles(2, 48 * E, ux(-14), -1, Math.PI / 2, 8 * E)));
  P('Arbre à bride', ar);
  const chapeau = (k) => souder(groupe(tourner([[181, 42.5], [181, 51.4], [182, 52.4], ...fut.map(([u, r, a]) => [220 - u, r, a]).reverse(), [221.3, 52.4], [221.3, 66], [228.5, 66, 2], [228.5, 25.9], ...(k ? [...filet(25.9, 27.4).reverse(), [202.5, 27.3, 0], [201.6, 27.3, 0], [201.6, 31, 0], [196.4, 31, 0], [196.4, 27.3, 0]] : []), [195, 27.3], [195, 42.5]], M.sombre, k), ...garni(-1, k),
    ...(k ? [rondin(196.6, 200, 27.1, 30.9, M.joint, { ...k, n: 40, coupe: M.joint }), rondin(200, 201.4, 27.1, 30.9, M.teflon, { ...k, n: 40, coupe: M.teflon })] : []), ...pastilles(4, 46 * E, ux(228.5), 1, Math.PI / 4, 8 * E, k && dansOC), ...pastilles(2, 27.2 * E, ux(228.5), 1, 0, 6 * E, k && dansOC)));
  const co = chapeau(), OC = [102, 180], dansOC = (a) => a > OC[0] * RAD && a < OC[1] * RAD + 0.01, coupeCo = clos ? null : retrancher(chapeau(ouvert(...OC)));
  P("Couvercle vissé sur l'arbre", co, ...(coupeCo ? [coupeCo] : []));
  let br = null;
  if (!place) { // bras de démonstration : une plaque serrée par les huit vis de la bride, et le tube qu'elle fait tourner
    br = souder(groupe(plaque(stade(60 * E, 34 * E, [150 * E, 0]), ux(-30), ux(-14.2), TOLE, [cercle(17 * E, 30), cercle(24 * E, 36, 150 * E)]), revol(pro([[-96, 20], [-96, 24], [-10, 24], [-10, 20]]), M.zingue, { n: 32 }).translateY(150 * E), couronneVis({ n: 8, r: 38 * E, x: ux(-30), sens: -1, a0: Math.PI / 8, d: 9.5 * E })));
    P(charge, br);
  }

  // Piston : un manchon à collet, denté dehors et dedans. Le même, ouvert d'un quart, sert à montrer la deuxième hélice.
  const h = H.tete, v = (c) => c.map(([u, r, a]) => [u + h, r, a]), OP = [57, 161];
  const collet = v([[0, 33], [0, 38], [3.5, 40], [3.5, 44], [0, 46], [0, 52.4, 1], [8, 52.4, 0], [8, 47.6, 0], [14.5, 47.6, 0], [14.5, 52.4, 0], [22.5, 52.4, 1], [22.5, 40, 2], [46, 40, 0], [46, 31.3, 0], [11, 31.3, 0], [11, 35.6, 0], [5, 35.6, 0], [5, 31.3, 0], [1.7, 31.3, 0]]);
  const joints = (k = {}) => [[8.3, 9.7, M.teflon], [9.7, 12.8, M.joint], [12.8, 14.2, M.teflon]].flatMap(([a, b, m]) => [rondin(h + a, h + b, 47.9, 52.6, m, { ...k, n: 48, coupe: m }), ...(k.da ? [rondin(h + 5.3 + (a - 8.3) * 0.85, h + 5.3 + (b - 8.3) * 0.85, 31.05, 35.4, m, { ...k, n: 48, coupe: m })] : [])]);
  const manchon = (teintes) => [torsade(ux(h + 46), ux(h + 67), DP(), H.pas1, cercle(31.3 * E, 52), 0, M.sombre, teintes), torsade(ux(h + 67), ux(h + 102), DP(), H.pas1, DA(0.15), H.pas2, M.sombre, teintes)];
  const entier = souder(groupe(tourner(collet, M.sombre), ...manchon([TOLE, 6]), ...joints())), pi = groupe(entier); let coupe = null;
  if (!clos) {
    const fendu = tailler(['actionneur hélice : manchon ouvert'], () => soustraire(souder(groupe(...manchon())).children[0], quartier(...OP, -1, 1, 1)));
    coupe = souder(groupe(tourner(collet, M.sombre, ouvert(...OP)), ...joints(ouvert(...OP)))); pi.add(coupe, fendu); coupe = [coupe, fendu].map(retrancher);
  }
  P('Piston denté', ...dedans(pi));

  // Huile : de chaque côté du collet, puis autour des dents, et par les deux trous du bloc
  const k = { ...oH, n: 60, brut: true }, A = volume(31.3 * E, 52.4 * E, M.huile, k), B = volume(40.2 * E, 52.4 * E, M.huile, k), C = volume(31.4 * E, 36.9 * E, M.huile, k), D = coupeCo ? volume(27.5 * E, 42.3 * E, M.huile, k) : null, [vA, vB] = clos ? [groupe(), groupe()] : orifices.map((u) => veine(ux(u), 52.5 * E, 78 * E, 2.9 * E));
  P('Huile du côté de la bride', ...dedans(...pleins(A, vA))); P('Huile du côté du couvercle', ...dedans(...pleins(B, C, ...(D ? [D] : []), vB)));
  const filets = []; let cB = null;
  if (!place) { // boyaux de démonstration, montés derrière le bloc
    const K = orifices.map((u) => coude([ux(u), 78 * E, -41 * E], 6 * E)), L = K.map(([, [x, y, z]], i) => [[x, y + 3 * E, z], [x, y + 26 * E, z], [x + (i ? 9 : 3) * E, y + 50 * E, z - 6 * E], [x + (i ? 30 : 18) * E, y + 72 * E, z - 20 * E]]);
    cB = P('Boyaux de démonstration', horsTaille(groupe(souder(groupe(...K.flatMap(([q]) => q), ...L.map((l) => boyau(l, 7.5 * E, 18)))))));
    if (huileSuivie() && !clos) for (const l of L) { const f = filetMobile({ a: l }, M.huile, 4.6 * E); filets.push(f); cB.add(f); }
  }

  T((t) => {
    const scene = Math.floor(Math.min(t, 2999) / 1000), coupee = scene === 1, s = scene ? t - 1000 * scene : phase(t, 14) * 14; let x, av, re; // 0 : la course entière ; 1 : piston ouvert ; 2 : couvercle ouvert
    if (scene) { const p = phase(s, 7); x = 0.5 - (coupee ? 0.18 : 0.06) * Math.cos(p * TAU); av = p < 0.5; re = !av; } // un petit va-et-vient : la coupe reste face à l'œil
    else { x = part(s, 0.6, 5.6) - part(s, 7.4, 12.4); av = s > 0.6 && s < 5.6; re = s > 7.4 && s < 12.4; }
    const q = x * H.course * E, tp = (TAU * q) / H.pas1, ta = tp - (TAU * q) / H.pas2, a = av ? M.pression : re ? M.retour : M.huile, b = av ? M.retour : re ? M.pression : M.huile, bout = ux(h + 102) + q;
    pi.position.x = q; pi.rotation.x = tp; ar.rotation.x = co.rotation.x = ta; if (br) br.rotation.x = ta + 156 * RAD;
    if (coupeCo) { co.visible = scene !== 2; coupeCo.visible = scene === 2; coupeCo.rotation.x = ta; }
    if (coupe) { entier.visible = !coupee; for (const c of coupe) c.visible = coupee; }
    A.regler(ux(31.1), ux(h) + q, a); B.regler(ux(h + 22.6) + q, ux(119), b); C.regler(Math.min(bout, ux(180.7)), ux(180.8), b); if (D) { D.visible = scene === 2; D.regler(ux(181), ux(194.8), b); } teinter(vA, a); teinter(vB, b);
    filets.forEach((f, i) => { f.avancer((i ? 1 : -1) * x * 9); teinter(f, i ? b : a); });
  });
}

/* ---------- Deux crémaillères ---------- */
// Cotes en millimètres, relevées sur les coupes A-A et B-B de P172 et P174. L'échelle vient des chiffres de P174 : 25 000 pi·lb à 2 800 psi et 1 tr/min pour
// 2,9 gal/min donnent 108 po³ par radian, soit un alésage de 5 po et un pignon de 22 dents (4 dents par pouce de diamètre), celui que la coupe A-A montre.
// La même coupe laisse aux pistons 247 mm de chaque côté du milieu ; un tour complet, celui de la fiche Sandvik, en demande 219.
// X : le long des crémaillères ; Y : de l'une à l'autre ; Z : l'arbre, la bride de sortie derrière (-Z) et le fond fermé devant (+Z).
const C = 0.0016, mm = (v) => v * C, K = { ya: 88.9, rp: 69.85, mo: 6.35, z: 22 }, XS = [-63.5, 0, 63.5];
// court : ce qu'on retire à chaque tube ; creux : rang du dernier creux de la crémaillère ; course : de chaque côté du milieu ; coudes : leur hauteur sur chaque fond.
// La Cubex 5200 (F08, repère 15) a la même boîte, des tubes plus courts, deux tourillons, et aucune valve d'équilibrage sur son schéma (F19, repère 23) : proportions du dessin, dedans supposé.
const FORMATS = { du311: { court: 0, creux: 14, course: 219.4, coudes: [96, 137], valves: true }, cubex: { court: 200, creux: 9, course: 109.7, coudes: [118.5], valves: false } };
const rond = (c, m, o = {}, r = 1.2) => revol(arrondir(c.map(([x, y, a]) => [mm(x), mm(y), mm(a ?? r)]), 0, 2), m, { n: 60, ...o });
const surZ = (...o) => { const g = groupe(...o); g.rotation.y = -Math.PI / 2; return g; }; // pièce d'axe X couchée sur l'arbre : son +X va vers l'œil
const debout = (...o) => { const g = groupe(...o); g.rotation.z = Math.PI / 2; return g; }; // pièce d'axe X redressée : son +X va vers le haut
let tete12 = null;
/** Vis de 5/8 po à tête à douze pans, avec leur rondelle (P174, repères 40 et 41 : soixante-seize en tout). L : [[x, y, z, tour], ...] ; s : têtes vers +X (1) ou -X (-1). */
const vis12 = (L, s = 1) => {
  const d = mm(15.9); tete12 ||= souder(groupe(revol([[0, d], [0.17 * d, d], [0.17 * d, 0.76 * d], [0.4 * d, 0.76 * d], [0.47 * d, 0.6 * d]], M.zingue, { n: 14 }), torsade(0.42 * d, 1.15 * d, Array.from({ length: 24 }, (_, i) => polaire(d * (i % 2 ? 0.52 : 0.6), (i * TAU) / 24)), 0, null, 0, M.zingue))).children[0].geometry;
  return souder(groupe(...L.map(([x, y, z, tour = 0]) => { const b = maille(tete12, M.zingue); b.position.set(x, y, z); b.rotation.x = tour; b.scale.x = s; return b; })));
};
const OX = ouvert(-180, 0), OZ = ouvert(0, 180); // moitié enlevée : du côté +X pour une pièce de l'arbre (coupe B-B), du côté de l'œil pour une pièce d'axe X (coupe A-A)
/** Maille à partir de listes de points et de normales (en mm) et de triangles. */
const toile = (P, N, I, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.map(mm), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); return maille(g, m); };
/** Peinture lisse : le grain de fonte de la matière grise, quatre fois plus serré, ne fait plus de carrés sur une plaque usinée vue de près. Après souder seulement. */
const lisse = (o) => { o.traverse((c) => { if (c.isMesh && c.material === M.gris) { c.geometry.scale(4, 4, 4); c.scale.multiplyScalar(0.25); } }); return o; };
/** Paroi brillante d'un tube, visible du dedans seulement : vu de dos, le tube en verre laisse voir son piston. */
const alesage = (x0, x1, r, o) => { const n = o.da ? 30 : 60, P = [], N = [], I = []; for (let i = 0; i <= n; i++) { const [y, z] = polaire(1, (o.a0 || 0) + ((o.da || TAU) * i) / n); for (const x of [x0, x1]) { P.push(x, y * r, z * r); N.push(0, -y, -z); } if (i < n) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); } return toile(P, N, I, M.usine); };
/** La même pièce aux quatre coins, en miroir, soudée en une seule. */
const aux4 = (f) => souder(groupe(...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => { const g = f(); g.scale.set(a, b, 1); return g; })));
/** La même pièce répétée k fois et mobile : un seul dessin. */
const serie = (o, k) => { const q = souder(groupe(o)).children[0]; return exemplaires(q.geometry, q.material, k); };
/** Foret d'axe 'y' ou 'z' tourné d'un demi-pan : aucune de ses arêtes ne tombe dans le plan x = 0. */
const foretX = (axe, a, b, r, x = 0, n = 66) => { const o = foret(axe, mm(a), mm(b), mm(r), 0, 0, M.usine, n); o.rotation[axe] = TAU / (2 * n); o.position.x = mm(x); return o; };
const devant = () => pave(mm(-790), mm(790), mm(-215), mm(215), 0, mm(260), M.coupe);

/** Boîtier : un cube percé de deux tunnels pour les crémaillères et d'un grand alésage pour l'arbre et ses roulements. ou : '' (fermé), 'z' (coupe A-A) ou 'x' (coupe B-B) ; vis : trous des vis de réglage et leur rond de métal nu. */
const boitier = (ou, vis) => tailler(['crémaillères : boîtier', ou, vis], () => {
  const centrage = (a, b) => { const o = foretX('y', a, b, 25.5, 110, 40); o.position.z = mm(-109); return o; }; // gros trou près d'un coin de chaque face de fixation
  const X = (a, b, r, s) => foret('x', mm(a), mm(b), mm(r), s * mm(K.ya), 0, M.usine, 66), cube = bloc(mm(-178), mm(178), mm(-171), mm(171), mm(-152), mm(152), mm(5), M.gris, mm(2));
  return soustraire(vis ? unir(cube, foretX('y', 160, 177, 105), foretX('y', -177, -160, 105)) : cube, ...[1, -1].flatMap((s) => [X(-180, 180, 63.5, s), X(143, 180, 73.2, s), X(-180, -143, 73.2, s)]), foretX('z', -153, 153, 127),
    ...(vis ? [...XS.map((x) => foretX('y', -180, 180, 9.7, x, 30)), centrage(150, 180), centrage(-180, -150)] : []), ...(ou === 'z' ? [devant()] : ou ? [pave(0, mm(260), mm(-215), mm(215), mm(-190), mm(190), M.coupe)] : []));
});
/**
 * Fond d'un tube et son petit passage vers lui, avec l'alésage et l'encoche de la valve d'équilibrage (valve).
 * Sans valve, c'est celui de la Cubex : un seul bloc ferme les deux tubes d'un bout, comme sur F08, et chaque passage tourne vers son coude, derrière.
 */
const fond = (ou, valve) => tailler(['crémaillères : fond', ou, valve], () => soustraire(bloc(mm(719.6), mm(769), mm(valve ? 0.6 : -177), mm(177), mm(-102), mm(102), mm(5), M.gris, mm(1.5)),
  ...(valve ? [1] : [1, -1]).flatMap((s) => [foret('x', mm(715), mm(729), mm(73.2), s * mm(K.ya), 0, M.usine, 66), foret('x', mm(715), mm(749), mm(3.4), s * mm(118.5), 0, M.usine, 30), ...(valve ? [] : [foret('z', mm(-104), mm(3), mm(4.4), mm(749), s * mm(118.5), M.usine, 18)])]),
  ...(valve ? [foret('y', mm(88), mm(180), mm(12), mm(749), 0, M.usine, 30), pave(mm(731), mm(780), mm(154), mm(190), mm(-18), mm(18), M.gris)] : []), ...(ou ? [devant()] : [])));
/** Bride carrée, percée au diamètre du tube ; double : une seule pièce pour les deux tubes d'un bout. */
const bride = (ou, double = false) => tailler(['crémaillères : bride', ou, double], () => soustraire(bloc(mm(178.7), mm(216), mm(double ? -177 : 0.6), mm(177), mm(-102), mm(102), mm(5), M.gris, mm(1.5)), ...(double ? [1, -1] : [1]).map((s) => foret('x', mm(170), mm(230), mm(73.3), s * mm(K.ya), 0, M.usine, 66)), ...(ou ? [devant()] : [])));

const RB = 62, large = (y) => Math.sqrt(RB * RB - y * y); // barre ronde : demi-largeur à la hauteur y au-dessus de son axe
/** Crémaillère : une barre ronde de -l à +l, aplatie dans le dos (37,9 mm de son axe) et dentée de l'autre côté, du creux -n au creux +n ; le rond de la barre arrête chaque dent. */
function barreDentee(l, n) {
  const p = Math.PI * K.mo, t = Math.tan(20 * RAD), a = p / 4 + K.mo * t + 0.12, b = p / 4 - 7.35 * t + 0.12, bas = -25.4, creux = -11.7, dos = 37.9, L = [[-l, bas]], P = [], N = [], I = [];
  for (let k = -n; k <= n; k++) { const m = [(a + b) / 2, (bas + creux) / 2]; L.push([k * p - a, bas], [k * p - m[0], m[1]], [k * p - b, creux], [k * p + b, creux], [k * p + m[0], m[1]], [k * p + a, bas]); } L.push([l, bas]);
  const face = (Q, normale) => { // polygone convexe, tourné du côté de sa normale
    const v = P.length / 3, [u, w] = [1, 2].map((i) => Q[i].map((c, j) => c - Q[0][j])), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], n0 = normale(Q[0]), sens = c[0] * n0[0] + c[1] * n0[1] + c[2] * n0[2] > 0;
    for (const q of Q) { P.push(...q); N.push(...normale(q)); } for (let i = 1; i < Q.length - 1; i++) I.push(v, ...(sens ? [v + i, v + i + 1] : [v + i + 1, v + i]));
  };
  const rondeur = ([, y, z]) => [0, y / RB, z / RB], sous = creux + 0.5; // les joues des dents montent un peu sous la première bande du rond : aucune fente, et aucun triangle plus fin qu'un pixel
  L.slice(1).forEach(([x1, y1], i) => {
    const [x0, y0] = L[i], d = Math.hypot(x1 - x0, y1 - y0), plat = [(y1 - y0) / d, -(x1 - x0) / d, 0], e = y0 === y1 ? 0.04 : 0; face([[x0, y0, -large(y0) - e], [x1, y1, -large(y1) - e], [x1, y1, large(y1) + e], [x0, y0, large(y0) + e]], () => plat);
    if (y0 < creux || y1 < creux) for (const s of [-1, 1]) face([[x0, y0, s * large(y0)], [x1, y1, s * large(y1)], ...[[x1, y1], [x0, y0]].filter(([, y]) => y < creux).map(([x]) => [x, sous, s * (large(sous) - 0.03)])], rondeur);
  });
  const Y = Array.from({ length: 11 }, (_, i) => creux + ((dos - creux) * i) / 10); for (const s of [-1, 1]) for (let i = 0; i < 10; i++) face([[-l, 1], [-l, 0], [l, 0], [l, 1]].map(([x, j]) => [x, Y[i + j], s * large(Y[i + j])]), rondeur);
  face([[-l, dos, -large(dos)], [l, dos, -large(dos)], [l, dos, large(dos)], [-l, dos, large(dos)]], () => [0, 1, 0]);
  for (const s of [-1, 1]) face([bas, ...Y].map((y) => [s * l, y, large(y)]).concat([...Y].reverse().concat(bas).map((y) => [s * l, y, -large(y)])), () => [s, 0, 0]);
  return toile(P, N, I, M.acier).geometry;
}
/** Tronçons d'huile de deux boyaux qui vont ensemble, en un seul dessin. */
function filetPaire(trajets, m, r) {
  const L = trajets.map((a) => filetMobile({ a }, m, r)), o = exemplaires(L[0].geometry, m, L[0].count + L[1].count), v = new THREE.Matrix4(); o.castShadow = false; o.userData.flux = true;
  o.avancer = (n) => { let k = 0; for (const f of L) { f.avancer(n); for (let i = 0; i < f.count; i++) { f.getMatrixAt(i, v); o.setMatrixAt(k++, v); } } o.instanceMatrix.needsUpdate = true; }; o.avancer(0); return o;
}
/** Coude de 3/8 po vissé au dos d'un fond, à la hauteur y, le nez vers le milieu de l'actionneur (P174, repère 35 : deux par fond). */
function petitCoude(x, y) {
  const c = new THREE.CatmullRomCurve3([[0, 0], [0, -17], [-3, -23], [-10, -25], [-24, -25]].map(([a, b]) => new THREE.Vector3(mm(a), 0, mm(b))), false, 'catmullrom', 0.3), tour = (r, l, n) => new THREE.CylinderGeometry(mm(r), mm(r), mm(l), n);
  const g = groupe(maille(new THREE.TubeGeometry(c, 9, mm(6.5), 9), M.zingue), maille(tour(10.5, 9, 6).rotateX(Math.PI / 2).translate(0, 0, mm(-4.5)), M.zingue), maille(tour(7.6, 13, 10).rotateZ(Math.PI / 2).translate(mm(-26), 0, mm(-25)), M.zingue)); g.position.set(mm(x), mm(y), mm(-102)); return g;
}

function cremaillere({ P, T }, { charge = 'Support du mât', place = false, modele = 'du311' }) {
  const F = FORMATS[modele], clos = estFerme(), G = groupe, scenes = [[], []], dans = (k, o) => { if (!clos) scenes[k].push(o); return o; }; // pièces de la coupe A-A seulement (0), de la coupe B-B seulement (1)
  const peindre = (o) => { if (modele === 'cubex') o.traverse((c) => { if (c.isMesh && c.material === M.gris) c.material = M.rouge; }); return o; }; // rouge sur la feuille F08 ; la DU311 n'est dessinée qu'au trait
  const yA = mm(K.ya), ox = clos ? {} : { a0: OX.a0, da: OX.da }, oz = clos ? {} : { a0: OZ.a0, da: OZ.da }, mur = 719.5 - F.court, butee = mur + 9.4, xv = 749 - F.court, xp = 434.7 - F.court / 2; // face du fond, bout du tube dans son lamage, milieu du fond, milieu d'un piston à mi-course
  const recule = (o) => { o.position.x = mm(-F.court); return G(o); }, surValve = (...o) => { const g = debout(...o); g.position.x = mm(xv); return G(g); }; // pièce d'un fond ; pièce d'axe X redressée au milieu d'un fond

  // Ce qui ne bouge pas : boîtier, fond fermé, tubes pris entre deux brides et leurs fonds
  const graisseur = () => { const g = rond([[170, 6.2], [175.5, 6.2], [176.5, 4.2], [180.5, 4.2], [182, 2.6], [183.5, 3.3], [186, 2.4], [186.6, 0]], M.zingue, { n: 8 }, 0); g.position.set(0, mm(96), mm(12)); return g; };
  const fermeDevant = () => souder(surZ(peindre(rond([[146.5, 0], [146.5, 126, 0], [152.6, 126, 0], [152.6, 170], [170, 170, 2.5], [170, 0]], M.gris, ox)), vis12(Array.from({ length: clos ? 12 : 6 }, (_, i) => RAD * (15 + 30 * i)).map((a) => [mm(170), ...polaire(mm(152), a), a])),
    rond([[170.1, 0], [170.1, 3.2], [171.3, 3.2], [171.3, 6.6], [170, 7]], M.zingue, { n: 12 }, 0), ...(F.valves ? [graisseur()] : []))); // bouchon au centre, et un des graisseurs de P174 (repère 3)
  const bouche = (s) => { const b = bague(mm(-177), mm(-175), 0, mm(63.4), M.usine, { n: 40 }); b.position.y = s * yA; return b; }; // le fond du tunnel, derrière la coupe B-B
  const pastille = (x, y, z) => { const d = maille(new THREE.CylinderGeometry(mm(8.5), mm(8.5), mm(0.8), 16), M.joint); d.position.set(mm(x), mm(y), mm(z)); return d; }; // trou taraudé
  const trous = () => souder(G(...[[134, 44], [57, 133]].flatMap(([x, z]) => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-171, 171].map((y) => pastille(a * x, y, b * z))))))); // ils fixent le boîtier au chariot de la DU311
  P('Corps : boîtier', ...(clos ? [peindre(boitier('', F.valves)), fermeDevant(), ...(F.valves ? [trous()] : [])] : [dans(0, peindre(boitier('z', F.valves))), dans(1, souder(G(peindre(boitier('x', F.valves)), bouche(1), bouche(-1))))]));
  if (!clos) P('Fond fermé', dans(1, retrancher(fermeDevant())));
  const tetes = (x, s) => vis12([[-72, 57.5], [-27.7, 89], [27.7, 89], [72, 57.5]].flatMap(([y, z]) => (clos ? [z, -z] : [-z]).map((z) => [mm(x), yA + mm(y), mm(z)])), s); // huit par bride
  const clef = (a, b) => bague(mm(a), mm(b), mm(69), mm(78), M.zingue, { ...(clos ? {} : { a0: Math.PI - 0.008, da: Math.PI + 0.016 }), n: 48, coupe: M.zingue }); // clavette fendue qui retient la bride sur le tube
  const tube = () => { const g = G(rond([[143.1, 63.6], [143.1, 72.8], [butee - 0.1, 72.8], [butee - 0.1, 63.6]], M.gris, oz, 0), alesage(142.9, butee, 63.45, oz), clef(179, 188.6), clef(mur - 10.1, mur - 0.5)); g.position.y = yA; return G(g); };
  const duFond = () => { const g = bride(!clos, !F.valves); g.scale.x = -1; g.position.x = mm(mur + 177.9); return G(g); }, bout = () => [duFond(), recule(fond(!clos, F.valves))];
  const coin = aux4(() => G(tube(), bride(!clos), ...(F.valves ? bout() : []), tetes(216, 1), tetes(mur - 38.5, -1), ...F.coudes.map((y) => petitCoude(xv, y)))), blocs = F.valves ? [] : [1, -1].map((s) => { const g = G(...bout()); g.scale.x = s; return g; });
  P('Corps : quatre tubes et leurs fonds', dans(0, peindre(lisse(blocs.length ? souder(G(coin, ...blocs)) : coin))));
  if (!F.valves) for (const s of [1, -1]) { const g = debout(rond([[171, 0], [171, 50, 0], [404, 50, 3], [404, 0]], M.acier, { n: 44 })); g.scale.x = s; P(s > 0 ? 'Autre tourillon' : 'Tourillon', G(g)); }

  // Valve d'équilibrage de chaque fond : sa douille sciée, son clapet, qui se lève quand l'huile passe, et le ressort qui le referme
  let clapet = null, rappel = null;
  if (F.valves) {
    const douille = () => surValve(rond([[100, 4], [100, 11.6], [112.6, 11.6], [112.6, 6.6], [108.2, 6.6], [108.2, 4]], M.zingue, { ...oz, n: 24 }, 0), rond([[124.4, 6.6], [124.4, 11.6], [153.9, 11.6], [153.9, 0], [150, 0], [150, 6.6]], M.zingue, { ...oz, n: 24 }, 0),
      rond([[154.1, 0], [154.1, 15.2], [155.2, 16.4], [187, 16.4], [188.4, 15.2], [188.4, 10.8], [204.4, 10.8], [205.4, 9.8], [205.4, 0]], M.zingue, { n: 6 }, 0));
    P("Valve d'équilibrage, en haut à droite", dans(0, souder(G(douille())))); P("Les trois autres valves d'équilibrage", dans(0, souder(G(...[[-1, 1], [1, -1], [-1, -1]].map(([u, v]) => { const g = douille(); g.scale.set(u, v, 1); return g; })))));
    if (!clos) {
      const spires = Array.from({ length: 49 }, (_, i) => new THREE.Vector3(mm(128 + (21 * i) / 48), ...polaire(mm(4.9), (i / 8) * TAU)));
      clapet = serie(debout(rond([[105.5, 0], [105.5, 2.2], [108.2, 4], [110.6, 6.2], [127, 6.2], [127, 0]], M.laiton, { n: 18 }, 0)), 4); rappel = serie(debout(maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spires), 60, mm(0.95), 5), M.ressort)), 4);
      P('Clapets des valves et leurs ressorts', dans(0, clapet), dans(0, rappel));
    }
  }

  // Réglettes et vis de réglage : leur moitié droite disparaît avec la coupe B-B
  const arc = Array.from({ length: 9 }, (_, i) => polaire(61, (-37 + (74 * i) / 8) * RAD)), dos = exemplaires(plaque([[37.9, -36.7], ...arc, [37.9, 36.7]].map(([y, z]) => [mm(K.ya + y), mm(z)]), mm(-41), mm(41), M.bronze).geometry, M.bronze, 4);
  const reglage = F.valves ? serie(debout(rond([[140, 0], [140, 6], [147, 6], [148.5, 9.3], [200, 9.3], [200, 6.4], [208, 6.4], [208, 0]], M.zingue, { n: 16 }, 0), ecrou(mm(181), mm(195), mm(9.3), M.zingue, mm(16.5)), bague(mm(177.2), mm(181), mm(9.3), mm(15), M.zingue, { n: 20 })), 6) : null;
  const deuxCotes = (o, l) => { l.forEach((x, i) => [0, Math.PI].forEach((r, j) => o.placer(2 * i + j, mm(x), 0, 0, r))); o.fini(); }; deuxCotes(dos, [-41, 41]); P('Réglettes de bronze', ...dedans(dos)); if (reglage) { deuxCotes(reglage, XS); P('Vis de réglage', reglage); }

  // Crémaillères et pistons : celle du haut va vers +X quand celle du bas va vers -X
  const bord = (s) => Array.from({ length: 9 }, (_, i) => { const y = -11.7 + (49.6 * i) / 8; return [mm(y), mm(s * large(y))]; }), barres = dans(0, exemplaires(barreDentee(xp - 38.7, F.creux), M.acier, 2)), sciees = clos ? null : dans(1, exemplaires(plaque([...bord(1), ...bord(-1).reverse()], mm(-165), 0, M.coupe).geometry, M.coupe, 2));
  P('Crémaillères', ...dedans(barres, ...(sciees ? [sciees] : [])));
  const corps = rond([[-38.2, 0], [-38.2, 62.8], [-35.5, 62.8, 0], [-35.5, 60.4, 0], [-15.5, 60.4, 0], [-15.5, 62.8, 0], [-8, 62.8, 0], [-8, 56.5, 0], [8, 56.5, 0], [8, 62.8, 0], [15.5, 62.8, 0], [15.5, 60.4, 0], [35.5, 60.4, 0], [35.5, 62.8, 0], [38.2, 62.8], [38.2, 0]], M.sombre, { n: 48 }), anneau = (a, b, m) => bague(mm(a), mm(b), mm(58), mm(63.2), m, { n: 48 });
  const pistons = [corps, G(anneau(-35.2, -15.8, M.teflon), anneau(15.8, 35.2, M.teflon)), anneau(-7.7, 7.7, M.joint)].map((o) => dans(0, serie(o, 4))); P('Pistons', ...dedans(...pistons));

  // Pignon taillé dans l'arbre, roulements coniques, bride de sortie
  const D = denture(K.z, mm(K.mo)), nd = D.length / K.z, dent = D.slice(0, nd), cy = dent.reduce((v, [y]) => v + y, 0) / nd, [cone, , roule] = conique(mm(-150), mm(-69), mm(63.5), mm(126.6), {}, 1).children, [rlx, ...cages] = roule.children, n = rlx.count;
  const entretoise = (s) => bague(...[57.5, 68.8].map((x) => mm(s * x)).sort((a, b) => a - b), mm(62), mm(88), M.rectifie, { n: 48 }), face = (o) => { o.rotation.y = Math.PI; return o; }; // face : du roulement de derrière à celui de devant
  const arbre = G(souder(G(plaque(D, mm(-57), mm(57), M.acier), plaque(dent.map(([y, z]) => [cy + (y - cy) * 1.05, z * 1.06]), mm(-57.5), mm(57.5), TOLE), rond([[-57, 0], [-57, 63], [-174, 63], [-350, 52.5], [-350, 0]], M.acier, {}, 0), entretoise(-1), cone.clone())));
  if (!clos) arbre.add(dans(0, bague(mm(57.1), mm(57.9), 0, mm(61.5), M.coupe, { n: 60 })), dans(1, souder(G(rond([[57, 0], [57, 63], [151, 63, 2], [151, 0]], M.rectifie, { n: 48 }), entretoise(1), face(cone.clone())))));
  P("Pignon taillé dans l'arbre", ...dedans(surZ(arbre)));
  const rouleaux = exemplaires(rlx.geometry, M.chrome, 2 * n), demi = new THREE.Matrix4().makeRotationY(Math.PI), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { m4.makeRotationX((i * TAU) / n); rouleaux.setMatrixAt(i, m4); m4.premultiply(demi); rouleaux.setMatrixAt(n + i, m4); } rouleaux.fini();
  for (const c of cages) c.userData.vif = false; const cage = souder(G(...cages)), tourne = G(rouleaux, cage, ...(clos ? [] : [dans(1, face(cage.clone()))]));
  const cuvette = (o) => rond([[-150, 126.6], [-150, 99], [-80.3, 109.2], [-80.3, 126.6]], M.rectifie, { ...o, coupe: M.rectifie }, 0);
  P('Roulements coniques', ...dedans(surZ(tourne, dans(0, cuvette({})))), ...(clos ? [] : [dans(1, souder(surZ(cuvette(ox), face(cuvette({ a0: Math.PI, da: Math.PI })))))]));
  const bouts = (a0, da) => Array.from({ length: 12 }, (_, i) => RAD * (15 + 30 * i)).filter((a) => a > a0 && a < a0 + da).map((a) => { const g = bague(mm(-383), mm(-355), 0, mm(9.5), M.zingue, { n: 10 }); g.position.set(0, ...polaire(mm(152), a)); return g; });
  const moyeu = (o) => [rond([[-181, 63, 0], [-181, 101], [-266, 101, 0], [-266, 112, 0], [-280, 112, 0], [-280, 101, 0], [-318, 101, 0], [-323, 108, 0], [-323, 176], [-354, 176], [-354, 52.8, 0]], M.sombre, o), couronneVis({ n: 12, r: mm(152), x: mm(-323), a0: RAD * 15, d: mm(19), rondelle: false, o: clos ? null : o }), ...bouts(o.a0 || 0, o.da || TAU)];
  const sortie = G(retrancher(souder(G(...moyeu(ox), rond([[-354.5, 0], [-354.5, 77], [-369, 77], [-369, 0]], M.sombre, { n: 48 }), couronneVis({ n: 3, r: mm(38), x: mm(-369), sens: -1, d: mm(25.4), genre: 'chc', rondelle: false }), maille(new THREE.BoxGeometry(mm(133), mm(31.7), mm(31.7)).translate(mm(-256), mm(66), 0), M.laiton)))));
  if (!clos) sortie.add(dans(0, souder(G(...moyeu({ a0: Math.PI, da: Math.PI, coupe: M.sombre }))))); P('Bride de sortie et sa clavette', surZ(sortie));
  const couvercle = (o) => souder(surZ(peindre(G(rond([[-152.6, 170], [-152.6, 126, 0], [-146.5, 126, 0], [-146.5, 104, 0], [-169, 104, 0], [-169, 170]], M.gris, o), rond([[-169.6, 170], [-169.6, 103.5, 0], [-262, 103.5, 0], [-262, 115, 0], [-284, 115, 0], [-284, 103.5, 0], [-296, 103.5], [-296, 176], [-257, 176], [-257, 130, 3], [-250, 126, 0], [-187, 126, 0], [-187, 170]], M.gris, o))),
    couronneVis({ n: 12, r: mm(152), x: mm(-187), sens: -1, a0: RAD * 15, d: mm(15.9), o: o.da ? OX : null }), ...(o.da ? [bague(mm(-166), mm(-153), mm(88), mm(103.8), M.joint, { ...o, n: 48, coupe: M.joint })] : [])));
  P('Couvercle ouvert et collier', ...(clos ? [couvercle({})] : [dans(0, couvercle({ n: 44 })), dans(1, couvercle(ox))]));
  let br = null; if (!place) { br = plaque(stade(mm(176), mm(75), [mm(430), 0]), mm(-380.5), mm(-354.6), TOLE, [cercle(mm(82), 36), cercle(mm(36), 24, mm(430))]); P(charge, surZ(br)); }

  // Huile : quatre tubes, deux par deux, chacun avec son fond ; les boyaux de démonstration arrivent derrière les fonds
  const oh = { a0: Math.PI, da: Math.PI, coupe: M.huile }, H = [[-1, 1, 'en haut à gauche'], [1, -1, 'en bas à droite'], [1, 1, 'en haut à droite'], [-1, -1, 'en bas à gauche']].map(([sx, sy, ou]) => { const v = volume(0, mm(63), M.huile, { ...oz, n: 48, brut: true }); v.position.y = sy * yA; P(`Huile ${ou}`, ...dedans(dans(0, G(...pleins(v))))); return [sx, sy, v]; });
  const passage = ([sx, sy]) => {
    const g = rond([[butee - 0.1, 0], [butee - 0.1, 3.3], [xv - 11, 3.3], [xv - 11, 0]], M.huile, { ...oh, n: 16 }, 0); g.position.y = mm(118.5);
    const k = G(g, F.valves ? surValve(rond([[88.5, 0], [88.5, 11.8], [99.6, 11.8], [99.6, 3.9], [108.4, 3.9], [108.4, 6.4], [113, 6.4], [113, 11.8], [124, 11.8], [124, 6.4], [126, 6.4], [126, 0]], M.huile, { ...oh, n: 20 }, 0))
      : G(maille(new THREE.BoxGeometry(mm(8), mm(6.6), mm(4)).translate(mm(xv - 7.5), mm(118.5), mm(-2)), M.huile), maille(new THREE.CylinderGeometry(mm(4.3), mm(4.3), mm(100), 18).rotateX(Math.PI / 2).translate(mm(xv), mm(118.5), mm(-50)), M.huile))); k.scale.set(sx, sy, 1); return k;
  };
  const paires = [[0, 1], [2, 3]], veines = paires.map((l) => (clos ? G() : souder(G(...l.map((i) => passage(H[i])))))); P('Huile dans les fonds', dans(0, G(...pleins(...veines))));
  const filets = [];
  if (!place) {
    const y0 = F.coudes[0], L = H.map(([sx, sy]) => [[xv - 29, y0, -127], [xv - 55, y0 + 1, -128], [xv - 85, y0 + 22, -131], [xv - 101, y0 + 69, -134], [xv - 105, 232, -136]].map(([x, y, z]) => [mm(sx * x), mm(sy * y), mm(z)])), cB = P('Boyaux de démonstration', dans(0, horsTaille(G(souder(G(...L.map((l) => boyau(l, mm(11), 16))))))));
    if (huileSuivie() && !clos) for (const l of paires) { const f = filetPaire(l.map((i) => L[i]), M.huile, mm(7)); filets.push(f); cB.children[0].add(f); }
  }

  const serre = new THREE.Vector3(1, 1, 1);
  T((t) => {
    const b = t >= 1000, s = b ? t - 1000 : phase(t, 14) * 14, k = b && scenes[1].length ? 1 : 0; let q, av, re; // coupe B-B : un petit va-et-vient ; sinon, la course entière
    if (b) { const p = phase(s, 7); q = -5.5 * Math.cos(p * TAU); av = p < 0.5; re = !av; } else { q = F.course * (2 * (part(s, 0.6, 5.6) - part(s, 7.4, 12.4)) - 1); av = s > 0.6 && s < 5.6; re = s > 7.4 && s < 12.4; }
    for (const o of scenes[k]) o.visible = true; for (const o of scenes[1 - k]) o.visible = false; rouleaux.count = k ? 2 * n : n; dos.count = k ? 2 : 4; if (reglage) reglage.count = k ? 4 : 6;
    const a = -q / K.rp, couleur = (i) => ((i ? re : av) ? M.pression : (i ? av : re) ? M.retour : M.huile);
    for (const o of [barres, sciees]) if (o) { o.placer(0, mm(q), yA, 0); o.placer(1, mm(-q), -yA, 0, Math.PI); o.fini(); }
    for (const o of pistons) { for (let i = 0; i < 4; i++) { const u = i < 2 ? 1 : -1; o.placer(i, mm((i % 2 ? xp : -xp) + u * q), u * yA, 0); } o.fini(); }
    arbre.rotation.x = sortie.rotation.x = a; tourne.rotation.x = a * 0.44; if (br) br.rotation.x = a;
    if (clapet) {
      const leve = mm(4) * Math.max(part(s, 0.45, 0.6) - part(s, 5.6, 5.75), part(s, 7.25, 7.4) - part(s, 12.4, 12.55)); serre.y = 1 - leve / mm(21);
      for (let i = 0; i < 4; i++) { const u = i < 2 ? 1 : -1, x = mm(i % 2 ? xv : -xv), r = i < 2 ? 0 : Math.PI; clapet.placer(i, x, u * leve, 0, r); rappel.placer(i, x, u * mm(149) * (1 - serre.y), 0, r, serre); } clapet.fini(); rappel.fini();
    }
    H.forEach(([sx, sy, v], i) => { const bout = mm(sx * (xp + 38.3) + sy * q), m = mm(sx * butee); v.regler(Math.min(bout, m), Math.max(bout, m), couleur(i >> 1)); }); veines.forEach((g, i) => teinter(g, couleur(i)));
    filets.forEach((f, i) => { f.avancer(((i ? 1 : -1) * q) / 45); teinter(f, couleur(i)); });
  });
}

/** Actionneur rotatif : 'helice' (piston hélicoïdal) ou 'cremaillere' (deux crémaillères sur un pignon ; modele : 'du311' ou 'cubex'). charge : nom de ce qu'il fait tourner. */
export function actionneur(api, options = {}) { return (options.type === 'cremaillere' ? cremaillere : helice)(api, options); }
actionneur.ecorche = true;
actionneur.hors = /^(Bras|Support du mât|Boyaux de démonstration)/;
actionneur.vue = (o) => (o?.type !== 'cremaillere' ? [0.42, 0.5, 1] : estFerme() ? [0.55, 0.6, 1] : [0.24, 0.3, 1]);
