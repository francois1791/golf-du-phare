# Tee Line

Carte 3D des golfs de la côte basque (Le Phare, Ilbarritz, Chiberta, L'Impératrice), utilisable sur iPhone avec le GPS.

Site : https://teeline.eu/ (l'app principale, nouvelle version depuis le 17 décembre 2026). Le domaine est déclaré dans le fichier `CNAME` ; il pointe vers GitHub Pages (réglages DNS chez OVHcloud).

Canal d'essai : https://teeline.eu/beta/ (Tee Line β). Chaque changement s'y fait d'abord ; quand il est validé, `python3 beta/bascule.py` le fait passer dans l'app principale (voir [beta/LISEZMOI.md](beta/LISEZMOI.md)).

Jeu à plusieurs : mis de côté pour l'instant, gardé tel quel dans la branche `multijoueur` (avec l'ancienne app).

App iPhone (Capacitor) : voir [IPHONE.md](IPHONE.md). Le projet Xcode est dans `ios/`.

Comptes joueurs (facultatifs) : connexion par code email puis Face ID, serveur Supabase en Europe.
Mise en route : voir [supabase/LISEZMOI.md](supabase/LISEZMOI.md). Confidentialité : `confidentialite.html`.
