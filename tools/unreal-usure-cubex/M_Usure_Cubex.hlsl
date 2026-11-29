// Code du nœud Custom de M_Usure_Cubex (Unreal), traduit de src/viewer/usure-shader.js (pieces-3d).
// Entrées : Couleur (float3, linéaire), Rug, Met (float), UV0..UV3 (float2, données d'usure du GLB),
//   PL (PreSkinnedLocalPosition, cm), NL (PreSkinnedLocalNormal), NWo (VertexNormalWS), Bruit (Texture2D T_Bruit_Usure).
// Sortie : couleur de base ; sorties supplémentaires : Rugosite, Metal.
// Repère : Unreal Z en haut ; le code d'origine a Y en haut, d'où l'échange des axes.
float3 sP = float3( PL.x, PL.z, PL.y ) / 100.0;
float3 sN = normalize( float3( NL.x, NL.z, NL.y ) );
float3 sW = pow( abs( sN ), float3( 4.0, 4.0, 4.0 ) ); sW /= ( sW.x + sW.y + sW.z + 1e-5 );
float4 vUsure = float4( UV0.x, UV0.y, UV1.x, UV1.y ) / float4( 2.0, 2.0, 2.0, 8.0 );
float4 uUsure = float4( UV2.x, UV2.y, UV3.x, 0.6 );   // w = ton (0,6 comme le jeu : pas de voile saumon)
float3 vUsN = float3( NWo.x, NWo.z, NWo.y );
float3 diffuseColor = Couleur;
float roughnessFactor = Rug;
float metalness = Met;
float usFaceDummy = 1.0;
if ( uUsure.x < -0.5 ) { Rugosite = Rug; Metal = Met; return Couleur; }
#define TX(uv) Texture2DSample( Bruit, BruitSampler, (uv) )
#define usB(p,w,f,o) dot( w, float3( TX( p.zy * f + o ).b, TX( p.xz * f + o * 1.7 ).b, TX( p.xy * f + o * 2.3 ).b ) )
#define usA(p,w,f,o) dot( w, float3( TX( p.zy * f + o ).a, TX( p.xz * f + o * 1.7 ).a, TX( p.xy * f + o * 2.3 ).a ) )
float usRayX = TX( float2( sP.z * 1.3, sP.y * 55.0 ) + 0.19 ).a;
float usRayY = TX( float2( sP.x * 1.3 + sP.z * 0.4, sP.z * 55.0 - sP.x * 9.0 ) + 0.61 ).a;
float usRayZ = TX( float2( sP.x * 1.3, sP.y * 55.0 ) + 0.83 ).a;
float usRayV = dot( sW, float3( usRayX, usRayY, usRayZ ) );

float usType = uUsure.x;
float usPeint = 1.0 - step( 0.5, usType );
float usNu = step( 0.5, usType ) * ( 1.0 - step( 1.5, usType ) );
float usCaou = step( 1.5, usType );
float usTon = uUsure.w;
float usFace = 1.0;
float dBord = min( min( vUsure.x, vUsure.y ), vUsure.z ) * 2.0;   // m, jusqu'à l'arête convexe la plus proche
// Maillage sans attribut (valeur par défaut 0, 0, 0, 1 : ex. boyaux recréés par une simulation) : pas d'arête.
if ( max( max( vUsure.x, vUsure.y ), vUsure.z ) <= 0.0 ) dBord = 2.0;
float haut = vUsure.w * 8.0;                                     // m au-dessus du sol (au repos)
float3 nW = normalize( vUsN );
float dessus = clamp( nW.y, 0.0, 1.0 );
float dessous = clamp( - nW.y, 0.0, 1.0 );
float vert = 1.0 - abs( nW.y );
float nL = usB( sP, sW, 0.45, 0.11 );    // grandes plaques (≈ 1 m)
float nM = usB( sP, sW, 2.3, 0.37 );     // taches moyennes (≈ 10 cm)
float nC = usB( sP, sW, 9.0, 0.71 );     // petits éclats (≈ 2 cm)
float nF = usA( sP, sW, 23.0, 0.53 );    // grain fin
float nT = usA( sP, sW, 61.0, 0.29 );    // grain très fin (bords déchiquetés)
float usLum = 1.0;
float usRug = roughnessFactor;
float usMet = -1.0;      // < 0 : métal inchangé
float usCC = 1.0;        // part du vernis qui reste
float usBosse = 0.0;     // relief ajouté (croûtes)

// 1. Peinture délavée et farineuse : désaturée vers un brun-gris sombre (le rouge reste foncé, pas rose).
if ( usPeint > 0.5 ) {
  float fade = clamp( 0.45 + 0.35 * ( nL - 0.5 ) * 2.0 + 0.25 * dessus, 0.0, 1.0 );
  float lum = dot( diffuseColor, float3( 0.2126, 0.7152, 0.0722 ) );
  float3 terne = lerp( diffuseColor, float3( lum, lum, lum ) * float3( 1.05, 0.95, 0.85 ) + diffuseColor * 0.35, 0.15 * fade );
  diffuseColor = terne * lerp( 1.0, 0.82, fade * ( 0.5 + 0.5 * nM ) );
  usRug = lerp( usRug, 0.62, 0.55 + 0.35 * fade );
  usCC = 0.35 * ( 1.0 - fade * 0.7 );
}
if ( usNu > 0.5 ) {
  // Acier nu : terni, oxydé par plaques, sauf où ça frotte (plus bas).
  diffuseColor *= lerp( 0.55, 0.85, nM ) * lerp( float3( 1.0, 1.0, 1.0 ), float3( 1.0, 0.93, 0.85 ), nL );
  usRug = lerp( usRug, 0.55, 0.6 );
}
if ( usCaou > 0.5 ) {
  diffuseColor = lerp( diffuseColor, float3( 0.03, 0.03, 0.029 ), 0.35 );
  usRug = max( usRug, 0.85 );
  usCC = 0.0;
}

// 2. Rayures (outils, roc) : traits clairs d'apprêt ou d'acier sur la peinture, polis sur l'acier nu.
float ray = smoothstep( 0.8, 0.86, usRayV ) * smoothstep( 0.35, 0.6, nL ) * ( 1.0 - usCaou ) * usFace;
diffuseColor = lerp( diffuseColor, usPeint > 0.5 ? float3( 0.2, 0.19, 0.18 ) : diffuseColor * 1.6, ray * 0.7 );
usRug = lerp( usRug, 0.35, ray * usNu );

// 3. Éclats aux arêtes convexes (+ quelques-uns en plein panneau) : bord d'apprêt, acier nu, rouille si vieux.
float eBord = 1.0 - smoothstep( 0.0, 0.005 + 0.014 * nM, dBord );
float chF = eBord * 0.95 + ( nC - 0.5 ) * 0.7 + ( nT - 0.5 ) * 0.35;
float chPan = smoothstep( 0.9, 0.93, nC * 0.6 + nM * 0.35 + nT * 0.35 - 0.05 ) * 0.9;
float eclat = max( smoothstep( 0.5, 0.54, chF ), chPan ) * usFace * ( 1.0 - usCaou );
float anneau = max( smoothstep( 0.46, 0.5, chF ), smoothstep( 0.87, 0.9, nC * 0.6 + nM * 0.35 + nT * 0.35 - 0.05 ) ) * usFace * ( 1.0 - usCaou ) - eclat;
float frot = uUsure.z;
float vieux = smoothstep( 0.45, 0.65, nM * 0.6 + nL * 0.6 - 0.1 ) * ( 1.0 - frot );
float3 acierNu = float3( 0.2, 0.193, 0.183 ) * ( 0.85 + 0.3 * nT );
float3 rouille = lerp( float3( 0.075, 0.026, 0.01 ), float3( 0.17, 0.065, 0.022 ), nF );
if ( usPeint > 0.5 ) {
  diffuseColor = lerp( diffuseColor, float3( 0.075, 0.072, 0.068 ), clamp( anneau, 0.0, 1.0 ) * 0.75 );   // apprêt gris
  float3 fond = lerp( lerp( acierNu, float3( 0.5, 0.49, 0.47 ), frot ), rouille, vieux );
  diffuseColor = lerp( diffuseColor, fond, eclat );
  usRug = lerp( usRug, lerp( lerp( 0.42, 0.22, frot ), 0.9, vieux ), eclat );
  usMet = lerp( 0.0, lerp( 0.8, 0.0, vieux ), eclat );
  usCC *= 1.0 - max( eclat, anneau );
}
if ( usNu > 0.5 ) {
  // Arêtes de l'acier nu : polies et claires là où ça frotte, sinon rouille légère dans les creux.
  float poli = ( 1.0 - smoothstep( 0.0, 0.006 + 0.012 * nM, dBord ) ) * usFace;
  diffuseColor = lerp( diffuseColor, float3( 0.55, 0.54, 0.52 ), poli * 0.8 );
  usRug = lerp( usRug, 0.2, poli );
}

// 4. Rouille légère : petites taches et coulées sous les arêtes (peinture et acier nu).
float tache = smoothstep( 0.9, 0.95, nC * 0.6 + nM * 0.55 - 0.05 + ( nT - 0.5 ) * 0.2 ) * ( 1.0 - usCaou ) * usFace;
float coulee = smoothstep( 0.72, 0.8, TX( float2( ( sP.x + sP.z ) * 6.0, sP.y * 0.35 ) + 0.47 ).b ) * vert
  * smoothstep( 0.55, 0.75, nL ) * ( 1.0 - usCaou ) * 0.55;
diffuseColor = lerp( diffuseColor, rouille, max( tache, coulee * 0.6 ) );
usRug = lerp( usRug, 0.88, tache );
if ( usMet >= 0.0 ) usMet *= 1.0 - tache;

// 5. Crasse : coulées sombres verticales, voile brunâtre dans le bas des faces.
float crasse = smoothstep( 0.45, 0.85, TX( float2( ( sP.x - sP.z ) * 3.0, sP.y * 0.25 ) + 0.13 ).b ) * vert;
diffuseColor *= ( 1.0 - 0.3 * crasse * ( 0.5 + 0.5 * nM ) - 0.25 * dessous ) * lerp( 0.78, 1.0, nL ) * lerp( 0.88, 1.0, nF );

// 6. Graisse et huile près des pièces mobiles : taches sombres brillantes, coulées vers le bas, poussière collée.
float gr = uUsure.y;
float graisse = smoothstep( 0.72, 0.77, nC * 0.45 + nM * 0.35 + nL * 0.25 + ( nT - 0.5 ) * 0.25 + 0.3 * eBord - 0.2 + 0.25 * gr + 0.15 * dessous ) * gr * usFace;
float goutte = smoothstep( 0.7, 0.78, TX( float2( ( sP.x + sP.z ) * 9.0, sP.y * 0.6 ) + 0.91 ).b ) * vert * gr * smoothstep( 0.4, 0.6, nL );
float huile = clamp( graisse + goutte * 0.8, 0.0, 1.0 );
float3 gCol = lerp( float3( 0.014, 0.011, 0.008 ), float3( 0.05, 0.045, 0.038 ) * usTon, smoothstep( 0.5, 0.8, nT ) * 0.6 );
diffuseColor = lerp( diffuseColor, gCol, huile * 0.85 );
usRug = lerp( usRug, 0.2 + 0.25 * nT, huile );
usCC *= 1.0 - huile;
if ( usMet >= 0.0 ) usMet *= 1.0 - huile;

// 7. Boue grise séchée : épaisse en bas (chenilles, bas du châssis), éclaboussures jusqu'à ≈ 1,2 m, dépôts sur les dessus.
float bas = 1.0 - smoothstep( 0.05 + 0.2 * nL, 0.45 + 0.35 * nL, haut );
float ecla = smoothstep( 0.7, 0.76, nT * 0.6 + nF * 0.3 + nM * 0.2 + 0.35 * bas ) * ( 1.0 - smoothstep( 0.4, 1.3, haut ) ) * ( 0.4 + 0.6 * vert );
float depot = smoothstep( 0.6, 0.9, dessus ) * smoothstep( 0.45, 0.7, nL * 0.7 + nM * 0.5 - 0.05 + 0.2 * bas ) * 0.7;
float boue = clamp( max( max( 0.92 * smoothstep( 0.3, 0.6, bas + ( nM - 0.5 ) * 0.5 + ( nT - 0.5 ) * 0.3 ), ecla * 0.85 ), depot ), 0.0, 1.0 ) * usFace;
boue *= 1.0 - 0.6 * huile;
float fissure = smoothstep( 0.62, 0.7, nT ) * smoothstep( 0.5, 0.9, boue );
float mouille = ( 1.0 - smoothstep( 0.0, 0.08, haut ) );
float3 bCol = float3( 0.105, 0.103, 0.099 ) * ( 0.82 + 0.3 * nF ) * lerp( 1.0, 0.6, mouille ) * lerp( 1.0, 0.72, fissure );
bCol *= lerp( 1.0, 0.85, smoothstep( 0.4, 0.8, nL ) );   // boue plus brunâtre par plaques
bCol *= usTon;
diffuseColor = lerp( diffuseColor, bCol, boue );
usRug = lerp( usRug, lerp( 0.96, 0.7, mouille ), boue );
usCC *= 1.0 - boue;
if ( usMet >= 0.0 ) usMet *= 1.0 - boue; else if ( boue > 0.01 ) usMet = metalness * ( 1.0 - boue );
usBosse = boue * ( 0.6 + 0.8 * nF );

// 8. Poussière de roc : voile léger partout, plus épais sur les dessus (pas de voile rose sur le rouge).
float pous = clamp( 0.04 + 0.3 * dessus * smoothstep( 0.35, 0.7, nL + ( nT - 0.5 ) * 0.3 ), 0.0, 1.0 ) * ( 1.0 - huile ) * usFace;
diffuseColor = lerp( diffuseColor, float3( 0.13, 0.128, 0.124 ) * usTon, pous );
usRug = lerp( usRug, 0.9, pous );
usCC *= 1.0 - pous;



Rugosite = clamp( usRug, 0.04, 1.0 );
Metal = usMet >= 0.0 ? usMet : Met;
return diffuseColor;
