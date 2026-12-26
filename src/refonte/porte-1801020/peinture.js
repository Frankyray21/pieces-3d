// Peinture noire de la porte : la même du haut du cadre au bout des pieds. Trois causes de marque seulement : le métal gris qui perce aux
// arêtes et aux coins ronds des tubes, par plages inégales ; la poussière grise du roc, posée sur ce qui regarde vers le haut et retenue
// au pied des douilles et des goussets ; le grillage, dont les fils prennent la lumière et montrent leurs points de soudure.
import { ajouter } from '../_racks/suite.js';

const OUTILS = /* glsl */`
vec3 pMetal( float g ) { return mix( vec3( 0.26, 0.262, 0.265 ), vec3( 0.42, 0.423, 0.425 ), g ); }
`;

/** Tubes et plats. usure : part des coins et des arêtes à nu ; sol : dépôt sur les plats du trépied (sP.y sous 3/8 po). */
export const peinture = (m, { usure = 1, sol = 1 } = {}) => ajouter(m, '-porte-peinture', `uniform vec2 uPo;\n${OUTILS}`, /* glsl */`{
  float px = max( length( fwidth( sP ) ) * 0.7, 1e-5 );
  vec3 aN = abs( sN ); float mx = max( max( aN.x, aN.y ), aN.z ), mn = min( min( aN.x, aN.y ), aN.z ), coin = aN.x + aN.y + aN.z - mx - mn;
  float vif = ( 1.0 - max( max( vPatVif.x, vPatVif.y ), vPatVif.z ) ) * 0.02;
  float lg = dot( sP, vec3( 1.0, 1.13, 0.91 ) ), g1 = sB( vec2( lg * 1.9, 0.37 * sP.x + 0.61 * sP.z + 0.2 ) ), g2 = aTri( 9.7, 0.33 ).x, g3 = aTri( 47.0, 0.19 ).y;
  // Arête vive : liseré de métal de largeur inégale, absent sur la plus grande part. Coin rond d'un tube : film râpé.
  float pl = smoothstep( 0.46, 0.72, 0.62 * g1 + 0.38 * g2 ), w = 0.0003 + 0.0021 * pl * pl;
  float nu = ( 1.0 - smoothstep( w, w + px + 0.0004, vif + 0.0016 * ( g3 - 0.5 ) ) ) * min( 1.0, 2.0 * w / px ) * ( 0.45 + 0.55 * pl );
  nu = max( nu, smoothstep( 0.3, 0.62, coin ) * smoothstep( 0.55, 0.78, 0.55 * g1 + 0.25 * g2 + 0.2 * g3 ) * 0.8 );
  nu *= uPo.x;
  diffuseColor.rgb = mix( diffuseColor.rgb, pMetal( g3 ), nu ); metalnessFactor = mix( metalnessFactor, 0.75, nu ); roughnessFactor = mix( roughnessFactor, 0.4, nu ); patCC *= 1.0 - 0.9 * nu;
  // Plats du trépied : film mince partout, dépôt au pied du montant et des goussets, qui s'éclaircit vers les bouts où l'on marche.
  if ( uPo.y > 0.0 && sP.y < 0.0099 ) {
    float haut = smoothstep( 0.4, 0.9, dot( normalize( vSurfM * sN ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ) );
    float bx = min( sP.x, 1.0668 - sP.x ), dz = max( abs( sP.z ) - 0.05, 0.0 ), dx = max( bx - 0.055, 0.0 );
    float k = exp( - dz / 0.085 ) * exp( - dx / 0.09 );
    float p = uPo.y * haut * ( 0.02 + 0.42 * k * k * ( 0.2 + 1.1 * g2 ) + 0.07 * smoothstep( 0.45, 0.75, g1 ) ) * ( 0.62 + 0.76 * g3 ) * smoothstep( 0.0, 0.005, vif + 0.002 * g2 );
    p = clamp( p, 0.0, 0.62 );
    // Vernis usé par les bottes sur le dessus : sans lui, le plat ne renvoie plus tout le plafond clair et reste noir.
    float terni = haut * ( 0.72 + 0.28 * g1 ); patCC *= 1.0 - terni; roughnessFactor = mix( roughnessFactor, 0.55, terni );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.196, 0.203, 0.212 ), p ); roughnessFactor = mix( roughnessFactor, 0.9, p ); metalnessFactor *= 1.0 - p; patCC *= 1.0 - min( 1.0, 1.3 * p );
  }
}`, { uPo: { value: [usure, sol] } });

/** Fils du grillage : noirs et continus ; un rien de poussière sur les fils couchés, le film à peine râpé devant et aux croisements. */
export const grillage = (m, B, IN) => ajouter(m, '-porte-fil', `uniform vec4 uPg;\n${OUTILS}`, /* glsl */`{
  float g2 = aTri( 7.9, 0.33 ).x, g3 = aTri( 61.0, 0.19 ).y, y0 = sP.y < uPg.w ? uPg.y : uPg.z;
  float dx = ( fract( ( sP.x - uPg.x ) / 0.0508 + 0.5 ) - 0.5 ) * 0.0508, dy = ( fract( ( sP.y - y0 ) / 0.0508 + 0.5 ) - 0.5 ) * 0.0508, d = max( abs( dx ), abs( dy ) );
  float haut = dot( normalize( vSurfM * sN ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
  float p = 0.13 * smoothstep( 0.25, 0.85, haut ) * ( 0.55 + 0.6 * g2 ) * ( 0.7 + 0.6 * g3 );
  float nu = 0.2 * ( 1.0 - smoothstep( 0.0028, 0.0062, d + 0.002 * ( g3 - 0.5 ) ) ) * ( 0.45 + 0.8 * g2 );
  nu = max( nu, 0.16 * smoothstep( 0.55, 0.9, abs( sN.z ) ) * smoothstep( 0.6, 0.78, 0.7 * g2 + 0.3 * g3 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, pMetal( g3 ), nu ); metalnessFactor = mix( metalnessFactor, 0.7, nu ); roughnessFactor = mix( roughnessFactor, 0.42, nu ); patCC *= 1.0 - 0.9 * nu;
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.25, 0.248, 0.236 ), p ); roughnessFactor = mix( roughnessFactor, 0.9, p ); metalnessFactor *= 1.0 - p; patCC *= 1.0 - min( 1.0, 1.3 * p );
}`, { uPg: { value: [B.filX[0] * IN, B.filBas[0] * IN, B.filHaut[0] * IN, B.traverse * IN] } });

/** Cordons : le film est mince sur les vaguelettes, le métal y perce ; creux gris de poussière. */
export const cordons = (m) => ajouter(m, '-porte-cordon', OUTILS, /* glsl */`{
  float g2 = aTri( 23.0, 0.33 ).x, g3 = aTri( 90.0, 0.19 ).y, nu = 0.85 * smoothstep( 0.3, 0.6, 0.5 * g2 + 0.5 * g3 );
  diffuseColor.rgb = mix( diffuseColor.rgb, pMetal( g3 ), nu ); metalnessFactor = mix( metalnessFactor, 0.7, nu ); roughnessFactor = mix( roughnessFactor, 0.36, nu ); patCC *= 1.0 - 0.8 * nu;
}`);
