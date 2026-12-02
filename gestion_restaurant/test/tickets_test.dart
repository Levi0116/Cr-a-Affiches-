import 'package:flutter_test/flutter_test.dart';
import 'package:gestion_restaurant/core/format.dart';
import 'package:gestion_restaurant/models/modeles.dart';
import 'package:gestion_restaurant/services/ticket.dart';
import 'package:intl/date_symbol_data_local.dart';

void main() {
  setUpAll(() => initializeDateFormatting('fr_FR'));

  final heure = DateTime(2026, 12, 2, 20, 15);
  LigneCommande ligne(String id, String nom, int q, int pu, {bool offert = false, StatutLigne statut = StatutLigne.validee, int tour = 1}) =>
      LigneCommande(id: id, idArticle: nom, nom: nom, quantite: q, prixUnitaire: pu, tour: tour, heure: heure, offert: offert, statut: statut);

  final lignes = [
    ligne('1', 'Flag', 2, 1000),
    ligne('2', 'Garba', 1, 1500),
    ligne('3', 'Flag', 1, 1000, tour: 2),
    ligne('4', 'Coca', 1, 700, statut: StatutLigne.annulee),
    ligne('5', 'Eau', 1, 500, offert: true),
  ];
  final session = SessionTable(
    id: 's1', idTable: 't5', numeroTable: '5', idServeuse: 'a', nomServeuse: 'Awa', ouverture: heure, statut: StatutSession.addition, couverts: 3,
  );

  test('les articles identiques sont regroupés, même commandés en plusieurs fois', () {
    final g = regrouperLignes(lignes);
    final flag = g.firstWhere((l) => l.nom == 'Flag');
    expect(flag.quantite, 3);
    expect(flag.montant, 3000);
    expect(g.where((l) => l.nom == 'Flag'), hasLength(1));
  });

  test("l'addition liste la consommation lisible, sans les articles annulés, et n'est pas une facture", () {
    const r = Restaurant(id: 'r', nom: 'Chez Test');
    final html = ticketAdditionSession(r, session, lignes);
    expect(html, contains('ADDITION'));
    expect(html, contains('3 × Flag'));
    expect(html, contains('1 × Garba'));
    expect(html, contains('(offert)'));
    expect(html, isNot(contains('Coca')));
    expect(html, contains(fcfa(4500)));
    expect(html, contains('Table 5'));
    expect(html, contains('Awa'));
    expect(html, contains('pas une facture'));
  });

  test('la facture payée donne le moyen de paiement, le reçu et la monnaie rendue', () {
    const r = Restaurant(id: 'r', nom: 'Chez Test');
    final f = Facture(
      id: 'f', numero: 'F-0042', idSession: 's1', numeroTable: '5', nomServeuse: 'Awa', nomCaissier: 'Koffi',
      lignes: lignes, sousTotal: 4500, remise: 0, tva: 0, total: 4500, statut: StatutFacture.payee, date: heure,
      montantRecu: 5000, monnaieRendue: 500, moyenPaiement: 'Wave', payeeLe: heure,
    );
    final html = ticketFacture(r, f);
    expect(html, contains('FACTURE'));
    expect(html, contains('F-0042'));
    expect(html, contains('Wave'));
    expect(html, contains('Montant reçu'));
    expect(html, contains('Monnaie rendue'));
    expect(html, contains('Koffi'));
  });

  test('largeur automatique : le ticket suit le papier (58 ou 80 mm)', () {
    final auto = ticketFacture(const Restaurant(id: 'r', nom: 'X'), _facture());
    expect(auto, isNot(contains('size: 80mm')));
    expect(auto, contains('@media print and (max-width: 65mm)'));
    final f58 = ticketFacture(const Restaurant(id: 'r', nom: 'X', largeurTicket: 58), _facture());
    expect(f58, contains('size: 58mm auto'));
    final f80 = ticketFacture(const Restaurant(id: 'r', nom: 'X', largeurTicket: 80), _facture());
    expect(f80, contains('size: 80mm auto'));
  });
}

Facture _facture() => Facture(
  id: 'f', numero: 'F-1', idSession: 's', numeroTable: '1', nomServeuse: 'A', nomCaissier: 'B', lignes: const [],
  sousTotal: 0, remise: 0, tva: 0, total: 0, statut: StatutFacture.emise, date: DateTime(2026),
);
