// Pompe Bean 420 : listes imprimées que les listes de la pompe (tableau 4 du manuel) ne reprennent pas : catalogue TIME
// (planche P07), option à arbre cannelé (P09), accessoires et coupelles de rechange (P12). Numéros lus sur les planches.
const T = (ref, pn, qty, en, fr, note) => ({ ref, pn: pn === '1256641' ? pn : `39-${pn}`, n: pn, qty, desc: `${en} (${fr})`, note });
const TIME = [
  T('1', '1255266', 1, 'Valve Chamber', 'boîte à clapets'), T('2', 'A5003', 3, 'Valve Cover', 'couvercle de clapet'), T('3', '1225327', 6, 'Valve Seat', 'siège de clapet'),
  T('4', '1187738', 6, '15/16" SS Ball', 'bille de clapet en inox de 15/16 po'), T('4', '1101418', 6, '7/8" SS Ball', 'bille de clapet en inox de 7/8 po', 'Le manuel AL0918B ne donne que la bille de 15/16 po (repère 62).'),
  T('5', '8495', 3, 'Packing Cup', 'porte-piston'), T('6', '1207289', 3, 'Packing Washer', 'rondelle de retenue de la coupelle'), T('7', 'A5016', 3, 'Plunger Nut', 'écrou de retenue à fentes'),
  T('8', 'A3434N', 3, 'Packing - Standard', 'coupelle de piston standard'), T('8', '5260052', 3, 'Packing - Abrasive', 'coupelle de piston pour fluide abrasif', 'Au manuel : coupelle en nitrile carboxylé XNBR, PPFMC 5260052 (liste P12).'),
  T('9', '8309', 3, 'Hex Nut 1/2-13 SS', 'écrou six pans en inox'),
  T('10', 'A5034M', 3, 'Porcelain Cylinder', 'chemise en porcelaine', 'Le manuel AL0918B ne donne que la chemise en céramique (repère 56).'), T('10', '1272060', 3, 'FMC Ceramic Porcelain Cyl.', 'chemise en céramique FMC'),
  T('11', 'A5002', 3, 'Cylinder Head', 'culasse de cylindre'),
  T('12', '1280024', 3, 'Gasket Cylinder (Copper)', 'joint de chemise en cuivre', 'TIME en compte 3 par pompe, le manuel 6 : un à chaque bout de chaque chemise.'), T('12', '1280024F', 3, 'Gasket Cylinder (Fibre)', 'joint de chemise en fibre', 'Le même joint en cuivre : 39-1280024 (repère 46 du manuel).'),
  T('13', '1280025', 3, 'Gasket Cyl. Head (Copper)', 'joint de culasse en cuivre'), T('13', '1280025F', 3, 'Gasket Cyl. Head (Fibre)', 'joint de culasse en fibre', 'Le même joint en cuivre : 39-1280025 (repère 55 du manuel).'),
  T('14', '1280026', 3, 'Gasket Valve Cover (Copper)', 'joint de couvercle de clapet en cuivre'), T('14', '1280026F', 3, 'Gasket Valve Cover (Fibre)', 'joint de couvercle de clapet en fibre', 'Le même joint en cuivre : 39-1280026 (repère 50 du manuel).'),
  T('15', '1250876', 3, 'Crosshead & Rod', 'crosse et tige de piston'), T('16', '1271415', 3, 'Clamp Cylinder Head', 'bride de culasse'), T('17', '1271716', 3, 'Clamp Valve Cover', 'bride de couvercle de clapet'),
  T('18', 'A5005', 1, 'Bearing Cap', "boîtier de l'arbre d'entrée, côté entraînement"), T('19', 'A5006', 3, 'Pin', 'axe de pied de bielle'), T('20', 'A5009', 2, 'Stud Cylinder', "goujon d'angle"),
  T('21', 'A5011', 6, 'Cylinder Cover Stud', 'goujon de culasse'), T('22', 'A5012', 6, 'Valve Clamp Stud', 'goujon de couvercle de clapet'), T('23', '1279064', 2, 'Bearing Housing', 'boîtier de palier'),
  T('24', 'A5026', 2, 'Gasket', "joint de boîtier de l'arbre d'entrée"), T('25', 'A5025', 2, 'Gasket', 'joint de boîtier de palier'), T('26', 'A5054', 1, 'Oil Cap', "bouchon de remplissage d'huile"),
  T('27', '1283602', 3, 'Packing Washer L09', 'joint plat du porte-joint'), T('28', '5260537', 1, 'Pump Case', 'bâti'), T('29', '1279065', 1, 'Gasket - Cover', 'joint du couvercle arrière'), T('30', '1279063', 1, 'Cover ASM', 'couvercle arrière'),
  T('31', '1283600', 3, 'Packing Nut', 'écrou de retenue des joints'), T('32', '1283601', 3, 'Sleeve', 'porte-joint de tige'), T('33', '18710', 3, 'Connecting Rod', 'bielle'),
  T('34', 'P510831', 6, 'Bearing Eccentric', 'demi-coussinet de tête de bielle', 'Le manuel donne à cet endroit un autre numéro, PPFMC P506697, 3 par pompe (repère 5).'),
  T('35', '1279071', 1, 'Eccentric Gear ASM', 'vilebrequin et sa roue dentée'), T('36', '1265098', 1, 'Pinion Shaft', "arbre d'entrée à pignon"), T('37', '1283603', 6, 'Plunger Rod Seal', 'joint à lèvre de tige'),
  T('38', '1252594', 5, 'Shim', 'cale de réglage des roulements', 'Le manuel imprime un autre numéro, PPFMC 1257594 (repère 13).'),
  T('39', '1225769', 1, 'Bearing Cap', "boîtier borgne de l'arbre d'entrée"), T('40', '1214260', 1, 'Cover Plate ASM', 'plaque de visite'), T('41', '1100759', 3, 'Lube Fitting', 'graisseur'),
  T('42', '1103470', 3, 'Set Screw 5/16-18 x 1/2', 'vis de pression'), T('43', '1104444', 2, 'Ball Bearing', "roulement à billes de l'arbre d'entrée"), T('44', '1281655', 3, 'Seal Holder', 'bague porte-joint de tige', 'Non illustrée sur la vue éclatée.'),
  T('45', '1106910', 14, 'HHCS 3/8-16 x 1/2', 'vis à tête hexagonale'), T('46', '1100068', 12, 'HHCS 3/8-16 x 3/4', 'vis à tête hexagonale'), T('47', '1106980', 2, 'HHCS 1/2-13 x 3/4', 'vis à tête hexagonale'),
  T('48', '1187048', 2, 'Plug, 1/2', 'bouchon de vidange'), T('49', '1121511', 14, 'Hex Nut 1/2-13', 'écrou six pans'), T('50', '1100243', 3, 'Lock Washer', 'rondelle de blocage'), T('51', '1101176', 3, 'O-ring 5/8 O.D. x 1/16', 'joint torique de tige'),
  T('52', '1101242', 2, 'Cone Bearing', 'cône de roulement du vilebrequin'), T('53', '1177287', 2, 'Cup Bearing', 'cuvette de roulement du vilebrequin'),
  T('54', 'A5046', 3, 'Bushing, Connecting Rod', 'bague de bielle', 'Non illustrée sur la vue éclatée.'), T('55', '18743', 6, 'Bolt, Connecting Rod', 'boulon de bielle', 'Non illustré sur la vue éclatée.'),
  T('56', '1105077', 1, 'Plug 1" Pipe', 'bouchon de tuyau de 1 po'), T('57', '1105105', 2, 'Plug 1-1/2 Pipe', "bouchon d'aspiration de 1 1/2 po"), T('58', '1187039', 1, 'Petcock 1/8 NPT', "robinet de niveau d'huile"), T('59', '1187577', 1, 'Key', 'clavette'),
  ...[['A', '1245786', 'Seat Valve', 'siège'], ['B', '1250400', 'Disc & Spring ASM', 'disque et ressort'], ['C', '5260958', 'Valve Seat', 'siège de clapet'], ['D', '1251822', 'Snap Ring', 'anneau élastique']]
    .map(([r, n, en, fr]) => T(r, n, 1, en, fr, 'Pièce du clapet à disque complet 1256641.')),
  T('A à D', '1256641', null, 'Disc Valve Parts ASM', 'clapet à disque complet : pièces A, B, C et D', "Écrit ainsi au bas de la liste, sans le préfixe 39-."),
];

/** Documents de la fiche ; `lignes` : lignes du manuel (tableau 4), pour donner à chaque pièce TIME son repère du manuel. */
export function documents(lignes) {
  const auManuel = (n) => lignes.filter((r) => r[1] === `PPFMC ${n}`).map((r) => r[0]);
  return [
    {
      id: 'P07', title: 'FMC L0918BCD parts list (TIME Ltd, page PU5)', titleFr: 'Liste des pièces du catalogue TIME (FMC L09-420)', sheets: ['P01', 'P07'], columns: ['ref', 'pn', 'qty', 'desc'],
      parts: TIME.map(({ ref, pn, n, qty, desc, note }) => {
        const m = auManuel(n), dit = [m.length && `Au manuel : PPFMC ${n}, repère ${m.join(' et ')}.`, note].filter(Boolean).join(' ');
        return [ref, pn, qty, desc, ...(dit ? [{ note: dit }] : [])];
      }),
      note: "Repères de la vue éclatée (page P01), pas ceux du manuel. TIME met « 39- » devant le numéro FMC ; le manuel met « PPFMC ». Les pièces 44, 54 et 55 ne sont pas illustrées.",
    },
    {
      id: 'P09', title: 'Spline Shaft Components (figure 4, table 5)', titleFr: "Option à arbre d'entrée cannelé", sheets: ['P09'], columns: ['ref', 'pn', 'qty', 'desc'],
      parts: [
        ...[['1', 'Power Frame (bâti)'], ['3', "Pinion Shaft Splined (arbre d'entrée cannelé)"]].map(([r, d]) => [r, '', 1, d, { pnText: 'PPFMC (sans numéro)', note: "Le tableau 5 n'imprime que « PPFMC », sans numéro." }]),
        ['17', 'PPFMC 3269351', 1, 'Motor Mounting Plate (plaque de montage du moteur)'], ['19', 'PPFMC 3269370', 1, 'Oil Seal (joint à lèvre)'], ['20', 'PPFMC 3269398', 2, 'Gasket (joint)'],
        ['25', 'PPFMC 3269369', 2, 'Bearing (roulement)'], ['27', 'PPFMC 3268086', 4, 'Screw (vis)'],
      ],
      note: "Repères de la figure 4 : le 19 y est le joint à lèvre, alors qu'au tableau 4 c'est le robinet de niveau d'huile. L'option n'est pas montrée en 3D.",
    },
    {
      id: 'P12', title: 'Additional Pump Assembly Products (figure 6, table 9)', titleFr: 'Accessoires de montage et coupelles de rechange', sheets: ['P12'], columns: ['ref', 'pn', 'qty', 'desc'],
      parts: [
        ['Fig. 6', 'PPAM A000350000', null, 'Discharge Surge Chamber (chambre d\'amortissement, refoulement)'], ['Fig. 6', 'PPAM A000380000', null, 'Pressure Gauge (manomètre)'],
        ['Fig. 6', 'PPFMC 3546492', null, 'Pressure Relief Valve (soupape de sûreté)'], ['Fig. 6', 'PPAM A000355000', null, 'Intake Surge Chamber (chambre d\'amortissement, aspiration)'],
        ['Tab. 9', 'PPFMC A3434N', null, 'Piston Rubber 2-1/4, Neoprene (coupelle de piston en néoprène)', { note: 'Pièce de série (repère 40 du manuel).' }],
        ['Tab. 9', 'PPFMC P513766', null, 'Piston Rubber 2-1/4, HSN (coupelle de piston en HSN)'], ['Tab. 9', 'PPFMC 5260052', null, 'Piston Rubber 2-1/4, Carbox Nitrile XNBR (coupelle de piston en nitrile carboxylé)'],
      ],
      note: 'Refoulement : 1 po NPT. Aspiration : 1 1/2 po NPT.',
    },
  ];
}

/** Lignes des listes de la pompe qui mènent à ces documents. */
export const RENVOIS = {
  P01: [
    ['P07', '', null, 'TIME LTD PARTS LIST, 39-… (liste des pièces du catalogue TIME)', { link: 'P07', pseudo: true, no3d: true, note: 'Billes de 7/8 po, chemises en porcelaine, joints en fibre, clapets à disque.' }],
    ['P12', '', null, 'ADDITIONAL PRODUCTS (accessoires de montage et coupelles de rechange)', { link: 'P12', pseudo: true, no3d: true }],
  ],
  P02: [['P09', '', null, "SPLINE SHAFT OPTION (option à arbre d'entrée cannelé)", { link: 'P09', pseudo: true, no3d: true }]],
};
