// Groupe « pompe » de la BTI LP12 refaite : un builder par assemblage, réunis par ../index.js.
import pompe from './pompe.js';
import valve from './valve.js';
import pvg from './pvg.js';
import plomberie from './plomberie.js';
export default { ...pompe, ...valve, ...pvg, ...plomberie };
