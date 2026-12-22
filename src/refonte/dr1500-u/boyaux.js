// Boyaux et câbles de la place de travail (P001). Le manuel ne montre pas le boyautage : les organes raccordés sont
// ceux du manuel, le tracé au sol est demandé pour le site. Un boyau est lourd : il pend de son raccord, touche le sol
// à plat et y reste, serpente un peu, et ses boucles d'excédent se couchent à côté des autres.
import { S, THREE } from './_outils.js';

/** Tracé au sol [[x, z], …] rééchantillonné tous les `pas`, décalé de `d` sur le côté, avec une ondulation propre au boyau. */
export function auSol(axe, { d = 0, r = 0.01, pas = 0.22, graine = 0, ampl = 0.012 } = {}) {
  const c = new THREE.CatmullRomCurve3(axe.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const L = c.getLength(), n = Math.max(3, Math.round(L / pas)), out = [];
  c.arcLengthDivisions = 400; c.updateArcLengths();
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), s = (i / n) * L;
    const k = d + ampl * (Math.sin(s * 2.1 + graine * 2.4) + 0.5 * Math.sin(s * 4.7 + graine * 5.1));
    out.push([p.x - t.z * k, r + 0.003, p.z + t.x * k]);
  }
  return out;
}

/** Boucles d'excédent couchées en spirale : du rayon r0 vers r1, centre c, angle de départ a0 (rad), n tours signés. */
export function rouleau(c, r0, r1, a0, n, r, pas = 14) {
  const m = Math.round(Math.abs(n) * pas), out = [];
  for (let i = 0; i <= m; i++) {
    const u = i / m, a = a0 + n * 2 * Math.PI * u, R = r0 + (r1 - r0) * u + 0.006 * Math.sin(i * 1.7);
    out.push([c[0] + Math.cos(a) * R, r + 0.003, c[1] + Math.sin(a) * R]);
  }
  return out;
}

/** Maillage d'un boyau, étiqueté pour l'outil « Circuits » ; `ends` : ferrule, gland ou none. */
export function poser(points, r, matiere, info, { ends = 'ferrule', endMaterial = 'zinc', radial = 12 } = {}) {
  let L = 0;
  for (let i = 1; i < points.length; i++) L += Math.hypot(...points[i].map((v, k) => v - points[i - 1][k]));
  const m = S.tube(points, r, matiere, { seg: Math.min(260, Math.round(L / Math.max(0.022, r * 1.5))), ends, endMaterial, radial, tension: 0.5 });
  m.traverse((o) => { if (o.isMesh) o.userData.hautUsure = 0.16; });
  const [circuit, circuitLabel, circuitFrom, circuitTo] = info;
  Object.assign(m.userData, { circuit, circuitLabel, circuitFrom, circuitTo });
  return m;
}
