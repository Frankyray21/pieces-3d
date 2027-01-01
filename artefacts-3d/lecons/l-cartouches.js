// Leçons : Valve d'équilibrage, bloc foré, accumulateur, filtre. Champs expliqués en tête de lecons.js.
import { accumulateur, blocFore, filtre, stabilisateur } from '../meca/cartouches.js';
import { CHARGE, PRESSION, S } from './sources.js';

// Sources propres à cette famille, lues pour ces leçons.
const DANFOSS_CB = ["Danfoss, valves d'équilibrage : principe, réglage, montage sur le vérin", 'https://assets.danfoss.com/documents/latest/282586/AC447553731525en-000101.pdf'];
const SUN_CBIB = ["Cartouche d'équilibrage Sun CBIB-LBN : hexagone, rapport de pilotage, sens du réglage (fiche d'un distributeur)", 'https://norcanfp.com/product/sun/cbiblbn'];
const TOUT = { sur: ['Bloc foré', 'Cartouches : corps', 'Vérin tenu'], dir: [0.05, 1, 0.6], marge: -0.14 };
const PRES = { sur: ['Cartouche du fond : manchon', 'Cartouche du fond : clapet', 'Cartouche du fond : gros ressort'], dir: [0.1, 0.22, 1], marge: 0.35 };

export default [
  { id: 'bloc-fore', nom: 'Bloc foré à cartouches', f: blocFore, dehors: true,
    trajet: ["L'huile du distributeur entre par un orifice V du bloc et entoure la cartouche de son côté.", "Elle recule le manchon antiretour, sort par le nez et suit le grand trou jusqu'à l'orifice C du vérin.", "Un petit trou percé en biais en envoie un peu sous le piston de pilotage de l'autre cartouche.", "Cette cartouche s'ouvre : l'huile chassée par le vérin la traverse et retourne au distributeur."],
    role: "Un seul morceau de métal percé de trous qui se croisent. Il remplace un paquet de boyaux et de raccords, et il loge les valves en cartouche.",
    etapes: [
      ['Un trou droit, puis un bouchon', "Une mèche perce seulement en ligne droite. Ce grand trou part du bout du bloc, croise les trous du vérin et rejoint le logement de la cartouche. On ferme ensuite son entrée avec un bouchon vissé à ras, puis on visse les deux cartouches.", [16.7, 25.4], [['Mèche', 'Mèche'], ['Bouchon du grand', 'Bouchon à ras'], ['Cartouches : corps', 'Cartouches']], , { sur: ['Bloc foré'], dir: [0.04, 1, 0.66], marge: -0.12 }],
      ["L'huile va au vérin", "Le distributeur pousse l'huile rouge dans l'orifice du côté A. Elle traverse la cartouche A et pousse le piston. L'huile chassée de l'autre bout revient par la cartouche B, que le petit trou en biais tient ouverte.", [0.5, 4.95], [['Huile du distributeur, côté A', 'Du distributeur'], ['Huile du vérin, côté A', 'Vers le vérin'], ['Cartouche B : clapet', 'Cartouche B ouverte'], ['Vérin tenu', 'Le vérin pousse']], , TOUT],
      ['Au repos : les deux côtés sont fermés', "Levier au centre, les boyaux du distributeur n'ont plus de pression et les deux sièges sont fermés. L'huile qui tient la charge reste prise du clapet jusqu'au piston du vérin. Un boyau du distributeur peut lâcher : la charge ne bouge pas.", [5.3, 9.4], [['Cartouche A : clapet', 'Clapet fermé'], ['Huile du vérin, côté A', 'Huile enfermée'], ['Vérin tenu', 'Charge tenue']], , TOUT],
      ["Le petit trou ouvre l'autre cartouche", "Le levier envoie maintenant l'huile du côté B. Le trou en biais mène cette pression sous le piston de pilotage de la cartouche A : il recule contre son gros ressort, et l'huile du vérin peut revenir.", [9.7, 14.1], [['Huile de pilotage', 'Trou de pilotage'], ['Cartouche A : clapet', 'Piston et clapet'], ['Cartouche A : gros', 'Ressort comprimé']], , { sur: ['Cartouche A : clapet', 'Cartouche A : gros', 'Cartouche B : clapet'], dir: [0.05, 1, 0.5], marge: 0.12 }],
    ],
    signes: ["Un bloc de métal à arêtes vives, sans tuyau dedans, avec une lettre et un chiffre frappés près de chaque orifice.", "Des têtes à six pans avec une petite vis creuse au bout : les cartouches et leur réglage.", "Des vis creuses à ras, sans contre-écrou : les bouchons de perçage."],
    confondre: "Un distributeur a des leviers ou des bobines au bout de ses tiroirs. Ici, rien ne se manœuvre à la main. Et un bouchon de perçage n'est pas une vis de réglage : celle-ci a un contre-écrou.",
    sur: [
      ['stm-1500', "Bloc d'avance UMV-10BS-01, deux cartouches CBIB-LHN", 'c', 'P079', "Le bloc et ses orifices sont dessinés d'après la feuille P081 ; les passages à l'intérieur sont supposés. Le schéma de la feuille P096 place les deux valves 21A et 21B entre le distributeur (VA, VB) et le vérin (CA, CB) sans tracer leur pilotage : le pilotage croisé est déduit.", '31'],
      ['du311-std', 'Bloc des centralisateurs : quatre valves et un diviseur de débit', 'c', 'P094', "Sa feuille le dessine avec ses bouchons (repère 5) et donne le symbole de chaque valve, réglée à 3000 psi. La forme du bloc animé est celle de la STM-1500."],
      ['lp12-4845', "Blocs à pilotage croisé des couronnes d'orientation du bras", 'c', 'P008', 'Repères 7 et 8 ; un second bloc porte les repères 25 et 26 de la feuille P009. Chacun reçoit deux cartouches CBCA-LHN, plus petites que celles du dessin.'],
    ],
    securite: `${CHARGE} Ne dévisse jamais un bouchon ou une cartouche d'un bloc sous pression. Sur ces cartouches Sun, visser le réglage le baisse : la charge peut descendre.`, sources: [S.sun, SUN_CBIB, DANFOSS_CB, S.cchst],
    q: ['Le bout du grand trou est fermé par un bouchon vissé à ras. Pourquoi est-il là ?', ["Il règle la pression à laquelle la cartouche s'ouvre.", "Il ferme l'entrée que la mèche a dû faire.", "Il sert à purger l'air du vérin avant la mise en marche.", "Il bloque la cartouche au fond de son logement."], 1, "La mèche entre toujours par une face du bloc. Une fois les trous reliés, cette entrée ne sert plus : on la bouche. Le réglage est la vis au bout de la cartouche, qui tient seule par son filet. Et dévisser ce bouchon ouvrirait un passage sous pression."] },
  { id: 'equilibrage', nom: "Valve d'équilibrage", f: stabilisateur, dehors: true, zoom: 1.12,
    trajet: ["Pour lever, l'huile de la pompe recule le manchon antiretour et entre au-dessus du piston.", "L'huile de l'autre côté du piston ressort par la deuxième cartouche et retourne au distributeur.", "Levier au centre, tout est assis : l'huile qui porte la charge reste enfermée dans le vérin.", "Pour descendre, l'huile envoyée du côté de la tige pousse aussi le piston de pilotage, qui ouvre la valve."],
    role: "Elle retient la charge, même si un boyau éclate, et la laisse redescendre sans emballement.",
    etapes: [
      ['Vissée sur le vérin', "Le bloc porte deux valves et se visse à l'orifice du vérin, sans boyau entre les deux. Pousse le levier : l'huile rouge entre au-dessus du piston, le pied appuie au sol et la foreuse monte.", [0.6, 5.7], [['Vérin', 'Vérin'], ['Bloc de la valve', 'Bloc et ses deux valves'], ['Distributeur', 'Levier'], ['Patin', 'Pied au sol']]],
      ["On lève : l'antiretour laisse passer", "L'huile arrive par le haut du bloc. Elle pousse le manchon vers le vérin : le siège s'éloigne du clapet et l'huile passe autour, presque sans effort. Le gros ressort ne bouge pas.", [0.9, 5.6], [['Cartouche du fond : manchon', 'Manchon reculé'], ['Cartouche du fond : clapet', 'Clapet'], ['Cartouche du fond : gros ressort', 'Gros ressort']], , PRES],
      ['On lâche le levier : tout se ferme', "Le petit ressort ramène le manchon sur sa butée et le siège se plaque contre le clapet. L'huile rouge est enfermée entre la valve et le piston du vérin. Dans les boyaux, il n'y a plus de pression.", [4.9, 9.6], [['Cartouche du fond : manchon', 'Siège fermé'], ['Huile qui porte', 'Huile enfermée'], ['Cartouche du fond : ressort léger', 'Petit ressort']], , PRES],
      ["On descend : la pression d'en face ouvre", "La pompe pousse maintenant du côté de la tige. Un petit trou du bloc mène cette pression sous l'épaulement du piston de pilotage : il recule contre le gros ressort et le clapet s'entrouvre. Si la charge va trop vite, cette pression tombe et la valve se referme.", [10.1, 15.9], [['Ligne de pilotage', 'Pilotage'], ['Cartouche du fond : clapet', 'Piston et clapet'], ['Cartouche du fond : gros ressort', 'Ressort comprimé']], , PRES],
      ['Un boyau éclate : la charge ne tombe pas', "Le boyau se déchire en pleine montée. Sa pression tombe et le manchon revient aussitôt contre le clapet. Quelques gouttes se perdent, mais l'huile qui porte la foreuse n'a aucun chemin pour sortir.", [17.1, 24.4], [['Boyau éclaté', 'Boyau déchiré'], ['Cartouche du fond : manchon', 'Siège fermé'], ['Huile qui porte', 'Huile enfermée']], , { sur: ['Bloc de la valve', 'Boyau éclaté', 'Cartouche du fond : corps', 'Huile qui porte'], dir: [0.12, 0.2, 1], marge: 0.12 }],
    ],
    variantes: [{ pas: 0, sur: ['stm-1500', 'cubex-mri-5200', 'du311', 'dr1500-u'], etape: ['Vissée sur le vérin', "Le dessin montre une patte. Sur cette foreuse, le même montage tient le mât ou la glissière : la charge change, la valve travaille pareil. Pousse le levier : l'huile rouge entre au-dessus du piston, la tige sort et la charge monte.", [0.6, 5.7], [['Vérin', 'Vérin'], ['Bloc de la valve', 'Bloc et ses deux valves'], ['Distributeur', 'Levier']]] }],
    signes: ["Un bloc vissé directement à l'orifice du vérin, sans boyau entre les deux.", "Des cartouches à six pans, avec au bout une petite vis creuse et son contre-écrou.", "Un tube rigide qui part du bloc vers l'autre orifice du vérin."],
    confondre: "Un clapet antiretour piloté retient aussi la charge, mais il n'a ni gros ressort ni vis de réglage : il s'ouvre en grand ou il reste fermé, il ne freine pas la descente. Ce sont des clapets de ce genre qui tiennent les pattes de la DU311 sur chenilles (P332).",
    sur: [
      ['dr600-mu', 'Pattes HB-014 et HB-015', 'c', 'P005', "Le plan hydraulique DR600-MU-HYD-114 montre un bloc à deux valves croisées sur chaque patte. La forme du bloc dessiné ici est celle de la STM-1500.", '7'],
      ['stm-1500', 'Bloc YEJ et deux cartouches CBCA-LHN sur les vérins de la bascule', 'c', 'P019', "Bloc, raccords et tube rigide sont dessinés d'après cette feuille. Ici, la charge est une patte ; sur cette foreuse, c'est la glissière.", '13'],
      ['du311-std', 'Stabilisateurs', 'c', 'P316', "L'intérieur de la cartouche est dessiné d'après la coupe de la feuille P320. Le schéma P498 montre deux valves croisées par patte, réglées à 3500 psi."],
      ['lp12-4845', 'Vérins stabilisateurs', 'c', null, 'Deux valves croisées sur chaque patte, selon le schéma de la feuille P002.', 'P001:12'],
      ['cubex-mri-5200', 'Vérins du mât', 'c', 'F08', 'Repère 14 (deux valves) ; repères 21 et 36 du schéma F19. Plusieurs autres vérins ont des clapets pilotés (F20, repères 12, 13, 18 et 33).', 'F04:5>14'],
      ['du311', "Vérin de la béquille de mât et autres vérins de l'avance", 'c', 'P148', 'Les pattes ont des clapets antiretour pilotés (P332).', '1'],
      ['dr1500-u', "Vérins d'inclinaison", 'p', null, "La liste nomme le vérin (HBU3532), pas sa valve.", 'P002:12'],
      ['cubex-mri-6200', 'Vérins stabilisateurs', 'v', null, 'Le schéma hydraulique manque au dossier.', 'P01:10'],
    ],
    securite: `${CHARGE} Ne touche jamais à la vis de réglage quand une charge est levée : sur ces cartouches Sun, visser baisse le réglage et la charge peut descendre.`, sources: [S.sun, DANFOSS_CB, S.cchst],
    q: ['Le boyau du levage éclate pendant que la foreuse est levée. Que fait la patte ?', ["Elle rentre d'un coup, car l'huile sort par la déchirure.", "Elle reste en place, car la valve garde l'huile.", 'Elle rentre lentement, freinée par le gros ressort.', 'Elle reste en place, car la pompe compense la fuite.'], 1, "Le siège est fermé entre le vérin et le boyau : l'huile n'a aucun chemin vers la déchirure. Ce n'est pas la pompe qui tient la charge, elle peut être arrêtée. Et le gros ressort ne freine que pendant une descente commandée."] },
  { id: 'accumulateur', nom: 'Accumulateur', f: accumulateur, dehors: true,
    trajet: ["L'huile en trop monte dans la bouteille.", "Elle écrase la vessie d'azote et reste sous pression.", "Quand la pression baisse, l'azote la repousse dans la ligne."],
    role: "Il emmagasine de l'huile sous pression et la rend tout de suite quand le circuit en manque.",
    etapes: [
      ['Il se charge', "La pression monte dans la ligne. L'huile entre et comprime l'azote de la vessie, comme un ressort.", [0.3, 5.1], [['Vessie', 'Azote comprimé'], ['Huile en', 'Huile en réserve'], ['Manomètre', 'La pression monte']]],
      ['Il rend son huile', "La pompe ne suffit plus, ou s'arrête. L'azote se détend et repousse l'huile dans la ligne : la pression baisse lentement au lieu de tomber.", [6.4, 11.1], [['Vessie', "L'azote se détend"], ['Ligne', "L'huile repart"], ['Manomètre', 'La pression baisse']]],
    ],
    signes: ["Bouteille d'acier aux bouts arrondis, souvent debout.", "Une valve de gonflage sous un capuchon à un bout, le raccord d'huile à l'autre.", "Une étiquette de pression d'azote."],
    confondre: "Un petit réservoir d'air a une purge en bas et des boyaux d'air. Un accumulateur est branché sur une ligne d'huile.",
    sur: [['stm-1500', 'Accumulateurs de 1 gal (AM3051003) et de 1/2 gal', 'c', 'P079', 'Le type à vessie est supposé.', '16']],
    securite: "Il reste sous pression moteur arrêté. Vide le côté huile avant tout travail. On le gonfle à l'azote sec, jamais à l'oxygène ni à l'air : risque d'explosion.", sources: [S.cchst],
    q: ["Le moteur est arrêté et cadenassé. L'accumulateur est-il sans danger ?", ["Oui, la pompe ne tourne plus", "Non, l'azote garde l'huile sous pression"], 1, "L'énergie est stockée dans le gaz. Il faut vider le côté huile, puis vérifier au manomètre."] },
  { id: 'filtre', nom: 'Filtre à huile', f: filtre, dehors: true,
    trajet: ["L'huile sale entre dans le bol, autour de la cartouche.", "Elle traverse le papier, de dehors vers dedans.", "Elle remonte propre par le centre et sort.", "Si le papier est bouché, elle passe par le clapet de dérivation, sans être filtrée."],
    role: "Il retient les particules avant qu'elles usent les pompes, les tiroirs et les moteurs.",
    etapes: [
      ['De dehors vers dedans', "L'huile sale descend autour de la cartouche, traverse le papier plissé, puis remonte propre par le centre.", [0.3, 4.6], [['Cartouche', 'Cartouche plissée'], ['Arrivée', 'Huile sale'], ['Huile propre', 'Huile propre']]],
      ['Il se colmate', "Les saletés s'accumulent. L'huile passe de plus en plus mal et l'indicateur monte.", [5, 10.3], [['Saletés', 'Saletés arrêtées'], ['Indicateur', 'Indicateur de colmatage']]],
      ["Le clapet de dérivation s'ouvre", "Trop bouché, le filtre se protège : le clapet s'ouvre et l'huile passe à côté du papier. Le circuit fonctionne encore, mais avec de l'huile sale.", [10.6, 15.5], [['Clapet', 'Clapet ouvert'], ['Dérivation', 'Huile non filtrée']]],
    ],
    signes: ["Un bol ou une cartouche vissée sous une tête à deux gros raccords.", "Un indicateur : petit cadran, voyant ou bouton rouge.", "Le filtre de retour est près du réservoir. Le filtre de pression a un bol d'acier épais."],
    confondre: null,
    sur: [['stm-1500', 'Filtre de retour RTF-47 avec dérivation', 'c', 'P073'], ['dr1500-u', 'Filtre de pression SF070', 'c', 'P007', null, '7'], ['lp12-4845', 'Filtre de la ligne de pompe', 'c', 'P083'], ['du311', "Filtre d'huile du surpresseur", 'c', 'P282'], ['dr600-mu', 'Filtre de retour', 'p', null], ['cubex-mri-6200', 'Filtre visible sur photo', 'c', null, 'Le modèle de cartouche reste à lire.', 'P01:F11.29']],
    securite: PRESSION, sources: [],
    q: ["L'indicateur est au rouge, mais tout fonctionne encore. Pourquoi changer le filtre ?", ["Parce que l'huile passe à côté du papier, sans être filtrée", "Parce que la pompe va s'arrêter d'elle-même", "Ce n'est pas nécessaire"], 0, "Le clapet de dérivation laisse passer l'huile sale. L'usure continue sans se voir."] },
];
