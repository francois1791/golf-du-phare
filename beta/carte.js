// carte.js : la nouvelle carte du parcours, dessinée d'après les relevés LiDAR, et ses quatre styles (styles.js).
// Le dessin vient des bancs d'essai (pistes 1 et 10, faites avec Fable) ; ici on ne garde que les styles retenus.
import {STY} from './styles.js';
export async function init(C){
const {D,dem,x0,z0,WM,HM,THREE}=C;const BASE=C.base;let STYLE=STY[C.style]?C.style:'sauge',LAB=STY[STYLE].n;const TMP=[];
const PAPER='#ece4d2',INK='#2b2a26';
const MAQ={rough:'#ebdebc',fairway:'#d4d7a6',fw2:'#c5c996',tee:'#ccd09e',green:'#b6c58b',green2:'#c6d39c',sand:'#f3ead0',water:'#a9c3c6',path:'#9b8b6a',edge:'#6f6c50'};
const NET={rough:'#cfca98',fairway:'#b3c482',fw2:'#a1b571',tee:'#aabd77',green:'#9cb86c',green2:'#b0c97e',sand:'#f6e7c3',water:'#8fb4b6',path:'#b8a57f',edge:'#55633a'};
const FLAT={rough:PAPER,fairway:'#dbdcb6',fw2:'#dbdcb6',tee:'#d6d9b4',green:'#c9d6a4',green2:'#c9d6a4',sand:'#f5efdc',water:'#c9d7d6',path:'#b9ad92',edge:'#5f5c4f'};
const A={
 11:{name:'maquette',pal:MAQ,relief:{dark:'#4d5a78',aD:.78,light:'#fff3d6',aL:.48,ao:.5},shadow:.34,canopy:'photo',grain:.06,edges:'soft'},
 12:{name:'hybride',photo:{sat:.22,warm:.12,lift:.14,paper:.14},pal:NET,play:.9,relief:{dark:'#3a5266',aD:.5,light:'#fff6dc',aL:.32,ao:.3},canopy:'photo-over',grain:.06,edges:'ink-thin'},
 13:{name:'essences',pal:MAQ,relief:{dark:'#4d5a78',aD:.78,light:'#fff3d6',aL:.48,ao:.5},shadow:.34,canopy:'essences',grain:.06,edges:'soft'},
 14:{name:'photo-relief',photo:{sat:.1,warm:.1,lift:.06,paper:.1},relief:{dark:'#33405a',aD:.55,light:'#fff4dc',aL:.4,ao:.35},grain:.04,edges:'ink-thin'},
 15:{name:'aquarelle',pal:null,relief:{dark:'#3a5266',aD:.55,light:'#fff6dc',aL:.4,ao:.3},shadow:.38,canopy:'paint-photo',grain:.14,edges:'water'},
 21:{name:'topo',pal:FLAT,flat:true,canopy:'plan',contours:{minor:.22,major:.45,green:.5},grain:.03,edges:'ink-fine',ao:.18},
 22:{name:'pentes',pal:FLAT,flat:true,canopy:'plan',contours:{minor:.18,major:.35,green:.28},slope:true,arrows:true,grain:.03,edges:'ink-fine',ao:.15},
 23:{name:'lidar',pal:null,lidar:true,grain:.05,edges:'ink-hair'},
 24:{name:'cotes',pal:FLAT,flat:true,canopy:'plan',contours:{major:.3},spots:true,grain:.03,edges:'ink-fine',ao:.15},
 25:{name:'plan2d',pal:FLAT,flat:true,canopy:'plan',contours:{minor:.2,major:.4},md:.35,arrows:true,grain:.03,edges:'ink-fine',ao:.15,top:true},
 // dix pistes dérivées de M1 « courbes fines » (règles de dessin : lidar/m1x/IDEES.md, écrites avec Fable)
 31:{name:'m1fin',pal:FLAT,flat:true,m1:{k:1,labels:true},mes:'m1',grain:.03,ao:.12},
 32:{name:'tanaka',pal:FLAT,flat:true,tanaka:true,mes:'tanaka',grain:.03,ao:.06},
 33:{name:'estompe',pal:FLAT,flat:true,m1:{k:1,labels:true},shade:true,mes:'shade',grain:.03,ao:.1},
 34:{name:'devers',pal:FLAT,flat:true,m1:{k:.8},camber:true,mes:'chevrons',grain:.03,ao:.1},
 35:{name:'hachures',pal:FLAT,flat:true,m1:{k:.4},hach:true,mes:'hach',grain:.03,ao:.1},
 36:{name:'ecoulement',pal:FLAT,flat:true,m1:{k:.3},flow:true,mes:'flow',grain:.03,ao:.1},
 37:{name:'obstacles',pal:FLAT,flat:true,m1:{k:.8},rings:true,bunk:true,mes:'bunk',grain:.03,ao:.1},
 38:{name:'cotes',pal:FLAT,flat:true,m1:{k:.9,labels:true},arcs:true,mes:'spots',grain:.03,ao:.1},
 39:{name:'ligne',pal:FLAT,flat:true,m1:{k:.8},blind:true,linetrees:true,mes:'blind',grain:.03,ao:.1},
 40:{name:'encre',pal:FLAT,flat:true,ink:true,m1:{k:.5,ink:true,labels:true},mes:'ink',grain:.02}
};
/*F10CFG-BEGIN*/
// piste 10 creusée : variantes 201+ (x = options du peintre paintInk)
const HV={minor:.17,major:.32,fairway:.26,green:.34,tee:.18,bunker:.18,water:.14,tree:.16,g10:.06,g50:.11}; // hiérarchie renforcée
const VERT='#1f3a2b';
const XB={wt:HV,aFw:.95,aTree:.9,cont:{k:.62}};
Object.assign(A,{
 201:{name:'encre-forte',pal:FLAT,mes:'ink',grain:.02,x:{...XB}},
 202:{name:'encre-verte',pal:FLAT,mes:'ink',grain:.02,x:{...XB,ink:VERT}},
 203:{name:'green-teinte',pal:FLAT,mes:'ink',grain:.02,x:{...XB,fills:{green:'#d8e0bd'}}},
 204:{name:'lisere',pal:FLAT,mes:'ink',grain:.02,x:{...XB,ink:VERT,lisere:{green:['#b9cf95',1.6,.9],fairway:['#cfd6a8',2.2,.8],tee:['#cfd6a8',1,.8],water:['#b5ccd0',2,.9],bunker:['#e6d6a4',.8,.8]}}},
 205:{name:'quatre-encres',pal:FLAT,mes:'ink',grain:.02,x:{...XB,c:{cont:'#8a5a2b',water:'#2f6477',tree:'#2f5d3a',green:'#2f5d3a',tshadow:'#2f5d3a'},cont:{k:.75}}},
 206:{name:'papier-clair',pal:FLAT,mes:'ink',grain:.02,x:{...XB,paper:'#f6f0e2'}},
 207:{name:'papier-froid',pal:FLAT,mes:'ink',grain:.02,x:{...XB,paper:'#e9e8dc',ink:'#23302c'}},
 208:{name:'double-tonte',pal:FLAT,mes:'ink',grain:.02,x:{...XB,fw:'double',green:'double',mow:true}},
 209:{name:'rough-pointille',pal:FLAT,mes:'ink',grain:.02,x:{...XB,rough:'dots',sand:'fine',water:'rive'}},
 210:{name:'rough-touffes',pal:FLAT,mes:'ink',grain:.02,x:{...XB,rough:'tufts',sand:'fine',water:'waves'}},
 211:{name:'arbres-festons',pal:FLAT,mes:'ink',grain:.02,x:{...XB,trees:'scallop-dot'}},
 212:{name:'arbres-hachures',pal:FLAT,mes:'ink',grain:.02,x:{...XB,trees:'hatch'}},
 213:{name:'courbes-tiretees',pal:FLAT,mes:'ink',grain:.02,x:{...XB,cont:{k:.7,dash:[2.2,1.3]}}},
 214:{name:'ombres-arbres',pal:FLAT,mes:'ink',grain:.02,x:{...XB,tshadow:true,trees:'scallop'}},
 215:{name:'relief-hachures',pal:FLAT,mes:'ink',grain:.02,x:{...XB,relief:'hatch'}},
 216:{name:'relief-pointille',pal:FLAT,mes:'ink',grain:.02,x:{...XB,relief:'stipple'}},
 217:{name:'talus-lehmann',pal:FLAT,mes:'ink',grain:.02,x:{...XB,relief:'lehmann',talus:true,cont:{k:.45}}},
 218:{name:'courbes-ombrees',pal:FLAT,mes:'ink',grain:.02,x:{...XB,relief:'tanaka'}},
 219:{name:'levres-bunker',pal:FLAT,mes:'ink',grain:.02,x:{...XB,lip:true,talus:true,sand:'fine'}},
 220:{name:'gravure',pal:FLAT,mes:'ink',grain:.02,x:{...XB,trees:'scallop-dot',tshadow:true,lip:true,talus:true,relief:'lehmann',sand:'fine',water:'rive',cont:{k:.5}}},
 221:{name:'greenkeeper',pal:FLAT,mes:'ink',grain:.02,x:{...XB,ink:VERT,fills:{green:'#d8e0bd'},fw:'double',green:'double',mow:true,rough:'dots',sand:'fine',lip:true}},
 222:{name:'gras-maigre',pal:FLAT,mes:'ink',grain:.02,x:{...XB,wt:{...HV,fairway:.42,green:.55,bunker:.3,tee:.25,tree:.1,minor:.1,major:.22},aTree:.7,cont:{k:.5}}},
 223:{name:'talus-levres',pal:FLAT,mes:'ink',grain:.02,x:{...XB,relief:'lehmann',talus:true,lip:true,sand:'fine',cont:{k:.45}}},
});
/*F10CFG-END*/
// ---- F1 : essais sur la piste 1 « M1 affiné » (approches 101+) ----
{const V=(name,pal,f)=>({name,pal:{...FLAT,...pal},flat:true,f1:f||{},mes:'m1'});
 const SAUGE={fairway:'#d6d9bf',tee:'#d0d5ba',green:'#bdcaa9'},OLIVE={fairway:'#dcd8a6',tee:'#d6d3a0',green:'#c2c583'},
   CELADON={fairway:'#d5ddc6',tee:'#cfd9c2',green:'#b2cfb5',water:'#bfd3d8'},MOUSSE={rough:'#e8e0c9',fairway:'#c6cc9a',tee:'#bfc793',green:'#a5bb78',water:'#b4c9c9'};
 const VF='#3f5236',VF2='#5b6e4c';
 Object.assign(A,{
 // palettes
 101:V('sauge',SAUGE,{tree:{fill:'#c6c9b7'}}),
 102:V('olive',OLIVE,{tree:{fill:'#d3cda9'}}),
 103:V('celadon',CELADON,{tree:{fill:'#c4cdbd'}}),
 104:V('mousse',MOUSSE,{tree:{fill:'#bcbf9b'}}),
 105:V('deux-verts',{fairway:'#dbdcb6',tee:'#dbdcb6',green:'#b7cf8c'},{tree:{fill:'#e3dbc6'}}),
 106:V('green-sature',{fairway:'#e3e2c6',tee:'#e3e2c6',green:'#aecb7e'},{}),
 107:V('rough-teinte',{rough:'#e3e1c5',fairway:'#d0d7a8',tee:'#cbd3a3',green:'#b9cc8f'},{tree:{fill:'#c9cbab'}}),
 108:V('fairway-reserve',{rough:'#dedcbc',fairway:'#f0ead8',tee:'#f0ead8',green:'#c3d39b'},{tree:{fill:'#c8c9a9'}}),
 // traits et textures
 109:V('courbes-encre',{},{lines:{minor:[INK,.17,.62,.42],major:[INK,.36,.9,.85],green:[INK,.07,.7],lab:INK}}),
 110:V('courbes-vertes',{},{lines:{minor:[VF2,.19,.78,.5],major:[VF,.38,.92,.88],green:[VF,.075,.78],lab:VF},edge:{col:VF,a:{fairway:.65,tee:.85,green:.95,bunker:.85,water:.85}},tree:{stroke:VF,sa:.65}}),
 111:V('trois-niveaux',{},{lines:{minor:['#6d5f45',.13,.62,.38],major:['#4a3f2c',.45,.85,.85],half:['#8a7550',.05,.4,0],green:['#6d5f45',.05,.6]}}),
 112:V('pointille',{},{rough:{k:'dots',col:'#6d5f45',a:.55,far:.55,m:9,n:34,r:1.25}}),
 113:V('herbe',{},{rough:{k:'grass',col:'#7b8560',a:.6,far:.55,m:11}}),
 114:V('tonte',{},{mow:{fw:{w:4,col:'#c3c898',a:.2,far:.9}}}),
 115:V('bords',{},{collar:{w:1.3,col:'#d2d9ad'},edge:{w:{fairway:0,driving_range:0,green:.24,bunker:.22,tee:.12},a:{green:.9,bunker:.9}}}),
 // ombres
 116:V('ombres-longues',{},{tree:{sh:{d:2.4,col:'#6f6a58',a:.26,blur:.9}}}),
 117:V('ombres-lidar',{},{tree:{sh:null},cast:['#5f5a4c',.3]}),
 118:V('estompage',{},{relief:[['md_dark','#5d624c',.34,'multiply'],['md_light','#fffaf0',.3,'screen']],ao:['#585244',.1]}),
 119:V('decoupe',{},{shadow:{green:{d:1.2,col:'#6b6650',a:.5,blur:.9},bunker:{d:1,col:'#8a7550',a:.55},water:{d:1,col:'#5c7480',a:.35}},tree:{sh:{d:1.6,col:'#6f6a58',a:.3,blur:.8}}}),
 120:V('arbres-modeles',{},{tree:{fill:'#d0d2b6',model:[['canopy_dark','#5a6248',.24,'multiply'],['canopy_light','#fffaf0',.3,'screen']],sh:{d:2,col:'#6f6a58',a:.22,blur:1}}}),
 121:V('arbres-hachures',{},{tree:{fill:'#ece4d2',fa:.9,tex:{k:'hatch',col:'#3d3a32',a:.3,far:.8,m:2.2},sa:.7}}),
 // combinaisons
 123:V('sauge-complet',SAUGE,{lines:{minor:[VF2,.17,.7,.45],major:[VF,.34,.9,.85],green:[VF,.065,.72],lab:VF},edge:{col:VF,a:{green:.9}},collar:{w:1.2,col:'#cdd3b6'},tree:{fill:'#c6c9b7',stroke:VF,sh:{d:2.2,col:'#66695a',a:.24,blur:.9}}}),
 124:V('carnet',{rough:'#dedcbc',fairway:'#f0ead8',tee:'#f0ead8',green:'#c3d39b'},{rough:{k:'dots',col:'#4a4a36',a:.42,far:.5,m:9,n:34,r:1.2},lines:{minor:[INK,.15,.55,.4],major:[INK,.34,.88,.85],green:[INK,.065,.68],lab:INK},tree:{fill:'#c8c9a9',sa:.7}}),
 125:V('celadon-relief',CELADON,{relief:[['md_dark','#4f6156',.3,'multiply'],['md_light','#fffaf0',.26,'screen']],ao:['#585244',.08],tree:{fill:'#c9d2c0',model:[['canopy_dark','#506052',.22,'multiply'],['canopy_light','#fffaf0',.28,'screen']],sh:{d:2,col:'#5f6a60',a:.2,blur:1}}}),
 126:V('mousse-decoupe',MOUSSE,{mow:{fw:{w:4,col:'#b4bc88',a:.2,far:.9}},shadow:{green:{d:1.2,col:'#5c6044',a:.5,blur:.9},bunker:{d:1,col:'#8a7550',a:.55}},tree:{fill:'#bcbf9b',sh:{d:2,col:'#5f6048',a:.28,blur:.8}}})
 });}
let CF=A[LAB];
const MES=false;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
const SD={x:Math.SQRT1_2,z:Math.SQRT1_2}; // ombres vers le sud-est (soleil nord-ouest)
/* ---------- données IGN ---------- */
const im=n=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error('image '+n));i.src=BASE+n;});
const js=n=>fetch(BASE+n).then(r=>{if(!r.ok)throw new Error(n);return r.json();});
const G={};
{const [contours,cvec,buf,ao,gbook,lab,bunk,hach]=await Promise.all([js('contours.json'),js('canopy_vec.json'),
   fetch(BASE+'dem_mesh.f32').then(r=>{if(!r.ok)throw new Error('dem_mesh.f32');return r.arrayBuffer();}),im('ao.png'),js('greenbook.json'),js('labels.json'),js('bunkers.json'),js('hachures.json')]);
 Object.assign(G,{contours,cvec,ao,gbook,lab,bunk,hach});
 const nd=new Float32Array(buf);if(nd.length===dem.length)dem.set(nd);}
function tint(img,color,alpha=1){const c=mk(img.width,img.height),q=c.getContext('2d');q.globalAlpha=alpha;q.drawImage(img,0,0);q.globalAlpha=1;q.globalCompositeOperation='source-in';q.fillStyle=color;q.fillRect(0,0,c.width,c.height);return c;}
/* ---------- couleurs de l'aquarelle : celles de la photo, éclaircies vers le papier ---------- */
function mix(a,b,t){const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const A_=p(a),B=p(b);return '#'+A_.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');}
if(CF.name==='aquarelle'){const c=G.pcol;CF.pal={rough:mix(mix(c.rough,'#d8cfa6',.5),PAPER,.55),fairway:mix(c.fairway,'#e8ecc8',.5),fw2:mix(c.fairway,'#dfe5bd',.42),tee:mix(c.tee,'#e8ecc8',.48),
  green:mix(c.green,'#dfeac0',.42),green2:mix(c.green,'#eef3d6',.5),sand:mix(c.bunker,'#f7ecd2',.6),water:mix('#7fa6ab',PAPER,.3),path:'#b8a57f',edge:'#55633a'};}
let P=CF.pal||NET;
/* ---------- précalculs (une fois) ---------- */
const R=CF.relief;
const cDark=R&&tint(G.relief_dark,R.dark,R.aD),cLight=R&&tint(G.relief_light,R.light,R.aL),cAO=tint(G.ao,'#585244',R?R.ao:(CF.ao||.2));
const cShadow=CF.shadow?tint(G.castshadow,'#4b5876',CF.shadow):null;
const NZ=(()=>{const N=256,c=mk(N,N),q=c.getContext('2d'),imd=q.createImageData(N,N);let s=3;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const oct=[[8,.45],[16,.25],[32,.17],[64,.13]],GG=oct.map(([f])=>{const g=new Float32Array(f*f);for(let i=0;i<g.length;i++)g[i]=r();return g;});
  const sm=t=>t*t*(3-2*t);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;oct.forEach(([f,w],k)=>{const X=x/N*f,Y=y/N*f,i=X|0,j=Y|0,u=sm(X-i),t=sm(Y-j),g=GG[k],
      a=g[(j%f)*f+i%f],b=g[(j%f)*f+(i+1)%f],c2=g[((j+1)%f)*f+i%f],d=g[((j+1)%f)*f+(i+1)%f];v+=w*((a*(1-u)+b*u)*(1-t)+(c2*(1-u)+d*u)*t);});
    const g8=Math.max(0,Math.min(255,Math.round((v-.5)*1.9*255+128)));const o=(y*N+x)*4;imd.data[o]=imd.data[o+1]=imd.data[o+2]=g8;imd.data[o+3]=255;}
  q.putImageData(imd,0,0);return c;})();
function wpat(g,img,cx,cz,sx,meters){const p=g.createPattern(img,'repeat');p.setTransform(new DOMMatrix().translate(cx(0),cz(0)).scale(sx*meters/img.width));return p;}
// feuillages « plan » : une silhouette claire et un fin contour, comme sur un plan d'architecte
const cPlan=null;
// feuillages du relief LiDAR (approche 23)
const cSurf=CF.lidar?(()=>{const c=mk(G.canopy.width,G.canopy.height),q=c.getContext('2d');q.drawImage(tint(G.canopy,'#dfdac6',.75),0,0);
  q.globalCompositeOperation='multiply';q.drawImage(tint(G.surf_dark,'#56584a',.65),0,0);q.globalCompositeOperation='screen';q.drawImage(tint(G.surf_light,'#fffaf0',.5),0,0);
  q.globalCompositeOperation='destination-in';q.drawImage(G.canopy,0,0);return c;})():null;
const cMdD=CF.lidar?tint(G.md_dark,'#6a5a44',.85):(CF.md?tint(G.md_dark,'#6b6150',CF.md):null),cMdL=CF.lidar?tint(G.md_light,'#fffaf0',.55):null;
/* ---------- outils ---------- */
const COURSE=D.areas.filter(a=>a.k==='course');
function pathA(g,a,cx,cz,dx=0,dz=0){g.beginPath();for(const r of [a.p,...(Array.isArray(a.h)?a.h:[])]){r.forEach(([x,z],i)=>i?g.lineTo(cx(x)+dx,cz(z)+dz):g.moveTo(cx(x)+dx,cz(z)+dz));g.closePath();}}
function stripePat(g,c1,c2,wpx,ang,soft){const W=Math.max(2,Math.round(wpx*2)),c=mk(W,8),q=c.getContext('2d');
  if(soft){const gr=q.createLinearGradient(0,0,W,0);gr.addColorStop(0,c1);gr.addColorStop(.18,c2);gr.addColorStop(.5,c2);gr.addColorStop(.68,c1);gr.addColorStop(1,c1);q.fillStyle=gr;q.fillRect(0,0,W,8);}
  else{q.fillStyle=c1;q.fillRect(0,0,W,8);q.fillStyle=c2;q.fillRect(0,0,W/2,8);}
  const p=g.createPattern(c,'repeat');p.setTransform(new DOMMatrix().rotate(ang));return p;}
function holeAngle(a){let sx=0,sz=0;for(const [x,z] of a.p){sx+=x;sz+=z;}sx/=a.p.length;sz/=a.p.length;let best=1e18,ang=30;
  for(const h of D.holes){const p=h.p;for(let i=1;i<p.length;i++){const [ax,az]=p[i-1],[bx,bz]=p[i],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((sx-ax)*dx+(sz-az)*dz)/Math.max(dx*dx+dz*dz,1))),d=Math.hypot(ax+dx*t-sx,az+dz*t-sz);
    if(d<best){best=d;ang=Math.atan2(-dx,dz)*180/Math.PI;}}}return ang;}
function lip(g,a,cx,cz,sx,CW,CH,dist,color,alpha){g.save();pathA(g,a,cx,cz);g.clip('evenodd');g.beginPath();g.rect(-20,-20,CW+40,CH+40);
  const ox=SD.x*dist*sx,oz=SD.z*dist*sx;a.p.forEach(([x,z],i)=>i?g.lineTo(cx(x)+ox,cz(z)+oz):g.moveTo(cx(x)+ox,cz(z)+oz));g.closePath();
  g.fillStyle=color;g.globalAlpha=alpha;g.fill('evenodd');g.restore();}
const rect=(cx,cz,sx)=>[cx(x0),cz(z0),WM*sx,HM*sx];
function put(g,img,cx,cz,sx,op='source-over',alpha=1){g.save();g.globalCompositeOperation=op;g.globalAlpha=alpha;g.drawImage(img,...rect(cx,cz,sx));g.restore();}
function photo(g,cx,cz,sx,CW,CH,k){g.drawImage(G.ortho_sharp,...rect(cx,cz,sx));
  const t=G.meta.t1;if(t)g.drawImage(G.ortho_t1_sharp,cx(t.xr[0]),cz(t.zr[0]),(t.xr[1]-t.xr[0])*sx,(t.zr[1]-t.zr[0])*sx);
  g.save();g.globalCompositeOperation='saturation';g.globalAlpha=k.sat;g.fillStyle='#808080';g.fillRect(0,0,CW,CH);
  g.globalCompositeOperation='color';g.globalAlpha=k.warm;g.fillStyle='#c9b27c';g.fillRect(0,0,CW,CH);
  g.globalCompositeOperation='screen';g.globalAlpha=k.lift;g.fillStyle=PAPER;g.fillRect(0,0,CW,CH);
  if(k.paper){g.globalCompositeOperation='multiply';g.globalAlpha=k.paper;g.fillStyle='#efe2c2';g.fillRect(0,0,CW,CH);}
  if(k.green){g.globalCompositeOperation='color';g.globalAlpha=k.green;g.fillStyle='#5f7f4c';g.fillRect(0,0,CW,CH);}
  g.globalCompositeOperation='soft-light';g.globalAlpha=.16;g.fillStyle='#ffffff';g.fillRect(0,0,CW,CH);g.restore();}
function canopyPhoto(g,cx,cz,sx,CW,CH,k){const c=mk(CW,CH),q=c.getContext('2d');photo(q,cx,cz,sx,CW,CH,k);
  q.globalCompositeOperation='multiply';q.drawImage(tint(G.canopy_dark,'#3c4a3a',.35),...rect(cx,cz,sx));q.globalCompositeOperation='screen';q.drawImage(tint(G.canopy_light,'#f5ecd0',.22),...rect(cx,cz,sx));
  q.globalCompositeOperation='destination-in';q.drawImage(G.canopy,...rect(cx,cz,sx));g.drawImage(c,0,0);}
function playAreas(g,cx,cz,sx,CW,CH,alpha,soft,flat){
  const ORDER=['fairway','driving_range','tee','green','water','bunker'];g.save();g.globalAlpha=alpha;
  for(const k of ORDER)for(const a of D.areas){if(a.k!==k)continue;pathA(g,a,cx,cz);
    if(k==='fairway'||k==='driving_range'){g.fillStyle=flat?P.fairway:stripePat(g,P.fairway,P.fw2,9*sx,k==='fairway'?holeAngle(a):0,soft);g.fill('evenodd');}
    else if(k==='tee'){g.fillStyle=P.tee;g.fill('evenodd');}
    else if(k==='green'){g.fillStyle=P.green;g.fill('evenodd');if(!flat){g.save();pathA(g,a,cx,cz);g.clip('evenodd');g.lineWidth=2.6*sx;g.strokeStyle=P.green2;g.globalAlpha=.75*alpha;pathA(g,a,cx,cz);g.stroke();
      g.globalAlpha=.08;g.fillStyle=stripePat(g,'#ffffff','#000000',1.6*sx,45,false);g.globalCompositeOperation='soft-light';g.fillRect(0,0,CW,CH);g.restore();}}
    else if(k==='water'){g.fillStyle=P.water;g.fill('evenodd');if(!flat)lip(g,a,cx,cz,sx,CW,CH,1.4,'#3d5a66',.35);}
    else if(k==='bunker'){g.fillStyle=P.sand;g.fill('evenodd');g.save();pathA(g,a,cx,cz);g.clip('evenodd');
      if(flat){g.globalCompositeOperation='multiply';g.globalAlpha=.22;g.fillStyle=wpat(g,NZ,cx,cz,sx,1.6);g.fillRect(0,0,CW,CH);}
      else{g.globalCompositeOperation='soft-light';g.globalAlpha=.35;g.fillStyle=wpat(g,NZ,cx,cz,sx,3);g.fillRect(0,0,CW,CH);}
      g.restore();if(!flat)lip(g,a,cx,cz,sx,CW,CH,.9,'#7a6a4c',.45);}}
  g.restore();}
function edges(g,cx,cz,sx,style){const W={fairway:1,driving_range:1,tee:1,green:1,water:1,bunker:1};
  for(const a of D.areas){if(!W[a.k])continue;pathA(g,a,cx,cz);g.save();
    if(style==='ink-thin'){g.lineWidth=Math.max(.8,(a.k==='fairway'?.22:.28)*sx);g.strokeStyle=INK;g.globalAlpha=a.k==='fairway'?.38:.68;}
    else if(style==='ink-fine'){g.lineWidth=Math.max(.7,(a.k==='green'?.2:.14)*sx);g.strokeStyle=INK;g.globalAlpha=a.k==='fairway'?.55:.8;}
    else if(style==='ink-hair'){g.lineWidth=Math.max(.6,.12*sx);g.strokeStyle=INK;g.globalAlpha=a.k==='fairway'?.45:.75;}
    else if(style==='water'){g.lineWidth=Math.max(.8,.7*sx);g.strokeStyle=a.k==='bunker'?'#8a7550':P.edge;g.globalAlpha=a.k==='bunker'?.45:.22;}
    else{g.lineWidth=Math.max(.7,.22*sx);g.strokeStyle=a.k==='bunker'?'#8a7550':P.edge;g.globalAlpha=a.k==='bunker'?.6:.45;}
    g.stroke();g.restore();}}
function contours(g,cx,cz,sx,o){g.save();g.lineJoin=g.lineCap='round';g.strokeStyle='#6d5f45';
  for(const L of G.contours){const a=o[L.k];if(!a)continue;g.globalAlpha=a;g.lineWidth=Math.max(L.k==='green'?.55:.6,(L.k==='major'?.2:L.k==='green'?.06:.11)*sx);
    g.beginPath();for(const l of L.lines){l.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));}g.stroke();}
  g.restore();}
function arrowsDraw(g,cx,cz,sx){g.save();g.strokeStyle=INK;g.fillStyle=INK;g.lineCap='round';
  for(const [x,z,dx,dz,s] of G.arrows){const L=Math.min(2.2,.45+.32*s),X=cx(x),Z=cz(z),ex=X+dx*L*sx,ez=Z+dz*L*sx;
    g.globalAlpha=Math.min(.85,.35+s*.12);g.lineWidth=Math.max(.6,.07*sx);g.beginPath();g.moveTo(X-dx*L*.2*sx,Z-dz*L*.2*sx);g.lineTo(ex,ez);g.stroke();
    const hl=Math.max(1.2,.32*sx),nx=-dz,nz=dx;g.beginPath();g.moveTo(ex+dx*hl*.6,ez+dz*hl*.6);g.lineTo(ex-dx*hl*.5+nx*hl*.45,ez-dz*hl*.5+nz*hl*.45);g.lineTo(ex-dx*hl*.5-nx*hl*.45,ez-dz*hl*.5-nz*hl*.45);g.closePath();g.fill();}
  g.restore();}
function spotsDraw(g,cx,cz,sx){g.save();const fs=Math.max(8,3.4*sx);g.font=`600 ${fs}px "IBM Plex Mono", monospace`;g.textBaseline='middle';
  for(const s of G.spots){const X=cx(s.x),Z=cz(s.z);g.fillStyle=INK;g.beginPath();g.arc(X,Z,Math.max(1.8,.6*sx),0,6.283);g.fill();
    const t=s.e.toFixed(1).replace('.',',');g.lineWidth=Math.max(2,.7*sx);g.strokeStyle=PAPER;g.strokeText(t,X+1.2*sx,Z-1.2*sx);g.fillText(t,X+1.2*sx,Z-1.2*sx);}
  g.restore();}
/* ====== M1x : dix pistes dérivées de M1 « courbes fines » (règles : lidar/m1x/IDEES.md, avec Fable) ====== */
const SEP='#6d5f45',SEPF='#4a3f2c',BIS='#8a7550',PAPW='#fbf7ea',VER='#e4572e',FONT='"IBM Plex Mono", monospace',FONTC='"IBM Plex Sans Condensed", sans-serif';
const f1=v=>(Math.round(v*10)/10).toFixed(1).replace('.',','),f2=v=>v.toFixed(2).replace('.',',');
// épaisseur en mètres sur le terrain ; jamais moins d'1 px : en dessous, on baisse l'opacité
function pen(q,m,sx,a){const w=m*sx;q.lineWidth=Math.max(1,w);q.globalAlpha=Math.max(0,Math.min(1,a*Math.min(1,w)));}
function layer(CW,CH){const c=mk(CW,CH),q=c.getContext('2d');TMP.push(c);q.lineJoin='round';q.lineCap='round';return [c,q];}
function polyl(q,lines,cx,cz,close){q.beginPath();for(const l of lines){for(let i=0;i<l.length;i++){const p=l[i];i?q.lineTo(cx(p[0]),cz(p[1])):q.moveTo(cx(p[0]),cz(p[1]));}if(close)q.closePath();}}
function cutAreas(q,cx,cz,kinds){q.save();q.globalCompositeOperation='destination-out';q.fillStyle='#000';q.globalAlpha=1;for(const a of D.areas){if(!kinds.includes(a.k))continue;pathA(q,a,cx,cz);q.fill('evenodd');}q.restore();}
function keepAreas(q,cx,cz,kinds){q.save();q.globalCompositeOperation='destination-in';q.fillStyle='#000';q.globalAlpha=1;q.beginPath();
  for(const a of D.areas){if(!kinds.includes(a.k))continue;for(const r of [a.p,...(Array.isArray(a.h)?a.h:[])]){r.forEach(([x,z],i)=>i?q.lineTo(cx(x),cz(z)):q.moveTo(cx(x),cz(z)));q.closePath();}}q.fill('evenodd');q.restore();}
function gtext(g,t,X,Z,sx,h,o={}){const {a=0,col=INK,halo=PAPER,font=FONT,w=500,align='center',alpha=1}=o;g.save();g.translate(X,Z);if(a)g.rotate(a);
  g.font=`${w} ${Math.max(6,h*sx)}px ${font}`;g.textAlign=align;g.textBaseline='middle';g.globalAlpha=alpha;
  if(halo){g.lineWidth=Math.max(2,h*.34*sx);g.strokeStyle=halo;g.lineJoin='round';g.strokeText(t,0,0);}g.fillStyle=col;g.fillText(t,0,0);g.restore();}
const isHalf=z=>Math.abs(z*2-Math.round(z*2))<.001;
const NEAR_HOLE=1; // la texture proche est celle du trou en cours (ici le 1) : ses indicateurs seulement
const upA=(ux,uz)=>Math.atan2(ux,-uz); // angle canvas pour que le haut du texte regarde vers (ux,uz)
const GREEN_OF=n=>{const h=D.holes.find(h=>h.n===n);return h?h.p[h.p.length-1]:null;};
const toGreen=(n,x,z)=>{const h=D.holes.find(h=>h.n===n);if(!h)return 0;const p=h.p,g_=p[p.length-1];if(Math.hypot(g_[0]-x,g_[1]-z)>6)return upA(g_[0]-x,g_[1]-z);const a=p[p.length-2];return upA(g_[0]-a[0],g_[1]-a[1]);};
const GDIR={},GPOLY={};for(const gb of (G.gbook||[])){GPOLY[gb.g]=D.areas[gb.i]&&D.areas[gb.i].p;const h=D.holes.find(h=>h.n===gb.hole);
  if(h){const p=h.p,a=p[p.length-2],b=p[p.length-1],dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,dz)||1;GDIR[gb.g]=upA(dx/n,dz/n);}}
// 1 · courbes M1 hiérarchisées : maîtresses 5 m, 1 m, 10 cm sur les greens (demi-mètres plus épais), coupées sous bunkers et eau
function m1Lines(g,cx,cz,sx,CW,CH,o,near){const [c,q]=layer(CW,CH),k=o.k??1,ink=o.ink;
  for(const L of G.contours){
    if(L.k==='minor'){q.strokeStyle=ink?INK:SEP;pen(q,.14,sx,(near?.55:.35)*k);}
    else if(L.k==='major'){q.strokeStyle=ink?INK:SEPF;pen(q,.25,sx,.72*k);}
    else if(L.k==='green'){if(!near)continue;q.strokeStyle=ink?INK:SEP;pen(q,isHalf(L.z)?.09:.05,sx,.6*Math.max(k,.5));}
    else continue;
    polyl(q,L.lines,cx,cz);q.stroke();}
  cutAreas(q,cx,cz,['bunker','water']);
  const labs=o.labels&&G.lab?labelsFor(near):null;
  if(labs){q.save();q.globalCompositeOperation='destination-out';q.strokeStyle='#000';q.globalAlpha=1;q.lineCap='butt';
    for(const L of labs){const [[a1,b1],[a2,b2]]=L.gap;q.lineWidth=((L.h||3)*1.12)*sx;q.beginPath();q.moveTo(cx(a1),cz(b1));q.lineTo(cx(a2),cz(b2));q.stroke();}q.restore();}
  g.drawImage(c,0,0);
  if(labs)for(const L of labs)gtext(g,L.t,cx(L.x),cz(L.z),sx,L.h||(L.k==='major'?3.2:2.2),{a:L.a,col:ink?INK:SEPF,halo:null,alpha:Math.min(1,.95*Math.max(k,.6))});}
function labelsFor(near){const all=Array.isArray(G.lab)?G.lab:(G.lab.labels||[]);return all.filter(L=>near||L.k!=='minor');}
// 2 · courbes éclairées (Tanaka) : chaque tronçon selon son orientation au soleil du nord-ouest
function tanakaLevels(q,cx,cz,sx,levels,div,k=1){const NB=13,B=Array.from({length:NB},()=>new Path2D());
  for(const L of levels)for(const l of L.lines){let pb=-1;for(let i=1;i<l.length;i++){const f=(l[i-1][2]+l[i][2])/2,b=Math.max(0,Math.min(NB-1,Math.round((f+1)/2*(NB-1))));
    if(b!==pb){B[b].moveTo(cx(l[i-1][0]),cz(l[i-1][1]));pb=b;}B[b].lineTo(cx(l[i][0]),cz(l[i][1]));}}
  for(let b=0;b<NB;b++){const f=-1+2*b/(NB-1),af=Math.abs(f);
    if(f<=-.15){q.strokeStyle=INK;pen(q,(.08+.20*af)/div,sx,(.4+.35*af)*k);}
    else if(f>=.15){q.strokeStyle=PAPW;pen(q,(.08+.16*af)/div,sx,(.85+.15*af)*k);}
    else{q.strokeStyle=SEP;pen(q,.08/div,sx,.4*k);}
    q.stroke(B[b]);}}
function tanakaDraw(g,cx,cz,sx,CW,CH,near){if(!G.ct)return m1Lines(g,cx,cz,sx,CW,CH,{k:1},near);
  const [c,q]=layer(CW,CH);q.lineCap='butt';tanakaLevels(q,cx,cz,sx,G.ct.filter(L=>L.k!=='green'),1);
  if(near)tanakaLevels(q,cx,cz,sx,G.ct.filter(L=>L.k==='green'),4);
  cutAreas(q,cx,cz,['bunker','water']);g.drawImage(c,0,0);}
// 3 · estompage très léger : ombre sépia 14 % au plus, lumière 10 % au plus, rien sur les bunkers et l'eau
const cShD=CF.shade?tint(G.md_dark,SEP,.22):null,cShL=CF.shade?tint(G.md_light,PAPW,.16):null,cShG=CF.mes==='shade'?tint(G.md_dark,SEP,.3):null,cShGL=CF.mes==='shade'?tint(G.md_light,PAPW,.22):null;
function shadeDraw(g,cx,cz,sx,CW,CH){for(const [img,op] of [[cShD,'multiply'],[cShL,'screen']]){const [c,q]=layer(CW,CH);put(q,img,cx,cz,sx);cutAreas(q,cx,cz,['bunker','water']);g.save();g.globalCompositeOperation=op;g.drawImage(c,0,0);g.restore();}}
function mesShade(g,cx,cz,sx,CW,CH){for(const [img,op] of [[cShG,'multiply'],[cShGL,'screen']]){const [c,q]=layer(CW,CH);put(q,img,cx,cz,sx);keepAreas(q,cx,cz,['green']);g.save();g.globalCompositeOperation=op;g.drawImage(c,0,0);g.restore();}}
// 6 · lignes d'écoulement : opacité selon la pente, une pointe de flèche sur trois
function flowDraw(g,cx,cz,sx,lines,o){const NB=9,B=Array.from({length:NB},()=>new Path2D()),HOT=new Path2D(),heads=[];
  lines.forEach((L,li)=>{const p=L.pts,gp=o.hot&&GPOLY[L.g];let pb=-2;for(let i=1;i<p.length;i++){const s=(p[i-1][2]+p[i][2])/2,hot=o.hot&&s>=o.hot&&gp&&inPolyXZ((p[i-1][0]+p[i][0])/2,(p[i-1][1]+p[i][1])/2,gp)&&edgeDist((p[i-1][0]+p[i][0])/2,(p[i-1][1]+p[i][1])/2,gp)>=1.5,b=hot?-1:Math.max(0,Math.min(NB-1,Math.round(o.aOf(s)*(NB-1))));
      const P_=hot?HOT:B[b];if(b!==pb){P_.moveTo(cx(p[i-1][0]),cz(p[i-1][1]));pb=b;}P_.lineTo(cx(p[i][0]),cz(p[i][1]));}
    if(o.every&&li%o.every===0&&p.length>2){const a=p[p.length-2],e=p[p.length-1],dx=e[0]-a[0],dz=e[1]-a[1],n=Math.hypot(dx,dz)||1;heads.push([e[0],e[1],dx/n,dz/n,e[2]]);}});
  g.save();g.lineCap='round';g.lineJoin='round';g.strokeStyle=o.col;
  for(let b=0;b<NB;b++){pen(g,o.w,sx,b/(NB-1));g.stroke(B[b]);}
  if(o.hot){g.strokeStyle=VER;pen(g,o.w*1.4,sx,.95);g.stroke(HOT);}
  g.fillStyle=o.col;for(const [x,z,dx,dz,s] of heads){const X=cx(x),Z=cz(z),hl=o.head*sx,nx=-dz,nz=dx;g.globalAlpha=Math.max(.35,o.aOf(s));
    g.beginPath();g.moveTo(X+dx*hl*.5,Z+dz*hl*.5);g.lineTo(X-dx*hl*.5+nx*hl*.38,Z-dz*hl*.5+nz*hl*.38);g.lineTo(X-dx*hl*.5-nx*hl*.38,Z-dz*hl*.5-nz*hl*.38);g.closePath();g.fill();}
  g.restore();}
function flowCourse(g,cx,cz,sx){if(G.cflow)flowDraw(g,cx,cz,sx,G.cflow,{w:.12,col:BIS,aOf:s=>.35,every:0});}
function flowGreens(g,cx,cz,sx,mes){if(!G.gflow)return;
  if(!mes)flowDraw(g,cx,cz,sx,G.gflow,{w:.05,col:BIS,aOf:s=>Math.max(0,Math.min(1,(.25+(s-.5)/3.5*.65)/.9)),every:3,head:.34});
  else{flowDraw(g,cx,cz,sx,G.gflow,{w:.05,col:INK,aOf:s=>Math.max(.15,Math.min(1,.3+s/5)),every:3,head:.36,hot:3});
    for(const gb of (G.gbook||[])){const gp=GPOLY[gb.g];if(!gp)continue;const cand=[];for(const L of G.gflow){if(L.g!==gb.g)continue;for(const p of L.pts)if(inPolyXZ(p[0],p[1],gp)&&edgeDist(p[0],p[1],gp)>=2)cand.push(p);}
      cand.sort((a,b)=>b[2]-a[2]);const top=[];for(const p of cand){if(top.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>=5))top.push(p);if(top.length>=3)break;}
      for(const p of top)gtext(g,f1(p[2])+' %',cx(p[0])+1.2*sx,cz(p[1])-1.2*sx,sx,1.3,{w:600,a:GDIR[gb.g]||0});}}}
// 5 · hachures de pente (Lehmann) : le bout épais vers l'amont
function hachDraw(g,cx,cz,sx,CW,CH,near){if(!G.hach)return;const H_=Array.isArray(G.hach)?G.hach:(G.hach.h||G.hach.strokes||[]);g.save();g.fillStyle=SEP;
  for(const h of H_){const [xa,za,xb,zb,s]=h;if(!near&&s<15)continue;const t=Math.max(0,Math.min(1,(s-8)/22)),w=(.06+.10*t)*sx;
    const X1=cx(xa),Z1=cz(za),X2=cx(xb),Z2=cz(zb),dx=X2-X1,dz=Z2-Z1,n=Math.hypot(dx,dz)||1,nx=-dz/n,nz=dx/n;
    g.globalAlpha=Math.min(1,(.55+.35*t)*Math.min(1,Math.max(w,1)));const w1=Math.max(.6,w)/2,w2=Math.max(.3,w*.25)/2;
    g.beginPath();g.moveTo(X1+nx*w1,Z1+nz*w1);g.lineTo(X2+nx*w2,Z2+nz*w2);g.lineTo(X2-nx*w2,Z2-nz*w2);g.lineTo(X1-nx*w1,Z1-nz*w1);g.closePath();g.fill();}
  g.restore();}
// 7 · obstacles mesurés : anneaux de hauteur des arbres, profondeur des bunkers
function ringsDraw(g,cx,cz,sx,near){if(!G.rings||!near)return;const L_=G.rings.lines||[];g.save();g.strokeStyle='#3d3a32';pen(g,.08,sx,.45);g.lineJoin='round';
  for(const r of L_){if(r.h<=3)continue;polyl(g,[r.pts],cx,cz,true);g.stroke();}g.restore();}
function topsDraw(g,cx,cz,sx,near){if(!G.rings)return;const T=G.rings.tops||[];g.save();
  for(const [x,z,h] of T){if(h<(near?8:12))continue;const X=cx(x),Z=cz(z);g.fillStyle=INK;g.globalAlpha=.85;g.beginPath();g.arc(X,Z,Math.max(1,.2*sx),0,6.283);g.fill();
    gtext(g,String(Math.round(h)),X+1.5*sx,Z-1.3*sx,sx,2.4,{w:600,col:INK,halo:'#e9e7d6'});}g.restore();}
function bunkList(){return Array.isArray(G.bunk)?G.bunk:(G.bunk&&G.bunk.bunkers)||[];}
function bunkDraw(g,cx,cz,sx,near){if(!G.bunk)return;g.save();g.lineJoin=g.lineCap='round';
  for(const b of bunkList()){if(near&&b.lines){g.strokeStyle=SEP;pen(g,.05,sx,.75);for(const L of b.lines){polyl(g,[L.pts],cx,cz,false);g.stroke();}}
    if(b.lip&&b.lip.length){g.strokeStyle=INK;pen(g,.25,sx,.85);polyl(g,b.lip,cx,cz,false);g.stroke();}
    if(near&&b.depth>=.5&&b.low)gtext(g,'−'+f1(b.depth),cx(b.low[0]),cz(b.low[1]),sx,1.6,{w:600,halo:'#f5efdc'});}
  g.restore();}
// 10 · encre seule : pas d'aplat, des traits
const DOTS=(()=>{const N=64,c=mk(N,N),q=c.getContext('2d');let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;q.fillStyle=INK;
  for(let i=0;i<10;i++){q.beginPath();q.arc(r()*N,r()*N,N*.0125*2.2,0,6.283);q.fill();}return c;})();
function inkAreas(g,cx,cz,sx,CW,CH){g.save();g.lineJoin='round';
  for(const a of D.areas){if(a.k==='water'){g.save();pathA(g,a,cx,cz);g.clip('evenodd');for(const d of [2.4,1.6,.8]){pathA(g,a,cx,cz);g.strokeStyle=INK;g.globalAlpha=.75;g.lineWidth=(2*d+.06)*sx;g.stroke();
        pathA(g,a,cx,cz);g.strokeStyle=PAPER;g.globalAlpha=1;g.lineWidth=Math.max(0,(2*d-.06)*sx-1);g.stroke();}g.restore();pathA(g,a,cx,cz);g.strokeStyle=INK;pen(g,.1,sx,.85);g.stroke();}}
  for(const a of D.areas){if(a.k!=='bunker')continue;g.save();pathA(g,a,cx,cz);g.clip('evenodd');g.globalAlpha=.7;g.fillStyle=wpat(g,DOTS,cx,cz,sx,6.4);g.fillRect(0,0,CW,CH);g.restore();
    pathA(g,a,cx,cz);g.strokeStyle=INK;pen(g,.12,sx,.9);g.stroke();}
  for(const a of D.areas){const w={fairway:.15,driving_range:.15,tee:.12,green:.25}[a.k];if(!w)continue;pathA(g,a,cx,cz);g.strokeStyle=INK;pen(g,w,sx,a.k==='fairway'?.8:.95);g.stroke();}
  g.restore();}
function inkTrees(g,cx,cz,sx){g.save();g.beginPath();for(const p of G.cvec){p.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}g.strokeStyle='#3d3a32';pen(g,.1,sx,.8);g.lineJoin='round';g.stroke();g.restore();}
// les arbres de M1 : silhouette claire et fin contour (mid : ce qui se dessine sous le contour)
function planTrees(g,cx,cz,sx,mid){const poly=(dx,dz)=>{g.beginPath();for(const p of G.cvec){p.forEach(([x,z],i)=>i?g.lineTo(cx(x+dx),cz(z+dz)):g.moveTo(cx(x+dx),cz(z+dz)));g.closePath();}};
  g.save();poly(1.1,1.1);g.fillStyle='#8a8573';g.globalAlpha=.2;g.fill('evenodd');g.restore();
  g.save();poly(0,0);g.fillStyle='#d2d1b8';g.globalAlpha=.95;g.fill('evenodd');g.restore();
  if(mid)mid();
  g.save();poly(0,0);g.globalAlpha=.55;g.lineWidth=Math.max(.6,.11*sx);g.strokeStyle='#3d3a32';g.lineJoin='round';g.stroke();g.restore();}
// les indicateurs tirés de holes.json (pistes 4, 8 et 9), calculés par Fable
const HL=()=>Array.isArray(G.holes)?G.holes:[];
const HF=near=>near?HL().filter(h=>h.n===NEAR_HOLE):HL();
function camberDraw(g,cx,cz,sx,near){if(!G.holes)return;g.save();g.lineCap=g.lineJoin='round';
  for(const h of HF(near)){const L_=h.landing;
    if(L_&&L_.poly){polyl(g,L_.poly,cx,cz,true);g.strokeStyle=INK;pen(g,.12,sx,.8);g.setLineDash([1.6*sx,1.2*sx]);g.stroke();g.setLineDash([]);}
    for(const c of (h.camber||[])){const [x,z,dx,dz,s,fw]=c;if(!fw||s<(near?2:4))continue;
      const X=cx(x),Z=cz(z),a=2.8*sx,nx=-dz,nz=dx;g.strokeStyle=s>=6?VER:INK;pen(g,.18,sx,.9);
      // chevron pointé vers le côté où le fairway descend
      g.beginPath();g.moveTo(X-dx*a*.5+nx*a,Z-dz*a*.5+nz*a);g.lineTo(X+dx*a*.5,Z+dz*a*.5);g.lineTo(X-dx*a*.5-nx*a,Z-dz*a*.5-nz*a);g.stroke();
      if(s>=4)gtext(g,f1(s)+' %',X+dx*4.2*sx,Z+dz*4.2*sx,sx,2.2,{w:600,a:toGreen(h.n,x,z)});}}
  g.restore();}
function arcsDraw(g,cx,cz,sx,near){if(!G.holes)return;
  for(const h of HF(near)){for(const a of (h.arcs||[])){if(!near&&a.r>200)continue;
      g.save();g.strokeStyle=INK;pen(g,.12,sx,.85);g.lineCap='butt';g.setLineDash([2*sx,2*sx]);polyl(g,a.pts||[],cx,cz,false);g.stroke();g.restore();
      if(a.mid){const X=cx(a.mid[0]),Z=cz(a.mid[1]),d=a.dzmid??a.dz,an=toGreen(h.n,a.mid[0],a.mid[1]),ox=Math.sin(an),oz=-Math.cos(an);
        gtext(g,String(a.r),X+ox*1.7*sx,Z+oz*1.7*sx,sx,3,{w:600,a:an});
        if(d!=null&&Math.abs(d)>=.5)gtext(g,(d>0?'+':'−')+f1(Math.abs(d))+' m',X-ox*1.6*sx,Z-oz*1.6*sx,sx,2.1,{w:600,a:an,col:Math.abs(d)>=3?VER:INK});}}
    for(const s_ of (h.spots||[])){const X=cx(s_.x),Z=cz(s_.z),d=.5*sx;g.save();g.strokeStyle=INK;pen(g,.08,sx,.9);g.beginPath();g.moveTo(X-d,Z);g.lineTo(X+d,Z);g.moveTo(X,Z-d);g.lineTo(X,Z+d);g.stroke();g.restore();
      gtext(g,f1(s_.e),X+1.1*sx,Z-1.1*sx,sx,1.9,{w:500,align:'left',a:toGreen(h.n,s_.x,s_.z)});}}}
function centroid(P_){let x=0,z=0;for(const p of P_){x+=p[0];z+=p[1];}return [x/P_.length,z/P_.length];}
function blindDraw(g,cx,cz,sx,near){if(!G.holes)return;
  for(const h of HF(near)){for(const b of (h.blind||[])){const P_=b.p;if(!P_||P_.length<3)continue;const joueur=b.k==='joueur',sp=joueur?1.6:2.5;
    g.save();polyl(g,[P_],cx,cz,true);g.clip();g.strokeStyle=INK;pen(g,.08,sx,joueur?.45:.3);const xs=P_.map(p=>p[0]),zs=P_.map(p=>p[1]),xa=Math.min(...xs),xb=Math.max(...xs),za=Math.min(...zs),zb=Math.max(...zs);
    g.beginPath();for(let t=xa-(zb-za);t<xb;t+=sp){g.moveTo(cx(t),cz(za));g.lineTo(cx(t+(zb-za)),cz(zb));}g.stroke();g.restore();
    g.save();polyl(g,[P_],cx,cz,true);g.strokeStyle=INK;pen(g,.1,sx,.7);g.setLineDash([1.2*sx,1*sx]);g.stroke();g.restore();
    if(b.area>400){const [x,z]=centroid(P_);gtext(g,'AVEUGLE',cx(x),cz(z),sx,2.6,{font:FONTC,w:600,halo:'#ece4d2',alpha:.8});}}}}
function edgeDist(x,z,P_){let m=1e9;for(let i=0,j=P_.length-1;i<P_.length;j=i++){const [ax,az]=P_[j],[bx,bz]=P_[i],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/Math.max(dx*dx+dz*dz,1e-9)));m=Math.min(m,Math.hypot(ax+dx*t-x,az+dz*t-z));}return m;}
function inPolyXZ(x,z,P_){let c=false;for(let i=0,j=P_.length-1;i<P_.length;j=i++){const [xi,zi]=P_[i],[xj,zj]=P_[j];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))c=!c;}return c;}
function lineTreesDraw(g,cx,cz,sx,near){if(!G.holes)return;
  for(const h of HF(near)){for(const t of (h.line_trees||[])){const [x,z,ht,d]=t,X=cx(x),Z=cz(z),poly=G.cvec.find(P_=>inPolyXZ(x,z,P_));
    g.save();g.strokeStyle=INK;pen(g,.3,sx,.85);g.lineJoin='round';if(poly){polyl(g,[poly],cx,cz,true);}else{g.beginPath();g.arc(X,Z,3*sx,0,6.283);}g.stroke();g.restore();
    const an=toGreen(h.n,x,z),o=(t[6]||6.5);gtext(g,Math.round(ht)+' m · '+Math.round(d),X+Math.sin(an)*o*sx,Z-Math.cos(an)*o*sx,sx,2.2,{w:600,halo:PAPER,a:an});}}}
// l'écran « Mesurer » : les pentes du green, dans le style de chaque piste
function onStep(gb,x,z,k){const i=Math.round((x-gb.c[0])/1.5),j=Math.round((z-gb.c[1])/1.5);return !(((i%k)+k)%k)&&!(((j%k)+k)%k);}
function arrow(g,X,Z,dx,dz,L,sx,w,head,col,a){const ex=X+dx*L*.6*sx,ez=Z+dz*L*.6*sx,hl=head*sx,nx=-dz,nz=dx;g.strokeStyle=g.fillStyle=col;pen(g,w,sx,a);
  g.beginPath();g.moveTo(X-dx*L*.4*sx,Z-dz*L*.4*sx);g.lineTo(ex-dx*hl*.3,ez-dz*hl*.3);g.stroke();g.globalAlpha=Math.min(1,a+.1);
  g.beginPath();g.moveTo(ex+dx*hl*.55,ez+dz*hl*.55);g.lineTo(ex-dx*hl*.45+nx*hl*.42,ez-dz*hl*.45+nz*hl*.42);g.lineTo(ex-dx*hl*.45-nx*hl*.42,ez-dz*hl*.45-nz*hl*.42);g.closePath();g.fill();}
// flèches de pente sur la grille du green (Fable : grille de 1,5 m ; on en garde une sur k)
function gridArrows(g,cx,cz,sx,o={}){if(!G.gbook)return;const {col=INK,a=.8,top=0,k=2,big=false}=o;g.save();g.lineCap='round';
  for(const gb of G.gbook){const tops=top?steepPts(gb,top,3):[];for(const p of gb.grid){const [x,z,s,dx,dz]=p,hot=tops.includes(p);if(!hot&&!onStep(gb,x,z,k))continue;if(s<.4)continue;
    const L=big?Math.min(3.4,1.3+.45*s):Math.min(2.3,.8+.3*s);arrow(g,cx(x),cz(z),dx,dz,L,sx,big?.09:.07,big?.6:.42,hot?VER:col,hot?1:a);}}
  g.restore();}
function steepPts(gb,n=3,minD=4){const gp=GPOLY[gb.g],s=[...gb.grid].filter(p=>!gp||edgeDist(p[0],p[1],gp)>=2).sort((a,b)=>b[2]-a[2]),out=[];for(const p of s){if(out.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>=minD))out.push(p);if(out.length>=n)break;}return out;}
function steepLabels(g,cx,cz,sx){for(const gb of (G.gbook||[]))for(const p of steepPts(gb,3,5)){const an=GDIR[gb.g]||0;gtext(g,f1(p[2])+' %',cx(p[0]-p[4]*1.6),cz(p[1]+p[3]*1.6),sx,1.3,{w:600,a:an});}}
function chevronsMini(g,cx,cz,sx){if(!G.gbook)return;g.save();g.lineCap=g.lineJoin='round';
  for(const gb of G.gbook){const top=steepPts(gb,1)[0];for(const p of gb.grid){const [x,z,s,dx,dz]=p;if(p!==top&&(!onStep(gb,x,z,2)||s<.5))continue;const X=cx(x),Z=cz(z),a=.85*sx,nx=-dz,nz=dx;
    g.strokeStyle=p===top?VER:INK;pen(g,.08,sx,p===top?1:Math.min(.9,.4+s*.14));g.beginPath();g.moveTo(X-dx*a*.5+nx*a,Z-dz*a*.5+nz*a);g.lineTo(X+dx*a*.5,Z+dz*a*.5);g.lineTo(X-dx*a*.5-nx*a,Z-dz*a*.5-nz*a);g.stroke();}}g.restore();}
function greenHach(g,cx,cz,sx){if(!G.gbook)return;g.save();g.fillStyle=SEP;
  for(const gb of G.gbook)for(const [x,z,s,dx,dz] of gb.grid){if(s<2.5)continue;const L=Math.min(1.4,.5+(s-2.5)*.35),X=cx(x),Z=cz(z),w1=Math.max(.8,.12*sx)/2,w2=Math.max(.3,.03*sx)/2,nx=-dz,nz=dx;
    const X1=X-dx*L*.5*sx,Z1=Z-dz*L*.5*sx,X2=X+dx*L*.5*sx,Z2=Z+dz*L*.5*sx;g.globalAlpha=.9;g.beginPath();g.moveTo(X1+nx*w1,Z1+nz*w1);g.lineTo(X2+nx*w2,Z2+nz*w2);g.lineTo(X2-nx*w2,Z2-nz*w2);g.lineTo(X1-nx*w1,Z1-nz*w1);g.closePath();g.fill();}
  g.restore();}
function bigFall(g,cx,cz,sx){if(!G.gbook)return;for(const gb of G.gbook){const [dx,dz]=gb.fall,[x,z]=gb.c;g.save();g.lineCap='round';arrow(g,cx(x),cz(z),dx,dz,13,sx,.3,2.6,INK,.92);g.restore();
  const nx=-dz,nz=dx;gtext(g,f1(gb.fallpct??gb.mean)+' %',cx(x+nx*3),cz(z+nz*3),sx,2,{w:600,a:GDIR[gb.g]||0});}}
function greenSpots(g,cx,cz,sx){if(!G.gbook)return;for(const gb of G.gbook){const an=GDIR[gb.g]||0,pts=[gb.hi,gb.lo,[gb.c[0],gb.c[1],gb.alt]];
  for(const [x,z,e] of pts){const X=cx(x),Z=cz(z),d=.55*sx;g.save();g.strokeStyle=INK;pen(g,.08,sx,.95);g.beginPath();g.moveTo(X-d,Z);g.lineTo(X+d,Z);g.moveTo(X,Z-d);g.lineTo(X,Z+d);g.stroke();g.restore();
    gtext(g,f2(e),X+Math.cos(an)*2.6*sx,Z+Math.sin(an)*2.6*sx,sx,1.3,{w:600,a:an});}}}
// piste 7 : les bunkers du green, avec la hauteur de leur lèvre (la sortie)
function greenBunkers(g,cx,cz,sx){if(!G.bunk||!G.gbook)return;for(const gb of G.gbook){if(gb.hole!==NEAR_HOLE)continue;const an=GDIR[gb.g]||0;
  for(const b of bunkList()){if(!b.low||Math.hypot(b.low[0]-gb.c[0],b.low[1]-gb.c[1])>32||!b.lip||!b.lip.length)continue;const L=b.lip.reduce((m,l)=>l.length>m.length?l:m,b.lip[0]),p=L[Math.floor(L.length/2)];
    gtext(g,'lèvre '+f1(b.face)+' m',cx(p[0]),cz(p[1]),sx,1.4,{w:600,a:an,halo:PAPER});}}}
function mesUnder(g,cx,cz,sx,CW,CH){const m=CF.mes;
  if((m==='m1'||m==='ink')&&G.g5){g.save();g.strokeStyle=m==='ink'?INK:BIS;g.lineJoin=g.lineCap='round';for(const L of G.g5){pen(g,.04,sx,m==='ink'?.7:.65);polyl(g,L.lines,cx,cz,false);g.stroke();}g.restore();}
  if(m==='tanaka'&&G.g5t){const [c,q]=layer(CW,CH);q.lineCap='butt';tanakaLevels(q,cx,cz,sx,G.g5t,5);keepAreas(q,cx,cz,['green']);g.drawImage(c,0,0);}}
function mesOver(g,cx,cz,sx){const m=CF.mes;
  if(m==='m1'){gridArrows(g,cx,cz,sx,{a:.8,k:3,big:true});steepLabels(g,cx,cz,sx);}
  else if(m==='tanaka')bigFall(g,cx,cz,sx);
  else if(m==='shade')gridArrows(g,cx,cz,sx,{a:.75,k:2});
  else if(m==='chevrons')chevronsMini(g,cx,cz,sx);
  else if(m==='hach')greenHach(g,cx,cz,sx);
  else if(m==='spots')greenSpots(g,cx,cz,sx);
  else if(m==='ink')gridArrows(g,cx,cz,sx,{a:.85,top:1,k:2});
  else if(m==='bunk')greenBunkers(g,cx,cz,sx);
  else if(m==='blind')gridArrows(g,cx,cz,sx,{a:.5,k:2});}
/*F10-BEGIN*/
// ====== piste 10 « Encre seule », creusée : variantes 201+ (palettes, traits et textures, ombres au trait) ======
const XD={ink:INK,paper:PAPER,w:1,c:{},wt:{},cont:{},fills:null,fw:'line',green:'line',mow:false,rough:null,sand:'dots',water:'filets',trees:'line',tshadow:false,relief:null,lip:false};
let X=CF.x?{...XD,...CF.x}:null;
const XA={};
if(X){const ex=n=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error('extra '+n));i.src='./extra/'+n;});
  if(X.relief==='hatch'||X.relief==='hatch1'){XA.h1=await ex('relief_h1.png');XA.h2=await ex('relief_h2.png');}
  if(X.relief==='stipple')XA.stip=await fetch('./extra/stipple.json').then(r=>r.json());
  if(X.tshadow)XA.tsh=await ex('tree_shadow.png');
  if(/dot/.test(X.trees))XA.trees=await js('trees.json');}
const xc=k=>(X.c&&X.c[k])||X.ink;
const xw=(k,d)=>((X.wt&&X.wt[k])??d)*X.w;
// plume en mètres, plancher 1 px (comme pen), dans un repère en mètres
function mspace(g,cx,cz,sx){g.translate(cx(0),cz(0));g.scale(sx,sx);}
// trame de traits parallèles (gravure) : traits espacés de sp m, d'épaisseur w m, à l'angle ang (rad), calés sur l'origine du terrain
function hatchLayer(CW,CH,cx,cz,sx,sp,w,ang,col,a){const [c,q]=layer(CW,CH);q.save();q.translate(cx(0),cz(0));q.rotate(ang);q.strokeStyle=col;q.lineCap='butt';
  const lw=w*sx;q.lineWidth=Math.max(1,lw);q.globalAlpha=Math.min(1,a*Math.min(1,Math.max(lw,.55)));
  const R=Math.hypot(CW,CH)+Math.hypot(cx(0),cz(0)),st=sp*sx,n=Math.ceil(R/st);q.beginPath();for(let i=-n;i<=n;i++){q.moveTo(-R,i*st);q.lineTo(R,i*st);}q.stroke();q.restore();return [c,q];}
function maskImg(q,img,cx,cz,sx){q.save();q.globalCompositeOperation='destination-in';q.globalAlpha=1;q.drawImage(img,...rect(cx,cz,sx));q.restore();}
function canopyPath(g,cx,cz){g.beginPath();for(const p of G.cvec){p.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}}
function cutCanopy(q,cx,cz){q.save();q.globalCompositeOperation='destination-out';q.globalAlpha=1;q.fillStyle='#000';canopyPath(q,cx,cz);q.fill();q.restore();}
// couronnes festonnées : le contour refait en petits arcs tournés vers l'extérieur (repère en mètres, calculé une fois)
let SCAL=null;
function scallops(){if(SCAL)return SCAL;const P_=new Path2D(),S=2.4;
  for(const p of G.cvec){let A2=0,per=0;const n=p.length;for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];A2+=a[0]*b[1]-b[0]*a[1];per+=Math.hypot(b[0]-a[0],b[1]-a[1]);}
    const m=Math.max(6,Math.round(per/S)),st=per/m,pts=[];let acc=0,next=0;
    for(let i=0;i<n&&pts.length<m;i++){const a=p[i],b=p[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);while(next<=acc+L+1e-9&&pts.length<m){const t=L?(next-acc)/L:0;pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);next+=st;}acc+=L;}
    const sg=A2>0?1:-1;P_.moveTo(pts[0][0],pts[0][1]);
    for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,nx=dz/L*sg,nz=-dx/L*sg,h=Math.min(L,S)*.62;
      P_.quadraticCurveTo((a[0]+b[0])/2+nx*h,(a[1]+b[1])/2+nz*h,b[0],b[1]);}
    P_.closePath();}
  return SCAL=P_;}
const TUFT=(()=>{const N=96,c=mk(N,N),q=c.getContext('2d');let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;q.strokeStyle='#000';q.lineWidth=1.5;q.lineCap='round';
  const pts=[];let tries=0;while(pts.length<5&&tries++<200){const x=10+r()*(N-20),y=12+r()*(N-20);if(pts.every(p=>Math.hypot(p[0]-x,p[1]-y)>30))pts.push([x,y]);}
  for(const [x,y] of pts){q.beginPath();q.moveTo(x,y);q.lineTo(x,y-7);q.moveTo(x-1,y);q.lineTo(x-5,y-5);q.moveTo(x+1,y);q.lineTo(x+5,y-5);q.stroke();}return c;})();
const FINE=(()=>{const N=64,c=mk(N,N),q=c.getContext('2d');let s=23;const r=()=>(s=(s*16807)%2147483647)/2147483647;q.fillStyle='#000';
  for(let i=0;i<26;i++){q.beginPath();q.arc(r()*N,r()*N,.7+r()*.45,0,6.283);q.fill();}return c;})();
function tintPat(img,col){return tint(img,col,1);}
function areasOf(kinds){return D.areas.filter(a=>kinds.includes(a.k));}
// aplats très légers (palettes) : seulement les aires demandées
function xFills(g,cx,cz){if(!X.fills)return;for(const k of ['fairway','driving_range','tee','green','water','bunker']){const f=X.fills[k==='driving_range'?'fairway':k];if(!f)continue;g.fillStyle=f;for(const a of D.areas){if(a.k!==k)continue;pathA(g,a,cx,cz);g.fill('evenodd');}}
  if(X.fills.tree){g.fillStyle=X.fills.tree;canopyPath(g,cx,cz);g.fill();}}
// liseré : une bande de couleur à l'intérieur du trait, comme sur les anciens plans lavés à l'aquarelle
function xLisere(g,cx,cz,sx){const L=X.lisere;if(!L)return;g.save();g.lineJoin='round';for(const k of ['fairway','tee','green','water','bunker']){const o=L[k];if(!o)continue;const [col,d,al]=o;
    g.save();g.beginPath();for(const a of D.areas){if(a.k!==k)continue;for(const r of [a.p,...(Array.isArray(a.h)?a.h:[])]){r.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}}g.clip('evenodd');
    g.strokeStyle=col;g.globalAlpha=al??1;g.lineWidth=2*d*sx;for(const a of D.areas){if(a.k!==k)continue;pathA(g,a,cx,cz);g.stroke();}g.restore();}
  if(L.tree){const [col,d,al]=L.tree;g.save();canopyPath(g,cx,cz);g.clip();g.strokeStyle=col;g.globalAlpha=al??1;g.lineWidth=2*d*sx;canopyPath(g,cx,cz);g.stroke();g.restore();}
  g.restore();}
// texture du rough : pointillé clair ou touffes d'herbe (signe « pré » des cartes), jamais sur les surfaces tondues
function xRough(g,cx,cz,sx,CW,CH,near){if(!X.rough)return;const [c,q]=layer(CW,CH);
  if(X.rough==='tufts'){q.globalAlpha=near?.5:.4;q.fillStyle=wpat(q,tintPat(TUFT,xc('rough')),cx,cz,sx,near?13:22);}
  else{q.globalAlpha=near?.6:.5;q.fillStyle=wpat(q,tintPat(FINE,xc('rough')),cx,cz,sx,near?7:16);}
  q.fillRect(0,0,CW,CH);cutAreas(q,cx,cz,['fairway','driving_range','tee','green','bunker','water']);
  // une marge propre le long des surfaces : le pointillé ne touche pas les traits
  q.save();q.globalCompositeOperation='destination-out';q.strokeStyle='#000';q.lineWidth=1.6*sx;q.lineJoin='round';for(const a of areasOf(['fairway','green','tee','bunker','water'])){pathA(q,a,cx,cz);q.stroke();}q.restore();
  cutCanopy(q,cx,cz);g.drawImage(c,0,0);}
// relief à l'encre
function xRelief(g,cx,cz,sx,CW,CH,near){const m=X.relief;if(!m)return;const col=xc('relief'),k=near?1:2;
  if(m==='hatch'||m==='hatch1'){const A1=Math.PI/4;
    {const [c,q]=hatchLayer(CW,CH,cx,cz,sx,.9*k,.07,A1,col,.75);maskImg(q,XA.h1,cx,cz,sx);cutAreas(q,cx,cz,['bunker','water']);g.drawImage(c,0,0);}
    if(m==='hatch'){const [c,q]=hatchLayer(CW,CH,cx,cz,sx,.9*k,.07,-A1,col,.75);maskImg(q,XA.h2,cx,cz,sx);cutAreas(q,cx,cz,['bunker','water']);g.drawImage(c,0,0);}}
  else if(m==='stipple'){const [c,q]=layer(CW,CH);q.fillStyle=col;const r0=Math.max(.55,.085*sx);q.beginPath();
    for(const [x,z,d] of XA.stip){const Xp=cx(x),Zp=cz(z);if(Xp<-4||Zp<-4||Xp>CW+4||Zp>CH+4)continue;if(!near&&d<.3)continue;const r=r0*(.75+.5*d);q.moveTo(Xp+r,Zp);q.arc(Xp,Zp,r,0,6.283);}
    q.globalAlpha=near?.8:.6;q.fill();cutAreas(q,cx,cz,['bunker','water']);g.drawImage(c,0,0);}
  else if(m==='lehmann'&&G.hach){const H_=Array.isArray(G.hach)?G.hach:(G.hach.h||G.hach.strokes||[]);g.save();g.fillStyle=col;
    for(const h of H_){const [xa,za,xb,zb,s]=h;if(!near&&s<15)continue;const t=Math.max(0,Math.min(1,(s-8)/22)),w=(.07+.12*t)*sx;
      const X1=cx(xa),Z1=cz(za),X2=cx(xb),Z2=cz(zb),dx=X2-X1,dz=Z2-Z1,n=Math.hypot(dx,dz)||1,nx=-dz/n,nz=dx/n;
      g.globalAlpha=Math.min(1,(.6+.35*t)*Math.min(1,Math.max(w,1)));const w1=Math.max(.7,w)/2,w2=Math.max(.3,w*.25)/2;
      g.beginPath();g.moveTo(X1+nx*w1,Z1+nz*w1);g.lineTo(X2+nx*w2,Z2+nz*w2);g.lineTo(X2-nx*w2,Z2-nz*w2);g.lineTo(X1-nx*w1,Z1-nz*w1);g.closePath();g.fill();}
    g.restore();}}
// ombre portée des arbres : une trame serrée, comme sur une gravure
function xTreeShadow(g,cx,cz,sx,CW,CH,near){if(!X.tshadow||!XA.tsh)return;const o=X.tshadow===true?{}:X.tshadow;
  const [c,q]=hatchLayer(CW,CH,cx,cz,sx,(o.sp||.8)*(near?1:2.2),o.w||.06,o.ang??-Math.PI/4,xc('tshadow'),o.a||.55);maskImg(q,XA.tsh,cx,cz,sx);cutAreas(q,cx,cz,['bunker','water']);g.drawImage(c,0,0);}
// rayures de tonte : des filets très fins dans le sens du trou
function xMow(g,cx,cz,sx,CW,CH,near){if(!X.mow)return;const sp=X.mow===true?5:X.mow;g.save();g.strokeStyle=xc('mow');g.lineCap='butt';
  for(const a of D.areas){if(a.k!=='fairway')continue;const ang=holeAngle(a)*Math.PI/180;let mx=0,mz=0,R=0;for(const [x,z] of a.p){mx+=x;mz+=z;}mx/=a.p.length;mz/=a.p.length;for(const [x,z] of a.p)R=Math.max(R,Math.hypot(x-mx,z-mz));
    g.save();pathA(g,a,cx,cz);g.clip('evenodd');g.translate(cx(mx),cz(mz));g.rotate(ang);const st=sp*sx*(near?1:2),n=Math.ceil(R*sx/st),RR=R*sx;pen(g,.05,sx,near?.34:.3);g.beginPath();
    for(let i=-n;i<=n;i++){g.moveTo(i*st,-RR);g.lineTo(i*st,RR);}g.stroke();g.restore();}
  g.restore();}
// courbes : couleur, force, tireté, ou « éclairées » (versant à l'ombre épaissi)
function xLines(g,cx,cz,sx,CW,CH,near){const o={k:.5,labels:true,...X.cont},[c,q]=layer(CW,CH),k=o.k,col=o.col||xc('cont'),colM=o.colM||col;
  if(X.relief==='tanaka'&&G.ct){q.lineCap='butt';const NB=9;
    for(const grp of [G.ct.filter(L=>L.k!=='green'),near?G.ct.filter(L=>L.k==='green'):[]]){const div=grp.length&&grp[0].k==='green'?3.2:1,B=Array.from({length:NB},()=>new Path2D());
      for(const L of grp)for(const l of L.lines){let pb=-1;for(let i=1;i<l.length;i++){const f=(l[i-1][2]+l[i][2])/2,b=Math.max(0,Math.min(NB-1,Math.round((f+1)/2*(NB-1))));if(b!==pb){B[b].moveTo(cx(l[i-1][0]),cz(l[i-1][1]));pb=b;}B[b].lineTo(cx(l[i][0]),cz(l[i][1]));}}
      for(let b=0;b<NB;b++){const f=-1+2*b/(NB-1);q.strokeStyle=col;if(f<-.12)pen(q,(.1+.34*(-f))/div,sx,.55+.4*(-f));else pen(q,.08/div,sx,f>.12?.3:.42);q.stroke(B[b]);}}}
  else for(const L of G.contours){
    if(L.k==='minor'){q.strokeStyle=col;pen(q,xw('minor',.14),sx,(near?.55:.35)*k*2*(o.aMinor??.5));q.setLineDash(o.dash?[o.dash[0]*sx,o.dash[1]*sx]:[]);}
    else if(L.k==='major'){q.strokeStyle=colM;pen(q,xw('major',.25),sx,Math.min(1,.72*k*2*(o.aMajor??.5)));q.setLineDash([]);}
    else if(L.k==='green'){if(!near)continue;q.strokeStyle=o.colG||col;pen(q,xw(isHalf(L.z)?'g50':'g10',isHalf(L.z)?.09:.05),sx,o.aGreen??.6);q.setLineDash([]);}
    else continue;
    polyl(q,L.lines,cx,cz);q.stroke();}
  q.setLineDash([]);cutAreas(q,cx,cz,['bunker','water']);
  const labs=o.labels&&G.lab?labelsFor(near):null;
  if(labs){q.save();q.globalCompositeOperation='destination-out';q.strokeStyle='#000';q.globalAlpha=1;q.lineCap='butt';
    for(const L of labs){const [[a1,b1],[a2,b2]]=L.gap;q.lineWidth=((L.h||3)*1.12)*sx;q.beginPath();q.moveTo(cx(a1),cz(b1));q.lineTo(cx(a2),cz(b2));q.stroke();}q.restore();}
  g.drawImage(c,0,0);
  if(labs)for(const L of labs)gtext(g,L.t,cx(L.x),cz(L.z),sx,L.h||(L.k==='major'?3.2:2.2),{a:L.a,col:colM,halo:null,alpha:o.aLab??.8});}
// les surfaces : rien que des traits
function ringIn(g,a,cx,cz,sx,CW,CH,d,w,col,alpha){ // un filet à d mètres à l'intérieur du bord
  const [c,q]=layer(CW,CH);pathA(q,a,cx,cz);q.strokeStyle=col;q.lineWidth=2*d*sx+Math.max(1,w*sx);q.stroke();q.globalCompositeOperation='destination-out';pathA(q,a,cx,cz);q.lineWidth=Math.max(0,2*d*sx-Math.max(1,w*sx));q.strokeStyle='#000';q.stroke();
  q.globalCompositeOperation='destination-in';pathA(q,a,cx,cz);q.fillStyle='#000';q.fill('evenodd');g.save();g.globalAlpha=alpha;g.drawImage(c,0,0);g.restore();}
function xRings(g,kinds,cx,cz,sx,CW,CH,ds,w,col,alphas){ // mêmes filets, toutes les aires d'un coup (une seule couche par filet)
  ds.forEach((d,i)=>{const [c,q]=layer(CW,CH),ww=Math.max(1,w*sx);q.strokeStyle=col;for(const a of areasOf(kinds)){pathA(q,a,cx,cz);q.lineWidth=2*d*sx+ww;q.stroke();}
    q.globalCompositeOperation='destination-out';q.strokeStyle='#000';for(const a of areasOf(kinds)){pathA(q,a,cx,cz);q.lineWidth=Math.max(0,2*d*sx-ww);q.stroke();}
    keepAreas(q,cx,cz,kinds);g.save();g.globalAlpha=(Array.isArray(alphas)?alphas[i]:alphas)*Math.min(1,Math.max(w*sx,.5));g.drawImage(c,0,0);g.restore();});}
function xAreas(g,cx,cz,sx,CW,CH,near){g.save();g.lineJoin='round';
  // eau
  const cw=xc('water');
  if(X.water==='waves'){g.save();g.beginPath();for(const a of areasOf(['water'])){for(const r of [a.p,...(Array.isArray(a.h)?a.h:[])]){r.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}}g.clip('evenodd');
    g.strokeStyle=cw;pen(g,.07,sx,.8);const sp=(near?1.1:2.4)*sx;let r=0;for(let y=cz(0)%sp-sp;y<CH+sp;y+=sp,r++){g.setLineDash([4.2*sx,1.3*sx]);g.lineDashOffset=(r%3)*1.9*sx;g.beginPath();g.moveTo(0,y);g.lineTo(CW,y);g.stroke();}g.setLineDash([]);g.restore();}
  else if(X.water==='rive')xRings(g,['water'],cx,cz,sx,CW,CH,near?[.6,1.5,2.8,4.6]:[1.2,3],.07,cw,[.9,.7,.5,.35]);
  else xRings(g,['water'],cx,cz,sx,CW,CH,[.8,1.6,2.4],.06,cw,.75);
  for(const a of areasOf(['water'])){pathA(g,a,cx,cz);g.strokeStyle=cw;pen(g,xw('water',.1),sx,.9);g.stroke();}
  // bunkers
  const cs=xc('sand');
  for(const a of areasOf(['bunker'])){g.save();pathA(g,a,cx,cz);g.clip('evenodd');
    if(X.sand==='fine'){g.globalAlpha=.75;g.fillStyle=wpat(g,tintPat(FINE,cs),cx,cz,sx,near?3.4:7);g.fillRect(0,0,CW,CH);}
    else if(X.sand==='dots'){g.globalAlpha=.7;g.fillStyle=wpat(g,tintPat(DOTS,cs),cx,cz,sx,6.4);g.fillRect(0,0,CW,CH);}
    g.restore();
    if(X.lip){lip(g,a,cx,cz,sx,CW,CH,typeof X.lip==='number'?X.lip:.45,xc('line'),.9);}
    pathA(g,a,cx,cz);g.strokeStyle=xc('bunker');pen(g,xw('bunker',.12),sx,.9);g.stroke();}
  // talus des vraies lèvres (LiDAR) : trait fort et barbules vers le sable
  if(X.talus&&G.bunk){g.save();g.strokeStyle=xc('line');g.lineCap='butt';for(const b of bunkList()){if(!b.lip||!b.low)continue;
      for(const L of b.lip){pen(g,.2*X.w,sx,.95);polyl(g,[L],cx,cz,false);g.stroke();if(!near)continue;pen(g,.07,sx,.9);g.beginPath();let acc=0,k=0;
        for(let i=1;i<L.length;i++){const a=L[i-1],c2=L[i],d=Math.hypot(c2[0]-a[0],c2[1]-a[1]);acc+=d;if(acc<.55)continue;acc=0;const vx=b.low[0]-c2[0],vz=b.low[1]-c2[1],n=Math.hypot(vx,vz)||1,len=(k++%2?.45:.9);g.moveTo(cx(c2[0]),cz(c2[1]));g.lineTo(cx(c2[0]+vx/n*len),cz(c2[1]+vz/n*len));}
        g.stroke();}}g.restore();}
  // fairways, départs, greens
  const cl=xc('line');
  if(X.fw==='double')xRings(g,['fairway'],cx,cz,sx,CW,CH,[near?1.1:1.8],.06,cl,.7);
  for(const a of D.areas){const w={fairway:.15,driving_range:.15,tee:.12,green:.25}[a.k];if(!w)continue;pathA(g,a,cx,cz);g.strokeStyle=a.k==='green'?xc('green'):cl;
    if(a.k==='fairway'&&X.fw==='dash')g.setLineDash([3*sx,1.2*sx]);pen(g,xw(a.k==='driving_range'?'fairway':a.k,w),sx,a.k==='fairway'?(X.aFw??.8):.95);g.stroke();g.setLineDash([]);}
  if(X.green==='double'&&near)xRings(g,['green'],cx,cz,sx,CW,CH,[.7],.05,xc('green'),.8);
  g.restore();}
function xTrees(g,cx,cz,sx,CW,CH,near){const m=X.trees,col=xc('tree'),w=xw('tree',.1);
  if(/hatch/.test(m)){const [c,q]=hatchLayer(CW,CH,cx,cz,sx,near?1.3:3,.05,Math.PI/4,col,near?.5:.45);q.save();q.globalCompositeOperation='destination-in';q.fillStyle='#000';canopyPath(q,cx,cz);q.fill();q.restore();g.drawImage(c,0,0);}
  g.save();g.strokeStyle=col;g.lineJoin='round';
  if(/scallop/.test(m)&&near){mspace(g,cx,cz,sx);g.lineWidth=Math.max(1/sx,w);g.globalAlpha=X.aTree??.85;g.stroke(scallops());}
  else{canopyPath(g,cx,cz);pen(g,w,sx,X.aTree??.8);g.stroke();}
  g.restore();
  if(/dot/.test(m)&&XA.trees){g.save();g.fillStyle=col;g.globalAlpha=.9;g.beginPath();const r=Math.max(.9,(near?.22:.3)*sx);for(const [x,z] of XA.trees){const Xp=cx(x),Zp=cz(z);g.moveTo(Xp+r,Zp);g.arc(Xp,Zp,r,0,6.283);}g.fill();g.restore();}}
function paintInk(g,cx,cz,sx,CW,CH){const near=sx>=6;
  g.save();g.imageSmoothingEnabled=true;g.lineJoin=g.lineCap='round';
  g.fillStyle=X.paper;g.fillRect(0,0,CW,CH);
  xFills(g,cx,cz);
  xLisere(g,cx,cz,sx);
  xRough(g,cx,cz,sx,CW,CH,near);
  xRelief(g,cx,cz,sx,CW,CH,near);
  xTreeShadow(g,cx,cz,sx,CW,CH,near);
  xMow(g,cx,cz,sx,CW,CH,near);
  xLines(g,cx,cz,sx,CW,CH,near);
  if(MES&&near)mesUnder(g,cx,cz,sx,CW,CH);
  xAreas(g,cx,cz,sx,CW,CH,near);
  xTrees(g,cx,cz,sx,CW,CH,near);
  if(MES&&near)mesOver(g,cx,cz,sx);
  g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=CF.grain;g.fillStyle=wpat(g,NZ,cx,cz,sx,4);g.fillRect(0,0,CW,CH);g.restore();
  g.save();g.globalCompositeOperation='destination-in';g.beginPath();for(const a of COURSE){a.p.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}g.fillStyle='#000';g.fill();g.restore();
  g.beginPath();for(const a of COURSE){a.p.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}
  g.lineWidth=Math.max(1,.4*sx);g.strokeStyle=xc('line');g.globalAlpha=.6;g.stroke();g.globalAlpha=1;
  g.restore();}
/*F10-END*/
/* ====== F1 : essais sur la piste 1 « M1 affiné » (palettes, traits et textures, ombres) ====== */
const HALF=null;
const TC={};const tintC=(name,col,a)=>TC[name+col+a]||(TC[name+col+a]=tint(G[name],col,a));
// flou portable (pas de ctx.filter sur iPhone) : on dessine petit, on agrandit
function soft(CW,CH,k,draw){k=Math.max(1,k);const [c,q]=layer(Math.ceil(CW/k),Math.ceil(CH/k));q.scale(1/k,1/k);draw(q);return [c,k];}
function tile(N,fn){const c=mk(N,N),q=c.getContext('2d');let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;q.lineCap='round';
  const wrap=(x,y,f)=>{for(const ox of [-N,0,N])for(const oy of [-N,0,N])f(x+ox,y+oy);};fn(q,r,N,wrap);return c;}
const TL={};
const tDots=(col,n=30,rad=1.3)=>TL['d'+col+n+rad]||(TL['d'+col+n+rad]=tile(128,(q,r,N,wrap)=>{q.fillStyle=col;const pts=[];let guard=0;
  while(pts.length<n&&guard++<4000){const x=r()*N,y=r()*N;if(pts.every(p=>{const dx=Math.abs(p[0]-x),dy=Math.abs(p[1]-y);return Math.hypot(Math.min(dx,N-dx),Math.min(dy,N-dy))>N/Math.sqrt(n)*.62;}))pts.push([x,y]);}
  for(const [x,y] of pts)wrap(x,y,(X,Y)=>{q.beginPath();q.arc(X,Y,rad,0,6.3);q.fill();});}));
const tGrass=(col)=>TL['g'+col]||(TL['g'+col]=tile(160,(q,r,N,wrap)=>{q.strokeStyle=col;q.lineWidth=1.5;const pts=[];let guard=0;
  while(pts.length<9&&guard++<4000){const x=r()*N,y=r()*N;if(pts.every(p=>{const dx=Math.abs(p[0]-x),dy=Math.abs(p[1]-y);return Math.hypot(Math.min(dx,N-dx),Math.min(dy,N-dy))>36;}))pts.push([x,y]);}
  for(const [x,y] of pts)wrap(x,y,(X,Y)=>{q.beginPath();for(const [dx,h] of [[-5,7],[0,10],[5,7]]){q.moveTo(X+dx*.5,Y);q.lineTo(X+dx,Y-h);}q.stroke();});}));
const tHatch=(col,w=1)=>TL['h'+col+w]||(TL['h'+col+w]=tile(32,(q,r,N)=>{q.strokeStyle=col;q.lineWidth=w;q.lineCap='butt';q.beginPath();for(const o of [-N,0,N]){q.moveTo(o-2,N+2);q.lineTo(o+N+2,-2);}q.stroke();}));
function mowPat(g,cx,cz,sx,wm,ang,col){const c=mk(64,4),q=c.getContext('2d');q.fillStyle=col;q.fillRect(0,0,32,4);const p=g.createPattern(c,'repeat');
  p.setTransform(new DOMMatrix().translate(cx(0),cz(0)).rotate(ang).scale(2*wm*sx/64));return p;}
function f1Lines(g,cx,cz,sx,CW,CH,o,near){const [c,q]=layer(CW,CH);
  const S={minor:[SEP,.14,.55,.35],major:[SEPF,.25,.72,.72],green:[SEP,.05,.6],greenHalf:null,half:null,...(o||{})};
  const st=(v)=>{q.strokeStyle=v[0];pen(q,v[1],sx,near?v[2]:(v[3]??v[2]));q.setLineDash(v[4]?v[4].map(d=>d*sx):[]);};
  if(S.half&&HALF&&(near||S.half[3])){st(S.half);for(const L of HALF){polyl(q,L.lines,cx,cz);q.stroke();}}
  for(const L of G.contours){
    if(L.k==='minor'){if(!S.minor)continue;st(S.minor);}
    else if(L.k==='major')st(S.major);
    else if(L.k==='green'){if(!near||!S.green)continue;const v=S.green;q.strokeStyle=v[0];q.setLineDash([]);pen(q,isHalf(L.z)?(S.greenHalf??v[1]*1.8):v[1],sx,v[2]);}
    else continue;
    polyl(q,L.lines,cx,cz);q.stroke();}
  q.setLineDash([]);cutAreas(q,cx,cz,['bunker','water']);
  const labs=G.lab&&S.labels!==false?labelsFor(near):null;
  if(labs){q.save();q.globalCompositeOperation='destination-out';q.strokeStyle='#000';q.globalAlpha=1;q.lineCap='butt';
    for(const L of labs){const [[a1,b1],[a2,b2]]=L.gap;q.lineWidth=((L.h||3)*1.12)*sx;q.beginPath();q.moveTo(cx(a1),cz(b1));q.lineTo(cx(a2),cz(b2));q.stroke();}q.restore();}
  g.drawImage(c,0,0);
  if(labs)for(const L of labs)gtext(g,L.t,cx(L.x),cz(L.z),sx,L.h||(L.k==='major'?3.2:2.2),{a:L.a,col:S.lab||S.major[0],halo:null,alpha:.95});}
function paintF1(g,cx,cz,sx,CW,CH){const near=sx>=6,F=CF.f1,T=F.tree||{},E=F.edge||{};
  g.save();g.imageSmoothingEnabled=true;g.lineJoin=g.lineCap='round';
  g.fillStyle=P.rough;g.fillRect(0,0,CW,CH);
  const tex=(r)=>{g.save();g.globalAlpha=r.a*(near?1:(r.far??.7));g.fillStyle=wpat(g,r.k==='grass'?tGrass(r.col):r.k==='hatch'?tHatch(r.col):tDots(r.col,r.n,r.r),cx,cz,sx,r.m||10);g.fillRect(0,0,CW,CH);g.restore();};
  if(F.rough)tex(F.rough);
  const each=(k,f)=>{for(const a of D.areas)if(a.k===k)f(a);};
  const fill=(a,col)=>{pathA(g,a,cx,cz);g.fillStyle=col;g.fill('evenodd');};
  const clipIn=(a,f)=>{g.save();pathA(g,a,cx,cz);g.clip('evenodd');f();g.restore();};
  // ombre portée douce d'une surface « posée » (vers le sud-est)
  const drop=(kinds,o)=>{const [c,k]=soft(CW,CH,(o.blur||0)*sx,q=>{q.fillStyle=o.col;for(const a of D.areas){if(!kinds.includes(a.k))continue;pathA(q,a,cx,cz,SD.x*o.d*sx,SD.z*o.d*sx);q.fill('evenodd');}});
    g.save();g.globalAlpha=o.a;g.globalCompositeOperation='multiply';g.drawImage(c,0,0,c.width*k,c.height*k);g.restore();};
  // ombre intérieure d'une surface « en creux » (bord nord-ouest)
  const inner=(a,o)=>{lip(g,a,cx,cz,sx,CW,CH,o.d,o.col,o.a*.6);lip(g,a,cx,cz,sx,CW,CH,o.d*.45,o.col,o.a*.6);};
  const mow=(a,o,ang)=>clipIn(a,()=>{g.globalCompositeOperation=o.op||'multiply';g.globalAlpha=o.a*(near?1:(o.far??.8));g.fillStyle=mowPat(g,cx,cz,sx,o.w,ang,o.col);g.fillRect(0,0,CW,CH);});
  const S=F.shadow||{},M=F.mow||{};
  if(S.fairway)drop(['fairway','tee'],S.fairway);
  for(const k of ['fairway','driving_range'])each(k,a=>{fill(a,P.fairway);if(M.fw&&k==='fairway')mow(a,M.fw,holeAngle(a)+(M.fw.rot||0));});
  each('tee',a=>fill(a,P.tee));
  if(S.green)drop(['green'],S.green);
  if(F.collar)each('green',a=>{pathA(g,a,cx,cz);g.save();g.strokeStyle=F.collar.col;g.lineWidth=2*F.collar.w*sx;g.stroke();g.restore();});
  each('green',a=>{fill(a,P.green);if(M.green)mow(a,M.green,holeAngle(a)+(M.green.rot??45));if(S.greenIn)inner(a,S.greenIn);});
  each('water',a=>{fill(a,P.water);if(S.water)inner(a,S.water);});
  each('bunker',a=>{fill(a,P.sand);clipIn(a,()=>{const sd=F.sand||{k:'grain',a:.22};
      if(sd.k==='dots'){g.globalAlpha=sd.a;g.fillStyle=wpat(g,tDots(sd.col||INK,sd.n||60,sd.r||1.2),cx,cz,sx,sd.m||6);g.fillRect(0,0,CW,CH);}
      else if(sd.a){g.globalCompositeOperation='multiply';g.globalAlpha=sd.a;g.fillStyle=wpat(g,NZ,cx,cz,sx,sd.m||1.6);g.fillRect(0,0,CW,CH);}});
    if(S.bunker)inner(a,S.bunker);});
  // relief : estompage LiDAR
  if(F.relief){for(const [name,col,a,op] of F.relief){const [c,q]=layer(CW,CH);put(q,tintC(name,col,a),cx,cz,sx);cutAreas(q,cx,cz,['bunker','water']);g.save();g.globalCompositeOperation=op;g.drawImage(c,0,0);g.restore();}}
  const ao=F.ao===undefined?['#585244',.12]:F.ao;if(ao)put(g,tintC('ao',ao[0],ao[1]),cx,cz,sx,'multiply');
  if(F.cast)put(g,tintC('castshadow',F.cast[0],F.cast[1]),cx,cz,sx,'multiply');
  f1Lines(g,cx,cz,sx,CW,CH,F.lines,near);
  if(MES&&near)mesUnder(g,cx,cz,sx,CW,CH);
  // bords des surfaces
  const EW={fairway:.14,driving_range:.14,tee:.14,green:.2,water:.14,bunker:.14,...(E.w||{})},EA={fairway:.55,driving_range:.55,tee:.8,green:.8,water:.8,bunker:.8,...(E.a||{})},EC=E.col||{};
  for(const a of D.areas){const w=EW[a.k];if(!w)continue;pathA(g,a,cx,cz);g.save();g.lineWidth=Math.max(.7,w*sx);g.strokeStyle=(typeof EC==='string'?EC:EC[a.k])||INK;g.globalAlpha=EA[a.k];g.stroke();g.restore();}
  // arbres vus du ciel
  const poly=(q,dx,dz)=>{q.beginPath();for(const p of G.cvec){p.forEach(([x,z],i)=>i?q.lineTo(cx(x+dx),cz(z+dz)):q.moveTo(cx(x+dx),cz(z+dz)));q.closePath();}};
  const sh=T.sh===undefined?{d:1.1,col:'#8a8573',a:.2}:T.sh;
  for(const s of (Array.isArray(sh)?sh:sh?[sh]:[])){const [c,k]=soft(CW,CH,(s.blur||0)*sx,q=>{poly(q,SD.x*s.d*Math.SQRT2,SD.z*s.d*Math.SQRT2);q.fillStyle=s.col;q.fill('evenodd');});
    g.save();g.globalAlpha=s.a;if(s.op)g.globalCompositeOperation=s.op;g.drawImage(c,0,0,c.width*k,c.height*k);g.restore();}
  if(T.fill!==null){g.save();poly(g,0,0);g.fillStyle=T.fill||'#d2d1b8';g.globalAlpha=T.fa??.95;g.fill('evenodd');g.restore();}
  if(T.tex){g.save();poly(g,0,0);g.clip('evenodd');tex(T.tex);g.restore();}
  if(T.model){for(const [name,col,a,op] of T.model)put(g,tintC(name,col,a),cx,cz,sx,op);}
  if(T.sa!==0){g.save();poly(g,0,0);g.globalAlpha=T.sa??.55;g.lineWidth=Math.max(.6,(T.sw??.11)*sx);g.strokeStyle=T.stroke||'#3d3a32';g.lineJoin='round';g.stroke();g.restore();}
  if(MES&&near)mesOver(g,cx,cz,sx);
  // grain du papier, puis on ne garde que le parcours
  g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=F.grain??.03;g.fillStyle=wpat(g,NZ,cx,cz,sx,F.grainM||4);g.fillRect(0,0,CW,CH);g.restore();
  g.save();g.globalCompositeOperation='destination-in';g.beginPath();for(const a of COURSE){a.p.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}g.fillStyle='#000';g.fill();g.restore();
  g.beginPath();for(const a of COURSE){a.p.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}
  g.lineWidth=Math.max(1,.4*sx);g.strokeStyle=INK;g.globalAlpha=.6;g.stroke();g.globalAlpha=1;
  g.restore();}
function paintM1x(g,cx,cz,sx,CW,CH){if(CF.f1)return paintF1(g,cx,cz,sx,CW,CH);const near=sx>=6;
  if(CF.x)return paintInk(g,cx,cz,sx,CW,CH);
  g.save();g.imageSmoothingEnabled=true;g.lineJoin=g.lineCap='round';
  g.fillStyle=P.rough;g.fillRect(0,0,CW,CH);
  if(!CF.ink)playAreas(g,cx,cz,sx,CW,CH,1,false,true);
  if(CF.shade)shadeDraw(g,cx,cz,sx,CW,CH);
  if(!CF.ink)put(g,cAO,cx,cz,sx,'multiply');
  if(MES&&near&&CF.mes==='shade')mesShade(g,cx,cz,sx,CW,CH);
  if(CF.hach)hachDraw(g,cx,cz,sx,CW,CH,near);
  if(CF.flow)flowCourse(g,cx,cz,sx);
  if(CF.tanaka)tanakaDraw(g,cx,cz,sx,CW,CH,near);else m1Lines(g,cx,cz,sx,CW,CH,CF.m1,near);
  if(MES&&near)mesUnder(g,cx,cz,sx,CW,CH);
  if(CF.flow&&near)flowGreens(g,cx,cz,sx,MES);
  if(CF.bunk)bunkDraw(g,cx,cz,sx,near);
  if(CF.ink)inkAreas(g,cx,cz,sx,CW,CH);else edges(g,cx,cz,sx,'ink-fine');
  if(CF.ink)inkTrees(g,cx,cz,sx);else planTrees(g,cx,cz,sx,CF.rings?()=>ringsDraw(g,cx,cz,sx,near):null);
  if(CF.rings)topsDraw(g,cx,cz,sx,near);
  if(CF.camber)camberDraw(g,cx,cz,sx,near);
  if(CF.arcs)arcsDraw(g,cx,cz,sx,near);
  if(CF.blind)blindDraw(g,cx,cz,sx,near);
  if(CF.linetrees)lineTreesDraw(g,cx,cz,sx,near);
  if(MES&&near)mesOver(g,cx,cz,sx);
  g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=CF.grain;g.fillStyle=wpat(g,NZ,cx,cz,sx,4);g.fillRect(0,0,CW,CH);g.restore();
  g.save();g.globalCompositeOperation='destination-in';g.beginPath();for(const a of COURSE){a.p.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}g.fillStyle='#000';g.fill();g.restore();
  g.beginPath();for(const a of COURSE){a.p.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}
  g.lineWidth=Math.max(1,.4*sx);g.strokeStyle=INK;g.globalAlpha=.6;g.stroke();g.globalAlpha=1;
  g.restore();}
// la carte « Mesurer » en bas de l'écran (dessinée par-dessus l'image, toujours nette)
function mesCard(q,W,VHp,dpr){const gb=(G.gbook||[]).find(b=>b.hole===1);if(!gb)return;
  let t1='MESURER · PENTES DU GREEN',t2='moy. '+f1(gb.mean)+' %  ·  90 % sous '+f1(gb.p90)+' %';
  if(CF.mes==='tanaka')t2='pente générale '+f1(gb.fallpct)+' %  ·  moy. '+f1(gb.mean)+' %';
  if(CF.mes==='spots')t2='haut '+f2(gb.hi[2])+'  ·  bas '+f2(gb.lo[2])+'  ·  '+Math.round((gb.hi[2]-gb.lo[2])*100)+' cm';
  if(CF.mes==='blind'){const h=HL().find(h=>h.n===1),s_=h&&h.green_seen;if(s_){t1='MESURER · GREEN VISIBLE';t2='départ '+s_.tee.surface+' %  ·  150 m '+s_['150'].surface+' %  ·  100 m '+s_['100'].surface+' %';}}
  const w=W-40*dpr,h=50*dpr,x=20*dpr,y=VHp-h-26*dpr;
  q.save();q.fillStyle='rgba(236,228,210,.96)';q.fillRect(x,y,w,h);q.strokeStyle='rgba(43,42,38,.35)';q.lineWidth=1*dpr;q.strokeRect(x+.5,y+.5,w-1,h-1);
  q.textBaseline='alphabetic';q.textAlign='left';q.fillStyle='#6b665a';q.font=`500 ${Math.round(9.5*dpr)}px ${FONT}`;q.fillText(t1,x+14*dpr,y+19*dpr);
  q.fillStyle=INK;q.font=`600 ${Math.round(12.5*dpr)}px ${FONT}`;q.fillText(t2,x+14*dpr,y+38*dpr);
  q.textAlign='right';q.fillStyle=VER;q.font=`600 ${Math.round(9.5*dpr)}px ${FONT}`;q.fillText('TROU 1',x+w-14*dpr,y+19*dpr);q.restore();}
// piste 9 : le profil du trou 1 en bas de l'écran, avec la hauteur des arbres le long de la ligne
function profileBand(q,W,VHp,dpr){const h=HL().find(h=>h.n===1);if(!h||!h.profile)return;const pr=h.profile,L=pr[pr.length-1][0],ph=34*dpr,pw=W-48*dpr,px0=24*dpr,py0=34*dpr;
  const py1=36*dpr,lo=Math.min(...pr.map(p=>p[1]))-.5,hi=Math.max(...pr.map(p=>p[1]+p[2]))+.5,XX=d=>px0+d/L*pw,YY=e=>py0+ph-(e-lo)/(hi-lo)*ph;
  q.save();q.fillStyle='rgba(236,228,210,.94)';q.fillRect(px0-12*dpr,py0-26*dpr,pw+24*dpr,ph+38*dpr);q.strokeStyle='rgba(43,42,38,.3)';q.lineWidth=1*dpr;q.strokeRect(px0-12*dpr,py0-26*dpr,pw+24*dpr,ph+38*dpr);
  q.fillStyle='rgba(61,58,50,.22)';for(const [d,e,v] of pr){if(v<2)continue;q.fillRect(XX(d)-1.6*dpr,YY(e+v),3.2*dpr,YY(e)-YY(e+v));}
  q.beginPath();pr.forEach(([d,e],i)=>i?q.lineTo(XX(d),YY(e)):q.moveTo(XX(d),YY(e)));q.lineTo(XX(L),py0+ph);q.lineTo(XX(0),py0+ph);q.closePath();q.fillStyle='rgba(43,42,38,.09)';q.fill();
  q.beginPath();pr.forEach(([d,e],i)=>i?q.lineTo(XX(d),YY(e)):q.moveTo(XX(d),YY(e)));q.strokeStyle=INK;q.lineWidth=1.3*dpr;q.stroke();
  q.font=`500 ${Math.round(10*dpr)}px ${FONT}`;q.fillStyle='#6b665a';q.textBaseline='alphabetic';q.textAlign='left';q.fillText('DÉPART '+f1(h.alt.tee)+' M',px0,py0-10*dpr);
  q.textAlign='right';q.fillText('GREEN '+f1(h.alt.green)+' M',px0+pw,py0-10*dpr);q.textAlign='center';q.fillStyle=INK;q.font=`600 ${Math.round(10*dpr)}px ${FONT}`;q.fillText('SOL ET ARBRES SUR LA LIGNE',px0+pw/2,py0-10*dpr);q.restore();}
// piste 4 : la zone de réception du trou 1, un cartouche posé à l'écran
function landingCard(q,cam,W,VHp,dpr){const h=HL().find(h=>h.n===1),L_=h&&h.landing;if(!L_)return;const V=new THREE.Vector3(L_.c[0],window.__dbg.H(L_.c[0],L_.c[1]),L_.c[1]).project(cam);
  if(V.z>1||Math.abs(V.x)>.9||Math.abs(V.y)>.9)return;const X=(V.x+1)/2*W,Y=(1-V.y)/2*VHp;
  const t1='RÉCEPTION 200–260 M',t2=(L_.along>=0?'monte ':'descend ')+f1(Math.abs(L_.along))+' %  ·  penche à '+(L_.cross>=0?'droite ':'gauche ')+f1(Math.abs(L_.cross))+' %';
  q.save();q.font=`600 ${Math.round(11*dpr)}px ${FONT}`;const w=q.measureText(t2).width+24*dpr,hh=40*dpr,left=X-w-34*dpr>=10*dpr,x=left?X-w-34*dpr:Math.min(W-w-10*dpr,X+34*dpr),y=Math.max(10*dpr,Y-hh/2);
  q.strokeStyle='rgba(43,42,38,.6)';q.lineWidth=1*dpr;q.beginPath();q.moveTo(left?x+w:x,y+hh/2);q.lineTo(X,Y);q.stroke();q.fillStyle=INK;q.beginPath();q.arc(X,Y,2.4*dpr,0,6.283);q.fill();
  q.fillStyle='rgba(236,228,210,.95)';q.fillRect(x,y,w,hh);q.strokeStyle='rgba(43,42,38,.4)';q.lineWidth=1*dpr;q.strokeRect(x+.5,y+.5,w-1,hh-1);
  q.textAlign='left';q.textBaseline='alphabetic';q.fillStyle='#6b665a';q.font=`500 ${Math.round(9*dpr)}px ${FONT}`;q.fillText(t1,x+12*dpr,y+15*dpr);
  q.fillStyle=INK;q.font=`600 ${Math.round(11*dpr)}px ${FONT}`;q.fillText(t2,x+12*dpr,y+31*dpr);q.restore();}
/* ---------- la peinture du sol ---------- */
function paint(g,cx,cz,sx,CW,CH){const T0=performance.now();try{return paint0(g,cx,cz,sx,CW,CH);}finally{for(const c of TMP){c.width=c.height=0;}TMP.length=0;
  (window.__paintMs=window.__paintMs||[]).push([CW,CH,Math.round(performance.now()-T0)]);}}
function setStyle(id){if(!STY[id])return false;STYLE=id;LAB=STY[id].n;CF=A[LAB];P=CF.pal||NET;X=CF.x?{...XD,...CF.x}:null;return true;}
function paint0(g,cx,cz,sx,CW,CH){
  if(LAB>=31)return paintM1x(g,cx,cz,sx,CW,CH);
  g.save();g.imageSmoothingEnabled=true;g.lineJoin=g.lineCap='round';
  const n=CF.name;
  if(CF.photo){photo(g,cx,cz,sx,CW,CH,CF.photo);if(n==='hybride')playAreas(g,cx,cz,sx,CW,CH,CF.play,true,false);}
  else{g.fillStyle=n==='lidar'?'#efe9da':P.rough;g.fillRect(0,0,CW,CH);
    if(!CF.flat&&!CF.lidar){g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=n==='aquarelle'?.45:.28;g.fillStyle=wpat(g,NZ,cx,cz,sx,70);g.fillRect(0,0,CW,CH);g.restore();}
    if(n==='aquarelle'){g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=.4;const c=mk(CW,CH),q=c.getContext('2d');q.drawImage(G.ortho_sharp,...rect(cx,cz,sx));
      q.globalCompositeOperation='saturation';q.fillStyle='#808080';q.fillRect(0,0,CW,CH);g.drawImage(c,0,0);g.restore();}
    if(!CF.lidar)playAreas(g,cx,cz,sx,CW,CH,1,n==='aquarelle',!!CF.flat);
    else{g.save();g.globalAlpha=.55;for(const a of D.areas){const f={green:'#d7dcb8',bunker:'#f6f1e2',water:'#c9d7d6'}[a.k];if(f){pathA(g,a,cx,cz);g.fillStyle=f;g.fill('evenodd');}}g.restore();}}
  // relief
  if(R){put(g,cDark,cx,cz,sx,'multiply');put(g,cLight,cx,cz,sx,'screen');put(g,cAO,cx,cz,sx,'multiply');}
  else{if(cMdD)put(g,cMdD,cx,cz,sx,'multiply');if(cMdL)put(g,cMdL,cx,cz,sx,'screen');if(!CF.lidar)put(g,cAO,cx,cz,sx,'multiply');}
  if(CF.slope){put(g,G.slope,cx,cz,sx,'source-over',.92);}
  if(cShadow)put(g,cShadow,cx,cz,sx,'multiply');
  if(CF.contours)contours(g,cx,cz,sx,CF.contours);
  // contours des surfaces, puis les arbres par-dessus
  edges(g,cx,cz,sx,CF.edges);
  if(CF.canopy==='photo')canopyPhoto(g,cx,cz,sx,CW,CH,{sat:0,warm:.04,lift:.2,paper:0,green:.3});
  else if(CF.canopy==='photo-over')canopyPhoto(g,cx,cz,sx,CW,CH,CF.photo);
  else if(CF.canopy==='essences'){if(G.ess){g.drawImage(G.ess,...rect(cx,cz,sx));const t=G.meta.t1;if(G.ess1&&t)g.drawImage(G.ess1,cx(t.xr[0]),cz(t.zr[0]),(t.xr[1]-t.xr[0])*sx,(t.zr[1]-t.zr[0])*sx);}
    else canopyPhoto(g,cx,cz,sx,CW,CH,{sat:.25,warm:.12,lift:.1,paper:.12});}
  else if(CF.canopy==='paint-photo'){const c=mk(CW,CH),q=c.getContext('2d');q.filter=`blur(${Math.max(.6,.5*sx)}px)`;q.drawImage(G.ortho_sharp,...rect(cx,cz,sx));
    const t=G.meta.t1;if(t)q.drawImage(G.ortho_t1_sharp,cx(t.xr[0]),cz(t.zr[0]),(t.xr[1]-t.xr[0])*sx,(t.zr[1]-t.zr[0])*sx);q.filter='none';
    q.globalCompositeOperation='color';q.globalAlpha=.85;q.fillStyle='#5d7a4c';q.fillRect(0,0,CW,CH);q.globalCompositeOperation='screen';q.globalAlpha=.26;q.fillStyle='#e9e3c8';q.fillRect(0,0,CW,CH);q.globalAlpha=1;
    q.globalCompositeOperation='multiply';q.drawImage(tint(G.canopy_dark,'#2f3d33',.45),...rect(cx,cz,sx));q.globalCompositeOperation='screen';q.drawImage(tint(G.canopy_light,'#f6efd2',.3),...rect(cx,cz,sx));
    q.globalCompositeOperation='soft-light';q.globalAlpha=.5;q.fillStyle=wpat(q,NZ,cx,cz,sx,7);q.fillRect(0,0,CW,CH);q.globalAlpha=1;
    q.globalCompositeOperation='destination-in';q.drawImage(G.canopy,...rect(cx,cz,sx));g.drawImage(c,0,0);}
  else if(CF.canopy==='plan'){const poly=(dx,dz)=>{g.beginPath();for(const p of G.cvec){p.forEach(([x,z],i)=>i?g.lineTo(cx(x+dx),cz(z+dz)):g.moveTo(cx(x+dx),cz(z+dz)));g.closePath();}};
    g.save();poly(1.1,1.1);g.fillStyle='#8a8573';g.globalAlpha=.2;g.fill('evenodd');g.restore();
    g.save();poly(0,0);g.fillStyle='#d2d1b8';g.globalAlpha=.95;g.fill('evenodd');g.globalAlpha=.55;g.lineWidth=Math.max(.6,.11*sx);g.strokeStyle='#3d3a32';g.stroke();g.restore();}
  else if(cSurf)put(g,cSurf,cx,cz,sx);
  if(CF.arrows)arrowsDraw(g,cx,cz,sx);
  // grain du papier
  g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=CF.grain;g.fillStyle=wpat(g,NZ,cx,cz,sx,n==='aquarelle'?2.2:4);g.fillRect(0,0,CW,CH);g.restore();
  // on ne garde que le parcours
  g.save();g.globalCompositeOperation='destination-in';g.beginPath();for(const a of COURSE){a.p.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}g.fillStyle='#000';g.fill();g.restore();
  g.beginPath();for(const a of COURSE){a.p.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}
  g.lineWidth=Math.max(1,.4*sx);g.strokeStyle=CF.flat||CF.lidar?INK:'#7a7350';g.globalAlpha=CF.flat||CF.lidar?.6:.45;g.stroke();g.globalAlpha=1;
  g.restore();}
/* ---------- la 3D : un seul maillage texturé, sans lumière calculée, sans arbres ---------- */
let SCENE=null;
function terrain(t){const m=t.material;t.material=new THREE.MeshBasicMaterial({map:m.map,alphaTest:.5,side:THREE.DoubleSide});m.dispose();}
function lights(scene){SCENE=scene;scene.fog=new THREE.Fog(PAPER,1e5,2e5);}
function trees(){}
function overlay(q,cam,W,VHp){if(LAB>=31){const dpr=W/innerWidth;if(MES)mesCard(q,W,VHp,dpr);else{if(CF.blind)profileBand(q,W,VHp,dpr);if(CF.camber)landingCard(q,cam,W,VHp,dpr);}return;}
  if(!CF.spots)return;const H=window.__dbg.H,V=new THREE.Vector3(),dpr=W/innerWidth;
  q.save();q.textBaseline='middle';q.font=`600 ${Math.round(11*dpr)}px "IBM Plex Mono", monospace`;
  for(const s of G.spots){V.set(s.x,H(s.x,s.z),s.z).project(cam);if(V.z>1||Math.abs(V.x)>1.02||Math.abs(V.y)>1.02)continue;
    const X=(V.x+1)/2*W,Y=(1-V.y)/2*VHp;if(Y>VHp-110*dpr)continue;q.fillStyle=INK;q.beginPath();q.arc(X,Y,2.6*dpr,0,6.283);q.fill();
    const t=s.e.toFixed(1).replace('.',',')+' m';q.lineWidth=3*dpr;q.strokeStyle=PAPER;q.lineJoin='round';q.strokeText(t,X+6*dpr,Y-7*dpr);q.fillStyle=INK;q.fillText(t,X+6*dpr,Y-7*dpr);}
  const pr=G.profil.pts,L=G.profil.len,ph=44*dpr,pw=W-48*dpr,px0=24*dpr,py0=VHp-ph-22*dpr;
  q.fillStyle='rgba(236,228,210,.94)';q.fillRect(px0-12*dpr,py0-26*dpr,pw+24*dpr,ph+38*dpr);
  q.strokeStyle='rgba(43,42,38,.3)';q.lineWidth=1*dpr;q.strokeRect(px0-12*dpr,py0-26*dpr,pw+24*dpr,ph+38*dpr);
  const es=pr.map(p=>p[1]),lo=Math.min(...es)-.5,hi=Math.max(...es)+.5,XX=d=>px0+d/L*pw,YY=e=>py0+ph-(e-lo)/(hi-lo)*ph;
  q.beginPath();pr.forEach(([d,e],i)=>i?q.lineTo(XX(d),YY(e)):q.moveTo(XX(d),YY(e)));q.lineTo(XX(L),py0+ph);q.lineTo(XX(0),py0+ph);q.closePath();q.fillStyle='rgba(43,42,38,.09)';q.fill();
  q.beginPath();pr.forEach(([d,e],i)=>i?q.lineTo(XX(d),YY(e)):q.moveTo(XX(d),YY(e)));q.strokeStyle=INK;q.lineWidth=1.3*dpr;q.stroke();
  const e0=pr[0][1],e1=pr[pr.length-1][1],f=v=>v.toFixed(1).replace('.',',');
  q.font=`500 ${Math.round(10*dpr)}px "IBM Plex Mono", monospace`;q.fillStyle='#6b665a';q.textBaseline='alphabetic';
  q.textAlign='left';q.fillText('DÉPART '+f(e0)+' M',px0,py0-10*dpr);q.textAlign='right';q.fillText('GREEN '+f(e1)+' M',px0+pw,py0-10*dpr);
  q.textAlign='center';q.fillStyle=INK;q.font=`600 ${Math.round(11*dpr)}px "IBM Plex Mono", monospace`;q.fillText((e1-e0<0?'−':'+')+f(Math.abs(e1-e0))+' M',px0+pw/2,py0-10*dpr);
  q.restore();}
function frame(cam,target){if(!SCENE||!SCENE.fog)return;const d=cam.position.distanceTo(target);SCENE.fog.near=d*.95;SCENE.fog.far=d*3.0;}
return {paint,terrain,lights,frame,setStyle,get style(){return STYLE;}};
}
