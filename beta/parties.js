// Tee Line : envoi des parties d'un joueur connecté vers le serveur.
// La partie est d'abord rangée dans le téléphone (file d'attente), puis envoyée
// dès qu'il y a du réseau. Sans compte : rien n'est envoyé, rien ne change.
import {ON,client} from './compte.js';
import {profilLocal,enAttente,setEnAttente} from './clubs.js';

let timer=0,running=false,lastErr='';
export const derniereErreur=()=>lastErr;
export const nbEnAttente=()=>{const me=profilLocal()?.id;return Object.values(enAttente()).filter(e=>e.owner===me).length;};
export const joueurConnecte=()=>ON?profilLocal()?.id||null:null;

// Partie gardée dans le téléphone : elle appartient au compte qui l'a lancée (g.owner).
// Sans compte (invité), elle vit 24 h après le dernier geste (iOS recharge souvent l'app pendant une pause), et disparaît
// dès qu'on se connecte. Une partie de compte reste cachée quand on est déconnecté.
export const INVITE_MS=24*3600e3,INVITE_FIN_MS=24*3600e3;
export function partieVisible(g){
  if(!g)return false;const me=joueurConnecte();
  if(g.owner)return g.owner===me;
  if(g.mj)return true; // partie à plusieurs : le compte (même anonyme) est rattaché au premier envoi
  return !me&&Date.now()-(g.fin||g.vu||g.t0||0)<(g.fin?INVITE_FIN_MS:INVITE_MS);
}

// Partie finie sans compte : gardée 24 h. Si un compte est créé (ou ouvert) dans ce délai,
// elle part dans « Mes parties » de ce compte au moment de la connexion.
const FINIES='tee.invite.finies';
const lireFinies=()=>{try{return JSON.parse(localStorage.getItem(FINIES))||{};}catch(e){return {};}};
export function garderInvite(partie,coups){
  const o=lireFinies();o[partie.id]={p:partie,c:coups,t:Date.parse(partie.fin)||Date.now()};
  try{localStorage.setItem(FINIES,JSON.stringify(o));}catch(e){}
}
export function adopter(){
  const o=lireFinies(),ids=Object.keys(o);if(!ids.length)return 0;
  const me=profilLocal()?.anon?null:joueurConnecte();let n=0;
  const att=enAttente();
  for(const id of ids){const e=o[id];
    if(Date.now()-e.t>INVITE_FIN_MS){delete o[id];continue;}
    if(!me)continue;
    att[id]={owner:me,p:e.p,c:e.c};delete o[id];n++;}
  if(n)setEnAttente(att);
  try{Object.keys(o).length?localStorage.setItem(FINIES,JSON.stringify(o)):localStorage.removeItem(FINIES);}catch(e){}
  return n;
}
export function lirePartie(key){
  let g=null;try{g=JSON.parse(localStorage.getItem(key));}catch(e){}
  if(!g)return null;if(partieVisible(g))return g;
  if(!g.owner&&!g.mj){try{localStorage.removeItem(key);}catch(e){}} // partie invité expirée ou remplacée par un compte
  return null;
}

// range la dernière version de la partie et programme l'envoi
export function ranger(partie,coups){
  const me=joueurConnecte();if(!me)return;
  const o=enAttente();o[partie.id]={owner:me,p:partie,c:coups};setEnAttente(o);
  clearTimeout(timer);timer=setTimeout(envoyer,2500);
}

export async function envoyer(){
  clearTimeout(timer);
  const me=joueurConnecte();if(!me||running)return;
  if(navigator.onLine===false)return;
  const mine=Object.entries(enAttente()).filter(([,e])=>e.owner===me);if(!mine.length)return;
  running=true;
  try{
    const c=await client();
    for(const [id,e] of mine){
      const {error}=await c.rpc('enregistrer_partie',{p:e.p,c:e.c});
      if(error){lastErr=/PGRST202|enregistrer_partie|function/i.test(error.code+' '+error.message)?'serveur':'reseau';console.warn('envoi partie',error);break;}
      lastErr='';
      const o=enAttente();if(o[id]&&JSON.stringify(o[id].p)===JSON.stringify(e.p)&&JSON.stringify(o[id].c)===JSON.stringify(e.c))delete o[id];setEnAttente(o);
    }
  }catch(err){lastErr='reseau';console.warn('envoi partie',err);}
  running=false;
  dispatchEvent(new CustomEvent('tee:envoi'));
  if(nbEnAttente()&&!lastErr){clearTimeout(timer);timer=setTimeout(envoyer,2500);} // une partie a changé pendant l'envoi
}

// relances : retour du réseau, retour dans l'app, connexion au compte
addEventListener('online',()=>envoyer());
addEventListener('tee:compte',()=>{adopter();envoyer();});
document.addEventListener('visibilitychange',()=>{envoyer();});
setTimeout(()=>{adopter();envoyer();},4000);
