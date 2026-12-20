# Sons du jeu

Mets tes fichiers **.mp3** dans ce dossier, avec **exactement** ces noms (en minuscules, sans accent) :

| Fichier | Quand il joue | Type |
|---|---|---|
| `ambiance.mp3` | Ventilateur du bureau, pendant toute la nuit | **boucle** (doit pouvoir se répéter sans coupure) |
| `lumiere.mp3` | Bourdonnement tant qu'on maintient le bouton LUMIÈRE | **boucle** |
| `porte.mp3` | Claquement quand on ferme ou ouvre une porte | court (< 1 s) |
| `moniteur.mp3` | Ouverture / fermeture des caméras | court |
| `camera.mp3` | Changement de caméra | très court (< 0,5 s) |
| `panne.mp3` | Panne de courant | 1 à 3 s |
| `cloche.mp3` | Victoire à 6 AM | 2 à 5 s |
| `gameover.mp3` | Game over | 1 à 3 s |

## Bon à savoir

- Si un fichier manque, le jeu joue à la place un son **synthétique** : rien ne plante. Tu peux donc ajouter tes sons un par un.
- Seul le format **.mp3** est lu (pas .wav ni .ogg). Convertis-les avant si besoin.
- Touche **M** dans le jeu : couper / remettre le son.
- Quand un fichier est absent, la console du navigateur (F12) affiche une erreur 404 pour lui. C'est normal, elle disparaît dès que le fichier est là.
- Pour changer le volume d'un son, modifie `SOUND_CFG` en haut de la section SONS dans `js/game.js` (valeur de 0 à 1).
- Sons libres de droits : freesound.org, pixabay.com/sound-effects (vérifie la licence). Évite les sons originaux de FNAF : ils sont protégés.
