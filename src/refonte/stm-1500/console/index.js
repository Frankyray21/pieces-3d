// PROVISOIRE (équipe stm) : boîtes à la place de la console et du groupe, le temps que la moitié de l'équipe « roues »
// arrive ; à écraser par src/refonte/stm-1500/console/index.js de sa branche.
const A = (p, d, r) => ({ p, d, r });
const boite = (w, h, d, anchors) => (api) => { api.add(api.S.box(w, h, d, 'grey', { pos: [0, h / 2, 0] })); return { view: { anchors } }; };
const bas = ['G_PRESSION', 'G_DRAIN', 'INCL_A', 'G_RETOUR', 'ROT_A', 'ROT_B', 'INCL_B', 'AVANCE_A', 'AVANCE_B'];
const xb = [0.3, 0.24, 0.18, 0.1, 0.02, -0.12, -0.18, -0.24, -0.3], rb = [0.0165, 0.0095, 0.0125, 0.021, 0.0165, 0.0165, 0.0125, 0.0125, 0.0125];
const c = {};
bas.forEach((n, i) => { c[n] = A([xb[i], 0.42, -0.46], [0, 0, -1], rb[i]); });
['WATER_PUMP', 'MUD_MIX', 'WIRE_LINE', 'PRESSION_3'].forEach((n, i) => { c[n] = A([-0.05 - i * 0.08, 0.78, -0.44], [0, 0, -1], 0.0125); });
export default {
  P078: boite(0.79, 1.49, 0.77, c),
  P068: boite(2.46, 1.54, 1.22, { PRESSION: A([1.28, 0.55, 0.2], [1, 0, 0], 0.0165), RETOUR: A([1.28, 0.45, 0.05], [1, 0, 0], 0.021), DRAIN: A([1.28, 0.6, -0.15], [1, 0, 0], 0.0095) }),
};
