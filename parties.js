// Tee Line : envoi des parties d'un joueur connecté vers le serveur.
// La partie est d'abord rangée dans le téléphone (file d'attente), puis envoyée
// dès qu'il y a du réseau. Sans compte : rien n'est envoyé, rien ne change.
import {ON,client} from './compte.js';
import {profilLocal,enAttente,setEnAttente} from './clubs.js';

let timer=0,running=false,lastErr='';
export const derniereErreur=()=>lastErr;
export const nbEnAttente=()=>{const me=profilLocal()?.id;return Object.values(enAttente()).filter(e=>e.owner===me).length;};
export const joueurConnecte=()=>ON?profilLocal()?.id||null:null;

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
addEventListener('tee:compte',()=>envoyer());
document.addEventListener('visibilitychange',()=>{envoyer();});
setTimeout(envoyer,4000);
