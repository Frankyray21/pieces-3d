// P179 — Roue 628-2445 « Wheel Assembly Installation » (manuel 2011076, pages 154 et 155) : ligne 1, roue 1013357.
// Composant. Repère : origine au centre de la roue (axe de rotation et plan médian de la jante), axe de rotation = z,
// +z vers la face extérieure (côté écrous, voile de la jante) ; y vers le haut. Le porteur pose la roue droite telle
// quelle à [x, ROUE.r, +voie] et la roue gauche tournée d'un demi-tour autour de y.
// Cotes hors tout : Ø 1,12 m × 0,32 m (pneu 12.00-20, dim.js ROUE).
// Coté : pneu 12.00-20 (Ø 1,12 m, boudin 12 po), jante 20 po (assise Ø 0,508 m) ; dix goujons (vue de face du
//   dessin et photos), écrous serrés à 695 N·m (note du dessin) → goujons M22 × 1,5.
// Estimé (échelle de la coupe A-A, ≈ 1,37 mm par point, et photos de la MRI 4845) : cercle des goujons Ø 225 mm,
//   alésage central Ø 170 mm, voile de 20 mm décalé de 81 mm vers l'extérieur, largeur de jante 0,30 m, jante en
//   plusieurs pièces (bord fixe côté moteur, bord amovible et anneau de verrouillage côté extérieur), encoche de
//   valve au bas du voile ; sculpture relevée sur les photos (pneu plein Solideal Magnum) : deux rangées de 26
//   barrettes obliques décalées d'un demi-pas, croisées au milieu de la bande, entaille et lamelle dans chaque
//   barrette, barrettes d'épaule qui descendent sur le flanc.
import { ROUE } from '../dim.js';

// Cotes de la jante reprises par le moyeu du moteur de roue (P127) et par les installations P181 / P183.
export const JANTE = {
  n: 10, // goujons
  pcd: 0.225, // diamètre du cercle des goujons
  d: 0.022, // goujons M22 × 1,5
  alesage: 0.085, // rayon de l'alésage central du voile
  voile: 0.081, // plan médian du voile, du plan médian de la jante vers +z
  ep: 0.02, // épaisseur du voile
};
/** Face intérieure du voile (appui du moyeu) : z dans le repère de la roue. */
export const APPUI = JANTE.voile - JANTE.ep / 2;

export default function P179(api) {
  const { S } = api;
  const { at, group, lathe, merged } = S;
  const R = ROUE.r; // 0,56
  const RREF = R; // rayon de référence du développé de la bande
  const g = group();

  // ---------------------------------------------------------------- pneu : carcasse (flancs bombés, épaules)
  const flanc = [];
  // Flanc de l'assise (r 0,265) à l'épaule : ventre au tiers de la hauteur, demi-largeur maxi 0,152.
  const pf = [[0.265, 0.128], [0.275, 0.137], [0.29, 0.143], [0.315, 0.148], [0.345, 0.151], [0.38, 0.152], [0.415, 0.151], [0.45, 0.148], [0.48, 0.143], [0.505, 0.136], [0.522, 0.128], [0.532, 0.117], [0.536, 0.104]];
  pf.forEach(([r, z]) => flanc.push([r, -z]));
  const prof = [...flanc, ...pf.slice().reverse()];
  prof.push([0.258, 0.128], [0.258, -0.128], prof[0]);
  g.add(lathe(prof, 'pneu', { axis: 'z', seg: 96 }));
  // Cordon de protection de jante (bourrelet du flanc) et filet décoratif, des deux côtés.
  for (const s of [-1, 1]) {
    g.add(at(S.torus(0.296, 0.0055, 'pneu', { axis: 'z' }), [0, 0, s * 0.1435]));
    g.add(at(S.torus(0.455, 0.003, 'pneu', { axis: 'z' }), [0, 0, s * 0.1465]));
  }

  // ---------------------------------------------------------------- pneu : sculpture
  // Pavé extrudé dans le développé (u le long de la circonférence, v le long de l'axe), puis enroulé :
  // angle = u / RREF, rayon = r0 + profondeur.
  const enrouler = (m, r0, plan) => {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let u, rr, zz;
      if (plan === 'bande') { u = x; zz = y; rr = r0 + z; } // extrusion radiale
      else { u = x; rr = y; zz = r0 + z; } // pavé de flanc : extrusion le long de l'axe, r0 = z du milieu
      const a = u / RREF;
      p.setXYZ(i, Math.cos(a) * rr, Math.sin(a) * rr, zz);
    }
    m.geometry.computeVertexNormals();
    return m;
  };
  const n = 26, pas = (2 * Math.PI * RREF) / n;
  const k = Math.tan((17 * Math.PI) / 180); // obliquité des barrettes
  const H = 0.026; // profondeur de sculpture
  const w = pas * 0.7;
  const cis = (pts) => pts.map(([u, v]) => [u + v * k, v]);
  // Barrette de la rangée +z : de v = -0,014 (au-delà du milieu) à l'épaule v = 0,147 ; entaille au bout intérieur.
  const barrette = (sg) => {
    const pts = cis([[-w / 2, -0.014], [w / 2 - 0.022, -0.014], [w / 2 - 0.022, 0.026], [w / 2, 0.034], [w / 2, 0.147], [-w / 2, 0.147]]);
    const lam = cis([[-0.003, 0.065], [0.003, 0.065], [0.003, 0.118], [-0.003, 0.118]]);
    const m = S.extrude(pts.map(([u, v]) => [u, sg * v]), H, 'pneu', { holes: [lam.map(([u, v]) => [u, sg * v])] });
    return enrouler(m, 0.534 + H / 2, 'bande');
  };
  // Barrette d'épaule : prolonge la barrette sur le flanc (u à l'abscisse du bout d'épaule), de r 0,47 à la bande.
  const epaule = (sg) => {
    const u0 = 0.147 * k;
    const pts = [[u0 - w / 2 + 0.006, 0.468], [u0 + w / 2 - 0.006, 0.468], [u0 + w / 2, 0.52], [u0 + w / 2, 0.548], [u0 - w / 2, 0.548], [u0 - w / 2, 0.52]];
    const m = S.extrude(pts, 0.018, 'pneu');
    return enrouler(m, sg * 0.139, 'flanc');
  };
  const proto = { b1: barrette(1), b2: barrette(-1), e1: epaule(1), e2: epaule(-1) };
  const paves = [];
  for (let i = 0; i < n; i++) {
    const a1 = (i / n) * Math.PI * 2, a2 = ((i + 0.5) / n) * Math.PI * 2;
    for (const [key, a] of [['b1', a1], ['e1', a1], ['b2', a2], ['e2', a2]]) {
      const m = proto[key].clone();
      m.rotation.z = a;
      paves.push(m);
    }
  }
  g.add(merged(paves, 'pneu'));

  // ---------------------------------------------------------------- jante noire en plusieurs pièces
  // Base de jante et bord fixe roulé côté moteur (-z).
  g.add(lathe([[0.25, -0.15], [0.258, -0.158], [0.282, -0.161], [0.3, -0.157], [0.309, -0.148], [0.306, -0.141], [0.296, -0.142], [0.282, -0.147], [0.27, -0.144], [0.263, -0.134],
    [0.263, 0.126], [0.25, 0.126], [0.25, -0.15]], 'black', { axis: 'z', seg: 72 }));
  // Bord amovible et anneau de verrouillage côté extérieur (+z).
  g.add(lathe([[0.264, 0.128], [0.279, 0.131], [0.296, 0.139], [0.306, 0.146], [0.304, 0.153], [0.292, 0.152], [0.276, 0.145], [0.264, 0.142], [0.264, 0.128]], 'black', { axis: 'z', seg: 72 }));
  g.add(at(S.torus(0.259, 0.0045, 'black', { axis: 'z' }), [0, 0, 0.133]));
  // Voile : disque plein de 20 mm, alésage central, dix trous de goujons, encoche de valve en bas.
  {
    const ro = 0.251, half = 0.017, dep = 0.03;
    const d = Math.asin(half / ro);
    const c = [];
    const N = 96;
    for (let i = 0; i <= N; i++) {
      const a = -Math.PI / 2 + d + (i / N) * (2 * Math.PI - 2 * d);
      c.push([Math.cos(a) * ro, Math.sin(a) * ro]);
    }
    // Encoche en U ouverte vers la jante.
    const yb = -ro + dep;
    c.push([-half, -Math.sqrt(ro * ro - half * half)], [-half, yb]);
    for (let i = 1; i < 8; i++) { const a = Math.PI + (i / 8) * Math.PI; c.push([Math.cos(a) * half, yb + Math.sin(a) * half]); }
    c.push([half, yb]);
    const holes = [[0, 0, JANTE.alesage]];
    for (let i = 0; i < JANTE.n; i++) {
      const a = Math.PI / 2 + (i / JANTE.n) * Math.PI * 2;
      holes.push([Math.cos(a) * JANTE.pcd / 2, Math.sin(a) * JANTE.pcd / 2, 0.0125]);
    }
    const voile = S.extrude(c, JANTE.ep, 'black', { holes });
    g.add(at(voile, [0, 0, JANTE.voile]));
    // Cordons de soudure du voile sur la base de jante, des deux côtés.
    // (interrompus au droit de l'encoche de valve).
    const arcPts = (z) => Array.from({ length: 61 }, (_, i) => {
      const a = -Math.PI / 2 + 0.17 + (i / 60) * (2 * Math.PI - 0.34);
      return [Math.cos(a) * 0.247, Math.sin(a) * 0.247, z];
    });
    for (const s of [-1, 1]) g.add(S.weld(arcPts(JANTE.voile + s * (JANTE.ep / 2 + 0.003)), 0.008, 'black'));
  }

  api.part('1', g, [0, 0, 0.35]);
  return { view: { dir: [0.35, 0.25, 1] } };
}
