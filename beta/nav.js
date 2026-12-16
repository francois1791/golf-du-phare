/* Précédent / suivant du navigateur (et geste de retour sur iPhone) : une vraie pile d'écrans.
   Chaque écran (accueil, menu du parcours, Repérage et son trou, partie, revoir un trou) et chaque
   fenêtre par-dessus (compte, Mes parties, Statistiques, carte de score…) devient une entrée de
   l'historique. Précédent revient à l'écran d'avant, Suivant y retourne.
   L'état est lu dans la page (snap) après chaque changement visible : rien à brancher bouton par
   bouton. Ce qu'on ferme avec son propre bouton compte comme un Précédent, Suivant le rouvre.
   Les entrées gardent ce qu'il faut pour être rejouées même après un rechargement (parcours dans
   l'adresse, état dans history.state). */
(()=>{
const $=id=>document.getElementById(id);
const vis=id=>{const e=$(id);return !!e&&!e.hidden;};
const clk=sel=>{const e=document.querySelector(sel);if(!e||e.hidden)return false;e.click();return true;};
// fenêtres par-dessus l'écran, de la plus haute à la plus basse, avec leur bouton de fermeture
const LAYERS=[
  ['cfm','#cfmNo'],['penDlg','#penX'],['vipSh','#vShX'],['vipA','#vALater'],
  ['mj','#mj [data-x]'],['st','#stX'],['vipM','#vDB','#vMX'],['mp','#mpX'],['acc','#accX'],['sheet','#closeSheet']];
// celles qu'on sait rouvrir quand on revient dessus avec Suivant (les autres sont sautées)
const OPEN={
  acc:()=>clk('.acctBtn.memB')||document.querySelector('.acctBtn')?.click(),
  mp:d=>import('./mesparties.js').then(m=>m.ouvrir(d.m||undefined)),
  st:()=>import('./statistiques.js').then(m=>m.ouvrir()),
  sheet:()=>$('bOpt')?.click(),
  penDlg:()=>$('pen')?.click()};
const KEY='tee.nav';
const key=d=>d?JSON.stringify(d):'';
const main=d=>d?[d.s,d.g,d.r,d.L].join('|'):''; // ce qui doit absolument correspondre
let idx=0,stack=[],busy=0,quiet=0,want=null,busyT=0;
const store=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(stack));}catch(e){}};
try{stack=JSON.parse(sessionStorage.getItem(KEY))||[];}catch(e){stack=[];}
function urlFor(d){
  if(!d)return location.href;
  const q=new URLSearchParams(location.search),here=location.pathname+location.search+location.hash;
  if(d.s==='pick')return q.has('golf')?location.pathname:here; // le reste (lien de connexion…) reste intact
  return d.g&&q.get('golf')!==d.g?location.pathname+'?golf='+encodeURIComponent(d.g):here;}
const replace=d=>{stack[idx]=d;history.replaceState({tee:2,i:idx,d},'',urlFor(d));store();};
const push=d=>{idx++;stack.length=idx;stack[idx]=d;history.pushState({tee:2,i:idx,d},'',urlFor(d));store();};
const reload=()=>window.teeVeil?teeVeil(()=>location.reload()):location.reload(); // en fondu papier
const hold=ms=>{busy=1;clearTimeout(busyT);busyT=setTimeout(()=>{busy=0;quiet=0;},ms);};

/* l'écran affiché, décrit en quelques champs */
function snap(){
  const N=window.TEE_NAV;let d;
  if(vis('pick'))d={s:'pick'};
  else if(N)d=N.snap();
  else if(window.TEE_CID)d={s:'menu',g:window.TEE_CID,r:'',h:0,t:''}; // parcours choisi, en chargement
  else return null;
  for(const [id] of LAYERS)if(vis(id)){d.L=id;if(id==='mp'&&window.TEE_MP)d.m=window.TEE_MP();break;}
  return d;}

/* après chaque changement visible : nouvelle entrée, ou retour si on vient de refermer */
function sync(){
  if(busy)return;
  if(want&&want.s==='pick'&&vis('pick')){const w=want;want=null;apply(w,0);return;} // accueil rechargé : on rouvre sa fenêtre
  const d=snap();if(!d)return;const cur=stack[idx];
  if(cur&&key(cur)===key(d))return;
  if(!cur){replace(d);return;}
  if(idx>0&&key(stack[idx-1])===key(d)){hold(800);quiet=1;history.back();return;} // fermé par son bouton = Précédent
  const ua=navigator.userActivation;
  if(ua&&!ua.isActive){replace(d);return;} // changement venu tout seul (réseau, GPS…) : pas d'entrée
  push(d);}
let syncQ=0;
new MutationObserver(()=>{if(syncQ)return;syncQ=1;queueMicrotask(()=>{syncQ=0;sync();});})
  .observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['hidden','class']});

/* rejouer une entrée (Précédent / Suivant, rechargement) */
function closeLayer(id,sels){
  for(let k=0;k<4&&vis(id);k++){let hit=false;for(const s of sels)if(clk(s)){hit=true;break;}if(!hit)break;}
  if(vis(id))$(id).hidden=true;}
function layers(d){
  for(const [id,...sels] of LAYERS)if(vis(id)&&id!==d.L)closeLayer(id,sels);
  if(!d.L)return;
  if(!vis(d.L)){if(OPEN[d.L])OPEN[d.L](d);}
  else if(d.L==='mp'&&window.TEE_MP&&window.TEE_MP()!==(d.m||'')){if(d.m)OPEN.mp(d);else clk('#mpBack');}}
function apply(d,dir){
  if(!d)return;hold(1500);
  const N=window.TEE_NAV;
  if(d.s==='pick'){if(!vis('pick')){reload();return;}layers(d);settle(d,dir);return;}
  if(vis('pick')){const b=document.querySelector(`#pick [data-g="${d.g}"]`);want=d;if(b)b.click();else reload();return;}
  if(!N){want=d;return;} // l'app se charge : on finira quand elle sera prête
  if(N.cid!==d.g||N.rev()!==(d.r||'')){reload();return;} // autre parcours : il faut ses données
  const run=()=>{try{N.go(d);}catch(e){}layers(d);settle(d,dir);};
  const a=snap();if(dir&&d.s==='menu'&&a&&a.s!=='menu'&&window.teeSoft){hold(1800);teeSoft(run);}else run();} // retour au départ : fondu papier
function settle(d,dir){
  setTimeout(()=>{busy=0;quiet=0;const a=snap();if(!a)return;
    if(main(a)!==main(d)){const j=idx+dir;if(dir&&j>=0&&j<stack.length&&stack[j]){hold(800);history.go(dir);return;}} // impossible à rouvrir : on passe
    replace(a);},450);}

addEventListener('popstate',e=>{
  const st=e.state;
  if(!st||st.tee!==2){if(st&&st.tee===1)history.back();return;} // ancienne garde (version d'avant) : on la saute
  const dir=st.i<idx?-1:1;idx=st.i;stack[idx]=st.d||stack[idx]||null;store();
  if(quiet){quiet=0;busy=0;clearTimeout(busyT);return;}
  apply(st.d,dir);});
// page reprise du cache (retour vers une autre adresse) : on remet l'écran de l'entrée
addEventListener('pageshow',e=>{if(!e.persisted)return;document.body.style.opacity='';
  const st=history.state;if(st&&st.tee===2){idx=st.i;busy=0;quiet=0;apply(st.d,0);}});
// l'app est prête (données du parcours chargées) : on rejoue l'entrée demandée
addEventListener('tee:pret',()=>{const d=want;want=null;busy=0;if(d)apply(d,0);else sync();});

/* au chargement : reprendre sa place dans la pile, ou en commencer une */
{const st=history.state;
 if(st&&st.tee===2&&typeof st.i==='number'){idx=st.i;stack.length=Math.max(stack.length,idx+1);stack[idx]=st.d||null;want=st.d&&(st.d.s!=='pick'||st.d.L)?st.d:null;}
 else{idx=0;stack=[null];history.replaceState({tee:2,i:0,d:null},'');}
 store();}

/* changer de document (autre parcours, revoir une partie) : une entrée de plus, puis rechargement */
window.teeGo=url=>{hold(5000);idx++;stack.length=idx;stack[idx]=null;store();history.pushState({tee:2,i:idx,d:null},'',url);reload();};
// revenir à l'entrée d'avant si c'est bien celle qu'on cherche (ex. retour de « revoir » vers la partie)
// through : les entrées qu'on peut traverser pour y arriver (ex. les trous survolés en Repérage)
window.teeBack=(ok,through)=>{for(let j=idx-1;j>=0;j--){const p=stack[j];if(!p)break;
  if(ok(p)){history.go(j-idx);return true;}if(!through||!through(p))break;}return false;};
})();
