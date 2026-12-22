// Glissières, actionneur rotatif, plaque de mât, vérins, laser, bloc Accrafeed (DU311 refaites à neuf).
// tvk : version à chenilles ; std : version à roues. Origines et cotes : RELEVE.md.
import { P170tvk, P168tvk, P170std, P168std, P180std } from './cadre.js';
import { actionneur } from './actionneur.js';
import { P176, P178tvk, P178std, P028, P158 } from './verins.js';
import { P024, P026, P156, P160 } from './plaque.js';
import { laser, lasers, P186, P200, P202, P204 } from './petits.js';
import { allege } from './commun.js';

export const tvk = allege({ P024, P026, P028, P168: P168tvk, P170: P170tvk, P172: actionneur(false), P176, P178: P178tvk, P180: lasers('P182'), P182: laser });
export const std = allege({ P156, P158, P160, P168: P168std, P170: P170std, P174: actionneur(true), P178: P178std, P180: P180std, P182: lasers('P184'), P184: laser, P186, P200, P202, P204 });
