// Tee Line : jouer à plusieurs (chantier 5).
// L'hôte (tout membre, pas un invité sans compte) crée la partie et montre un QR code / un code à 4 chiffres.
// Les autres rejoignent avec leur compte, ou comme invité (connexion anonyme, aucun email).
// Chacun note ses coups sur son téléphone ; un résumé (scores, trou, dernier coup) est partagé en direct.
// Hors ligne : le dernier résumé est gardé et repart dès que le réseau revient.
import {ON,client,rafraichir} from './compte.js';
import {profilLocal,setProfilLocal,court,CLUB} from './clubs.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const COULEURS=['#ff4d6d','#3ba7ff','#ffb020','#9b5cff','#00c2a8','#ff7a2f','#e84393'];
const TEEC={white:'#ffffff',yellow:'#ffd43b',blue:'#2f7df0',red:'#ef3e32',orange:'#ff8c1a',black:'#2b2a26'};
const TEEN={white:'Blanc',yellow:'Jaune',blue:'Bleu',red:'Rouge',orange:'Orange',black:'Noir'};
const PASSKEY=!!window.PublicKeyCredential;
const POLL=window.__teePoll||20000, VIEUX=window.__teeVieux||3*60*1000;
let ctx={};            // réglé par la carte : parcours, pars, nh, autres(), stats()
export const regler=o=>Object.assign(ctx,o);

/* ---------- petits outils ---------- */
const sq=(t,s=11)=>t?`<i class="mjSq" style="width:${s}px;height:${s}px;background:${TEEC[t]||'#ccc'}"></i>`:'';
const dot=(j,s=30)=>`<span class="mjDot" style="width:${s}px;height:${s}px;background:${esc(j.couleur)};font-size:${Math.round(s*.44)}px">${esc((j.prenom||'?')[0].toUpperCase())}</span>`;
const vs=v=>v==null?'–':v>0?'+'+v:v<0?'−'+(-v):'E';
const ordreTrous=(deb,nh)=>Array.from({length:nh},(_,i)=>((deb||1)-1+i)%nh+1);
function errFr(e){const m=((e&&(e.code||e.error_code||''))+' '+(e&&e.message||'')).toLowerCase();
  if(/anonymous_provider_disabled|anonymous sign-ins are disabled/.test(m))return "Les invités ne sont pas encore activés sur le serveur Tee Line.";
  if(/code inconnu|p0002/.test(m))return "Ce code ne correspond à aucune partie en attente de départ.";
  if(/complète|53400/.test(m))return "La partie est complète (4 joueurs).";
  if(/réservé|42501/.test(m))return "Créer une partie à plusieurs est réservé aux membres Tee Line.";
  if(/email_exists|already been registered|already registered/.test(m))return "Cette adresse a déjà un compte Tee Line. Votre partie d'invité reste dans ce téléphone.";
  if(/rate|429|too_many|over_email/.test(m))return "Trop de demandes. Attendez une minute puis réessayez.";
  if(/not.?authorized|not allowed/.test(m))return "Cette adresse ne peut pas encore recevoir d'email (phase de test).";
  if(/expired|invalid|otp|token/.test(m))return "Code incorrect ou expiré.";
  if(/manual_linking|linking/.test(m))return "Garder la partie n'est pas encore activé sur le serveur.";
  return "Ça n'a pas marché. Vérifiez la connexion internet et réessayez.";}
async function moiId(){const c=await client();const {data}=await c.auth.getSession();return data?.session?.user||null;}
const lienPartie=code=>location.origin+location.pathname+'?j='+code;

/* ---------- styles (tout le module en un bloc) ---------- */
const css=`
#mj{position:fixed;inset:0;z-index:45;background:var(--pp);color:var(--ik);overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:"IBM Plex Sans Condensed",sans-serif}
#mj[hidden],#mjBand[hidden],#mjBulle[hidden]{display:none}
#mj.att{background:transparent;pointer-events:none;overflow:hidden}
#mj.att>*{pointer-events:auto}
.mjPg{width:min(460px,100%);margin:0 auto;min-height:100%;position:relative;padding:env(safe-area-inset-top) 0 calc(100px + env(safe-area-inset-bottom))}
.mjTop{height:52px;border-bottom:1px solid var(--ik);display:flex;align-items:center;gap:8px;padding:0 10px 0 6px;position:sticky;top:0;background:var(--pp);z-index:2}
.mjTop b{font:600 21px "IBM Plex Mono",monospace;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mjTop small{font:600 11px "IBM Plex Sans Condensed";letter-spacing:.1em;text-transform:uppercase;color:var(--mu);white-space:nowrap}
.mjTop button{min-width:44px;min-height:44px;border:0;background:none;color:var(--ik);font:600 24px "IBM Plex Mono",monospace;padding:0}
.mjTop button.t{font:600 11.5px "IBM Plex Sans Condensed";letter-spacing:.1em;text-transform:uppercase;border:1px solid var(--ik);min-height:34px;padding:0 10px}
.mjPad{padding:14px 16px}
.mjLab{font:600 10.5px "IBM Plex Sans Condensed";letter-spacing:.12em;text-transform:uppercase;color:var(--mu)}
.mjNote{font-size:13.5px;color:var(--mu);line-height:1.4;margin:0}
.mjMono{font-family:"IBM Plex Mono",monospace}
.mjDot{flex:none;display:inline-grid;place-items:center;border-radius:50%;color:#fff;font-family:"IBM Plex Mono",monospace;font-weight:600;border:2px solid var(--pp);box-shadow:0 0 0 1.2px var(--ik)}
.mjDot.vide{background:transparent!important;box-shadow:none;border:1.5px dashed var(--mu);color:var(--mu)}
.mjSq{display:inline-block;border:1.2px solid #2b2a26;vertical-align:-1px;margin-right:4px}
.mjRow{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--ln)}
.mjNm{font:600 17px "IBM Plex Sans Condensed"}.mjSub{font-size:12.5px;color:var(--mu)}
.mjTag{font:600 10px "IBM Plex Sans Condensed";letter-spacing:.1em;text-transform:uppercase;border:1.2px solid var(--ik);padding:2px 6px;white-space:nowrap}
.mjTag.m{border-color:var(--mu);color:var(--mu)}
.mjQr{background:#ece4d2;border:1px solid var(--ik);padding:9px;flex:none}
.mjQr svg{display:block;width:100%;height:auto}
.mjBtn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:54px;border:0;background:var(--ik);color:var(--pp);font:600 15px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;cursor:pointer}
.mjBtn.o{background:transparent;color:var(--ik);border:1px solid var(--ik)}
.mjBtn:disabled{opacity:.45}
.mjBtn:hover{background:var(--ik)}.mjBtn.o:hover{background:transparent}
.mjBtn .k{background:var(--ac);color:#fff;padding:2px 7px;letter-spacing:.04em}
.mjBas{position:fixed;left:0;right:0;bottom:0;padding:12px 16px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--pp) 18px);display:grid;gap:10px;width:min(460px,100%);margin:0 auto}
.mjLien{background:none;border:0;color:var(--ik);text-decoration:underline;font:500 14.5px "IBM Plex Sans Condensed";min-height:40px}
.mjMsg{margin:10px 0 0;font-size:14px;color:var(--ac);font-weight:600}
.mjIn{width:100%;border:0;border-bottom:2px solid var(--ik);background:transparent;color:var(--ik);font:600 24px "IBM Plex Mono",monospace;padding:8px 0;border-radius:0;outline:none}
.mjIn:focus{border-bottom-color:var(--ac)}
.mjTees{display:flex;gap:6px;margin-top:8px}
.mjTees button{flex:1;min-height:58px;border:1px solid var(--ik);background:transparent;color:var(--ik);display:grid;justify-items:center;align-content:center;gap:2px;font:600 13px "IBM Plex Sans Condensed";padding:4px 0}
.mjTees button.sel{border:2.5px solid var(--ac);background:rgba(228,87,46,.08)}
.mjTees small{font:500 10.5px "IBM Plex Mono",monospace;color:var(--mu)}
.mjCols{display:flex;gap:12px;margin-top:10px}
.mjCols button{width:42px;height:42px;min-height:42px;border-radius:50%!important;border:3px solid var(--pp);box-shadow:0 0 0 1.2px var(--ik);padding:0}
.mjCols button.sel{box-shadow:0 0 0 2.5px var(--ac)}
.mjBox{border:1px solid var(--ik);display:grid;grid-template-columns:1fr 1fr}
.mjBox>div{padding:10px 12px}.mjBox>div+div{border-left:1px solid var(--ln)}
.mjBox b{font-size:17px;display:block}
.mjCode{display:flex;gap:10px;margin-top:10px;position:relative}
.mjCode span{flex:1;height:64px;border:1px solid var(--ik);display:grid;place-items:center;font:600 34px "IBM Plex Mono",monospace}
.mjCode span.cur{box-shadow:inset 0 -4px 0 var(--ac)}
.mjCode input{position:absolute;inset:0;opacity:0;font-size:16px}
.mjCam{position:relative;height:300px;background:#2b2f27;overflow:hidden}
.mjCam video{width:100%;height:100%;object-fit:cover}
.mjCam i{position:absolute;width:44px;height:44px;border:4px solid #ece4d2}
.mjCam p{position:absolute;left:0;right:0;bottom:10px;text-align:center;color:#ece4d2;font-size:14.5px;margin:0}
.mjSheet{position:fixed;left:0;right:0;bottom:0;background:var(--pp);border-top:1px solid var(--ik);box-shadow:0 -8px 30px rgba(0,0,0,.18);padding:10px 16px calc(16px + env(safe-area-inset-bottom));width:min(460px,100%);margin:0 auto}
.mjBan{position:fixed;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top));background:var(--ik);color:var(--pp);padding:12px 14px;display:flex;align-items:center;gap:10px;font-weight:600;font-size:15px;max-width:436px;margin:0 auto}
.mjBan i{width:10px;height:10px;border-radius:50%;background:var(--ac);animation:mjPulse 1.4s infinite}
@keyframes mjPulse{50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){.mjBan i{animation:none}}
.mjGrid4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:center}
.mjGrid4 .mjNm{font-size:15px;margin-top:6px}.mjGrid4 .mjSub{font-size:11.5px}
#mjBand{position:fixed;left:0;right:0;top:calc(56px + env(safe-area-inset-top));height:50px;z-index:4;background:color-mix(in srgb,var(--pp) 94%,transparent);border-bottom:1px solid var(--ln);display:flex;align-items:stretch;padding:0 8px;gap:2px;cursor:pointer}
#mjBand>div{flex:1;display:flex;align-items:center;gap:6px;padding:0 3px;min-width:0}
#mjBand>div.moi{box-shadow:inset 0 -3px 0 var(--ac)}
#mjBand b{font:600 15.5px "IBM Plex Mono",monospace;display:block;line-height:1.1}
#mjBand small{font-size:10.5px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
#mjBand small.off{color:#c2410c}
#mjBulle{position:fixed;left:12px;right:12px;top:calc(114px + env(safe-area-inset-top));z-index:6;background:var(--ik);color:var(--pp);padding:10px 12px;display:flex;align-items:center;gap:10px;font:600 14px "IBM Plex Sans Condensed";max-width:520px;margin:0 auto;box-shadow:0 8px 24px rgba(0,0,0,.25)}
#mjBulle em{font-style:normal;color:var(--ac);font-family:"IBM Plex Mono",monospace}
#mjBulle small{margin-left:auto;color:var(--mu);font-size:12px}
.mjLb{display:flex;align-items:center;padding:13px 16px;border-bottom:1px solid var(--ln)}
.mjLb.moi{background:rgba(228,87,46,.08)}
.mjPast{display:flex;gap:3px;margin-top:5px;flex-wrap:wrap}
.mjPast span{width:16px;height:16px;font:600 10px/16px "IBM Plex Mono",monospace;text-align:center;color:#2b2a26}
.mjPast .b{background:var(--ac);color:#fff;border-radius:50%}.mjPast .p{background:#bfd48c}.mjPast .o{background:#d9d0bb}.mjPast .d{background:#2b2a26;color:#ece4d2}
.mjHead{background:var(--ik);color:var(--pp);display:flex;padding:8px 16px;font:600 11px "IBM Plex Sans Condensed";letter-spacing:.12em}
.mjTabs{position:fixed;left:0;right:0;bottom:0;height:calc(60px + env(safe-area-inset-bottom));padding-bottom:env(safe-area-inset-bottom);border-top:1px solid var(--ik);display:flex;background:var(--pp);width:min(460px,100%);margin:0 auto}
.mjTabs button{flex:1;border:0;background:none;color:var(--mu);font:600 12px "IBM Plex Sans Condensed";letter-spacing:.06em;text-transform:uppercase}
.mjTabs button.sel{color:var(--ik);box-shadow:inset 0 3px 0 var(--ac)}
table.mjSc{border-collapse:collapse;width:100%;font:600 14px "IBM Plex Mono",monospace}
.mjSc th{font:600 10.5px "IBM Plex Sans Condensed";letter-spacing:.06em;text-transform:uppercase;color:var(--mu);padding:6px 0;border-bottom:1px solid var(--ik);text-align:center}
.mjSc td{text-align:center;height:36px;border-bottom:1px solid var(--ln);padding:0}
.mjSc td:first-child,.mjSc th:first-child{text-align:left;padding-left:2px}
.mjSc .b{display:inline-grid;place-items:center;width:27px;height:27px;border-radius:50%;border:1px solid var(--ac);color:var(--ac)}
.mjSc .o{display:inline-grid;place-items:center;width:26px;height:26px;border:1.3px solid var(--ik)}
.mjSc .d{display:inline-grid;place-items:center;width:26px;height:26px;border:1.3px solid var(--ik);outline:1.3px solid var(--ik);outline-offset:2px}
.mjSc tr.cur td{background:rgba(228,87,46,.09)}
.mjSc tr.tot td{border-top:1px solid var(--ik);font-weight:600}
.mjWin{display:flex;align-items:center;gap:14px;border:1px solid var(--ik);padding:16px}
.mjKeep{margin-top:18px;border:2px solid var(--ac);padding:16px;background:rgba(228,87,46,.05)}
.mjKeep h3{font:600 22px/1.15 "IBM Plex Mono",monospace;margin:0}
.mjChk{width:26px;height:26px;border-radius:50%;background:var(--ik);color:var(--pp);display:grid;place-items:center;font:600 14px "IBM Plex Mono",monospace;flex:none}
html.mjOn body.game #mapTg{top:calc(116px + env(safe-area-inset-top))}
html.mjOn body.game #clubFab{top:calc(163px + env(safe-area-inset-top))}
html.mjOn body.game #nextTee,html.mjOn body.game .pill{top:calc(162px + env(safe-area-inset-top))!important}
html.mjOn body.game #gpsPill{top:calc(116px + env(safe-area-inset-top))!important}
html.mjOn body.game #toast{top:calc(158px + env(safe-area-inset-top))}
html.mjWait #menu{display:none}
/* ===== Lot 6 · À plusieurs (P1D), Rejoindre (P1C), attente, classement : le papier des planches ===== */
#mj{color:var(--mu);font:500 14px "IBM Plex Mono",monospace}
#mj .mjPg{padding:0 0 calc(110px + env(safe-area-inset-bottom))}
#mj .mjTop{height:auto;min-height:0;padding:var(--tS) 24px 0;border:0;gap:14px;background:var(--pp)}
#mj .mjTop::after{content:"";position:absolute;left:24px;right:24px;bottom:-24px;height:24px;background:linear-gradient(var(--pp),transparent);pointer-events:none}
#mj .mjTop button[data-x]{flex:none;width:44px;height:44px;min-width:0;min-height:0!important;box-sizing:border-box;border:1px solid var(--ik)!important;background:var(--pp)!important;color:var(--mu)!important;font:400 20px/1 "IBM Plex Mono",monospace!important;display:grid;place-items:center;padding:0!important}
#mj .mjTop b{flex:1;min-width:0;font:500 13px/1 "IBM Plex Mono",monospace!important;letter-spacing:.22em;text-transform:uppercase;color:var(--mu)}
#mj .mjTop small{font:500 11px "IBM Plex Mono",monospace;letter-spacing:.16em;color:var(--mu)}
#mj .mjTop button.t{font:500 11px "IBM Plex Mono",monospace!important;letter-spacing:.16em;min-height:0!important;height:32px}
#mj .mjPad{padding:24px 24px 0}
#mj .mjLab{font:500 11px "IBM Plex Mono",monospace!important;letter-spacing:.16em;text-transform:uppercase;color:var(--mu)}
#mj .mjNote{font:400 14px/1.4 "IBM Plex Sans Condensed",sans-serif;color:var(--mu)}
#mj .mjMsg{font:400 14px/1.4 "IBM Plex Sans Condensed",sans-serif;color:var(--ac);font-weight:400}
#mj b,#mj .mjMono{font-weight:500!important}
.mjDot{border:0!important;box-shadow:none!important;font-weight:500!important}
#mj .mjRow{gap:14px;padding:14px 0;border-bottom:1px solid rgba(43,42,38,.3)}
#mj .mjNm{font:500 14px "IBM Plex Mono",monospace!important;color:var(--ik)}
#mj .mjNm span{font:500 11px "IBM Plex Mono",monospace!important;letter-spacing:.12em;text-transform:uppercase}
#mj .mjSub{font:500 11px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--mu);margin-top:4px}
#mj .mjQr{background:var(--pp);border:1px solid var(--ik);padding:10px}
#mj .mjBas{left:0;right:0;padding:0 24px var(--bS);background:var(--pp);gap:12px}
#mj .mjBas::before{content:"";position:absolute;left:0;right:0;bottom:100%;height:24px;background:linear-gradient(transparent,var(--pp));pointer-events:none}
#mj .mjBtn{min-height:0;height:48px;font:500 12px "IBM Plex Mono",monospace!important;letter-spacing:.16em!important;border:1px solid var(--ik);background:var(--ik);color:var(--pp)}
#mj .mjBtn.o{background:transparent;color:var(--ik)}
#mj .mjBtn:disabled{opacity:1;background:transparent;color:var(--mu);border-color:var(--ln)}
#mj b.mjMono{color:var(--ik)}
#mj .mjBtn .k{background:none;color:inherit;padding:0;letter-spacing:inherit}#mj .mjBtn .k::before{content:"· "}
#mj .mjLien{font:500 11px "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:var(--mu);text-decoration:none;min-height:44px}
#mj .mjIn{border-bottom:1px solid var(--ik);font:500 20px "IBM Plex Mono",monospace;padding:10px 0}
#mj .mjIn:focus{border-bottom-color:var(--ik);box-shadow:inset 0 -1px 0 var(--ik)}
#mj .mjCode{gap:12px}
#mj .mjCode span{height:64px;font:500 34px "IBM Plex Mono",monospace;color:var(--ik)}
#mj .mjCode span.cur{box-shadow:inset 0 0 0 2px var(--ik)}
#mj .mjTees{gap:0;border:1px solid var(--ik);height:44px;box-sizing:border-box}
#mj .mjTees button{min-height:0!important;height:auto;border:0!important;border-left:1px solid var(--ln)!important;display:flex;gap:8px;align-items:center;justify-content:center;font:500 11px "IBM Plex Mono",monospace!important;letter-spacing:.12em;text-transform:uppercase;color:var(--mu)!important;background:none!important;padding:0}
#mj .mjTees button:first-child{border-left:0!important}
#mj .mjTees button.sel{border:0!important;border-left:1px solid var(--ln)!important;background:none!important;color:var(--ik)!important;box-shadow:inset 0 0 0 2px var(--ik)}
#mj .mjTees button.sel:first-child{border-left:0!important}
#mj .mjTees .mjSq{width:11px!important;height:11px!important;border-width:1px;margin:0}
#mj .mjCam{background:#2b2a26;margin:24px 24px 0;height:260px}
#mj .mjCam p{font:500 11px "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase}
#mj .mjCam i{border-width:2px}
#mj .mjHead{background:none;color:var(--mu);border-bottom:1px solid var(--ik);margin:24px 24px 0;padding:0 0 10px;font:500 11px "IBM Plex Mono",monospace;letter-spacing:.16em}
#mj .mjLb{padding:14px 0;margin:0 24px;border-bottom:1px solid rgba(43,42,38,.3)}
#mj .mjLb.moi{background:none}
#mj .mjLb div[style*="font:600 18px"]{font:500 14px "IBM Plex Mono",monospace!important;color:var(--ik)}
#mj .mjLb b.mjMono{font-size:16px!important;color:var(--ik)}
#mj .mjPast span{font-weight:500}#mj .mjPast .p{background:#d4c6a3}#mj .mjPast .o{background:#e4dac2}
#mj .mjTabs{left:24px;right:24px;bottom:var(--bS);height:36px;padding:0;border:1px solid var(--ik);width:auto;box-sizing:border-box;background:var(--pp)}
#mj .mjTabs button{min-height:0!important;border:0!important;border-left:1px solid var(--ln)!important;font:500 11px "IBM Plex Mono",monospace!important;letter-spacing:.08em;color:var(--mu)!important;background:none!important}
#mj .mjTabs button:first-child{border-left:0!important}
#mj .mjTabs button.sel{color:var(--ik)!important;box-shadow:inset 0 0 0 2px var(--ik)}
#mj table.mjSc{font:500 14px "IBM Plex Mono",monospace}
#mj .mjSc th{font:500 11px "IBM Plex Mono",monospace;letter-spacing:.12em;color:var(--mu)}
#mj .mjSc tr.cur td{background:none;box-shadow:inset 0 -2px 0 var(--ik)}
#mj .mjWin{border:0;border-top:1px solid var(--ik);border-bottom:1px solid var(--ik);padding:18px 0}
#mj .mjKeep{border:0;border-top:1px solid var(--ik);background:none;padding:18px 0 0}
#mj .mjKeep h3{font:500 13px/1 "IBM Plex Mono",monospace;letter-spacing:.22em;text-transform:uppercase;color:var(--ik)}
#mj .mjChk{border-radius:0;font-weight:500}
/* attente (invité) */
#mj .mjBan{left:24px;right:24px;top:var(--tS);height:44px;padding:0 14px;box-sizing:border-box;background:var(--pp);color:var(--ik);border:1px solid var(--ik);font:500 12px "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;max-width:none}
#mj .mjBan i{width:6px;height:6px;border-radius:0}
#mj .mjBan .mjMono{letter-spacing:.16em}
#mj .mjSheet{left:0;right:0;width:auto;box-shadow:none;background:rgba(236,228,210,.996);padding:24px 24px var(--bS)}
#mj .mjGrid4{text-align:left;gap:12px}
#mj .mjGrid4 .mjNm{font-size:13px!important;margin-top:10px}#mj .mjGrid4 .mjSub{font-size:10px}
html.mjWait #menu,html.mjWait #mTop{display:none!important}
/* en partie : la bande des joueurs sous l'en-tête, et la bulle d'un coup */
#mjBand{left:24px;right:24px;top:calc(var(--tS) + 56px);height:40px;box-sizing:border-box;padding:0;gap:0;border:1px solid var(--ik);background:rgba(236,228,210,.996)}
#mjBand>div{padding:0 8px;gap:8px;border-left:1px solid var(--ln)}#mjBand>div:first-child{border-left:0}
#mjBand>div.moi{box-shadow:inset 0 0 0 2px var(--ik)}
#mjBand .mjDot{width:18px!important;height:18px!important;font-size:9px!important}
#mjBand b{font:500 13px "IBM Plex Mono",monospace;color:var(--ik)}
#mjBand small{font:500 9px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase}
#mjBand small.off{color:var(--ac)}
html.mjOn #gMenu{z-index:7}
#mjBulle{left:24px;right:24px;top:calc(var(--tS) + 108px);background:var(--pp);color:var(--ik);border:1px solid var(--ik);padding:0 12px;min-height:40px;box-sizing:border-box;font:500 12px "IBM Plex Mono",monospace;letter-spacing:.04em;max-width:none}
#mjBulle .mjDot{width:16px!important;height:16px!important;font-size:8px!important}
#mjBulle small{font:500 10px "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const root=document.createElement('div');root.id='mj';root.hidden=true;root.setAttribute('role','dialog');document.body.appendChild(root);
const band=document.createElement('div');band.id='mjBand';band.hidden=true;document.body.appendChild(band);
const bulle=document.createElement('div');bulle.id='mjBulle';bulle.hidden=true;document.body.appendChild(bulle);

/* ---------- QR code (bibliothèque chargée à la demande) ---------- */
function script(src,glob){return window[glob]?Promise.resolve(window[glob]):new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=()=>ok(window[glob]);s.onerror=ko;document.head.appendChild(s);});}
async function qrSvg(txt){
  try{const qrcode=await script('../vendor/qrcode.js','qrcode');const q=qrcode(0,'M');q.addData(txt);q.make();const n=q.getModuleCount();let d='';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c} ${r}h1v1h-1z`;
    return `<svg viewBox="-1 -1 ${n+2} ${n+2}" shape-rendering="crispEdges" role="img" aria-label="QR code de la partie"><path d="${d}" fill="#2b2a26"/></svg>`;}
  catch(e){return '';}}

/* =====================================================================
   1. L'HÔTE : créer la partie, montrer le QR (Q2, Q1), lancer
   ===================================================================== */
let S=null;          // {salon:{...}, joueurs:[...]} dernier état connu
let moi=null;        // id du compte connecté
let chan=null,pollT=0,onChange=null;

export async function creer(o){ // o = {parcours, nom, trou, depart} → résout {id, code, trou_debut, depart, couleur} au lancement
  const couleur=COULEURS[Math.floor(Math.random()*COULEURS.length)];
  const prenom=(profilLocal()?.pseudo||'Hôte').slice(0,20);
  ouvrir(`<div class="mjPg">${top('À plusieurs','')}<div class="mjPad"><p class="mjNote">Création de la partie…</p></div></div>`);
  let r;
  try{const c=await client();const {data,error}=await c.rpc('creer_salon',{p_parcours:o.parcours,p_trou:o.trou,p_prenom:prenom,p_couleur:couleur,p_depart:o.depart});
    if(error)throw error;r=Array.isArray(data)?data[0]:data;moi=(await moiId())?.id;}
  catch(e){ouvrir(`<div class="mjPg">${top('À plusieurs','')}<div class="mjPad"><p class="mjMsg">${esc(errFr(e))}</p></div><div class="mjBas"><button class="mjBtn o" data-x>Retour</button></div></div>`);
    root.querySelector('[data-x]').onclick=fermer;return null;}
  const qr=await qrSvg(lienPartie(r.code));
  return new Promise(res=>{
    let vue='salon';
    const draw=()=>{if(!S||root.hidden)return;
      const js=S.joueurs||[],n=js.length;
      if(vue==='grand'){root.innerHTML=`<div class="mjPg">${top('À plusieurs',o.nom,'‹')}<div class="mjPad" style="padding-top:18px">
        <div style="margin:12px auto 0;width:min(320px,100%);border:1px solid var(--ik)">
          <div style="padding:20px;background:#ece4d2">${qr}</div>
          <div style="border-top:1.5px dashed var(--ik);display:flex;justify-content:space-between;align-items:center;padding:12px 16px">
            <div><div class="mjLab">Code</div><b class="mjMono" style="font-size:34px;letter-spacing:.12em">${esc(r.code)}</b></div>
            <div style="text-align:right;font-size:13px;line-height:1.35"><b>${esc(o.nom)}</b><br>départ au trou ${o.trou}<br><span style="color:var(--mu)">valable 12 h</span></div></div></div>
        <div style="display:flex;justify-content:center;gap:8px;margin-top:18px">${js.map(j=>dot(j,34)).join('')}</div></div>
        <div class="mjBas"><button class="mjBtn" data-v="salon">Salle d’attente <span class="k">${n}</span></button></div></div>`;}
      else{root.innerHTML=`<div class="mjPg">${top('À plusieurs',`${n}/4`,'×')}
        <div class="mjPad" style="display:flex;gap:18px;align-items:center;border-bottom:1px solid var(--ik);padding:24px 0;margin:0 24px">
          <div class="mjQr" data-t style="width:150px;cursor:zoom-in">${qr}</div>
          <div style="flex:1;min-width:0"><b class="mjMono" style="font-size:40px;letter-spacing:.1em;line-height:1.1">${esc(r.code)}</b>
          <div class="mjSub" style="margin-top:10px;line-height:1.6">${esc(o.nom)}<br>Trou ${o.trou}</div></div></div>
        <div class="mjPad" style="padding-top:4px">${js.map(j=>ligne(j)).join('')}
</div>
        <div class="mjBas"><button class="mjBtn" data-go ${n<2?'disabled':''}>${n<2?'En attente d’un joueur':`Lancer la partie <span class="k">${n} joueurs</span>`}</button></div></div>`;}
      root.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{vue=b.dataset.v;draw();});
      const t=root.querySelector('[data-t]');if(t)t.onclick=()=>{vue='grand';draw();};
      const x=root.querySelector('[data-x]');if(x)x.onclick=()=>{if(vue==='grand'){vue='salon';draw();return;}
        arreter();client().then(c=>c.rpc('quitter_salon',{p_salon:r.id})).catch(()=>{});fermer();res(null);};
      const go=root.querySelector('[data-go]');if(go)go.onclick=async()=>{go.disabled=true;
        try{const c=await client();const {error}=await c.rpc('lancer_salon',{p_salon:r.id});if(error)throw error;}catch(e){go.disabled=false;alerte(errFr(e));return;}
        fermer();res({id:r.id,code:r.code,trou_debut:o.trou,depart:o.depart,couleur});};
    };
    S={salon:{id:r.id,code:r.code,etat:'attente',trou_debut:o.trou,hote:moi},joueurs:[{joueur:moi,prenom,couleur,depart:o.depart,ordre:1,etat:{}}]};
    draw();ecouter(r.id,draw);});
}
function ligne(j){const role=j.joueur===S?.salon?.hote?'Hôte':j.invite?'Invité·e · sans compte':'Compte Tee Line';
  return `<div class="mjRow">${dot(j,30)}<div style="flex:1;min-width:0"><div class="mjNm">${esc(j.prenom)}${j.joueur===moi?' <span style="color:var(--mu);font-size:13px;font-weight:500">(vous)</span>':''}</div>${j.joueur===S?.salon?.hote?'<div class="mjSub">hôte</div>':''}</div></div>`;}
const IX={'‹':'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>','×':'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>'};
function top(t,sub,x='×',btn){return `<div class="mjTop"><button data-x aria-label="${x==='‹'?'Retour':'Fermer'}">${IX[x]||x}</button><b>${esc(t)}</b>${btn?`<button class="t" data-t>${esc(btn)}</button>`:`<small>${esc(sub||'')}</small>`}</div>`;}
function ouvrir(h,cls=''){root.className=cls;root.innerHTML=h;root.hidden=false;root.scrollTop=0;}
function fermer(){root.hidden=true;root.className='';root.innerHTML='';document.documentElement.classList.remove('mjWait');stopCam();}
function alerte(t){const m=root.querySelector('.mjMsg')||Object.assign(document.createElement('p'),{className:'mjMsg'});m.textContent=t;(root.querySelector('.mjPad')||root).appendChild(m);}

/* ---------- direct : Realtime + relecture régulière (filet de sécurité) ---------- */
let vuJson='';
async function relire(id){try{const c=await client();const {data,error}=await c.rpc('etat_salon',{p_salon:id});if(error)throw error;
  if(data){const j=JSON.stringify(data);if(j===vuJson)return;vuJson=j;S=propre(data);if(onChange)onChange();}}catch(e){}}
/* le résumé d'un autre joueur vient d'un autre téléphone : on le reconstruit avec des nombres et des clubs connus seulement,
   pour qu'aucun texte envoyé par quelqu'un ne puisse finir dans la page (il y est affiché sans échappement) */
const nb=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
function etatPropre(e){if(!e||typeof e!=='object')return {};const s={};
  if(e.s&&typeof e.s==='object')for(const [t,v] of Object.entries(e.s)){const n=nb(v);if(/^\d{1,2}$/.test(t)&&n!=null&&n>=0&&n<100)s[t]=Math.round(n);}
  const d=e.d&&typeof e.d==='object'?{t:nb(e.d.t),n:nb(e.d.n),c:typeof e.d.c==="string"&&Object.hasOwn(CLUB,e.d.c)?e.d.c:null,m:nb(e.d.m),x:nb(e.d.x),z:nb(e.d.z),at:nb(e.d.at),trou:e.d.trou===true}:null;
  return {s,t:nb(e.t),k:nb(e.k),f:e.f===true,d:d&&d.t!=null&&d.x!=null&&d.z!=null?d:null};}
function propre(data){const joueurs=Array.isArray(data.joueurs)?data.joueurs.map(j=>({...j,prenom:String(j.prenom||''),couleur:/^#[0-9a-fA-F]{6}$/.test(j.couleur)?j.couleur:'#888888',ordre:nb(j.ordre)||0,etat:etatPropre(j.etat)})):[];
  return {...data,joueurs};}
let relT=0;const relireBientot=id=>{clearTimeout(relT);relT=setTimeout(()=>relire(id),300);};
async function ecouter(id,fn){arreter();onChange=fn;vuJson='';relire(id);
  try{const c=await client();if(c.channel){chan=c.channel('salon-'+id)
    .on('postgres_changes',{event:'*',schema:'public',table:'salon_joueurs',filter:'salon=eq.'+id},()=>relireBientot(id))
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'salons',filter:'id=eq.'+id},()=>relireBientot(id)).subscribe();}}catch(e){}
  pollT=setInterval(()=>{if(!document.hidden)relire(id);},POLL);}
function arreter(){clearInterval(pollT);pollT=0;onChange=null;if(chan){client().then(c=>c.removeChannel&&c.removeChannel(chan)).catch(()=>{});chan=null;}}
addEventListener('online',()=>{if(S?.salon?.id&&onChange)relire(S.salon.id);envoyer();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S?.salon?.id&&onChange)relire(S.salon.id);});

/* =====================================================================
   2. REJOINDRE : code / caméra (R), invitation (G1), attente (S2)
   ===================================================================== */
// o = {code?, courses} → résout {id, code, parcours, trou_debut, etat, depart, couleur, prenom} ou null
export function rejoindre(o){return new Promise(res=>{
  const fin=v=>{stopCam();if(!v)fermer();res(v);};
  if(o.code)invitation(o.code,o.courses,fin);else saisirCode(o.courses,fin);});}

let cam=null,camT=0;
function stopCam(){clearInterval(camT);camT=0;if(cam){cam.getTracks().forEach(t=>t.stop());cam=null;}}
function saisirCode(courses,fin,msg=''){
  ouvrir(`<div class="mjPg">${top('Rejoindre','')}
    <div class="mjCam" id="mjCam" hidden><video playsinline muted></video>
      <i style="left:calc(50% - 110px);top:40px;border-right:0;border-bottom:0"></i><i style="right:calc(50% - 110px);top:40px;border-left:0;border-bottom:0"></i>
      <i style="left:calc(50% - 110px);top:216px;border-right:0;border-top:0"></i><i style="right:calc(50% - 110px);top:216px;border-left:0;border-top:0"></i>
      <p>QR de l’hôte</p></div>
    <div class="mjPad"><div class="mjLab" id="mjOu">Code</div>
      <label class="mjCode"><span></span><span></span><span></span><span></span><input id="mjC" inputmode="numeric" autocomplete="one-time-code" maxlength="4" aria-label="Code à 4 chiffres"></label>
      ${msg?`<p class="mjMsg">${esc(msg)}</p>`:''}</div>
    <div class="mjBas"><button class="mjBtn" id="mjGo" disabled>Rejoindre</button></div></div>`);
  const inp=$('mjC'),sp=[...root.querySelectorAll('.mjCode span')],go=$('mjGo');
  const paint=()=>{inp.value=inp.value.replace(/\D/g,'').slice(0,4);sp.forEach((e,i)=>{e.textContent=inp.value[i]||'';e.classList.toggle('cur',i===Math.min(inp.value.length,3));});go.disabled=inp.value.length<4;};
  inp.oninput=()=>{paint();if(inp.value.length===4)go.click();};paint();
  go.onclick=()=>{if(inp.value.length===4){stopCam();invitation(inp.value,courses,fin,true);}};
  root.querySelector('[data-x]').onclick=()=>fin(null);
  // caméra : seulement si le téléphone le permet ; sinon le code suffit
  if(navigator.mediaDevices?.getUserMedia)navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false}).then(async s=>{
    if(root.hidden||!$('mjCam')){s.getTracks().forEach(t=>t.stop());return;}
    cam=s;const box=$('mjCam'),v=box.querySelector('video');box.hidden=false;$('mjOu').textContent='Ou le code';v.srcObject=s;await v.play().catch(()=>{});
    const jsQR=await script('../vendor/jsqr.js','jsQR').catch(()=>null);if(!jsQR)return;
    const cv=document.createElement('canvas'),g=cv.getContext('2d',{willReadFrequently:true});
    camT=setInterval(()=>{if(!v.videoWidth)return;const w=480,h=Math.round(w*v.videoHeight/v.videoWidth);cv.width=w;cv.height=h;g.drawImage(v,0,0,w,h);
      const q=jsQR(g.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'dontInvert'});const m=q&&(q.data.match(/[?&]j=(\d{4})/)||q.data.match(/^(\d{4})$/));
      if(m){stopCam();invitation(m[1],courses,fin,true);}},250);}).catch(()=>{});
}

async function invitation(code,courses,fin,retour){
  ouvrir(`<div class="mjPg">${top('Rejoindre','')}<div class="mjPad"><p class="mjNote">Recherche de la partie ${esc(code)}…</p></div></div>`);
  root.querySelector('[data-x]').onclick=()=>fin(null);
  let info=null,err='';
  try{const c=await client();const {data,error}=await c.rpc('infos_salon',{p_code:code});if(error)throw error;info=Array.isArray(data)?data[0]:data;if(!info)err='Ce code ne correspond à aucune partie en attente de départ.';}
  catch(e){err=errFr(e);}
  if(!info||!courses[info.parcours]){if(retour)return saisirCode(courses,fin,err||'Partie introuvable.');
    ouvrir(`<div class="mjPg">${top('Rejoindre','')}<div class="mjPad"><p class="mjMsg">${esc(err||'Partie introuvable.')}</p></div><div class="mjBas"><button class="mjBtn o" id="mjAutre">Taper un code</button></div></div>`);
    root.querySelector('[data-x]').onclick=()=>fin(null);$('mjAutre').onclick=()=>saisirCode(courses,fin);return;}
  if(info.nb>=4){const u=await moiId().catch(()=>null);/* déjà dedans : on laisse passer */ if(!u){err='La partie est complète (4 joueurs).';}}
  const co=courses[info.parcours],tees=co.tees||['white','yellow','blue','red'];
  let prenom=(profilLocal()?.pseudo||'').slice(0,20),depart=tees.includes(co.main)?co.main:tees[0],couleur=COULEURS[Math.floor(Math.random()*6)];
  try{const m=JSON.parse(localStorage.getItem('tee.mj.moi')||'{}');if(m.prenom&&!prenom)prenom=m.prenom;if(m.depart&&tees.includes(m.depart))depart=m.depart;if(m.couleur)couleur=m.couleur;}catch(e){}
  const hote={prenom:info.hote_prenom||'Votre hôte',couleur:'#2b2a26'};
  const draw=async(msg='')=>{const u=await moiId().catch(()=>null);const anon=!u||u.is_anonymous;
    root.innerHTML=`<div class="mjPg">${top('Invitation','')}
    <div class="mjPad" style="padding-top:20px">
      <div style="display:flex;align-items:center;gap:12px">${dot(hote,46)}<div><b style="font:500 20px/1.15 'IBM Plex Mono',monospace;color:var(--ik)">${esc(hote.prenom)} vous invite</b><div class="mjSub" style="margin-top:6px">${esc(co.name)} · trou ${info.trou_debut}</div></div></div>
      <label class="mjLab" style="display:block;margin-top:24px" for="mjP">Prénom</label>
      <input id="mjP" class="mjIn" maxlength="20" autocomplete="given-name" value="${esc(prenom)}" placeholder="Prénom">
      <div class="mjLab" style="margin-top:24px">Départ</div>
      <div class="mjTees">${tees.map(t=>`<button data-tee="${t}" class="${t===depart?'sel':''}" aria-pressed="${t===depart}">${sq(t,16)}<span>${TEEN[t]}</span></button>`).join('')}</div>
      ${msg||err?`<p class="mjMsg">${esc(msg||err)}</p>`:''}</div>
    <div class="mjBas"><button class="mjBtn" id="mjJoin" ${err?'disabled':''}>Rejoindre la partie</button>${anon&&ON?'<button class="mjLien" id="mjCompte">J’ai un compte</button>':''}</div></div>`;
    const p=$('mjP');p.oninput=()=>{prenom=p.value;};
    root.querySelectorAll('[data-tee]').forEach(b=>b.onclick=()=>{depart=b.dataset.tee;root.querySelectorAll('[data-tee]').forEach(x=>{x.classList.toggle('sel',x===b);x.setAttribute('aria-pressed',x===b);});});
    root.querySelectorAll('[data-col]').forEach(b=>b.onclick=()=>{couleur=b.dataset.col;root.querySelectorAll('[data-col]').forEach(x=>x.classList.toggle('sel',x===b));});
    root.querySelector('[data-x]').onclick=()=>fin(null);
    const cp=$('mjCompte');if(cp)cp.onclick=()=>{const a=document.querySelector('.acctBtn');if(a)a.click();
      const re=()=>{removeEventListener('tee:compte',re);if(!root.hidden)draw();};addEventListener('tee:compte',re);};
    $('mjJoin').onclick=async()=>{const b=$('mjJoin');prenom=(prenom||'').trim();if(!prenom){draw('Entrez votre prénom.');return;}b.disabled=true;b.textContent='Connexion…';
      try{const c=await client();let us=await moiId();
        if(!us){const {error}=await c.auth.signInAnonymously();if(error)throw error;us=await moiId();}
        const {data,error}=await c.rpc('rejoindre_salon',{p_code:code,p_prenom:prenom,p_couleur:couleur,p_depart:depart});if(error)throw error;
        const r=Array.isArray(data)?data[0]:data;moi=us?.id;
        try{localStorage.setItem('tee.mj.moi',JSON.stringify({prenom,depart,couleur}));}catch(e){}
        rafraichir().catch(()=>{}); // le profil (même d'invité) est gardé dans le téléphone : la partie pourra être enregistrée
        fin({id:r.id,code,parcours:r.parcours,trou_debut:r.trou_debut,etat:r.etat,depart,couleur,prenom});}
      catch(e){draw(errFr(e));}};
  };
  draw();
}

// S2 : en attente du départ, côté invité ; résout quand l'hôte lance
export function attendre(j){return new Promise(res=>{
  document.documentElement.classList.add('mjWait');
  let recolore=false;
  const draw=()=>{const js=S?.joueurs||[],hote=js.find(x=>x.joueur===S?.salon?.hote);
    // même couleur qu'un joueur arrivé avant : on prend la première couleur libre (sinon tous les ronds se ressemblent)
    const mj=js.find(x=>x.joueur===moi);
    if(mj&&!recolore&&js.some(x=>x.joueur!==moi&&x.ordre<mj.ordre&&x.couleur===mj.couleur)){const libre=COULEURS.find(c=>!js.some(x=>x.couleur===c));
      if(libre){recolore=true;j.couleur=libre;mj.couleur=libre;try{const m=JSON.parse(localStorage.getItem('tee.mj.moi')||'{}');m.couleur=libre;localStorage.setItem('tee.mj.moi',JSON.stringify(m));}catch(e){}
        client().then(c=>c.rpc('rejoindre_salon',{p_code:j.code,p_prenom:j.prenom||mj.prenom,p_couleur:libre,p_depart:j.depart||mj.depart})).catch(()=>{});}}
    if(S?.salon?.etat==='jeu'||S?.salon?.etat==='fini'){arreter();fermer();res(j);return;}
    root.innerHTML=`<div class="mjBan"><i></i><span style="flex:1">En attente de ${esc(hote?.prenom||'l’hôte')}</span><span class="mjMono" style="color:var(--ac)">${esc(j.code)}</span></div>
    <div class="mjSheet"><div class="mjGrid4" style="margin-top:6px">${[0,1,2,3].map(i=>{const p=js[i];return p?`<div>${dot(p,46)}<div class="mjNm">${esc(p.prenom)}</div><div class="mjSub">${p.joueur===S.salon.hote?'hôte':p.joueur===moi?'vous':''}&nbsp;</div></div>`:'';}).join('')}</div>
      <button class="mjLien" id="mjQuit" style="margin-top:4px">Quitter la partie</button></div>`;
    $('mjQuit').onclick=()=>{arreter();client().then(c=>c.rpc('quitter_salon',{p_salon:j.id})).catch(()=>{});fermer();res(null);};};
  ouvrir('','att');S={salon:{id:j.id,etat:j.etat,code:j.code},joueurs:[]};moiId().then(u=>{moi=u?.id;});draw();ecouter(j.id,draw);});}

/* =====================================================================
   3. PENDANT LA PARTIE : bandeau (P1), bulles, ronds des autres, classement (C3), carte (C1)
   ===================================================================== */
let MJ=null,dernierVu={},finMontree=false,depuis=0;
export async function suivre(mj){MJ=mj;finMontree=!!mj.finVue;depuis=Date.now();document.documentElement.classList.add('mjOn');
  moi=(await moiId().catch(()=>null))?.id||profilLocal()?.id||moi;
  try{const p=JSON.parse(localStorage.getItem('tee.mj.pub')||'null');if(p&&p.s===mj.s)PUB=p;}catch(e){}
  ecouter(mj.s,vivant);vivant();envoyer();}
export function cacher(){MJ=null;arreter();band.hidden=true;bulle.hidden=true;document.documentElement.classList.remove('mjOn');ctx.autres?.([]);}

const pars=()=>ctx.pars||[];
function resume(j){const e=j.etat||{},s=e.s||{};let tot=0,par=0,n=0;for(const [t,v] of Object.entries(s)){tot+=v;par+=pars()[t-1]||0;n++;}
  return {tot,vsPar:n?tot-par:null,n,t:e.t,k:e.k||0,fin:!!e.f,d:e.d||null,off:!e.f&&j.maj&&Date.now()-Date.parse(j.maj)>VIEUX&&Date.now()-depuis>VIEUX};}
function classement(){const js=(S?.joueurs||[]).map(j=>j.joueur===moi&&PUB&&PUB.s===S.salon?.id?{...j,etat:PUB.etat}:j).map(j=>({...j,r:resume(j)})); // mon résumé : celui du téléphone, même pas encore envoyé
  js.sort((a,b)=>(a.r.vsPar??999)-(b.r.vsPar??999)||b.r.n-a.r.n||a.ordre-b.ordre);
  let pos=0,prev=null;js.forEach((j,i)=>{if(j.r.vsPar!==prev){pos=i+1;prev=j.r.vsPar;}j.pos=pos;});
  js.forEach(j=>{j.posTxt=(js.filter(x=>x.pos===j.pos).length>1?'T':'')+j.pos;});return js;}
function vivant(){if(!MJ||!S)return;
  // mon propre résumé, même hors ligne
  const js=classement().map(j=>j.joueur===moi?{...j,r:{...j.r,off:false}}:j);
  band.innerHTML=js.map(j=>{const r=j.r,me=j.joueur===moi,off=me?navigator.onLine===false||!!(PUB?.att&&Date.now()-PUB.t>8000):r.off;
    const mt=js.find(x=>x.joueur===moi)?.r?.t,sub=off?'● hors ligne':r.fin?'fini':r.t&&r.t!==mt?`trou ${r.t}`:'';
    return `<div class="${me?'moi':''}">${dot(j,26)}<div style="min-width:0"><b>${r.n?vs(r.vsPar):''}</b><small class="${off?'off':''}">${esc(sub)}</small></div></div>`;}).join('');
  band.hidden=!document.body.classList.contains('game');
  band.onclick=()=>ouvrirClassement('lb',false,null);
  // ronds des autres sur la carte : position de leur dernier coup
  ctx.autres?.((S.joueurs||[]).filter(j=>j.joueur!==moi&&j.etat?.d&&!j.etat?.f).map(j=>({id:j.joueur,col:j.couleur,ini:(j.prenom||'?')[0].toUpperCase(),t:j.etat.d.t,x:j.etat.d.x,z:j.etat.d.z})));
  // bulle quand quelqu'un vient de jouer
  for(const j of S.joueurs||[]){if(j.joueur===moi)continue;const d=j.etat?.d;if(!d){if(dernierVu[j.joueur]===undefined)dernierVu[j.joueur]='';continue;}const k=`${d.t}.${d.n}.${d.at}`;
    if(dernierVu[j.joueur]===undefined){dernierVu[j.joueur]=k;continue;}
    if(dernierVu[j.joueur]!==k){dernierVu[j.joueur]=k;montrerBulle(j,d);}}
  if(!root.hidden&&root.dataset.v)ouvrirClassement(root.dataset.v,true);
}
let bulleT=0;
function montrerBulle(j,d){if(!document.body.classList.contains('game'))return;
  bulle.innerHTML=`${dot(j,22)}<span>${esc(j.prenom)} · trou ${d.t} · ${d.trou?'<em>dans le trou</em>':`coup ${d.n}${d.c?` · <em>${esc(court(d.c))}</em>`:''}${d.m?` · <em>${d.m} m</em>`:''}`}</span><small>à l’instant</small>`;
  bulle.hidden=false;clearTimeout(bulleT);bulleT=setTimeout(()=>{bulle.hidden=true;},5000);bulle.onclick=()=>{bulle.hidden=true;};}
addEventListener('tee:mode',e=>{if(!MJ)return;const g=e.detail==='game';band.hidden=!g;if(!g)bulle.hidden=true;});

// C3 classement en direct / C1 carte de score
let lbHtml='',clBack=null; // clBack : l'écran d'où l'on vient (fin de partie), que la flèche rouvre
export function ouvrirClassement(v='lb',maj,back){if(back!==undefined)clBack=back;
  const js=classement(),nh=ctx.nh||18,ordre=ordreTrous(S?.salon?.trou_debut,nh),P=pars();
  const cls=(s,p)=>s==null?'':s<p?'b':s===p?'p':s===p+1?'o':'d';
  let h='';
  if(v==='lb'){h=`<div class="mjPg" style="padding-bottom:80px">${top('Classement','','‹')}
    <div class="mjHead"><span style="width:44px">POS</span><span style="flex:1">JOUEUR</span><span style="width:58px;text-align:right">TOTAL</span><span style="width:54px;text-align:right">TROU</span></div>
    ${js.map(j=>{const r=j.r,me=j.joueur===moi,s=j.etat?.s||{};return `<div class="mjLb ${me?'moi':''}"><b class="mjMono" style="width:44px;font-size:19px">${r.n?esc(j.posTxt):'–'}</b>${dot(j,32)}
      <div style="flex:1;margin-left:10px;min-width:0"><div style="font:600 18px 'IBM Plex Sans Condensed'">${esc(j.prenom)}${me?' <span style="color:var(--mu);font-size:13px">(vous)</span>':''}</div>
      <div class="mjPast">${ordre.filter(t=>s[t]!=null).map(t=>`<span class="${cls(s[t],P[t-1])}">${s[t]}</span>`).join('')}</div></div>
      <b class="mjMono" style="width:58px;text-align:right;font-size:25px;${r.pos===1&&r.n?'color:var(--ac)':''}">${vs(r.vsPar)}</b>
      <span class="mjMono" style="width:54px;text-align:right;color:${r.off?'#c2410c':'var(--mu)'};font-size:15px">${r.fin?'F':r.t||'–'}${r.off?' ●':''}</span></div>`;}).join('')}
    <div class="mjPad">
    ${dernier(js)}</div></div>`;}
  else{const tr=t=>`<tr class="${js.some(j=>j.joueur===moi&&j.r.t===t&&!j.r.fin)?'cur':''}"><td>${t}</td><td style="color:var(--mu)">${P[t-1]}</td>${js.map(j=>{const s=j.etat?.s?.[t];return `<td>${s==null?(j.r.t===t&&!j.r.fin&&j.r.k?`<span style="color:var(--mu);font-size:11px">${j.r.k} c.</span>`:''):`<span class="${cls(s,P[t-1])}">${s}</span>`}</td>`;}).join('')}</tr>`;
    const somme=(ts,j)=>{let a=0,n=0;for(const t of ts){const s=j.etat?.s?.[t];if(s!=null){a+=s;n++;}}return n?a:'';};
    const bloc=(ts,lab)=>`<tr class="tot"><td style="font:600 10.5px 'IBM Plex Sans Condensed';letter-spacing:.08em">${lab}</td><td style="color:var(--mu)">${ts.reduce((a,t)=>a+P[t-1],0)}</td>${js.map(j=>`<td>${somme(ts,j)}</td>`).join('')}</tr>`;
    const aller=ordre.filter(t=>t<=9),retour=ordre.filter(t=>t>9);
    h=`<div class="mjPg" style="padding-bottom:80px">${top('Carte de score','','‹')}<div class="mjPad" style="padding-top:6px"><table class="mjSc"><thead><tr><th>Trou</th><th>Par</th>${js.map(j=>`<th>${dot(j,26)}<div style="margin-top:3px;color:var(--ik)">${esc(j.prenom.slice(0,8))}</div></th>`).join('')}</tr></thead><tbody>
      ${[...aller].sort((a,b)=>a-b).map(tr).join('')}${retour.length?bloc(aller,'ALLER'):''}${[...retour].sort((a,b)=>a-b).map(tr).join('')}${retour.length?bloc(retour,'RETOUR'):''}${bloc(ordre,'TOTAL')}
      <tr class="tot"><td colspan="2" style="font:600 10.5px 'IBM Plex Sans Condensed';letter-spacing:.08em">/ PAR</td>${js.map(j=>`<td style="${j.r.pos===1&&j.r.n?'color:var(--ac)':''}">${vs(j.r.vsPar)}</td>`).join('')}</tr></tbody></table></div></div>`;}
  h+=`<div class="mjTabs"><button data-tab="lb" class="${v==='lb'?'sel':''}">Classement</button><button data-tab="sc" class="${v==='sc'?'sel':''}">Carte de score</button></div>`;
  if(maj&&h===lbHtml&&!root.hidden)return;lbHtml=h; // rien n'a changé : on ne redessine pas (le doigt garde sa cible)
  const y=root.scrollTop;ouvrir(h);root.dataset.v=v;if(maj)root.scrollTop=y;
  root.querySelector('[data-x]').onclick=()=>{delete root.dataset.v;const b=clBack;clBack=null;if(b)b();else fermer();};
  root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>ouvrirClassement(b.dataset.tab));}
function dernier(js){let best=null;for(const j of js){const d=j.etat?.d;if(d&&(!best||d.at>best.d.at))best={j,d};}
  if(!best)return '';const {j,d}=best;
  return `<div style="margin-top:20px;border:1px solid var(--ik);padding:12px 14px"><div class="mjLab">Dernier coup</div><div style="display:flex;align-items:center;gap:10px;margin-top:6px">${dot(j,24)}<span style="font-size:15px"><b>${esc(j.prenom)}</b> · trou ${d.t} · ${d.trou?'dans le trou':`coup ${d.n}${d.c?' · '+esc(court(d.c)):''}${d.m?' · '+d.m+' m':''}`}</span></div></div>`;}

/* ---------- mon résumé : gardé dans le téléphone, envoyé dès que possible ---------- */
let PUB=null,envT=0,envoiEnCours=false;
export function publier(mj,etat){PUB={s:mj.s,etat,att:true,t:PUB?.att?PUB.t:Date.now()};try{localStorage.setItem('tee.mj.pub',JSON.stringify(PUB));}catch(e){}
  clearTimeout(envT);envT=setTimeout(envoyer,600);
  if(MJ&&S)vivant();
  if(etat.f&&!finMontree&&MJ){finMontree=true;mj.finVue=true;setTimeout(()=>ouvrirFin(),1400);}}
async function envoyer(){if(!PUB||!PUB.att||envoiEnCours||navigator.onLine===false)return;envoiEnCours=true;const p=PUB;
  try{const c=await client();const {error}=await c.rpc('publier_etat',{p_salon:p.s,p_etat:p.etat});if(error)throw error;
    if(PUB===p){PUB.att=false;try{localStorage.setItem('tee.mj.pub',JSON.stringify(PUB));}catch(e){}}if(MJ)relireBientot(p.s);}
  catch(e){console.warn('partage du score',e);}
  envoiEnCours=false;if(MJ&&S)vivant();}
// signe de vie : sans coup pendant 3 min, les autres ne doivent pas croire qu'on a perdu le réseau
setInterval(()=>{if(MJ&&PUB&&!document.hidden){PUB.att=true;envoyer();}},Math.min(60000,VIEUX/3));
setInterval(()=>{if(MJ&&S&&!document.hidden)vivant();},Math.min(15000,VIEUX/2)); // « hors ligne » apparaît même sans nouveau message

/* =====================================================================
   4. FIN DE PARTIE (C2) et, pour un invité, « Gardez cette partie » (G2) puis bienvenue (G3)
   ===================================================================== */
export async function ouvrirFin(){if(!S)return;
  const u=await moiId().catch(()=>null),anon=!!u?.is_anonymous;
  const js=classement(),moiJ=js.find(j=>j.joueur===moi)||js[0],P=pars();
  if(anon)return garder(moiJ,js);
  const w=js[0],fini=js.every(j=>j.r.fin);
  const courbe=()=>{const ordre=ordreTrous(S.salon.trou_debut,ctx.nh||18),W=340,H=70;let mx=1,mn=-1;
    const lignes=js.map(j=>{let a=0;const pts=[[0,0]];ordre.forEach((t,i)=>{const s=j.etat?.s?.[t];if(s==null)return;a+=s-P[t-1];pts.push([i+1,a]);mx=Math.max(mx,a);mn=Math.min(mn,a);});return [j,pts];});
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Écart au par trou par trou">${(()=>{const y0=(4+(0-mn)/(mx-mn)*(H-8)).toFixed(1);return `<line x1="3" x2="${W-3}" y1="${y0}" y2="${y0}" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="3 3"/><text x="3" y="${+y0-3}" font-size="9" fill="currentColor" fill-opacity=".6" font-family="IBM Plex Sans Condensed">par</text>`;})()}${lignes.map(([j,pts])=>`<polyline fill="none" stroke="${esc(j.couleur)}" stroke-width="${j.joueur===moi?3:2}" stroke-linejoin="round" points="${pts.map(([x,y])=>`${(x/ordre.length*(W-6)+3).toFixed(1)},${(4+(y-mn)/(mx-mn)*(H-8)).toFixed(1)}`).join(' ')}"/>${(()=>{const [x,y]=pts.at(-1);return `<text x="${Math.min(W-12,x/ordre.length*(W-6)+6).toFixed(1)}" y="${(4+(y-mn)/(mx-mn)*(H-8)+3).toFixed(1)}" font-size="10" font-weight="600" fill="${esc(j.couleur)}" font-family="IBM Plex Mono">${esc((j.prenom||'?')[0].toUpperCase())}</text>`;})()}`).join('')}</svg>`;};
  ouvrir(`<div class="mjPg">${top('Partie terminée',ctx.nom||'')}<div class="mjPad" style="padding-top:16px">
    <div class="mjWin">${dot(w,60)}<div style="flex:1;min-width:0"><div class="mjLab" style="color:var(--ac)">${fini?'Vainqueur':'En tête'}</div><b style="font:600 28px/1.1 'IBM Plex Mono',monospace">${esc(w.prenom)}</b><div class="mjNote">${w.r.n} trous joués</div></div>
      <div style="text-align:right"><b class="mjMono" style="font-size:38px;line-height:1">${w.r.tot}</b><div class="mjMono" style="color:var(--ac);font-size:16px">${vs(w.r.vsPar)}</div></div></div>
    ${js.slice(1).map(j=>`<div class="mjRow" style="padding:13px 4px"><b class="mjMono" style="font-size:21px;width:30px">${esc(j.posTxt)}</b>${dot(j,36)}<div style="flex:1"><div class="mjNm">${esc(j.prenom)}${j.joueur===moi?' <span style="color:var(--mu);font-size:13px">(vous)</span>':''}</div><div class="mjSub">${j.r.fin?'partie finie':`en cours · trou ${j.r.t||'–'}`}</div></div><div style="text-align:right"><b class="mjMono" style="font-size:21px">${j.r.tot||'–'}</b><div class="mjMono" style="font-size:12px;color:var(--mu)">${vs(j.r.vsPar)}</div></div></div>`).join('')}
    <div class="mjLab" style="margin-top:18px">Trou par trou · écart au par</div><div style="margin-top:6px">${courbe()}</div>
    </div>
    <div class="mjBas" style="grid-template-columns:1fr 1fr"><button class="mjBtn o" id="mjSc" style="letter-spacing:.05em">Carte de score</button><button class="mjBtn" id="mjOk" style="letter-spacing:.05em">Fermer</button></div></div>`);
  root.querySelector('[data-x]').onclick=fermer;$('mjOk').onclick=fermer;$('mjSc').onclick=()=>ouvrirClassement('sc',false,ouvrirFin);}

function garder(j,js,vue='mail',mail='',msg=''){
  const r=j.r,place=js.indexOf(j)+1;
  if(vue==='bienvenue')return bienvenue(j);
  ouvrir(`<div class="mjPg">${top('Partie terminée',ctx.nom||'')}<div class="mjPad" style="padding-top:16px">
    <div style="display:flex;align-items:center;gap:14px">${dot(j,56)}<div style="flex:1"><div class="mjLab" style="color:var(--ac)">${place===1?'1re':place+'e'} sur ${js.length} · bravo ${esc(j.prenom)}</div><b style="font:600 30px/1.1 'IBM Plex Mono',monospace">${r.tot} <span style="font-size:18px;color:var(--ac)">${vs(r.vsPar)}</span></b></div></div>
    <div class="mjKeep"><h3>Gardez cette partie</h3>
      ${vue==='mail'?`<label class="mjLab" style="display:block;margin-top:18px" for="mjM">E-mail</label><input id="mjM" class="mjIn" type="email" inputmode="email" autocomplete="email" value="${esc(mail)}">
      <button class="mjBtn" id="mjSend" style="margin-top:18px">Recevoir le code</button>`
      :`<p class="mjNote" style="margin:12px 0 0">Code envoyé à ${esc(mail)}</p>
      <label class="mjCode"><span></span><span></span><span></span><span></span><span></span><span></span><input id="mjK" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="Code à 6 chiffres"></label>
      <button class="mjBtn" id="mjVer" style="margin-top:18px">Garder ma partie</button><button class="mjLien" id="mjAutreMail">Changer d’adresse</button>`}
      ${msg?`<p class="mjMsg">${esc(msg)}</p>`:''}</div>
    <p style="text-align:center;margin-top:12px"><button class="mjLien" id="mjPlus">Plus tard</button></p></div></div>`);
  root.querySelector('[data-x]').onclick=fermer;$('mjPlus').onclick=fermer;
  const ok=$('mjSend');if(ok)ok.onclick=async()=>{const m=($('mjM').value||'').trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m))return garder(j,js,'mail',m,'Adresse email invalide.');
    ok.disabled=true;try{const c=await client();const {error}=await c.auth.updateUser({email:m},{emailRedirectTo:location.origin+location.pathname});if(error)throw error;garder(j,js,'code',m);}
    catch(e){garder(j,js,'mail',m,errFr(e));}};
  const k=$('mjK');if(k){const sp=[...root.querySelectorAll('.mjCode span')];const paint=()=>{k.value=k.value.replace(/\D/g,'').slice(0,6);sp.forEach((e,i)=>{e.textContent=k.value[i]||'';e.classList.toggle('cur',i===Math.min(k.value.length,5));});};
    k.oninput=()=>{paint();if(k.value.length===6)$('mjVer').click();};paint();setTimeout(()=>k.focus(),60);
    $('mjAutreMail').onclick=()=>garder(j,js,'mail',mail);
    $('mjVer').onclick=async()=>{if(k.value.length<6)return;const b=$('mjVer');b.disabled=true;
      try{const c=await client();const {error}=await c.auth.verifyOtp({email:mail,token:k.value,type:'email_change'});if(error)throw error;
        await rafraichir().catch(()=>{});bienvenue(j);}catch(e){garder(j,js,'code',mail,errFr(e));}};}
}
function bienvenue(j){const r=j.r,d=new Date();const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  ouvrir(`<div class="mjPg"><div class="mjTop" style="justify-content:center"><span class="tlLogo" role="img" aria-label="Tee Line"><svg width="26" height="26" aria-hidden="true"><use href="#tlSym"/></svg><span class="tlNm" aria-hidden="true">tee l<span class="tlI">ı</span>ne</span></span></div><div class="mjPad" style="padding-top:22px">
    <div style="display:flex;align-items:center;gap:12px">${dot(j,50)}<div><div class="mjLab">Membre depuis aujourd’hui</div><b style="font:600 26px/1.1 'IBM Plex Mono',monospace">Bienvenue, ${esc(j.prenom)}</b></div></div>
    <div style="margin-top:16px"><div class="mjRow"><span class="mjChk">✓</span><div><div class="mjNm" style="font-size:16px">Partie du ${d.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})} enregistrée</div><div class="mjSub">${esc(ctx.nom||'')} · ${r.tot} · départ ${esc((TEEN[j.depart]||'').toLowerCase())}</div></div></div>
      ${PASSKEY?`<div class="mjRow" id="mjFaceL"><span class="mjChk" style="background:transparent;color:var(--ik);border:1px solid var(--ik)">◎</span><div style="flex:1"><div class="mjNm" style="font-size:16px">Face ID</div><div class="mjSub">connexion en un regard</div></div><button class="mjTag" id="mjFace" style="min-height:36px;background:none;color:var(--ik)">Activer</button></div>`:''}</div>
    ${standalone?'':`<div style="margin-top:18px;border:1px solid var(--ik);padding:14px"><b style="font:600 17px 'IBM Plex Mono',monospace">Tee Line sur votre écran d’accueil</b>
      <div style="display:flex;gap:10px;margin-top:10px;align-items:center;font-size:14.5px"><span class="mjMono" style="color:var(--ac)">1</span>Touchez <svg width="18" height="22" viewBox="0 0 20 24" aria-label="Partager"><path d="M10 15V2M5 7l5-5 5 5" fill="none" stroke="#2f7df0" stroke-width="2"/><path d="M6 10H3v12h14V10h-3" fill="none" stroke="#2f7df0" stroke-width="2"/></svg> en bas de Safari</div>
      <div style="display:flex;gap:10px;margin-top:8px;font-size:14.5px"><span class="mjMono" style="color:var(--ac)">2</span>« Sur l’écran d’accueil »</div>
      <div style="display:flex;gap:10px;margin-top:8px;font-size:14.5px"><span class="mjMono" style="color:var(--ac)">3</span>« Ajouter » : l’icône Tee Line apparaît</div></div>`}
    <p class="mjMsg" id="mjBm" hidden></p></div>
    <div class="mjBas"><button class="mjBtn" id="mjStats">Voir mes statistiques</button><button class="mjBtn o" id="mjFin">Retour à la carte</button></div></div>`);
  $('mjFin').onclick=fermer;$('mjStats').onclick=()=>{fermer();import('./statistiques.js').then(m=>m.ouvrir()).catch(()=>{});};
  const f=$('mjFace');if(f)f.onclick=async()=>{f.disabled=true;try{const c=await client();const {error}=await c.auth.registerPasskey();if(error)throw error;
    $('mjFaceL').querySelector('.mjChk').outerHTML='<span class="mjChk">✓</span>';f.remove();$('mjFaceL').querySelector('.mjNm').textContent='Face ID activé';}
    catch(e){f.disabled=false;const m=$('mjBm');m.hidden=false;m.textContent='Face ID : '+errFr(e);}};}

if(window.__teeMock)window.__mjDebug=()=>({S,moi,depuis,PUB,now:Date.now()});
