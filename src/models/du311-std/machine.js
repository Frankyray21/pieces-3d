// P010 — Vue générale du DU311 s/n 10703 : porteur sur roues (P208), pont
// arrière (P416), glissière (P164) au nez du porteur, MCP (P156) sur
// l'actionneur rotatif, avance 6 pi à carrousel (P028) dressée à l'avant, face
// tête de rotation vers l'avant, carrousel à gauche ; extinction d'incendie
// (P012) et finition (P020). La roue, la télécommande ERIS sur trépied et le
// câble CAN livrés avec la machine sont posés au sol à droite, comme sur la
// vue de la page 10. Repère machine : voir layout.js.
import { M, WHEEL, body, flex } from './layout.js';
import { SLIDE, MCP } from './slide.js';
import { FEED } from './feed.js';
import { decal as isoDecal } from './decals.js';
import { eris } from './eris.js';
import { cheminBoucle, ALVEOLES } from './parts/P104.js';
import { wheel1200 } from './parts/_carrier.js';
import { cheminDTH } from './parts/P138.js';

// Position de l'avance : barres de guidage du cadre du carrousel dans les
// patins du MCP, cadre centré sur l'actionneur rotatif, pied du mât à 0,3 m.
const MCP_X = SLIDE.face + MCP.t / 2;
export const FEED_POS = { x: MCP_X + MCP.front + 0.005 - FEED.frame.z1, y: 0.3, z: FEED.frame.xc };

/** Point du repère de l'avance (x, y, z) dans le repère machine. */
export function feedToMachine([x, y, z]) {
  return [FEED_POS.x + z, FEED_POS.y + y, FEED_POS.z - x];
}

/**
 * Télécommande ERIS sur son trépied (« ASSY, ERIS WITH STAND »), livrée avec la machine : posée au sol à droite
 * de la machine sur la vue générale. Reprise telle quelle par le simulateur de la DU311-T (même télécommande).
 */
export function erisSurTrepied(S) {
  return S.at(eris(S), [1.55, 0, 2.1]);
}

/** Câble CAN composite de 50 pi de la télécommande ERIS, enroulé au sol. */
export function cableCAN(S) {
  const { cyl, torus, tube, at, group } = S;
  return group(
    ...[0, 1, 2, 3, 4, 5].map((i) => at(torus(0.24 - i * 0.004, 0.009, 'black'), [2.2, 0.012 + i * 0.016, 1.75])),
    at(cyl(0.022, 0.08, 'darkSteel', { axis: 'x' }), [2.48, 0.03, 1.72]),
    tube([[2.44, 0.03, 1.75], [2.4, 0.04, 1.73], [2.32, 0.03, 1.62]], 0.009, 'black', { seg: 8 }),
  );
}

export function P010(api) {
  const { at } = api.S;
  const P = (ref, obj, e) => api.part(ref, obj, e);

  // 11 — porteur, 9 — pont arrière, 10 — glissière (tous dans le repère machine)
  P('11', api.sub('P208'), [0, 0, 0]);
  P('9', api.sub('P416'), [-1.4, 0.3, 0]);
  P('10', api.sub('P164'), [0.8, 0.2, 0]);

  // 6 — MCP : face avant vers l'avant (+X), longueur verticale, centré sur l'actionneur
  const mcp = api.sub('P156');
  mcp.rotation.y = Math.PI / 2;
  mcp.position.set(MCP_X, SLIDE.rot.y, 0);
  P('6', body('roll', mcp), [1.2, 0.35, 0]);

  // 8 — avance à carrousel dressée, face tête de rotation vers l'avant
  const feed = api.sub('P028');
  feed.rotation.y = Math.PI / 2;
  feed.position.set(FEED_POS.x, FEED_POS.y, FEED_POS.z);
  P('8', body('ext', feed), [2.0, 0.4, 0]);

  // 7 — extinction d'incendie, 12 — finition (repère machine)
  P('7', api.sub('P012'), [0, 0.9, 0]);
  P('12', api.sub('P020'), [0, 0.6, 0.5]);

  // Livrés avec la machine, posés au sol à droite : 3 roue 12.00-20, 5 télécommande
  // ERIS sur trépied, 4 câble CAN composite 50 pi enroulé
  P('3', at(wheel1200(api, { side: 1 }), [0.55, WHEEL.r, 1.85], [0, 0.35, 0]), [0, 0, 0.8]);
  P('5', erisSurTrepied(api.S), [0, 0.3, 0.6]);
  P('4', cableCAN(api.S), [0.3, 0, 0.6]);
  return { view: { dir: [1.05, 0.55, 1.3] } };
}

// P020 — Finition (repère machine) : autocollants de danger et trousse d'autocollants ISO,
// boyau d'air 1,5 po x 170 po vers le pied de l'avance, boutons, sangles, colliers et
// gaine de boyaux sur les boyaux de l'avance, autocollant des commandes de conduite,
// tube porte-documents.
export function P020(api) {
  const { THREE } = api;
  const { box, cyl, ring, tube, extrude, merged, at, group } = api.S;
  const P = (ref, obj, e) => api.part(ref, obj, e);
  const C = M.cab;
  const F = feedToMachine;

  // 1 — danger poussière, 2 — danger émissions diesel (85 x 140 mm, bilingues, côté droit
  // du capot moteur) : bandeau rouge « DANGER », pictogramme, texte
  P('1', at(isoDecal(api.S, 'D', 'air', 0.085, 0.14), [-1.375, 1.6, 0.9805]), [0, 0, 0.3]);
  P('2', at(isoDecal(api.S, 'D', 'flame', 0.085, 0.14), [-1.48, 1.6, 0.9805]), [0, 0, 0.3]);
  // 9 — trousse d'autocollants ISO (P022) : pictogrammes posés sur la machine
  P('9', api.sub('P022'), [0, 0, 0]);
  // 10 — autocollant des commandes de conduite (pupitre de la cabine)
  P('10', at(box(0.12, 0.003, 0.18, 'white'), [-0.3, 1.6265, 0.45]), [0, 0.3, 0]);
  // 4 — boutons en plastique (verrous des portes du capot moteur)
  for (const x of [-2.6, -2.2, -1.8, -1.4]) {
    P('4', group(
      at(cyl(0.02, 0.012, 'black', { axis: 'z', seg: 12 }), [x, 1.235, -0.998]),
      at(cyl(0.012, 0.014, 'black', { axis: 'z', seg: 12 }), [x, 1.235, -0.985]),
    ), [0, 0, -0.35]);
  }
  // 11 — tube porte-documents (taille « D ») sur la paroi arrière de la cabine
  P('11', group(
    at(cyl(0.035, 0.32, 'black'), [C.x0 + 0.04, M.frameTop + 0.65, 0.8]),
    at(cyl(0.04, 0.03, 'black'), [C.x0 + 0.04, M.frameTop + 0.83, 0.8]),
  ), [-0.3, 0.2, 0]);

  // 3 — boyau d'air 1,5 po x 170 po : de la bride de sortie de la tuyauterie d'air (P192) à l'émerillon du collecteur de
  // la boucle (P106, collier et bride de sécurité de P104). Il descend devant la jambe de stabilisateur droite, pend
  // sous le cadre basculant (réserve pour les mouvements de l'avance) et remonte droit dans l'émerillon.
  const AIRF = [[3.07, 0.845, 0.417], [3.07, 0.93, 0.5], [3.075, 0.96, 0.62], [3.09, 0.87, 0.79], [3.13, 0.65, 0.95], [3.23, 0.38, 1.07], [3.4, 0.22, 1.1],
    [3.59, 0.27, 1.1], [3.73, 0.55, 1.07], [3.76, 1.0, 1.02], [3.7, 1.45, 0.96], [3.615, 1.83, 0.87], [3.594, 2.0, 0.85], [3.594, 2.165, 0.85]];
  const AIRB = ['front', 'front', 'front', 'front', ['front', 'ext', 0.15], ['front', 'ext', 0.35], ['front', 'ext', 0.5], ['front', 'ext', 0.65], ['front', 'ext', 0.85], 'ext', 'ext', 'ext', 'ext', 'ext'];
  P('3', flex(api.S, AIRF, AIRB, 0.026, 'hose', { seg: 96 }), [0.3, -0.2, 0.4]);
  // 8 — gaine de protection sur le boyau DTH, près de l'émerillon
  const DTH = cheminDTH();
  const tdTop = F(DTH.pts[0]);
  const sockEnd = F(DTH.pts[1]);
  P('8', body('feed', tube([[tdTop[0], tdTop[1] + 0.012, tdTop[2]], sockEnd], DTH.r + 0.006, 'charcoal', { sharp: true, seg: 2 })), [0.3, 0.3, 0]);
  // 5 / 6 — sangles 8 po (18) et 20 po (18), 7 — colliers de boyaux (25), répartis le long
  // des boyaux : corps mobile interpolé entre « ext » et « feed » comme le boyau qu'ils serrent.
  // Position et direction prises sur la même courbe lissée que le boyau (S.tube), pas sur la ligne brisée de ses points.
  const wOf = (b) => (b === 'feed' ? 1 : b === 'ext' ? 0 : b[2]);
  const bOf = (w) => (w > 0.995 ? 'feed' : w < 0.005 ? 'ext' : ['ext', 'feed', w]);
  const spread = (pts, bodies, n, t0 = 0, t1 = 1) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);
    return Array.from({ length: n }, (_, j) => {
      const t = c.getUtoTmapping(t0 + ((t1 - t0) * (j + 0.5)) / n);
      const k = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1))), f = t * (pts.length - 1) - k;
      const w = wOf(bodies[k]) + (wOf(bodies[k + 1]) - wOf(bodies[k])) * f;
      return { p: c.getPoint(t).toArray(), d: c.getTangent(t).toArray(), b: bOf(w) };
    });
  };
  const F0 = F([0, 0, 0]), dirM = (v) => new THREE.Vector3(...F(v).map((a, k) => a - F0[k])).normalize();
  // Pose un objet dessiné autour de +Y sur le boyau : Y le long du boyau, X vers la face avant de la boucle (x de l'avance).
  const surBoyau = (g, { p, d, b }, ex = [1, 0, 0]) => {
    const y = dirM(d), x = dirM(ex).addScaledVector(y, -dirM(ex).dot(y)).normalize();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
    g.position.set(...F(p));
    return body(b, g);
  };
  // Sangle auto-agrippante : bande plate serrée sur le boyau (r) ou sur deux boyaux côte à côte (demi-entraxe e), bout
  // rabattu sur la bande.
  const strap = (r, e, w) => {
    const oval = (R, n = 12) => [...Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + (i / n) * Math.PI; return [e + Math.cos(a) * R, Math.sin(a) * R]; }),
      ...Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI / 2 + (i / n) * Math.PI; return [-e + Math.cos(a) * R, Math.sin(a) * R]; })];
    const ep = 0.0024;
    const bande = extrude(oval(r + ep), w, 'plastic', { holes: [oval(r + 0.0002).reverse()] });
    const bout = extrude([...oval(r + 2 * ep, 12).slice(2, 10), ...oval(r + ep, 12).slice(2, 10).reverse()], w * 0.96, 'plastic');
    const m = merged([bande, bout], 'plastic');
    m.rotation.x = Math.PI / 2;
    return group(m);
  };
  // Les sangles serrent les vrais boyaux : ceux de la boucle (P104, tenus par ses peignes) et le boyau DTH (P138).
  const { xs, dia } = ALVEOLES;
  const xPaire = (xs[3] + xs[4]) / 2, ePaire = (xs[4] - xs[3]) / 2, rPaire = dia[3] / 2 * 0.97;
  const [L, LB] = cheminBoucle(xPaire);
  const H = DTH.pts, HB = DTH.bods;
  // 5 — 8 po : les deux boyaux de 3/4 po du milieu de la boucle, serrés ensemble entre les peignes
  spread(L, LB, 18, 0.06, 0.94).forEach((c) => P('5', surBoyau(strap(rPaire, ePaire, 0.02), c), [0.2, 0, 0.3]));
  // 6 — 20 po : boyau DTH (doublée autour du boyau)
  spread(H, HB, 18, 0.06, 0.94).forEach((c) => P('6', surBoyau(strap(DTH.r, 0, 0.025), c, [0, 0, 1]), [0.2, 0, 0.45]));
  // 7 — colliers de boyaux : bas du boyau DTH (8, sur le mât), flexibles de
  // translation du châssis arrière (14), boyau d'air 1,5 po (3)
  const pclip = (r, mat = 'zinc') => group(merged([
    ring(r + 0.0022, r + 0.0002, 0.014, mat, { axis: 'x', seg: 24 }),
    box(0.014, 0.022, 0.003, mat, { pos: [0, -r - 0.0105, 0] }),
    at(cyl(0.0045, 0.014, mat, { axis: 'z', seg: 8 }), [0, -r - 0.014, 0], [Math.PI / 2, 0, 0]),
  ], mat));
  spread(H, HB, 8, 0.62, 0.97).forEach((c) => {
    const g = pclip(DTH.r);
    g.rotation.z = Math.PI / 2; // axe du collier (X) le long du boyau (Y)
    P('7', surBoyau(group(g), c), [0.2, 0, 0.55]);
  });
  // points et directions relevés sur les flexibles 1 1/4 po du bloc de translation (P220 rep. 8, 9 et 10)
  for (const [p, d] of [
    [[-2.232, 1.003, -0.527], [0.73, -0.2, 0.65]], [[-1.928, 0.991, -0.364], [0.97, 0.16, 0.19]], [[-1.586, 1.066, -0.319], [0.97, 0.19, 0.17]],
    [[-1.254, 1.098, -0.209], [0.92, 0.03, 0.39]], [[-0.932, 1.104, -0.067], [0.91, 0.03, 0.42]],
    [[-2.191, 0.958, -0.52], [0.64, -0.47, 0.6]], [[-1.911, 0.826, -0.35], [0.93, -0.32, 0.19]], [[-1.566, 0.738, -0.349], [0.98, -0.21, -0.03]],
    [[-1.225, 0.654, -0.295], [0.92, -0.25, 0.3]], [[-0.912, 0.58, -0.144], [0.8, -0.19, 0.57]],
    [[-1.359, 1.193, -0.571], [-0.22, -0.91, -0.35]], [[-1.558, 1.037, -0.656], [-0.98, -0.11, -0.19]], [[-1.845, 1.035, -0.699], [-0.99, 0.05, -0.12]],
    [[-2.134, 1.05, -0.716], [-0.99, 0.11, 0]],
  ]) {
    const g = pclip(0.0191);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...d).normalize());
    g.position.set(...p);
    P('7', g, [0, 0.2, -0.2]);
  }
  // (boyau d'air de forage : points déjà dans le repère machine)
  for (const i of [3, 9, 11]) {
    const g = pclip(0.026), d = new THREE.Vector3(...AIRF[i + 1]).sub(new THREE.Vector3(...AIRF[i - 1])).normalize();
    g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d);
    g.position.set(...AIRF[i]);
    P('7', body(AIRB[i], g), [0.2, 0.2, 0.3]);
  }
  return { view: { dir: [1.1, 0.6, 1.2] } };
}
