// Groupe « moteur » de la BTI LP12 refaite : un builder par assemblage, réunis par ../index.js.
import { P029, P031, P051 } from './installation.js';
import { P033, P035, P037 } from './carburant.js';
import { P039, P041, P043, P045 } from './refroid.js';
import { P067 } from './altern.js';
import { P205, P207, P209, P211 } from './echapp.js';
import { P225 } from './air.js';

export { PRISES } from './prises.js';
export default { P029, P031, P033, P035, P037, P039, P041, P043, P045, P051, P067, P205, P207, P209, P211, P225 };
