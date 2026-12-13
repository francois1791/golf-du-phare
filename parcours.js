// Tee Line : ce que « Mes parties » doit savoir de chaque parcours sans charger sa carte 3D.
// Par de chaque trou, dans l'ordre (trou 1 en premier). Source : fichiers data*.json.
export const PARCOURS={
  phare:{nom:'Golf du Phare',par:[5,3,5,4,3,4,4,3,4,4,4,3,4,3,4,5,3,4]},
  ilbarritz:{nom:'Ilbarritz',par:[4,4,3,3,3,3,4,5,3]},
  chiberta:{nom:'Chiberta',par:[5,4,4,3,5,3,4,3,4,3,4,5,4,3,4,4,4,4]},
  imperatrice:{nom:"L'Impératrice",par:[4,3,3,3,3,3,4,3,3]},
};
export const nomParcours=id=>PARCOURS[id]?.nom||id;
