// Tracé des boyaux et des câbles des Cubex 6200 (modèle de type et unité 2819).
//   node scripts/cordes-cubex6200.mjs cubex-mri-6200 | cubex6200-2819 [un nom de boyau…]
// Chaque boyau est une corde lourde et raide, encastrée dans ses deux raccords (raccords.js : même départ, même axe que le
// modèle), laissée tomber sur les pièces, le sol et les boyaux déjà posés, sans jamais plier sous son rayon mini. Les points
// obtenus vont dans src/models/<équipement>/boyaux-trajets.js, lus par boyaux.js : aucun calcul au chargement du site.
//
// Un boyau : { nom, r, a, b, via, mou, tenus, courbe, raide, court } ; a et b : orifices { p, d, vers, coude, adapt, genre }.
// Un faisceau : { nom, axe: true, r: rayon du faisceau, a: { p, d }, b: { p, d }, via } puis des boyaux { …, faisceau: [nom, i, n] }.
import * as THREE from 'three';
import { writeFileSync, readFileSync } from 'node:fs';
import { buildProcedural } from '../src/viewer/assembly.js';
import { bout } from '../src/models/cubex-mri-6200/boyaux.js';

const id = process.argv[2], seuls = process.argv.slice(3);
const fichier = new URL(`../src/models/${id}/boyaux-trajets.js`, import.meta.url);
const avant = seuls.length ? (await import(`${fichier.href}?avant`)).TRAJETS : [];
const texteAvant = readFileSync(fichier, 'utf8');
writeFileSync(fichier, 'export const TRAJETS = [];\n'); // les anciens boyaux ne gênent pas le nouveau tracé
process.on('uncaughtException', (e) => { writeFileSync(fichier, texteAvant); console.error(e); process.exit(1); });
const { default: M } = await import(`../src/models/${id}/index.js`);
const { default: LISTE, SANS } = await import(`./cordes-${id}.mjs`);
await M.preload();
const { root } = buildProcedural(M, 'P01');
root.updateMatrixWorld(true);
const BOYAUX = typeof LISTE === 'function' ? LISTE(root) : LISTE; // la 2819 lit ses orifices de mât sur le modèle monté

// Nuage de points des surfaces (1 cm), rangé en cases de 4 cm.
const CASE = 0.04, PAS = 0.01, cases = new Map();
const cle = (x, y, z) => Math.floor((x + 10) / CASE) * 1e6 + Math.floor((y + 1) / CASE) * 1e3 + Math.floor((z + 5) / CASE);
const ajoute = (x, y, z, r = 0) => { const k = cle(x, y, z); let l = cases.get(k); if (!l) cases.set(k, (l = [])); l.push(x, y, z, r); };
const vus = new Set();
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), im = new THREE.Matrix4(), mw = new THREE.Matrix4();
for (const piece of root.children) {
  if (SANS.includes(piece.userData.partRef)) continue;
  piece.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      mw.copy(o.matrixWorld);
      if (o.isInstancedMesh) { o.getMatrixAt(k, im); mw.multiply(im); }
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i).applyMatrix4(mw); b.fromBufferAttribute(p, i + 1).applyMatrix4(mw); c.fromBufferAttribute(p, i + 2).applyMatrix4(mw);
        const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / PAS));
        for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
          const s = u / n, t = v / n, w = 1 - s - t;
          const x = a.x * w + b.x * s + c.x * t, y = a.y * w + b.y * s + c.y * t, z = a.z * w + b.z * s + c.z * t;
          const q = Math.round((x + 1) * 125) * 4194304 + Math.round((y + 1) * 125) * 2048 + Math.round((z + 3) * 125);
          if (!vus.has(q)) { vus.add(q); ajoute(x, y, z); }
        }
      }
    }
  });
}

/** Sort le point q de toute surface à moins de r (et des boyaux déjà posés) ; rend l'enfoncement trouvé. */
function pousser(q, r, bouge = true) {
  let bx = 0, by = 0, bz = 0, max = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const l = cases.get(cle(q.x + i * CASE, q.y + j * CASE, q.z + k * CASE)); if (!l) continue;
    for (let s = 0; s < l.length; s += 4) {
      const dx = q.x - l[s], dy = q.y - l[s + 1], dz = q.z - l[s + 2], R = r + l[s + 3] + 0.0015, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < R * R) { const d = Math.sqrt(d2); if (d > 1e-6 && R - d > max) { max = R - d; bx = dx / d; by = dy / d; bz = dz / d; } }
    }
  }
  if (max && bouge) { const m = Math.min(max, 0.02); q.x += bx * m; q.y += by * m; q.z += bz * m; }
  return max;
}

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
/**
 * Corde encastrée aux deux bouts (d'après corde() de raccords.js ; ici les obstacles sont les vraies surfaces).
 * A, B : { p, d } ; via : passages du tracé de départ ; tenus : points fixes [x, y, z] (colliers).
 */
function corde(A, B, r, { via = [], tenus = [], mou = 1.03, tours = 320, raide = 0.4, courbe = 11, sol = 0, chute = 1, tete = 3.2, lisse = 900, marge = 0.003 } = {}) {
  const a0 = V(A.p), b0 = V(B.p), dA = V(A.d).normalize(), dB = V(B.d).normalize();
  const pts = [a0, a0.clone().addScaledVector(dA, tete * r), ...via.map(V), b0.clone().addScaledVector(dB, tete * r), b0];
  const cb = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const pas = Math.max(0.018, Math.min(0.045, r * 1.9)), L0 = cb.getLength(), n = Math.max(10, Math.min(170, Math.round((L0 * mou) / pas))), seg = (L0 * mou) / n;
  const p = cb.getSpacedPoints(n), q = p.map((v) => v.clone()), fixe = new Set([0, n]);
  const tenir = (i0, d, s) => { const k = Math.max(1, Math.min(3, Math.round((2.6 * r) / seg))); for (let j = 1; j <= k; j++) { p[i0 + s * j].copy(p[i0]).addScaledVector(d, seg * j); fixe.add(i0 + s * j); } };
  tenir(0, dA, 1); tenir(n, dB, -1);
  for (const k of tenus.map(V)) { let i = 0, m = 1e9; p.forEach((v, j) => { const e = v.distanceTo(k); if (e < m && !fixe.has(j)) { m = e; i = j; } }); p[i].copy(k); fixe.add(i); }
  p.forEach((v, i) => q[i].copy(v));
  const pasMax = Math.min(0.02, r * 0.45), bas = sol + r, v = new THREE.Vector3(), m = new THREE.Vector3(), g = 0.0016 * chute * Math.min(1, seg / 0.05 + 0.3);
  const large = Math.max(4, Math.min(Math.floor(n / 2), Math.round((20 * r) / seg))), pres = [];
  for (let i = 2; i <= n - 2; i++) if (!fixe.has(i) && [...fixe].some((k) => Math.abs(k - i) <= large)) pres.push(i);
  const poutre = (i, w) => { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(4).sub(p[i - 2]).sub(p[i + 2]).multiplyScalar(1 / 6); p[i].lerp(m, w); };
  const libre = (o) => { pousser(o, r + marge); if (o.y < bas) o.y = bas; };
  const tous = []; for (let i = 2; i <= n - 2; i++) if (!fixe.has(i)) tous.push(i);
  for (let t = 0; t < tours; t++) {
    // Seconde moitié : le poids cède à la raideur du boyau (une courbe franche ne reste pas au ras de la douille).
    const fin = t > tours * 0.5, gt = fin ? g * 0.12 : g;
    for (let i = 0; i <= n; i++) {
      if (fixe.has(i)) { q[i].copy(p[i]); continue; }
      v.copy(p[i]).sub(q[i]).multiplyScalar(fin ? 0.6 : 0.9); if (v.length() > pasMax) v.setLength(pasMax); q[i].copy(p[i]);
      p[i].add(v); p[i].y -= gt;
    }
    for (let it = 0; it < 5; it++) {
      for (let i = 0; i < n; i++) {
        v.copy(p[i + 1]).sub(p[i]);
        const l = v.length() || 1e-6, e = (l - seg) / l, f = fixe.has(i), h = fixe.has(i + 1);
        if (f && h) continue;
        const w = f || h ? 1 : 0.5;
        if (!f) p[i].addScaledVector(v, e * w);
        if (!h) p[i + 1].addScaledVector(v, -e * w);
      }
      for (let i = 1; i < n; i++) if (!fixe.has(i)) { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5).sub(p[i]); p[i].addScaledVector(m, raide); }
      for (const i of pres) poutre(i, 0.6);
      if (fin) for (const i of it % 2 ? tous : [...tous].reverse()) poutre(i, 0.9);
      for (const e of [2, 3, 5, 8, 12]) {
        const an = (e * seg) / (2 * courbe * r); if (an > 1.3 || e > n) continue;
        const c0 = 2 * courbe * r * Math.sin(an);
        for (let i = 0; i + e <= n; i++) {
          v.copy(p[i + e]).sub(p[i]); const l = v.length() || 1e-6; if (l >= c0) continue;
          const f = fixe.has(i), h = fixe.has(i + e); if (f && h) continue;
          const w = ((l - c0) / l) * (f || h ? 1 : 0.5);
          if (!f) p[i].addScaledVector(v, w);
          if (!h) p[i + e].addScaledVector(v, -w);
        }
      }
      for (let i = 0; i <= n; i++) if (!fixe.has(i)) libre(p[i]);
    }
  }
  // Derniers plis effacés, puis toute la corde lissée comme une lame de ressort encastrée à ses bouts (différences quatrièmes) :
  // le boyau quitte la douille dans l'axe et tourne peu à peu, sans rentrer dans une pièce ni dans le sol.
  for (let t = 0; t < 8; t++) for (let i = 1; i < n; i++) if (!fixe.has(i)) { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5); p[i].lerp(m, 0.5); libre(p[i]); }
  for (let t = 0; t < lisse; t++) for (const i of t % 2 ? tous : [...tous].reverse()) { poutre(i, 0.9); if (t % 4 === 0 || t > lisse - 12) libre(p[i]); }
  return p;
}
/** Raccord d'un boyau à son faisceau : les nœuds autour de la jonction j sont lissés, bouts exclus. */
function adoucir(p, j, r, large = 4, tours = 120, marge = 0.003) {
  const m = new THREE.Vector3(), l = []; for (let i = Math.max(4, j - large); i <= Math.min(p.length - 5, j + large); i++) l.push(i);
  for (let t = 0; t < tours; t++) for (const i of t % 2 ? l : [...l].reverse()) {
    m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(4).sub(p[i - 2]).sub(p[i + 2]).multiplyScalar(1 / 6); p[i].lerp(m, 0.9);
    if (t % 4 === 0 || t > tours - 12) { pousser(p[i], r + marge); if (p[i].y < r) p[i].y = r; }
  }
}
/** Boyau court et raide entre deux raccords presque en face : courbe d'Hermite, sans chute. */
function court(A, B, f = 1) {
  const a0 = V(A.p), b0 = V(B.p), L = a0.distanceTo(b0) * f, dA = V(A.d).normalize(), dB = V(B.d).normalize();
  const c = new THREE.CubicBezierCurve3(a0, a0.clone().addScaledVector(dA, L * 0.36), b0.clone().addScaledVector(dB, L * 0.36), b0);
  return c.getSpacedPoints(Math.max(8, Math.round(L / 0.03)));
}
/** Repères le long d'un axe (transport parallèle) : pour poser les boyaux d'un faisceau côte à côte. */
function axe(points, tours, phase = 0) {
  const cb = new THREE.CatmullRomCurve3(points, false, 'centripetal'); cb.arcLengthDivisions = 600;
  const L = cb.getLength(), N = Math.round(L / 0.01), fr = [], t0 = cb.getTangentAt(0);
  let u = new THREE.Vector3().crossVectors(t0, Math.abs(t0.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
  for (let i = 0; i <= N; i++) { const t = cb.getTangentAt(i / N); u = u.clone().addScaledVector(t, -u.dot(t)).normalize(); fr.push([cb.getPointAt(i / N), t, u, new THREE.Vector3().crossVectors(t, u), phase + (i / N) * L * tours * Math.PI * 2]); }
  return { fr, L, ordre: null };
}
const dansFaisceau = (f, i, n, r) => { // place du boyau i sur n dans la section
  if (n === 1) return [0, 0];
  const couronne = n > 6 ? n - 1 : n; if (n > 6 && i === 0) return [0, 0];
  const j = n > 6 ? i - 1 : i, R = (r * 1.02) / Math.sin(Math.PI / couronne), an = (j / couronne) * Math.PI * 2;
  return [Math.cos(an) * R, Math.sin(an) * R];
};

/** Rang, phase et torsade d'un faisceau qui croisent le moins ses boyaux aux deux bouts. */
function ranger(points, membres, d0, d1) {
  const n = membres.length, r = membres[0].r, bouts = membres.map((h) => [bout(h.a, r), bout(h.b, r)]);
  const permut = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => permut([...l.slice(0, i), ...l.slice(i + 1)]).map((q) => [x, ...q])));
  const ordres = n <= 6 ? permut([...Array(n).keys()]) : [[...Array(n).keys()]];
  const nu = axe(points, 0), { fr, L } = nu, I0 = Math.round((d0 / L) * (fr.length - 1)), I1 = fr.length - 1 - Math.round((d1 / L) * (fr.length - 1));
  // Place visée : là où le boyau, prolongé dans l'axe de sa douille, coupe la section du faisceau (à défaut, juste devant la douille).
  const plan = (i, q) => { const P = V(q.p), D = V(q.d).normalize(), T = fr[i][1], e = D.dot(T), t = V(fr[i][0]).sub(P).dot(T) / (e || 1e-6); const d = P.addScaledVector(D, Math.abs(e) > 0.25 && t > 0 && t < 1 ? t : 0.12).sub(fr[i][0]); return [d.dot(fr[i][2]), d.dot(fr[i][3])]; };
  const cible = [I0, I1].map((i, k) => { const l = bouts.map((b2) => plan(i, b2[k])), m = [0, 1].map((c2) => l.reduce((s, q) => s + q[c2], 0) / n); return l.map((q) => [q[0] - m[0], q[1] - m[1]]); });
  let best = null;
  for (let ph = 0; ph < 24; ph++) for (let tr = -6; tr <= 6; tr++) for (const o of ordres) {
    let c2 = Math.abs(tr) * 1e-6;
    [0, 1].forEach((k) => { const an = (ph / 24) * Math.PI * 2 + (k ? (tr / 12) * Math.PI * 2 : 0), co = Math.cos(an), si = Math.sin(an); o.forEach((place, m) => { const [x, y] = dansFaisceau(null, place, n, r); c2 += Math.hypot(x * co - y * si - cible[k][m][0], x * si + y * co - cible[k][m][1]) ** 2; }); });
    if (!best || c2 < best.c2) best = { c2, ph: (ph / 24) * Math.PI * 2, tours: tr / 12 / L, o };
  }
  return best;
}

const sortie = [], AXES = {};
const poserNuage = (p, r, q) => { // boyau posé : obstacle pour les suivants
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 3; k++) { a.lerpVectors(p[i], p[i + 1], k / 3); ajoute(a.x, a.y, a.z, r); }
  for (const e of q) if (e) { const P = V(e.orifice.p), D = V(e.p); for (let k = 0; k <= 6; k++) { a.lerpVectors(P, D, k / 6); ajoute(a.x, a.y, a.z, r * 1.25); } }
};
for (const h of BOYAUX) {
  const garde = seuls.length && !seuls.some((s) => h.nom.startsWith(s) || (h.faisceau && h.faisceau[0].startsWith(s)));
  if (garde) { const t = avant.find((q) => q.nom === h.nom); if (t) { sortie.push(t); const p = t.p.map(V); if (t.axe) { const mb = BOYAUX.filter((q) => q.faisceau?.[0] === h.nom), rg = ranger(p, mb, mb[0].faisceau[3] ?? 0.05, mb[0].faisceau[4] ?? 0.05); AXES[h.nom] = { ...axe(p, rg.tours, rg.ph), ordre: rg.o }; } else poserNuage(p, t.r, []); continue; } }
  const { nom, r } = h;
  if (h.axe) {
    const p = corde(h.a, h.b, r, h), mb = BOYAUX.filter((q) => q.faisceau?.[0] === nom), rg = ranger(p, mb, mb[0].faisceau[3] ?? 0.05, mb[0].faisceau[4] ?? 0.05);
    AXES[nom] = { ...axe(p, rg.tours, rg.ph), ordre: rg.o };
    sortie.push({ nom, r, axe: true, p: p.map((v) => v.toArray().map((x) => +x.toFixed(4))) });
    console.log(`${nom.padEnd(22)} axe de faisceau, L ${AXES[nom].L.toFixed(2)} m, y ${Math.min(...p.map((v) => v.y)).toFixed(2)} à ${Math.max(...p.map((v) => v.y)).toFixed(2)}`);
    continue;
  }
  const A = { ...bout(h.a, r), orifice: h.a }, Z = { ...bout(h.b, r), orifice: h.b };
  let p;
  if (h.faisceau) {
    const [f, i, n, d0 = 0.05, d1 = 0.05] = h.faisceau, { fr, L, ordre } = AXES[f], [ox, oy] = dansFaisceau(f, ordre ? ordre[i] : i, n, r);
    const pt = (q) => { const co = Math.cos(q[4]), si = Math.sin(q[4]); return q[0].clone().addScaledVector(q[2], ox * co - oy * si).addScaledVector(q[3], ox * si + oy * co); };
    const i0 = Math.round((d0 / L) * (fr.length - 1)), i1 = fr.length - 1 - Math.round((d1 / L) * (fr.length - 1));
    const mil = fr.slice(i0, i1 + 1).filter((_, k) => k % 3 === 0 || k === i1 - i0).map(pt);
    const [dA2, dB2] = h.direct || []; // bout de faisceau tout près du raccord : courbe simple, sans chute
    const p1 = dA2 ? court(A, { p: mil[0], d: mil[0].clone().sub(mil[1]) }) : corde(A, { p: mil[0], d: mil[0].clone().sub(mil[1]) }, r, { mou: 1.01, tours: 160, ...h, via: h.via || [] });
    const p2 = dB2 ? court({ p: mil.at(-1), d: mil.at(-1).clone().sub(mil.at(-2)) }, Z) : corde({ p: mil.at(-1), d: mil.at(-1).clone().sub(mil.at(-2)) }, Z, r, { mou: 1.01, tours: 160, ...h, via: h.via2 || [] });
    p = [...p1.slice(0, -1), ...mil.map((v) => v.clone()), ...p2.slice(1)];
    adoucir(p, p1.length - 1, r); adoucir(p, p1.length - 2 + mil.length, r);
  } else p = h.court ? court(A, Z, h.court === true ? 1 : h.court) : corde(A, Z, r, h);
  // Contrôle : rayon de courbure du boyau dessiné (en rayons de boyau) et enfoncement hors des raccords.
  const cb = new THREE.CatmullRomCurve3(p, false, 'centripetal'), L = cb.getLength(), N = Math.round(L / 0.012), s = cb.getSpacedPoints(N);
  let courb = Infinity, ou = null, touche = 0, ouT = null;
  for (let i = 2; i < N - 1; i++) {
    const u = s[i].clone().sub(s[i - 2]), w = s[Math.min(N, i + 2)].clone().sub(s[i]), an = u.angleTo(w); if (an > 1e-4) { const R = (u.length() + w.length()) / 2 / an / r; if (R < courb) { courb = R; ou = s[i]; } }
    if (i * 0.012 > 3 * r && (N - i) * 0.012 > 3 * r) { const e = pousser(s[i].clone(), r, false); if (e > touche) { touche = e; ouT = s[i]; } }
  }
  poserNuage(p, r, [A, Z]);
  const simple = (q) => { const o = { p: q.p, d: q.d }; for (const k of ['vers', 'coude', 'adapt', 'genre']) if (q[k] !== undefined) o[k] = q[k]; return o; };
  sortie.push({ nom, r, a: simple(h.a), b: simple(h.b), p: p.map((v) => v.toArray().map((x) => +x.toFixed(4))) });
  const f3 = (v) => (v ? v.toArray().map((x) => x.toFixed(2)).join(' ') : '');
  console.log(`${nom.padEnd(22)} L ${L.toFixed(2)} m, y ${Math.min(...s.map((v) => v.y)).toFixed(2)} à ${Math.max(...s.map((v) => v.y)).toFixed(2)}, rayon mini ${courb.toFixed(1)} r${courb < 6 ? ` ← PLI à ${f3(ou)}` : ''}${touche > 0.004 ? ` ← ENFONCE ${(touche * 1000).toFixed(0)} mm à ${f3(ouT)}` : ''}`);
}
writeFileSync(fichier, `// Généré par scripts/cordes-cubex6200.mjs — ne pas modifier à la main.\n// Repère machine (m) : r rayon extérieur, a et b orifices (raccord posé par boyaux.js), p points du boyau, d'une douille à l'autre.\nexport const TRAJETS = [\n${sortie.map((t) => JSON.stringify(t)).join(',\n')},\n];\n`);
