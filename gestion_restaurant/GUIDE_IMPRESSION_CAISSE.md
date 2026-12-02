# Addition, facture et imprimante de caisse

## 1. Le déroulement à table

1. **La serveuse prend la commande** sur sa tablette ou son téléphone et la valide. Elle ajoute les nouvelles consommations au fur et à mesure : tout s'ajoute à la même table.
2. **Le client demande l'addition** : la serveuse touche **Demander l'addition**.
3. **La caisse imprime l'addition toute seule** :
   - elle reprend **toutes les consommations de la table** ;
   - les articles identiques sont regroupés, par exemple « 3 × Bière Flag 66 cl » même s'ils ont été commandés en plusieurs fois ;
   - on y lit le prix à l'unité, le nombre d'articles et le **total à payer** en gros ;
   - la mention « Ce document n'est pas une facture » y figure.

   La serveuse récupère l'addition et la remet au client, qui vérifie lui-même sa consommation.
4. **Le client paie** et la serveuse apporte l'argent à la caisse.
5. **La caissière encaisse** : elle choisit le moyen de paiement (espèces, Wave, Orange Money, MTN MoMo, Moov Money, carte) et, en espèces, la somme donnée.
6. **La caisse imprime la facture**, qui comporte :
   - le numéro, la date, la table, la serveuse et la caissière ;
   - le détail des consommations, la remise et la TVA s'il y en a, et le total ;
   - le moyen de paiement, le montant reçu, la monnaie rendue et l'heure du paiement.

Si l'addition n'est pas sortie (imprimante éteinte, papier vide) : dans **Caisse → Tables**, ouvrez la table et touchez **Réimprimer l'addition**.

## 2. Imprimante 58 mm ou 80 mm : réglage automatique

Par défaut (**Paramètres → Papier de l'imprimante de caisse → Automatique**), l'addition et la facture **s'adaptent toutes seules à la largeur du rouleau** : grandes polices sur du 80 mm, plus petites sur du 58 mm. Rien à régler si l'imprimante change.

Si une imprimante sort un ticket mal cadré, forcez **80 mm** ou **58 mm** dans ce même réglage.

## 3. La caisse peut être un ordinateur, une tablette ou un téléphone

Seul l'appareil de caisse imprime automatiquement les additions. C'est l'appareil lié avec le poste **Caissier**. Le téléphone du patron n'imprime pas.

### Ordinateur (Windows) : impression sans clic

- Imprimante thermique en USB, réglée comme **imprimante par défaut**.
- Lancez l'application avec le raccourci Chrome `--kiosk-printing` (voir `MISE_EN_SERVICE.md`). Chaque ticket sort directement, sans fenêtre.

### Tablette ou téléphone Android

1. Installez **RawBT** (service d'impression pour imprimantes thermiques) depuis le Play Store, ou le service d'impression du fabricant de l'imprimante.
2. Reliez l'imprimante en **Bluetooth** (appairage dans les réglages Android) ou en **USB OTG**. Dans RawBT, choisissez l'imprimante et la largeur du papier (58 ou 80 mm).
3. Dans **Réglages Android → Impression**, activez le service RawBT.
4. Ouvrez l'application dans Chrome, installée sur l'écran d'accueil.

À chaque addition ou facture, la fenêtre d'impression Android s'ouvre avec l'imprimante déjà choisie : **un seul geste sur « Imprimer »**. Laissez l'écran Caisse ouvert, et l'appareil branché sur secteur.

### iPhone ou iPad

L'impression passe par **AirPrint**. Peu d'imprimantes thermiques le proposent : pour une caisse, préférez une tablette Android ou un ordinateur.
