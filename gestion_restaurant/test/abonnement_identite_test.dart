import 'package:flutter_test/flutter_test.dart';
import 'package:gestion_restaurant/services/abonnement.dart';
import 'package:gestion_restaurant/theme/identite.dart';

void main() {
  group('abonnement (calcul sur l’appareil, même hors ligne)', () {
    final a = EtatAbonnement.depuisJson({'etat': 'actif', 'fin': '2026-12-10', 'finGrace': '2026-12-16T00:00:00.000Z'});
    test('actif, puis délai de grâce, puis bloqué aux bonnes dates', () {
      expect(a.etatA(DateTime.utc(2026, 12, 10, 22)), 'actif');
      expect(a.etatA(DateTime.utc(2026, 12, 11, 8)), 'grace');
      expect(a.etatA(DateTime.utc(2026, 12, 15, 23)), 'grace');
      expect(a.etatA(DateTime.utc(2026, 12, 16, 0, 1)), 'bloque');
    });
    test('suspendu et illimité', () {
      expect(EtatAbonnement.depuisJson({'etat': 'suspendu'}).bloque, isTrue);
      expect(EtatAbonnement.depuisJson(null).bloque, isFalse);
      expect(EtatAbonnement.depuisJson({'etat': 'illimite'}).enRetard, isFalse);
    });
  });

  test('identité du restaurant dérivée de ses deux couleurs', () {
    final i = identiteDepuisServeur({
      'nom': 'Le Grill du Plateau',
      'slogan': 'Grillades',
      'couleurPrincipale': '#AA3300',
      'couleurSecondaire': '#102030',
    }, identiteGenerique);
    expect(i.nomRestaurant, 'Le Grill du Plateau');
    expect(i.principale.toARGB32(), 0xFFAA3300);
    expect(i.secondaire.toARGB32(), 0xFF102030);
    expect(i.logoAsset, isNull);
    // fond sombre bien plus sombre que le fond clair
    expect(i.nuit.computeLuminance(), lessThan(i.fond.computeLuminance()));
    // couleurs absentes : on garde celles de base
    expect(identiteDepuisServeur({'nom': 'X'}, identiteGenerique).principale, identiteGenerique.principale);
  });
}
