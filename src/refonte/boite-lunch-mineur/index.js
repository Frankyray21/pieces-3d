// Boîte à lunch de mineur en tôle d'acier galvanisé, refaite à neuf d'après la photo du client (P01) et les cotes
// écrites dessus : 12 × 4 1/2 × 7 1/4 po. Relevé : RELEVE.md. Repère : x le long de la boîte, z vers l'observateur,
// y = 0 sous le caisson. Cotes en millimètres, modèle en mètres.
import { S, THREE, PI, matiere, bande, pose, fus, arrondi, rect, cercle, peau, lame, emboutie, tete, tigePlate, dense, courbe, retrait } from '../_racks/coffre.js';
import { grain } from '../_racks/grain.js';
import { toile, hasard } from '../_racks/plastique.js';
import { patine, avecPatine } from '../../models/patine-outils.js';

const M = 0.001, mm = (l) => l.map((p) => p.map((v) => v * M));
const L = 304.8, P = 114.3, H = 184.15; // cotes écrites sur la photo
const EP = 0.6, JOINT = 78, EPAULE = JOINT + 63, DESSUS = 50; // épaisseur et largeur du dessus : supposées
const RENTRE = 2.6; // le caisson est un peu plus court que le couvercle (photo : 1,4 mm à gauche, 3 mm à droite)
const SERTI = 4; // l'enveloppe s'arrête sous le bourrelet des bouts
const FERM = 95; // demi-entraxe des fermoirs

/**
 * Tôle brossée : traits d'outil très fins, couchés dans le sens de la longueur (sur les bouts : d'avant en arrière). Aucun nuage : la teinte
 * bouge à peine, les panneaux sont un peu bombés et c'est le reflet du studio qui passe du clair au sombre d'un bout à l'autre.
 */
const BROSSE = /* glsl */`
  vec2 oQ = gQ + ( gX ? 3.7 : gY ? 7.1 : 0.0 ) + step( 0.0, sP.z ) * 1.9;
  float bombe = gQ.x; // une façade n'est jamais tout à fait d'équerre : son reflet tombe près du milieu, pas au bout
  if ( ! gX && abs( sN.y ) < 0.3 ) bombe += 0.085 * sign( sP.z );
  sDelta -= vSurfM * gU * 0.95 * bombe;
  // Trois tailles de traits (1,4 mm, 0,45 mm, 0,16 mm de large, longs de 2 à 15 cm), chacune fondue dès qu'elle passe sous le pixel.
  vec3 bF = vec3( 720.0, 2200.0, 6200.0 );
  vec3 bT = vec3( gVal( oQ * vec2( 7.0, bF.x ) ) + gVal( oQ * vec2( 23.0, bF.x * 1.7 ) + 5.0 ) - 1.0, gVal( oQ * vec2( 26.0, bF.y ) + 3.0 ) - 0.5, gVal( oQ * vec2( 70.0, bF.z ) + 9.0 ) - 0.5 );
  bT *= 1.0 - smoothstep( vec3( 0.45 ), vec3( 1.5 ), gPx * bF );
  float bros = dot( bT, vec3( 0.5, 0.75, 0.8 ) );
  diffuseColor.rgb *= 1.0 + 0.11 * bros;
  roughnessFactor = clamp( roughnessFactor * ( 1.0 - 0.3 * bros ), 0.12, 1.0 );
  sDelta += vSurfM * gV * 0.035 * bros;
  // Marques de manutention : quelques traces grises de 3 à 9 mm, fondues, rares (photo : surtout en haut à gauche de la façade).
  vec2 tI = floor( oQ * 34.0 ), tF = fract( oQ * 34.0 ) - 0.5 - 0.45 * vec2( gHas( tI + 3.0 ) - 0.5, gHas( tI + 8.0 ) - 0.5 );
  float tR = 0.07 + 0.12 * gHas( tI + 13.0 ), tD = length( tF * vec2( 0.75, 1.15 ) ) / tR + 0.7 * ( gFbm( oQ * 260.0 ) - 0.5 );
  float tr = step( 0.86, gHas( tI + 21.0 ) ) * ( 1.0 - smoothstep( 0.25, 1.1, tD ) ) * ( 0.4 + 0.6 * gHas( tI + 27.0 ) );
  diffuseColor.rgb *= 1.0 - 0.075 * tr;
  roughnessFactor = min( 1.0, roughnessFactor + 0.05 * tr );
  // Éraflures : elles se groupent près des coins, du pied et autour des fermoirs.
  float coin = gX ? smoothstep( 0.036, 0.055, abs( sP.z ) ) : smoothstep( 0.115, 0.148, abs( sP.x ) );
  coin = max( coin, 1.0 - smoothstep( 0.008, 0.03, sP.y ) );
  if ( ! gX && ! gY && sP.z > 0.0 ) { vec2 fQ = vec2( abs( sP.x ) - 0.095, sP.y - 0.07 ); coin = max( coin, 1.0 - smoothstep( 0.022, 0.045, length( fQ ) ) ); }
  float ra = max( gRaies( oQ, 0.3, 0.3, 0.00005, vec2( 34.0, 90.0 ), gPx ), max( gRaies( oQ, 1.1, 0.22, 0.00004, vec2( 46.0, 80.0 ), gPx ), gRaies( oQ, -0.5, 0.26, 0.00004, vec2( 52.0, 110.0 ), gPx ) ) );
  ra *= coin * smoothstep( 0.4, 0.62, gFbm( oQ * 42.0 + 3.0 ) );
  diffuseColor.rgb *= 1.0 + 0.2 * ra;
  roughnessFactor = min( 1.0, roughnessFactor + 0.12 * ra );
  // Plis : la tôle a marqué en traits droits près du bas à droite et du bout du couvercle (photo).
  if ( ! gX && ! gY && sP.z > 0.0 ) {
    float bas = 1.0 - smoothstep( 0.066, 0.076, sP.y );
    float p1 = ( sP.x - 0.047 - 0.0012 * sin( sP.y * 90.0 ) ) / 0.0016, p2 = ( sP.x - 0.139 + 0.32 * ( sP.y - 0.1 ) ) / 0.0022;
    float e1 = exp( - p1 * p1 ) * bas * smoothstep( 0.004, 0.02, sP.y ), e2 = exp( - p2 * p2 ) * smoothstep( 0.08, 0.09, sP.y ) * ( 1.0 - smoothstep( 0.112, 0.13, sP.y ) );
    sDelta += vSurfM * gU * ( 0.06 * e1 * p1 * 1.6 + 0.045 * e2 * p2 * 1.6 );
    diffuseColor.rgb *= 1.0 - 0.03 * e1 - 0.03 * e2;
  }
  // Un peu de crasse au pied et dans le joint du couvercle.
  float cb = gX || ! gY ? max( exp( - sP.y / 0.004 ), 0.6 * exp( - abs( sP.y - 0.078 ) / 0.0022 ) ) : 0.0;
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.18, 0.15 ), 0.3 * cb * clamp( 0.45 + 1.1 * gFbm( oQ * 75.0 + 5.0 ), 0.0, 1.0 ) );`;
/** Métal brossé : la lumière s'étale en travers des traits et reste serrée le long ; onze regards sur le studio, inclinés de part et d'autre. */
const ETALE = /* glsl */`#if defined( RE_IndirectSpecular ) && defined( USE_ENVMAP )
if ( gl_FrontFacing ) {
  vec3 eT = vSurfM * ( sW.x >= sW.y && sW.x >= sW.z ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ) );
  vec3 eB = normalize( cross( geometryNormal, eT ) ), eH = vSurfM * vec3( 0.0, 1.0, 0.0 ), eS = vec3( 0.0 ); float eW = 0.0;
  if ( dot( eB, eH ) < 0.0 ) eB = - eB;
  float debout = 1.0 - smoothstep( 0.1, 0.5, abs( dot( geometryNormal, eH ) ) ); // faces debout : le reflet monte vers les lampes
  for ( int i = - 5; i <= 5; i ++ ) {
    float a = 0.155 * float( i ), k = exp( - 2.0 * a * a );
    eS += k * getIBLRadiance( geometryViewDir, normalize( geometryNormal + eB * ( a + 0.34 * debout ) ), 0.24 ); eW += k;
  }
  radiance = eS / eW * ( 1.0 + ( sW.x > 0.7 ? 0.25 : 0.62 ) * debout );
}
#endif`;
const REGLE_TOLE = { fs: 95, stretch: 0.05, fine: 0.004, cs: 2.2, wave: 0, rough: 0, tint: 0, env: 2.8, tache: 0 };
const tole = (nom, plus = {}) => grain(matiere(nom, { color: 0xe3e6e7, metalness: 0.82, roughness: 0.36, ...plus }, 'machined', REGLE_TOLE), 'lunch', BROSSE, ETALE);
const TOLE = tole('toleZinc');
// Charnière et ses rivets : acier zingué ordinaire, plus gris et plus lisse que la tôle.
const ACIER = tole('acierZingue', { color: 0xd6d8d8, metalness: 0.86, roughness: 0.3 });
const NICKEL = patine(matiere('nickel', { color: 0xd3cfc4, metalness: 0.86, roughness: 0.24 }, 'chrome', { env: 2.25, rough: 0.06, tint: 0.01, fs: 40, tache: 0 }),
  { arete: 0, eclats: 0, eraflures: 0.1, poussiere: 0.03, crasse: 0.16, f: 16, terre: 0x8f897c });
const CREUX = matiere('nickelCreux', { color: 0x85837c, metalness: 0.9, roughness: 0.4 }, 'chrome', { env: 1.2 });
const OMBRE = matiere('zincTerni', { color: 0x70767a, metalness: 0.45, roughness: 0.55 }, 'machined', { env: 0.9, tache: 0 }); // feuillure, derrière le joint

/**
 * Contour [z, y, rayon, fixe?] décalé vers l'intérieur de d (négatif : vers l'extérieur, sauf l'arête partant d'un point « fixe »). Autant
 * de points d'un décalage à l'autre : m par arête, n + 1 par coin.
 */
function decale(poly, d, m = 14, n = 6) {
  const N = poly.length, droites = poly.map((A, i) => { const B = poly[(i + 1) % N], l = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], k = d < 0 && A[3] ? 0 : d; return { p: [A[0] - u[1] * k, A[1] + u[0] * k], u }; });
  const coins = droites.map((b, i) => { const a = droites[(i + N - 1) % N], q = a.u[0] * b.u[1] - a.u[1] * b.u[0], t = ((b.p[0] - a.p[0]) * b.u[1] - (b.p[1] - a.p[1]) * b.u[0]) / q; return [a.p[0] + a.u[0] * t, a.p[1] + a.u[1] * t, Math.max(0.25, (poly[i][2] || 0.3) - d)]; });
  const c = arrondi(coins, 0, { n }), out = [];
  for (let i = 0; i < N; i++) {
    out.push(...c.slice(i * (n + 1), (i + 1) * (n + 1)));
    const A = out.at(-1), B = c[((i + 1) % N) * (n + 1)];
    for (let k = 1; k < m; k++) out.push([A[0] + ((B[0] - A[0]) * k) / m, A[1] + ((B[1] - A[1]) * k) / m]);
  }
  return out;
}
/** Petit bruit régulier (−1 à 1) : ce que la presse n'a pas aplati tout à fait. */
const ride = (i, g) => { const h = (k) => { const x = Math.sin(k * 127.1 + g * 311.7) * 43758.5453; return x - Math.floor(x); }, a = Math.floor(i), f = i - a, u = f * f * (3 - 2 * f); return (h(a) * (1 - u) + h(a + 1) * u) * 2 - 1; };
/**
 * Bout serti : la joue, en creux, et le bord replié tout le tour, qui la pince : bourrelet écrasé de 5 mm sur le bout, à peine en saillie
 * sur les faces, chant mince vers la joue, un peu froissé aux changements d'angle. poly : contour hors tout, sens direct ; s : côté.
 */
function bout(poly, s, x) {
  const m = 14, n = 6, anneau = (r, d, froisse = 0) => decale(poly, d, m, n).map(([z, y], i) => {
    const coin = Math.exp(-(((i % (m + n)) - n / 2) ** 2) / 9), k = froisse * (0.35 + 1.1 * coin);
    return [s * (x - r - 0.12 * k * ride(i * 0.45, 3 + s) - 0.1 * k * coin) * M, (y + 0.1 * k * ride(i * 0.6, 7 + s)) * M, z * M];
  });
  const serti = [[4.6, 0], [4.1, -0.1], [3.4, -0.24], [2.6, -0.3], [1.8, -0.28], [1.1, -0.16], [0.6, 0.06], [0.25, 0.4], [0.06, 0.85], [0, 1.4], [0, 2.8], [0.02, 4], [0.12, 4.5], [0.34, 4.8], [0.62, 4.9], [1.35, 4.92]];
  return fus(peau(serti.map(([r, d], i) => anneau(r, d, i ? 1 : 0)), TOLE, { pli: 0.55, bouts: [false, false] }), peau([[1.2, 0.7], [1.2, 2], [1.8, 2], [1.8, 0.7]].map(([r, d]) => anneau(r, d)).slice(1, 3), TOLE));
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

/** Marque du fabricant frappée dans la tôle, en haut à gauche de la façade : deux lignes de lettres de 2,6 mm (lecture probable). */
const FRAPPE = { l: 30, h: 10, x: -121.4, y: 118 };
const frappe = (creux) => toile(`lunch-estampe-${creux ? 'relief' : 'teinte'}`, 960, 320, (g, W, Q) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, Q);
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '700 98px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  const h = hasard(56);
  for (const [mots, y] of [['L. MAY MFG.', 96], ['SUDBURY, ONT.', 226]]) {
    const k = 800 / g.measureText(mots).width; let x = 80;
    for (const c of mots) { // poinçons séparés : enfoncement et aplomb un peu inégaux
      const w = g.measureText(c).width * k, f = 0.45 + 0.55 * h(); g.save(); g.translate(x, y + 5 * (h() - 0.5)); g.rotate(0.05 * (h() - 0.5)); g.scale(k * 0.94, 1);
      for (const [e, a] of creux ? [[9, 0.25], [4, 0.45], [0, 1]] : [[0, 0.24]]) { g.fillStyle = g.strokeStyle = `rgba(0,0,0,${a * f})`; g.lineWidth = e; g.lineJoin = 'round'; if (e) g.strokeText(c, 0, 0); else g.fillText(c, 0, 0); }
      g.restore(); x += w;
    }
  }
}, { couleur: !creux });
let TOLE_FRAPPEE = null;
function estampe() {
  TOLE_FRAPPEE ||= tole('toleFrappee', { map: frappe(false), bumpMap: frappe(true), bumpScale: 0.00022 });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(FRAPPE.l * M, FRAPPE.h * M), TOLE_FRAPPEE);
  o.position.set(FRAPPE.x * M, FRAPPE.y * M, (P / 2 + 0.03) * M);
  return o;
}

function caisson() {
  const l = L - 2 * RENTRE, z = P / 2 - 0.7, h = JOINT - 0.2;
  const U = enveloppe([[z - EP / 2, h], [z - EP / 2, EP / 2, 2.6], [-z + EP / 2, EP / 2, 2.6], [-z + EP / 2, h]], l - 2 * SERTI);
  // Feuillure intérieure : bande qui monte de 3 mm dans le couvercle et ferme le joint.
  const f = (s) => S.box((l - 0.9) * M, 12 * M, EP * M, OMBRE, { pos: [0, (JOINT - 3) * M, s * (z - EP * 1.5 - 0.02) * M] });
  const fb = (s) => S.box(EP * M, 12 * M, (2 * z - 1.9) * M, OMBRE, { pos: [s * (l / 2 - 0.75) * M, (JOINT - 3) * M, 0] });
  const c = [[-z, 0, 2.6, true], [z, 0, 2.6], [z, h, 0.5, true], [-z, h, 0.5]]; // rien ne dépasse au fond ni au joint
  return fus(U, f(1), f(-1), fb(1), fb(-1), bout(c, 1, l / 2), bout(c, -1, l / 2));
}
function couvercle() {
  const z = P / 2, d = DESSUS / 2, y0 = JOINT + 0.35, e = EP / 2;
  const A = enveloppe([[z - e, y0], [z - e, EPAULE - 0.2, 2.8], [d - 0.2, H - e, 2.8], [-d + 0.2, H - e, 2.8], [-z + e, EPAULE - 0.2, 2.8], [-z + e, y0]], L - 2 * SERTI);
  const c = [[-z, y0, 0.5, true], [z, y0, 0.5], [z, EPAULE, 2.8], [d, H, 2.8], [-d, H, 2.8], [-z, EPAULE, 2.8]];
  return fus(A, bout(c, 1, L / 2), bout(c, -1, L / 2), estampe());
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
    g.push(emboutie(mm(rect(-lg / 2, y0, lg / 2, y1, 1.2, 3)), 0.9 * M, 0.4 * M, ACIER));
    for (let i = 0; i < 6; i++) g.push(tete(1.7 * M, [(-lg / 2 + 15 + (i * (lg - 30)) / 5) * M, ((y0 + y1) / 2) * M, 0.8 * M], ACIER));
  }
  const n = 15, p = lg / n;
  for (let i = 0; i < n; i++) g.push(S.cyl(2.5 * M, (p - 0.5) * M, ACIER, { axis: 'x', seg: 20, pos: [(-lg / 2 + p * (i + 0.5)) * M, JOINT * M, 2.2 * M] }));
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
