// P138 (chenilles, moteurs ME18, filet n° 28) et P050 (roues, ME12, filet n° 24) : la tête RH6230-A complète.
// Origine : axe de broche, plan de joint des carters ; appui des pattes sur la plaque de tête à x = PLAN (-0,2177).
import { S, PI, G, fondre, tole, tourne, torique, rosace, cannele, conge, poser, prisesDe, M } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
import { fonderie, retrait, surAxe, visH, vis12, cercleP } from './commun.js';
import { ZM, PLAN, HAUT, ASSISE, BOUT, EPAUL, TROUS_FIX, Z_FIX } from './rh6230.js';
import { moteur, PORTS, TROUS, CAPTEUR, HAUTEUR } from './moteur.js';
import { filet } from './emerillon.js';

/** Raccord d'usure (origine : épaulement sous l'arbre) : cône fileté mâle en haut, six pans arrondi, filet femelle conique. */
export function raccordUsure(num, e) {
  const n28 = num === 28, rt = n28 ? 0.038 : 0.0335, h = 0.0695, seg = e ? 36 : 72;
  const hexa = conge(Array.from({ length: 6 }, (_, i) => { const a = (i + 0.5) * (PI / 3); return [Math.cos(a) * 0.0905, Math.sin(a) * 0.0905, 0.022]; }), 0.022, 5);
  const o = [];
  if (!e) o.push(tourne([[0.0445, -0.006], [0.0665, -0.006], [0.0665, 0.003], ...filet(0.0692, 0.0655, 0.004, 0.0495, 8, 0.003), [0.061, 0.051], [0.0595, 0.052], [0.054, 0.052], [0.0525, 0.04], [0.0445, 0.034], [0.0445, -0.006]], 'steel', 'y', undefined, seg));
  o.push(tourne([[0.05, -0.011], [0.0805, -0.011], [0.0818, -0.0098], [0.0818, -0.0012], [0.0805, 0], [0.05, 0]], 'steel', 'y', undefined, seg));
  o.push(fonderie([{ y: -h, pts: retrait(hexa, 0.0045) }, { y: -h + 0.004, pts: hexa }, { y: -0.0165, pts: hexa }, { y: -0.0108, pts: retrait(hexa, 0.0035) }], 'steel', { dessous: [[0, 0, rt + 0.0145]], ...(e ? {} : { dessus: [[0, 0, 0.0445]] }) }));
  o.push(tourne([[rt + 0.0147, -h], [rt + 0.0147, -h + 0.0008], [rt + 0.012, -h + 0.006], ...[0, 1, 2, 3, 4].flatMap((i) => [[rt + 0.012 - i * 0.0014, -h + 0.008 + i * 0.0085], [rt + 0.0085 - i * 0.0014, -h + 0.011 + i * 0.0085], [rt + 0.0085 - i * 0.0014, -h + 0.0145 + i * 0.0085]]), [0.0445, -0.012]].reverse(), 'darkSteel', 'y', undefined, seg));
  return fondre(o);
}
export function teteComplete(ids, num, type) {
  return (api, opts = {}) => {
    const e = !!opts.ensemble, r = ids.r, H = HAUT;
    const p1 = (ref, o, d, i = 0) => api.part(ref, o, d, { noLabel: i > 0 });
    const td = poser(api, ids.tete, [0, 0, 0], null, { ensemble: true }); api.part(r.tete, td, [0, 0, 0]);
    const em = poser(api, ids.emerillon, [0, ASSISE, 0], null, { ensemble: true }); api.part(r.emerillon, em, [0, 0.62, 0]);
    // moteurs, vis à douze pans, rondelles, bouchons M12 du capteur
    const prises = {};
    [[1, 'D'], [-1, 'G']].forEach(([s, nom], i) => {
      const z = s * ZM, m = moteur(type, { leger: e }); m.position.set(0, H, z);
      const d = [0, 0.42, s * 0.03];
      p1(r.moteur, m, d, i);
      for (const [k, q] of Object.entries(PORTS)) prises[`${k}_${nom}`] = prise([q[0], q[1] + H, q[2] + z], [1, 0, 0]);
      const vq = TROUS.map(([x, zz]) => [x, H + 0.015, z + zz]);
      if (e) { api.part(r.vis, fondre(vq.map((q) => S.at(S.cyl(0.0095, 0.012, 'blackOxide', { seg: 12 }), [q[0], q[1] + 0.0075, q[2]]))), d, { noLabel: i > 0 }); } else vq.forEach((q, k) => {
        p1(r.rondelle, S.at(S.washer(0.0135, 0.0067, 0.0022, 'zinc'), [q[0], q[1] + 0.0011, q[2]]), [0, 0.6, s * 0.03], i * 4 + k);
        p1(r.vis, S.at(vis12(0.0127, 0.0381), [q[0], q[1] + 0.0022, q[2]]), [0, 0.68, s * 0.03], i * 4 + k);
      });
      const pc = [CAPTEUR.p[0], CAPTEUR.p[1] + H, CAPTEUR.p[2] + z];
      prises[`CAPTEUR_${nom}`] = prise([pc[0] - 0.0057, pc[1], pc[2] + 0.0057], CAPTEUR.d);
      if (r.bouchon) p1(r.bouchon, surAxe(fondre(S.lathe([[0.0066, 0.0025], [0.0088, 0.0025], [0.0088, 0.0135], [0.0078, 0.015], [0, 0.015]], 'plastic', { seg: 20 }), rosace(14, 0.0088, ([x, zz]) => S.cyl(0.0008, 0.0105, 'plastic', { seg: 6, pos: [x, 0.0078, zz] }))), pc, CAPTEUR.d), [-0.1, 0.42, s * 0.03 + 0.1], i);
    });
    // raccord d'usure sous l'arbre ; le cache-poussière du bas s'appuie dessus
    api.part(r.usure, S.at(G(raccordUsure(num, e)), [0, BOUT, 0]), [0, -0.52, 0]);
    // dix vis 3/4 des pattes : tête devant, bout fileté qui dépasse derrière
    const pat = []; for (const s of [1, -1]) for (const y of TROUS_FIX) pat.push([PLAN + 0.038, y, s * Z_FIX]);
    if (e) api.part(r.vis34, S.boltSet(pat, 0.01905, 0.004, 'zinc', { axis: 'x' }), [0.12, 0, 0]);
    else pat.forEach((q, i) => {
      p1(r.rond34, S.at(S.washer(0.0186, 0.0101, 0.003, 'zinc', { axis: 'x' }), [q[0] + 0.0015, q[1], q[2]]), [0.09, 0, 0], i);
      p1(r.vis34, surAxe(visH(0.01905, 0.057), [q[0] + 0.003, q[1], q[2]], [1, 0, 0]), [0.14, 0, 0], i);
    });
    if (!e) {
      // piston cannelé, ressort, insert cannelé et sa vis, toriques
      const yp = ASSISE - 0.063;
      api.part(r.piston, S.at(fondre(
        tourne([[0, -0.085], [0.0325, -0.085], [0.033, -0.084], [0.033, -0.031], [0.0405, -0.03], [0.0412, -0.029], [0.0412, -0.024], [0.0375, -0.024], [0.0375, -0.0185], [0.0412, -0.0185], [0.0412, -0.013], [0.0375, -0.013], [0.0375, -0.0075], [0.0412, -0.0075], [0.0412, -0.001], [0.0402, 0], [0.006, 0], [0.006, -0.004], [0, -0.004]], 'steel', 'y', undefined, 56),
        cannele(0.0238, -0.234, -0.085, 10, 'steel', 0.2), tourne([[0, -0.24], [0.018, -0.24], [0.0195, -0.234], [0, -0.234]], 'steel', 'y', undefined, 32)), [0, yp, 0]), [0, 0.36, 0.42]);
      api.part(r.torPiston, torique(0.0385, 0.0025, yp - 0.0215, M.joint), [0, 0.46, 0.42]);
      api.part(r.ressort, S.spring(0.0372, 0.0026, 0.118, 9, 'darkSteel', { pos: [0, yp - 0.031 - 0.0595, 0] }), [0, 0.08, 0.42]);
      const yi = EPAUL; // sous l'épaulement intérieur de l'arbre
      api.part(r.insert, S.at(fondre(tole('y', Array.from({ length: 10 }, (_, i) => [[0, 0.0342], [0.42, 0.0342], [0.5, 0.0388], [0.92, 0.0388]].map(([f, q]) => { const a = ((i + f) * PI) / 5; return [Math.cos(a) * q, Math.sin(a) * q]; })).flat(), 0.023, 0.046, 'steel', [Array.from({ length: 10 }, (_, i) => [[0, 0.0205], [0.42, 0.0205], [0.5, 0.0245], [0.92, 0.0245]].map(([f, q]) => { const a = ((i + f) * PI) / 5; return [Math.cos(a) * q, Math.sin(a) * q]; })).flat()]),
        tole('y', cercleP(0, 0, 0.0635, 160).map(([x, z], i) => { const c = i % 20; const q = c > 7 && c < 13 ? 0.83 : 1; return [x * q, z * q]; }), -0.0035, 0.007, 'steel', [[0, 0, 0.0245]])), [0, yi, 0]), [0, -0.26, 0]);
      api.part(r.rond14, S.at(S.washer(0.0078, 0.0034, 0.0016, 'zinc'), [0, yi - 0.0078, 0.0465]), [0, -0.3, 0]);
      api.part(r.vis14, S.at(visH(0.00635, 0.019), [0, yi - 0.0086, 0.0465], [PI, 0, 0]), [0, -0.34, 0]);
      api.part(r.torArbre, torique(0.0755, 0.0026, ASSISE + 0.0012, M.joint), [0, 0.44, 0]);
    }
    return { view: { dir: [1, 0.4, -0.85], section: { axis: 'x' }, prises: { ...prises, ...prisesDe(em), ...prisesDe(td) } } };
  };
}
