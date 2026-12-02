import '../core/calculs.dart';
import '../core/format.dart';
import '../models/modeles.dart';

/// Tickets thermiques (sections 4.5 et 4.6), mis en page en HTML pour la
/// largeur de l'imprimante de caisse : 80 mm (environ 48 caractères par
/// ligne) ou 58 mm (environ 32 caractères), avec `@page { size: …mm auto; }`.
/// Ils s'impriment de la même façon depuis un ordinateur, une tablette ou un
/// téléphone (voir services/impression).
String _e(String s) =>
    s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/// Polices et marges pour un rouleau de 80 mm (grand) ou de 58 mm (petit).
String _tailles({required bool petit}) => '''
body { padding: ${petit ? '2mm 2.5mm' : '3mm 4mm'}; font-size: ${petit ? 11 : 12.5}px; }
.nom { font-size: ${petit ? 14 : 17}px; }
.logo { max-width: ${petit ? 30 : 40}mm; }
.pu, .pied { font-size: ${petit ? 10 : 11}px; }
.total td, .titre { font-size: ${petit ? 15 : 19}px; }
.dup { font-size: ${petit ? 13 : 16}px; }
''';

/// `largeur` : 80 ou 58 pour forcer une largeur, 0 (automatique, par défaut)
/// pour suivre le papier de l'imprimante choisie : le ticket occupe toute la
/// largeur du rouleau et passe en petites polices dès que le papier fait
/// moins de 65 mm (rouleau de 58 mm). La même facture sort donc correctement
/// sur une imprimante 80 mm comme sur une mini-imprimante 58 mm.
String _style(int largeur) {
  final commun = '''
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Courier New', monospace; line-height: 1.35; color: #000; }
.c { text-align: center; } .b { font-weight: bold; }
.nom { font-weight: bold; }
.logo { max-height: 20mm; }
hr { border: none; border-top: 1px dashed #000; margin: 5px 0; }
hr.plein { border-top: 2px solid #000; }
table { width: 100%; border-collapse: collapse; }
td { vertical-align: top; padding: 1.5px 0; word-break: break-word; } td.r { text-align: right; white-space: nowrap; padding-left: 4px; }
.total td { font-weight: bold; padding-top: 4px; }
.barre { text-decoration: line-through; }
.titre { font-weight: bold; text-align: center; border: 2px solid #000; padding: 3px; margin: 4px 0 6px; letter-spacing: 1px; }
.dup { font-weight: bold; border: 2px dashed #000; padding: 2px; margin: 4px 0; text-align: center; }
.info td { padding: 0; }
.kv td:first-child { white-space: nowrap; }
.pied { text-align: center; }
''';
  if (largeur == 58 || largeur == 80) {
    return '@page { size: ${largeur}mm auto; margin: 0; }\nbody { width: ${largeur}mm; }\n$commun${_tailles(petit: largeur == 58)}';
  }
  return '''
@page { margin: 0; }
body { width: 100%; max-width: 80mm; }
$commun${_tailles(petit: false)}
@media print and (max-width: 65mm) { ${_tailles(petit: true)} }
@media screen and (max-width: 250px) { ${_tailles(petit: true)} }
''';
}

String _entete(Restaurant r) =>
    '''
<div class="c">
${r.logoUrl.isNotEmpty ? '<img class="logo" src="${_e(r.logoUrl)}"><br>' : ''}
<div class="nom">${_e(r.nom)}</div>
${r.adresse.isNotEmpty ? '<div>${_e(r.adresse)}</div>' : ''}
${r.telephone.isNotEmpty ? '<div>Tél : ${_e(r.telephone)}</div>' : ''}
${r.mentionsFacture.isNotEmpty ? '<div>${_e(r.mentionsFacture)}</div>' : ''}
</div><hr>''';

/// Articles identiques regroupés (même nom, même prix, même état), même
/// s'ils ont été commandés en plusieurs fois : le client lit « 3 × Flag »
/// au lieu de trois lignes séparées.
List<({String nom, int quantite, int prixUnitaire, int montant, bool annulee, bool offert})> regrouperLignes(List<LigneCommande> lignes) {
  final groupes = <String, ({String nom, int quantite, int prixUnitaire, int montant, bool annulee, bool offert})>{};
  for (final l in lignes) {
    final cle = '${l.nom}|${l.prixUnitaire}|${l.annulee}|${l.offert}';
    final g = groupes[cle];
    groupes[cle] = (
      nom: l.nom,
      quantite: (g?.quantite ?? 0) + l.quantite,
      prixUnitaire: l.prixUnitaire,
      montant: (g?.montant ?? 0) + l.montant,
      annulee: l.annulee,
      offert: l.offert,
    );
  }
  return groupes.values.toList();
}

String _lignes(List<LigneCommande> lignes, {bool avecAnnulees = true}) {
  final sb = StringBuffer('<table>');
  for (final l in regrouperLignes(lignes.where((l) => avecAnnulees || !l.annulee).toList())) {
    final cls = l.annulee ? ' class="barre"' : '';
    final suffixe = l.annulee ? ' (annulé)' : (l.offert ? ' (offert)' : '');
    sb.write(
      '<tr$cls><td>${l.quantite} × ${_e(l.nom)}$suffixe'
      '${l.quantite > 1 ? '<br><span class="pu">${fcfa(l.prixUnitaire)} l\'unité</span>' : ''}</td>'
      '<td class="r">${fcfa(l.montant)}</td></tr>',
    );
  }
  sb.write('</table>');
  return sb.toString();
}

String _page(Restaurant r, String corps) =>
    '<!doctype html><html><head><meta charset="utf-8"><style>${_style(r.largeurTicket)}</style></head><body>$corps</body></html>';

/// ADDITION : imprimée à la caisse dès que l'addition est demandée, remise
/// par la serveuse au client pour qu'il lise lui-même sa consommation.
/// Ce n'est pas une facture (pas de numéro, pas de paiement).
String ticketAddition(Restaurant r, SessionTable s, List<LigneCommande> lignes, {required int total, int remise = 0, String? motifRemise}) {
  final valides = lignes.where((l) => !l.annulee).toList();
  final nbArticles = valides.fold<int>(0, (n, l) => n + l.quantite);
  final sb = StringBuffer(_entete(r));
  sb.write('<div class="titre">ADDITION</div>');
  sb.write('<table class="info">');
  sb.write('<tr><td class="b">Table ${_e(s.numeroTable)}</td><td class="r">${s.couverts > 0 ? '${s.couverts} couvert${s.couverts > 1 ? 's' : ''}' : ''}</td></tr>');
  sb.write('<tr><td>Serveuse : ${_e(s.nomServeuse)}</td><td class="r"></td></tr>');
  sb.write('<tr><td>${dateHeure(DateTime.now())}</td><td class="r"></td></tr>');
  sb.write('</table><hr>');
  sb.write(_lignes(valides, avecAnnulees: false));
  sb.write('<hr><table>');
  sb.write('<tr><td>Nombre d\'articles</td><td class="r">$nbArticles</td></tr>');
  if (remise > 0) {
    sb.write('<tr><td>Sous-total</td><td class="r">${fcfa(total + remise)}</td></tr>');
    sb.write('<tr><td>Remise${motifRemise != null ? ' (${_e(motifRemise)})' : ''}</td><td class="r">-${fcfa(remise)}</td></tr>');
  }
  sb.write('</table><hr class="plein"><table><tr class="total"><td>À PAYER</td><td class="r">${fcfa(total)}</td></tr></table><hr class="plein">');
  sb.write('<div class="pied">Paiement : espèces, Wave, Orange Money,<br>MTN MoMo, Moov Money</div><hr>');
  sb.write('<div class="pied b">Ce document n\'est pas une facture.</div>');
  sb.write('<div class="pied">Votre facture vous sera remise<br>après le paiement. Merci !</div>');
  return _page(r, sb.toString());
}

/// Addition d'une table à partir de toutes ses lignes : seules les lignes
/// encore à facturer (non annulées, pas déjà sur une facture) sont reprises,
/// avec la remise de la table.
String ticketAdditionSession(Restaurant r, SessionTable s, List<LigneCommande> lignes) {
  final aFacturer = lignes.where((l) => !l.annulee && l.idFacture == null).toList();
  final t = calculerTotaux(aFacturer.map((l) => l.calcul), remise: s.remise, tauxTva: r.tauxTvaEffectif);
  return ticketAddition(r, s, aFacturer, total: t.total, remise: t.remise, motifRemise: s.remise?.motif);
}

/// FACTURE : imprimée après le paiement, avec toutes les informations
/// (numéro, détail, total, moyen de paiement, montant reçu, monnaie rendue).
String ticketFacture(Restaurant r, Facture f, {bool duplicata = false}) {
  final sb = StringBuffer(_entete(r));
  sb.write('<div class="titre">FACTURE</div>');
  if (duplicata) sb.write('<div class="dup">DUPLICATA</div>');
  sb.write('<table class="info">');
  sb.write('<tr><td class="b">N° ${_e(f.numero)}${f.partie != null ? ' (part ${f.partie})' : ''}</td><td class="r"></td></tr>');
  sb.write('<tr><td>Date : ${dateHeure(f.date)}</td><td class="r"></td></tr>');
  sb.write('<tr><td>Table : ${_e(f.numeroTable)}</td><td class="r"></td></tr>');
  sb.write('<tr><td>Serveuse : ${_e(f.nomServeuse)}</td><td class="r"></td></tr>');
  sb.write('<tr><td>Caisse : ${_e(f.nomCaissier)}</td><td class="r"></td></tr>');
  sb.write('</table><hr>');
  sb.write(_lignes(f.lignes));
  sb.write('<hr><table>');
  sb.write('<tr><td>Sous-total</td><td class="r">${fcfa(f.sousTotal)}</td></tr>');
  if (f.remise > 0) {
    sb.write(
      '<tr><td>Remise${f.motifRemise != null ? ' (${_e(f.motifRemise!)})' : ''}</td>'
      '<td class="r">-${fcfa(f.remise)}</td></tr>',
    );
  }
  if (f.partie != null) {
    sb.write('<tr><td>Total table</td><td class="r">${fcfa(f.sousTotal - f.remise)}</td></tr>');
  }
  if (f.tva > 0) {
    sb.write('<tr><td>dont TVA</td><td class="r">${fcfa(f.tva)}</td></tr>');
  }
  sb.write(
    '</table><hr class="plein"><table><tr class="total"><td>TOTAL${f.partie != null ? ' PART' : ''}</td>'
    '<td class="r">${fcfa(f.total)}</td></tr></table><hr class="plein"><table class="kv">',
  );
  if (f.statut == StatutFacture.payee) {
    sb.write('<tr><td>Moyen de paiement</td><td class="r b">${_e(f.moyenPaiement ?? 'Espèces')}</td></tr>');
    sb.write('<tr><td>Montant reçu</td><td class="r">${fcfa(f.montantRecu)}</td></tr>');
    sb.write('<tr><td>Monnaie rendue</td><td class="r">${fcfa(f.monnaieRendue)}</td></tr>');
    sb.write('<tr><td>Payée le</td><td class="r">${dateHeure(f.payeeLe ?? f.date)}</td></tr>');
    sb.write('</table><div class="c b" style="margin-top:4px">*** PAYÉE ***</div>');
  } else if (f.statut == StatutFacture.credit) {
    sb.write('<tr><td colspan="2" class="b">À CRÉDIT (ardoise)</td></tr></table>');
  } else {
    sb.write('<tr><td colspan="2" class="b">NON RÉGLÉE</td></tr></table>');
  }
  sb.write('<hr><div class="pied">${_e(r.messageBasTicket)}</div>');
  return _page(r, sb.toString());
}

/// Rapport de clôture de caisse.
String ticketCloture(Restaurant r, JourneeCaisse j, {required int nbFactures}) {
  final sb = StringBuffer(_entete(r));
  sb.write('<div class="c b">CLÔTURE DE CAISSE</div>');
  sb.write('<div>Ouverture : ${dateHeure(j.ouverture)}</div>');
  if (j.cloture != null) sb.write('<div>Clôture : ${dateHeure(j.cloture!)}</div>');
  sb.write('<div>Caissier : ${_e(j.caissier)}</div><hr><table>');
  sb.write('<tr><td>Fond de caisse</td><td class="r">${fcfa(j.fond)}</td></tr>');
  sb.write('<tr><td>Encaissements ($nbFactures)</td><td class="r">${fcfa(j.totalEncaisse)}</td></tr>');
  sb.write('<tr class="b"><td>Total théorique</td><td class="r">${fcfa(j.totalTheorique)}</td></tr>');
  sb.write('<tr><td>Argent compté</td><td class="r">${fcfa(j.totalCompte ?? 0)}</td></tr>');
  sb.write('<tr class="total"><td>ÉCART</td><td class="r">${fcfa(j.ecart ?? 0)}</td></tr>');
  sb.write('</table><hr><div class="c">Journée verrouillée</div>');
  return _page(r, sb.toString());
}
