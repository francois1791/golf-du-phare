# Tee Line β : la refonte en cours

Ce dossier contient la nouvelle version de Tee Line, construite lot par lot à partir des pistes choisies sur le canvas de design.

- Adresse de test : https://francois1791.github.io/golf-du-phare/beta/ (s'installe sur l'iPhone comme l'app actuelle, sous le nom « Tee Line β »).
- L'app actuelle, à la racine du site, ne change pas.
- Les données des parcours, les tracés, les polices et les bibliothèques restent à la racine : la beta les lit avec `../` (constante `RACINE`).
- Mêmes comptes, mêmes parties : seule l'apparence change.
- Le service worker de la beta prend le réseau d'abord, pour voir chaque lot dès qu'il est en ligne.

À la bascule : copier ces fichiers à la racine, remettre `RACINE` à `''` (ou retirer la constante), reprendre le manifeste et le service worker de la racine, puis supprimer ce dossier.
