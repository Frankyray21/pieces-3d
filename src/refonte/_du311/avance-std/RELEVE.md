# avance-std : mât équipé de la version à roues (P028, dessins P028 et P030)

Repère du mât : axe du trou x = z = 0, dessous de la semelle y = 0, X vers l'avant, Z vers la droite de la machine. Mètres.

## Prises de sortie vers la machine (`P028.view.prises`, liste dans `sorties.js`)
Toutes sont des nez mâles JIC déjà dessinés (`raccordA: { adapt: false }`), au collet.
| Nom | JIC | Usage |
|---|---|---|
| `rotation_A`, `rotation_B` | 12 | moteurs de la tête |
| `avance_A`, `avance_B` | 12 | vérin d'avance |
| `piston_air` | 6 | air du piston cannelé (schéma d'air P492, soupape 22) |
| `air` | 24 | air de forage : boyau de 1 1/2 po, 170 po, P020 repère 3 |
| `eau`, `graisse` | 8, 6 | clapets d'injection de P106 (schéma d'air, repères 49 et 50) |
| `stingerD_R1`, `_E1`, `_R2`, `_E2` | 6 | bloc du stinger droit |
| `stingerG_R1`, `_E1`, `_R2`, `_E2` | 6 | stinger gauche, au flanc droit du mât (tubes 1 à 4) |
| `centreur_PA`, `centreur_PB` | 6 | bloc P092, au flanc droit du mât (tubes 9 et 10) |
| `cales_1`, `cales_2` | 6 | clapet P074 des cales |
| `carrousel_P`, `carrousel_T`, `carrousel_LS`, `carrousel_drain` | 8, 8, 6, 6 | banc du carrousel, côté mât ; passer par le collier du poteau P136-7 |
| `signal_arret`, `signal_position`, `signal_rotation` | câble | arrêt d'urgence, capteur de position, capteur de rotation |
| `debris` | | sortie des débris du centreur |
