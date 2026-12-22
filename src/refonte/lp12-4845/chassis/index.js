// Groupe « chassis » de la BTI LP12 refaite : un builder par assemblage, réunis par ../index.js.
import { P003 } from './avant.js';
import { P179 } from './roue.js';
import { P181, P183 } from './essieu.js';
import { P187, P189, P191, P193, P195 } from './direction.js';
import { P197, P199, P201 } from './articulation.js';
import { P203, P217, P219 } from './divers.js';

export { cadreMoteur, poseFlanc } from './arriere.js';
export { PRISES } from './prises.js';
export default { P003, P179, P181, P183, P187, P189, P191, P193, P195, P197, P199, P201, P203, P217, P219 };
