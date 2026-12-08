// P051 — Installation du moteur CAT C4.4, section B 628-2439-B (manuel 2011076, pages 26 et 27 ; feuilles P051, P052).
// Repère : REPÈRE DU PORTEUR (dim.js), posé à l'identité par P029. Construit dans le repère moteur de P031
// (x = 0 sur la face du carter de volant SAE 3, x < 0 vers la pompe, c.-à-d. vers l'avant de la machine ; axe du
// vilebrequin à y = 0) puis ramené au porteur par enMoteur() : face SAE à x = −1,44 m, axe à y = 1,38 m.
// Coupe F-F du manuel : cloche de pompe (16) boulonnée sur la bride SAE 3 du carter de volant (12 vis M10 × 40, 19,
// rondelles trempées 24 ; Ø de perçage 428,6 mm), accouplement élastique (17) vissé sur le volant SAE 10 (8 vis
// 3/8 NF × 1, 18 ; Ø de perçage 314,3 mm), moyeu cannelé 13 dents de la pompe à bride SAE « E » ; pompe fixée sur la
// portée de la cloche par 4 vis 3/4 × 1-3/4 (25) et rondelles trempées (26), carré de 7-1/8 po (pompe : groupe
// hydraulique de P028, hors de cet assemblage). Longueur de la cloche ≈ 140 mm et profils intérieurs d'après
// l'échelle de la coupe ; centrage SAE E Ø 165 mm.
import { MOT, enMoteur } from './P031.js';

const IN = 0.0254;
const I = (v) => v * IN;

export default function P051(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged, ring } = S;
  const E = (...o) => enMoteur(S, ...o);
  const R3 = MOT.sae.outR, B3 = MOT.sae.boltR, B10 = 0.15715;
  const XP = -0.14; // face de la portée de pompe (repère moteur)

  // 16 — cloche de pompe (1013337) : bride SAE 3, cône nervuré, portée carrée SAE E et alésage de centrage.
  {
    const cloche = lathe([[0.083, XP], [0.12, XP], [0.12, XP + 0.02], [0.185, -0.05], [0.19, -0.025], [R3, -0.025], [R3, 0], [0.18, 0], [0.175, -0.03],
      [0.105, XP + 0.03], [0.083, XP + 0.03], [0.083, XP]], 'safety', { axis: 'x', seg: 48 });
    const nerv = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const n = group(box(0.085, 0.03, 0.009, 'safety', { r: 0.003 }));
      n.children[0].position.set(-0.085, 0.163, 0);
      n.children[0].rotation.z = 0.75;
      n.rotation.x = a;
      nerv.push(n);
    }
    const pad = box(0.025, 0.23, 0.23, 'safety', { r: 0.012, pos: [XP + 0.0125, 0, 0] });
    // Trous de vis de la bride (fraisures sombres) et regards de visite.
    const trous = [];
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * Math.PI * 2;
      trous.push(at(cyl(0.0058, 0.003, 'darkSteel', { axis: 'x', seg: 8 }), [-0.0245, Math.sin(a) * B3, Math.cos(a) * B3]));
    }
    api.part('16', E(group(cloche, merged(nerv, 'safety'), pad, merged(trous, 'darkSteel'))), [0.35, 0, 0]);
  }

  // 17 — accouplement élastique (1013336) : disque d'acier vissé au volant, couronne élastique, moyeu cannelé 13 dents.
  {
    const disque = lathe([[0.03, 0.0], [0.19, 0.0], [0.19, 0.007], [0.03, 0.007]], 'steel', { axis: 'x', seg: 48 });
    const elastique = at(ring(0.12, 0.065, 0.03, 'rubber', { axis: 'x', seg: 40 }), [-0.017, 0, 0]);
    const moyeu = lathe([[0.022, -0.105], [0.045, -0.105], [0.045, -0.035], [0.07, -0.03], [0.07, -0.002], [0.022, -0.002], [0.022, -0.105]], 'darkSteel', { axis: 'x', seg: 32 });
    const dents = [];
    for (let k = 0; k < 13; k++) {
      const a = (k / 13) * Math.PI * 2;
      dents.push(at(box(0.07, 0.006, 0.006, 'darkSteel'), [-0.07, Math.sin(a) * 0.021, Math.cos(a) * 0.021], [a, 0, 0]));
    }
    api.part('17', E(group(disque, elastique, moyeu, merged(dents, 'darkSteel'))), [0.22, 0, 0], { labelAt: [MOT.XS + 0.05, MOT.YC + 0.12, 0] });
  }

  // 18 — vis 3/8 NF × 1 (×8) de l'accouplement sur le volant SAE 10, têtes côté pompe.
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    api.part('18', E(S.bolt(I(0.375), I(1), 'zinc', { axis: '-x', pos: [-0.0005, Math.sin(a) * B10, Math.cos(a) * B10] })), [0.12, 0, 0]);
  }
  // 19 — vis M10 × 40 (×12) et 24 — rondelles trempées M10 (×12) de la cloche sur la bride SAE 3.
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    const y = Math.sin(a) * B3, z = Math.cos(a) * B3;
    api.part('24', E(at(S.washer(0.0105, 0.0055, 0.0025, 'zinc', { axis: 'x' }), [-0.0262, y, z])), [0.45, 0, 0]);
    api.part('19', E(S.bolt(0.01, 0.04, 'zinc', { axis: '-x', pos: [-0.0275, y, z] })), [0.52, 0, 0]);
  }
  // 25 — vis 3/4 × 1-3/4 (×4) et 26 — rondelles trempées 3/4 (×4) de la pompe (bride SAE E, 25 mm) sur la portée.
  for (const [sy, sz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) {
    const y = sy * I(3.5625), z = sz * I(3.5625), xb = XP - 0.025;
    api.part('26', E(at(S.washer(I(0.74), I(0.41), I(0.15), 'zinc', { axis: 'x' }), [xb - I(0.075), y, z])), [0.6, 0, 0]);
    api.part('25', E(S.bolt(I(0.75), I(1.75), 'zinc', { axis: '-x', pos: [xb - I(0.15), y, z] })), [0.68, 0, 0]);
  }

  return { view: { dir: [1, 0.5, 0.7] } };
}
