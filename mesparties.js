// Tee Line : « Mes parties » (joueur connecté).
// Liste : une carte par partie, une barre par trou (orange = sous le par).
// Partie ouverte : le journal des clubs, trou par trou ; toucher un trou le rejoue sur la carte.
import {ON,client} from './compte.js';
import {profilLocal,dessinClub,court} from './clubs.js';
import {PARCOURS,nomParcours} from './parcours.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TEEN={white:'blancs',yellow:'jaunes',blue:'bleus',red:'rouges',orange:'orange'};
let games=[],coupsDe={},vue='liste',cur=null,charge=false,erreur='';

const moi=()=>profilLocal()?.id||null;
function enAttente(){try{const o=JSON.parse(localStorage.getItem('tee.envoi.v1'))||{};return Object.values(o).filter(e=>e.owner===moi());}catch(e){return [];}}
const quand=d=>new Date(d).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
const ecart=x=>x===0?'par':(x>0?'+':'')+x;
const ordre=g=>{const n=(PARCOURS[g.parcours]?.par||[]).length||18,s=g.trou_debut||1;return Array.from({length:n},(_,i)=>(s-1+i)%n+1);};
// trous finis : [trou, coups, par]
function finis(g){const par=PARCOURS[g.parcours]?.par||[],sc=g.scores||[];return ordre(g).filter(n=>sc[n-1]!=null).map(n=>[n,sc[n-1],par[n-1]||0]);}
function bilan(g){const f=finis(g);return {coups:f.reduce((a,x)=>a+x[1],0),par:f.reduce((a,x)=>a+x[2],0),n:f.length};}

async function charger(){
  charge=true;erreur='';dessiner();
  let rows=[];
  try{const c=await client();const r=await c.from('parties').select('id,parcours,depart,trou_debut,debut,fin,total,trous,scores').order('debut',{ascending:false}).limit(40);
    if(r.error)throw r.error;rows=r.data||[];}
  catch(e){erreur='Pas de réseau : seules les parties gardées dans ce téléphone sont affichées.';}
  // les parties pas encore envoyées sont plus récentes que celles du serveur
  const att=enAttente(),ids=new Set(att.map(e=>e.p.id));
  games=[...att.map(e=>({...e.p,attente:true})),...rows.filter(g=>!ids.has(g.id))].sort((a,b)=>String(b.debut).localeCompare(String(a.debut)));
  for(const e of att)coupsDe[e.p.id]=e.c;
  charge=false;dessiner();
}
async function coups(id){
  if(coupsDe[id])return coupsDe[id];
  const c=await client();const r=await c.from('coups').select('trou,numero,genre,lat,lon,club,metres').eq('partie',id).order('trou').order('numero');
  if(r.error)throw r.error;return coupsDe[id]=r.data||[];
}

function barres(g){const f=finis(g);if(!f.length)return '';
  return `<div class="mpBars" aria-hidden="true">${f.map(([,s,p])=>{const x=s-p;return `<i class="${x<0?'u':x===0?'p':''}" style="height:${x<0?7:x===0?11:Math.min(30,11+x*7)}px"></i>`;}).join('')}</div>`;}
function carte(g){const b=bilan(g),n=g.trous??b.n;
  return `<button class="mpCard" data-id="${esc(g.id)}"><span class="mpL1"><b>${esc(nomParcours(g.parcours))}</b><small>${quand(g.debut)}</small></span>
  <span class="mpL2"><em>${b.n?b.coups:(g.total??0)}</em>${b.n?`<span class="mpDv${b.coups<b.par?' u':''}">${ecart(b.coups-b.par)}</span>`:''}<small>${n} trou${n>1?'s':''}${g.fin?'':' · en cours'}${g.attente?' · en attente d\'envoi':''}</small></span>
  ${barres(g)}</button>`;}

// symbole du score : rond birdie, double rond eagle, carré bogey, double carré au-delà
const symb=(s,p,fini)=>{if(!fini)return `<span class="mpS">${s||'·'}</span>`;const x=s-p;return `<span class="mpS ${x<=-2?'e':x===-1?'b':x===1?'o':x>=2?'d':''}">${s}</span>`;};
function pastille(c){
  const m=c.metres!=null?`${c.metres}`:'';
  if(c.genre==='penalite')return `<span class="mpC"><span class="mpP pen">+1</span><small>pén.</small></span>`;
  if(c.genre==='drop')return `<span class="mpC"><span class="mpP drop">D</span><small>drop</small></span>`;
  if(c.genre==='perdu')return `<span class="mpC"><span class="mpP lost">✕</span><small>${m||'perdue'}</small></span>`;
  if(c.club)return `<span class="mpC"><span class="mpP">${dessinClub(c.club)}<b>${esc(court(c.club))}</b></span><small>${m}</small></span>`;
  return `<span class="mpC"><span class="mpP nu"><i></i></span><small>${m}</small></span>`;}
function detail(g){
  const cs=coupsDe[g.id];const par=PARCOURS[g.parcours]?.par||[],b=bilan(g);
  let rows='';
  if(!cs)rows='<p class="mpVide">Chargement des coups…</p>';
  else{const parTrou={};for(const c of cs)(parTrou[c.trou]=parTrou[c.trou]||[]).push(c);
    rows=ordre(g).filter(n=>parTrou[n]).map(n=>{const l=parTrou[n].sort((a,b)=>a.numero-b.numero),fini=l.some(c=>c.genre==='trou'),s=l.filter(c=>c.genre!=='drop').length;
      return `<button class="mpRow" data-trou="${n}" aria-label="Revoir le trou ${n} sur la carte"><b class="mpN">${n}</b>${symb(s,par[n-1],fini)}<span class="mpChain">${l.map(pastille).join('<span class="mpAr">›</span>')}</span><span class="mpGo">›</span></button>`;}).join('')
      ||'<p class="mpVide">Aucun coup enregistré dans cette partie.</p>';}
  return `<div class="mpSum"><em>${b.n?b.coups:(g.total??0)}</em>${b.n?`<span class="mpDv${b.coups<b.par?' u':''}">${ecart(b.coups-b.par)}</span>`:''}<small>${b.n} trou${b.n>1?'s':''} fini${b.n>1?'s':''}${g.depart&&TEEN[g.depart]?` · départs ${TEEN[g.depart]}`:''}${g.fin?'':' · en cours'}</small></div>
  <p class="mpHint">Touchez un trou pour le revoir sur la carte, coup par coup.</p>
  <div class="mpRows">${rows}</div>
  <p class="mpLeg"><span class="mpS b">3</span> birdie <span class="mpS e">2</span> eagle <span class="mpS o">5</span> bogey <span class="mpS d">6</span> double et +</p>`;}

function dessiner(){
  const el=$('mpBody'),t=$('mpT'),st=$('mpSub'),bk=$('mpBack');if(!el)return;
  if(vue==='partie'&&cur){t.textContent=nomParcours(cur.parcours);st.textContent=quand(cur.debut);bk.hidden=false;el.innerHTML=detail(cur);
    el.querySelectorAll('.mpRow').forEach(r=>r.onclick=()=>revoir(cur,+r.dataset.trou));return;}
  t.textContent='Mes parties';st.textContent=games.length?`${games.length} partie${games.length>1?'s':''}`:'';bk.hidden=true;
  el.innerHTML=(erreur?`<p class="mpErr">${esc(erreur)}</p>`:'')
    +(games.length?'<button id="mpStats" class="mpCard mpStats"><span class="mpL1"><b>Statistiques</b><small>›</small></span><small style="display:block;color:var(--mu);font-size:12.5px;margin-top:3px">Fairways, greens, putts, distances par club, évolution</small></button>':'')
    +(games.map(carte).join('')||(charge?'<p class="mpVide">Chargement…</p>':'<p class="mpVide">Aucune partie pour l\'instant. Jouez connecté : chaque coup est gardé, même sans réseau, et la partie apparaît ici.</p>'));
  el.querySelectorAll('.mpCard[data-id]').forEach(c=>c.onclick=()=>ouvrirPartie(c.dataset.id));
  const st=$('mpStats');if(st)st.onclick=()=>import('./statistiques.js').then(m=>m.ouvrir());
}
async function ouvrirPartie(id){
  cur=games.find(g=>g.id===id);if(!cur)return;vue='partie';dessiner();$('mpBody').scrollTop=0;
  try{await coups(id);}catch(e){erreur='';$('mpBody').innerHTML='<p class="mpErr">Impossible de lire les coups (pas de réseau ?).</p>';return;}
  if(vue==='partie'&&cur?.id===id)dessiner();
}
function revoir(g,trou){
  try{localStorage.setItem('tee.revoir',JSON.stringify({id:g.id,parcours:g.parcours,depart:g.depart,trou_debut:g.trou_debut,debut:g.debut,coups:coupsDe[g.id]||[]}));}catch(e){return;}
  document.body.style.opacity=.6;
  location.replace(`${location.pathname}?golf=${encodeURIComponent(g.parcours)}&revoir=${encodeURIComponent(g.id)}&trou=${trou}`);
}
export async function ouvrir(id){
  if(!ON)return;
  $('mp').hidden=false;vue='liste';cur=null;dessiner();
  await charger();
  if(id&&games.some(g=>g.id===id))await ouvrirPartie(id);
}
$('mpX').onclick=()=>{$('mp').hidden=true;};
$('mpBack').onclick=()=>{vue='liste';cur=null;dessiner();};
addEventListener('tee:envoi',()=>{if(!$('mp').hidden&&vue==='liste')charger();});
// retour de la carte (« revoir ») : la partie se rouvre
{const q=new URLSearchParams(location.search).get('mp');
 if(q){history.replaceState(null,'',location.pathname);ouvrir(q);}}
