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

/* ---------- rendu (lot 5 : P4C Résumé, C3 La règle + C6 Distance, T2 Le trou, E1 La courbe) ---------- */
const TABS=[['res','Résumé'],['clu','Clubs'],['tro','Trous'],['evo','Évolution']];
const CHV='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const MOIS=d=>new Date(d).toLocaleDateString('fr-FR',{month:'short'}).replace('.','').toUpperCase()+'.';
let pcOuvert=false,clubSel=null;
// le parcours : une ligne de tableau ; touchée, elle s'ouvre sur la liste des parcours
function parcoursRow(){const golfs=[...new Set(TROUS.map(t=>t.cid))],tro=onglet==='tro',cur=tro?golfTrou():filtre;
  const opts=tro?golfs:['tous',...golfs],nom=g=>g==='tous'?'Tous':esc(nomParcours(g));
  if(opts.length<2&&!tro)return '';
  return `<div class="stT"><div class="tlDbl"></div><button type="button" class="stR stPc" data-pc="1" aria-expanded="${pcOuvert}"><span class="l">Parcours</span><span class="v">${nom(cur)}</span><span class="c${pcOuvert?' o':''}">${CHV}</span></button>
  ${pcOuvert?opts.map(g=>`<button type="button" class="stR stOpt${g===cur?' on':''}" data-f="${g}"><span class="l"></span><span class="v">${nom(g)}</span><span class="c">${g===cur?'✓':''}</span></button>`).join(''):''}<div class="tlDbl b"></div></div>`;}
const ligne=(l,v,acc)=>`<div class="stL"><span>${l}</span><b${acc?' class="acc"':''}>${v}</b></div>`;
const tableau=(rows,titre)=>`<div class="stT">${titre?`<div class="stTh">${titre}</div>`:'<div class="tlDbl"></div>'}${rows.join('')}<div class="tlDbl b"></div></div>`;
const pied=(a,b)=>`<div class="stFoot"><span>${a}</span><span>${b||''}</span></div>`;

/* P4C · Résumé : sept lignes, puis le nombre de parties */
function vueResume(){
  const T=filtres(),P=partiesF(),s=stats(T),pl=plusLongDrive(T);
  const R=[ligne('Fairways touchés',s.fw!=null?s.fw+' %':'–'),ligne('Greens en régulation',s.gir!=null?s.gir+' %':'–'),ligne('Putts par trou',nf(s.putts)),
    ligne('Scrambling',s.scr!=null?s.scr+' %':'–'),ligne('Drive moyen',s.drive?Math.round(s.drive)+' m':'–'),ligne('Plus long drive',pl?Math.round(pl.drive)+' m':'–'),ligne('Pénalités par partie',nf(s.pen))];
  return tableau(R)+pied(`${P.length} partie${P.length>1?'s':''}`,P.length?'Depuis '+MOIS(P[0].date):'');
}

/* C3 · La règle : chaque club à sa distance moyenne ; les écarts de plus de 18 m en vermillon. C6 · Distance : un club, coup par coup */
function vueClubs(){
  const T=filtres(),st=T.flatMap(t=>t.strokes.filter(s=>!s.perdu).map(s=>({...s,date:t.date}))),avec=st.filter(s=>s.club&&s.club!=='PT'&&s.ds>40&&s.m>=5);
  if(!avec.length){const ok=peutChoisirClub(profilLocal());
    return `<p class="stVide">${ok?'Aucun club choisi pour l’instant. En partie, choisissez le club du coup : sa distance apparaîtra ici.':'Les distances par club viennent du choix du club à chaque coup, réservé aux abonnés.'}</p>`;}
  const par={};for(const s of avec)(par[s.club]=par[s.club]||[]).push(s);
  const rows=CLUBS.map(c=>c[0]).filter(c=>par[c]).map(c=>({c,nom:CLUB[c]?.nom||c,m:moy(par[c].map(s=>s.m))})).sort((a,b)=>b.m-a.m);
  const mn=Math.min(...rows.map(r=>r.m)),mx=Math.max(...rows.map(r=>r.m));let lo=Math.max(0,Math.floor((mn-10)/50)*50),hi=Math.ceil((mx+10)/50)*50;if(hi-lo<200)hi=lo+200;
  const K=2.48,top=24,H=top+(hi-lo)*K+24,W=345,Y=v=>top+(hi-v)*K;
  let g=`<line x1="64.5" y1="${top}" x2="64.5" y2="${Y(lo)}" stroke="#2b2a26"/>`;
  for(let v=lo;v<=hi;v+=10){const maj=v%50===0,y=Y(v)+.5;g+=`<line x1="${maj?52:59}" y1="${y}" x2="64" y2="${y}" stroke="${maj?'#2b2a26':'#6b665a'}"/>`;if(maj)g+=`<text x="46" y="${y+3.5}" text-anchor="end" class="t">${v}</text>`;}
  for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],e=a.m-b.m;if(e>18){const y0=Y(a.m),y1=Y(b.m);g+=`<rect x="63" y="${y0.toFixed(1)}" width="4" height="${(y1-y0).toFixed(1)}" fill="#e4572e"/><text x="88" y="${((y0+y1)/2+3.5).toFixed(1)}" class="e">ÉCART ${Math.round(e)} M</text>`;}}
  // étiquettes : à leur distance, écartées si elles se touchent
  const ly=rows.map(r=>Y(r.m));for(let it=0;it<6;it++)for(let i=1;i<ly.length;i++)if(ly[i]-ly[i-1]<18){const d=(18-(ly[i]-ly[i-1]))/2;ly[i-1]-=d;ly[i]+=d;}
  rows.forEach((r,i)=>{const y=Y(r.m),l=ly[i],w=Math.min(132,r.nom.length*8.4);g+=`<line x1="64" y1="${y.toFixed(1)}" x2="80" y2="${l.toFixed(1)}" stroke="#2b2a26"/><text x="88" y="${(l+4.5).toFixed(1)}" class="n">${esc(r.nom)}</text><line x1="${(92+w).toFixed(1)}" y1="${l.toFixed(1)}" x2="293" y2="${l.toFixed(1)}" stroke="rgba(43,42,38,.3)"/><text x="${W}" y="${(l+4.5).toFixed(1)}" text-anchor="end" class="v">${Math.round(r.m)} m</text>`;});
  const regle=`<div class="stT"><div class="tlDbl"></div><div class="stSvgW"><svg class="stSvg" width="${W}" height="${H.toFixed(0)}" viewBox="0 0 ${W} ${H.toFixed(0)}" role="img" aria-label="Distance moyenne de chaque club sur une règle">${g}</svg></div><div class="tlDbl b"></div></div>`;
  // C6 : la distance d'un club, coup par coup, et la moyenne des 10 derniers
  const dispo=CLUBS.map(c=>c[0]).filter(c=>par[c]&&par[c].length>=2);if(!clubSel||!dispo.includes(clubSel))clubSel=dispo.includes('DR')?'DR':dispo[0];
  let dist='';
  if(clubSel){const L=par[clubSel].slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))),vs=L.map(s=>s.m),avg=vs.map((v,i)=>moy(vs.slice(Math.max(0,i-9),i+1)));
    const n=vs.length,tr=n>=12?moy(vs.slice(-10))-moy(vs.slice(0,10)):null,cw=W-36-8,X=i=>44+(n>1?i/(n-1)*cw:cw/2);
    let a=Math.floor((Math.min(...vs)-5)/20)*20,b=Math.ceil((Math.max(...vs)+5)/20)*20;if(b-a<40)b=a+40;const Yc=v=>170-(v-a)/(b-a)*140;
    let c='';for(let v=a;v<=b;v+=(b-a)/2){c+=`<line x1="36" y1="${Yc(v)}" x2="${W}" y2="${Yc(v)}" stroke="rgba(43,42,38,.14)"/><text x="0" y="${Yc(v)+3.5}" class="t">${Math.round(v)}</text>`;}
    c+=`<polyline points="${vs.map((v,i)=>`${X(i).toFixed(1)},${Yc(v).toFixed(1)}`).join(' ')}" fill="none" stroke="#6b665a" stroke-opacity=".5" stroke-width="1" stroke-linejoin="round"/>`;
    if(n>=3)c+=`<polyline points="${avg.map((v,i)=>`${X(i).toFixed(1)},${Yc(v).toFixed(1)}`).join(' ')}" fill="none" stroke="#2b2a26" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    c+=vs.slice(0,-1).map((v,i)=>`<rect x="${(X(i)-2.5).toFixed(1)}" y="${(Yc(v)-2.5).toFixed(1)}" width="5" height="5" fill="#6b665a"/>`).join('');
    const lx=X(n-1),lyy=Yc(vs[n-1]);c+=`<rect x="${(lx-6.5).toFixed(1)}" y="${(lyy-6.5).toFixed(1)}" width="13" height="13" fill="#ece4d2"/><rect x="${(lx-4.5).toFixed(1)}" y="${(lyy-4.5).toFixed(1)}" width="9" height="9" fill="#e4572e"/>`;
    c+=`<text x="${W}" y="194" text-anchor="end" class="d">${Math.round(vs[n-1])} m · ${jour(L[n-1].date)}</text><text x="36" y="194" class="d">${jour(L[0].date)}</text>`;
    dist=`<p class="stLab stSec">Distance</p><div class="stCls" role="group" aria-label="Clubs">${dispo.map(k=>`<button type="button" data-cl="${k}" class="${k===clubSel?'on':''}">${esc(CLUB[k]?.gros||k)}</button>`).join('')}</div>
    <div class="stT stChart"><div class="stTh"><span>${esc(CLUB[clubSel]?.nom||clubSel)} · coup par coup</span><span>${tr!=null&&Math.abs(tr)>=1?`${tr>0?'↑':'↓'} ${Math.round(Math.abs(tr))} m depuis ${MOIS(L[0].date).toLowerCase()}`:''}</span></div>
    <div class="stSvgW"><svg class="stSvg" width="${W}" height="200" viewBox="0 0 ${W} 200" role="img" aria-label="Distance de chaque coup et moyenne des 10 derniers">${c}</svg></div><div class="tlDbl b"></div></div>
    <div class="stFoot"><span class="stLeg"><span><i class="sq"></i>Coup</span><span><i class="ln"></i>Moyenne sur 10</span></span><span>${n} coup${n>1?'s':''}</span></div>`;}
  return regle+dist;
}

/* T2 · Le trou : la bande des trous, la carte avec vos départs, et les chiffres du trou à côté */
function golfTrou(){const golfs=[...new Set(TROUS.map(t=>t.cid))];if(golfTrous&&golfs.includes(golfTrous))return golfTrous;
  if(filtre!=='tous'&&golfs.includes(filtre))return filtre;const c={};for(const t of TROUS)c[t.cid]=(c[t.cid]||0)+1;return golfs.sort((a,b)=>c[b]-c[a])[0];}
function carteTrou(g,h,T){
  const W=150,H=300,tee=T[0]?.h.tees[T[0].depart]||h.p[0],v=[h.pin[0]-tee[0],h.pin[1]-tee[1]],L=Math.hypot(...v)||1;
  const ux=v[0]/L,uz=v[1]/L,s=Math.min((H-50)/(L+30),1.6);
  const R2=p=>{const x=p[0]-tee[0],z=p[1]-tee[1];const along=x*ux+z*uz,lat=ux*z-uz*x;return [W/2+lat*s,H-22-along*s];};
  const vue=[[-W/2/s-20,-40],[W/2/s+20,L+60]];
  const dedans=a=>{const q=a.p.map(p=>{const x=p[0]-tee[0],z=p[1]-tee[1];return [ux*z-uz*x,x*ux+z*uz];});const [a0,b0,a1,b1]=bb(q);return a1>vue[0][0]&&a0<vue[1][0]&&b1>vue[0][1]&&b0<vue[1][1];};
  const COL={fairway:['#e2d9c3',.8],tee:['#e2d9c3',.8],green:['#d8ceb4',1],bunker:['#efe8d6',.8],water:['#c6d3cf',.8]};
  let svg='';for(const k of Object.keys(COL))for(const a of g.poly[k]||[])if(dedans(a))svg+=`<path d="M${a.p.map(p=>R2(p).map(v=>v.toFixed(1)).join(' ')).join('L')}Z" fill="${COL[k][0]}" stroke="#2b2a26" stroke-width="${COL[k][1]}"/>`;
  const ligne=[tee,...h.p.slice(1)].map(p=>R2(p).map(v=>v.toFixed(1)).join(' ')).join('L');
  const pts=T.map(t=>{const e=h.par>=4?t.driveEnd:t.teeEnd;if(!e)return '';const ok=h.par>=4?t.fw:t.strokes[0]&&(t.strokes[0].le==='green'||t.strokes[0].fini);const [x,y]=R2(e);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="${ok?'#2b2a26':'#e4572e'}" stroke="#ece4d2" stroke-width="1.2"/>`;}).join('');
  const [fx,fy]=R2(h.pin),[tx,ty]=R2(tee);
  return `<svg class="stMap" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Carte du trou ${h.n} avec vos coups de départ">${svg}<path d="M${ligne}" fill="none" stroke="#2b2a26" stroke-width="1" stroke-dasharray="2 4"/>${pts}<circle cx="${tx}" cy="${ty}" r="3" fill="#2b2a26"/><path d="M${fx} ${fy}V${fy-14}" stroke="#2b2a26" stroke-width="1.2"/><rect x="${fx}" y="${fy-14}" width="9" height="6" fill="#e4572e" stroke="#2b2a26" stroke-width=".7"/></svg>`;
}
function vueTrous(){
  const cid=golfTrou();if(!cid)return '';const g=GEO[cid],par=PARCOURS[cid]?.par||[];
  const tous=TROUS.filter(t=>t.cid===cid),n=trouSel[cid]||1,T=tous.filter(t=>t.h.n===n),h=g.holes[n];
  const sel=`<div class="stHoles${par.length>9?' two':''}" role="group" aria-label="Trous">${par.map((p,i)=>`<button type="button" class="${i+1===n?'on':''}${tous.some(t=>t.h.n===i+1)?'':' off'}" data-h="${i+1}">${i+1}</button>`).join('')}</div>`;
  if(!T.length)return parcoursRow()+sel+`<p class="stVide">Pas encore de passage terminé sur le trou ${n}.</p>`;
  const p45=h.par>=4,fwN=T.filter(t=>t.fw!=null).length,best=Math.min(...T.map(t=>t.score));
  const L=[['Par',h.par],['Moyenne',nf(moy(T.map(t=>t.score)))],['Meilleur',best],
    p45?['Fairway',`${T.filter(t=>t.fw).length} sur ${fwN}`]:['Green au départ',`${T.filter(t=>t.strokes[0]&&(t.strokes[0].le==='green'||t.strokes[0].fini)).length} sur ${T.length}`],
    ['Green en rég.',`${T.filter(t=>t.gir).length} sur ${T.length}`],['Putts',nf(moy(T.map(t=>t.putts)))],
    ...(p45?[['Drive',(()=>{const d=moy(T.filter(t=>t.drive!=null&&t.fw!=null).map(t=>t.drive));return d?Math.round(d)+' m':'–';})()]]:[])];
  return parcoursRow()+sel+`<div class="stTrou"><div class="stMapW">${carteTrou(g,h,T)}</div><div class="stTrouD"><div class="tlDbl"></div>${L.map(r=>`<div class="stL2"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}<div class="tlDbl b"></div></div></div>
  <div class="stFoot"><span class="stLeg"><span><i class="dt"></i>${p45?'Fairway':'Green'}</span><span><i class="dt u"></i>À côté</span></span><span>${T.length} ${p45?'drive':'départ'}${T.length>1?'s':''}</span></div>`;
}
function dist2(h){let d=0;for(let i=1;i<h.p.length;i++)d+=dist(h.p[i-1],h.p[i]);return d;}

/* E1 · La courbe : un carré par partie, la moyenne des 5 dernières, la partie touchée en vermillon ; puis les records */
function vueEvolution(){
  const P=partiesF().filter(p=>p.trous.length>=Math.min(9,p.n)),mois={'3m':3,'6m':6,'1a':12,'tout':999}[periode];
  const lim=new Date();lim.setMonth(lim.getMonth()-mois);const V=P.filter(p=>new Date(p.date)>=lim).map(p=>({p,v:ecartPartie(p)}));
  const seg=`<div class="stT"><div class="tlDbl"></div><div class="stR stPer"><span class="l">Période</span><span class="v">${[['3m','3 mois'],['6m','6 mois'],['1a','1 an'],['tout','Tout']].map(([k,l])=>`<button type="button" class="${k===periode?'on':''}" data-p="${k}">${l}</button>`).join('')}</span></div><div class="tlDbl b"></div></div>`;
  let graph='<p class="stVide">Il faut au moins deux parties de 9 trous ou plus sur cette période pour tracer la courbe.</p>';
  if(V.length>=2){
    const W=345,vs=V.map(x=>x.v),avg=vs.map((v,i)=>moy(vs.slice(Math.max(0,i-4),i+1)));
    let a=Math.floor((Math.min(...vs)-1)/5)*5,b=Math.ceil((Math.max(...vs)+1)/5)*5;if(b-a<10)b=a+10;const Yc=v=>170-(v-a)/(b-a)*140;
    const t0=+new Date(V[0].p.date),t1=+new Date(V.at(-1).p.date)||t0+1,X=d=>44+((+new Date(d))-t0)/((t1-t0)||1)*(W-44-12);
    const step=(b-a)>20?10:5;let c='';for(let v=Math.ceil(a/step)*step;v<=b;v+=step)c+=`<line x1="36" y1="${Yc(v)+.5}" x2="${W}" y2="${Yc(v)+.5}" stroke="rgba(43,42,38,.14)"/><text x="0" y="${Yc(v)+4}" class="t">${sg(v,0)}</text>`;
    c+=`<polyline points="${V.map(x=>`${X(x.p.date).toFixed(1)},${Yc(x.v).toFixed(1)}`).join(' ')}" fill="none" stroke="#6b665a" stroke-width="1" stroke-linejoin="round"/>`;
    c+=`<polyline points="${V.map((x,i)=>`${X(x.p.date).toFixed(1)},${Yc(avg[i]).toFixed(1)}`).join(' ')}" fill="none" stroke="#2b2a26" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    const si=ptSel!=null&&V[ptSel]?ptSel:V.length-1,sel=V[si];
    c+=V.map((x,i)=>i===si?'':`<rect x="${(X(x.p.date)-2.5).toFixed(1)}" y="${(Yc(x.v)-2.5).toFixed(1)}" width="5" height="5" fill="#6b665a"/>`).join('');
    const lx=X(sel.p.date),ly=Yc(sel.v);c+=`<rect x="${(lx-6.5).toFixed(1)}" y="${(ly-6.5).toFixed(1)}" width="13" height="13" fill="#ece4d2"/><rect x="${(lx-4.5).toFixed(1)}" y="${(ly-4.5).toFixed(1)}" width="9" height="9" fill="#e4572e"/>`;
    c+=V.map((x,i)=>`<rect data-pt="${i}" x="${(X(x.p.date)-12).toFixed(1)}" y="${(Yc(x.v)-12).toFixed(1)}" width="24" height="24" fill="transparent"/>`).join('');
    c+=`<text x="${W}" y="${ly>150?ly-14:ly+24}" text-anchor="end" class="d k">${sg(sel.v,0)} · ${esc(COURT[sel.p.cid])} · ${jour(sel.p.date)}</text>`;
    c+=`<text x="36" y="194" class="x">${new Date(V[0].p.date).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).toUpperCase()}</text><text x="${W}" y="194" text-anchor="end" class="x">${new Date(V.at(-1).p.date).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).toUpperCase()}</text>`;
    const d=avg.at(-1)-avg[0];
    graph=`<div class="stT stChart"><div class="stTh"><span>Écart au par · 18 trous</span><span>${Math.abs(d)>=1?`${d<0?'↓':'↑'} ${Math.round(Math.abs(d))} depuis ${MOIS(V[0].p.date).toLowerCase()}`:''}</span></div>
    <div class="stSvgW"><svg class="stSvg" width="${W}" height="200" viewBox="0 0 ${W} 200" role="img" aria-label="Écart au par de chaque partie et moyenne des 5 dernières">${c}</svg></div><div class="tlDbl b"></div></div>
    <div class="stFoot"><span class="stLeg"><span><i class="sq"></i>Partie</span><span><i class="ln"></i>Moyenne sur 5</span></span><span>${V.length} partie${V.length>1?'s':''}</span></div>`;}
  const T=filtres(),R=[];
  for(const n of [9,18]){const compl=partiesF().filter(p=>p.complete&&p.n===n);if(!compl.length)continue;
    const b=compl.reduce((a,p)=>{const e=p.trous.reduce((s,t)=>s+t.score-t.h.par,0);return !a||e<a[1]?[p,e]:a;},null);R.push(ligne(`Meilleure carte ${n} trous`,sg(b[1],0)));}
  const pl=plusLongDrive(T);if(pl)R.push(ligne('Plus long drive',`${Math.round(pl.drive)} m`));
  const bi=T.filter(t=>t.score<t.h.par);R.push(ligne('Birdies ou mieux',String(bi.length)));
  let serie=null;for(const p of partiesF()){let c=0;for(const t of p.trous){if(t.score<=t.h.par){c++;if(!serie||c>serie)serie=c;}else c=0;}}
  if(serie&&serie>=2)R.push(ligne('Série de pars ou mieux',`${serie} trous`));
  const lp=T.filter(t=>t.longPutt!=null).sort((a,b)=>b.longPutt-a.longPutt)[0];if(lp&&lp.longPutt>=1)R.push(ligne('Plus long putt rentré',`${Math.round(lp.longPutt)} m`));
  return parcoursRow()+seg+graph+`<div class="stGap"></div>`+tableau(R,'Records');
}

function dessiner(){
  const el=$('stBody');if(!el)return;
  document.querySelectorAll('#st .stTab').forEach(b=>{const on=b.dataset.t===onglet;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on));});
  if(etat!=='pret'){el.innerHTML='<p class="stVide">Calcul de vos statistiques…</p>';return;}
  if(!TROUS.length){el.innerHTML=(erreur?`<p class="stErr">${esc(erreur)}</p>`:'')+'<p class="stVide">Aucun trou terminé pour l’instant. Jouez connecté : chaque coup est gardé, et vos statistiques se remplissent toutes seules.</p>';return;}
  const abo=estAbonne(profilLocal());$('st').classList.toggle('stApercu',!abo);el.classList.remove('stVoileOn');
  if(!abo){ // membre non abonné : les deux premières lignes du résumé, le reste voilé
    onglet='res';el.innerHTML=parcoursRow()+vueResume();
    el.querySelectorAll('.stL').forEach((r,i)=>{if(i>=2){r.classList.add('stVoile');r.setAttribute('aria-hidden','true');}});
    el.classList.add('stVoileOn');
    el.insertAdjacentHTML('beforeend',`<div class="stAbo"><b>Abonnez-vous pour voir plus</b><p>Vos clubs, chaque trou, votre courbe.</p><button id="stAboB" type="button" class="stAboB">Devenir abonné</button><p class="stAboM" id="stAboM" hidden>L’abonnement arrive bientôt.</p></div>`);
    $('stAboB').onclick=()=>{$('stAboM').hidden=false;};lier(el);return;}
  el.innerHTML=(erreur?`<p class="stErr">${esc(erreur)}</p>`:'')+
    (onglet==='res'?parcoursRow()+vueResume():onglet==='clu'?parcoursRow()+vueClubs():onglet==='tro'?vueTrous():vueEvolution());
  lier(el);
}
function lier(el){
  el.querySelectorAll('[data-pc]').forEach(b=>b.onclick=()=>{pcOuvert=!pcOuvert;dessiner();});
  el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{if(onglet==='tro')golfTrous=b.dataset.f;else filtre=b.dataset.f;pcOuvert=false;ptSel=null;dessiner();});
  el.querySelectorAll('[data-cl]').forEach(b=>b.onclick=()=>{clubSel=b.dataset.cl;dessiner();});
  el.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{trouSel[golfTrou()]=+b.dataset.h;dessiner();});
  el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{periode=b.dataset.p;ptSel=null;dessiner();});
  el.querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>{ptSel=+b.dataset.pt;dessiner();});
}

/* ---------- écran ---------- */
const CSS=`
#st{position:fixed;inset:0;z-index:61;background:var(--pp);color:var(--mu);display:flex;flex-direction:column;font:500 14px "IBM Plex Mono",monospace;padding-top:max(16px,env(safe-area-inset-top))}
#st[hidden]{display:none}
#st button{font:inherit;color:inherit;background:transparent;border:0;border-radius:0;min-height:0;text-align:left;padding:0;margin:0;box-shadow:none;cursor:pointer;letter-spacing:inherit;text-transform:none}
.stHd{flex:none;display:flex;align-items:center;gap:14px;height:44px;padding:0 24px}
#st #stX{flex:none;width:44px;height:44px;box-sizing:border-box;border:1px solid var(--ik);display:grid;place-items:center}
.stHd h1{margin:0;font:500 13px/1 "IBM Plex Mono",monospace!important;letter-spacing:.22em!important;text-transform:uppercase!important;color:var(--mu)}
#st button.on{background:transparent!important;color:var(--ik)!important;border-color:var(--ln)!important}
.stTabs{flex:none;display:flex;height:36px;box-sizing:border-box;border:1px solid var(--ik);margin:24px 24px 0}
#st .stTab{flex:1;display:grid;place-items:center;text-align:center;font-size:11px;letter-spacing:.08em;text-transform:uppercase;border-left:1px solid var(--ln)}
#st .stTab:first-child{border-left:0}
#st .stTab.on{color:var(--ik);box-shadow:inset 0 0 0 2px var(--ik)}
#stBody{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:16px 24px calc(40px + env(safe-area-inset-bottom));position:relative}
.stVide{color:var(--mu);font-size:14px;line-height:1.5;padding:16px 0;margin:0}.stErr{color:var(--ac);font-size:13px;padding:0 0 12px;margin:0}
.stT+.stT,.stHoles+.stTrou{margin-top:16px}.stGap{height:8px}
.stTh{display:flex;align-items:center;justify-content:space-between;gap:8px;height:28px;box-sizing:border-box;border-top:1px solid var(--ik);border-bottom:1px solid var(--ik);font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--mu)}
#st .stR{display:grid;grid-template-columns:104px minmax(0,1fr) 32px;width:100%;height:44px;box-sizing:border-box;border-bottom:1px solid rgba(43,42,38,.3)}
#st .stR>.l{display:flex;align-items:center;font-size:11px;letter-spacing:.16em;text-transform:uppercase}
#st .stR>.v{display:flex;align-items:center;min-width:0;padding-left:10px;border-left:1px solid var(--ln);font-size:14px;color:var(--ik);white-space:nowrap;overflow:hidden}
#st .stR>.c{display:grid;place-items:center;border-left:1px solid var(--ln);color:var(--ik)}
#st .stR>.c svg{transition:transform .16s}#st .stR>.c.o svg{transform:rotate(90deg)}
#st .stOpt>.v{color:var(--mu)}#st .stOpt.on>.v{color:var(--ik)}#st .stOpt>.l{border:0}
#st .stR:active{background:rgba(43,42,38,.06)}
#st .stPer{grid-template-columns:104px minmax(0,1fr)}
#st .stPer>.v{padding:0}
#st .stPer>.v button{flex:1;height:100%;display:grid;place-items:center;text-align:center;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mu);border-left:1px solid var(--ln)}
#st .stPer>.v button:first-child{border-left:0}
#st .stPer>.v button.on{color:var(--ik);box-shadow:inset 0 0 0 2px var(--ik)}
.stL{display:grid;grid-template-columns:minmax(0,1fr) 88px;height:48px;box-sizing:border-box;border-bottom:1px solid rgba(43,42,38,.3)}
.stL>span{display:flex;align-items:center;font-size:14px}
.stL>b{display:flex;align-items:center;justify-content:flex-end;font-weight:500;font-size:14px;color:var(--ik);border-left:1px solid var(--ln)}
.stT>.stL:nth-last-child(2),#st .stT>.stR:nth-last-child(2){border-bottom-color:var(--ik)}
.stFoot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;font-size:11px;letter-spacing:.16em;text-transform:uppercase}
.stLeg{display:flex;gap:16px}.stLeg>span{display:flex;align-items:center;gap:6px}
.stLeg i.sq{width:5px;height:5px;background:var(--mu)}.stLeg i.ln{width:14px;height:2px;background:var(--ik)}
.stLeg i.dt{width:8px;height:8px;border-radius:50%;background:var(--ik)}.stLeg i.dt.u{background:var(--ac)}
.stSvgW{border-bottom:1px solid var(--ik);padding:12px 0 6px}
.stSvg{display:block;overflow:visible;max-width:100%}
.stSvg text{font:500 11px "IBM Plex Mono",monospace;fill:var(--mu)}.stSvg .n{font-size:14px}.stSvg .v{font-size:14px;fill:var(--ik)}.stSvg .e{fill:#b63b17;letter-spacing:1.76px}.stSvg .k{fill:var(--ik)}.stSvg .x{letter-spacing:1.76px}
.stLab{display:block;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--mu)}.stSec{margin:40px 0 0}
.stCls{display:flex;height:44px;box-sizing:border-box;border:1px solid var(--ik);margin:12px 0 16px}
#st .stCls button{flex:1;min-width:0;display:grid;place-items:center;text-align:center;font-size:13px;color:var(--mu);border-left:1px solid var(--ln)}
#st .stCls button:first-child{border-left:0}#st .stCls button.on{color:var(--ik);box-shadow:inset 0 0 0 2px var(--ik)}
.stHoles{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));border:1px solid var(--ik);margin-top:16px}
#st .stHoles button{height:36px;display:grid;place-items:center;text-align:center;font-size:14px;color:var(--mu);border-left:1px solid var(--ln)}
#st .stHoles button:nth-child(9n+1){border-left:0}#st .stHoles.two button:nth-child(n+10){border-top:1px solid var(--ln)}
#st .stHoles button.on{color:var(--ik);box-shadow:inset 0 0 0 2px var(--ik)}#st .stHoles button.off{opacity:.45}
.stTrou{display:flex;gap:12px;align-items:flex-start}
.stMapW{flex:none;border:1px solid var(--ik);line-height:0;background:#ece4d2}
.stTrouD{flex:1;min-width:0}
.stL2{display:flex;align-items:center;justify-content:space-between;gap:6px;height:36px;box-sizing:border-box;border-bottom:1px solid rgba(43,42,38,.3);font-size:11px;letter-spacing:.12em;text-transform:uppercase}
.stL2 b{font-weight:500;font-size:14px;letter-spacing:0;text-transform:none;color:var(--ik);white-space:nowrap}
.stTrouD .stL2:nth-last-child(2){border-bottom-color:var(--ik)}
.stVoileOn{position:relative;overflow:hidden!important}
.stVoile{filter:blur(5px);pointer-events:none;user-select:none}
.stAbo{position:absolute;left:0;right:0;bottom:0;top:240px;display:flex;flex-direction:column;justify-content:flex-end;padding:0 24px calc(28px + env(safe-area-inset-bottom));background:linear-gradient(to bottom,transparent,var(--pp) 38%)}
.stAbo b{font:500 13px "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:var(--ik)}.stAbo p{color:var(--mu);font-size:14px;margin:8px 0 18px}
#st .stAboB{display:block;width:100%;height:56px;text-align:center;background:var(--ik);color:var(--pp);font-size:13px;letter-spacing:.22em;text-transform:uppercase}
#st .stAbo .stAboM{margin:12px 0 0;text-align:center}
#st.stApercu .stTab{pointer-events:none;opacity:.45}
`;
function monter(){
  if($('st'))return;
  const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s);
  const d=document.createElement('div');d.id='st';d.hidden=true;d.setAttribute('role','dialog');d.setAttribute('aria-label','Statistiques');
  d.innerHTML=`<div class="stHd"><button id="stX" type="button" aria-label="Retour"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><h1>Statistiques</h1></div>
  <nav class="stTabs" role="tablist" aria-label="Onglets">${TABS.map(([k,l])=>`<button type="button" class="stTab" role="tab" data-t="${k}">${l}</button>`).join('')}</nav><div id="stBody"></div>`;
  document.body.appendChild(d);
  $('stX').onclick=()=>{d.hidden=true;};
  d.querySelectorAll('.stTab').forEach(b=>b.onclick=()=>{onglet=b.dataset.t;ptSel=null;pcOuvert=false;dessiner();$('stBody').scrollTop=0;});
}

export async function ouvrir(t){
  if(!ON)return;
  monter();if(t)onglet=t;pcOuvert=false;$('st').hidden=false;dessiner();
  await charger();
}
