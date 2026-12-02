import 'dart:convert';
import 'dart:typed_data';

import 'package:material_ui/material_ui.dart';

/// ============================================================================
///  IDENTITÉ VISUELLE DU RESTAURANT — le seul fichier à modifier
/// ============================================================================
///
/// Tout le design de l'application (couleurs claires et sombres, polices,
/// arrondis, logo, animations) est lu depuis [identite]. Pour une autre
/// charte : remplacer les valeurs ci-dessous.
///
/// - couleurs : 0xFF + RRGGBB (ex. #F55A0A → 0xFFF55A0A) ;
/// - polices : fichiers .ttf dans assets/fonts/, déclarés dans pubspec.yaml ;
/// - logo : image dans assets/images/.
///
/// Identité actuelle : **Restaurant Chez les Amani**, d'après le logo :
/// orange cloche (#FD5D09), vert forêt (#0A3116) et crème (#FFF3D3).
class IdentiteVisuelle {
  // --- Couleurs de marque (tirées du logo) ----------------------------------
  /// Orange du logo : actions principales, éléments actifs.
  final Color principale;

  /// Vert forêt du logo : marque, en-têtes, mode clair.
  final Color secondaire;

  /// Crème du logo : accents sur fond sombre, surfaces chaudes.
  final Color accent;

  // --- Mode clair (administration, stock, caisse) ---------------------------
  final Color fond;
  final Color surface;
  final Color texte;

  // --- Mode sombre (plan de salle, prise de commande, connexion) ------------
  /// Obsidienne teintée du vert du logo.
  final Color nuit;
  final Color surfaceSombre;
  final Color surfaceSombreElevee;
  final Color texteSombre;

  // --- États des tables (section 3.1 du cahier des charges) -----------------
  // Validés (contraste, daltonisme) ; l'état est toujours écrit en toutes
  // lettres à côté, la couleur n'est jamais le seul indice.
  final Color tableLibre;
  final Color tableOccupee;
  final Color tableAddition;
  final Color erreur;

  /// Or chaud (dérivé de la crème du logo) : liserés, motif, distinctions.
  final Color or;

  // --- Typographie -------------------------------------------------------------
  /// Police de marque (titres d'écran, nom, slogan) : serif chaleureuse.
  final String policeMarque;

  /// Titres d'interface, numéros de table, montants.
  final String policeTitres;

  /// Interface et texte courant.
  final String policeTexte;

  // --- Formes, logo, motif, animations -------------------------------------------
  final double arrondi;
  final String? logoAsset;

  /// Logo envoyé par la plateforme (prioritaire sur [logoAsset]).
  final Uint8List? logoOctets;

  // --- Textes de marque --------------------------------------------------------
  final String nomRestaurant;
  final String slogan;
  final String prestations;
  final bool motif;

  /// 1.0 = vitesse normale ; 0 = aucune animation. Le réglage d'accessibilité
  /// « réduire les animations » de l'appareil est toujours respecté.
  final double vitesseAnimations;

  const IdentiteVisuelle({
    required this.principale,
    required this.secondaire,
    required this.accent,
    required this.fond,
    required this.surface,
    required this.texte,
    required this.nuit,
    required this.surfaceSombre,
    required this.surfaceSombreElevee,
    required this.texteSombre,
    required this.tableLibre,
    required this.tableOccupee,
    required this.tableAddition,
    required this.erreur,
    required this.or,
    required this.policeMarque,
    required this.policeTitres,
    required this.policeTexte,
    this.arrondi = 20,
    this.logoAsset,
    this.logoOctets,
    this.nomRestaurant = 'Restaurant',
    this.slogan = '',
    this.prestations = '',
    this.motif = true,
    this.vitesseAnimations = 1,
  });
}

/// Identité de départ, choisie à la compilation :
/// - par défaut : Restaurant Chez les Amani ;
/// - `--dart-define=GENERIQUE=true` : version neutre MonRestoDjaz (location
///   de l'application à plusieurs restaurants, démonstrations).
final identiteParDefaut = bool.fromEnvironment('GENERIQUE')
    ? (bool.fromEnvironment('SERVEUR') ? identitePlateforme : identiteGenerique)
    : identiteAmani;

/// Plateforme de location, avant la liaison de l'appareil à un restaurant :
/// marque MonRestoDjaz (remplacée ensuite par l'identité du restaurant).
final identitePlateforme = identiteDepuisServeur({
  'nom': 'MonRestoDjaz',
  'slogan': 'L’application qui fait tourner votre restaurant',
  'prestations': 'Commandes · Caisse · Stock · Pilotage',
}, identiteGenerique);

/// Identité active. En location, elle est remplacée au démarrage par celle du
/// restaurant auquel l'appareil est lié (nom, slogan, couleurs, logo définis
/// dans la console de la plateforme et gardés sur l'appareil).
IdentiteVisuelle identite = identiteParDefaut;

/// Applique l'identité reçue du serveur (voir `identitePublique` côté Node).
void appliquerIdentite(Map<String, dynamic>? j) {
  identite = j == null ? identiteParDefaut : identiteDepuisServeur(j, identiteParDefaut);
}

/// Construit l'identité d'un restaurant à partir de son nom, de ses deux
/// couleurs et de son logo : toute la palette (modes clair et sombre) est
/// dérivée des deux couleurs.
IdentiteVisuelle identiteDepuisServeur(Map<String, dynamic> j, IdentiteVisuelle base) {
  Color? couleur(Object? v) {
    final t = (v is String ? v : '').replaceFirst('#', '');
    final n = t.length == 6 ? int.tryParse(t, radix: 16) : null;
    return n == null ? null : Color(0xFF000000 | n);
  }

  Uint8List? logo;
  final l = j['logo'];
  if (l is String && l.startsWith('data:image/') && l.contains('base64,') && !l.startsWith('data:image/svg')) {
    try {
      logo = base64Decode(l.substring(l.indexOf('base64,') + 7));
    } catch (_) {}
  }
  final p = couleur(j['couleurPrincipale']);
  final s = couleur(j['couleurSecondaire']);
  Color teinte(Color c, double lum, {double? sat}) {
    final h = HSLColor.fromColor(c);
    return h.withLightness(lum).withSaturation(sat ?? h.saturation.clamp(0, 0.65)).toColor();
  }

  String txt(String cle, String defaut) => (j[cle] is String && (j[cle] as String).trim().isNotEmpty) ? (j[cle] as String).trim() : defaut;
  return IdentiteVisuelle(
    principale: p ?? base.principale,
    secondaire: s ?? base.secondaire,
    accent: p == null ? base.accent : teinte(p, 0.86, sat: 0.9),
    or: base.or,
    fond: s == null ? base.fond : teinte(s, 0.945, sat: 0.22),
    surface: s == null ? base.surface : teinte(s, 0.985, sat: 0.3),
    texte: s == null ? base.texte : teinte(s, 0.13),
    nuit: s == null ? base.nuit : teinte(s, 0.07),
    surfaceSombre: s == null ? base.surfaceSombre : teinte(s, 0.115),
    surfaceSombreElevee: s == null ? base.surfaceSombreElevee : teinte(s, 0.16),
    texteSombre: base.texteSombre,
    tableLibre: base.tableLibre,
    tableOccupee: base.tableOccupee,
    tableAddition: base.tableAddition,
    erreur: base.erreur,
    policeMarque: base.policeMarque,
    policeTitres: base.policeTitres,
    policeTexte: base.policeTexte,
    arrondi: base.arrondi,
    // Un restaurant sans logo affiche son monogramme, jamais le logo d'un autre.
    logoAsset: null,
    logoOctets: logo,
    nomRestaurant: txt('nom', base.nomRestaurant),
    slogan: j['slogan'] is String ? (j['slogan'] as String).trim() : base.slogan,
    prestations: j['prestations'] is String ? (j['prestations'] as String).trim() : base.prestations,
    motif: base.motif,
    vitesseAnimations: base.vitesseAnimations,
  );
}

/// Version neutre, aux couleurs de MonRestoDjaz, pour présenter l'application
/// à n'importe quel restaurant (« votre logo, votre nom, vos couleurs »).
const identiteGenerique = IdentiteVisuelle(
  principale: Color(0xFFFF7A1A), // orange mangue
  secondaire: Color(0xFF13234A), // bleu nuit
  accent: Color(0xFFFFE0B3),
  or: Color(0xFFFFC14D),
  fond: Color(0xFFF4F1EA),
  surface: Color(0xFFFFFDF8),
  texte: Color(0xFF15203A),
  nuit: Color(0xFF0A1226),
  surfaceSombre: Color(0xFF121D38),
  surfaceSombreElevee: Color(0xFF1A2849),
  texteSombre: Color(0xFFF5F2EC),
  tableLibre: Color(0xFF16A34A),
  tableOccupee: Color(0xFFE39A0E),
  tableAddition: Color(0xFF3B7BF2),
  erreur: Color(0xFFE5484D),
  policeMarque: 'Fraunces',
  policeTitres: 'PlusJakartaSans',
  policeTexte: 'Inter',
  arrondi: 22,
  logoAsset: null, // monogramme en attendant le logo du restaurant
  nomRestaurant: 'Votre Restaurant',
  slogan: 'Votre logo, votre nom, vos couleurs',
  prestations: 'Cuisine · Grillades · Boissons',
  motif: true,
  vitesseAnimations: 1,
);

/// Restaurant Chez les Amani — « Signature Amani ».
///
/// Couleurs du logo (orange, vert forêt, crème) déclinées en deux ambiances :
/// nuit de forêt (service en salle) et sable chaud (caisse, gestion).
const identiteAmani = IdentiteVisuelle(
  principale: Color(0xFFF55A0A), // orange braise (logo)
  secondaire: Color(0xFF0B3A1C), // vert forêt (logo)
  accent: Color(0xFFFFE2AE), // crème (logo)
  or: Color(0xFFE5A53A), // or chaud
  fond: Color(0xFFF6EEDF), // sable
  surface: Color(0xFFFFFCF6), // ivoire
  texte: Color(0xFF13281B), // vert presque noir
  nuit: Color(0xFF06170D), // nuit de forêt
  surfaceSombre: Color(0xFF0C2516),
  surfaceSombreElevee: Color(0xFF133320),
  texteSombre: Color(0xFFFFF4DF), // crème
  tableLibre: Color(0xFF16A34A), // vert feuille
  tableOccupee: Color(0xFFE39A0E), // ocre doré
  tableAddition: Color(0xFF3B7BF2), // bleu
  erreur: Color(0xFFE5484D),
  policeMarque: 'Fraunces',
  policeTitres: 'PlusJakartaSans',
  policeTexte: 'Inter',
  arrondi: 22,
  logoAsset: 'assets/images/logo_amani.png',
  nomRestaurant: 'Restaurant Chez les Amani',
  slogan: 'Le goût de l’Afrique, la signature AMANI',
  prestations: 'Cuisine ivoirienne · Grillades · Boissons',
  motif: true,
  vitesseAnimations: 1,
);
