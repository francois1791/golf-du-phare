// Tee Line : compte joueur (facultatif). Connexion par code reçu par email,
// puis Face ID / Touch ID (clé d'accès). Aucune donnée GPS envoyée ici.
import {SUPABASE_URL,SUPABASE_KEY,APPLE} from './config.js';
import {profilLocal,setProfilLocal,estAbonne} from './clubs.js';
import {STYLES,STY,styleChoisi,choisirStyle,survolActif,choisirSurvol} from './styles.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
addEventListener('tee:vip',()=>{if(user&&!$('acc').hidden)refresh().then(draw,()=>{});});
export const ON=!!(SUPABASE_URL&&SUPABASE_KEY)||!!window.__teeMock;
// Face ID (clé d'accès) : liée à l'adresse du site ; dans l'app iPhone (Capacitor), elle attendra un nom de domaine à nous
const PASSKEY=!!window.PublicKeyCredential&&!window.Capacitor?.isNativePlatform?.();
let sb=null,user=null,prof=null,keys=[],guests=[],rel=null,nRet=0,nCand=0,cand=null,view='',mail='',busy=false,msg='',good=false;
let garde=null; // fin de partie sans compte : « Devenez membre » garde la partie jouée ({coups, ecart, golf})

// la bibliothèque Supabase n'est téléchargée que si on s'en sert
const hasSession=()=>{try{return Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k));}catch(e){return false;}};
export async function client(){
  if(sb)return sb;
  if(window.__teeMock)return sb=window.__teeMock;
  const {createClient}=await import('../vendor/supabase.js');
  sb=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
  return sb;
}
export const rafraichir=()=>refresh();
// invité d'une partie à plusieurs (connexion anonyme) : l'écran Compte lui propose de garder ses parties
const anon=()=>!!user?.is_anonymous;
async function refresh(){
  const c=await client();
  const {data}=await c.auth.getSession();user=data?.session?.user||null;
  prof=null;keys=[];guests=[];
  if(user){
    let r=await c.from('profils').select('pseudo,type_compte,contributeur,vip_depuis').eq('id',user.id).maybeSingle();
    if(r.error&&!r.data)r=await c.from('profils').select('pseudo,type_compte').eq('id',user.id).maybeSingle(); // base pas encore à jour
    const old=profilLocal();
    if(r.data)prof=r.data;else if(old&&old.id===user.id)prof={pseudo:old.pseudo,type_compte:old.type,contributeur:!!old.vip}; // hors ligne : on garde ce qu'on savait
    else prof={pseudo:null,type_compte:'gratuit'};
    setProfilLocal({id:user.id,type:prof.type_compte,pseudo:prof.pseudo,vip:!!prof.contributeur,anon:!!user.is_anonymous});
    rel=null; // VIP contributeur : ses relevés ; master : les demandes en attente
    if(prof.contributeur||prof.type_compte==='master'){try{const q=prof.type_compte==='master'?c.from('releves').select('id,statut,precision_m,vu_le,auteur').eq('statut','attente'):c.from('releves').select('id,statut,precision_m,vu_le,auteur').eq('auteur',user.id);
      const x=await q.limit(300);if(x.data)rel=x.data;}catch(e){}}
    nRet=0; // master : retours « Signaler un problème » pas encore lus
    if(prof.type_compte==='master'){try{const x=await c.from('retours').select('id',{count:'exact',head:true}).is('lu_le',null);if(!x.error)nRet=x.count||0;}catch(e){}}
    nCand=0;cand=null; // devenir contributeur : candidatures en attente (master) ou la mienne (membre)
    if(prof.type_compte==='master'){try{const x=await c.from('candidatures').select('auteur',{count:'exact',head:true}).eq('statut','attente');if(!x.error)nCand=x.count||0;}catch(e){}}
    else if(!prof.contributeur&&!user.is_anonymous){try{const x=await c.from('candidatures').select('statut,cree_le').eq('auteur',user.id).maybeSingle();if(!x.error)cand=x.data;}catch(e){}}
    if(PASSKEY&&c.auth.passkey){try{const k=await c.auth.passkey.list();keys=k.data||[];}catch(e){}}
    // jeu à plusieurs en pause : la ligne « Invités » revient avec lui
  }else{setProfilLocal(null);rel=null;}
  labels();
  dispatchEvent(new CustomEvent('tee:compte'));
}
function labels(){
  const t=!ON?'Compte':user&&!anon()?(prof?.pseudo||'Mon compte'):'Espace membre';
  document.querySelectorAll('.acctBtn').forEach(b=>{b.querySelector('span').textContent=t;b.classList.toggle('in',!!user&&!anon());});
  document.querySelectorAll('.hStat').forEach(b=>b.hidden=!(ON&&user&&!anon())); // accueil : l'accès direct aux statistiques, pour un membre connecté
  // accueil : rond monogramme (silhouette, puis initiale du pseudo une fois connecté)
  document.querySelectorAll('.memB').forEach(b=>{const i=b.querySelector('i');if(!i.dataset.ic)i.dataset.ic=i.innerHTML;
    const ini=user&&!anon()&&prof?.pseudo?[...prof.pseudo.trim()][0]?.toUpperCase():'';
    i.textContent='';if(ini)i.textContent=ini;else i.innerHTML=i.dataset.ic;b.setAttribute('aria-label',user&&!anon()?'Mon compte':'Espace membre');});
}
const errFr=e=>{
  const m=(e&&(e.code||e.error_code||e.message))||'';
  if(/rate|429|too_many|over_email/i.test(m))return "Trop de demandes. Attendez une minute puis réessayez.";
  if(/expired|invalid|otp/i.test(m))return "Code incorrect ou expiré. Redemandez un code.";
  if(/email_exists|already.{0,10}registered/i.test(m))return "Cette adresse a déjà un compte Tee Line : déconnectez-vous du mode invité pour vous y connecter.";
  if(/not.?authorized|not allowed/i.test(m))return "Cette adresse ne peut pas encore recevoir d'email (phase de test).";
  if(/cancel|abort|NotAllowed/i.test(m))return "Opération annulée.";
  if(/passkey_disabled/i.test(m))return "Face ID n'est pas encore activé sur le serveur.";
  if(/not_found|credential/i.test(m))return "Aucune clé d'accès reconnue pour Tee Line sur cet appareil.";
  return "Ça n'a pas marché. Vérifiez la connexion internet et réessayez.";
};
async function act(fn){if(busy)return;busy=true;msg='';good=false;$('accBody').classList.add('busy');try{await fn();}catch(e){msg=errFr(e);console.warn(e);}busy=false;draw();}

const I={
  face:'<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 9v1M15 9v1M12 9v4h-1M9 16c1.8 1.3 4.2 1.3 6 0"/>',
  chev:'<path d="m9 6 6 6-6 6"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.2 2.3 3.8 5"/>',
  shield:'<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',out:'<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',chart:'<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 7 9 6 9-6"/>',lock:'<rect x="4" y="11" width="16" height="10" rx="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'};
const ic=(n,s=20,w=2)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
// démonstration « Devenir contributeur » : trois temps qui défilent (toucher la scène ou les points pour avancer)
const DEMO=['Au drapeau, touchez le rond orange.','Le téléphone relève sa place en vingt secondes.','Nous validons : le drapeau bouge pour tout le monde.'];
let demoI=0,demoT=0;
const demo=()=>`<div class="accDemo s${demoI+1}" id="accDemo" role="img" aria-label="Démonstration du relevé d'un drapeau"><svg viewBox="0 0 393 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  ${[40,80,125,175,230].map(r=>`<ellipse cx="200" cy="130" rx="${r*1.3}" ry="${r*.8}" transform="rotate(-18 200 130)" fill="none" stroke="rgba(236,228,210,.10)"/>`).join('')}
  <path d="M60 300 C 120 220, 170 190, 200 140 S 300 50, 330 20" stroke="#3b5a32" stroke-width="70" fill="none" stroke-linecap="round"/>
  <ellipse cx="225" cy="110" rx="70" ry="48" fill="#4f7a40" transform="rotate(-20 225 110)"/>
  <g class="dOld"><line x1="190" y1="125" x2="190" y2="85" stroke="#ece4d2" stroke-width="2"/><path d="M190 85 l16 6 -16 6z" fill="#ece4d2"/><circle cx="190" cy="125" r="3" fill="#ece4d2"/></g>
  <path class="dArr" d="M196 120 Q 225 102 248 102" stroke="#e4572e" stroke-width="1.6" stroke-dasharray="4 4" fill="none"/>
  <circle class="dRing" cx="254" cy="104" r="26" fill="rgba(228,87,46,.15)" stroke="#e4572e" stroke-width="1.5"/>
  <g class="dNew"><line x1="254" y1="104" x2="254" y2="64" stroke="#ece4d2" stroke-width="2.4"/><path d="M254 64 l18 7 -18 7z" fill="#e4572e"/></g>
  <circle cx="254" cy="104" r="5" fill="#ece4d2" stroke="#e4572e" stroke-width="2"/>
  <text class="dTx" x="276" y="142" fill="#ece4d2" font-family="IBM Plex Mono,monospace" font-size="12">relevé · 20 s</text>
  </svg><p><i>${demoI+1}/3</i><span>${DEMO[demoI]}</span></p></div>
  <div class="accDots">${DEMO.map((_,k)=>`<button data-dm="${k}" class="${k===demoI?'on':''}" aria-label="Étape ${k+1}"></button>`).join('')}</div>`;
function demoGo(k){demoI=(k+DEMO.length)%DEMO.length;const d=$('accDemo');if(!d)return;d.className='accDemo s'+(demoI+1);
  d.querySelector('p').innerHTML=`<i>${demoI+1}/3</i><span>${DEMO[demoI]}</span>`;document.querySelectorAll('.accDots button').forEach((b,i)=>b.classList.toggle('on',i===demoI));}
const GEO=(sz,c)=>`<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" aria-hidden="true"><path d="M12 2.5 22 20.5H2z" fill="none" stroke="${c}" stroke-width="${sz>40?1.3:2}" stroke-linejoin="round"/><circle cx="12" cy="14.2" r="2.5" fill="${c}"/></svg>`;
// rubrique « Devenir contributeur » : membre connecté, ni VIP ni master
const peutContribuer=()=>ON&&!!user&&!anon()&&!!prof&&!prof.contributeur&&prof.type_compte!=='master';
let sentAt=0,tick=0,bugTxt='',pkInfo=false;
const depuis=()=>{const d=user?.created_at?new Date(user.created_at):null;return d?d.toLocaleDateString('fr-FR',{month:'short',year:'numeric'}):'';};
// invité : on ajoute l'email à son compte provisoire (même identifiant, ses parties restent) ; sinon connexion classique
const envoiCode=c=>anon()?c.auth.updateUser({email:mail},{emailRedirectTo:location.origin+location.pathname}):c.auth.signInWithOtp({email:mail,options:{shouldCreateUser:true,emailRedirectTo:location.origin+location.pathname}});
function draw(){
  const b=$('accBody');let h='';
  const note=msg?`<p class="accMsg${good?' ok':''}">${esc(msg)}</p>`:'';
  clearInterval(tick);clearInterval(demoT);
  $('accTl').textContent=user&&!anon()?'Mon compte':'Espace membre';$('acc').classList.toggle('accIn',!!user&&!anon()&&!view);
  if(!ON){
    h=`<h2 class="accH">Votre compte<br>Tee Line</h2><p>Les comptes arrivent bientôt. L'app reste entièrement utilisable sans compte : vos parties restent dans ce téléphone.</p>`;
  }else if((!user||anon())&&view==='code'){
    h=`<h2 class="accH">Code envoyé</h2>
    <p class="accTxt">à <b>${esc(mail)}</b></p>
    <label class="accBoxes"><input id="accCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="Code à 6 chiffres reçu par email">${'<span></span>'.repeat(6)}</label>
    ${note}<button id="accOk" class="big" hidden>Valider</button>
    <div class="accLinks"><button id="accBack" class="accLink">Changer d'adresse</button><button id="accRe" class="accLink"></button></div>`;
  }else if((!user||anon())&&garde){
    h=`<h2 class="accH">Devenez membre<br>Tee Line</h2>
    <div class="accGarde"><b>${esc(garde.coups)}</b>${garde.ecart?`<em>${esc(garde.ecart)}</em>`:''}<span>${esc(garde.golf||'')}</span></div>
    <p class="accTxt">Gratuitement, en un clic : votre partie est gardée.</p>
    <input id="accMail" type="email" inputmode="email" autocomplete="email" placeholder="vous@exemple.fr" value="${esc(mail)}" aria-label="Adresse email">
    ${note}<button id="accSend" class="big">Recevoir le code ›</button>
    <p class="accSmall accFoot">Un code à 6 chiffres arrive par email. Jamais de mot de passe.</p>`;
  }else if(!user||anon()){
    h=`<div class="accLog"><label class="accLab" for="accMail">E-mail</label>
    <input id="accMail" type="email" inputmode="email" autocomplete="email" placeholder="prenom@exemple.fr" value="${esc(mail)}">
    ${note}<button id="accSend" class="big">Recevoir le code</button>
    ${APPLE?`<button id="accApple" class="big alt">Se connecter avec Apple</button>`:''}
    ${PASSKEY?`<button id="accPk" class="big alt">${ic('face',20,1.6)} Face ID</button>`:''}
    <p class="accSmall accFoot">Code à 6 chiffres par e-mail. <a href="confidentialite.html" target="_blank">Vos données</a></p></div>`;
  }else if(view==='face'){
    h=`<h2 class="accH">Bienvenue${prof?.pseudo?', '+esc(prof.pseudo):''}</h2>
    <div class="accFace">${ic('face',84,1.1)}<b>Activer Face ID</b><p>La prochaine fois, entrez d'un regard, sans email ni code.</p></div>
    ${note}<button id="accAddPk" class="big">${ic('face',20)} Activer Face ID</button>
    <button id="accLater" class="ghost">Plus tard</button>
    <p class="accSmall" style="text-align:center">Votre visage ne quitte jamais le téléphone.</p>`;
  }else if(view==='del'){
    const L=[['Votre compte et votre pseudo',1],[guests.length?`Vos invités (${guests.map(g=>g.pseudo).join(', ')})`:'Vos invités',1],['Vos parties et leurs coups en ligne',1],['Votre clé Face ID',1],['Les parties gardées dans ce téléphone',0]];
    h=`<div class="accDelBox"><p class="lab accDanger">Action définitive</p><h2 class="accH" style="margin-top:4px">Supprimer<br>le compte ?</h2>
    <div class="accDelL">${L.map(([t,d])=>`<div>${ic(d?'trash':'phone',17)}<span>${esc(t)}</span><b class="${d?'d':''}">${d?'Effacé':'Gardé'}</b></div>`).join('')}</div>
    <p class="accTxt">Pour confirmer, tapez <b>SUPPRIMER</b> :</p>
    <input id="accDelTx" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Tapez SUPPRIMER pour confirmer">
    ${note}<button id="accDelOk" class="big danger" disabled>${ic('trash',18)} Supprimer définitivement</button>
    <button id="accDelNo" class="ghost">Annuler</button></div>`;
  }else if(view==='bug'){
    h=`<h2 class="accH">Signaler un problème</h2>
    <textarea id="accBugT" class="accBugT" maxlength="2000" rows="6" placeholder="Ce qui ne va pas, ou une idée">${esc(bugTxt)}</textarea>
    ${note}<button id="accBugOk" class="big">Envoyer</button><button id="accHome" class="ghost">Annuler</button>
    ${peutContribuer()?`<button id="accCtb" class="accLine accCtbL">${GEO(20,'#e4572e')}<span>Devenir contributeur</span><em></em>${ic('chev',17)}</button>`:''}`;
  }else if(view==='ctb'){
    const st=cand?.statut;
    h=`<h2 class="accH">Devenir<br>contributeur</h2>${demo()}
    <p class="accTxt accCtbT">Vous placez les départs et les drapeaux du jour. Les fonctions abonné vous sont offertes.</p>
    ${st==='attente'?`<div class="accCtbW"><i></i><span><b>Demande envoyée</b><small>Notre réponse arrivera ici.</small></span></div>${note}<button id="accHome" class="ghost">Retour</button>`
     :`${st==='refusee'?`<div class="accCtbW non"><span><b>Demande non retenue</b><small>Vous pouvez redemander plus tard.</small></span></div>`:''}
    ${note}<button id="accCtbOk" class="big">${st==='refusee'?'Redemander':'Demander'}</button><button id="accHome" class="ghost">Plus tard</button>`}`;
  }else if(view==='sty'){
    const cur=styleChoisi();
    h=`<h2 class="accH">Style de la carte</h2><div class="accSty">${STYLES.map(s=>`<button type="button" class="accStyR" data-sty="${s.id}" aria-pressed="${s.id===cur}"><span class="accStyI"><img src="img/styles/${s.id}.jpg" alt="" width="124" height="90"></span><span class="accStyT"><b>${esc(s.nom)}</b><small>${esc(s.desc)}</small></span><i class="accStyB"></i></button>`).join('')}</div>`;
  }else if(view==='ps'){
    h=`<h2 class="accH">Pseudo</h2><p class="accTxt">Le nom affiché aux autres joueurs. Votre email n'est jamais montré.</p>
    <input id="accPseudo" maxlength="30" autocomplete="nickname" placeholder="Votre nom de joueur" value="${esc(prof?.pseudo||'')}">
    ${note}<button id="accPsOk" class="big">Enregistrer</button><button id="accHome" class="ghost">Annuler</button>`;
  }else if(view==='inv'){
    h=`<h2 class="accH">Invités</h2><p class="accTxt">Des joueurs sans compte que vous pourrez ajouter à vos parties.</p>
    <div class="accGuests">${guests.map(g=>`<div class="accRow"><span>${esc(g.pseudo)}</span><button data-gdel="${g.id}" aria-label="Retirer ${esc(g.pseudo)}">Retirer</button></div>`).join('')||'<p class="accSmall">Aucun invité pour l\'instant.</p>'}</div>
    <div class="accRow"><input id="accGuest" maxlength="30" placeholder="Nom de l'invité"><button id="accGAdd">Ajouter</button></div>
    ${note}<button id="accHome" class="ghost">‹ Retour au compte</button>`;
  }else{
    const ty=prof?.type_compte||'gratuit',inv=estAbonne(profilLocal());
    
    const wait=Object.values(enAttenteMoi()).length;
    
    const vip=!!prof?.contributeur,mst=ty==='master';
    const rv=rel||[],nv=rv.filter(x=>x.statut==='valide').length,na=rv.filter(x=>x.statut==='attente').length,nn=rv.filter(x=>x.statut!=='attente'&&!x.vu_le).length;
    
    const vd=prof?.vip_depuis?new Date(prof.vip_depuis).toLocaleDateString('fr-FR',{month:'short',year:'numeric'}):'';
    const st=mst?['master','Master']:vip?['vip','VIP']:ty==='abonne'?['abonne','Abonné']:['','Gratuit'],ini=[...(prof?.pseudo||'?').trim()][0]?.toUpperCase()||'?';
    const dep=(vip&&!mst&&vd?vd:depuis()).replace('.','').toUpperCase();
    const li=(id,l,v='',chev=true,cls='')=>`<button ${id?`id="${id}"`:''} type="button" class="accLine${cls}"><span>${l}</span><em>${v}</em>${chev?'<i class="accCh"></i>':''}</button>`;
    // interrupteur carré : toute la ligne se touche (52 pt de haut), l'état est lu par VoiceOver (role switch)
    const sw=(id,l,on,sub='')=>`<button id="${id}" type="button" role="switch" aria-checked="${!!on}" class="accLine accSw${sub?' accSw2':''}"><span>${l}${sub?`<small>${sub}</small>`:''}</span><i class="accTg" aria-hidden="true"></i></button>`;
    const sec=(t,rows)=>`<section class="accGrp" aria-label="${t}"><h3 class="accSec">${t}</h3>${rows}</section>`;
    const nT=na+nRet+nCand;
    const tete=`<div class="accMe ${st[0]}"><span class="accIni">${esc(ini)}</span><span class="accWho"><b>${esc(prof?.pseudo||'Sans pseudo')}</b><span class="accSt">${st[0]?`<i>${st[1]}</i>`:`${st[1]}${dep?' · ':''}`}${dep?`<span>Depuis ${esc(dep)}</span>`:''}</span></span></div>`;
    const rSty=li('accSty','Style de la carte',esc(STY[styleChoisi()].nom));
    const rSv=sw('accSv','Survol au début des trous',survolActif());
    const rCtb=mst?li('accVM','Espace master',nT?String(nT):'',true,' acc'):vip?li('accVR','Mes relevés',String(nv+na)+(nn?` · ${nn} nouveau${nn>1?'x':''}`:'')):'';
    const rPs=li('accPs','Pseudo',esc(prof?.pseudo||'À choisir'));
    const rBug=li('accBug','Signaler un problème');
    const rConf=`<a class="accLine" href="confidentialite.html" target="_blank"><span>Confidentialité</span><em></em><i class="accCh"></i></a>`;
    const pied=`${wait?`<p class="accSmall accWait">${wait} partie${wait>1?'s':''} en attente d'envoi : elle${wait>1?'s':''} partir${wait>1?'ont':'a'} dès que le réseau revient.</p>`:''}
    ${note}<button id="accOut" type="button" class="accOutB">Se déconnecter</button>
    <button id="accDel" type="button" class="accDelBtn">Supprimer mon compte</button>`;
    // Face ID : un interrupteur qui enregistre la clé au premier toucher ; une fois activé il reste activé (on ne sait pas encore la retirer)
    const rPk=PASSKEY?sw(keys.length?'accPkOn':'accAddPk','Face ID',keys.length)+(pkInfo&&keys.length?`<p class="accHint" role="status">Face ID est activé sur ce téléphone. On ne peut pas encore le retirer depuis l'app.</p>`:''):'';
    h=`${tete}
    <div class="accPortes">
    <button id="accMP" type="button" class="accPorte">${ic('list',26,1.3)}<i class="accCh"></i><b>Historique<br>des parties</b>${wait?'<em>En attente</em>':''}</button>
    <button id="accST" type="button" class="accPorte">${ic('chart',26,1.3)}<i class="accCh"></i><b>Statistiques</b></button>
    </div>
    <div class="accLines accB">
    ${sec('Carte',rSty+rSv)}
    ${rCtb?sec(mst?'Master':'Contribution',rCtb):''}
    ${sec('Compte',rPs+rPk)}
    ${sec('Aide',rBug+rConf)}
    <div class="accDbl b"></div></div>
    ${pied}`;
  }
  b.innerHTML=h;b.classList.toggle('busy',busy);b.parentElement.scrollTop=0;
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
  on('accSend',()=>act(async()=>{
    mail=($('accMail').value||'').trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)){msg="Adresse email invalide.";return;}
    const c=await client();const {error}=await envoiCode(c);
    if(error)throw error;sentAt=Date.now();view='code';}));
  on('accBack',()=>{view='';msg='';draw();});
  const ci=$('accCode');
  if(ci){const sp=[...b.querySelectorAll('.accBoxes span')];
    const paint=()=>{ci.value=ci.value.replace(/\D/g,'').slice(0,6);sp.forEach((e,i)=>{e.textContent=ci.value[i]||'';e.classList.toggle('cur',i===Math.min(ci.value.length,5)&&document.activeElement===ci);});};
    ci.oninput=()=>{paint();if(ci.value.length===6)$('accOk').click();};ci.onfocus=ci.onblur=paint;paint();setTimeout(()=>ci.focus(),60);
    const re=$('accRe'),upd=()=>{const r=60-Math.floor((Date.now()-sentAt)/1000);re.disabled=r>0;re.textContent=r>0?`Renvoyer dans 0:${String(r).padStart(2,'0')}`:'Renvoyer le code';};
    upd();tick=setInterval(upd,1000);
    re.onclick=()=>act(async()=>{const c=await client();const {error}=await envoiCode(c);if(error)throw error;sentAt=Date.now();msg='Nouveau code envoyé.';good=true;});}
  on('accOk',()=>act(async()=>{
    const code=($('accCode').value||'').replace(/\D/g,'');
    if(code.length<6){msg="Entrez le code à 6 chiffres reçu par email.";return;}
    const c=await client();const {error}=await c.auth.verifyOtp({email:mail,token:code,type:anon()?'email_change':'email'});
    if(error)throw error;await refresh();
    if(user&&!anon()&&!prof?.pseudo){ // nouveau membre : pseudo tiré de l'email, modifiable ensuite
      const p=(mail.split('@')[0].split(/[._+\-]/)[0]||'Joueur').slice(0,20),ps=p[0].toUpperCase()+p.slice(1);
      try{const r=await c.from('profils').update({pseudo:ps}).eq('id',user.id);if(!r.error)await refresh();}catch(e){}}
    if(garde){garde=null;msg='Votre partie est rangée dans « Historique des parties ».';good=true;}
    view=PASSKEY&&c.auth.passkey&&!keys.length?'face':'';}));
  on('accPk',()=>act(async()=>{const c=await client();const {error}=await c.auth.signInWithPasskey();if(error)throw error;view='';await refresh();}));
  on('accApple',()=>act(async()=>{const c=await client();const {error}=await c.auth.signInWithOAuth({provider:'apple',options:{redirectTo:location.href.split('#')[0]}});if(error)throw error;}));
  on('accAddPk',()=>act(async()=>{const c=await client();const {error}=await c.auth.registerPasskey();if(error)throw error;view='';await refresh();msg='Face ID est activé sur ce téléphone.';good=true;}));
  on('accLater',()=>{view='';msg='';draw();});
  on('accHome',()=>{view='';msg='';draw();});
  on('accPs',()=>{view='ps';msg='';draw();});
  on('accSty',()=>{view='sty';msg='';draw();});
  on('accSv',()=>{choisirSurvol(!survolActif());$('accSv').setAttribute('aria-checked',survolActif());}); // l'interrupteur bascule sur place, la page ne remonte pas
  on('accPkOn',()=>{pkInfo=!pkInfo;const y=$('acc').scrollTop;draw();$('acc').scrollTop=y;}); // Face ID déjà activé : on explique qu'il reste activé
  b.querySelectorAll('[data-sty]').forEach(x=>x.onclick=()=>{choisirStyle(x.dataset.sty);draw();});
  on('accInv',()=>{view='inv';msg='';draw();});
  on('accBug',()=>{view='bug';msg='';draw();});
  on('accCtb',()=>{view='ctb';msg='';demoI=0;draw();});
  if($('accDemo')){$('accDemo').onclick=()=>{clearInterval(demoT);demoGo(demoI+1);};b.querySelectorAll('[data-dm]').forEach(x=>x.onclick=()=>{clearInterval(demoT);demoGo(+x.dataset.dm);});
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)demoT=setInterval(()=>{if($('acc').hidden)return clearInterval(demoT);demoGo(demoI+1);},3200);}
  on('accCtbOk',()=>act(async()=>{const c=await client();const {data,error}=await c.rpc('demander_contributeur');if(error)throw error;
    if(data==='acceptee'){await refresh();view='';return;}cand={statut:'attente',cree_le:new Date().toISOString()};}));
  const bt=$('accBugT');if(bt){bt.oninput=()=>{bugTxt=bt.value;};setTimeout(()=>bt.focus(),60);}
  on('accBugOk',()=>act(async()=>{const t=($('accBugT').value||'').trim();if(!t){msg='Écrivez quelques mots.';return;}
    const ctx=[window.TEE_CID||'',(navigator.userAgent.match(/iPhone OS [\d_]+|Android [\d.]+/)||[''])[0].replace(/_/g,'.'),(document.querySelector('script[data-v]')?.dataset.v)||''].filter(Boolean).join(' · ');
    const c=await client();const {error}=await c.from('retours').insert({auteur:user.id,texte:t.slice(0,2000),contexte:ctx.slice(0,300)||null});if(error)throw error;
    bugTxt='';view='';msg='Merci, c’est envoyé.';good=true;}));
  on('accPsOk',()=>act(async()=>{const p=$('accPseudo').value.trim();if(!p){msg="Choisissez un pseudo.";return;}
    const c=await client();const {error}=await c.from('profils').update({pseudo:p}).eq('id',user.id);if(error)throw error;await refresh();view='';}));
  on('accGAdd',()=>act(async()=>{const p=$('accGuest').value.trim();if(!p)return;const c=await client();
    const {error}=await c.from('invites').insert({hote:user.id,pseudo:p});if(error)throw error;await refresh();}));
  b.querySelectorAll('[data-gdel]').forEach(x=>x.onclick=()=>act(async()=>{const c=await client();
    const {error}=await c.from('invites').delete().eq('id',x.dataset.gdel);if(error)throw error;await refresh();}));
  on('accOut',()=>act(async()=>{const c=await client();await c.auth.signOut();view='';await refresh();}));
  on('accDel',()=>{view='del';msg='';draw();});
  // la fenêtre suivante s'ouvre avant que le compte se ferme : Précédent y ramène (nav.js)
  const puis=p=>p.then(()=>{$('acc').hidden=true;});
  on('accMP',()=>puis(import('./mesparties.js').then(m=>{m.ouvrir();})));
  on('accST',()=>puis(import('./statistiques.js').then(m=>{m.ouvrir();})).catch(()=>{msg='Les statistiques arrivent bientôt.';good=true;draw();}));
  on('accVM',()=>puis(import('./vip.js').then(m=>{const dem=(rel||[]).some(x=>x.statut==='attente');m.ouvrirMaster({joueurs:!dem&&nCand>0,retours:!dem&&!nCand&&nRet>0,nbRet:nRet,nbCand:nCand});})));
  on('accVR',()=>puis(import('./vip.js').then(m=>{m.ouvrirMesReleves();})));
  on('accDelNo',()=>{view='';msg='';draw();});
  const dt=$('accDelTx');if(dt)dt.oninput=()=>{$('accDelOk').disabled=dt.value.trim().toUpperCase()!=='SUPPRIMER';};
  on('accDelOk',()=>act(async()=>{if(($('accDelTx')?.value||'').trim().toUpperCase()!=='SUPPRIMER')return;const c=await client();const {error}=await c.rpc('supprimer_mon_compte');if(error)throw error;
    await c.auth.signOut({scope:'local'});view='';await refresh();msg="Votre compte a été supprimé.";good=true;}));
}
function enAttenteMoi(){try{const o=JSON.parse(localStorage.getItem('tee.envoi.v1'))||{};return Object.fromEntries(Object.entries(o).filter(([,e])=>e.owner===user?.id));}catch(e){return {};}}
addEventListener('tee:envoi',()=>{if($('acc').hidden||!user||busy)return;draw();});
// fin de partie sans compte : ouvre directement « Devenez membre » (la partie est rangée dans le compte à la connexion)
export function devenirMembre(info){garde=info||{};view='';open();}
async function open(){
  $('acc').hidden=false;msg='';pkInfo=false;
  if(ON&&(!sb||user)){busy=true;draw();try{await refresh();}catch(e){msg=errFr(e);}busy=false;} // relit le compte à chaque ouverture
  draw();
}
$('accX').onclick=()=>{garde=null;if(user&&view==='ctb'){view='bug';msg='';draw();}else if(user&&view&&view!=='face'){view='';msg='';draw();}else{$('acc').hidden=true;view=view==='code'?'code':'';}};
document.querySelectorAll('.acctBtn').forEach(b=>b.onclick=open);
document.querySelectorAll('.hStat').forEach(b=>b.onclick=()=>import('./statistiques.js').then(m=>m.ouvrir()));
labels();
// retour depuis le lien de l'email : la session arrive dans l'adresse de la page
const fromLink=/access_token=|[?&]code=|error_description=/.test(location.hash+location.search);
if(ON&&(hasSession()||fromLink||window.__teeMock))refresh().then(()=>{if(fromLink&&user)open();}).catch(()=>{});
