// Retouche des boyaux que calculer.mjs passe mal : pour chaque boyau nommé, cherche au hasard puis affine une courbe lisse (bouts droits ou coudés,
// zéro à deux points de passage) entre les maillages réels de P010, et n'écrit que si elle est meilleure. À relancer après calculer.mjs.
//   S=<secondes par boyau> node src/refonte/_du311/chassis-tvk/retoucher.mjs '<départ>arrivée>' …
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311/index.js';
import { bout } from './reseau.js';
import { RB } from './liens.js';
import { DATA } from './boyaux.data.js';
import { LEVEE as LEV } from './machine.js';
const FICHIER = new URL('./boyaux.data.js', import.meta.url), ids = process.argv.slice(2).filter((id) => DATA.boyaux[id] || console.log('inconnu', id)), V = (a) => new THREE.Vector3(...a);
const m=buildProcedural(B,'P010',{ensemble:true});m.root.updateMatrixWorld(true);
const H=0.02,key=(x,y,z)=>(Math.floor(x/H)+500)*1048576+(Math.floor(y/H)+500)*1024+Math.floor(z/H)+500;
const ajoute=[],faits=new Set();
function nuage(cache,box){const G=new Map(),M=new THREE.Matrix4(),I=new THREE.Matrix4(),t=[0,1,2].map(()=>new THREE.Vector3()),q=new THREE.Vector3();let n=0;
 m.root.traverse(o=>{if(!o.isMesh)return;for(let p=o;p;p=p.parent)if(p.userData.circuitFrom&&cache.has(p.userData.circuitFrom+'>'+p.userData.circuitTo))return;if(o.geometry.userData.circuitFrom&&cache.has(o.geometry.userData.circuitFrom+'>'+o.geometry.userData.circuitTo))return;
 const g=o.geometry,P=g.attributes.position,X=g.index?.array,c=X?X.length:P.count;for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){M.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(k,I);M.multiply(I);}
 for(let i=0;i<c;i+=3){for(let j=0;j<3;j++)t[j].fromBufferAttribute(P,X?X[i+j]:i+j).applyMatrix4(M);const lo=Math.min,hi=Math.max;if(hi(t[0].x,t[1].x,t[2].x)<box.min.x||lo(t[0].x,t[1].x,t[2].x)>box.max.x||hi(t[0].y,t[1].y,t[2].y)<box.min.y||lo(t[0].y,t[1].y,t[2].y)>box.max.y||hi(t[0].z,t[1].z,t[2].z)<box.min.z||lo(t[0].z,t[1].z,t[2].z)>box.max.z)continue;
 const e=Math.max(1,Math.ceil(Math.max(t[0].distanceTo(t[1]),t[1].distanceTo(t[2]),t[2].distanceTo(t[0]))/0.012));for(let a=0;a<=e;a++)for(let b=0;b<=e-a;b++){q.copy(t[0]).multiplyScalar(a/e).addScaledVector(t[1],b/e).addScaledVector(t[2],1-(a+b)/e);if(!box.containsPoint(q))continue;const h=key(q.x,q.y-LEV,q.z);let l=G.get(h);if(!l)G.set(h,l=[]);if(l.length<60){l.push(q.x,q.y-LEV,q.z);n++;}}}}});
 for(const a of ajoute){q.set(a[0],a[1]+LEV,a[2]);if(!box.containsPoint(q))continue;const h=key(...a);let l=G.get(h);if(!l)G.set(h,l=[]);l.push(...a);}return G;}
const dist=(G,p,R)=>{let b=R*R;const n=Math.ceil(R/H),x=Math.floor(p.x/H),y=Math.floor(p.y/H),z=Math.floor(p.z/H);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)for(let k=-n;k<=n;k++){const l=G.get((x+i+500)*1048576+(y+j+500)*1024+z+k+500);if(l)for(let s=0;s<l.length;s+=3){const d=(l[s]-p.x)**2+(l[s+1]-p.y)**2+(l[s+2]-p.z)**2;if(d<b)b=d;}}return Math.sqrt(b);};
const rnd=(a,b)=>a+Math.random()*(b-a);
let out=readFileSync(FICHIER,'utf8');
for(const id of ids){const x=DATA.boyaux[id],r=RB[x.t],pa={p:x.a.slice(0,3),d:x.a.slice(3)},pb={p:x.b.slice(0,3),d:x.b.slice(3)};
 const box=new THREE.Box3().setFromPoints([V(pa.p),V(pb.p)]).expandByScalar(+process.env.M||0.6);box.min.y+=LEV;box.max.y+=LEV;const G=nuage(new Set([id,...faits]),box);
 const nu=x.c==='asp',bn=(p)=>({p:V(p.p),d:V(p.d).normalize(),fin:V(p.p).addScaledVector(V(p.d).normalize(),0.02)}); // aspiration de P212 : bout cannelé, sans raccord
 const E=(p,cur)=>{if(nu)return[{v:null,b:bn(p)}];const L=[null,cur];const d=V(p.d);for(const v of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])if(Math.abs(d.dot(V(v)))<0.75)L.push(v);return L.map(v=>({v,b:bout(p,r,v,p===pa?x.na:x.nb)}));};
 const EA=E(pa,x.va),EB=E(pb,x.vb);
 const memo=new Map(),cl=(p)=>{const k=`${Math.round(p.x*400)},${Math.round(p.y*400)},${Math.round(p.z*400)}`;let v=memo.get(k);if(v===undefined)memo.set(k,v=dist(G,p,r+0.006));return v;};
 const trajet=(g)=>{const a=EA[g.a].b,b=EB[g.b].b,P=[a.fin],T=[a.d.clone()];if(g.m)for(const c of g.m){P.push(V(c.p));T.push(V(c.t).normalize());}P.push(b.fin);T.push(b.d.clone().negate());const pts=[];for(let i=1;i<P.length;i++){const L=P[i].distanceTo(P[i-1]),c=new THREE.CubicBezierCurve3(P[i-1],P[i-1].clone().addScaledVector(T[i-1],L*g.h[2*i-2]),P[i].clone().addScaledVector(T[i],-L*g.h[2*i-1]),P[i]);const n=Math.max(4,Math.ceil(L*1.3/(0.6*r)));for(let k=i>1?1:0;k<=n;k++)pts.push(c.getPoint(k/n));}return {a,b,pts};};
 const note=(g)=>{const {a,b,pts}=g.pts?g:trajet(g);let s=0,pire=0,rm=99,L=0;for(let i=1;i<pts.length;i++)L+=pts[i].distanceTo(pts[i-1]);for(let i=1;i<pts.length-1;i++){const u=pts[i].clone().sub(pts[i-1]),v=pts[i+1].clone().sub(pts[i]),an=u.angleTo(v);const R=an>1e-4?(u.length()+v.length())/2/an/r:99;if(R<rm)rm=R;if(R<4)s+=(4-R)*0.6;}
  if(s>30)return{s:s+100,rm,pire:9,L};for(const p of pts){const e=r+0.003-cl(p);if(e>0){s+=e/r*1.2;if(e>pire)pire=e;}}
  for(const q of [a,b])for(const t of [0.4,1]){const p=q.p.clone().lerp(q.fin,t);const e=r-cl(p);if(e>0){s+=e/r*0.3;}} s+=L*0.8+(pire/r)*2+(pire>0.4*r?8:0)+(rm<3.8?(3.8-rm)*5:0)+(L<3*r?4:0);return{s,rm,pire,L};};
 const pt=()=>({p:[rnd(box.min.x,box.max.x),rnd(box.min.y-LEV,box.max.y-LEV),rnd(box.min.z,box.max.z)],t:[rnd(-1,1),rnd(-1,1),rnd(-1,1)]});
 let best=null;const fin=Date.now()+(+process.env.S||40)*1000;const top=[];
 while(Date.now()<fin){let g;if(top.length>30&&Math.random()<0.85){const s=top[Math.floor(Math.random()**2*top.length)].g;g=structuredClone(s);const f=10**rnd(-2.5,-0.7);if(Math.random()<0.1)g.a=Math.floor(rnd(0,EA.length));if(Math.random()<0.1)g.b=Math.floor(rnd(0,EB.length));g.h=g.h.map(h=>Math.min(1,Math.max(0.15,h+rnd(-f,f)*2)));for(const c of g.m){c.p=c.p.map(v=>v+rnd(-f,f));c.t=c.t.map(v=>v+rnd(-f,f)*3);}}
  else {const n=Math.floor(rnd(0,3));g={a:Math.floor(rnd(0,EA.length)),b:Math.floor(rnd(0,EB.length)),m:Array.from({length:n},pt),h:Array.from({length:2*n+2},()=>rnd(0.25,0.6))};}
  const n=note(g);if(top.length<60||n.s<top.at(-1).s){top.push({s:n.s,g,n});top.sort((a,b)=>a.s-b.s);if(top.length>60)top.pop();}}
 const lu=[];for(let i=0;i<x.p.length;i+=3)lu.push(V(x.p.slice(i,i+3)));const a0=nu?bn(pa):bout(pa,r,x.va,x.na),b0=nu?bn(pb):bout(pb,r,x.vb,x.nb),av=note({a:a0,b:b0,pts:new THREE.CatmullRomCurve3(lu.slice(1,-1),false,'centripetal').getSpacedPoints(Math.max(8,Math.ceil(lu.length*2)))});
 best=top[0];const dit=(n)=>`pli ${n.rm.toFixed(1)} dans ${(n.pire*1000).toFixed(1)} mm, ${n.L.toFixed(2)} m, note ${n.s.toFixed(2)}`;console.log(id,'| avant',dit(av),'| après',dit(best.n));
 if(!(best.s<av.s)){continue;}
 const {pts}=trajet(best.g);
 const y={...x,va:EA[best.g.a].v??null,vb:EB[best.g.b].v??null,p:[pts[0],...pts.filter((_,i)=>i%2===0||i===pts.length-1),pts.at(-1)].flatMap(p=>p.toArray().map(v=>+v.toFixed(4)))};
 y.p.splice(0,3,...EA[best.g.a].b.p.toArray().map(v=>+v.toFixed(4)));y.p.splice(-3,3,...EB[best.g.b].b.p.toArray().map(v=>+v.toFixed(4)));
 const re=out.split('\n'),i=re.findIndex(l=>l.startsWith(JSON.stringify(id)+':'));re[i]=JSON.stringify(id)+': '+JSON.stringify(y)+(re[i].endsWith(',')?',':'');out=re.join('\n');
 writeFileSync(FICHIER,out);faits.add(id);const w=new THREE.Vector3(),z=new THREE.Vector3();for(let i=1;i<pts.length;i++){w.copy(pts[i]).sub(pts[i-1]).normalize();const n=new THREE.Vector3(...(Math.abs(w.y)<0.8?[0,1,0]:[1,0,0])).cross(w).normalize();for(let k=0;k<12;k++){z.copy(n).applyAxisAngle(w,k*Math.PI/6).multiplyScalar(r).add(pts[i]);ajoute.push(z.toArray());}}
}
