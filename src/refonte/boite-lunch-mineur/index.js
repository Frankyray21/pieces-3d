// Boîte à lunch de mineur en tôle d'acier galvanisé, refaite à neuf d'après la photo du client (P01) et les cotes
// écrites dessus : 12 × 4 1/2 × 7 1/4 po. Relevé : RELEVE.md. Repère : x le long de la boîte, z vers l'observateur,
// y = 0 sous le caisson. Cotes en millimètres, modèle en mètres.
import { S, THREE, PI, matiere, bande, pose, fus, arrondi, rect, cercle, peau, lame, emboutie, tete, tigePlate, dense, courbe, retrait } from '../_racks/coffre.js';
import { grain } from '../_racks/grain.js';
import { patine, avecPatine } from '../../models/patine-outils.js';

const M = 0.001, mm = (l) => l.map((p) => p.map((v) => v * M));
const L = 304.8, P = 114.3, H = 184.15; // cotes écrites sur la photo
const EP = 0.6, JOINT = 78, EPAULE = JOINT + 63, DESSUS = 50; // épaisseur et largeur du dessus : supposées
const RENTRE = 1.4; // le caisson est un peu plus court que le couvercle
const FERM = 95; // demi-entraxe des fermoirs

// Zinc satiné, brossé finement dans le sens de la longueur ; nickel poli des ferrures, un peu chaud et plus foncé que la tôle.
const TOLE = grain(matiere('toleZinc', { color: 0xdfe4e6, metalness: 0.5, roughness: 0.38 }, 'machined', { fs: 95, stretch: 0.05, fine: 0.018, cs: 2.2, wave: 0.0015, rough: 0.05, tint: 0.02, env: 1.45, tache: 0.4 }), 'lunch', /* glsl */`
  // Tôle mince : panneaux à peine bombés, petits creux et bosses de 2 à 6 cm qui font bouger les reflets.
  vec2 oQ = gQ + ( gX ? 3.7 : gY ? 7.1 : 0.0 ) + step( 0.0, sP.z ) * 1.9;
  vec2 pe = gPente( oQ * 26.0 );
  sDelta += vSurfM * ( gU * ( 0.016 * pe.x - 0.6 * gQ.x * ( gX ? 0.0 : 1.0 ) ) + gV * 0.012 * pe.y );
  float g0 = gFbm( oQ * 17.0 ) - 0.5, g1 = gFbm( oQ * 75.0 + 5.0 ) - 0.5;
  // Mouchetures du laminage : paillettes couchées de 1 à 2 mm, serrées par endroits.
  float pl = smoothstep( 0.5, 0.85, 0.5 * gVal( mat2( 0.96, 0.28, -0.28, 0.96 ) * oQ * vec2( 560.0, 1300.0 ) ) + 0.5 * gVal( mat2( 0.91, -0.41, 0.41, 0.91 ) * oQ * vec2( 830.0, 1900.0 ) ) ) * smoothstep( -0.03, 0.17, g0 + 0.3 * g1 ) * ( 1.0 - smoothstep( 0.0005, 0.0014, gPx ) );
  diffuseColor.rgb *= 1.0 + 0.07 * g0 + 0.05 * g1 + 0.055 * pl;
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + 0.22 * g0 + 0.16 * g1 - 0.2 * pl ), 0.12, 1.0 );
  // Traces de main ternes, bord mangé par le grain.
  float tm = smoothstep( 0.07, 0.17, gFbm( oQ * vec2( 11.0, 15.0 ) + 31.0 ) - 0.5 + 0.35 * g1 );
  diffuseColor.rgb *= 1.0 - 0.028 * tm;
  roughnessFactor = min( 1.0, roughnessFactor + 0.04 * tm );
  // Petits coups : creux de 1 à 3 mm, rares, sombres d'un côté et clairs de l'autre.
  vec2 cI = floor( oQ * 38.0 ), cF = fract( oQ * 38.0 ) - 0.5 - 0.5 * vec2( gHas( cI + 3.0 ) - 0.5, gHas( cI + 8.0 ) - 0.5 );
  float cR = 0.02 + 0.045 * pow( gHas( cI + 13.0 ), 2.0 ), cO = step( 0.93, gHas( cI + 21.0 ) ), cD = length( cF * vec2( 0.8, 1.2 ) ) / cR;
  float cr = cO * ( 1.0 - smoothstep( 0.5, 1.2, cD ) );
  sDelta += vSurfM * ( ( gU * cF.x + gV * cF.y ) / cR * 0.35 * cr );
  diffuseColor.rgb *= 1.0 - 0.24 * cr;
  // Plis : la tôle a marqué en traits droits près du bas à droite et du bout du couvercle (photo) ; raies fines ailleurs.
  if ( ! gX && ! gY && sP.z > 0.0 ) {
    float bas = 1.0 - smoothstep( 0.066, 0.076, sP.y );
    float p1 = ( sP.x - 0.047 - 0.0012 * sin( sP.y * 90.0 ) ) / 0.0016, p2 = ( sP.x - 0.139 + 0.32 * ( sP.y - 0.1 ) ) / 0.0022;
    float e1 = exp( - p1 * p1 ) * bas * smoothstep( 0.004, 0.02, sP.y ), e2 = exp( - p2 * p2 ) * smoothstep( 0.08, 0.09, sP.y ) * ( 1.0 - smoothstep( 0.112, 0.13, sP.y ) );
    sDelta += vSurfM * gU * ( 0.09 * e1 * p1 * 1.6 + 0.085 * e2 * p2 * 1.6 );
    diffuseColor.rgb *= 1.0 - 0.05 * e1 - 0.05 * e2;
  }
  float ra = max( gRaies( oQ, 0.12, 0.08, 0.00006, vec2( 22.0, 48.0 ), gPx ), gRaies( oQ, 1.1, 0.03, 0.00005, vec2( 30.0, 55.0 ), gPx ) );
  diffuseColor.rgb *= 1.0 + 0.13 * ra;
  // Un peu de crasse au pied et dans le joint du couvercle.
  float cb = gX || ! gY ? max( exp( - sP.y / 0.004 ), 0.6 * exp( - abs( sP.y - 0.078 ) / 0.0022 ) ) : 0.0;
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.18, 0.15 ), 0.3 * cb * clamp( 0.7 + 2.0 * g1 + g0, 0.0, 1.0 ) );`);
const NICKEL = patine(matiere('nickel', { color: 0xd3cfc4, metalness: 0.86, roughness: 0.24 }, 'chrome', { env: 2.25, rough: 0.06, tint: 0.01, fs: 40, tache: 0 }),
  { arete: 0, eclats: 0, eraflures: 0.1, poussiere: 0.03, crasse: 0.16, f: 16, terre: 0x8f897c });
const CREUX = matiere('nickelCreux', { color: 0x85837c, metalness: 0.9, roughness: 0.4 }, 'chrome', { env: 1.2 });
const OMBRE = matiere('zincTerni', { color: 0x70767a, metalness: 0.45, roughness: 0.55 }, 'machined', { env: 0.9, tache: 0 }); // feuillure, derrière le joint

/**
 * Flanc : tôle de 0,6 mm logée dans l'enveloppe, bord plié d'un rayon serré. La tranche de l'enveloppe, qui le dépasse
 * d'un tiers de millimètre, dessine le mince liseré de la photo. Contour hors tout [z, y] dans le sens direct ; x : bout.
 */
function bout(c, s, x) {
  const o = emboutie(mm(retrait(dense([...c, c[0]], 6).slice(0, -1), EP * 0.9)), 1.2 * M, 0.9 * M, TOLE);
  return fus(pose(o, [s * (x - 1.5) * M, 0, 0], [0, s * PI / 2, 0]));
}
/** Tôle pliée à bouts francs : la tranche de 0,6 mm reste nette, sans chanfrein qui creuserait une rainure au liseré. */
function enveloppe(pts, lg) {
  const sh = new THREE.Shape(bande(arrondi(mm(pts), 0, { ferme: false, n: 8 }), EP * M).map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: lg * M, bevelEnabled: false });
  g.translate(0, 0, (-lg * M) / 2);
  const o = new THREE.Mesh(S.creaseNormals(g, 0.5), TOLE);
  o.rotation.y = -PI / 2;
  return fus(o);
}
const miroirZ = (c) => c.map(([z, y]) => [-z, y]).reverse();

function caisson() {
  const l = L - 2 * RENTRE, z = P / 2 - 0.7, h = JOINT - 0.2;
  const U = enveloppe([[z - EP / 2, h], [z - EP / 2, EP / 2, 2.6], [-z + EP / 2, EP / 2, 2.6], [-z + EP / 2, h]], l);
  // Feuillure intérieure : bande qui monte de 3 mm dans le couvercle et ferme le joint.
  const f = (s) => S.box((l - 0.9) * M, 12 * M, EP * M, OMBRE, { pos: [0, (JOINT - 3) * M, s * (z - EP * 1.5 - 0.02) * M] });
  const fb = (s) => S.box(EP * M, 12 * M, (2 * z - 1.9) * M, OMBRE, { pos: [s * (l / 2 - 0.75) * M, (JOINT - 3) * M, 0] });
  const c = arrondi([[-z, 0, 2.6], [z, 0, 2.6], [z, h], [-z, h]], 0, { n: 5 });
  return fus(U, f(1), f(-1), fb(1), fb(-1), bout(c, 1, l / 2), bout(miroirZ(c), -1, l / 2));
}
function couvercle() {
  const z = P / 2, d = DESSUS / 2, y0 = JOINT + 0.35, e = EP / 2;
  const A = enveloppe([[z - e, y0], [z - e, EPAULE - 0.2, 2.8], [d - 0.2, H - e, 2.8], [-d + 0.2, H - e, 2.8], [-z + e, EPAULE - 0.2, 2.8], [-z + e, y0]], L);
  const c = arrondi([[-z, y0], [z, y0], [z, EPAULE, 2.8], [d, H, 2.8], [-d, H, 2.8], [-z, EPAULE, 2.8]], 0, { n: 5 });
  return fus(A, bout(c, 1, L / 2), bout(miroirZ(c), -1, L / 2));
}

/** Poignée : tige cintrée d'une pièce, aplatie dans la main, bouts couchés dans les deux pattes. */
function poignee() {
  const c = dense(arrondi([[-76, 5], [-56, 5, 12], [-28, 41.5, 26], [28, 41.5, 26], [56, 5, 12], [76, 5]], 0, { ferme: false, n: 14 }), 3);
  const prise = (s) => { const t = Math.min(1, Math.max(0, (0.24 - Math.abs(s - 0.5)) / 0.1)); return t * t * (3 - 2 * t); };
  return tigePlate(mm(c), (s) => (4.2 + 1.2 * prise(s)) * M, (s) => (4.4 + 3 * prise(s)) * M, NICKEL, 24);
}
/** Patte : coquille emboutie, arrondie au bout, ouverte vers la poignée. s : côté. */
function patte(s) {
  const an = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, x = 81.5 - 20 * t, k = Math.min(1, t / 0.42), h = 0.6 + 10.4 * Math.sin(k * PI / 2) ** 0.75, w = 5.4 + 2.8 * Math.sin(k * PI / 2);
    const q = i === 16 ? 1.05 : 1;
    an.push(Array.from({ length: 19 }, (_, j) => { const a = (j / 18) * PI, c = Math.cos(a), si = Math.sin(a); return [x * M, h * q * Math.abs(si) ** 0.7 * M, Math.sign(c) * Math.abs(c) ** 0.7 * w * q * M]; }));
  }
  const semelle = emboutie(mm(arrondi([[60.5, -11], [79, -10, 6], [83.5, 0, 8], [79, 10, 6], [60.5, 11]], 1, { n: 5 })), 1 * M, 0.6 * M, NICKEL);
  const g = fus(peau(an.map((r) => r.slice().reverse()), NICKEL, { pli: 0.7 }),
    pose(semelle, [0, 0, 0], [-PI / 2, 0, 0]),
    S.cyl(4.9 * M, 0.5 * M, CREUX, { axis: 'x', seg: 24, pos: [61.4 * M, 5 * M, 0] }),
    ...[-1, 1].map((k) => pose(tete(1.5 * M, [0, 0, 0], NICKEL), [70 * M, 0.9 * M, k * 9.4 * M], [-PI / 2, 0, 0])));
  return s < 0 ? fus(pose(g, [0, 0, 0], [0, PI, 0])) : g;
}

const symetrique = (d) => [...d, ...d.filter(([x]) => x > 0.01).map(([x, y]) => [-x, y]).reverse()];
/** Gâche : ogive emboutie à bord roulé, deux rivets dans leur cuvette, ergot qui retient la boucle. y = 0 au joint. */
function gache() {
  const c = symetrique([...arrondi([[0, 0.5], [18.7, 0.5, 3], [18.7, 6]], 0, { ferme: false, n: 6 }), ...courbe([[18.7, 10.2], [17.7, 12.4], [14, 14.8], [10.6, 17.7], [7.2, 21.4], [3.8, 23.7], [0, 24.4]], 30)]);
  const plaque = emboutie(mm(c), 1.9 * M, 1.3 * M, NICKEL, { trous: [[-12.3, 8.7, 3.2], [12.3, 8.7, 3.2]].map((t) => t.map((v) => v * M)), cuv: 1.1 * M, riv: 2.2 * M });
  const st = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, y = -1.2 + 8 * t, z = 1.6 + 4.6 * Math.sin(Math.min(1, t * 1.5) * PI / 2) - 0.6 * t;
    st.push({ p: [y * M, z * M], w: (t < 0.45 ? 5 : 5 * Math.sqrt(Math.max(0.02, 1 - ((t - 0.45) / 0.55) ** 2))) * M });
  }
  return fus(plaque, lame(st, 1.2 * M, NICKEL));
}
/** Fermoir : platine, chape, levier à bec et boucle de fil passée derrière l'ergot. y = 0 au joint. */
function fermoir() {
  const c = symetrique([...courbe([[0, -39.6], [4.4, -39.2], [7.6, -37.4], [10.8, -33.4], [13, -28.6], [14, -23.8], [15.9, -20], [18.4, -16.2], [18.6, -13]], 36), ...arrondi([[18.6, -10], [18.6, -0.7, 3], [0, -0.7]], 0, { ferme: false, n: 6 })]);
  const plaque = emboutie(mm(c), 1.9 * M, 1.3 * M, NICKEL, { trous: [[-13, -6.8, 3], [13, -6.8, 3]].map((t) => t.map((v) => v * M)), cuv: 1.1 * M, riv: 2.1 * M });
  const st = (l) => l.map(([y, z, w]) => ({ p: [y * M, z * M], w: w * M }));
  const chape = lame(st([[-2.6, 1.6, 5.2], [-2.9, 3.6, 5.3], [-3.7, 4.9, 5.4], [-5, 5.5, 5.4], [-8, 5.5, 5.4], [-9.4, 4.8, 5.4], [-10.2, 3.4, 5.3], [-10.4, 1.7, 5.2]]), 1.1 * M, NICKEL);
  const levier = lame(st([[-11.4, 2.2, 4.3], [-11.8, 4, 4.4], [-12.8, 5.4, 4.6], [-14.4, 6.2, 4.8], [-17, 6.5, 5.1], [-20, 6.3, 5.8], [-23, 6, 6.05], [-28, 5.4, 6.05], [-33, 4.7, 6.05], [-34.8, 4.4, 6.05], [-35.6, 4.5, 6], [-37, 5.2, 5.6], [-38.8, 6.3, 4.6], [-40.2, 7.2, 3.1], [-41.2, 7.9, 1.2]]), 1.2 * M, NICKEL);
  const oreille = (s) => fus(S.cyl(2.3 * M, 1.7 * M, NICKEL, { axis: 'x', seg: 20, pos: [s * 5.6 * M, -18.4 * M, 4 * M] }), S.cyl(1 * M, 2.6 * M, NICKEL, { axis: 'x', seg: 14, pos: [s * 5.8 * M, -18.4 * M, 4 * M] }));
  // Boucle : fil de 2,3 mm, bouts repliés sous le levier.
  const w = 8.3, y0 = 0.9, arc = cercle(0, y0, w, 18, 0, PI);
  const demi = arrondi([[4.6, -21.8], [w, -21.8, 3.6], [w, y0]], 0, { ferme: false, n: 6 }).slice(0, -1);
  const fil = [...demi, ...arc, ...demi.map(([x, y]) => [-x, y]).reverse()];
  const boucle = S.tube(dense(fil, 2).map(([x, y]) => [x * M, y * M, (y > 0 ? 3.1 : 3.1 - 0.012 * y) * M]), 1.15 * M, NICKEL, { sharp: true, seg: 130, radial: 12 });
  return fus(plaque, chape, levier, oreille(1), oreille(-1), boucle);
}

/** Charnière continue du dos (supposée) : deux ailes rivetées, nœuds alternés sur la broche. */
function charniere() {
  const lg = 250, g = [];
  for (const [y0, y1] of [[JOINT + 1.2, JOINT + 12.5], [JOINT - 12.5, JOINT - 1.2]]) {
    g.push(emboutie(mm(rect(-lg / 2, y0, lg / 2, y1, 1.2, 3)), 0.9 * M, 0.4 * M, TOLE));
    for (let i = 0; i < 6; i++) g.push(tete(1.7 * M, [(-lg / 2 + 15 + (i * (lg - 30)) / 5) * M, ((y0 + y1) / 2) * M, 0.8 * M], TOLE));
  }
  const n = 15, p = lg / n;
  for (let i = 0; i < n; i++) g.push(S.cyl(2.5 * M, (p - 0.5) * M, TOLE, { axis: 'x', seg: 20, pos: [(-lg / 2 + p * (i + 0.5)) * M, JOINT * M, 2.2 * M] }));
  g.push(S.cyl(1.1 * M, (lg + 1) * M, NICKEL, { axis: 'x', seg: 12, pos: [0, JOINT * M, 2.2 * M] }));
  return fus(pose(fus(g), [0, 0, -P / 2 * M], [0, PI, 0]));
}

function P01(api) {
  const zf = P / 2 * M, j = JOINT * M;
  api.part('1', caisson(), [0, 0, 0]);
  api.part('2', couvercle(), [0, 0.09, 0]);
  api.part('3', pose(poignee(), [0, H * M, 0]), [0, 0.19, 0]);
  [-1, 1].forEach((s, i) => api.part('4', pose(patte(s), [0, H * M, 0]), [0, 0.15, 0], { noLabel: i > 0 }));
  api.part('5', charniere(), [0, 0, -0.08]);
  [-1, 1].forEach((s, i) => {
    api.part('6', pose(fermoir(), [s * FERM * M, j, zf - 0.7 * M]), [0, 0, 0.09], { noLabel: i > 0 });
    api.part('7', pose(gache(), [s * FERM * M, j, zf]), [0, 0.09, 0.05], { noLabel: i > 0 });
    api.part('8', fus(tete(2.6 * M, [s * 84 * M, 102.5 * M, zf], NICKEL, 0.5)), [0, 0.09, 0.03], { noLabel: i > 0 });
  });
  return { view: { dir: [-0.45, 0.42, 1.3] } };
}

export default { P01: avecPatine(P01) };
export const refonte = {
  date: '2026-12-22',
  sources: 'Photo du client (P01), vue de face, et ses cotes écrites : 12 × 4 1/2 × 7 1/4 po',
};
