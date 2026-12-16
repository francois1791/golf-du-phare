// Bulles d'aide (style Filet) : une bulle à la fois, la première fois qu'un bouton sert, puis plus jamais.
// Désactivables dans la roue dentée (ligne « Bulles d'aide ») et dans l'Espace membre. Les rallumer fait tout revoir.
(function(){
const KEY='tee.tuto';
let S={off:false,seen:{}};try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o)S={off:!!o.off,seen:o.seen||{},hole1:o.hole1};}catch(e){}
const css=`#tuto{position:fixed;inset:0;z-index:60;pointer-events:none;color:var(--ik);font-family:"IBM Plex Sans Condensed",system-ui,sans-serif}
#tuto .tL{position:absolute;inset:0;width:100%;height:100%;overflow:visible}#tuto .tL line{stroke:var(--ik);stroke-width:1}
#tuto .tR{position:absolute;border:1px solid var(--ac);box-sizing:border-box}
#tuto .tC{position:absolute;width:min(292px,calc(100vw - 32px));background:var(--pp);border:1px solid var(--ik);padding:14px 16px 6px;pointer-events:auto;box-sizing:border-box;animation:tutoIn .32s cubic-bezier(.2,.8,.2,1) both}
#tuto .tT{font:600 16px/1.3 "IBM Plex Sans Condensed",sans-serif}
#tuto .tS{font:500 14px/1.35 "IBM Plex Sans Condensed",sans-serif;color:var(--mu);margin-top:4px}
#tuto .tF{display:flex;justify-content:space-between;align-items:center;margin-top:4px;font:600 11px/1 "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase}
#tuto .tN{color:var(--mu)}#tuto .tA{display:flex;gap:4px;margin-right:-10px}
#tuto .tA button{font:inherit;letter-spacing:inherit;text-transform:inherit;border:0!important;background:none!important;color:var(--ik)!important;min-height:44px;padding:0 10px;cursor:pointer}
#tuto .tA .tP{color:var(--mu)!important}#tuto .tA button[hidden]{display:none}
@keyframes tutoIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){#tuto .tC{animation:none}}
#shAide i{background:var(--ln)!important}#shAide i::after{left:3px!important}
#shAide.aOn i{background:var(--ac)!important}#shAide.aOn i::after{left:21px!important}
#sheet #shAide{margin-top:0;border-top:0!important}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
const $=s=>document.querySelector(s);
const B=document.body;
const vis=e=>{if(!e||e.hidden||e.closest('[hidden]'))return false;const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return false;if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return false;const cs=getComputedStyle(e);return cs.visibility!=='hidden'&&+cs.opacity>0.05;};
const open=s=>{const e=$(s);return !!e&&!e.hidden&&vis(e);};
const holeTxt=()=>($('#gT')?.textContent||'').trim();
const strokes=()=>parseInt($('#sVal')?.textContent||'0',10)||0;

// ancre qui suit le dernier coup posé sur la carte (position fournie par l'app)
const shotA=document.createElement('i');shotA.id='tutoShot';shotA.setAttribute('aria-hidden','true');
shotA.style.cssText='position:fixed;width:26px;height:26px;pointer-events:none;left:-99px;top:-99px';
const placeShot=()=>{const p=window.teeShotXY&&window.teeShotXY();if(!p){shotA.style.left='-99px';return false;}shotA.style.left=(p[0]-13)+'px';shotA.style.top=(p[1]-13)+'px';return p[1]>90&&p[1]<innerHeight-200;};

// Groupes : chaque groupe s'affiche sur un écran, une bulle après l'autre, avec un compteur.
const G=[
 {id:'pick',when:()=>open('#pick'),steps:[
  {id:'pick1',sel:'#pickList .pTile',rect:1,pad:4,t:'Choisissez votre parcours.'},
  {id:'pick2',sel:'#pick .memB i, #pick .memB',pad:6,t:'Votre espace membre.',s:'Facultatif pour jouer seul.'}]},
 {id:'menu',when:()=>B.classList.contains('menu')&&!open('#pick')&&open('#startGrid'),steps:[
  {id:'menu1',sel:'#startGrid',rect:1,t:'Trou de départ : faites glisser.'},
  {id:'menu2',sel:'#teeMenu',t:'Votre couleur de départ.'},
  {id:'menu3',sel:'#explore svg, #explore',pad:6,t:'Repérage : visitez les trous.'}]},
 {id:'jeu',when:()=>B.classList.contains('game'),steps:[
  {id:'jeu1',sel:'#ball',t:'Sur votre balle, touchez ce rond.',s:'Le coup est noté là où vous êtes.'},
  {id:'jeu2',sel:'#ball',t:'Balle dans le trou : gardez le doigt appuyé.',s:'Le cercle se remplit, le trou est fini.'}],
  },
 {id:'coup',when:()=>B.classList.contains('game')&&strokes()>=1,steps:[
  {id:'coup1',sel:'#clubFab',pad:5,t:'Le club de ce coup.',s:'Touchez pour le choisir.',skipIf:()=>!vis($('#clubFab'))},
  {id:'coup2',sel:'#tutoShot',pad:6,t:'Touchez un coup pour le déplacer.',s:'Ou pour changer de club.',ready:placeShot}]},
 {id:'trou2',when:()=>B.classList.contains('game')&&S.hole1&&holeTxt()&&holeTxt()!==S.hole1,steps:[
  {id:'trou1',sel:'#pen',pad:5,t:'Pénalité : hors limites, eau, balle perdue.'},
  {id:'trou2',sel:'#bOpt',pad:4,t:'Carte de score et réglages.'},
  {id:'rep0',sel:'#gRep',pad:5,t:'Repérage : regardez le parcours.',s:'Et mesurez une distance.'}]},
 {id:'mes',when:()=>B.classList.contains('explore')&&!B.classList.contains('mesOn'),steps:[
  {id:'mes1',sel:'#gMes',pad:5,t:'Mesurer une distance.'}]},
 {id:'mes2',when:()=>B.classList.contains('explore')&&B.classList.contains('mesOn'),steps:[
  {id:'mes2',sel:'#mesSeg',rect:1,pad:6,t:'Mesurer depuis vous, un départ, ou entre deux points.'},
  {id:'mes3',sel:'#mesPt',pad:6,t:'Faites glisser le point sur la carte.',s:'Doigt appuyé dessus : arcs tous les 50\u00a0m.'}]},
];
// jamais par-dessus : chargement, feuilles, fenêtres, Déplacer un coup, cascade des clubs, revue de partie
const busy=()=>(open('#load')&&!$('#load').classList.contains('out')&&!open('#pick'))||open('#sheet')||open('#penDlg')||open('#cfm')||open('#acc')||open('#mp')||open('#shotBar')||open('#clubMenu.open')||!!$('#clubFab.open')||B.classList.contains('review')||open('#toast')||document.documentElement.classList.contains('shOpen')||!!document.querySelector('dialog[open]');

let el=null,cur=null,grp=null,stable=0,lastKey='';
function hide(){if(el){el.remove();el=null;}cur=null;grp=null;}
function mark(step){S.seen[step.id]=1;if(step.id==='jeu1'&&!S.hole1)S.hole1=holeTxt();save();}
function skipGroup(g){g.steps.forEach(mark);if(g.done)g.done();}
function target(step){for(const s of step.sel.split(',')){const e=document.querySelector(s.trim());if(e&&vis(e))return e;}return null;}
function nextStep(g){return g.steps.find(st=>!S.seen[st.id]&&!(st.skipIf&&st.skipIf()));}
function render(g,step,tg){
 const steps=g.steps.filter(st=>!(st.skipIf&&st.skipIf()));const n=steps.length,i=steps.indexOf(step)+1;const last=!g.steps.slice(g.steps.indexOf(step)+1).some(st=>!S.seen[st.id]&&!(st.skipIf&&st.skipIf()));
 if(!el){el=document.createElement('div');el.id='tuto';el.setAttribute('role','dialog');el.setAttribute('aria-live','polite');
  el.innerHTML='<svg class="tL" aria-hidden="true"><line/></svg><i class="tR"></i><div class="tC"><div class="tT"></div><div class="tS"></div><div class="tF"><span class="tN"></span><span class="tA"><button class="tP">Passer</button><button class="tX"></button></span></div></div>';
  B.appendChild(el);
  el.querySelector('.tX').onclick=e=>{e.stopPropagation();if(cur){mark(cur);if(grp&&!nextStep(grp)&&grp.done)grp.done();}hide();stable=1;tick();};
  el.querySelector('.tP').onclick=e=>{e.stopPropagation();if(grp)skipGroup(grp);hide();};}
 el.querySelector('.tT').textContent=step.t;const s=el.querySelector('.tS');s.textContent=step.s||'';s.hidden=!step.s;
 el.querySelector('.tN').textContent=n>1?i+' / '+n:'';el.querySelector('.tP').hidden=last;
 el.querySelector('.tX').innerHTML=last?'Compris':'Suivant <span aria-hidden="true">→</span>';
 cur=step;grp=g;place(tg);}
function place(tg){
 if(!el||!cur)return;const r=tg.getBoundingClientRect(),pad=cur.pad??8,W=innerWidth,H=innerHeight;
 const q={l:r.left-pad,t:r.top-pad,w:r.width+2*pad,h:r.height+2*pad};const ring=el.querySelector('.tR');
 Object.assign(ring.style,{left:q.l+'px',top:q.t+'px',width:q.w+'px',height:q.h+'px',borderRadius:cur.rect?'0':Math.min(q.w,q.h)/2+'px'});
 const c=el.querySelector('.tC');const cw=c.offsetWidth,ch=c.offsetHeight,below=(r.top+r.height/2)<H*.5,gap=30;
 const x=Math.min(Math.max(16,r.left+r.width/2-cw/2),W-16-cw);let y=below?q.t+q.h+gap:q.t-gap-ch;y=Math.max(12,Math.min(H-12-ch,y));
 c.style.left=x+'px';c.style.top=y+'px';
 const ax=Math.min(Math.max(r.left+r.width/2,x+18),x+cw-18),ay=below?y:y+ch;const ex=Math.min(Math.max(ax,q.l+q.h/2),q.l+q.w-q.h/2),ey=below?q.t+q.h:q.t;
 const l=el.querySelector('.tL line');l.setAttribute('x1',ax);l.setAttribute('y1',ay);l.setAttribute('x2',ex);l.setAttribute('y2',ey);}
function tick(){
 if(S.off){hide();return;}
 if(busy()){if(el)el.style.visibility='hidden';stable=0;return;}
 const g=G.find(g=>g.when()&&nextStep(g));if(!g){hide();stable=0;return;}
 const step=nextStep(g);const ok=!step.ready||step.ready();const tg=ok&&target(step);
 if(!tg){if(el)el.style.visibility='hidden';stable=0;return;}
 const key=step.id+'|'+Math.round(tg.getBoundingClientRect().top);
 if(cur!==step){stable=key===lastKey?stable+1:0;lastKey=key;if(stable<1)return;} // attend que l'écran soit posé
 render(g,step,tg);el.style.visibility='';}
// toucher le bouton montré fait son action et ferme la bulle
document.addEventListener('pointerdown',e=>{if(!cur||!el)return;if(e.target.closest('#tuto .tC'))return;const tg=target(cur);
 if(cur.id==='coup2'){return;}
 if(tg&&tg.contains(e.target)){mark(cur);if(grp&&!nextStep(grp)&&grp.done)grp.done();hide();}},true);
// coup sélectionné sur la carte = bulle Déplacer comprise
new MutationObserver(()=>{if(cur&&cur.id==='coup2'&&open('#shotBar')){mark(cur);hide();}}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['hidden']});
addEventListener('resize',()=>{if(cur){const tg=target(cur);if(tg)place(tg);}});
setInterval(tick,450);
const loop=()=>{if(cur&&el&&el.style.visibility!=='hidden'){if(cur.ready)cur.ready();const tg=target(cur);if(tg)place(tg);}requestAnimationFrame(loop);};requestAnimationFrame(loop);
B.appendChild(shotA);

// Interrupteurs « Bulles d'aide » : feuille de réglages en partie et Espace membre
function setOff(off){S.off=off;if(!off){S.seen={};delete S.hole1;}save();sync();if(off)hide();}
function sync(){const a=$('#shAide');if(a){a.classList.toggle('aOn',!S.off);a.setAttribute('aria-pressed',String(!S.off));}
 const m=$('#accTuto em');if(m)m.textContent=S.off?'Désactivées':'Activées';}
function addRows(){
 const d=$('#shDark');if(d&&!$('#shAide')){const a=document.createElement('button');a.className='shRow';a.id='shAide';a.type='button';a.innerHTML="Bulles d'aide<i></i>";a.onclick=()=>setOff(!S.off);d.after(a);sync();}
 const v=document.querySelector('#acc .accLines');if(v&&!$('#accTuto')){const a=document.createElement('button');a.className='accLine';a.id='accTuto';a.type='button';
  a.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-4 3.5V16H4z"/><path d="M12 8.2v.1M12 10.6v3"/></svg><span>Bulles d\'aide</span><em></em>';
  a.onclick=()=>setOff(!S.off);const ref=v.querySelector('a.accLine');v.insertBefore(a,ref||null);sync();}}
new MutationObserver(addRows).observe(B,{childList:true,subtree:true});addRows();
window.teeTuto={reset:()=>setOff(false),off:()=>setOff(true),state:()=>JSON.parse(JSON.stringify(S))};
})();
