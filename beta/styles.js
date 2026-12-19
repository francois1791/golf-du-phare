// Les quatre styles de la nouvelle carte (noms validés par François le 19 décembre).
// Le choix reste sur ce téléphone ; on le change dans le menu ··· de la partie ou dans Mon compte.
export const STYLES=[['sauge',123,'Sauge complet','par défaut · relief vert sauge'],['carnet',124,'Carnet de parcours','le plus lisible au soleil'],
 ['lisere',204,'Liseré aquarelle','encre verte, liseré de couleur'],['talus',223,'Talus et lèvres','encre seule, talus au trait']].map(([id,n,nom,desc])=>({id,n,nom,desc}));
export const STY=Object.fromEntries(STYLES.map(s=>[s.id,s]));
export function styleChoisi(){try{const v=localStorage.getItem('tee.carte');return STY[v]?v:'sauge';}catch(e){return 'sauge';}}
export function choisirStyle(id){if(!STY[id])return;try{localStorage.setItem('tee.carte',id);}catch(e){}dispatchEvent(new CustomEvent('tee:carte',{detail:id}));}
