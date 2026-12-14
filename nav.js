/* Précédent / suivant du navigateur (et geste de retour sur iPhone) : on reste dans l'app.
   Une seule entrée « garde » est posée au-dessus de la page. Quand on revient dessus, l'app ferme
   ce qui est au premier plan (fenêtre, panneau, coup choisi…) ou revient à l'écran d'avant, puis
   remet la garde. Sur l'accueil, sans rien d'ouvert, le retour quitte l'app comme d'habitude. */
(()=>{
const $=id=>document.getElementById(id);
const vis=id=>{const e=$(id);return !!e&&!e.hidden;};
const clk=sel=>{const e=document.querySelector(sel);if(!e||e.hidden)return false;e.click();return true;};
const armed=()=>!!(history.state&&history.state.tee===1);
function arm(){if(!armed())history.pushState({tee:1},'');}
// la garde est posée au premier geste (Safari et Chrome ignorent les entrées posées sans geste)
for(const ev of ['pointerdown','keydown'])addEventListener(ev,arm,{capture:true,passive:true});
// fenêtres par-dessus tout, de la plus haute à la plus basse
const LAYERS=[
  ['cfm','#cfmNo'],['penDlg','#penX'],['vipSh','#vShX'],['vipA','#vALater'],
  ['mj','#mj [data-x]'],['st','#stX'],['vipM','#vDB','#vMX'],['mp','#mpBack','#mpX'],['acc','#accX'],['sheet','#closeSheet']];
function back(){
  for(const [id,...sels] of LAYERS)if(vis(id)){for(const s of sels)if(clk(s))return true;$(id).hidden=true;return true;}
  try{if(window.TEE_BACK&&window.TEE_BACK())return true;}catch(e){}
  return false;}
let pending=null;
addEventListener('popstate',e=>{
  if(armed())return; // « suivant » vers la garde : rien à faire
  if(pending){const u=pending;pending=null;location.replace(u);return;}
  if(back())arm();
  else history.back(); // accueil : on quitte l'app
});
// rechargements internes (accueil, revoir une partie) : on retire d'abord la garde pour ne pas empiler d'entrées
window.teeGo=url=>{if(armed()){pending=url;history.back();}else location.replace(url);};
})();
