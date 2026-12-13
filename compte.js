// Tee Line : compte joueur (facultatif). Connexion par code reçu par email,
// puis Face ID / Touch ID (clé d'accès). Aucune donnée GPS envoyée ici.
import {SUPABASE_URL,SUPABASE_KEY,APPLE} from './config.js';
import {CLUBS,SAC_MAX,monSac,profilLocal,setProfilLocal,peutChoisirClub} from './clubs.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TYPES={gratuit:'Gratuit',abonne:'Abonné',pro:'Pro',master:'Master'};
export const ON=!!(SUPABASE_URL&&SUPABASE_KEY)||!!window.__teeMock;
const PASSKEY=!!window.PublicKeyCredential;
let sb=null,user=null,prof=null,keys=[],guests=[],games=[],sac=null,view='',mail='',busy=false,msg='',good=false;
const GOLFS={phare:'Golf du Phare',imperatrice:"L'Impératrice",ilbarritz:'Ilbarritz',chiberta:'Chiberta'};

// la bibliothèque Supabase n'est téléchargée que si on s'en sert
const hasSession=()=>{try{return Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k));}catch(e){return false;}};
export async function client(){
  if(sb)return sb;
  if(window.__teeMock)return sb=window.__teeMock;
  const {createClient}=await import('./vendor/supabase.js');
  sb=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
  return sb;
}
async function refresh(){
  const c=await client();
  const {data}=await c.auth.getSession();user=data?.session?.user||null;
  prof=null;keys=[];guests=[];games=[];
  if(user){
    let r=await c.from('profils').select('pseudo,type_compte,sac').eq('id',user.id).maybeSingle();
    if(r.error&&!/fetch|network/i.test(r.error.message||''))r=await c.from('profils').select('pseudo,type_compte').eq('id',user.id).maybeSingle(); // colonne sac pas encore créée
    const old=profilLocal();
    if(r.data)prof=r.data;else if(old&&old.id===user.id)prof={pseudo:old.pseudo,type_compte:old.type,sac:old.sac}; // hors ligne : on garde ce qu'on savait
    else prof={pseudo:null,type_compte:'gratuit'};
    const keepSac=old&&old.id===user.id&&old.sacLocal?old.sac:null;
    setProfilLocal({id:user.id,type:prof.type_compte,pseudo:prof.pseudo,sac:keepSac||prof.sac||null,sacLocal:!!keepSac});
    const gr=await c.from('parties').select('id,parcours,debut,fin,total,trous').order('debut',{ascending:false}).limit(10);games=gr.data||[];
    if(PASSKEY&&c.auth.passkey){try{const k=await c.auth.passkey.list();keys=k.data||[];}catch(e){}}
    if(['abonne','master'].includes(prof.type_compte)){const g=await c.from('invites').select('id,pseudo').order('cree_le');guests=g.data||[];}
  }else setProfilLocal(null);
  labels();
  dispatchEvent(new CustomEvent('tee:compte'));
}
function labels(){
  const t=!ON?'Compte':user?(prof?.pseudo||'Mon compte'):'Se connecter';
  document.querySelectorAll('.acctBtn').forEach(b=>{b.querySelector('span').textContent=t;b.classList.toggle('in',!!user);});
}
const errFr=e=>{
  const m=(e&&(e.code||e.error_code||e.message))||'';
  if(/rate|429|too_many|over_email/i.test(m))return "Trop de demandes. Attendez une minute puis réessayez.";
  if(/expired|invalid|otp/i.test(m))return "Code incorrect ou expiré. Redemandez un code.";
  if(/not.?authorized|not allowed/i.test(m))return "Cette adresse ne peut pas encore recevoir d'email (phase de test).";
  if(/cancel|abort|NotAllowed/i.test(m))return "Opération annulée.";
  if(/passkey_disabled/i.test(m))return "Face ID n'est pas encore activé sur le serveur.";
  if(/not_found|credential/i.test(m))return "Aucune clé d'accès reconnue pour Tee Line sur cet appareil.";
  return "Ça n'a pas marché. Vérifiez la connexion internet et réessayez.";
};
async function act(fn){if(busy)return;busy=true;msg='';good=false;$('accBody').classList.add('busy');try{await fn();}catch(e){msg=errFr(e);console.warn(e);}busy=false;draw();}

function draw(){
  const b=$('accBody');let h='';
  const note=msg?`<p class="accMsg${good?' ok':''}">${esc(msg)}</p>`:'';
  if(!ON){
    h=`<p>Les comptes arrivent bientôt. L'app reste entièrement utilisable sans compte : vos parties restent dans ce téléphone.</p>`;
  }else if(!user&&view==='code'){
    h=`<p>Un email a été envoyé à <b>${esc(mail)}</b> (il peut mettre une minute, pensez aux indésirables). Entrez le code qu'il contient, ou touchez simplement son lien.</p>
    <input id="accCode" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="······" aria-label="Code reçu par email">
    ${note}<button id="accOk" class="big">Valider</button>
    <button id="accBack" class="ghost">Changer d'adresse</button>`;
  }else if(!user){
    h=`<p>Facultatif. Un compte gardera vos parties et vos stats d'un téléphone à l'autre, et servira plus tard pour jouer à plusieurs.</p>
    ${PASSKEY?`<button id="accPk" class="big alt"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 9v1M15 9v1M12 9v4h-1M9 16c1.8 1.3 4.2 1.3 6 0"/></svg> Se connecter avec Face ID</button><p class="accOr">ou, la première fois</p>`:''}
    ${APPLE?`<button id="accApple" class="big apple">Se connecter avec Apple</button>`:''}
    <input id="accMail" type="email" inputmode="email" autocomplete="email" placeholder="Votre adresse email" value="${esc(mail)}" aria-label="Adresse email">
    ${note}<button id="accSend" class="big">Recevoir un code par email</button>
    <p class="accSmall">Pas de mot de passe. L'adresse sert seulement à vous connecter. <a href="confidentialite.html" target="_blank">Confidentialité</a></p>`;
  }else if(view==='del'){
    h=`<p>Votre compte, vos invités, vos parties et vos coups enregistrés en ligne seront effacés définitivement. Les parties gardées dans ce téléphone ne sont pas touchées.</p>
    ${note}<button id="accDelOk" class="big danger">Oui, supprimer mon compte</button>
    <button id="accDelNo" class="ghost">Annuler</button>`;
  }else{
    const ty=prof?.type_compte||'gratuit';
    h=`<div class="accHead"><span class="accType t-${ty}">${TYPES[ty]}</span><span class="accMail">${esc(user.email||'')}</span></div>
    <p class="lab">Pseudo</p>
    <div class="accRow"><input id="accPseudo" maxlength="30" autocomplete="nickname" placeholder="Votre nom de joueur" value="${esc(prof?.pseudo||'')}"><button id="accPsOk">Enregistrer</button></div>
    ${PASSKEY?(keys.length?`<p class="accOkLine">✓ Face ID activé sur ${keys.length>1?keys.length+' appareils':'cet appareil'}</p>`
      :`<button id="accAddPk" class="big alt">Activer Face ID pour la prochaine fois</button>`):''}
    ${['abonne','master'].includes(ty)?`<p class="lab">Invités (sans compte)</p>
      <div class="accGuests">${guests.map(g=>`<div class="accRow"><span>${esc(g.pseudo)}</span><button data-gdel="${g.id}" aria-label="Retirer ${esc(g.pseudo)}">Retirer</button></div>`).join('')||'<p class="accSmall">Aucun invité pour l\'instant.</p>'}</div>
      <div class="accRow"><input id="accGuest" maxlength="30" placeholder="Nom de l'invité"><button id="accGAdd">Ajouter</button></div>`:''}
    ${peutChoisirClub({type:ty})?sacHtml():''}
    ${partiesHtml()}
    ${note}
    <button id="accOut" class="ghost">Se déconnecter</button>
    <button id="accDel" class="ghost accDanger">Supprimer mon compte</button>
    <p class="accSmall"><a href="confidentialite.html" target="_blank">Confidentialité et données</a></p>`;
  }
  b.innerHTML=h;b.classList.toggle('busy',busy);
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
  on('accSend',()=>act(async()=>{
    mail=($('accMail').value||'').trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)){msg="Adresse email invalide.";return;}
    const c=await client();const {error}=await c.auth.signInWithOtp({email:mail,options:{shouldCreateUser:true,emailRedirectTo:location.origin+location.pathname}});
    if(error)throw error;view='code';}));
  on('accBack',()=>{view='';msg='';draw();});
  on('accOk',()=>act(async()=>{
    const code=($('accCode').value||'').replace(/\D/g,'');
    if(code.length<6){msg="Entrez le code à 6 chiffres reçu par email.";return;}
    const c=await client();const {error}=await c.auth.verifyOtp({email:mail,token:code,type:'email'});
    if(error)throw error;view='';await refresh();}));
  on('accPk',()=>act(async()=>{const c=await client();const {error}=await c.auth.signInWithPasskey();if(error)throw error;view='';await refresh();}));
  on('accApple',()=>act(async()=>{const c=await client();const {error}=await c.auth.signInWithOAuth({provider:'apple',options:{redirectTo:location.href.split('#')[0]}});if(error)throw error;}));
  on('accAddPk',()=>act(async()=>{const c=await client();const {error}=await c.auth.registerPasskey();if(error)throw error;await refresh();}));
  on('accPsOk',()=>act(async()=>{const p=$('accPseudo').value.trim();if(!p){msg="Choisissez un pseudo.";return;}
    const c=await client();const {error}=await c.from('profils').update({pseudo:p}).eq('id',user.id);if(error)throw error;await refresh();msg='';}));
  on('accGAdd',()=>act(async()=>{const p=$('accGuest').value.trim();if(!p)return;const c=await client();
    const {error}=await c.from('invites').insert({hote:user.id,pseudo:p});if(error)throw error;await refresh();}));
  b.querySelectorAll('[data-gdel]').forEach(x=>x.onclick=()=>act(async()=>{const c=await client();
    const {error}=await c.from('invites').delete().eq('id',x.dataset.gdel);if(error)throw error;await refresh();}));
  b.querySelectorAll('[data-club]').forEach(x=>x.onclick=()=>{const k=x.dataset.club;sac=sac||monSac();
    if(sac.includes(k))sac=sac.filter(c=>c!==k);else if(sac.length<SAC_MAX)sac=[...sac,k];else{msg=`${SAC_MAX} clubs au maximum (règle du golf).`;good=false;draw();return;}
    msg='';draw();});
  on('accSacOk',()=>act(async()=>{if(!sac)return;const s=CLUBS.map(c=>c[0]).filter(c=>sac.includes(c));
    const p=profilLocal()||{id:user.id,type:prof.type_compte};setProfilLocal({...p,sac:s,sacLocal:true});
    const c=await client();const {error}=await c.from('profils').update({sac:s}).eq('id',user.id);
    if(error){msg="Sac gardé dans ce téléphone. Il sera aussi enregistré en ligne une fois le serveur mis à jour.";good=true;sac=null;return;}
    setProfilLocal({...p,sac:s,sacLocal:false});prof.sac=s;sac=null;msg='Sac enregistré.';good=true;}));
  on('accOut',()=>act(async()=>{const c=await client();await c.auth.signOut();view='';await refresh();}));
  on('accDel',()=>{view='del';msg='';draw();});
  on('accDelNo',()=>{view='';msg='';draw();});
  on('accDelOk',()=>act(async()=>{const c=await client();const {error}=await c.rpc('supprimer_mon_compte');if(error)throw error;
    await c.auth.signOut({scope:'local'});view='';await refresh();msg="Votre compte a été supprimé.";good=true;}));
}
function sacHtml(){const s=sac||monSac(),dirty=!!sac;
  return `<p class="lab">Mon sac · ${s.length}/${SAC_MAX}</p><p class="accSmall">Les clubs proposés après chaque coup.</p>
  <div class="accSac">${CLUBS.map(([k,nom,g,leg])=>`<button data-club="${k}" class="${s.includes(k)?'on':''}" aria-pressed="${s.includes(k)}" aria-label="${nom}"><b>${g}</b><small>${leg}</small></button>`).join('')}</div>
  ${dirty?'<button id="accSacOk" class="big">Enregistrer mon sac</button>':''}`;}
function partiesHtml(){
  const wait=Object.values(enAttenteMoi());
  const fmt=d=>new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
  const rows=games.map(g=>`<div class="accGame"><span><b>${esc(GOLFS[g.parcours]||g.parcours)}</b><small>${fmt(g.debut)}${g.fin?'':' · en cours'}</small></span><em>${g.total??'·'}<small>${g.trous??0} trou${(g.trous||0)>1?'s':''}</small></em></div>`).join('');
  return `<p class="lab">Mes parties</p>
  ${wait.length?`<p class="accSmall accWait">${wait.length} partie${wait.length>1?'s':''} en attente d'envoi : elle${wait.length>1?'s':''} partir${wait.length>1?'ont':'a'} dès que le réseau revient.</p>`:''}
  <div class="accGames">${rows||'<p class="accSmall">Aucune partie enregistrée en ligne pour l\'instant. Jouez connecté : chaque coup est gardé, même sans réseau.</p>'}</div>`;}
function enAttenteMoi(){try{const o=JSON.parse(localStorage.getItem('tee.envoi.v1'))||{};return Object.fromEntries(Object.entries(o).filter(([,e])=>e.owner===user?.id));}catch(e){return {};}}
addEventListener('tee:envoi',async()=>{if($('acc').hidden||!user||busy)return;try{const c=await client();const gr=await c.from('parties').select('id,parcours,debut,fin,total,trous').order('debut',{ascending:false}).limit(10);if(gr.data)games=gr.data;}catch(e){}draw();});
async function open(){
  $('acc').hidden=false;msg='';sac=null;
  if(ON&&(!sb||user)){busy=true;draw();try{await refresh();}catch(e){msg=errFr(e);}busy=false;} // relit « Mes parties » à chaque ouverture
  draw();
}
$('accX').onclick=()=>{$('acc').hidden=true;};
$('acc').onclick=e=>{if(e.target.id==='acc')$('acc').hidden=true;};
document.querySelectorAll('.acctBtn').forEach(b=>b.onclick=open);
labels();
// retour depuis le lien de l'email : la session arrive dans l'adresse de la page
const fromLink=/access_token=|[?&]code=|error_description=/.test(location.hash+location.search);
if(ON&&(hasSession()||fromLink||window.__teeMock))refresh().then(()=>{if(fromLink&&user)open();}).catch(()=>{});
