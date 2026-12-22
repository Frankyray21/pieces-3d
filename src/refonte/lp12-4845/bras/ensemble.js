// P004, bras de positionnement GA035 complet. Sans option : transport. P004(api, { chaine: chaine() }) : chaque maillon est
// déplacé à la pose demandée, vérins redessinés œil sur œil, patte de stiff arrière au sol.
import { G, THREE, MAT, BRAS, sous, deplacer, brancher, prisePosee } from '../commun.js';
import { ZB, PC, socle, supportTransport } from './base.js';
import { PT, TL } from './poutre.js';
import { AXE_TH } from './support.js';
import { CHAPE } from './glissiere.js';
import { verinHBU } from './verins.js';
import { stabilisateur } from './stabilisateur.js';
import { swivel, axeHaut, selecteur, gardeVerin, POSE_SUPPORT, M_SUPPORT, SELECTEUR, SWIVEL } from './hydraulique.js';
import { pattePosee, pied } from './patte.js';

export const VERINS = { v13: { R: 0.068, r: 0.032, L: 0.42, e: 0.104, re: 0.042, cote: -1, bloc: 0.2, lat: -1 }, v14: { R: 0.061, r: 0.027, L: 1.09, e: 0.1, re: 0.036, cote: 1, bloc: 0.72, lat: -1, col: 0.13 } };
const I = new THREE.Matrix4();
const loc = (M) => new THREE.Matrix4().makeTranslation(-BRAS[0], -BRAS[1], -BRAS[2]).multiply(M).multiply(new THREE.Matrix4().makeTranslation(...BRAS));
/** Les deux vérins du bras, recalculés pour la pose : { v13, v14 }. */
export function verin(ch) {
  const D = (n) => (ch ? loc(ch[n]) : I), p = (q, ...M) => { const v = new THREE.Vector3(...q); for (const m of M) v.applyMatrix4(m); return v.toArray(); };
  return { v13: verinHBU([...PC, ZB], p([...PT, ZB], D('bras')), VERINS.v13), v14: verinHBU(p([...TL, ZB], D('bras')), p([...AXE_TH, 0], M_SUPPORT, D('support')), VERINS.v14) };
}

export function P004(api, { chaine: ch = null } = {}) {
  const D = (n) => (ch ? loc(ch[n]) : null), bouge = (o, n) => { const M = D(n); return M ? deplacer(G(o), M) : o; };
  api.part('18', socle(), [0, -0.35, 0]);
  api.part('1', sous(api, 'P006'), [-0.35, 0.15, 0]);
  api.part('2', bouge(sous(api, 'P007'), 'bras'), [0, 0.45, 0]);
  const { v13, v14 } = verin(ch);
  api.part('13', v13.objet, [0, 0, -0.5]);
  api.part('14', v14.objet, [0, 0.85, 0]);
  api.part('10', gardeVerin(v14.M, VERINS.v14), [0, 1.1, 0]);
  api.part('15', bouge(selecteur(), 'bras'), [0, 0.45, -0.35]);
  const sup = (o) => { const g = G(o); g.position.set(...POSE_SUPPORT.pos); g.rotation.set(...POSE_SUPPORT.rot); return G(g); };
  api.part('3', bouge(sous(api, 'P008', POSE_SUPPORT.pos, POSE_SUPPORT.rot), 'support'), [0.45, 0.25, 0]);
  api.part('4', bouge(sup(axeHaut()), 'support'), [0.6, 0.6, 0]);
  api.part('6', bouge(sup(swivel()), 'support'), [0.85, 0.05, 0]);
  api.part('7', bouge(sous(api, 'P009', POSE_SUPPORT.pos, POSE_SUPPORT.rot), 'lcouronne'), [1.15, -0.1, 0.1]);
  api.part('9', bouge(sous(api, 'P010', [1.743, 0.768, 0.36], [0, 0, -MAT.pente]), 'glissiere'), [1.35, 0, 0.7]);
  api.part('8', supportTransport(), [0, 0.2, 0.6]);
  for (const s of [-1, 1]) {
    const st = stabilisateur(s, ch ? ch.stabilisateurs : 0);
    api.part('16', st.bras, [0, -0.3, s * 0.4]); api.part('17', st.pied, [0.35, -0.3, s * 0.4]);
  }
  boyaux(api, D);
  if (ch) {
    const p = pattePosee(ch, CHAPE), m = (M) => { const g = G(); new THREE.Matrix4().makeTranslation(-BRAS[0], -BRAS[1], -BRAS[2]).multiply(M).decompose(g.position, g.quaternion, g.scale); return g; };
    const a = m(p.M); a.add(api.sub('P011', p.options)); api.part('11', G(a), [0, -0.3, -0.3]);
    const b = m(p.pied); b.add(pied()); api.part('12', G(b), [0, -0.4, -0.3]);
  }
  return { view: { dir: [0.9, 0.42, -1] } };
}

/** Boyaux dont les deux bouts sont sur le bras : sélecteur → swivel, stingers (par-dessus le support). Les autres : porteur/. */
function boyaux(api, D) {
  const M = (n) => D(n) || I, S1 = M('support').clone().multiply(M_SUPPORT), P = (p, m) => new THREE.Vector3(...p).applyMatrix4(m).toArray();
  for (const k of [0, 1]) {
    const e = k * 0.034, A = prisePosee(SWIVEL.fixe[k], S1), B = prisePosee(SELECTEUR.swivel[k], M('bras'));
    const via = [P([-0.2, 0.17 + e, -0.038 + 2 * e], S1), P([-0.42, 0.2 + e, -0.08 + e], S1), P([-0.6 - e, 0.12 + e, -0.16], S1), P([1.30 - e, 0.79 + e, -0.47], M('bras')), P([1.24 - e, 0.59 + 1.6 * e, -0.455], M('bras'))];
    api.add(brancher(A, B, 0.007, { sol: false, via, colliers: [via[1], via[2], via[3]], mou: 1.0, circuit: ['bras-stinger', 'Stingers', `Sélecteur 6/2, stingers ${k ? 'B' : 'A'}`, `Swivel GA068, voie ${k + 1}`] }));
  }
}
