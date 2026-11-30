# Simulateur MonRestoDjaz

Une page à faire essayer aux restaurateurs intéressés, avant la signature du contrat. Le prospect joue tous les postes du restaurant :

- **Serveuse** sur tablette : plan de salle, prise de commande, envoi en caisse, demande d'annulation ;
- **Caissier** sur ordinateur : tables ouvertes, encaissement avec calcul de la monnaie, facture numérotée, ticket ;
- **Gestionnaire de stock** : retrait automatique des bouteilles vendues, alerte de stock bas, réception ;
- **Patron** sur téléphone : validations, chiffre du jour, ventes par serveuse, meilleures ventes.

Le parcours guidé comporte 9 étapes. Un mode libre est aussi disponible. Le fil « En direct entre les appareils » montre ce qui passe d'un appareil à l'autre. Le nom et la couleur du restaurant se changent en haut de la page. Tout se passe dans le navigateur : rien n'est enregistré, aucun serveur n'est nécessaire.

## Héberger le simulateur

Déposez `a-heberger/index.html` dans un dossier de votre hébergement LWS, par exemple un sous-domaine `demo.monrestodjaz.com`, avec le gestionnaire de fichiers. C'est un fichier unique : il suffit de l'ouvrir dans un navigateur.

`index.html`, à la racine de ce dossier, est la version publiée sur claude.ai.
