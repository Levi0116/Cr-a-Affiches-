# Paquets prêts à installer

| Fichier | Où |
|---|---|
| `amani-serveur-alwaysdata.tar.gz` | Serveur Node.js (version 3, plateforme de location), compte alwaysdata **chezamani**. Compatible avec l'installation actuelle de Chez Amani, qui garde un accès illimité. Contient la console du propriétaire : `https://chezamani.alwaysdata.net/plateforme/` |
| `monrestodjaz-front-location.zip` | Application à la marque MonRestoDjaz, pour tous les restaurants loués. À déposer sur une adresse dédiée (ex. `app.monrestodjaz.com`), puis à ajouter à la variable `ORIGINES` du serveur. `config.json` est déjà réglé sur `https://chezamani.alwaysdata.net/api/` |
| `amani-front-lws.zip` | Application Restaurant Chez les Amani (inchangée), hébergement LWS |

Aucun mot de passe ni secret dans ces fichiers : ils sont créés sur le serveur par `npm run configurer` et `npm run creer-proprietaire`.

Guides : [../GUIDE_PLATEFORME_LOCATION.md](../GUIDE_PLATEFORME_LOCATION.md) (location, console) et [../GUIDE_LWS_ALWAYSDATA.md](../GUIDE_LWS_ALWAYSDATA.md) (installation).
