import { P003, P004, P005, P006, traineau, verinTilt, pinTilt, patte, ancrage, blocIO } from './structure.js';
import { P018, P020, P021, P023, P024, P025, montage } from './boyles.js';
import { P011, P012, MOTEUR } from './tete.js';
import { P014, P016 } from './treuil.js';
import { P007, P008, PRISES } from './groupe.js';
import { P009, P010, EAU } from './waterpack.js';
import { P026, CABLE } from './console.js';
import { SELLE, SERRE_X, AXE, TREUIL } from './cotes.js';
import { S } from './_outils.js';
const {at,group}=S;
function P002(api){
 api.part(1,blocIO()); api.part(13,traineau());
 for(const s of[-1,1]){api.part(12,verinTilt(s));api.part(15,pinTilt(s));api.part(8,patte(s));}
 api.part(9,ancrage());
 api.part(7,api.sub('P003'));api.part(5,api.sub('P004'));api.part(3,api.sub('P005'));api.part(6,api.sub('P006'));
 api.part(16,at(group(api.sub('P025')),[SELLE.x,SELLE.y,0]));
 api.part(2,at(group(api.sub('P012')),[0,AXE,0]));
 api.part(14,at(group(api.sub('P014')),[TREUIL.x,TREUIL.y,0]));
 montage.machine=true; api.part(10,at(group(api.sub('P021')),[SERRE_X,AXE,0],[0,0,Math.PI/2])); montage.machine=false;
 return {view:{dir:[.75,.45,-1]}};
}
export default { P002,P003,P004,P005,P006,P007,P008,P009,P010,P011,P012,P014,P016,P018,P020,P021,P023,P024,P025,P026 };
export const refonte = { date:'2026-12-22', sources:'' };
