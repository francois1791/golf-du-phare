// Tee Line : catalogue des clubs et petites mémoires partagées du téléphone.
// [code, nom, gros chiffre sur la puce, petite légende, distance moyenne d'un amateur (m)]
export const CLUBS=[
  ['DR','Driver','Dr','driver',200],
  ['B3','Bois 3','B3','bois',180],['B5','Bois 5','B5','bois',170],['B7','Bois 7','B7','bois',160],
  ['H2','Hybride 2','H2','hybride',175],['H3','Hybride 3','H3','hybride',165],['H4','Hybride 4','H4','hybride',155],['H5','Hybride 5','H5','hybride',145],
  ['F3','Fer 3','3','fer',155],['F4','Fer 4','4','fer',148],['F5','Fer 5','5','fer',140],['F6','Fer 6','6','fer',130],
  ['F7','Fer 7','7','fer',120],['F8','Fer 8','8','fer',110],['F9','Fer 9','9','fer',100],
  ['PW','Pitching wedge','PW','wedge',90],['GW','Gap wedge','GW','wedge',75],['SW','Sand wedge','SW','wedge',60],['LW','Lob wedge','LW','wedge',45],
  ['PT','Putter','Pt','putter',0]];
export const CLUB=Object.fromEntries(CLUBS.map(c=>[c[0],{code:c[0],nom:c[1],gros:c[2],leg:c[3],m:c[4]}]));
export const SAC_DEFAUT=['DR','B3','H4','F5','F6','F7','F8','F9','PW','GW','SW','PT'];
export const SAC_MAX=14; // règle des 14 clubs
// abrégé pour les étiquettes de la carte : « F7 », « Dr », « Pt »
export const court=c=>c==='DR'?'Dr':c==='PT'?'Pt':c;

// profil gardé dans le téléphone, pour savoir hors ligne qui joue et avec quel sac
const PK='tee.profil';
export function profilLocal(){try{return JSON.parse(localStorage.getItem(PK))||null;}catch(e){return null;}}
export function setProfilLocal(p){try{p?localStorage.setItem(PK,JSON.stringify(p)):localStorage.removeItem(PK);}catch(e){}}
export const peutChoisirClub=p=>!!p&&['abonne','master'].includes(p.type);
export function monSac(){const p=profilLocal();const s=p&&Array.isArray(p.sac)&&p.sac.length?p.sac:SAC_DEFAUT;
  return CLUBS.map(c=>c[0]).filter(c=>s.includes(c));}

// parties en attente d'envoi (hors ligne) : { id: {owner, p, c} }
export const ENVOI='tee.envoi.v1';
export function enAttente(){try{return JSON.parse(localStorage.getItem(ENVOI))||{};}catch(e){return {};}}
export function setEnAttente(o){try{localStorage.setItem(ENVOI,JSON.stringify(o));}catch(e){}}

// distances réelles du joueur par club (moyenne glissante), pour mieux proposer le club
const MK='tee.clubs.moy';
export function moyennes(){try{return JSON.parse(localStorage.getItem(MK))||{};}catch(e){return {};}}
export function noterDistance(code,m){if(!code||code==='PT'||!(m>5))return;const o=moyennes();const [s,n]=o[code]||[0,0];
  o[code]=n>=20?[s*19/20+m,20]:[s+m,n+1];try{localStorage.setItem(MK,JSON.stringify(o));}catch(e){}}
export function distanceClub(code){const o=moyennes()[code];return o&&o[1]>=3?o[0]/o[1]:CLUB[code]?.m??0;}
