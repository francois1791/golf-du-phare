// Version beta : les données restent à la racine du site. À retirer à la bascule.
const RACINE='../';
// Tee Line : « Statistiques » (joueur connecté). Quatre onglets : Résumé, Clubs, Trous, Évolution.
// Tout se calcule à partir des parties enregistrées : position GPS de chaque coup, club s'il a été choisi,
// et carte des fairways, bunkers et greens du parcours (fichiers data*.json). Rien de plus à saisir en jouant.
import {ON,client} from './compte.js';
import {profilLocal,dessinClub,court,CLUBS,CLUB,peutChoisirClub,estAbonne} from './clubs.js';
import {PARCOURS,nomParcours} from './parcours.js';

const FICHIER={phare:'data.json',ilbarritz:'data-ilbarritz.json',chiberta:'data-chiberta.json',imperatrice:'data-imperatrice.json'};
const COURT={phare:'Phare',ilbarritz:'Ilbarritz',chiberta:'Chiberta',imperatrice:'Impératrice'};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(v,d=1)=>v==null||!isFinite(v)?'–':v.toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
const sg=(v,d=1)=>v==null||!isFinite(v)?'–':(v>0?'+':v<0?'−':'')+nf(Math.abs(v),d);
const pct=(a,b)=>b?Math.round(a/b*100):null;
const moy=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const jour=d=>new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
const moi=()=>profilLocal()?.id||null;

/* ---------- géométrie des parcours ---------- */
const GEO={};
function bb(p){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of p){if(x<a)a=x;if(z<b)b=z;if(x>c)c=x;if(z>d)d=z;}return [a,b,c,d];}
function dans(pt,poly){const [x,z]=pt,[a,b,c,d]=poly.b;if(x<a||x>c||z<b||z>d)return false;
  let o=false;const p=poly.p;for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,zi]=p[i],[xj,zj]=p[j];
    if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)o=!o;}return o;}
async function geo(cid){
  if(GEO[cid])return GEO[cid];
  const r=await fetch(RACINE+FICHIER[cid]);const d=await r.json();
  const poly={};for(const a of d.areas){(poly[a.k]=poly[a.k]||[]).push({p:a.p,b:bb(a.p),k:a.k});}
  const tees={};for(const t of d.tees){let n=t.h;if(!n){let bd=60;for(const h of d.holes){const e=Math.hypot(h.p[0][0]-t.p[0],h.p[0][1]-t.p[1]);if(e<bd){bd=e;n=h.n;}}}if(n)(tees[n]=tees[n]||{})[t.c]=t.p;}
  const holes={};for(const h of d.holes)holes[h.n]={n:h.n,par:h.par,p:h.p,pin:h.p[h.p.length-1],tees:tees[h.n]||{}};
  return GEO[cid]={proj:d.proj,poly,holes};
}
const LIES=['green','bunker','water','fairway','tee'];
function lie(g,pt){for(const k of LIES)for(const a of g.poly[k]||[])if(dans(pt,a))return k;return 'rough';}
const local=(g,lat,lon)=>[(lon-g.proj.lon0)*g.proj.mx,-(lat-g.proj.lat0)*g.proj.my];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// côté par rapport à la ligne du trou : +1 droite, -1 gauche (vu du départ)
function cote(h,pt){let best=1e9,s=0;for(let i=1;i<h.p.length;i++){const a=h.p[i-1],b=h.p[i],dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1;
  let t=((pt[0]-a[0])*dx+(pt[1]-a[1])*dz)/L;t=Math.max(0,Math.min(1,t));const e=Math.hypot(a[0]+t*dx-pt[0],a[1]+t*dz-pt[1]);
  if(e<best){best=e;s=Math.sign(dx*(pt[1]-a[1])-dz*(pt[0]-a[0]));}}return s;}

/* ---------- « coups gagnés » : coups attendus d'un joueur de référence index 18 (estimation) ---------- */
const T_GREEN=[[0,1],[1,1.05],[2,1.35],[3,1.55],[5,1.75],[8,1.9],[12,2],[18,2.15],[30,2.35],[50,2.6]];
const T_JEU=[[0,2.3],[10,2.45],[20,2.6],[40,2.8],[70,3],[100,3.25],[140,3.6],[180,3.95],[220,4.25],[270,4.6],[350,5],[450,5.5],[550,6],[700,6.7]];
function interp(T,d){if(d<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(d<=T[i][0]){const [a,u]=T[i-1],[b,v]=T[i];return u+(v-u)*(d-a)/(b-a);}const [a,u]=T.at(-2),[b,v]=T.at(-1);return v+(v-u)*(d-b)/(b-a);}
function attendu(l,d){
  if(l==='green')return interp(T_GREEN,d);
  const j=interp(T_JEU,d);
  if(l==='fairway')return j;if(l==='tee')return j-0.05;
  if(l==='bunker')return j+(d<60?0.45:0.5);if(l==='water')return j+1;
  return j+(d<40?0.15:0.25);}
const SECT=[['dep','Départ','DR'],['app','Approche','F7'],['aut','Autour du green','SW'],['put','Putting','PT']];

/* ---------- analyse d'un trou joué ---------- */
// t = {g (géo), h (trou), score, coups:[{genre,club,pos}], depart}
function analyse(t){
  const {g,h}=t,pin=h.pin;let pos=h.tees[t.depart]||h.p[0],cnt=0,lastCat='dep';
  const strokes=[],S={dep:0,app:0,aut:0,put:0};let gir=false,putts=0,pen=0,fw=null,cotes=0,drive=null,driveEnd=null,prox=null,teeEnd=null,longPutt=null,bunkerAut=null;
  for(const c of t.coups){
    const start=pos,ls=lie(g,start),ds=dist(start,pin);
    if(c.genre==='drop'){const le=lie(g,c.pos);S[lastCat]+=attendu(ls,ds)-attendu(le,dist(c.pos,pin));pos=c.pos;continue;}
    cnt++;
    if(c.genre==='penalite'){S[lastCat]-=1;pen++;pos=c.pos;continue;}
    const cat=ls==='green'?'put':cnt===1&&h.par>=4?'dep':ds<=40?'aut':'app';lastCat=cat;
    if(c.genre==='perdu'){S[cat]-=1;strokes.push({cat,ls,ds,club:c.club,perdu:true});if(cnt===1&&h.par>=4)fw=false;continue;}
    const fini=c.genre==='trou',end=fini?pin:c.pos,le=fini?'trou':lie(g,end),de=fini?0:dist(end,pin);
    S[cat]+=attendu(ls,ds)-(fini?0:attendu(le,de))-1;
    if(cat==='put'){putts++;if(fini)longPutt=ds;}
    if(ls==='bunker'&&ds<=40&&bunkerAut==null)bunkerAut=cnt;
    const m=dist(start,end);
    strokes.push({cat,ls,ds,le,de,m,club:c.club,fini});
    if(cnt===1){teeEnd=end;if(h.par>=4){fw=le==='fairway'||le==='green'||fini;if(!fw)cotes=cote(h,end);drive=m;driveEnd=end;}}
    if((le==='green'||fini)&&cnt<=h.par-2)gir=true;
    if(le==='green'&&ls!=='green'&&prox==null&&ds>40)prox=de;
    pos=end;}
  const score=t.score;
  return {...t,S,strokes,gir,putts,pen,fw,cotes,drive,driveEnd,teeEnd,prox,longPutt,
    scr:!gir?score<=h.par:null,sable:bunkerAut!=null?score-bunkerAut+1<=2:null,ref:attendu('tee',dist(h.tees[t.depart]||h.p[0],pin))};
}

/* ---------- chargement ---------- */
let TROUS=[],PARTIES=[],etat='vide',erreur='',onglet='res',filtre='tous',secteur=null,periode='6m',trouSel={},golfTrous=null,ptSel=null;
function enAttente(){try{const o=JSON.parse(localStorage.getItem('tee.envoi.v1'))||{};return Object.values(o).filter(e=>e.owner===moi());}catch(e){return [];}}
async function charger(){
  etat='charge';erreur='';dessiner();
  let parties=[],coups=[];
  try{const c=await client();
    const r=await c.from('parties').select('id,parcours,depart,trou_debut,debut,fin,scores').order('debut',{ascending:false}).limit(400);
    if(r.error)throw r.error;parties=r.data||[];
    const ids=parties.map(p=>p.id);
    for(let i=0;i<ids.length;i+=60){const lot=ids.slice(i,i+60);
      for(let a=0;;a+=1000){const q=await c.from('coups').select('partie,trou,numero,genre,lat,lon,club,metres').in('partie',lot).order('partie').order('trou').order('numero').range(a,a+999);
        if(q.error)throw q.error;coups.push(...q.data);if(q.data.length<1000)break;}}}
  catch(e){erreur='Pas de réseau : seules les parties gardées dans ce téléphone sont comptées.';}
  const att=enAttente(),vus=new Set(att.map(e=>e.p.id));
  parties=[...att.map(e=>e.p),...parties.filter(p=>!vus.has(p.id))];
  coups=[...att.flatMap(e=>(e.c||[]).map(c=>({...c,partie:e.p.id}))),...coups.filter(c=>!vus.has(c.partie))];
  const parP={};for(const c of coups)((parP[c.partie]=parP[c.partie]||{})[c.trou]=parP[c.partie][c.trou]||[]).push(c);
  const trous=[];PARTIES=[];
  for(const p of parties){if(!FICHIER[p.parcours])continue;let g;try{g=await geo(p.parcours);}catch(e){continue;}
    const sc=p.scores||[],n=(PARCOURS[p.parcours]?.par||[]).length,ordre=Array.from({length:n},(_,i)=>((p.trou_debut||1)-1+i)%n+1);
    const pt=[];
    for(const k of ordre){const s=sc[k-1],cs=parP[p.id]?.[k];if(s==null||!cs||!g.holes[k])continue;
      const h=g.holes[k];
      const t=analyse({g,h,cid:p.parcours,pid:p.id,date:p.debut,score:s,depart:p.depart||'white',
        coups:cs.sort((a,b)=>a.numero-b.numero).map(c=>({genre:c.genre,club:c.club,pos:c.lat!=null?local(g,c.lat,c.lon):h.pin}))});
      pt.push(t);trous.push(t);}
    if(pt.length)PARTIES.push({id:p.id,cid:p.parcours,date:p.debut,n,trous:pt,complete:pt.length===n});}
  PARTIES.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  TROUS=trous;etat='pret';dessiner();
}

/* ---------- calculs ---------- */
const filtres=()=>filtre==='tous'?TROUS:TROUS.filter(t=>t.cid===filtre);
const partiesF=()=>filtre==='tous'?PARTIES:PARTIES.filter(p=>p.cid===filtre);
function stats(T){
  const n=T.length,p45=T.filter(t=>t.h.par>=4),fwOk=p45.filter(t=>t.fw).length,fwN=p45.filter(t=>t.fw!=null).length;
  const nGir=T.filter(t=>t.gir).length,miss=T.filter(t=>!t.gir),scr=miss.filter(t=>t.scr).length;
  const S={};for(const [k] of SECT)S[k]=n?T.reduce((a,t)=>a+t.S[k],0)/n*18:null;
  const drives=p45.filter(t=>t.drive!=null&&t.fw!=null);
  const st=T.flatMap(t=>t.strokes);
  return {n,ecart:n?moy(T.map(t=>t.score-t.h.par))*18:null,fw:pct(fwOk,fwN),fwOk,fwN,gir:pct(nGir,n),nGir,putts:n?moy(T.map(t=>t.putts)):null,
    scr:pct(scr,miss.length),pen:n?T.reduce((a,t)=>a+t.pen,0)/n*18:null,S,
    gauche:p45.filter(t=>t.fw===false&&t.cotes<0).length,droite:p45.filter(t=>t.fw===false&&t.cotes>0).length,
    drive:moy(drives.map(t=>t.drive)),prox:moy(T.filter(t=>t.prox!=null).map(t=>t.prox)),
    a100:st.filter(s=>s.ls!=='green'&&s.ds>=100&&s.ds<=150&&!s.perdu),
    trois:n?T.filter(t=>t.putts>=3).length/n*18:null,
    court:st.filter(s=>s.cat==='put'&&s.ds<=2),
    sable:T.filter(t=>t.sable!=null)};
}
function plusLongDrive(T){let b=null;for(const t of T)if(t.drive!=null&&t.h.par>=4&&t.fw!=null&&(!b||t.drive>b.drive))b=t;return b;}
const ecartPartie=p=>moy(p.trous.map(t=>t.score-t.h.par))*18;

/* ---------- rendu ---------- */
const TABS=[['res','Résumé'],['clu','Clubs'],['tro','Trous'],['evo','Évolution']];
function chips(){const golfs=[...new Set(TROUS.map(t=>t.cid))];if(golfs.length<2&&onglet!=='tro')return '';
  const l=onglet==='tro'?golfs:['tous',...golfs];
  return `<div class="stFlt">${l.map(g=>`<button class="stChip${(onglet==='tro'?golfTrou():filtre)===g?' on':''}" data-f="${g}">${g==='tous'?'Tous les parcours':esc(COURT[g]||g)}</button>`).join('')}</div>`;}
function fleche(v,bon){if(v==null||!isFinite(v)||Math.abs(v)<0.05)return '';const mieux=bon>0?v>0:v<0;return `<span class="stTr${mieux?' u':''}">${v>0?'▲':'▼'} ${nf(Math.abs(v),Math.abs(v)>=5?0:1)}</span>`;}
function spark(vals,w=92,h=40){if(vals.length<2)return '';const mx=Math.max(...vals),mn=Math.min(...vals);
  const xy=vals.map((v,i)=>[i/(vals.length-1)*(w-8)+4,(v-mn)/(mx-mn||1)*(h-10)+5]);
  return `<svg class="stSpark" width="${w}" height="${h}" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" points="${xy.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')}"/><circle cx="${xy.at(-1)[0]}" cy="${xy.at(-1)[1]}" r="4" fill="#e4572e" stroke="var(--pp)" stroke-width="2"/></svg>`;}
const pastille=(c,s)=>`<span class="stCl"${s?` style="width:${s}px;height:${s}px"`:''}>${dessinClub(c)}<b>${esc(court(c))}</b></span>`;

function vueResume(){
  const T=filtres(),P=partiesF(),s=stats(T);
  // tendance : 5 dernières parties comparées aux précédentes
  let av=null;if(P.length>=6){const ids=new Set(P.slice(-5).map(p=>p.id));const r=T.filter(t=>ids.has(t.pid)),a=T.filter(t=>!ids.has(t.pid));av=[stats(r),stats(a)];}
  const tr=(k,bon)=>av?fleche(av[0][k]-av[1][k],bon):'';
  const evo=P.slice(-12).map(ecartPartie);
  const worst=SECT.reduce((a,b)=>s.S[b[0]]<s.S[a[0]]?b:a);const sel=SECT.find(x=>x[0]===secteur)||worst;
  const mx=Math.max(3,...SECT.map(([k])=>Math.abs(s.S[k]||0)));
  const bar=k=>{const v=s.S[k]||0,W=150,z=W*0.62,u=(W-z-4)/mx,l=Math.min(z,z+v*u),w=Math.abs(v*u);return `<svg width="${W}" height="22" aria-hidden="true"><line x1="${z}" x2="${z}" y1="0" y2="22" stroke="currentColor" stroke-width="1.2"/><rect x="${l.toFixed(1)}" y="5" width="${Math.max(2,w).toFixed(1)}" height="12" rx="2" class="${k===sel[0]?'acc':''}"/></svg>`;};
  const pl=plusLongDrive(T);
  const K=[['Fairways touchés',s.fw!=null?`${s.fw}<small> %</small>`:'–',tr('fw',1),`départ d'un par 4 ou 5 qui finit sur le fairway (${s.fwOk} sur ${s.fwN})`],
    ['Greens en régulation',s.gir!=null?`${s.gir}<small> %</small>`:'–',tr('gir',1),'sur le green en par − 2 coups'],
    ['Putts par trou',nf(s.putts),tr('putts',-1),s.putts!=null?`${nf(s.putts*18)} par partie de 18`:''],
    ['Scrambling',s.scr!=null?`${s.scr}<small> %</small>`:'–',tr('scr',1),'green manqué, par sauvé quand même'],
    ['Plus long drive',pl?`${Math.round(pl.drive)}<small> m</small>`:'–',pl?`<span class="stTr">${esc(COURT[pl.cid])} · trou ${pl.h.n}</span>`:'','record, coup mesuré au GPS'],
    ['Pénalités',nf(s.pen),tr('pen',-1),'par partie de 18']];
  const det={dep:[['Fairways touchés',s.fw!=null?s.fw+' %':'–'],['Drive moyen',s.drive?Math.round(s.drive)+' m':'–'],['Fairways manqués',`${s.gauche} à gauche · ${s.droite} à droite`],['Pénalités par partie',nf(s.pen)]],
    app:[['Greens en régulation',s.gir!=null?s.gir+' %':'–'],['Distance au drapeau après l’approche',s.prox!=null?Math.round(s.prox)+' m':'–'],['Approches de 100 à 150 m sur le green',`${s.a100.filter(x=>x.le==='green'||x.fini).length} / ${s.a100.length}`]],
    aut:[['Scrambling',s.scr!=null?s.scr+' %':'–'],['Sorties de bunker avec 2 coups pour finir',`${s.sable.filter(t=>t.sable).length} / ${s.sable.length}`]],
    put:[['Putts par trou',nf(s.putts)],['Trois putts par partie',nf(s.trois)],['Putts de moins de 2 m rentrés',s.court.length?`${pct(s.court.filter(x=>x.fini).length,s.court.length)} %`:'–']]};
  const pars=[3,4,5].map(p=>{const l=T.filter(t=>t.h.par===p);return [p,l.length?moy(l.map(t=>t.score-p)):null,l.length?moy(l.map(t=>t.score)):null];}).filter(x=>x[1]!=null);
  return `<div class="stHero"><div><span class="stLab">Score moyen</span><div class="stBig"><b>${sg(s.ecart)}</b>${av?fleche(av[0].ecart-av[1].ecart,-1):''}</div></div>${spark(evo)}</div>
  <p class="stH">Où perdez-vous vos coups ?</p>
  <div class="stBox"><div class="stLab stLR"><span>coups perdus</span><span>gagnés</span></div>
  ${SECT.map(([k,l,c])=>`<button class="stSec${k===sel[0]?' on':''}" data-sec="${k}">${pastille(c)}<span class="stSecL">${l}</span>${bar(k)}<b>${sg(s.S[k])}</b></button>`).join('')}</div>
  <p class="stLab stMt">${esc(sel[1])}${sel===worst?' · le secteur à travailler':''}</p>
  ${det[sel[0]].map(r=>`<div class="stRow"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}
  <div class="stKp">${K.map(k=>`<div><span class="stLab">${k[0]}</span><b>${k[1]}</b>${k[2]}</div>`).join('')}</div>
  <p class="stLab stMt">Score moyen par type de trou</p>
  <div class="stPars">${pars.map(([p,e,m])=>`<div><span class="stLab">Par ${p}</span><b>${sg(e)}</b><small>${nf(m)} coups</small></div>`).join('')}</div>`;
}

function vueClubs(){
  const T=filtres(),st=T.flatMap(t=>t.strokes.filter(s=>!s.perdu)),avec=st.filter(s=>s.club&&s.club!=='PT'&&s.ds>40&&s.m>=5);
  const pl=plusLongDrive(T);
  const tete=pl?`<div class="stLong">${pastille(pl.strokes[0]?.club||'DR',46)}<div><span class="stLab">Plus long drive</span><b>${Math.round(pl.drive)} m</b><small class="stNote">${esc(nomParcours(pl.cid))} · trou ${pl.h.n} · ${jour(pl.date)}</small></div></div>`:'';
  if(!avec.length){const ok=peutChoisirClub(profilLocal());
    return tete+`<p class="stVide">${ok?'Aucun club choisi pour l’instant. En partie, touchez le rond club sur la carte avant de taper : la distance de chaque club apparaîtra ici.':'Les distances par club viennent du choix du club avant chaque coup, réservé aux abonnés.'}</p>`;}
  const par={};for(const s of avec)(par[s.club]=par[s.club]||[]).push(s.m);
  const rows=CLUBS.map(c=>c[0]).filter(c=>par[c]).map(c=>{const l=par[c];return [c,moy(l),Math.min(...l),Math.max(...l),l.length];});
  const top=Math.max(150,Math.ceil(Math.max(...rows.map(r=>r[3]))/50)*50+20),W=186,X=v=>6+v/top*(W-12),ticks=[0,100,200,300].filter(t=>t<top);
  return tete+`<div class="stLR"><span class="stLab">Distance par club</span></div>
  ${rows.map(([c,m,a,b,n])=>`<div class="stRow stClub" title="${esc(CLUB[c]?.nom||c)} : ${Math.round(m)} m en moyenne, de ${Math.round(a)} à ${Math.round(b)} m, ${n} coup${n>1?'s':''}">${pastille(c,30)}<svg width="${W}" height="24" aria-hidden="true">${ticks.map(t=>`<line x1="${X(t)}" x2="${X(t)}" y1="0" y2="24" class="tk"/>`).join('')}<line x1="${X(a)}" x2="${X(b)}" y1="12" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="${X(m)}" cy="12" r="5" fill="#e4572e" stroke="var(--pp)" stroke-width="2"/></svg><b>${Math.round(m)}<small> m</small></b></div>`).join('')}
  <div class="stAxe" style="width:${W}px">${ticks.map(t=>`<span style="left:${X(t)}px">${t}${t===ticks.at(-1)?' m':''}</span>`).join('')}</div>
`;
}

function golfTrou(){const golfs=[...new Set(TROUS.map(t=>t.cid))];if(golfTrous&&golfs.includes(golfTrous))return golfTrous;
  if(filtre!=='tous'&&golfs.includes(filtre))return filtre;const c={};for(const t of TROUS)c[t.cid]=(c[t.cid]||0)+1;return golfs.sort((a,b)=>c[b]-c[a])[0];}
function carteTrou(g,h,T){
  const W=150,H=560,tee=T[0]?.h.tees[T[0].depart]||h.p[0],v=[h.pin[0]-tee[0],h.pin[1]-tee[1]],L=Math.hypot(...v)||1;
  const ux=v[0]/L,uz=v[1]/L,s=H/(L+60);
  // repère tourné : le départ en bas, le drapeau en haut ; lat > 0 = à droite du joueur
  const R2=p=>{const x=p[0]-tee[0],z=p[1]-tee[1];const along=x*ux+z*uz,lat=ux*z-uz*x;return [W/2+lat*s,H-30*s-along*s];};
  const vue=[[-W/2/s-20,-40],[W/2/s+20,L+60]];
  const dedans=a=>{const q=a.p.map(p=>{const x=p[0]-tee[0],z=p[1]-tee[1];return [ux*z-uz*x,x*ux+z*uz];});const [a0,b0,a1,b1]=bb(q);return a1>vue[0][0]&&a0<vue[1][0]&&b1>vue[0][1]&&b0<vue[1][1];};
  const COL={course:'#d3dcae',grove:'#c3cfa4',wood:'#c3cfa4',scrub:'#c9d3a6',fairway:'#bfd48c',water:'#9cc3d3',tee:'#a9c97a',green:'#93bf63',bunker:'#f3ead0'};
  let svg='';for(const k of Object.keys(COL))for(const a of g.poly[k]||[])if(dedans(a))svg+=`<path d="M${a.p.map(p=>R2(p).map(v=>v.toFixed(1)).join(' ')).join('L')}Z" fill="${COL[k]}"${['green','bunker','water'].includes(k)?' stroke="#2b2a26" stroke-width=".8"':''}/>`;
  const ligne=[tee,...h.p.slice(1)].map(p=>R2(p).map(v=>v.toFixed(1)).join(' ')).join('L');
  const pts=T.map(t=>{const e=h.par>=4?t.driveEnd:t.teeEnd;if(!e)return '';const ok=h.par>=4?t.fw:t.strokes[0]&&(t.strokes[0].le==='green'||t.strokes[0].fini);const [x,y]=R2(e);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${ok?'#2b2a26':'#e4572e'}" stroke="#ece4d2" stroke-width="1.4"/>`;}).join('');
  const [fx,fy]=R2(h.pin);
  return `<svg class="stMap" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Carte du trou ${h.n} avec vos coups de départ"><rect width="${W}" height="${H}" fill="var(--soft)"/>${svg}<path d="M${ligne}" fill="none" stroke="#2b2a26" stroke-width=".8" stroke-dasharray="2 3" opacity=".55"/>${pts}<path d="M${fx} ${fy-11}V${fy}" stroke="#2b2a26" stroke-width="1.2"/><path d="M${fx} ${fy-11}l7 2.5-7 2.5z" fill="#e4572e"/></svg>`;
}
function vueTrous(){
  const cid=golfTrou();if(!cid)return '';const g=GEO[cid],par=PARCOURS[cid]?.par||[];
  const tous=TROUS.filter(t=>t.cid===cid),n=trouSel[cid]||1,T=tous.filter(t=>t.h.n===n),h=g.holes[n];
  const sel=`<div class="stHoles">${par.map((p,i)=>`<button class="stHole${i+1===n?' on':''}${tous.some(t=>t.h.n===i+1)?'':' off'}" data-h="${i+1}">${i+1}</button>`).join('')}</div>`;
  const dur=(()=>{let b=null;for(let k=1;k<=par.length;k++){const l=tous.filter(t=>t.h.n===k);if(!l.length)continue;const e=moy(l.map(t=>t.score-t.h.par));if(!b||e>b[1])b=[k,e];}return b;})();
  if(!T.length)return chips()+sel+`<p class="stVide">Pas encore de passage terminé sur le trou ${n}.</p>`;
  const best=Math.min(...T.map(t=>t.score)),x=best-h.par,nom=x<=-2?'eagle':x===-1?'birdie':x===0?'par':x===1?'bogey':`+${x}`;
  const p45=h.par>=4,fwN=T.filter(t=>t.fw!=null).length;
  const L=[['Meilleur score',`${best} · ${nom}`],
    p45?['Fairway touché',`${T.filter(t=>t.fw).length} sur ${fwN}`]:['Green touché au départ',`${T.filter(t=>t.strokes[0]&&(t.strokes[0].le==='green'||t.strokes[0].fini)).length} sur ${T.length}`],
    ...(p45?[['Manqués',`${T.filter(t=>t.fw===false&&t.cotes>0).length} droite · ${T.filter(t=>t.fw===false&&t.cotes<0).length} gauche`],['Drive moyen',(()=>{const d=moy(T.filter(t=>t.drive!=null&&t.fw!=null).map(t=>t.drive));return d?Math.round(d)+' m':'–';})()]]:
      [['Distance au drapeau après le départ',(()=>{const d=moy(T.filter(t=>t.strokes[0]&&!t.strokes[0].perdu).map(t=>t.strokes[0].de));return d!=null?Math.round(d)+' m':'–';})()]]),
    ['Green en régulation',`${T.filter(t=>t.gir).length} sur ${T.length}`],['Putts moyens',nf(moy(T.map(t=>t.putts)))]];
  const lg=Math.round(dist2(h));
  return chips()+sel+`<div class="stTrou"><div class="stMapW">${carteTrou(g,h,T)}<span class="stLab stDep">Départ</span></div>
  <div class="stTrouD"><p class="stLab">Trou ${n} · par ${h.par} · ${lg} m</p>
  <div class="stBig2"><b>${nf(moy(T.map(t=>t.score)))}</b><small class="stNote">score moyen<br>sur ${T.length} passage${T.length>1?'s':''}</small></div>
  ${L.map(r=>`<div class="stLine"><span class="stLab">${r[0]}</span><b>${r[1]}</b></div>`).join('')}
  <div class="stLeg"><span><i></i>${p45?'drive sur le fairway':'départ sur le green'}</span><span><i class="u"></i>${p45?'drive manqué':'green manqué'}</span></div>
  ${dur&&dur[1]>0?`<p class="stNote stMt">Le trou le plus difficile pour vous : le ${dur[0]} (${sg(dur[1])} en moyenne).</p>`:''}</div></div>`;
}
function dist2(h){let d=0;for(let i=1;i<h.p.length;i++)d+=dist(h.p[i-1],h.p[i]);return d;}

function vueEvolution(){
  const P=partiesF().filter(p=>p.trous.length>=Math.min(9,p.n)),mois={'3m':3,'6m':6,'1a':12,'tout':999}[periode];
  const lim=new Date();lim.setMonth(lim.getMonth()-mois);const V=P.filter(p=>new Date(p.date)>=lim).map(p=>({p,v:ecartPartie(p)}));
  const seg=`<div class="stSeg">${[['3m','3 mois'],['6m','6 mois'],['1a','1 an'],['tout','Tout']].map(([k,l])=>`<button class="${k===periode?'on':''}" data-p="${k}">${l}</button>`).join('')}</div>`;
  let graph='<p class="stVide">Il faut au moins deux parties de 9 trous ou plus sur cette période pour tracer la courbe.</p>';
  if(V.length>=2){
    const W=Math.min(365,(innerWidth||393)-28),H=170,vs=V.map(x=>x.v),mn=Math.floor(Math.min(...vs)/2)*2-1,mx=Math.ceil(Math.max(...vs)/2)*2+1;
    const avg=vs.map((v,i)=>moy(vs.slice(Math.max(0,i-4),i+1)));
    const t0=+new Date(V[0].p.date),t1=+new Date(V.at(-1).p.date)||t0+1;
    const X=d=>30+((+new Date(d))-t0)/((t1-t0)||1)*(W-44),Y=v=>12+(v-mn)/(mx-mn)*(H-30);
    const step=Math.max(2,Math.ceil((mx-mn)/4/2)*2),grid=[];for(let v=Math.ceil(mn/step)*step;v<=mx;v+=step)grid.push(v);
    const last=V.at(-1),sel=ptSel!=null&&V[ptSel]?V[ptSel]:last;
    const lab=`${sg(sel.v,0)} · ${esc(COURT[sel.p.cid])} · ${jour(sel.p.date)}`;
    const lx=X(sel.p.date),ly=Y(sel.v);
    graph=`<div class="stLR"><span class="stLab">Score par rapport au par · ramené à 18 trous</span>${fleche(avg.at(-1)-avg[0],-1).replace('</span>',` depuis ${new Date(V[0].p.date).toLocaleDateString('fr-FR',{month:'long'})}</span>`)}</div>
    <svg class="stEvo" width="${W}" height="${H+18}" role="img" aria-label="Évolution du score">${grid.map(v=>`<line x1="30" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" class="tk"/><text x="0" y="${Y(v)+4}">${sg(v,0)}</text>`).join('')}
    <polyline fill="none" class="pa" stroke-width="1.5" points="${V.map(x=>`${X(x.p.date).toFixed(1)},${Y(x.v).toFixed(1)}`).join(' ')}"/>
    <polyline fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" points="${V.map((x,i)=>`${X(x.p.date).toFixed(1)},${Y(avg[i]).toFixed(1)}`).join(' ')}"/>
    ${V.map((x,i)=>`<circle cx="${X(x.p.date).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="3.5" class="pt"/><circle data-pt="${i}" cx="${X(x.p.date).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="14" fill="transparent"/>`).join('')}
    <circle cx="${lx}" cy="${ly}" r="5" fill="#e4572e" stroke="var(--pp)" stroke-width="2" pointer-events="none"/>
    <text x="${Math.min(Math.max(lx,90),W)}" y="${ly>30?ly-10:ly+20}" text-anchor="${lx>W-80?'end':'middle'}" class="lb">${lab}</text>
    <text x="30" y="${H+14}">${jour(V[0].p.date)}</text><text x="${W}" y="${H+14}" text-anchor="end">${jour(last.p.date)}</text></svg>`;}
  // records (toutes les parties du filtre)
  const T=filtres(),R=[];
  for(const n of [18,9]){const compl=partiesF().filter(p=>p.complete&&p.n===n);if(!compl.length)continue;
    const b=compl.reduce((a,p)=>{const e=p.trous.reduce((s,t)=>s+t.score-t.h.par,0);return !a||e<a[1]?[p,e]:a;},null);
    R.push([`Meilleure carte ${n} trous`,sg(b[1],0),`${nomParcours(b[0].cid)} · ${jour(b[0].date)}`]);}
  const pl=plusLongDrive(T);if(pl)R.push(['Plus long drive',`${Math.round(pl.drive)} m`,`${COURT[pl.cid]} · trou ${pl.h.n}`]);
  const bi=T.filter(t=>t.score<t.h.par);if(bi.length){const c={};for(const t of bi)c[t.cid]=(c[t.cid]||0)+1;const top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];
    const eag=T.filter(t=>t.score<=t.h.par-2).length;R.push(['Birdies ou mieux',String(bi.length),`${eag?eag+' eagle'+(eag>1?'s':'')+' · ':''}dont ${top[1]} ${top[0]==='imperatrice'?'à l’':'au '}${COURT[top[0]]}`]);}
  let serie=null;for(const p of partiesF()){let c=0,d=0;p.trous.forEach((t,i)=>{if(t.score<=t.h.par){if(!c)d=i;c++;if(!serie||c>serie[0])serie=[c,p,p.trous[d].h.n,t.h.n];}else c=0;});}
  if(serie&&serie[0]>=2)R.push(['Plus longue série de pars ou mieux',`${serie[0]} trous`,`${COURT[serie[1].cid]} · trous ${serie[2]} à ${serie[3]}`]);
  const lp=T.filter(t=>t.longPutt!=null).sort((a,b)=>b.longPutt-a.longPutt)[0];if(lp&&lp.longPutt>=1)R.push(['Plus long putt rentré',`${Math.round(lp.longPutt)} m`,`${COURT[lp.cid]} · trou ${lp.h.n}`]);
  return seg+graph+`<p class="stLab stMt">Records</p>${R.map(r=>`<div class="stRow"><span><b class="stRt">${r[0]}</b><small class="stNote">${esc(r[2])}</small></span><b class="stRv">${r[1]}</b></div>`).join('')||'<p class="stVide">Vos records apparaîtront ici.</p>'}`;
}

function dessiner(){
  const el=$('stBody');if(!el)return;
  $('stSub').textContent='';
  document.querySelectorAll('#st .stTab').forEach(b=>b.classList.toggle('on',b.dataset.t===onglet));
  if(etat!=='pret'){el.innerHTML='<p class="stVide">Calcul de vos statistiques…</p>';return;}
  if(!TROUS.length){el.innerHTML=(erreur?`<p class="stErr">${esc(erreur)}</p>`:'')+'<p class="stVide">Aucun trou terminé pour l’instant. Jouez connecté : chaque coup est gardé, et vos statistiques se remplissent toutes seules.</p>';return;}
  const abo=estAbonne(profilLocal());$('st').classList.toggle('stApercu',!abo);el.classList.remove('stVoileOn');
  if(!abo){ // membre non abonné : le score moyen, le reste voilé
    onglet='res';el.innerHTML=chips()+vueResume();el.scrollTop=0;let apres=false;
    for(const c of [...el.children]){if(apres){c.classList.add('stVoile');c.setAttribute('aria-hidden','true');}if(c.classList.contains('stHero'))apres=true;}
    el.classList.add('stVoileOn');
    el.insertAdjacentHTML('beforeend',`<div class="stAbo"><b>Abonnez-vous pour voir plus</b><p>Où vous perdez vos coups, vos clubs, chaque trou.</p><button id="stAboB" class="stAboB">Devenir abonné</button><p class="stAboM" id="stAboM" hidden>L’abonnement arrive bientôt.</p></div>`);
    $('stAboB').onclick=()=>{$('stAboM').hidden=false;};
    el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filtre=b.dataset.f;dessiner();});
    return;}
  el.innerHTML=(erreur?`<p class="stErr">${esc(erreur)}</p>`:'')+(onglet==='tro'?'':chips())+
    (onglet==='res'?vueResume():onglet==='clu'?vueClubs():onglet==='tro'?vueTrous():vueEvolution());
  el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{if(onglet==='tro')golfTrous=b.dataset.f;else filtre=b.dataset.f;ptSel=null;dessiner();});
  el.querySelectorAll('[data-sec]').forEach(b=>b.onclick=()=>{secteur=b.dataset.sec;dessiner();});
  el.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{trouSel[golfTrou()]=+b.dataset.h;dessiner();});
  el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{periode=b.dataset.p;ptSel=null;dessiner();});
  el.querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>{ptSel=+b.dataset.pt;dessiner();});
  const hs=el.querySelector('.stHole.on');if(hs)hs.scrollIntoView({block:'nearest',inline:'center'});
}

/* ---------- écran ---------- */
const CSS=`
#st{position:fixed;inset:0;z-index:61;background:var(--pp);color:var(--ik);display:flex;flex-direction:column;font-family:"IBM Plex Sans Condensed",sans-serif;padding-top:env(safe-area-inset-top)}
#st[hidden]{display:none}
#st button{font:inherit;color:inherit;background:transparent;border:0;border-radius:0;min-height:0;text-align:left;padding:0;cursor:pointer}
.stTop{display:flex;align-items:center;gap:8px;min-height:56px;padding:0 6px 0 14px;border-bottom:1.5px solid var(--ik);flex:none}
.stTop b{font:600 22px "IBM Plex Mono",monospace;flex:1}.stTop small{font:600 11px "IBM Plex Sans Condensed";letter-spacing:.1em;text-transform:uppercase;color:var(--mu)}
#st #stX{width:44px;min-height:44px;display:grid;place-items:center}
#stBody{flex:1;overflow-y:auto;padding:0 14px 24px;-webkit-overflow-scrolling:touch}
.stTabs{flex:none;display:flex;border-top:1.5px solid var(--ik);padding-bottom:env(safe-area-inset-bottom)}
#st .stTab{flex:1;min-height:54px;text-align:center;font:600 12px "IBM Plex Sans Condensed";letter-spacing:.06em;text-transform:uppercase;color:var(--mu)}
#st .stTab.on{color:var(--ik);box-shadow:inset 0 3px 0 var(--ac)}
.stLab{font:600 10.5px "IBM Plex Sans Condensed";letter-spacing:.12em;text-transform:uppercase;color:var(--mu)}
.stNote{font-size:12px;color:var(--mu);line-height:1.35}.stMt{margin-top:14px!important;display:block}
.stVide{color:var(--mu);font-size:14px;padding:16px 0}.stErr{color:var(--ac);font-weight:600;font-size:14px;padding:12px 0 0}
.stFlt{display:flex;gap:6px;padding:10px 0;overflow-x:auto;margin:0 -14px;padding-left:14px;padding-right:14px;border-bottom:1px solid var(--ln);scrollbar-width:none}
#st .stChip{flex:none;font:600 12px "IBM Plex Sans Condensed";padding:7px 10px;border:1.5px solid var(--ik);white-space:nowrap}
#st .stChip.on,#st .stSeg .on,#st .stHole.on{background:var(--ik);color:var(--pp)}
.stHero{display:flex;align-items:flex-end;gap:10px;margin:12px 0 4px}.stHero>div{flex:1}
.stBig{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.stBig b{font:600 44px/1 "IBM Plex Mono",monospace}
.stTr{font:600 11px "IBM Plex Mono",monospace;color:var(--mu)}.stTr.u{color:var(--ac)}
.stSpark{color:var(--ik);flex:none}
.stH{font:600 20px/1.2 "IBM Plex Sans Condensed";margin:16px 0 8px}
.stBox{border:1.5px solid var(--ik);padding:8px 12px 2px}
.stLR{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap;margin-top:12px}.stBox .stLR{margin:0}
#st .stSec{display:flex;align-items:center;gap:8px;width:100%;min-height:52px;border-bottom:1px solid var(--ln)}#st .stSec:last-child{border-bottom:0}
.stSec.on .stSecL{color:var(--ac)}
.stSecL{width:84px;font-weight:600;font-size:14.5px;line-height:1.1}
.stSec svg{flex:none;color:var(--ik)}.stSec rect{fill:var(--ik)}.stSec rect.acc{fill:var(--ac)}
.stSec>b{margin-left:auto;flex:none;padding-right:8px;font:600 16px "IBM Plex Mono",monospace}.stSec>svg{flex:0 1 150px!important;min-width:56px}.stSec.on>b{color:var(--ac)}
.stBox+.stNote{margin-top:6px}
.stRow{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid var(--ln);font-size:14.5px}
.stRow>b{font:600 15px "IBM Plex Mono",monospace;text-align:right}
.stKp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border:1.5px solid var(--ik);margin-top:16px}
.stKp>div{padding:10px 11px 11px;border-right:1px solid var(--ln);border-bottom:1px solid var(--ln)}.stKp>div:nth-child(2n){border-right:0}
.stKp b{display:block;font:600 30px/1.05 "IBM Plex Mono",monospace;margin-top:3px}.stKp b small{font-size:14px}
.stKp em{font-size:11.5px;color:var(--mu);font-style:normal;display:block;margin-top:2px;line-height:1.3}
.stPars{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:6px}
.stPars>div{border:1.5px solid var(--ik);padding:8px 10px}.stPars b{display:block;font:600 22px "IBM Plex Mono",monospace}.stPars small{font-size:12px;color:var(--mu)}
.stCl{flex:none;display:inline-grid;place-items:center;align-content:center;width:34px;height:34px;border-radius:50%;border:1.5px solid var(--ik);background:#ece4d2;color:#2b2a26}
.stCl svg{width:58%;height:58%}.stCl b{font:600 8px/1 "IBM Plex Mono",monospace;margin-top:-2px}
.stLong{display:flex;gap:12px;align-items:center;border:1.5px solid var(--ik);padding:10px 12px;margin-top:12px}
.stLong>div>b{display:block;font:600 30px/1 "IBM Plex Mono",monospace;margin:2px 0}
.stClub{padding:5px 0;justify-content:flex-start}.stClub svg{flex:none;color:var(--ik)}.stClub>b{width:52px;font-size:16px}.stClub>b small{font-size:10px}.stClub .stNote{width:30px;text-align:right}
.tk{stroke:var(--ln)}
.stAxe{position:relative;height:14px;margin-left:40px;font:500 9.5px "IBM Plex Mono",monospace;color:var(--mu)}.stAxe span{position:absolute;transform:translateX(-50%);white-space:nowrap}
.stHoles{display:flex;gap:5px;padding:9px 0;overflow-x:auto;scrollbar-width:none}
#st .stHole{flex:none;width:34px;height:34px;display:grid;place-items:center;text-align:center;font:600 12px "IBM Plex Mono",monospace;border:1.5px solid var(--ln)}
#st .stHole.off{color:var(--mu);opacity:.55}
.stTrou{display:flex;gap:12px;align-items:flex-start}
.stMapW{position:relative;flex:none;border:1.5px solid var(--ik);line-height:0;overflow:hidden}
.stDep{position:absolute;left:6px;bottom:6px;background:var(--pp);padding:1px 4px;line-height:1.3}
.stTrouD{flex:1;min-width:0}
.stBig2{display:flex;align-items:baseline;gap:8px;margin:2px 0 8px}.stBig2 b{font:600 40px/1 "IBM Plex Mono",monospace}
.stLine{padding:7px 0;border-bottom:1px solid var(--ln)}.stLine b{display:block;font:600 15px "IBM Plex Mono",monospace}
.stLeg{display:grid;gap:6px;font-size:12.5px;margin-top:12px}.stLeg i{display:inline-block;width:11px;height:11px;border-radius:50%;background:#2b2a26;vertical-align:-1px;margin-right:5px;box-shadow:0 0 0 1.5px var(--pp)}.stLeg i.u{background:#e4572e}
body.dark .stLeg i:not(.u){background:#ece4d2}
.stSeg{display:flex;border:1.5px solid var(--ik);margin:12px 0 4px}#st .stSeg button{flex:1;text-align:center;min-height:36px;font:600 12.5px "IBM Plex Sans Condensed"}
.stEvo{display:block;margin-top:6px;color:var(--ik);overflow:visible}.stEvo text{font:500 10px "IBM Plex Mono",monospace;fill:var(--mu)}.stEvo text.lb{font-weight:600;font-size:11px;fill:var(--ik);paint-order:stroke;stroke:var(--pp);stroke-width:4px;stroke-linejoin:round}
.stEvo .pa{stroke:var(--mu);opacity:.5}.stEvo .pt{fill:var(--pp);stroke:var(--mu);stroke-width:1.5}
.stVoileOn{position:relative;overflow:hidden!important}
.stVoile{filter:blur(5px);pointer-events:none;user-select:none}
.stAbo{position:absolute;left:0;right:0;bottom:0;top:150px;display:flex;flex-direction:column;justify-content:flex-end;padding:0 14px 26px;background:linear-gradient(to bottom,transparent,var(--pp) 38%)}
.stAbo b{font:600 22px/1.15 "IBM Plex Mono",monospace}.stAbo p{color:var(--mu);font-size:16px;margin:8px 0 18px}
#st .stAboB{display:block;width:100%;text-align:center;padding:17px;background:var(--ik);color:var(--pp);font:600 15px "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase}
#st .stAbo .stAboM{margin:12px 0 0;text-align:center}
#st.stApercu .stTab{pointer-events:none;opacity:.45}
.stRt{display:block;font-size:15px}.stRv{font:600 20px "IBM Plex Mono",monospace!important}
`;
function monter(){
  if($('st'))return;
  const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);
  const d=document.createElement('div');d.id='st';d.hidden=true;d.setAttribute('role','dialog');d.setAttribute('aria-label','Statistiques');
  d.innerHTML=`<div class="stTop"><b>Statistiques</b><small id="stSub"></small><button id="stX" aria-label="Fermer"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <div id="stBody"></div><nav class="stTabs">${TABS.map(([k,l])=>`<button class="stTab" data-t="${k}">${l}</button>`).join('')}</nav>`;
  document.body.appendChild(d);
  $('stX').onclick=()=>{d.hidden=true;};
  d.querySelectorAll('.stTab').forEach(b=>b.onclick=()=>{onglet=b.dataset.t;ptSel=null;dessiner();$('stBody').scrollTop=0;});
}
export async function ouvrir(t){
  if(!ON)return;
  monter();if(t)onglet=t;$('st').hidden=false;dessiner();
  await charger();
}
