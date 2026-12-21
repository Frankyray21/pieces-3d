import parts from './parts/index.js';

// DR Fabrication DR600-MU, modèle DR-MU-108-20 (manuel de pièces de 27 pages ; tête, mandrin, serre-tiges et treuil :
// Usinage X-Spec ; boîtes de roue Brevini ; transmission Fairfield). Listes : public/equipment/dr600-mu/data.json ;
// pages : pages/P001 à P027. Repère commun, cotes d'interface et sources des cotes : layout.js (à lire avant tout).
//
// Un fichier par assemblage dans parts/ (export par défaut `function Pxxx(api, opts)` ; `node scripts/parts-index.mjs
// dr600-mu` régénère parts/index.js) :
//   P002 racine : foreuse en position de transport, comme sur la couverture ;
//   P003 compartiment moteur, P004 pompe à eau ; P005 châssis, P006 boîte de roue Brevini, P011 kit de pneus,
//   P012 jack de coin, P013 capots ; P014 et P015 tables supérieure et inférieure, P026 système de tilt ;
//   P016 mât, P017 kit de poulie, P018 unité de rotation XHS, P019 mandrin, P020 serre-tiges, P021 transmission
//   Fairfield, P024 treuil wireline 900M, P025 vis d'enroulement ; P027 écran tactile, télécommande et pied.
// Règles : chaque ligne de la liste a son objet 3D (api.part(repère, objet, éclaté)), autant d'objets que la
// quantité ; « same » désigne l'objet d'une autre ligne ; « link » se pose avec api.sub('Pyyy'). Seul ce que le
// manuel montre est modélisé.
//
// COULEURS : jaune (« yellow », repeint en JAUNE_DR par enJaune, peinture.js) pour les mécano-soudés et capots peints, comme sur les photos du manuel d'opération
// (le manuel de pièces est en noir et blanc) ; noir pour les vérins, moteurs et réducteurs du commerce ; acier,
// bronze, laiton et téflon naturels.
//
// Contrôle : node scripts/check-models.mjs --eq dr600-mu --qty --max-tris 150000
export default {
  ...parts,
};
