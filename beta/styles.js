// Les quatre styles de la nouvelle carte (noms validés par François le 19 décembre).
// Le choix reste sur ce téléphone ; on le change dans le menu ··· de la partie ou dans Mon compte.
export const STYLES=[['sauge',123,'Sauge complet','par défaut · relief vert sauge'],['carnet',124,'Carnet de parcours','le plus lisible au soleil'],
 ['lisere',204,'Liseré aquarelle','encre verte, liseré de couleur'],['talus',223,'Talus et lèvres','encre seule, talus au trait']].map(([id,n,nom,desc])=>({id,n,nom,desc}));
export const STY=Object.fromEntries(STYLES.map(s=>[s.id,s]));
export function styleChoisi(){try{const v=localStorage.getItem('tee.carte');return STY[v]?v:'sauge';}catch(e){return 'sauge';}}
export function choisirStyle(id){if(!STY[id])return;try{localStorage.setItem('tee.carte',id);}catch(e){}dispatchEvent(new CustomEvent('tee:carte',{detail:id}));}
// Essai du 19 décembre : les transitions d'arrivée sur un trou (faites avec Fable), à comparer avant d'en garder une.
export const TRANSITIONS=[['mix','Mélange','descente avec recul au Départ, fondu puis fin de descente entre les trous'],
 ['v1','Descente','le long du trou, toujours en plan serré'],['v2','Descente avec recul','la caméra monte un peu au milieu du trajet'],
 ['v3','Drone','survol incliné, se pose à plat sur le départ'],['v4','Fondu','le green, puis un fondu vers le départ, sans trajet'],
 ['v5','Vers le trou entier','finit sur la vue habituelle du trou entier'],['v6','Fondu puis fin de descente','le green, un fondu, puis la fin de la descente'],
 ['v0','Comme avant','saut au Départ, glissé de 1,4 s entre les trous']].map(([id,nom,desc])=>({id,nom,desc}));
export function transitionChoisie(){try{const v=localStorage.getItem('tee.transition');return TRANSITIONS.some(t=>t.id===v)?v:'mix';}catch(e){return 'mix';}}
export function choisirTransition(id){try{localStorage.setItem('tee.transition',id);}catch(e){}}
