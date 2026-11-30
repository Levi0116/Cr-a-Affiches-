import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'donnees/base.dart';
import 'features/connexion/accueil.dart';
import 'features/liaison/racine.dart';
import 'services/db.dart';
import 'services/donnees_demo.dart';
import 'services/serveur_appareils.dart';
import 'donnees/stockage.dart';
import 'theme/identite.dart';
import 'state/providers.dart';

/// `--dart-define=SERVEUR=true` : PWA reliée au serveur Node.js + MySQL.
/// Sinon : mode démonstration, données en mémoire, sans serveur.
const modeServeur = bool.fromEnvironment('SERVEUR');

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting('fr');
  if (modeServeur) {
    // Identité du restaurant gardée sur l'appareil depuis sa liaison : elle
    // est appliquée avant le premier affichage (thème, nom, logo).
    try {
      final brut = (await (await Stockage.persistant('amani-reglages')).toutLire())['identite'];
      if (brut != null) appliquerIdentite(jsonDecode(brut) as Map<String, dynamic>);
    } catch (_) {}
    // RacineServeur englobe l'application entière : les écrans ouverts par
    // la navigation (commande, dialogues) voient ainsi les données.
    runApp(const RacineServeur());
  } else {
    final appareil = kIsWeb ? 'caisse-web' : 'tablette';
    final db = RestoDb(fs: BaseLocale.autonome(), idRestaurant: 'demo', appareil: appareil);
    await remplirDemo(db);
    runApp(
      ProviderScope(
        overrides: [dbProvider.overrideWithValue(db), serveurAppareilsProvider.overrideWithValue(ServeurDemo(db))],
        child: const GestionRestaurantApp(accueil: Accueil()),
      ),
    );
  }
}
