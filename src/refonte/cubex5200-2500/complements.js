// Compartiment sous le toit de l'unité 2500 : petites lignes d'air et d'huile du manuel (schéma F21), dont les
// orifices sont sur des pièces fixes communes au modèle de type, et câbles des deux coffrets vers les électrovannes des
// bancs (photos 3 et 5). Repère de la vue d'ensemble.
import * as THREE from 'three';
import { S, G, T } from '../cubex-mri-5200/outils.js';
import { liste, reseau, bouts, trace, etiqueter } from '../cubex-mri-5200/boyaux.js';
import { COFFRET } from '../cubex-mri-5200/plancher.js';
import { gaine, prise } from '../_commun/raccords.js';
import { SOL } from './pose.js';
import { surBanc, dirBanc } from './bancs.js';
import { caoutchouc, habiller, mener } from './gaines.js';

const DU_TYPE = ['air-rec', 'air-cmd', 'pil-1', 'dech-0', 'dech-1', 'dech-2', 'dech-3', 'huile-comp', 'air-mine', 'huile-0', 'huile-1', 'huile-2'];
const H = 0.0545, Y = 0.985, X0 = COFFRET[0] + 0.1;      // rangs du banc ; milieu du coffret écarté (DECAL)
const VOIES = { 0: 'Coffret de mise en place 10', 1: 'Coffret de forage 9' };

export function complements() {
  const g = G(), pts = [];
  for (const b of liste()) {
    if (!DU_TYPE.includes(b.id)) continue;
    const e = bouts(b), m = habiller(gaine(trace(b), b.r, caoutchouc(b.r > 0.008 ? 'vert' : 'noir'), { radial: 7, pas: 4.6 }));
    pts.push(new THREE.Vector3(...trace(b)[0]), new THREE.Vector3(...trace(b).at(-1)));
    g.add(etiqueter(m, b.id), e.a.objet.clone(), e.b.objet.clone());
  }
  // tés de ces lignes : ceux dont une sortie porte un de ces boyaux
  for (const o of reseau().O) if (pts.some((p) => p.distanceTo(o.position) < 0.055)) g.add(o.clone());
  g.position.y = SOL;
  const r = 0.0043, c = G();
  for (const k of [0, 1]) for (let i = 0; i < 7; i++) {
    const y = Y + H * (i + 0.5), s = i % 3, A = prise(surBanc(k, [0.068, y, -0.1385]), dirBanc(0, 0, -1)), yb = COFFRET[1] - 0.14 + i * 0.043;
    const B = prise(surBanc(k, [X0 + 0.151, yb, COFFRET[2] + 0.045]), dirBanc(1, 0, 0));
    const via = [[0.085 + s * 0.012, y - 0.012, -0.185 - s * 0.01], [0.15 + s * 0.014, y - 0.03, -0.2 - s * 0.012], [0.225 + s * 0.012, (y + yb) / 2 - 0.04, -0.16 - s * 0.012], [0.285 + s * 0.014, (y + yb) / 2 - 0.05, -0.09], [0.352 + s * 0.012, yb - 0.035, -0.01], [0.366 + s * 0.01, yb - 0.008, 0.045]].map((p) => surBanc(k, p));
    const m = mener(A, B, r, via, { sorte: i % 3 === 1 ? 'creme' : 'noir', droit: 6, radial: 5, matR: 'plastic' });
    Object.assign(m.children[0].userData, { circuit: 'electrovannes', circuitLabel: 'Câbles des électrovannes', circuitFrom: VOIES[k], circuitTo: `Banc ${k ? 16 : 20}, tranche ${i + 1}` });
    c.add(m, versY(T(S.nut(0.0165, 0.009, 'plastic'), [0, -0.002, 0]), B));
  }
  return G(g, c);
}
const versY = (o, q) => { const w = G(o); w.position.copy(q.p); w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.d); return w; };
