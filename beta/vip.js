// Version beta : les données restent à la racine du site. À retirer à la bascule.
const RACINE='../';
// Tee Line : VIP contributeur (chantier 6).
// Un VIP contributeur (nommé par le master) mesure au GPS le drapeau du jour ou un départ et envoie un
// « relevé ». Le master valide ou refuse avec un mot ; ses propres relevés s'appliquent tout de suite.
// Les relevés validés deviennent des « surcharges » lues par l'app par-dessus les fichiers data*.json,
// pour tous les joueurs, même sans compte. Un drapeau validé reste en place jusqu'au prochain relevé.
import {ON,client} from './compte.js';
import {profilLocal} from './clubs.js';
import {SUPABASE_URL,SUPABASE_KEY} from './config.js';
import {nomParcours} from './parcours.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TEEC={white:'#ffffff',yellow:'#ffd43b',blue:'#2f7df0',red:'#ef3e32',orange:'#ff8c1a',black:'#2b2a26'};
const TEEN={white:'blanc',yellow:'jaune',blue:'bleu',red:'rouge',orange:'orange',black:'noir'};
const FICHIER={phare:'data.json',ilbarritz:'data-ilbarritz.json',chiberta:'data-chiberta.json',imperatrice:'data-imperatrice.json'};
const DUREE=window.__teeVipDuree||20000, MAXP=8, ALERTE=5;
const fr=(v,d=1)=>Number(v).toFixed(d).replace('.',',');
const quoi=r=>r.genre==='drapeau'?'Drapeau du jour':'Départ '+(TEEN[r.couleur]||r.couleur);
const quand=d=>{const t=new Date(d),m=(Date.now()-t)/60000;if(m<1)return "à l'instant";if(m<60)return `il y a ${Math.round(m)} min`;if(m<1440&&new Date().getDate()===t.getDate())return `il y a ${Math.round(m/60)} h`;if(m<2880)return 'hier';return t.toLocaleDateString('fr-FR',{day:'numeric',month:'short'});};
export const estVip=p=>!!p&&(!!p.vip||p.type==='master');
const estMaster=p=>!!p&&p.type==='master';

/* ---------- surcharges : emplacements validés, lus par tout le monde ---------- */
const SK=g=>'tee.surch.'+g;
const lireCache=g=>{try{return JSON.parse(localStorage.getItem(SK(g)))||[];}catch(e){return [];}};
async function lireServeur(g){
  if(window.__teeMock){const r=await window.__teeMock.from('surcharges').select('*').eq('parcours',g);if(r.error)throw r.error;return r.data||[];}
  if(!SUPABASE_URL||!SUPABASE_KEY)return null;
  const r=await fetch(`${SUPABASE_URL}/rest/v1/surcharges?parcours=eq.${encodeURIComponent(g)}&select=trou,genre,couleur,lat,lon,maj`,{headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY}});
  if(!r.ok)throw new Error('surcharges '+r.status);return r.json();}
const loc=(D,lon,lat)=>[(lon-D.proj.lon0)*D.proj.mx,-(lat-D.proj.lat0)*D.proj.my];
const ll=(D,x,z)=>[+(D.proj.lon0+x/D.proj.mx).toFixed(7),+(D.proj.lat0-z/D.proj.my).toFixed(7)];
// chaque départ est rattaché au trou le plus proche (même règle que la carte)
function rattacher(D){for(const t of D.tees){if(t.h)continue;let b=null,bd=60;for(const h of D.holes){const d=Math.hypot(h.p[0][0]-t.p[0],h.p[0][1]-t.p[1]);if(d<bd){bd=d;b=h.n;}}t.h=b;}}
function appliquer(D,rows){rattacher(D);
  for(const s of rows){const h=D.holes.find(h=>h.n===s.trou);if(!h)continue;const p=loc(D,s.lon,s.lat);
    if(s.genre==='drapeau')h.p[h.p.length-1]=p;
    else{const t=D.tees.find(t=>t.h===s.trou&&t.c===s.couleur);if(t)t.p=p;else D.tees.push({c:s.couleur,p,h:s.trou});}}}
export function pointActuel(D,n,genre,c){const h=D.holes.find(h=>h.n===n);if(!h)return null;
  if(genre==='drapeau')return h.p[h.p.length-1];rattacher(D);const t=D.tees.find(t=>t.h===n&&t.c===c);return t?t.p:h.p[0];}
// au chargement : ce qu'on sait déjà (hors ligne compris), avant de construire la carte
export function surcharger(D,g){appliquer(D,lireCache(g));}
// puis le serveur, sans bloquer : si quelque chose a changé, la carte se met à jour
export async function rafraichirSurcharges(D,g,quandChange){
  try{const rows=await lireServeur(g);if(!rows)return;const k=r=>`${r.trou}|${r.genre}|${r.couleur}|${r.lat}|${r.lon}`;
    const old=lireCache(g).map(k).sort().join(),neu=rows.map(k).sort().join();
    try{localStorage.setItem(SK(g),JSON.stringify(rows));}catch(e){}
    if(old!==neu){appliquer(D,rows);quandChange&&quandChange();}}catch(e){console.warn(e);}}
function cacheUn(g,r){const rows=lireCache(g).filter(s=>!(s.trou===r.trou&&s.genre===r.genre&&s.couleur===r.couleur));rows.push({trou:r.trou,genre:r.genre,couleur:r.couleur,lat:r.lat,lon:r.lon,maj:new Date().toISOString()});try{localStorage.setItem(SK(g),JSON.stringify(rows));}catch(e){}}

/* ---------- petits dessins ---------- */
export const geo=(s=22,c='currentColor',w=2)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path d="M12 2.5 22 20.5H2z" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/><circle cx="12" cy="14.2" r="2.6" fill="${c}"/></svg>`;
const IC={x:'<path d="M18 6 6 18M6 6l12 12"/>',ok:'<path d="M20 6 9 17l-5-5"/>',chev:'<path d="m9 6 6 6-6 6"/>',back:'<path d="m15 6-6 6 6 6"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',inbox:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/>'};
const ic=(n,s=18,w=2.4)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const PALC={course:'#d3dcae',fairway:'#bfd48c',green:'#93bf63',tee:'#a9c97a',bunker:'#f3ead0',water:'#9cc3d3',grove:'#c3cfa4',wood:'#c3cfa4',scrub:'#c9d3a6'};
const ORDRE=['course','grove','wood','scrub','fairway','water','tee','green','bunker'];
const datas={};
export async function donnees(g){if(datas[g])return datas[g];const r=await fetch(RACINE+FICHIER[g]);return datas[g]=await r.json();}
export function memoriser(g,D){datas[g]=D;}
// carte 2D d'un petit coin du parcours : le trou pointe vers le haut ; marqueurs en coordonnées locales
function carte(cv,D,n,pts,{marge=26,min=50}={}){
  const W=cv.clientWidth||cv.width,Hh=cv.clientHeight||cv.height,dpr=Math.min(devicePixelRatio||1,3);cv.width=W*dpr;cv.height=Hh*dpr;
  const q=cv.getContext('2d');q.setTransform(dpr,0,0,dpr,0,0);q.fillStyle='#ece4d2';q.fillRect(0,0,W,Hh);if(!D)return;
  const h=D.holes.find(h=>h.n===n);const a=h.p[0],b=h.p[h.p.length-1],ang=Math.atan2(b[0]-a[0],-(b[1]-a[1])),c=Math.cos(-ang),s=Math.sin(-ang);
  const ps=pts.filter(p=>p&&p.p);const cx=ps.reduce((t,p)=>t+p.p[0],0)/ps.length,cz=ps.reduce((t,p)=>t+p.p[1],0)/ps.length;
  const R=([x,z])=>[(x-cx)*c-(z-cz)*s,(x-cx)*s+(z-cz)*c];
  let ext=min/2;for(const p of ps){const [u,v]=R(p.p);ext=Math.max(ext,Math.abs(u)*Hh/W,Math.abs(v));}
  const k=(Hh/2-marge)/ext,S=([x,z])=>{const [u,v]=R([x,z]);return [W/2+u*k,Hh/2+v*k];};
  const lim=ext*Math.max(W/Hh,1)*1.6+40;
  for(const kk of ORDRE)for(const ar of D.areas){if(ar.k!==kk)continue;const p0=ar.p;
    if(!p0.some(([x,z])=>Math.abs(x-cx)<lim*2&&Math.abs(z-cz)<lim*2))continue;
    q.beginPath();p0.forEach((p,i)=>{const [X,Y]=S(p);i?q.lineTo(X,Y):q.moveTo(X,Y);});q.closePath();q.fillStyle=PALC[kk]||'#d3dcae';q.fill();
    if(kk==='green'||kk==='bunker'||kk==='water'){q.strokeStyle='#2b2a26';q.lineWidth=1;q.stroke();}}
  q.setLineDash([3,4]);q.strokeStyle='rgba(43,42,38,.5)';q.lineWidth=1.2;q.beginPath();h.p.forEach((p,i)=>{const [X,Y]=S(p);i?q.lineTo(X,Y):q.moveTo(X,Y);});q.stroke();q.setLineDash([]);
  const fleche=(A,B)=>{const [x1,y1]=S(A),[x2,y2]=S(B),L=Math.hypot(x2-x1,y2-y1);if(L<14)return;const ux=(x2-x1)/L,uy=(y2-y1)/L;
    q.strokeStyle='#e4572e';q.lineWidth=2.4;q.setLineDash([5,4]);q.beginPath();q.moveTo(x1+ux*6,y1+uy*6);q.lineTo(x2-ux*9,y2-uy*9);q.stroke();q.setLineDash([]);
    q.fillStyle='#e4572e';q.beginPath();q.moveTo(x2-ux*4,y2-uy*4);q.lineTo(x2-ux*13-uy*5,y2-uy*13+ux*5);q.lineTo(x2-ux*13+uy*5,y2-uy*13-ux*5);q.fill();};
  const anc=pts.find(p=>p.t==='ancien'),neu=pts.find(p=>p.t==='nouveau');if(anc&&neu)fleche(anc.p,neu.p);
  for(const p of pts){if(!p||!p.p)continue;const [X,Y]=S(p.p);
    if(p.t==='fix'){q.fillStyle='rgba(61,127,196,.5)';q.beginPath();q.arc(X,Y,2.6,0,7);q.fill();continue;}
    if(p.t==='moi'){if(p.acc){q.fillStyle='rgba(80,150,200,.15)';q.strokeStyle='rgba(60,120,170,.55)';q.lineWidth=1.2;q.beginPath();q.arc(X,Y,Math.max(8,p.acc*k),0,7);q.fill();q.stroke();}
      q.fillStyle='#3d7fc4';q.strokeStyle='#fff';q.lineWidth=3;q.beginPath();q.arc(X,Y,7,0,7);q.fill();q.stroke();q.strokeStyle='#2b2a26';q.lineWidth=1.2;q.beginPath();q.arc(X,Y,8.6,0,7);q.stroke();continue;}
    const old=p.t==='ancien';q.globalAlpha=old?.8:1;
    if(p.genre==='drapeau'){q.strokeStyle='#2b2a26';q.lineWidth=2.2;if(old)q.setLineDash([3,3]);q.beginPath();q.moveTo(X,Y);q.lineTo(X,Y-30);q.stroke();q.setLineDash([]);
      q.fillStyle=old?'#ece4d2':'#e4572e';q.beginPath();q.moveTo(X+1,Y-30);q.lineTo(X+15,Y-24.5);q.lineTo(X+1,Y-19);q.closePath();q.fill();if(old){q.lineWidth=1;q.setLineDash([2,2]);q.stroke();q.setLineDash([]);}
      q.fillStyle='#2b2a26';q.beginPath();q.arc(X,Y,2.2,0,7);q.fill();}
    else{q.fillStyle=TEEC[p.c]||'#fff';q.strokeStyle='#2b2a26';q.lineWidth=2;if(old)q.setLineDash([3,2.5]);q.beginPath();q.arc(X,Y,old?8:9.5,0,7);q.fill();q.stroke();q.setLineDash([]);}
    q.globalAlpha=1;
    if(p.lab){q.font='600 11.5px "IBM Plex Mono",monospace';const w=q.measureText(p.lab).width+14;const lx=Math.min(Math.max(X-w/2,4),W-w-4),ly=Y+(p.genre==='drapeau'&&!old?-50:old?12:-36);
      q.fillStyle=old?'rgba(236,228,210,.92)':'#2b2a26';q.beginPath();q.roundRect(lx,ly,w,19,9.5);q.fill();if(old){q.strokeStyle='#6b665a';q.lineWidth=1;q.setLineDash([3,2]);q.stroke();q.setLineDash([]);}
      q.fillStyle=old?'#6b665a':'#ece4d2';q.textBaseline='middle';q.fillText(p.lab,lx+7,ly+10);}}}

/* ---------- styles (tout le module) ---------- */
const css=`
#vipFab{position:fixed;right:10px;top:calc(113px + env(safe-area-inset-top));z-index:8;width:46px;height:46px;min-height:46px;padding:0;border-radius:50%!important;background:var(--pp);border:1.5px solid var(--ac);color:var(--ac);display:none;place-items:center;box-shadow:0 2px 6px rgba(43,42,38,.2);transition:transform .35s cubic-bezier(.3,1.6,.5,1)}
body.game.vipr #vipFab{display:grid}body.game.clubs.vipr #vipFab{top:calc(165px + env(safe-area-inset-top))}body.review #vipFab{display:none!important}
#vipFab.open{background:var(--ik);color:var(--pp);transform:rotate(-20deg)}#vipFab:active{transform:scale(.9)}
#vipFab i,.vipBadge{position:absolute;top:-6px;right:-8px;min-width:22px;height:22px;border-radius:11px;background:var(--ac);color:#fff;font:600 12px/19px "IBM Plex Mono",monospace;font-style:normal;text-align:center;padding:0 5px;border:2px solid var(--pp)}
#vipFab i{background:var(--ik)}
#vipVeil{position:fixed;inset:0;z-index:7;background:rgba(43,42,38,.18);opacity:0;pointer-events:none;transition:opacity .3s}#vipVeil.on{opacity:1;pointer-events:auto}
#vipCasc .c{position:fixed;z-index:8;display:flex;flex-direction:row-reverse;align-items:center;gap:8px;background:none;border:0;padding:0;min-height:48px;opacity:0;transform:translateY(-20px) scale(.4);transform-origin:right center;transition:transform .45s cubic-bezier(.3,1.5,.5,1),opacity .2s}
#vipCasc .c.on{opacity:1;transform:none}
#vipCasc .c span{width:48px;height:48px;border-radius:50%;background:var(--pp);border:1.5px solid var(--ik);display:grid;place-items:center;box-shadow:0 2px 6px rgba(43,42,38,.2)}
#vipCasc .c em{background:var(--ik);color:var(--pp);font:600 12px "IBM Plex Mono",monospace;font-style:normal;letter-spacing:.06em;text-transform:uppercase;padding:4px 8px;white-space:nowrap}
#vipCasc .c i{display:block;width:22px;height:22px;border-radius:50%;border:2px solid #2b2a26}
#vipToast{position:fixed;left:12px;right:70px;top:calc(110px + env(safe-area-inset-top));z-index:9;background:var(--ik);color:var(--pp);padding:12px 14px;display:flex;gap:12px;align-items:center;border:0;text-align:left;font:15px/1.3 "IBM Plex Sans Condensed",sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25)}
#vipToast[hidden]{display:none}#vipToast small{display:block;opacity:.7;font-size:12px}
#vipSh,.vSheet{position:fixed;left:0;right:0;bottom:0;z-index:30;background:var(--pp);color:var(--ik);border-top:1.5px solid var(--ik);box-shadow:0 -8px 30px rgba(43,42,38,.22);padding:8px 16px calc(16px + env(safe-area-inset-bottom));max-height:92vh;overflow-y:auto;font-family:"IBM Plex Sans Condensed",sans-serif}
#vipSh[hidden],#vipM[hidden],#vipA[hidden]{display:none}
.vGrab{width:40px;height:4px;border-radius:2px;background:var(--mu);opacity:.5;margin:0 auto 8px}
.vHd{display:flex;align-items:center;gap:8px;margin-bottom:10px}.vHd b{font:600 20px "IBM Plex Mono",monospace;flex:1}
.vHd button,.vX{min-width:44px;min-height:44px;border:0;background:none;color:var(--ik);display:grid;place-items:center;padding:0}
.vRow.vDone{opacity:.55}
.vSeg{display:flex;border:1.5px solid var(--ik)}.vSeg button{flex:1;min-height:42px;border:0;background:none;color:var(--ik);font:600 12.5px "IBM Plex Mono",monospace;letter-spacing:.06em;text-transform:uppercase;padding:0 4px}
.vSeg button.on{background:var(--ik);color:var(--pp)}.vSeg button i{display:inline-block;width:11px;height:11px;border:1.2px solid #2b2a26;margin-right:5px;vertical-align:-1px}
.vMap{display:block;width:100%;height:170px;border:1.5px solid var(--ik);margin-top:12px;background:#ece4d2}
.vMes{display:flex;gap:16px;align-items:center;margin-top:12px}
.vLab{font:600 10.5px "IBM Plex Sans Condensed",sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--mu)}
.vBig{font:600 26px "IBM Plex Mono",monospace}.vBars{display:flex;gap:3px;margin-top:4px;align-items:center}.vBars span{width:20px;height:6px;background:rgba(43,42,38,.15)}.vBars span.on{background:#3f7d3a}.vBars span.bad{background:var(--ac)}
.vNote{font-size:13px;color:var(--mu);line-height:1.35}
.vNums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:12px;border-top:1.5px solid var(--ik);border-bottom:1.5px solid var(--ik)}
.vNums div{padding:9px 0 9px 10px;border-left:1px solid rgba(43,42,38,.2)}.vNums div:first-child{padding-left:0;border-left:0}.vNums b{font:600 21px "IBM Plex Mono",monospace;display:block;white-space:nowrap}.vNums b.a{color:var(--ac)}
.vIn{width:100%;border:1.5px solid var(--ik);background:transparent;color:var(--ik);min-height:46px;padding:10px 12px;font:16px "IBM Plex Sans Condensed",sans-serif;margin-top:12px;border-radius:0}
textarea.vIn{min-height:84px;resize:vertical}
.vBtns{display:flex;gap:10px;margin-top:12px}.vBtns button{min-height:52px}
.vB{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;background:var(--ik);color:var(--pp);border:1.5px solid var(--ik);font:600 14px "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase;padding:0 14px;flex:1;white-space:nowrap}
.vB.o{background:transparent;color:var(--ik);flex:none}.vB{border-radius:0!important}.vB:hover{background:var(--ik)}.vB.o:hover{background:transparent}.vB.a:hover{background:var(--ac)}.vB.ok:hover{background:#3f7d3a}.vRow:hover,.vHd button:hover,.vTop button:hover,.vTabs button:hover,.vSeg button:not(.on):hover,.vChips button:not(.on):hover{background:none}.vSw:hover{background:#c9c1ae}.vSw.on:hover{background:var(--ac)}#vipFab:hover{background:var(--ac)}#vipFab.open:hover{background:var(--ik)}#vipCasc .c:hover{background:none}.vB.a{background:var(--ac);border-color:var(--ac);color:#fff}.vB.ok{background:#3f7d3a;border-color:#3f7d3a;color:#fff}.vB:disabled{opacity:.4}
.vMsg{margin-top:10px;font-size:14px;color:var(--ac)}.vMsg.ok{color:#3f7d3a}
#vipM,#vipA{position:fixed;inset:0;z-index:46;background:var(--pp);color:var(--ik);overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:"IBM Plex Sans Condensed",sans-serif;padding-bottom:calc(30px + env(safe-area-inset-bottom))}
.vTop{min-height:52px;padding-top:env(safe-area-inset-top);display:flex;align-items:center;gap:8px;padding-right:12px;background:var(--ik);color:var(--pp);position:sticky;top:0;z-index:3}
.vTop button{min-width:44px;min-height:44px;border:0;background:none;color:inherit;display:grid;place-items:center}.vTop b{font:600 21px "IBM Plex Mono",monospace;flex:1}
.vTop.p{background:var(--pp);color:var(--ik);border-bottom:1.5px solid var(--ik)}
.vTagM{font:600 11px "IBM Plex Mono",monospace;letter-spacing:.1em;background:#ffc83d;color:#2b2a26;padding:3px 7px}
.vTabs{display:flex;border-bottom:1.5px solid var(--ik);position:sticky;top:calc(52px + env(safe-area-inset-top));background:var(--pp);z-index:2}
.vTabs button{flex:1;min-height:46px;border:0;background:none;color:var(--mu);font:600 12.5px "IBM Plex Mono",monospace;letter-spacing:.06em;text-transform:uppercase}
.vTabs button.on{color:var(--ik);box-shadow:inset 0 -4px 0 var(--ac)}.vTabs em{font-style:normal;background:var(--ac);color:#fff;padding:1px 5px;margin-left:4px;font-size:11px}
.vPad{padding:12px 16px}
.vRow{display:flex;gap:12px;padding:12px 0;border-bottom:1px solid rgba(43,42,38,.2);align-items:center;width:100%;background:none;border-left:0;border-right:0;border-top:0;color:var(--ik);text-align:left;font:inherit}
.vRet{align-items:flex-start}.vRet p{margin:6px 0 0;font:16px/1.4 'IBM Plex Sans Condensed',sans-serif;white-space:pre-wrap;overflow-wrap:anywhere}.vNew{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--ac);vertical-align:2px;margin-left:4px}
.vRow canvas{flex:none;width:112px;height:84px;border:1.2px solid var(--ik)}
.vRow b{font:600 16px "IBM Plex Sans Condensed",sans-serif;display:block}.vRow small{font-size:12.5px;color:var(--mu);display:block}
.vSq{display:inline-block;width:11px;height:11px;border:1.2px solid #2b2a26;margin-right:5px;vertical-align:-1px}
.vTag{font:600 10.5px "IBM Plex Mono",monospace;letter-spacing:.06em;text-transform:uppercase;border:1.2px solid var(--ik);padding:2px 6px;white-space:nowrap;display:inline-block}
.vTag.m{border-color:var(--mu);color:var(--mu)}.vTag.a{background:var(--ac);border-color:var(--ac);color:#fff}.vTag.ok{background:#3f7d3a;border-color:#3f7d3a;color:#fff}
.vTags{display:flex;gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap}
.vAv{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;color:#fff;font:600 15px "IBM Plex Mono",monospace;border:2px solid var(--pp);box-shadow:0 0 0 1.2px var(--ik)}
.vSw{flex:none;width:50px;height:30px;border-radius:15px;background:#c9c1ae;position:relative;border:0;padding:0}.vSw::after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3);transition:left .2s}
.vSw.on{background:var(--ac)}.vSw.on::after{left:23px}
.vCard{border:1.5px solid var(--ik);padding:12px;margin-bottom:10px}.vStats{display:flex;gap:16px;margin-top:10px;align-items:flex-end}.vStats b{font:600 20px "IBM Plex Mono",monospace;display:block}
.vChips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.vChips button{border:1.5px solid var(--ik);background:none;color:var(--ik);min-height:38px;padding:0 10px;font:600 14px "IBM Plex Sans Condensed",sans-serif}.vChips button.on{background:var(--ik);color:var(--pp)}
.vDet{position:relative}.vDet canvas{display:block;width:100%;height:min(46vh,380px);border-bottom:1.5px solid var(--ik)}
.vCdB{display:flex;gap:6px;flex:none}.vCdB .vB{min-height:40px;padding:0 10px;font-size:11.5px;letter-spacing:.08em;flex:none}
.vEmpty{padding:30px 10px;text-align:center;color:var(--mu)}
.vBand{display:flex;gap:12px;align-items:center;border:2px solid var(--ac);background:rgba(228,87,46,.07);padding:12px 14px;margin:0 0 12px;width:100%;color:var(--ik);text-align:left;font:inherit}
.vBand b{font:600 16px "IBM Plex Sans Condensed",sans-serif;display:block}.vBand small{font-size:13px;color:var(--mu)}.vBand em{font:600 12px "IBM Plex Mono",monospace;font-style:normal;letter-spacing:.1em;background:var(--ac);color:#fff;padding:9px 12px;margin-left:auto}
.vBand.d{border-color:var(--ik);background:var(--ik);color:var(--pp)}.vBand.d small{color:#d8d0bd}
#vipA{background:#2b2a26;color:#ece4d2;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px}
#vipA h2{font:600 34px/1.15 "IBM Plex Mono",monospace;margin:8px 0 0}#vipA p{font-size:16px;line-height:1.45;color:#d8d0bd;max-width:320px;margin:18px auto 0}
#vipA .vB{max-width:340px;width:100%;margin-top:34px;flex:none}#vipA .vLater{background:none;border:0;color:#b3ab98;font:600 13px "IBM Plex Mono",monospace;letter-spacing:.1em;min-height:44px;margin-top:8px}
#vipA svg.bg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
@media (prefers-reduced-motion:reduce){#vipCasc .c,#vipFab,#vipVeil{transition:none!important}}
`;
let stylee=false;function style(){if(stylee)return;stylee=true;const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);}
function el(id,tag='div',parent=document.body){let e=$(id);if(!e){e=document.createElement(tag);e.id=id;parent.appendChild(e);}return e;}
const errFr=e=>{const m=((e&&(e.code||''))+' '+(e&&e.message||'')).toLowerCase();
  if(/réservé aux vip|42501/.test(m))return "Votre compte n'est pas (ou plus) VIP contributeur.";
  if(/précision/.test(m))return "Précision trop faible : refaites la mesure à découvert.";
  if(/trop de relevés|53400/.test(m))return "Vous avez déjà 30 relevés en attente de réponse.";
  if(/déjà traité|p0002/.test(m))return "Cette demande a déjà été traitée.";
  if(/réservé au master/.test(m))return "Réservé au master.";
  return "Ça n'a pas marché. Vérifiez la connexion internet et réessayez.";};

/* ---------- sur le parcours : rond orange, cascade, mesure ---------- */
let H=null;            // réglé par la carte : {golf, D, tees, curHole(), pos(), applique()}
let cascOuv=false;
export function brancher(h){H=h;style();memoriser(h.golf,h.D);
  const f=el('vipFab','button');f.setAttribute('aria-label','Relevé : proposer un drapeau ou un départ');f.innerHTML=geo(24,'#fff');
  el('vipVeil');el('vipCasc');
  f.onclick=()=>cascOuv?fermerCasc():ouvrirCasc();$('vipVeil').onclick=fermerCasc;
  const maj=()=>{document.body.classList.toggle('vipr',ON&&estVip(profilLocal()));badge();};
  addEventListener('tee:compte',maj);addEventListener('tee:mode',()=>{fermerCasc();maj();});maj();
  setInterval(surveiller,window.__teeVipPoll||60000);surveiller();}
function ouvrirCasc(){if(!H)return;cascOuv=true;$('vipVeil').classList.add('on');$('vipFab').classList.add('open');$('vipFab').innerHTML='<span style="font:600 22px/1 IBM Plex Mono,monospace">×</span>';
  const r=$('vipFab').getBoundingClientRect(),right=innerWidth-r.right-1;
  const it=[['drapeau','',`<svg width="18" height="28" viewBox="0 0 20 34" aria-hidden="true"><path d="M2 34V2" stroke="#2b2a26" stroke-width="2.4"/><path d="M3 2l14 5.5L3 13z" fill="#e4572e"/></svg>`,'Drapeau du jour'],
    ...H.tees.map(c=>['depart',c,`<i style="background:${TEEC[c]}"></i>`,'Départ '+TEEN[c]])];
  $('vipCasc').innerHTML=it.map(([g,c,s,l],i)=>`<button class="c" data-g="${g}" data-c="${c}" style="right:${right}px;top:${r.bottom+8+i*56}px;transition-delay:${(i*.04).toFixed(2)}s"><span>${s}</span><em>${l}</em></button>`).join('');
  requestAnimationFrame(()=>requestAnimationFrame(()=>$('vipCasc').querySelectorAll('.c').forEach(b=>b.classList.add('on'))));
  $('vipCasc').querySelectorAll('.c').forEach(b=>b.onclick=()=>{fermerCasc();mesure(b.dataset.g,b.dataset.c);});}
function fermerCasc(){if(!cascOuv)return;cascOuv=false;$('vipVeil').classList.remove('on');const f=$('vipFab');f.classList.remove('open');f.innerHTML=geo(24,'#fff');badge();
  $('vipCasc').querySelectorAll('.c').forEach(b=>{b.style.transitionDelay='0s';b.classList.remove('on');});setTimeout(()=>{if(!cascOuv)$('vipCasc').innerHTML='';},300);}

// mesure GPS moyennée
let M=null;
function mesure(genre,c){const n=H.curHole();M={genre,c:c||H.tees[0],n,fixes:[],etat:'pret',t0:0,res:null,msg:'',ok:false};dessin();}
function moyenne(fx){let sw=0,x=0,z=0;for(const f of fx){const w=1/Math.max(f.acc,1)**2;sw+=w;x+=f.p[0]*w;z+=f.p[1]*w;}x/=sw;z/=sw;
  const rms=Math.sqrt(fx.reduce((t,f)=>t+(f.p[0]-x)**2+(f.p[1]-z)**2,0)/fx.length);const acc=[...fx.map(f=>f.acc)].sort((a,b)=>a-b),med=acc[acc.length>>1];
  return {p:[x,z],prec:Math.round(Math.max(rms,med/2,0.5)*10)/10,nb:fx.length};}
let watch=null,tick=null;
function stopGps(){if(watch!=null){navigator.geolocation.clearWatch(watch);watch=null;}clearInterval(tick);tick=null;}
const demoOk=()=>!!window.__teeMock||/^(localhost|127\.|$)/.test(location.hostname)||location.protocol==='file:';
function lancer(){M.fixes=[];M.etat='mesure';M.t0=Date.now();M.msg='';M.res=null;M.demo=false;
  const D=H.D;
  const ajout=(lon,lat,acc)=>{M.fixes.push({p:loc(D,lon,lat),acc:acc||10});};
  if(navigator.geolocation)watch=navigator.geolocation.watchPosition(p=>{if(p.coords.accuracy<=30)ajout(p.coords.longitude,p.coords.latitude,p.coords.accuracy);},()=>{M.gpsKo=true;},{enableHighAccuracy:true,maximumAge:0,timeout:30000});
  else M.gpsKo=true;
  tick=setInterval(()=>{const t=Date.now()-M.t0;
    // GPS refusé (navigateur de test seulement) : positions simulées autour du joueur
    if((M.gpsKo||(t>4000&&!M.fixes.length))&&demoOk()){M.demo=true;const a0=pointActuel(D,M.n,M.genre,M.c);const base=M.demoBase||(M.demoBase=[a0[0]+5,a0[1]-4]);const g=()=>(Math.random()-.5)*5;M.fixes.push({p:[base[0]+g(),base[1]+g()],acc:4+Math.random()*2});}
    if(t>=DUREE)finir();else majMesure();},500);
  dessin();}
function finir(){stopGps();if(M.fixes.length<3){M.etat='pret';M.msg=M.gpsKo?"GPS indisponible : autorisez la localisation pour Tee Line, puis réessayez.":"Pas assez de positions GPS. Mettez-vous à découvert et réessayez.";dessin();return;}
  M.res=moyenne(M.fixes);M.etat='fin';if(M.res.prec>MAXP)M.msg=`Précision trop faible (±${fr(M.res.prec)} m) : il faut ±${MAXP} m au plus. Refaites la mesure à découvert, téléphone immobile.`;dessin();}
function majMesure(){const t=Math.min(1,(Date.now()-M.t0)/DUREE);const r=$('vRing');if(r)r.style.strokeDasharray=`${t*302} 400`;
  const s=$('vRingT');if(s)s.textContent=Math.ceil((DUREE-(Date.now()-M.t0))/1000)+' s';
  const st=$('vStop');if(st)st.disabled=Date.now()-M.t0<10000||M.fixes.length<3;
  if(M.fixes.length>=2){const m=moyenne(M.fixes);const p=$('vPrec');if(p)p.textContent=`±${fr(m.prec)} m`;const b=$('vBars');if(b)b.innerHTML=bars(m.prec);const nb=$('vNb');if(nb)nb.textContent=M.fixes.length;}
  dessinCarte();}
const bars=p=>{const n=p<=2?5:p<=3.5?4:p<=5?3:p<=8?2:1;return [1,2,3,4,5].map(i=>`<span class="${i<=n?(n<=2?'bad':'on'):''}"></span>`).join('')+`<span style="width:auto;background:none;margin-left:6px" class="vNote">${n>=5?'excellente':n>=4?'bonne':n>=3?'moyenne':n>=2?'faible':'trop faible'}</span>`;};
function dessinCarte(){const cv=$('vMapC');if(!cv)return;const D=H.D,anc=pointActuel(D,M.n,M.genre,M.c),pos=H.pos();
  const pts=[{t:'ancien',p:anc,genre:M.genre,c:M.c,lab:'actuel'}];
  if(M.etat==='mesure')M.fixes.forEach(f=>pts.push({t:'fix',p:f.p}));
  if(M.res)pts.push({t:'nouveau',p:M.res.p,genre:M.genre,c:M.c,lab:'nouveau'});else if(pos&&Math.hypot(pos.x-anc[0],pos.z-anc[1])<150)pts.push({t:'moi',p:[pos.x,pos.z],acc:pos.acc});
  carte(cv,D,M.n,pts,{min:M.genre==='drapeau'?45:60});}
function longueur(D,n,tee){const h=D.holes.find(h=>h.n===n);const L=[tee,...h.p.slice(1)];let s=0;for(let i=1;i<L.length;i++)s+=Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]);return Math.round(s);}
function dessin(){style();const sh=el('vipSh');sh.hidden=false;const D=H.D,p=profilLocal(),master=estMaster(p);
  const seg=`<div class="vSeg"><button data-g="drapeau" class="${M.genre==='drapeau'?'on':''}">Drapeau du jour</button><button data-g="depart" class="${M.genre==='depart'?'on':''}">Départ</button></div>
    ${M.genre==='depart'?`<div class="vSeg" style="margin-top:8px">${H.tees.map(c=>`<button data-c="${c}" class="${c===M.c?'on':''}"><i style="background:${TEEC[c]}"></i>${TEEN[c]}</button>`).join('')}</div>`:''}`;
  const titre=M.genre==='drapeau'?`Drapeau · Trou ${M.n}`:`Départ ${TEEN[M.c]} · Trou ${M.n}`;
  let h=`<div class="vGrab"></div><div class="vHd">${geo(22,'var(--ac)')}<b>${titre}</b><button id="vShX" aria-label="Fermer">${ic('x',20)}</button></div>`;
  const msg=M.msg?`<p class="vMsg${M.ok?' ok':''}">${esc(M.msg)}</p>`:'';
  if(M.etat==='envoye'){
    h+=`<canvas id="vMapC" class="vMap"></canvas><p style="margin-top:14px;font:600 18px 'IBM Plex Mono',monospace">${master?'Appliqué pour tous ✓':'Envoyé à François ✓'}</p>
      <p class="vNote" style="margin-top:4px">${master?'La carte de tous les joueurs utilise maintenant ce nouvel emplacement.':'Vous serez prévenu de sa réponse dans « Mes relevés ». Rien ne change sur la carte avant sa validation.'}</p>
      <div class="vBtns"><button class="vB" id="vFin">Retour à la partie</button></div>`;
  }else if(M.etat==='fin'&&M.res){const anc=pointActuel(D,M.n,M.genre,M.c),d=Math.hypot(M.res.p[0]-anc[0],M.res.p[1]-anc[1]),bad=M.res.prec>MAXP;
    h+=`<canvas id="vMapC" class="vMap"></canvas><div class="vNums"><div><span class="vLab">Déplacement</span><b class="a">${Math.round(d)} m</b></div>
      <div><span class="vLab">${M.genre==='depart'?'Trou devient':'Positions'}</span><b>${M.genre==='depart'?longueur(D,M.n,M.res.p)+' m':M.res.nb}</b></div>
      <div><span class="vLab">Précision</span><b class="${M.res.prec>ALERTE?'a':''}">±${fr(M.res.prec)} m</b></div></div>
      ${bad?'':`<input id="vNoteIn" class="vIn" maxlength="200" placeholder="${master?'Note (facultatif)':'Note pour François (facultatif)'}" value="${esc(M.note||'')}">`}
      ${msg}<div class="vBtns"><button class="vB o" id="vRe">Refaire</button>${bad?'':`<button class="vB a" id="vSend">${master?'Appliquer':'Envoyer'}</button>`}</div>`;
  }else{const run=M.etat==='mesure';
    h+=seg+`<canvas id="vMapC" class="vMap"></canvas>
      <div class="vMes"><svg width="112" height="112" viewBox="0 0 112 112" style="flex:none" aria-hidden="true"><circle cx="56" cy="56" r="48" fill="none" stroke="rgba(43,42,38,.15)" stroke-width="8"/><circle id="vRing" cx="56" cy="56" r="48" fill="none" stroke="#e4572e" stroke-width="8" stroke-dasharray="0 400" transform="rotate(-90 56 56)"/>
        <text id="vRingT" x="56" y="58" text-anchor="middle" font-family="IBM Plex Mono" font-weight="600" font-size="24" fill="currentColor">${DUREE/1000} s</text><text x="56" y="76" text-anchor="middle" font-family="IBM Plex Sans Condensed" font-weight="600" font-size="10" letter-spacing="1.2" fill="#6b665a">MESURE</text></svg>
        <div style="flex:1"><span class="vLab">Précision GPS</span><div class="vBig" id="vPrec">${run?'…':'–'}</div><div class="vBars" id="vBars">${run?'':'<span></span>'.repeat(5)+'<span style="width:auto;background:none;margin-left:6px" class="vNote">en attente</span>'}</div>
        <p class="vNote" style="margin-top:6px">${M.genre==='drapeau'?'Téléphone contre le mât, immobile.':'Au centre des repères de départ, immobile.'} <span id="vNb">${run?M.fixes.length:''}</span>${run?' positions':''}</p></div></div>
      ${msg}<div class="vBtns">${run?`<button class="vB o" id="vAnn">Annuler</button><button class="vB" id="vStop" disabled>Terminer</button>`:`<button class="vB o" id="vAnn">Annuler</button><button class="vB a" id="vGo">Lancer la mesure</button>`}</div>
      ${M.demo?'<p class="vNote" style="margin-top:8px">Mode démo : positions simulées (GPS indisponible).</p>':''}`;}
  sh.innerHTML=h;dessinCarte();
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
  sh.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{if(M.etat==='mesure')return;M.genre=b.dataset.g;M.msg='';dessin();});
  sh.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{if(M.etat==='mesure')return;M.c=b.dataset.c;M.msg='';dessin();});
  on('vShX',fermerSh);on('vAnn',fermerSh);on('vFin',fermerSh);on('vGo',lancer);on('vStop',finir);on('vRe',()=>{M.etat='pret';M.res=null;M.msg='';dessin();});
  on('vSend',envoyer);}
function fermerSh(){stopGps();const sh=$('vipSh');if(sh)sh.hidden=true;M=null;}
async function envoyer(){const b=$('vSend');if(!b||!M.res)return;b.disabled=true;M.note=($('vNoteIn')?.value||'').trim();
  const D=H.D,anc=pointActuel(D,M.n,M.genre,M.c),[lon,lat]=ll(D,...M.res.p),[alon,alat]=ll(D,...anc);
  try{const c=await client();const {data,error}=await c.rpc('proposer_releve',{p_parcours:H.golf,p_trou:M.n,p_genre:M.genre,p_couleur:M.genre==='drapeau'?'':M.c,p_lat:lat,p_lon:lon,p_ancien_lat:alat,p_ancien_lon:alon,p_precision:M.res.prec,p_duree:Math.round((Date.now()-M.t0)/1000),p_nb:M.res.nb,p_note:M.note});
    if(error)throw error;
    if(data&&data.statut==='valide'){const r={trou:M.n,genre:M.genre,couleur:M.genre==='drapeau'?'':M.c,lat,lon};cacheUn(H.golf,r);appliquer(D,[r]);H.applique();}
    M.etat='envoye';M.msg='';dessin();}
  catch(e){M.msg=errFr(e);M.ok=false;dessin();}}

/* ---------- prévenu : pastille, bandeau en partie (master) ---------- */
let nbAtt=0,vuMax=0;
async function compterAttente(){if(!ON||!estMaster(profilLocal()))return null;try{const c=await client();const {data}=await c.from('releves').select('id,trou,genre,couleur,precision_m,cree_le,profils(pseudo)').eq('statut','attente').order('cree_le',{ascending:false}).limit(100);return data||[];}catch(e){return null;}}
async function surveiller(){const l=await compterAttente();if(!l)return;nbAtt=l.length;badge();
  const top=l[0];const id=top?+top.id:0;
  if(top&&vuMax&&id>vuMax&&document.body.classList.contains('game')){const t=el('vipToast','button');t.hidden=false;
    t.innerHTML=`${geo(22,'var(--ac)')}<span><b>${esc(top.profils?.pseudo||'Un contributeur')}</b> propose ${top.genre==='drapeau'?'le drapeau':'le départ '+TEEN[top.couleur]} du trou ${top.trou}<small>±${fr(top.precision_m)} m · touchez pour valider</small></span>`;
    t.onclick=()=>{t.hidden=true;ouvrirMaster();};setTimeout(()=>{t.hidden=true;},9000);}
  vuMax=Math.max(vuMax,id)||-1;}
function badge(){const f=$('vipFab');if(!f||cascOuv)return;const i=f.querySelector('i');if(nbAtt&&estMaster(profilLocal())){if(i)i.textContent=nbAtt;else f.insertAdjacentHTML('beforeend',`<i>${nbAtt}</i>`);}else if(i)i.remove();}

/* ---------- accueil : bandeau master (à valider) ou contributeur (réponses) ---------- */
export async function bandeau(box){if(!box)return;style();const p=profilLocal();box.innerHTML='';if(!ON||!p)return;
  try{if(estMaster(p)){const l=await compterAttente();if(!l||!l.length)return;const t=l[0];
      box.innerHTML=`<button class="vBand">${ic('inbox',24,2)}<span><b>${l.length} relevé${l.length>1?'s':''} à valider</b><small>${esc(t.profils?.pseudo||'')} · ${esc(quoi(t).toLowerCase())} du trou ${t.trou} · ${quand(t.cree_le)}</small></span><em>Voir</em></button>`;
      box.firstChild.onclick=()=>ouvrirMaster();}
    else if(p.vip){const c=await client();const {data}=await c.from('releves').select('id,trou,genre,couleur,statut,vu_le').eq('auteur',p.id).order('cree_le',{ascending:false}).limit(50);
      const n=(data||[]).filter(r=>r.statut!=='attente'&&!r.vu_le);if(!n.length)return;const v=n.filter(r=>r.statut==='valide').length,rf=n.length-v;
      box.innerHTML=`<button class="vBand d">${geo(24,'#e4572e')}<span><b>${[v?`${v} relevé${v>1?'s':''} validé${v>1?'s':''}`:'',rf?`${rf} refusé${rf>1?'s':''}`:''].filter(Boolean).join(', ')}</b><small>Réponse de François à vos relevés</small></span><em>Voir</em></button>`;
      box.firstChild.onclick=()=>ouvrirMesReleves();}}catch(e){}}

/* ---------- annonce au joueur nommé VIP (une seule fois) ---------- */
export function annonce(){const p=profilLocal();if(!p||!p.vip||document.body.classList.contains('game'))return;
  let vu=null;try{vu=localStorage.getItem('tee.vip.annonce');}catch(e){}if(vu===p.id)return;style();
  const a=el('vipA');a.hidden=false;
  a.innerHTML=`<svg class="bg" viewBox="0 0 393 852" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[30,70,115,165,220,280,345,415].map(r=>`<ellipse cx="196" cy="330" rx="${r*1.2}" ry="${r*.85}" transform="rotate(-14 196 330)" fill="none" stroke="rgba(236,228,210,.12)" stroke-width="1.3"/>`).join('')}</svg>
   <div style="position:relative">${geo(110,'#e4572e',1.4)}<p class="vLab" style="color:#b3ab98;margin-top:22px">Nouveau statut</p><h2>VIP<br>contributeur</h2>
   <p>François vous a confié le parcours. Proposez les départs et les drapeaux du jour avec le rond orange en partie : il valide, et tous les joueurs en profitent.</p>
   <button class="vB a" id="vACarte">Voir ma nouvelle carte</button><br><button class="vLater" id="vALater">PLUS TARD</button></div>`;
  const fin=()=>{try{localStorage.setItem('tee.vip.annonce',p.id);}catch(e){}a.hidden=true;};
  $('vALater').onclick=fin;$('vACarte').onclick=()=>{fin();document.querySelector('.acctBtn')?.click();};}
addEventListener('tee:compte',()=>setTimeout(annonce,300));
for(const ev of ['tee:compte','tee:vip'])addEventListener(ev,()=>{const b=$('pickVip'),pk=$('pick');if(b&&pk&&!pk.hidden)bandeau(b);});
addEventListener('tee:mode',e=>{if(e.detail!=='game')setTimeout(annonce,300);});

/* ---------- espace master : demandes, contributeurs, comptes ---------- */
let MS={tab:'dem',vue:'att',list:[],det:null,ref:null,comptes:[],retours:[],nbRet:0,cand:[],nbCand:0,q:'',msg:'',busy:false,conf:null};
const AVC=['#3d7fc4','#8a5cc2','#d9a521','#2f8f6b','#e0456b','#c96b2b','#5b6b7a'];
const av=(nom,s=36,seed='')=>{const k=[...(seed||nom||'?')].reduce((a,c)=>a+c.charCodeAt(0),0);return `<span class="vAv" style="width:${s}px;height:${s}px;font-size:${Math.round(s*.42)}px;background:${AVC[k%AVC.length]}">${esc((nom||'?')[0].toUpperCase())}</span>`;};
export async function ouvrirMaster(o={}){style();const m=el('vipM');m.hidden=false;if(o.retours)MS.tab='ret';if(o.joueurs){MS.tab='cpt';MS.q='';}if(o.nbRet!=null)MS.nbRet=o.nbRet;if(o.nbCand!=null)MS.nbCand=o.nbCand;MS.det=null;MS.ref=null;MS.msg='';MS.conf=null;await charger();}
async function charger(){MS.busy=true;dm();const c=await client();
  try{if(MS.tab==='dem'){const {data,error}=await c.from('releves').select('*,profils(pseudo)').order('cree_le',{ascending:false}).limit(200);if(error)throw error;MS.list=data||[];nbAtt=MS.list.filter(r=>r.statut==='attente').length;badge();}
    else if(MS.tab==='ret'){const {data,error}=await c.from('retours').select('id,texte,contexte,cree_le,lu_le,profils(pseudo)').order('cree_le',{ascending:false}).limit(200);if(error)throw error;MS.retours=data||[];
      const nl=MS.retours.filter(r=>!r.lu_le);MS.nbRet=0;if(nl.length){await c.from('retours').update({lu_le:new Date().toISOString()}).in('id',nl.map(r=>r.id));nl.forEach(r=>r.neuf=true);}}
    else{const {data,error}=await c.rpc('comptes_master',{p_q:MS.tab==='cpt'?MS.q:''});if(error)throw error;MS.comptes=data||[];
      try{const r=await c.from('candidatures').select('auteur,cree_le,profils(pseudo,cree_le)').eq('statut','attente').order('cree_le',{ascending:false}).limit(50);if(!r.error){MS.cand=r.data||[];MS.nbCand=MS.cand.length;}}catch(e){}}}
  catch(e){MS.msg=errFr(e);}MS.busy=false;dm();}
function dm(){const m=$('vipM');if(!m||m.hidden)return;const att=MS.list.filter(r=>r.statut==='attente');
  if(MS.det){return detail();}
  let h=`<div class="vTop"><button id="vMX" aria-label="Fermer">${ic('back',22)}</button><b>Espace master</b></div>
  <div class="vTabs">${[['dem','Demandes',att.length],['ret','Retours',MS.nbRet],['cpt','Joueurs',MS.nbCand]].map(([k,l,n])=>`<button data-t="${k}" class="${MS.tab===k?'on':''}">${l}${n?`<em>${n}</em>`:''}</button>`).join('')}</div><div class="vPad">`;
  if(MS.msg)h+=`<p class="vMsg">${esc(MS.msg)}</p>`;
  if(MS.tab==='dem'){const tr=MS.list.filter(r=>r.statut!=='attente');
    const rowR=r=>    `<button class="vRow${r.statut!=='attente'?' vDone':''}" data-r="${r.id}"><canvas data-c="${r.id}"></canvas><span style="flex:1;min-width:0"><b>${r.genre==='depart'?`<i class="vSq" style="background:${TEEC[r.couleur]}"></i>`:''}${esc(quoi(r))} · Trou ${r.trou}</b>
      <small>${esc(r.profils?.pseudo||'?')} · ${esc(nomParcours(r.parcours))} · ${quand(r.cree_le)}</small>
      <span class="vTags"><span class="vTag">${r.ancien_lat!=null?Math.round(dist(r))+' m':'nouveau'}</span><span class="vTag ${r.precision_m>ALERTE?'a':'m'}">±${fr(r.precision_m)} m</span>${r.statut==='valide'?'<span class="vTag ok">Validé</span>':r.statut==='refuse'?'<span class="vTag m">Refusé</span>':''}</span></span>${ic('chev',18)}</button>`;
    h+=att.length?att.map(rowR).join(''):`<p class="vEmpty">${MS.busy?'Chargement…':'Aucune demande en attente.'}</p>`;
    if(tr.length)h+=`<p class="vLab" style="margin-top:18px">Traitées</p>`+tr.map(rowR).join('');
}
  else if(MS.tab==='ret'){h+=MS.retours.map(r=>`<div class="vRow vRet"><span style="flex:1;min-width:0"><b>${esc(r.profils?.pseudo||'Un joueur')}${r.neuf?' <i class="vNew"></i>':''}</b><small>${quand(r.cree_le)}${r.contexte?' · '+esc(r.contexte):''}</small><p>${esc(r.texte)}</p></span></div>`).join('')||`<p class="vEmpty">${MS.busy?'Chargement…':'Aucun retour pour l’instant.'}</p>`;}
  else{h+=`<label style="display:flex;align-items:center;gap:10px;border:1.5px solid var(--ik);padding:0 12px;min-height:46px">${ic('search',18,2.2)}<input id="vQ" type="search" placeholder="Rechercher un pseudo" value="${esc(MS.q)}" style="flex:1;border:0;background:none;color:var(--ik);font:16px 'IBM Plex Sans Condensed';min-height:44px;outline:none"></label>`;
    // candidatures « Devenir contributeur » : en tête (et pas répétées plus bas), accepter = statut VIP
    const cd=MS.q?[]:MS.cand,enC=new Set(cd.map(x=>x.auteur));
    const vip=MS.comptes.filter(x=>x.contributeur),aut=MS.comptes.filter(x=>!x.contributeur&&!enC.has(x.id));
    if(cd.length)h+=`<p class="vLab" style="margin-top:14px">Candidatures</p>`+cd.map(x=>{const k=MS.comptes.find(y=>y.id===x.auteur),dp=x.profils?.cree_le?new Date(x.profils.cree_le).toLocaleDateString('fr-FR',{month:'short',year:'numeric'}):'';
      return `<div class="vRow vCand">${av(x.profils?.pseudo,36,x.auteur)}<span style="flex:1;min-width:0"><b>${esc(x.profils?.pseudo||'Sans pseudo')}</b><small>${[dp?'Membre depuis '+esc(dp):'',k?k.parties+' partie'+(k.parties>1?'s':''):'',quand(x.cree_le)].filter(Boolean).join(' · ')}</small></span>
      <span class="vCdB"><button class="vB o" data-cno="${esc(x.auteur)}">Refuser</button><button class="vB" data-cok="${esc(x.auteur)}">Accepter</button></span></div>`;}).join('');
    const row=x=>`<div class="vRow">${av(x.pseudo,36,x.id)}<span style="flex:1;min-width:0"><b>${esc(x.pseudo||'Sans pseudo')}</b><small>${x.contributeur?'VIP · '+x.valides+' validé'+(x.valides>1?'s':'')+(x.refuses?' · '+x.refuses+' refusé'+(x.refuses>1?'s':''):'')+(x.prec_moy!=null?' · ±'+fr(x.prec_moy)+' m':''):(({gratuit:'Gratuit',abonne:'Abonné',pro:'Pro',master:'Master'})[x.type_compte]||x.type_compte)+' · '+x.parties+' partie'+(x.parties>1?'s':'')}</small></span>
      ${x.type_compte==='master'?'':`<button class="vSw${x.contributeur?' on':''}" data-sw="${x.id}" role="switch" aria-checked="${x.contributeur}" aria-label="VIP contributeur : ${esc(x.pseudo||'')}"></button>`}</div>`;
    h+=(vip.length?`<p class="vLab" style="margin-top:14px">VIP contributeurs</p>`+vip.map(row).join(''):'')+`<p class="vLab" style="margin-top:14px">${MS.q?'Résultats':'Tous les comptes'}</p>`+(aut.map(row).join('')||`<p class="vEmpty">${MS.busy?'Chargement…':'Aucun compte trouvé.'}</p>`);}
  h+='</div>';
  if(MS.conf){const x=MS.comptes.find(y=>y.id===MS.conf.id);const on=MS.conf.on;
    h+=`<div style="position:fixed;inset:0;background:rgba(43,42,38,.35);z-index:4" id="vCfV"></div><div class="vSheet" style="z-index:5"><div class="vGrab"></div>
      <div style="text-align:center;padding:8px 4px 0">${geo(40,'var(--ac)')}<p style="font:600 20px 'IBM Plex Mono',monospace;margin-top:8px">${on?'Nommer':'Retirer'} VIP contributeur</p>
      <p class="vNote" style="margin-top:6px">${on?`<b>${esc(x?.pseudo||'')}</b> pourra proposer des départs et des drapeaux du jour. Rien ne change sur la carte tant que vous n’avez pas validé.`:`<b>${esc(x?.pseudo||'')}</b> ne pourra plus proposer de relevés. Ses relevés déjà validés restent sur la carte.`}</p></div>
      <div class="vBtns"><button class="vB o" id="vCfNo">Annuler</button><button class="vB a" id="vCfOk">${on?'Délivrer le statut':'Retirer le statut'}</button></div></div>`;}
  m.innerHTML=h;m.scrollTop=MS.keep||0;MS.keep=0;
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
  on('vMX',()=>{m.hidden=true;dispatchEvent(new CustomEvent('tee:vip'));});
  m.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{MS.tab=b.dataset.t;MS.msg='';charger();});
  m.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{MS.vue=b.dataset.v;dm();});
  m.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{MS.det=MS.list.find(r=>String(r.id)===b.dataset.r);MS.msg='';MS.keep=0;detail();});
  m.querySelectorAll('[data-off]').forEach(b=>b.onclick=()=>{MS.conf={id:b.dataset.off,on:false};dm();});
  m.querySelectorAll('[data-sw]').forEach(b=>b.onclick=()=>{MS.conf={id:b.dataset.sw,on:!b.classList.contains('on')};MS.keep=m.scrollTop;dm();});
  m.querySelectorAll('[data-cok],[data-cno]').forEach(b=>b.onclick=async()=>{const ok=!!b.dataset.cok,id=b.dataset.cok||b.dataset.cno;
    b.parentElement.querySelectorAll('button').forEach(x=>x.disabled=true);MS.keep=m.scrollTop;
    try{const c=await client();const {error}=await c.rpc('decider_candidature',{p_joueur:id,p_ok:ok});if(error)throw error;await charger();}catch(e){MS.msg=errFr(e);dm();}});
  on('vToCpt',()=>{MS.tab='cpt';charger();});on('vCfV',()=>{MS.conf=null;dm();});on('vCfNo',()=>{MS.conf=null;dm();});
  on('vCfOk',async()=>{const {id,on:v}=MS.conf;$('vCfOk').disabled=true;try{const c=await client();const {error}=await c.rpc('donner_statut',{p_joueur:id,p_vip:v});if(error)throw error;MS.conf=null;await charger();}catch(e){MS.conf=null;MS.msg=errFr(e);dm();}});
  const q=$('vQ');if(q){let t;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{MS.q=q.value.trim();charger().then(()=>{const n=$('vQ');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length);}});},350);};}
  // vignettes : la carte du parcours est chargée à la demande
  m.querySelectorAll('canvas[data-c]').forEach(cv=>{const r=MS.list.find(x=>String(x.id)===cv.dataset.c);vignette(cv,r,{min:34,marge:10});});}
const dist=r=>{const D=datas[r.parcours]||{proj:{mx:80759,my:110574}};return Math.hypot((r.lon-r.ancien_lon)*D.proj.mx,(r.lat-r.ancien_lat)*D.proj.my);};
async function vignette(cv,r,o){if(!r)return;let D=null;try{D=await donnees(r.parcours);}catch(e){}if(!D)return carte(cv,null);
  const neu=loc(D,r.lon,r.lat),anc=r.ancien_lat!=null?loc(D,r.ancien_lon,r.ancien_lat):null;
  carte(cv,D,r.trou,[anc&&{t:'ancien',p:anc,genre:r.genre,c:r.couleur,lab:o.lab?'actuel':''},{t:'nouveau',p:neu,genre:r.genre,c:r.couleur,lab:o.lab?(r.statut==='attente'?'proposé':'relevé'):''}].filter(Boolean),o);}
function detail(){const m=$('vipM'),r=MS.det,att=MS.list.filter(x=>x.statut==='attente'),i=att.indexOf(r);
  const st=MS.list.filter(x=>x.auteur===r.auteur),v=st.filter(x=>x.statut==='valide').length,rf=st.filter(x=>x.statut==='refuse').length;
  let h=`<div class="vTop p"><button id="vDB" aria-label="Retour">${ic('back',22)}</button><b>${esc(r.genre==='drapeau'?'Drapeau':'Départ '+TEEN[r.couleur])} · Trou ${r.trou}</b><small class="vLab">${r.statut==='attente'?`${i+1} sur ${att.length}`:esc(nomParcours(r.parcours))}</small></div>
  <div class="vDet"><canvas id="vDC"></canvas></div><div class="vPad">
  <div style="display:flex;gap:10px;align-items:center">${av(r.profils?.pseudo,36,r.auteur)}<span style="flex:1"><b style="font:600 17px 'IBM Plex Sans Condensed'">${esc(r.profils?.pseudo||'?')}</b> <span class="vTag a">VIP</span><br><small class="vNote">${v} relevé${v>1?'s':''} validé${v>1?'s':''} · ${rf?rf+' refusé'+(rf>1?'s':''):'aucun refus'} · ${quand(r.cree_le)}</small></span></div>
  <div class="vNums"><div><span class="vLab">Écart</span><b class="a">${r.ancien_lat!=null?Math.round(dist(r))+' m':'–'}</b></div><div><span class="vLab">Précision</span><b class="${r.precision_m>ALERTE?'a':''}">±${fr(r.precision_m)} m</b></div><div><span class="vLab">Mesure</span><b>${r.duree_s??'–'} s</b></div></div>
  ${r.note?`<p style="margin-top:10px;font-size:15px">« ${esc(r.note)} »</p>`:''}${r.precision_m>ALERTE?`<p class="vMsg">Précision faible : au-delà de ±${ALERTE} m, le point peut être décalé.</p>`:''}
  ${MS.msg?`<p class="vMsg">${esc(MS.msg)}</p>`:''}`;
  if(r.statut==='attente')h+=`<div class="vBtns"><button class="vB o" style="flex:1" id="vRef">${ic('x',16)} Refuser</button><button class="vB ok" style="flex:1.4" id="vVal">${ic('ok',16)} Valider</button></div><p class="vNote" style="text-align:center;margin-top:8px">Valider met la carte à jour pour tous les joueurs.</p>`;
  else h+=`<p style="margin-top:14px"><span class="vTag ${r.statut==='valide'?'ok':'m'}">${r.statut==='valide'?'Validé':'Refusé'}</span> <span class="vNote">${r.decide_le?quand(r.decide_le):''}</span></p>${r.commentaire?`<p class="vNote" style="margin-top:6px;color:var(--ik)">Votre mot : « ${esc(r.commentaire)} »</p>`:''}`;
  h+='</div>';
  if(MS.ref){const R=['Précision trop faible','Mauvais trou','Déjà corrigé',r.genre==='drapeau'?'Hors du green':'Hors de l’aire de départ'];
    h+=`<div style="position:fixed;inset:0;background:rgba(43,42,38,.35);z-index:4" id="vRfV"></div><div class="vSheet" style="z-index:5"><div class="vGrab"></div>
     <b style="font:600 21px 'IBM Plex Mono',monospace">Refuser la proposition</b><p class="vNote" style="margin-top:4px">${esc(r.profils?.pseudo||'Le contributeur')} verra votre réponse dans l’app.</p>
     <p class="vLab" style="margin-top:14px">Raison rapide</p><div class="vChips">${R.map(t=>`<button data-rs="${esc(t)}" class="${MS.ref.r===t?'on':''}">${esc(t)}</button>`).join('')}</div>
     <p class="vLab" style="margin-top:14px">Commentaire</p><textarea id="vRfT" class="vIn" style="margin-top:6px" maxlength="300" placeholder="Un mot pour ${esc(r.profils?.pseudo||'le contributeur')} (facultatif)">${esc(MS.ref.t||'')}</textarea>
     <div class="vBtns"><button class="vB o" id="vRfNo">Retour</button><button class="vB a" id="vRfOk">Refuser et envoyer</button></div></div>`;}
  m.innerHTML=h;m.scrollTop=0;vignette($('vDC'),r,{lab:true,min:46,marge:34});
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
  on('vDB',()=>{MS.det=null;MS.ref=null;MS.msg='';dm();});
  on('vRef',()=>{MS.ref={r:'',t:''};detail();});on('vRfV',()=>{MS.ref=null;detail();});on('vRfNo',()=>{MS.ref=null;detail();});
  m.querySelectorAll('[data-rs]').forEach(b=>b.onclick=()=>{MS.ref.t=$('vRfT').value;MS.ref.r=MS.ref.r===b.dataset.rs?'':b.dataset.rs;detail();});
  const dec=async(ok,txt,btn)=>{btn.disabled=true;try{const c=await client();const {error}=await c.rpc('decider_releve',{p_id:r.id,p_valider:ok,p_commentaire:txt||null});if(error)throw error;
      if(ok){cacheUn(r.parcours,r);if(H&&H.golf===r.parcours){appliquer(H.D,[r]);H.applique();}}
      MS.ref=null;MS.msg='';await charger();const nxt=MS.list.find(x=>x.statut==='attente');MS.det=nxt||null;MS.vue='att';MS.det?detail():dm();}
    catch(e){MS.ref=null;MS.msg=errFr(e);detail();}};
  on('vVal',()=>dec(true,'',$('vVal')));
  on('vRfOk',()=>{const t=($('vRfT').value||'').trim(),rs=MS.ref.r;dec(false,[rs,t].filter(Boolean).join(' : '),$('vRfOk'));});}

/* ---------- mes relevés (contributeur) ---------- */
export async function ouvrirMesReleves(){style();const m=el('vipM');m.hidden=false;
  m.innerHTML=`<div class="vTop p"><button id="vMX" aria-label="Fermer">${ic('back',22)}</button><b>Mes relevés</b></div><div class="vPad"><p class="vEmpty">Chargement…</p></div>`;
  $('vMX').onclick=()=>{m.hidden=true;dispatchEvent(new CustomEvent('tee:vip'));};
  const p=profilLocal();let l=[];try{const c=await client();const {data,error}=await c.from('releves').select('*').eq('auteur',p.id).order('cree_le',{ascending:false}).limit(60);if(error)throw error;l=data||[];
    c.rpc('releves_vus').then(()=>{},()=>{});}catch(e){m.querySelector('.vPad').innerHTML=`<p class="vMsg">${esc(errFr(e))}</p>`;return;}
  const neuf=l.filter(r=>r.statut!=='attente'&&!r.vu_le);
  let h=neuf.map(r=>r.statut==='valide'?`<div class="vBand d" style="align-items:flex-start">${ic('ok',20)}<span><b>${esc(quoi(r))} du trou ${r.trou} validé</b><small>En ligne pour tous les joueurs ${r.decide_le?'depuis '+quand(r.decide_le):''}. Merci !</small></span></div>`
    :`<div class="vBand" style="align-items:flex-start;background:none">${ic('x',20)}<span><b>${esc(quoi(r))} du trou ${r.trou} refusé</b>${r.commentaire?`<small style="display:block;color:var(--ik);border-left:3px solid var(--ac);padding-left:8px;margin-top:4px">François : « ${esc(r.commentaire)} »</small>`:''}<small style="display:block;margin-top:6px;color:var(--ac);font:600 12px 'IBM Plex Mono',monospace;letter-spacing:.08em">REFAITES LE RELEVÉ SUR LE PARCOURS</small></span></div>`).join('');
  h+=`<p class="vLab" style="margin-top:6px">Historique</p>`+(l.map(r=>`<div class="vRow">${geo(18,'var(--ik)')}<span style="flex:1;min-width:0"><b style="font-size:15.5px">${esc(quoi(r))} · Trou ${r.trou}</b><small>${esc(nomParcours(r.parcours))} · ${quand(r.cree_le)} · ±${fr(r.precision_m)} m${r.statut==='refuse'&&r.commentaire&&r.vu_le?' · « '+esc(r.commentaire)+' »':''}</small></span>
     <span class="vTag ${r.statut==='valide'?'ok':r.statut==='refuse'?'a':'m'}">${r.statut==='valide'?'Validé':r.statut==='refuse'?'Refusé':'En attente'}</span></div>`).join('')||'<p class="vEmpty">Aucun relevé pour l’instant. En partie, touchez le rond orange pour proposer un drapeau ou un départ.</p>');
  m.querySelector('.vPad').innerHTML=h;}
