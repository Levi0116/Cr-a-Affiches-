import 'package:material_ui/material_ui.dart';

import 'theme/app_theme.dart';
import 'theme/identite.dart';

/// Application (thème, langue, écran d'accueil).
class GestionRestaurantApp extends StatelessWidget {
  final Widget accueil;

  /// Bandeau affiché au-dessus de tous les écrans (ex. abonnement à renouveler).
  final Widget? bandeau;
  const GestionRestaurantApp({super.key, required this.accueil, this.bandeau});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: identite.nomRestaurant,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.clair,
      locale: const Locale('fr'),
      supportedLocales: const [Locale('fr')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      home: accueil,
      builder: bandeau == null
          ? null
          : (context, enfant) => Column(
              children: [
                bandeau!,
                Expanded(child: enfant ?? const SizedBox()),
              ],
            ),
    );
  }
}
