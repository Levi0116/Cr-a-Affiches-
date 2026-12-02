# MonRestoDjaz : plateforme de location

Ce guide explique comment louer l'application à plusieurs restaurants et piloter tous vos clients depuis votre console.

---

## 1. Le principe

- **Une seule installation pour tous vos clients** : un serveur et une base de données. Chaque restaurant a ses propres données, séparées des autres.
- **Chaque restaurant a son identité** : son nom, son slogan, ses couleurs et son logo. Vous les définissez dans la console.
- **Première connexion d'un appareil** : seul le **patron** du restaurant peut la faire. Ensuite, c'est lui qui ajoute les appareils et les comptes de son personnel, avec des codes PIN et des postes.
- **Abonnement de chaque restaurant** :
  - à la date de fin, l'abonnement expire ;
  - un **délai de grâce** commence alors (5 jours par défaut, réglable) : un bandeau orange s'affiche sur tous les appareils du restaurant ;
  - à la fin du délai de grâce, l'application est **bloquée automatiquement** pour le patron et tout son personnel, même sur un appareil sans internet ;
  - **les données sont conservées** : tout revient dès que vous enregistrez le paiement.
- **Votre console** : tous les restaurants, les paiements, les retards, l'historique complet, et l'échéance de votre hébergement.

## 2. Offre conseillée

| Élément | Prix conseillé | Ce qu'il couvre |
|---|---|---|
| Frais de mise en service (une fois) | 50 000 – 100 000 F | Personnalisation, installation, formation, liaison des appareils |
| Location de l'application | 35 000 – 40 000 F / mois, payé d'avance | Application, mises à jour, assistance |
| Hébergement + nom de domaine | 80 000 F / an, payé d'avance | Serveur, sauvegardes, adresse web |

- **Remise pour paiement long** : par exemple 12 mois payés en une fois = 10 mois facturés. Ça vous assure de la trésorerie et fidélise le client.
- **Rentabilité de l'hébergement** : un seul hébergement sert tous les restaurants. Avec une offre à environ 155 $ pour 24 mois (environ 93 000 F), l'hébergement annuel de votre premier client couvre presque les deux ans. Ce que paient les clients suivants pour l'hébergement est de la marge.
- **Nom de domaine** : un sous-domaine gratuit par restaurant suffit (par exemple `grill-plateau.monrestodjaz.com`). Un domaine propre au restaurant (`.com`, environ 10 000 à 15 000 F par an) peut être une option payante.
- **Contrat à faire signer** : prévoyez le délai de grâce, la coupure en cas d'impayé, la durée de conservation des données après résiliation, et la reprise de l'accès au paiement.

## 3. Mise en place (une seule fois)

### a) Mettre à jour le serveur chez alwaysdata

1. Prenez dans `livraison/` les deux paquets prêts :
   - le serveur, `amani-serveur-alwaysdata.tar.gz` ;
   - l'application des restaurants, `monrestodjaz-front-location.zip`.

   Pour les reconstruire vous-même : `LOCATION=1 outils/paquets.sh`.
2. Déposez le serveur comme pour les mises à jour habituelles (voir `GUIDE_LWS_ALWAYSDATA.md`), puis redémarrez le site Node.js.
3. Au démarrage, les nouvelles tables sont créées automatiquement. Les restaurants existants (Chez Amani) gardent un **accès illimité**, sans aucune coupure.

### b) Créer votre compte de propriétaire

Dans la console SSH d'alwaysdata :

```bash
cd ~/amani-serveur
npm run creer-proprietaire -- --identifiant joel --nom "Joël"
```

Le mot de passe vous est demandé : 10 caractères au moins, connu de vous seul.

### c) Ouvrir la console

Adresse : **`https://<votre-compte>.alwaysdata.net/plateforme/`**, par exemple `https://chezamani.alwaysdata.net/plateforme/`.

Une fois connecté, ouvrez **Hébergement & réglages** et renseignez :
- l'offre et la **date de fin de l'hébergement** : vous serez alerté 60 jours avant, et en rouge à 30 jours ;
- le **téléphone et l'e-mail** affichés aux restaurants en retard ou bloqués ;
- le tarif et le délai de grâce proposés par défaut.

### d) L'application des restaurants

- **Où la déposer** : envoyez `monrestodjaz-front-location.zip` (version location, à la marque MonRestoDjaz) sur votre hébergement LWS, idéalement sur une adresse dédiée comme `app.monrestodjaz.com`.
- **Autoriser cette adresse** : ajoutez-la à la variable `ORIGINES` du serveur. Plusieurs adresses peuvent cohabiter, séparées par des virgules. Par exemple : `https://restaurant-chez-amani.com,https://app.monrestodjaz.com`.
- **Adresse unique** : tous les restaurants utilisent la même adresse. Une fois l'appareil lié, l'application prend l'identité de son restaurant.

## 4. Ajouter un restaurant et son personnel

### a) Créer le restaurant (console)

1. Cliquez sur **Nouveau restaurant**.
2. Renseignez :
   - le nom, le nom du patron, le slogan, les couleurs, le logo et le téléphone ;
   - l'abonnement : tarif, mois payés d'avance ou jours d'essai, moyen de paiement.
3. La console **génère automatiquement** :
   - l'**identifiant du restaurant**, court et facile à taper, par exemple `grill-plateau-225` ;
   - le **code du patron**, 6 chiffres.

   Ce code n'est affiché qu'une fois.
4. Transmettez ces accès au patron avec **Envoyer au patron** (le message WhatsApp est déjà rédigé) ou **Copier**.

Si le patron oublie son code : fiche du restaurant → **Code du patron** → **Générer un nouveau code**. L'ancien code ne fonctionne plus.

### b) Le patron lie son appareil (une seule fois)

1. Il ouvre l'application et saisit l'**identifiant du restaurant**.
2. Il choisit **Je suis le patron** et tape **son code**.
3. Son appareil est lié au restaurant pour toujours. L'application prend le logo, le nom et les couleurs du restaurant.

### c) Les employés lient leurs appareils (une seule fois)

1. Sur la tablette, la caisse ou le téléphone, l'employé saisit le **même identifiant du restaurant**.
2. Il choisit **Je fais partie du personnel**, puis le type d'appareil et un nom (par exemple « Tablette terrasse »).
3. Il touche **Envoyer la demande au patron**.
4. Le patron reçoit une notification. Dans **Administration → Appareils**, la demande apparaît en haut. Il touche **Accepter** et choisit le **poste** de l'appareil (serveuse, caissier, gestionnaire de stock…). Il peut aussi **Refuser** un appareil inconnu.
5. L'appareil de l'employé s'ouvre tout seul : il est lié au restaurant pour toujours.

Le code ou le QR code (bouton **Lier un appareil** chez le patron) reste possible comme autre façon de faire.

### d) Les comptes du personnel

- **Création** : le patron crée les comptes dans **Administration → Comptes**, avec un nom, un rôle et un code PIN de 6 chiffres ou plus.
- **Connexions suivantes** : rien à ressaisir sur un appareil lié. L'écran d'accueil affiche **seulement les comptes du poste de l'appareil**, par exemple les serveuses sur une tablette de salle. L'employé touche son nom et tape son code PIN.

## 5. Encaisser, retards, coupures

- **Encaisser** : cliquez sur le bouton **Encaisser** du restaurant, puis indiquez le nombre de mois, le montant, le moyen (Wave, Orange Money…) et la référence.
  - Si le client est à jour ou en délai de grâce, la nouvelle période s'ajoute **à la suite** : les jours de retard sont dus.
  - Si l'accès était déjà coupé, la période démarre **le jour du paiement**.
- **Erreur de saisie** : dans **Abonnement & paiements**, cliquez sur **Annuler** à côté du paiement. La date de fin revient au paiement précédent.
- **En retard** (délai de grâce) : badge orange dans la console, bandeau sur les appareils du restaurant.
- **Coupé** : badge rouge. Le patron et le personnel voient l'écran « Abonnement expiré » avec vos coordonnées. Dès le paiement enregistré, ils touchent **J'ai payé : vérifier à nouveau** et l'accès revient.
- **Suspendre** (litige, résiliation) : bouton **Suspendre**, avec un motif. La coupure est immédiate. Le bouton **Réactiver** rétablit l'accès.
- **Changer l'identité** : onglet **Identité**. Les appareils du restaurant appliquent la nouvelle identité au démarrage suivant.
- **Retirer un appareil perdu** : onglet **Appareils**.

## 6. Ce que propose la console

| Page | Contenu |
|---|---|
| **Tableau de bord** | Encaissé du mois, revenu mensuel prévu, restaurants à jour, en retard ou coupés. Graphique des encaissements sur 12 mois. Liste **À relancer** (retards et échéances à 30 jours) avec un bouton WhatsApp. Jours d'hébergement restants et place utilisée dans la base de données |
| **Restaurants** | Recherche, filtres (à jour, en retard, coupés), relance WhatsApp, encaissement direct, export Excel (CSV) |
| **Fiche d'un restaurant** | En-tête aux couleurs du restaurant, chiffres clés, encaissement (raccourcis 1, 3, 6 ou 12 mois), **reçu imprimable** (ou en PDF), annulation d'un paiement, « Offrir 7 jours » ou « Offrir 1 mois », identité avec aperçu, appareils, historique |
| **Paiements** | Tous les paiements, par mois ou au total. Répartition par moyen (Wave, Orange Money…), reçus, export Excel |
| **Historique** | Tous les événements datés, avec leur auteur. Filtres (paiements, retards et coupures, restaurants, connexions), recherche, export |
| **Hébergement & réglages** | Échéances de l'hébergement et du domaine, espace de la base de données, contact affiché aux clients, offre par défaut, mot de passe |

**Relance WhatsApp** : le bouton vert ouvre WhatsApp avec un message prêt à envoyer. Le message reprend le nom du restaurant, la date d'échéance ou de coupure, le montant et votre numéro. Il faut que le téléphone du restaurant soit renseigné.

## 7. Sécurité

- **Console** :
  - accès par identifiant et mot de passe ;
  - 5 erreurs bloquent l'accès 15 minutes ;
  - la session dure 8 heures ;
  - changez le mot de passe dans **Hébergement & réglages**.
- **Mot de passe oublié** : relancez `npm run creer-proprietaire` avec le même identifiant pour le réinitialiser.
- **Coupure** : le blocage est appliqué par le serveur, sur toutes les routes. Il l'est aussi sur l'appareil, d'après les dates, même hors ligne.
- **Paiements** : ils sont enregistrés à la main par vous. Le paiement en ligne automatique (Wave, CinetPay…) pourra être ajouté plus tard.
