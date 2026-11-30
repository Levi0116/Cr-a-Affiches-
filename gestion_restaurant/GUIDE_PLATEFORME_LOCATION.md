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

1. Construisez les paquets : `LOCATION=1 outils/paquets.sh`. Vous obtenez deux fichiers dans `dist/` :
   - le serveur, `amani-serveur-alwaysdata.tar.gz` ;
   - l'application, `amani-front-lws.zip`.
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

- **Où la déposer** : envoyez `amani-front-lws.zip` (version location, à la marque MonRestoDjaz) sur votre hébergement LWS, idéalement sur une adresse dédiée comme `app.monrestodjaz.com`.
- **Autoriser cette adresse** : ajoutez-la à la variable `ORIGINES` du serveur. Plusieurs adresses peuvent cohabiter, séparées par des virgules. Par exemple : `https://restaurant-chez-amani.com,https://app.monrestodjaz.com`.
- **Adresse unique** : tous les restaurants utilisent la même adresse. Une fois l'appareil lié, l'application prend l'identité de son restaurant.

## 4. Ajouter un restaurant

1. Dans la console, cliquez sur **Nouveau restaurant**.
2. Renseignez :
   - le nom, le slogan, les couleurs et le logo ;
   - le contact ;
   - le compte du patron : son nom et son **code PIN**, de 6 à 10 chiffres ;
   - le tarif mensuel, les mois payés d'avance (ou des jours d'essai gratuit) et le moyen de paiement.
3. La console affiche alors :
   - l'**identifiant du restaurant**, par exemple `le-grill-du-plateau` ;
   - un code de liaison de secours, valable 15 minutes.
4. Transmettez au patron l'identifiant du restaurant et son code PIN.

### Première connexion par le patron

1. Le patron ouvre l'application et choisit **Première connexion**.
2. Il saisit l'**identifiant du restaurant** et **son code**. L'appareil est lié au restaurant, et l'identité du restaurant (logo, nom, couleurs) reste enregistrée dessus.
3. Il va ensuite dans **Administration** :
   - **Appareils → Lier un appareil** : un QR code à scanner sur chaque tablette ou caisse ;
   - **Comptes** : ses serveuses, caissiers, etc.

Un employé ne peut pas faire la première connexion : la liaison par identifiant et code est réservée au compte administrateur du restaurant. Après 5 codes faux, la liaison est bloquée 15 minutes.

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

## 6. Historique et suivi

- **Historique** : tous les événements datés, avec leur auteur :
  - créations de restaurants, paiements et annulations ;
  - passages en retard et coupures automatiques ;
  - suspensions, modifications et connexions à la console.
- **Tableau de bord** :
  - nombre de restaurants à jour, en retard et coupés ;
  - encaissé du mois et total ;
  - revenu mensuel prévu ;
  - jours d'hébergement restants et taille de la base de données.

## 7. Sécurité

- **Console** :
  - accès par identifiant et mot de passe ;
  - 5 erreurs bloquent l'accès 15 minutes ;
  - la session dure 8 heures ;
  - changez le mot de passe dans **Hébergement & réglages**.
- **Mot de passe oublié** : relancez `npm run creer-proprietaire` avec le même identifiant pour le réinitialiser.
- **Coupure** : le blocage est appliqué par le serveur, sur toutes les routes. Il l'est aussi sur l'appareil, d'après les dates, même hors ligne.
- **Paiements** : ils sont enregistrés à la main par vous. Le paiement en ligne automatique (Wave, CinetPay…) pourra être ajouté plus tard.
