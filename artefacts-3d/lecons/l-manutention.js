// Leçons : direction articulée, carrousel de tiges. Champs expliqués en tête de lecons.js.
import { carrousel, direction } from '../meca/manutention.js';

export default [
  { id: 'direction', nom: 'Direction articulée', f: direction,
    trajet: ["L'huile de la pompe arrive à la soupape de direction (rouge).", "Le tiroir l'envoie dans les boyaux A ou dans les boyaux B.", "Elle entre au fond d'un vérin et du côté de la tige de l'autre.", "Un vérin s'allonge, l'autre raccourcit : le châssis plie.", "Les deux autres chambres se vident par l'autre boyau, puis la soupape, vers le réservoir (bleu)."],
    role: "Le porteur se plie en son milieu pour tourner, sans braquer les roues.",
    etapes: [
      ['Le tiroir choisit le côté', "Le conducteur commande la soupape. Son tiroir se déplace en proportion : un peu pour un virage lent, beaucoup pour un virage rapide. L'huile de la pompe part dans les boyaux A ou B.", [0.3, 3.2], [['Commande', 'Commande'], ['Soupape de direction : tiroir', 'Tiroir proportionnel'], ['Arrivée', 'Huile de la pompe']], 0.6],
      ["L'un pousse, l'autre tire", "Deux vérins pareils relient les deux moitiés, un de chaque côté de l'articulation. Chaque boyau se partage : il nourrit le fond d'un vérin et le côté de la tige de l'autre. Le premier s'allonge, le second se raccourcit, et la machine se plie.", [4.6, 9.8], [['Vérins', 'Vérins de direction'], ['Boyaux A', 'Boyaux A'], ['Boyaux B', 'Boyaux B']]],
      ['Tiroir au centre : ça tient', "Le tiroir ferme A et B. L'huile reste enfermée dans les deux vérins et l'angle ne bouge plus. Des soupapes de choc protègent les boyaux si une roue frappe un obstacle ; elles ne sont pas dessinées.", [9.7, 11.5], [['Soupape de direction : tiroir', 'Tiroir au centre'], ['Butées', 'Butées'], ['Axe', 'Pivots']]],
      ["L'arrière suit l'avant", "Les roues arrière passent presque dans les traces des roues avant : c'est utile dans une galerie étroite. Un capteur sur l'articulation donne l'angle au système.", [4.6, 14.4], [['Châssis avant', 'Châssis avant'], ['Châssis arrière', 'Châssis arrière'], ['Capteur', "Capteur d'angle"]]],
    ],
    signes: ["Un gros axe vertical entre les deux moitiés du porteur.", "Un vérin de chaque côté de cet axe."],
    confondre: null,
    sur: [['lp12-4845', 'Vérins 815-0217 et soupape proportionnelle', 'c', 'P187', 'Pages P187, P197 et P223, schéma 628-2440. Place de la soupape, forme du châssis et butées simplifiées.']],
    securite: "Ne te place jamais entre les deux moitiés, moteur en marche. Pose la barre de blocage avant un entretien.", sources: [],
    q: ["Quelle est la zone la plus dangereuse d'un porteur articulé ?", ["Derrière la cabine", "L'articulation, entre les deux moitiés"], 1, "L'espace se ferme quand la machine se plie. On y pose la barre de blocage avant d'y travailler."] },
  { id: 'carrousel', nom: 'Carrousel de tiges', f: carrousel,
    trajet: ["L'huile entre dans le moteur (rouge) et ressort (bleu).", "Il fait un tour par cran ; dans l'autre sens, il range les tiges.", "Les vérins du bras et de la pince reçoivent la leur à part."],
    plein: true,
    role: "Il range les tiges en cercle et en présente une à la fois, exactement au même endroit.",
    etapes: [
      ['Le doigt fait avancer un cran', "Le doigt du meneur entre dans une fente de la croix de Malte et fait tourner le carrousel d'un douzième de tour.", [5.1, 8], [['Meneur', 'Meneur et doigt'], ['Croix', 'Croix de Malte']], 0.5],
      ["Puis il le bloque", "Entre deux crans, la partie ronde du meneur s'appuie dans le creux de la croix. Le carrousel ne peut plus bouger pendant que le bras prend la tige.", [8.2, 13.2], [['Meneur', 'Partie ronde : verrou'], ['Tiges', 'Tiges']]],
      ['Dix-sept tiges sur douze crans', "Les disques à fentes poussent les tiges, et une piste fixe en spirale les guide. À chaque cran, toutes avancent d'une place : celles du fond se rapprochent du bord, et la première arrive à la sortie.", [5.1, 16], [['Piste', "Plaques d'usure en spirale"], ['Tiges', '17 tiges'], ['Croix', '12 crans']], 0.8],
      ['Le bras prend la tige', "Le bras pivote sur son arbre vertical, la pince serre la tige et l'amène vers le mât. Au retour, il range la tige et le moteur tourne dans l'autre sens.", [0.2, 5.2], [['Bras : bras', 'Bras et pince'], ['Bras : vérins', 'Vérins de pivotement'], ['Bras : arbre', 'Arbre']]],
    ],
    signes: ["Un tambour de tiges à côté du mât.", "À un bout, une roue à fentes profondes et un petit moteur."],
    confondre: null,
    sur: [['du311-std', 'Carrousel de 17 tiges', 'c', 'P108', "Croix de Malte à 12 crans confirmée à la page P110, bras de tige aux pages P116 et P118. Le guidage en spirale est déduit des plaques d'usure. Place du bras supposée."]],
    securite: "Garde les mains hors du carrousel : il avance d'un coup.", sources: [],
    q: ["Qu'apporte la croix de Malte ?", ["Une rotation continue et rapide", "Un cran exact, puis un blocage"], 1, "Le doigt avance d'un cran, puis le meneur verrouille jusqu'au tour suivant."] },
];
