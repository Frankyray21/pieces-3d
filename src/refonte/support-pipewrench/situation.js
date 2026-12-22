// Mise en situation : une clé à tuyau posée sur le support en contre-clé, mâchoires vers le haut, tige NQ dans les mâchoires.
// La clé et la tige ne sont pas au plan 0102806 : la pose est calculée (clé sur le chant, au repos par gravité).
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { preparer } from '../../models/patine-outils.js';   // distances aux arêtes seulement
import { metal, etat } from '../_cles/matiere.js';
import { cle, geometries, masse, IN } from '../cles-a-tuyau/index.js';
import { dessusTraverse, PLAN } from './support.js';

export const NQ = { od: 0.0699, id: 0.0603, len: 1.2 };
const JEU = 0.25, FIN = 1;   // po entre la tige et les oreilles du bas ; finesse du maillage de la clé

/** Pose de la clé : angle phi (rad, positif = tête plus basse que le manche), origine et axe de la tige (po, repère du plan). */
export function pose(taille) {
  const g = geometries(taille, NQ.od, FIN), c = g.c, m = masse(g), P = [];
  for (const q of [g.corps, g.mobile, g.ecrou, g.fixe]) { const a = q.attributes.position.array; for (let i = 0; i < a.length; i += 3) if (a[i] < 0.75 * c.W) P.push([a[i], a[i + 1]]); }
  // Tige contre la mâchoire fixe et presque contre la tige du crochet.
  const tige = [c.xs1 + NQ.od / 2 + 0.0008, c.y0 + NQ.od / 2];
  const placer = (phi) => {
    const co = Math.cos(phi), s = Math.sin(phi), vers = ([x, y]) => [(y * co + x * s) / IN, (-y * s + x * co) / IN], Q = P.map(vers);
    let min = 1e9; for (const q of Q) min = Math.min(min, q[0]);
    let ox = PLAN.butee + 0.03 - min;
    const glisse = Math.max(0, PLAN.bout + JEU + NQ.od / 2 / IN - (vers(tige)[0] + ox));
    ox += glisse;
    let oy = -1e9; for (const q of Q) oy = Math.max(oy, dessusTraverse(q[0] + ox) - q[1]);
    let dernier = -1e9, bout = 1e9;
    Q.forEach((q, i) => { const e = q[1] + oy - dessusTraverse(q[0] + ox); if (e < 0.02) dernier = Math.max(dernier, q[0] + ox); if (P[i][1] < 0.4 * c.W) bout = Math.min(bout, e); });
    const cg = vers(m.cg), t = vers(tige);
    return { phi, ox, oy, glisse, dernier, bout, cg: [cg[0] + ox, cg[1] + oy], tige: [t[0] + ox, t[1] + oy] };
  };
  let mieux = null;
  const D = Math.PI / 180, chercher = (a, b, p) => { for (let d = a; d <= b + 1e-9; d += p) { const q = placer(d * D); if (!mieux || q.cg[1] < mieux.cg[1]) mieux = q; } };
  chercher(-5, 20, 1); chercher(mieux.phi / D - 1, mieux.phi / D + 1, 0.1);
  let tenue = false;
  if (mieux.cg[0] > mieux.dernier + 0.05) {   // elle basculerait : montrée tenue dans la chape du haut, de niveau, bout du manche sur le siège
    tenue = true;
    mieux = placer(0);
  }
  return { ...mieux, tenue };
}

/** Support + clé de la grandeur voulue + tronçon de tige NQ. */
export function situation(api, taille) {
  const p = pose(taille);
  api.part('1', api.sub('P001'), [0, 0, 0]);
  // X de la clé vers le haut, Y (manche → tête) le long de la pente, Z vers l'arrière.
  const g = S.group(cle(taille, NQ.od, FIN)), h = Math.PI / 4 - p.phi / 2;
  g.quaternion.set(Math.cos(h), Math.sin(h), 0, 0);
  g.position.set((p.ox - PLAN.milieu) * IN, p.oy * IN, 0);
  api.part('2', g, [0, 0.25, 0]);
  const acier = metal('refonte-tige-nq', { color: 0x625e58, metalness: 0.85, roughness: 0.5 }, { usure: 0.1, grain: 0.05, crasse: 0.6, poussiere: 0.15, rayures: 0.9, fond: 0xaaa69e }, 1.25);
  const tige = S.shell(NQ.od / 2, NQ.id / 2, NQ.len, acier, { axis: 'z', seg: 64, pos: [(p.tige[0] - PLAN.milieu) * IN, p.tige[1] * IN, 0] });
  tige.traverse((m) => { if (m.isMesh) etat(m.geometry, 7.1); });
  api.part('3', preparer(S.group(tige)), [0.1, 0.45, 0]);
  return { view: { dir: [0.75, 0.45, 1.2] } };
}
