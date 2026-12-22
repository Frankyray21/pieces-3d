// Treuil de l'unité 2912, d'après dessous-glissiere et vue-ensemble : carter de flanc arrondi autour du support de moteur
// rouge (côté −Z), et capot avant propre à l'unité : bande de cinq rangées de trous EN HAUT, fente oblongue dessous, bas en
// tôle pleine à lèvre rentrée.
import { S, THREE, arrondi, rect, cercle, oblong, tole, pave, fusion } from '../dr1500-u/_outils.js';
import { pieces, peinture } from '../_machines/peinture.js';

const { at, group } = S, R = 'red';
/** Câble d'acier bruni par la rouille et la boue. */
export const CABLE_BRUN = () => peinture('cable-2912', 'steel', 0x7d6a58, null, { roughness: 0.75, metalness: 0.5 });
export const FENTE = { x: -0.437, y: -0.046, w: 0.215, r: 0.029 };     // au droit des rouleaux du guide de la vis
export function treuil(api) {
  const t = api.sub('P014'), { x: xa, y: yf, w: wf, r: rf } = FENTE, w = 0.272, yh = 0.135, yb = -0.128, yc = yh - 0.055;
  // Repère 14 : dessus, pan incliné, face percée, lèvre du bas, deux joues.
  const trous = [];
  for (let k = 0; k < 5; k++) for (let i = 0; i < 42; i++) trous.push(cercle(-0.205 + i * 0.0100 + (k % 2 ? 0.005 : 0) - 0.0025, 0.010 + k * 0.0092, 0.0033, 8));
  const face = tole(rect(-w, yb, w, yc), 0.004, R, { plan: 'zy', c: xa, holes: [oblong([-wf, yf], [wf, yf], rf), ...trous] }), joues = [];
  for (const s of [-1, 1]) joues.push(tole(arrondi([[xa, yb - 0.02], [xa + 0.03, yb - 0.045], [xa + 0.045, -0.02], [-0.245, 0.03], [-0.2, yh + 0.02, 0.01], [xa + 0.055, yh], [xa, yc]], 0), 0.004, R, { c: s * w }));
  const p14 = pieces(t, 14)[0]; p14.clear();
  p14.add(fusion(face, ...joues, pave(xa + 0.053, -0.235, yh - 0.0015, yh + 0.0025, -w, w, R),
    at(group(tole(rect(-0.0385, -w, 0.0385, w), 0.004, R, { plan: 'xz' })), [xa + 0.0275, yh - 0.0275, 0], [0, 0, Math.PI / 4]),
    at(group(tole(rect(-0.02, -w, 0.02, w), 0.004, R, { plan: 'xz' })), [xa + 0.0145, yb - 0.0135, 0], [0, 0, -Math.PI / 4]),
    S.weld([[xa, yc, -w], [xa, yc, w]], 0.004, R)));
  // Garniture 16 derrière la fente ; six vis autour, trois en haut du capot, comme sur la photo.
  const g16 = pieces(t, 16)[0]; g16.position.y += yf - 0.035; g16.userData.basePos?.copy(g16.position);
  const six = pieces(t, 29).filter((p) => Math.abs(p.position.x - xa) < 0.01), place = [-0.248, 0, 0.248].flatMap((z) => [[z, yf + 0.041], [z, yf - 0.045]]);
  six.forEach((p, i) => { p.position.set(xa - 0.002, place[i][1], place[i][0]); p.userData.basePos?.copy(p.position); });
  const bas = pieces(t, 26).filter((p) => Math.abs(p.position.x - xa) < 0.01), haut = [[-0.36, yh + 0.0025, -0.235, 0], [-0.36, yh + 0.0025, 0.235, 0], [xa + 0.026, yh - 0.026, 0, Math.PI / 4]];
  bas.forEach((p, i) => { const [x, y, z, a] = haut[i]; p.position.set(x, y, z); p.rotation.set(0, 0, a); p.userData.basePos?.copy(p.position); });
  // Câble enroulé sur le tambour (visible par la fente).
  const prof = [[0.085, -0.24]], n = 56, h = 0.48 / n;
  for (let i = 0; i < n; i++) prof.push([0.121, -0.24 + i * h], [0.126, -0.24 + (i + 0.5) * h]);
  prof.push([0.121, 0.24], [0.085, 0.24]);
  const c = at(S.lathe(prof, peinture('cable-2912-enroule', 'steel', 0x453d34, null, { roughness: 0.85, metalness: 0.2 }), { axis: 'z', seg: 36 }), [0, 0, 0]); c.name = 'Câble enroulé'; t.add(c);
  // Carter de flanc côté −Z (hors manuel) : contour rétroprojeté de vue-ensemble, tour en tôle, percé pour le support 20.
  const ct = (e) => arrondi([[0.33 + e, 0.0], [0.30 + e, 0.13 + e], [0.17 + e, 0.23 + e], [-0.16, 0.262 + e], [-0.27 - e, 0.17 + e], [-0.255 - e, -0.06 - e], [-0.10, -0.165 - e], [0.12, -0.185 - e], [0.28 + e, -0.12 - e]], 0.09, 7);
  const cf = fusion(tole(ct(0), 0.003, R, { c: -0.3275, holes: [cercle(0, 0, 0.135, 48)] }), tole(ct(0), 0.024, R, { c: -0.314, holes: [ct(-0.004)] }), at(S.torus(0.136, 0.003, R, { axis: 'z' }), [0, 0, -0.3275]));
  cf.name = 'Carter de flanc du treuil (hors manuel, photos)'; t.add(cf);
  const g = new THREE.Group(); g.add(t);
  return g;
}
