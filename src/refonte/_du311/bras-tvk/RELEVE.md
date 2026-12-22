# bras-tvk : relevé, places et prises

Feuilles P070/P072 (bras à tiges V30), P074/P076 (pince), P078 (= P134 des roues), P080, P082. Mètres, X avant, Y haut, Z droite.

## Origine et cotes
- P070 : repère du mât (axe du trou x = z = 0, dessous de la semelle y = 0) ; se pose à l'origine. P072 : 337 px/m en haut, 415 en bas.
- Vérins rotatifs : axe (−0,422 ; −0,4745), bielle 0,2085. Pinces : y = 1,5135 et 0,7555 (configuration 5 pi, note de P034).
- Le châssis se boulonne sur les chapeaux des supports du stinger gauche (y = 0,4735, 0,6501, 1,6611, 1,8679).
- `opts.angle` ferme ou ouvre le bras ; par défaut les mors sont sur l'axe du trou.

## Prises (`view.prises`)
`rotH1`, `rotH2`, `rotB1`, `rotB2` (vérins rotatifs), `pinceH_…`, `pinceB_…` (pinces), `valve1`, `valve2`, `cyl1`, `cyl2`, `cyl2bis`, `collier2`, `collier3`.

## Suppositions
- Intérieur des vérins rotatifs et des vérins de pince : proportions d'après les éclatés, sans cote au manuel.
- Mode ensemble : tout `tvk` passe par `leger(q = 0,42)` ; P070 fait 59 000 triangles.
