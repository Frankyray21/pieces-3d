// Patine d'une machine réelle : couche de shader posée par-dessus la peinture et l'usure du site (src/viewer/usure.js), réglée
// par unité et par repère d'après les photos. Elle lit le volume de _patine/volume.js pour la machine entière (plis, pieds, coulures,
// huile des raccords) et la hauteur au-dessus du sol (bas gras et boueux), sans ajouter un triangle.
// Tout est calculé dans le repère de la machine au repos : une pièce éclatée garde sa saleté.
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';
import { bruit, Volume } from '../_patine/volume.js';

const NEUTRE = {
  creux: 0,        // crasse brune dans les plis, au ras des boulons et des cordons, 0 à 1
  dessus: 0,       // poussière sur les plats, amassée au pied de ce qui s'y dresse
  poussiere: 0x8d877c,
  boue: 0,         // bas de la machine : acier brun-noir gras, taché de boue humide, 0 à 1
  hautBoue: 0.4,   // hauteur (m) où il s'éteint
  teinteBoue: 0x4a3c2c,
  graisse: 0,      // graisse sombre autour des foyers (mandrin, paliers…) et des raccords
  aretes: 0,       // arêtes et portées usées au métal
  eraflures: 0,    // éraflures couchées le long de l'axe de la machine, par paquets
  ecailles: 0,     // peinture partie, des arêtes surtout, 0 à 1
  sousPeinture: 0x6b4124, // couleur sous les éclats
  coulures: 0,     // traînées sous les boulons, raccords et rebords
  lustre: 0.5,     // brillance qui varie d'une place à l'autre
  terni: 0,        // métal nu (boulons, axes) terni
  fine: 0.3,       // pellicule de poussière fine sur toute la peinture, 0 à 1 (égale, sans nuages)
  encrasse: 0,     // vieille peinture encrassée : film gras brun foncé, des plis et du bas vers le milieu des faces
  mains: 0,        // traces de mains et de gants le long des chants et au bord des trous
};

// ------------------------------------------------------------------ volume : creux, pieds, coulures, huile
const SOUPLE = /^(hose|boyau|gaine|ruban|caoutchouc|tresse|spirale|toile|braid|planches|inscription)/i;
/** Volume de _patine (R plis, G eau sale qui descend, B pied de ce qui se dresse, A huile des raccords) des objets, dans le repère de ref. */
function volume(objets, ref) {
  const inv = new THREE.Matrix4().copy(ref.matrixWorld).invert(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), l = [], b = new THREE.Box3(), q = new THREE.Box3();
  for (const p of objets) p.traverse((o) => {
    if (!o.isMesh || !o.visible || o.userData.isEdges || Array.isArray(o.material) || o.material.transparent || /^planches/.test(o.material.name) || !o.geometry.attributes.position?.array) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (o.isInstancedMesh) o.computeBoundingBox();
    q.copy(o.isInstancedMesh ? o.boundingBox : o.geometry.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld));
    if (p.userData.partRef != null) b.union(q);
    l.push(o);
  });
  if (b.isEmpty()) return null;
  const vol = new Volume(b); let W = new Float32Array(1 << 16);
  for (const o of l) {
    const g = o.geometry, P = g.attributes.position, a = P.array, n = P.count, e = M.multiplyMatrices(inv, o.matrixWorld).elements;
    vol.marque = SOUPLE.test(o.material.name) ? 2 : o.material.metalness >= 0.4 && g.boundingBox.min.distanceTo(g.boundingBox.max) < 0.16 ? 4 : 0;
    if (P.isInterleavedBufferAttribute) continue;
    if (o.isInstancedMesh) {
      const pas = Math.max(1, Math.ceil(n / 60));
      for (let i = 0; i < o.count; i++) { const f = I.fromArray(o.instanceMatrix.array, i * 16).premultiply(M).elements; for (let v = 0; v < n; v += pas) { const x = a[v * 3], y = a[v * 3 + 1], z = a[v * 3 + 2]; vol.point(f[0] * x + f[4] * y + f[8] * z + f[12], f[1] * x + f[5] * y + f[9] * z + f[13], f[2] * x + f[6] * y + f[10] * z + f[14]); } }
      continue;
    }
    if (W.length < n * 3) W = new Float32Array(n * 4);
    for (let i = 0; i < n * 3; i += 3) { const x = a[i], y = a[i + 1], z = a[i + 2]; W[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; W[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; W[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    vol.semer(W, g.index?.array, (g.index ? g.index.count : n) / 3);
  }
  return { tex: vol.texture(), min: vol.min.clone(), inv: new THREE.Vector3(1 / (vol.nx * vol.pas), 1 / (vol.ny * vol.pas), 1 / (vol.nz * vol.pas)) };
}

// ------------------------------------------------------------------ shader
const VERT_PARS = /* glsl */`#include <common>
uniform mat4 uPtM;
varying vec3 vPtP;
varying vec3 vPtN;`;
const VERT = /* glsl */`#include <project_vertex>
{ vec4 ptQ = vec4( transformed, 1.0 ); vec3 ptR = objectNormal;
#ifdef USE_INSTANCING
  ptQ = instanceMatrix * ptQ; ptR = mat3( instanceMatrix ) * ptR;
#endif
  mat4 ptM = uPtM * modelMatrix; vPtP = ( ptM * ptQ ).xyz; vPtN = mat3( ptM ) * ptR; }`;
const FRAG_PARS = /* glsl */`varying vec3 vPtP;
varying vec3 vPtN;
uniform highp sampler3D uPtVol, uPtBruit;
uniform vec3 uPtMin, uPtInv, uPtAxe, uPtCP, uPtCB, uPtCS;
uniform vec3 uPtFin;   // pellicule, 1 : peinture, encrassement
uniform vec4 uPtA, uPtB, uPtC, uPtF[ 6 ];
float ptMetal = 0.0, ptVernis = 1.0, ptNet = 0.0;
float ptT( float seuil, float flou, float v ) { return smoothstep( seuil - flou, seuil + flou, v ); }`;
// uPtA : creux, dessus, arêtes, éraflures ; uPtB : boue, hauteur, graisse, écailles ; uPtC : coulures, lustre, terni, mains.
// Règle : rien de flou au milieu d'une tôle. Chaque saleté part d'un endroit (pli, boulon, arête, dessus, bas) et son bord est rongé par le grain.
const FRAG = /* glsl */`
{
  vec3 pN = normalize( vPtN ) * ( gl_FrontFacing ? 1.0 : -1.0 ), P = vPtP;
  float face = gl_FrontFacing ? 1.0 : 0.0, nu = step( 0.5, metalness ), haut = P.y;
  float dessus = smoothstep( 0.45, 0.95, pN.y ), debout = 1.0 - smoothstep( 0.35, 0.8, abs( pN.y ) );
  // Les nuages et la poussière déjà posés par le site s'effacent : la saleté d'ici les remplace.
  // Seulement sur la peinture : le métal nu, le plastique et le caoutchouc gardent l'usure du site.
  if ( uPtFin.y > 0.5 ) {
    ptNet = 1.0;
    diffuseColor.rgb = diffuse; roughnessFactor = roughness;
    #ifdef PT_USURE
      usCC = 1.0;
    #endif
    #ifdef SURF_PEINT
      sTerni = 0.0;
    #endif
    sBlot *= 0.25;
  }
  vec3 col = diffuseColor.rgb; float ru = roughnessFactor;
  // Bruit à cinq échelles, chacune dans un repère tourné autrement : aucun dessin ne revient.
  vec3 Q = mat3( 0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6 ) * P, O = mat3( 0.7717, 0.6172, 0.1543, -0.1543, 0.4166, -0.8959, -0.6172, 0.6676, 0.4166 ) * P;
  vec4 a0 = texture( uPtBruit, Q * 0.37 + 0.13 ), a1 = texture( uPtBruit, O * 1.07 + 0.41 ), a2 = texture( uPtBruit, Q.zxy * 3.7 + 0.77 ), a3 = texture( uPtBruit, O.yzx * 11.3 + 0.29 ), a4 = texture( uPtBruit, Q.yxz * 27.0 + 0.53 );
  float nL = a0.r * 0.6 + a1.g * 0.4, nM = a1.b * 0.4 + a2.r * 0.6, nF = a2.a * 0.45 + a3.b * 0.55, nG = a3.a * 0.45 + a4.a * 0.55;
  float px = max( length( dFdx( P ) ), length( dFdy( P ) ) ), flou = clamp( 0.05 + px * 40.0, 0.05, 0.4 );
  #ifdef PT_BORD
    float bord = min( min( vUsure.x, vUsure.y ), vUsure.z ) * 2.0;
    if ( max( max( vUsure.x, vUsure.y ), vUsure.z ) <= 0.0 ) bord = 2.0;
  #else
    float bord = 2.0;
  #endif
  // Sur une face ronde, un long triangle sur deux ne touche la rive que par sa pointe : la distance au bord y saute d'une facette à
  // l'autre et dessine des dents. Les effets larges (encrassement, mains) n'y suivent donc que les plis.
  float plat = 1.0 - smoothstep( 0.6, 2.0, length( fwidth( normalize( vPtN ) ) ) / max( px, 1e-5 ) );
  // Encombrement à 3,6 et 8,5 cm devant la face : zéro au milieu d'une tôle, un au fond d'un pli.
  vec3 V = ( P - uPtMin ) * uPtInv;
  vec4 v1 = texture( uPtVol, V + pN * uPtInv * 0.036 ), v2 = texture( uPtVol, V + pN * uPtInv * 0.085 );
  float creux = clamp( smoothstep( 0.26, 0.62, v1.r ) * 0.75 + smoothstep( 0.04, 0.4, v2.r ) * 0.45, 0.0, 1.0 );

  // Laque : la teinte bouge à peine, c'est le reflet qui change d'une place à l'autre ; plus sourde au fond des plis.
  float lus = uPtC.y * ( 1.0 - 0.5 * nu ), film = ptT( 0.56, 0.05, a0.g * 0.35 + a1.r * 0.4 + a2.g * 0.15 + nF * 0.1 );
  col *= 1.0 + lus * ( 0.05 * ( nL - 0.5 ) + 0.03 * ( nG - 0.5 ) - 0.07 * film );
  ru = clamp( ru * ( 1.0 + lus * ( 0.35 * ( nM - 0.5 ) + 0.25 * ( nF - 0.5 ) - 0.3 * film ) ), min( ru, 0.26 ), 1.0 );
  // Pellicule de poussière fine : égale partout, à peine grise, qui ne fait pas de nuages ; piquée de grains plus serrés vers les plis et les arêtes.
  col = mix( col, col * vec3( 0.62, 0.72, 0.72 ) + uPtCP * 0.035, uPtFin.x * ( 1.0 - nu ) );
  float mate = clamp( uPtFin.x * 0.3 + dessus * uPtA.y * 0.85, 0.0, 0.92 ) * ( 1.0 - nu ); ru = mix( ru, 0.7, mate ); ptVernis *= 1.0 - mate;   // poussière à plat : plus de reflet blanc du plafond
  float se0 = uPtFin.x * ( 0.2 + 0.35 * creux + 0.16 * exp( - bord * 18.0 ) + 0.25 * ( nL - 0.5 ) + 0.3 * ( nM - 0.5 ) );
  float pq = smoothstep( 0.93 - se0 - flou, 0.93 - se0 + flou, a3.a * 0.45 + a4.a * 0.55 + 0.1 ) * face * ( 1.0 - nu );
  col = mix( col, uPtCP * 0.55 + col * 0.25, 0.6 * pq ); ru = mix( ru, 0.8, 0.6 * pq ); ptVernis *= 1.0 - 0.5 * pq;
  // Métal terni.
  float te = clamp( uPtC.z * nu * ( 0.7 + 0.6 * nM ), 0.0, 0.92 );
  col = mix( col, vec3( 0.085, 0.07, 0.056 ) * ( 0.6 + 0.8 * nG ), te ); ru = mix( ru, 0.55 + 0.2 * nF, te ); ptMetal -= 0.5 * te;

  // Éclats de peinture : ils partent des arêtes et des trous, à bord net ; en plein panneau, quelques coups groupés seulement.
  if ( uPtB.w > 0.0 && nu < 0.5 ) {
    float pres = exp( - bord * 45.0 ), ec = nM * 0.3 + nF * 0.42 + nG * 0.12 + nL * 0.16 + 0.3 * pres + 0.06 * creux;
    float se = 0.86 - 0.24 * uPtB.w, pl = ptT( se, 0.012 + 0.3 * px, ec ) * face, au = ptT( se - 0.035, 0.03, ec ) * ( 1.0 - pl );
    col *= 1.0 - 0.3 * au;
    col = mix( col, uPtCS * ( 0.45 + 0.9 * nG ), pl * 0.94 ); ru = mix( ru, 0.86, pl ); ptVernis *= 1.0 - pl;
  }
  // Arêtes : la peinture manque par bouts, d'un cheveu à quelques millimètres, puis plus rien.
  float larg = uPtA.z * ptT( 0.58 - 0.16 * uPtA.z, 0.08, nM * 0.6 + nL * 0.4 ) * ( 0.0012 + 0.008 * nF * nF );
  float us = ( 1.0 - smoothstep( larg * 0.7 - 0.4 * px, larg + 0.0004 + 0.6 * px, bord + ( nG - 0.5 ) * 0.002 ) ) * step( 0.0004, larg ) * face * ( 1.0 - 0.7 * creux );
  // Éraflures couchées le long de l'axe, par paquets, jamais partout.
  float s = dot( P, uPtAxe ), t = dot( P, cross( pN, uPtAxe ) ), u = dot( P, pN );
  float raie = texture( uPtBruit, vec3( s * 1.3 + t * 0.4, t * 23.0 + s * 1.1, u * 3.0 ) + 0.41 ).a * 0.6 + texture( uPtBruit, vec3( s * 2.1 - t * 0.5, t * 57.0 - s * 2.0, u * 3.0 ) + 0.07 ).a * 0.4;
  float paquet = ptT( 0.66 - 0.1 * uPtA.w, 0.05, a1.g * 0.45 + a2.b * 0.35 + nL * 0.2 );
  float er = uPtA.w * paquet * ptT( 0.68, 0.04 + 0.3 * flou, raie ) * face * ( 1.0 - 0.6 * nu ) * ( 1.0 - 0.5 * flou );
  float me = clamp( max( us, er * 0.6 ), 0.0, 1.0 );
  col = mix( col, vec3( 0.25, 0.24, 0.225 ) * ( 0.65 + 0.7 * nG ), me ); ru = mix( ru, 0.42, me ); ptMetal += 0.7 * me * ( 1.0 - nu ); ptVernis *= 1.0 - me;

  // Encrassement gras des vieilles peintures : film brun foncé, bord mangé par le grain ; il part des plis et du bas des faces.
  if ( uPtFin.z > 0.0 && nu < 0.5 ) {
    float tr1 = texture( uPtBruit, vec3( s * 0.7 + t * 0.3, t * 6.0 + s, u * 6.0 ) + 0.63 ).b, pres = max( exp( - bord * 9.0 ) * step( bord, 0.9 ) * plat, creux );   // traînées dans l'axe, serrées vers les bords et les plis
    float en = tr1 * 0.24 + nM * 0.18 + nF * 0.24 + nL * 0.22 + nG * 0.12 + 0.26 * pres + 0.07 * smoothstep( 0.1, -0.8, pN.y );
    float ks = 0.86 - 0.3 * uPtFin.z, ke = smoothstep( ks - 0.1 - 0.1 * flou, ks + 0.08 + 0.1 * flou, en ) * face;
    col = mix( col, col * vec3( 0.36, 0.48, 0.46 ) + vec3( 0.011, 0.008, 0.0055 ) * ( 0.6 + 0.8 * nG ), 0.85 * ke ); ru = mix( ru, 0.5 + 0.3 * nF, ke ); ptVernis *= 1.0 - 0.75 * ke;
  }

  // Mains, gants et frottements : traces sombres et mates le long des chants, au bord des trous ; la peinture reste dessous.
  if ( uPtC.w > 0.0 && nu < 0.5 ) {
    float pr = exp( - bord * 22.0 ) * step( bord, 0.5 ) * plat, ma = ptT( 0.8 - 0.42 * pr - 0.05 * uPtC.w, 0.05 + 0.1 * flou, nM * 0.35 + nF * 0.4 + nL * 0.25 );
    float tr = texture( uPtBruit, vec3( dot( P, vec3( 0.55, 0.75, 0.37 ) ) * 3.1, dot( P, vec3( -0.8, 0.36, 0.48 ) ) * 29.0, dot( P, vec3( 0.23, -0.56, 0.8 ) ) * 29.0 ) ).a;
    ma *= uPtC.w * ( 0.35 + 0.65 * ptT( 0.5, 0.12 + 0.3 * flou, tr * 0.7 + nG * 0.3 ) ) * face;
    col = mix( col, col * 0.46 + vec3( 0.012, 0.0095, 0.0075 ), clamp( ma, 0.0, 0.75 ) ); ru = mix( ru, 0.62, ma ); ptVernis *= 1.0 - 0.7 * ma;
  }

  // Crasse brune tassée dans les plis, au ras des boulons et des cordons.
  float cr = uPtA.x * creux * creux * ( 0.55 + 0.45 * nM );
  float kc = 0.9 * smoothstep( 1.0 - clamp( cr, 0.0, 0.95 ) - 0.3 - flou, 1.0 - clamp( cr, 0.0, 0.95 ) + 0.1 + flou, nF * 0.5 + nG * 0.5 ) * step( 0.01, cr );
  col = mix( col, mix( vec3( 0.024, 0.019, 0.015 ), uPtCP * 0.45, 0.35 * nG ), kc ); ru = mix( ru, 0.82, kc ); ptVernis *= 1.0 - kc; ptMetal -= kc;

  // Coulures : nées d'un boulon, d'un raccord ou d'un rebord, en filets fins vers le bas ; brunes, ou grasses et luisantes.
  float fil = texture( uPtBruit, vec3( P.x * 13.0, P.y * 0.5, P.z * 13.0 ) + 0.19 ).r * 0.6 + texture( uPtBruit, vec3( ( P.x + 0.7 * P.z ) * 31.0, P.y * 0.9, ( P.z - 0.7 * P.x ) * 31.0 ) ).g * 0.4;
  float co = debout * uPtC.x * smoothstep( 0.08, 0.3, max( v1.g, v2.g * 0.8 ) * ( 0.15 + 1.4 * smoothstep( 0.42, 0.68, fil ) ) ), gros = ptT( 0.55, 0.06, nL );
  col = mix( col, mix( vec3( 0.045, 0.031, 0.021 ), vec3( 0.013, 0.01, 0.0075 ), gros ), clamp( co * 0.9, 0.0, 0.85 ) );
  ru = mix( ru, mix( 0.75, 0.3, gros ), clamp( co, 0.0, 1.0 ) ); ptVernis *= 1.0 - 0.8 * clamp( co, 0.0, 1.0 ); ptMetal -= 0.6 * co;

  // Bas de la machine : acier brun-noir gras et humide, que la boue ne fait que tacher. Teinte loin de celle du plancher.
  float li = uPtB.y * ( 0.6 + 0.8 * nM ), hb = haut + ( nF - 0.5 ) * 0.05, bas = uPtB.x * ( 1.0 - smoothstep( li * 0.55, li * 1.05, hb ) );
  float hum = ptT( 0.52, 0.08, a1.r * 0.5 + a2.b * 0.3 + nF * 0.2 );
  float gras = clamp( bas * ( 0.72 + 0.45 * ( nF - 0.3 ) ), 0.0, 0.93 ) * ( 1.0 - 0.75 * us );
  col = mix( col, mix( vec3( 0.03, 0.023, 0.016 ), vec3( 0.013, 0.0105, 0.008 ), hum ) * ( 0.65 + 0.7 * nG ), gras ); ru = mix( ru, mix( 0.66, 0.34, hum ), gras ); ptVernis *= 1.0 - 0.6 * gras; ptMetal -= 0.7 * gras;

  // Dépôts à plat : amassés au pied de ce qui se dresse et dans les coins, grain par grain ; presque rien au milieu.
  float gr = nF * 0.3 + a3.a * 0.3 + a4.a * 0.4, pied = max( v1.b, v2.b * 0.9 );
  float amas = ptT( 0.86, 0.22, pied * 0.62 + creux * 0.2 + ( nM - 0.5 ) * 0.7 + ( nL - 0.5 ) * 0.5 + 0.08 );
  float de = dessus * uPtA.y * ( 0.26 + 0.85 * amas ) * mix( 0.35, 1.0, smoothstep( 0.0, 0.012, bord ) ) * ( 1.0 - 0.5 * bas );
  float po = smoothstep( 0.97 - de - flou, 0.97 - de + flou, gr + 0.17 ) * step( 0.01, de );
  col = mix( col, uPtCP * ( 0.6 + 0.6 * a4.a ), clamp( po, 0.0, 0.88 ) * 0.9 );
  // Boue humide : plaques à bord franc sur les plats du bas et dans les angles, éclaboussures rares sur les flancs.
  float bz = uPtB.x * ( 1.0 - smoothstep( uPtB.y * 0.8, uPtB.y * 2.2, hb ) );
  float bo = bz * ( dessus * ptT( 0.63 - 0.16 * bz, 0.035 + 0.1 * flou, nM * 0.45 + nF * 0.35 + pied * 0.14 + nG * 0.06 ) + debout * ptT( 0.74 - 0.1 * creux - 0.1 * bas, 0.025 + 0.1 * flou, nF * 0.6 + a2.g * 0.3 + nG * 0.1 ) * ( 0.3 + 0.7 * bas ) );
  bo = clamp( bo * 1.1, 0.0, 0.93 );
  col = mix( col, uPtCB * mix( 1.0, 0.45, hum ) * ( 0.6 + 0.7 * nG ), bo );
  float dep = clamp( max( po, bo ), 0.0, 1.0 );
  ru = mix( ru, mix( 0.94, 0.5, bo * hum ), dep ); ptVernis *= 1.0 - dep; ptMetal -= dep; sDelta *= 1.0 + 2.0 * bo;

  // Graisse des foyers (mandrin, paliers, joints) : au creux et en coulées, film qui laisse voir la peinture ; empâtée au pli seulement.
  float gg = 0.0;
  for ( int i = 0; i < 6; i ++ ) { vec3 d = P - uPtF[ i ].xyz; d.y *= d.y < 0.0 ? 0.6 : 1.25; gg = max( gg, 1.0 - length( d ) / max( uPtF[ i ].w, 1e-3 ) ); }
  gg = max( gg, 0.0 );
  float gs = uPtB.z * step( 0.001, gg ) * ptT( 0.86, 0.05 + 0.15 * flou, 0.55 * gg + 0.5 * creux + 0.75 * mix( nM, fil, 0.6 * debout ) + 0.25 * ( nF - 0.5 ) );
  gs = clamp( max( gs, 0.8 * uPtB.z * ptT( 0.52, 0.06 + 0.2 * flou, max( v1.a, v2.a * 0.8 ) + 0.55 * ( nM - 0.5 ) + 0.2 * ( nF - 0.5 ) ) ), 0.0, 1.0 );
  float pate = creux * ptT( 0.5, 0.1, nF );
  col = mix( col, mix( col * 0.26 + vec3( 0.006, 0.0045, 0.003 ), mix( vec3( 0.012, 0.009, 0.006 ), vec3( 0.045, 0.034, 0.023 ), nG * nG ), pate ), gs );
  ru = mix( ru, 0.26 + 0.3 * nF, gs ); ptVernis *= 1.0 - 0.7 * gs; ptMetal -= gs * pate;
  diffuseColor.rgb = col; roughnessFactor = clamp( ru, 0.04, 1.0 );
}`;

const NON_PEINT = /^(stmBoyau|cream|urethane|plastic|laiton|brass|zinc|steel|vis-|raccord)/i;
function injecter(s, e, fin) {
  if (!s.fragmentShader.includes('vec3 sP = vSurfP;')) return;   // matière fantôme, sans relief
  Object.assign(s.uniforms, e.uniforms, { uPtFin: fin });
  s.vertexShader = s.vertexShader.replace('#include <common>', VERT_PARS).replace('#include <project_vertex>', VERT);
  s.fragmentShader = (s.fragmentShader.includes('varying vec4 vUsure;') ? '#define PT_BORD\n' : '') + (s.fragmentShader.includes('float usCC') ? '#define PT_USURE\n' : '') + s.fragmentShader.replace('void main() {', `${FRAG_PARS}\nvoid main() {`)
    .replace('#include <metalnessmap_fragment>', `${FRAG}\n#include <metalnessmap_fragment>`)
    .replace('#include <normal_fragment_begin>', 'metalnessFactor = clamp( mix( metalnessFactor, metalness, ptNet ) + ptMetal, 0.0, 1.0 );\n#include <normal_fragment_begin>')
    .replace('#include <lights_fragment_begin>', '#ifdef USE_CLEARCOAT\n  material.clearcoat *= clamp( ptVernis, 0.0, 1.0 );\n#endif\n#include <lights_fragment_begin>');
}
/**
 * Garde un ajout de shader sur une matière quand le site la clone (usure, survol, coupe) ou refait son programme :
 * ajout(shader) s'exécute toujours après le programme en place.
 */
export function enveloppe(m, cleProg, ajout) {
  let prog = m.onBeforeCompile, cle = m.customProgramCacheKey;
  Object.defineProperties(m, {
    onBeforeCompile: { configurable: true, get: () => (s, r) => { prog.call(m, s, r); ajout(s); }, set: (f) => { prog = f; } },
    customProgramCacheKey: { configurable: true, get: () => () => `${cle.call(m)}|${cleProg}`, set: (f) => { cle = f; } },
  });
  m.clone = () => enveloppe(Object.getPrototypeOf(m).clone.call(m), cleProg, ajout);
  return m;
}

// ------------------------------------------------------------------ pose
const FAITES = new Map(), SERIES = new Map(), C = (h) => new THREE.Color(h);
// SERIES et FAITES durent autant que la page. Ce qu'ils gardent ne doit pas tenir une pièce, donc la machine entière une fois
// quittée (100 Mo) : la pièce est une référence faible, et ces deux fonctions sont créées ici, hors de la boucle qui la connaît.
/** Série d'uniformes d'une pièce ; uPtM va du monde au repère de la machine au repos : il suit la pièce que la vue éclatée déplace. */
function serie(noms) {
  const M = new THREE.Matrix4(), e = { piece: null, repos: null, uniforms: Object.fromEntries(noms.map((n) => [n, { value: null }])) };
  e.uniforms.uPtM = { get value() { const p = e.piece?.deref(); return p ? M.copy(p.matrixWorld).invert().premultiply(e.repos) : M; } };
  return e;
}
/** Matière patinée d'après la série e. */
const habiller = (n, e) => enveloppe(n, 'patine', (s) => injecter(s, e, n.userData.ptFin));
/**
 * Patine les pièces déjà posées dans un même parent. reglages : { cle, defaut, pieces: { repère: réglages }, foyers: [[x, y, z, rayon], …]
 * (six au plus, m, repère du parent), axe: [x, y, z] des éraflures, matieres: { nom de matière: { fine, encrasse } }, sauf: test sur le nom des matières laissées telles quelles }.
 */
export function patiner(objets, { cle, defaut = {}, pieces = {}, foyers = [], axe = [1, 0, 0], sauf = null, matieres = {} }) {
  const ref = objets[0]?.parent; if (!ref) return;
  let haut = ref; while (haut.parent) haut = haut.parent;
  haut.updateMatrixWorld(true);
  const vol = volume(objets, ref); if (!vol) return;
  const inv = new THREE.Matrix4().copy(ref.matrixWorld).invert(), F = Array.from({ length: 6 }, (_, i) => new THREE.Vector4(...(foyers[i] || [0, -99, 0, 0.001]))), A = new THREE.Vector3(...axe).normalize();
  // Machine quittée (disposeObject, src/viewer/assembly.js) : son volume (8 Mo) est rendu, sauf si une autre copie a pris la suite.
  const prises = [];
  ref.addEventListener('quittee', () => { vol.tex.dispose(); for (const u of prises) if (u.value === vol.tex) u.value = null; });
  objets.forEach((p, rang) => {
    const g = { ...NEUTRE, ...defaut, ...pieces[p.userData.partRef] }, repos = inv.clone().multiply(p.matrixWorld);
    const valeurs = {
      uPtFin: null, uPtVol: vol.tex, uPtBruit: bruit(), uPtMin: vol.min, uPtInv: vol.inv, uPtAxe: A, uPtF: F, uPtA: new THREE.Vector4(g.creux, g.dessus, g.aretes, g.eraflures), uPtB: new THREE.Vector4(g.boue, g.hautBoue, g.graisse, g.ecailles),
      uPtC: new THREE.Vector4(g.coulures, g.lustre, g.terni, g.mains), uPtCP: C(g.poussiere), uPtCB: C(g.teinteBoue), uPtCS: C(g.sousPeinture),
    };
    // Une série d'uniformes par pièce, reprise d'une ouverture à l'autre (les programmes déjà compilés la gardent).
    const k0 = `${cle}|${rang}`; let e = SERIES.get(k0);
    if (!e) SERIES.set(k0, e = serie(Object.keys(valeurs)));
    e.piece = new WeakRef(p); e.repos = repos;
    if (rang === 0 && e.uniforms.uPtVol.value) e.uniforms.uPtVol.value.dispose();
    for (const n in valeurs) if (n !== 'uPtFin') e.uniforms[n].value = valeurs[n];
    prises.push(e.uniforms.uPtVol);
    p.traverse((o) => {
      const m = o.material;
      // Objets hors liste (boyaux et leurs attaches) : seules leurs tôles peintes sont patinées.
      if (p.userData.partRef == null && !/^(red|black|umBlue|grey|rouge|noir)/i.test(m?.name || '')) return;
      if (!o.isMesh || Array.isArray(m) || !m.isMeshStandardMaterial || !m.userData.fin || m.map || m.transparent || SOUPLE.test(m.name) || sauf?.test(m.name)) return;
      const k = `${k0}|${m.uuid}`, q = { ...g, ...matieres[m.name] }; let n = FAITES.get(k);
      if (!n) { n = m.clone(); withFinish(n, typeof m.userData.fin === 'string' ? m.userData.fin : 'paint', typeof m.userData.fin === 'string' ? null : m.userData.fin); habiller(n, e); FAITES.set(k, n); }
      (n.userData.ptFin ??= { value: new THREE.Vector3() })
        .value.set(q.fine, NON_PEINT.test(m.name) || /^(rubber|plastic|chrome)$/.test(m.userData.fin) || m.metalness >= 0.5 ? 0 : 1, q.encrasse);
      o.material = n;
    });
  });
}
/** Enveloppe un constructeur : une fois ses pièces posées, celles que reglages(…) vise sont patinées. refs : repères à prendre (tous par défaut). */
export const avecPatine = (builder, reglages, refs = null) => (api, opts) => {
  const l = [], hors = [], r = builder({ ...api, S: api.S, part: (ref, o, ...q) => { const p = api.part(ref, o, ...q); if (!refs || refs.includes(String(ref))) l.push(p); return p; }, add: (o) => { api.add(o); hors.push(o); return o; } }, opts);
  patiner([...l, ...hors], typeof reglages === 'function' ? reglages(opts) : reglages);
  return r;
};

/**
 * Acier de glissière poli par la table : raies fines et plages de frottement dans l'axe, film de graisse au bord et par longueurs.
 * axe : sens du glissement (repère de l'objet) ; gras : part de graisse, 0 à 1. Non patiné ensuite (nom à mettre dans sauf).
 */
export function acierStrie(nom, base, couleur, { axe = [1, 0, 0], gras = 0.3, metal = 0.55, rugosite = 0.5 } = {}) {
  const k = `strie|${nom}`; if (FAITES.has(k)) return FAITES.get(k);
  const u = { uStA: { value: new THREE.Vector3(...axe).normalize() }, uStG: { value: gras } };
  const m = Object.assign(mat(base).clone(), { name: nom, metalness: metal, roughness: rugosite }); m.color.setHex(couleur); withFinish(m, 'machined');
  FAITES.set(k, enveloppe(m, 'strie', (s) => {
    if (!s.fragmentShader.includes('vec3 sP = vSurfP;')) return;
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uStA;\nuniform float uStG;\nvoid main() {').replace('#include <metalnessmap_fragment>', `{
  float a = dot( sP, uStA ), b = dot( sP, normalize( cross( normalize( vSurfN ), uStA ) + 1e-5 ) );
  float r1 = texture2D( uSurfTex, vec2( a * 0.21, b * 9.0 ) ).b, r2 = texture2D( uSurfTex, vec2( a * 0.6 + 0.3, b * 7.0 + 0.1 ) ).a, r3 = texture2D( uSurfTex, vec2( a * 1.3, b * 19.0 ) ).a;
  float l1 = texture2D( uSurfTex, vec2( a * 0.83 + 0.2, b * 1.7 ) ).b, l2 = texture2D( uSurfTex, vec2( a * 3.1, b * 6.0 + 0.4 ) ).b;
  diffuseColor.rgb *= 0.52 + 0.62 * r1 + 0.5 * ( r2 - 0.5 ) + 0.4 * ( r3 - 0.5 );
  float g = clamp( uStG * smoothstep( 0.72 - 0.4 * uStG, 1.0 - 0.35 * uStG, l1 * 0.6 + l2 * 0.4 + 0.18 * r2 ) * 1.4, 0.0, 0.92 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.022, 0.017, 0.012 ), g );
  roughnessFactor = mix( clamp( roughnessFactor * ( 0.6 + 0.8 * r2 ), 0.2, 1.0 ), 0.34, g );
}
#include <metalnessmap_fragment>`);
  }));
  return FAITES.get(k);
}
