# Prototypes jetables (spikes) · Tee Line sur Apple Watch

Ce dossier contient des **prototypes jetables** : ils servent à vérifier une idée, pas à être livrés. On garde ce qu'ils nous apprennent (dans `docs/apple-watch/`), puis on les supprime.

| Dossier | Question | Résultat |
|---|---|---|
| `pack/` | Le parcours tient-il dans un petit fichier pour la montre, et sait-on calculer avant / centre / arrière du green ? | Oui : 6 à 20 Ko (2 à 5,5 Ko compressé) pour les 4 parcours. Voir `docs/apple-watch/04-donnees.md`. |

Lancer depuis la racine du dépôt : `python3 -I spikes/apple-watch/pack/faire_pack.py`

Ces fichiers ne sont pas dans `sw.js` : ils ne font pas partie de l'app et ne sont pas copiés dans l'app iPhone.
