import 'dart:async';
import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../app.dart';
import '../../donnees/api.dart';
import '../../donnees/base.dart';
import '../../donnees/stockage.dart';
import '../../donnees/synchro.dart';
import '../../services/abonnement.dart';
import '../../services/db.dart';
import '../../services/plateforme/plateforme.dart';
import '../../services/serveur_appareils.dart';
import '../../state/providers.dart';
import '../../theme/animated_widgets.dart';
import '../../theme/app_theme.dart';
import '../../theme/identite.dart';
import '../../theme/motif.dart';
import '../connexion/accueil.dart';
import 'abonnement_ui.dart';
import 'ecran_liaison.dart';

/// Ce que l'appareil garde de sa liaison (dans IndexedDB, séparé des données).
class _Liaison {
  final String jeton;
  final String idRestaurant;
  final String idAppareil;
  final String nomAppareil;
  final String type;
  final bool admin;
  final String roles;
  const _Liaison(this.jeton, this.idRestaurant, this.idAppareil, this.nomAppareil, this.type, this.admin, [this.roles = '']);
}

/// Démarrage de la PWA reliée au serveur Node.js :
///
/// - appareil non lié → écran de liaison (code ou QR fourni par l'administrateur) ;
/// - appareil lié → copie locale chargée tout de suite (fonctionne sans
///   internet), puis synchronisation en arrière-plan.
class RacineServeur extends StatefulWidget {
  const RacineServeur({super.key});

  @override
  State<RacineServeur> createState() => _RacineServeurState();
}

class _RacineServeurState extends State<RacineServeur> {
  Stockage? _reglages;
  _Liaison? _liaison;
  RestoDb? _db;
  Synchro? _synchro;
  ServeurApi? _serveur;
  bool _chargement = true;
  EtatAbonnement _abonnement = EtatAbonnement.illimite;
  String _etatAffiche = 'illimite';
  Timer? _horloge;
  final _api = Api(base: Api.adresseParDefaut());

  @override
  void initState() {
    super.initState();
    unawaited(_demarrer());
  }

  @override
  void dispose() {
    _synchro?.arreter();
    _horloge?.cancel();
    super.dispose();
  }

  /// Abonnement reçu du serveur : gardé sur l'appareil (valable hors ligne).
  Future<void> _majAbonnement(Object? j) async {
    if (j is! Map<String, dynamic>) return;
    _abonnement = EtatAbonnement.depuisJson(j);
    await _reglages?.ecrire('abonnement', jsonEncode(j));
    if (mounted) setState(() => _etatAffiche = _abonnement.etatActuel);
  }

  /// Interroge le serveur (démarrage, refus d'accès, bouton « J'ai payé »).
  Future<void> _verifierAbonnement() async {
    try {
      final r = await _api.etatAppareil(versionIdentite: _versionIdentite);
      await _majAbonnement(r['abonnement']);
      await _majIdentite(r['identite']);
      final roles = ((r['appareil'] as Map?)?['roles'] as List? ?? const []).join(',');
      _serveur?.postes = lirePostes(roles);
      await _reglages?.ecrire('roles', roles);
    } on ErreurApi catch (e) {
      if (e.appareilRetire) await _appareilRetire();
    } catch (_) {}
  }

  String? _versionIdentite;

  /// Identité du restaurant (nom, couleurs, logo) modifiée dans la console :
  /// gardée sur l'appareil et appliquée au prochain démarrage.
  Future<void> _majIdentite(Object? j) async {
    if (j is! Map<String, dynamic>) return;
    final version = j['version'] as String? ?? '';
    if (version == _versionIdentite || !j.containsKey('logo')) return;
    _versionIdentite = version;
    await _reglages?.ecrire('identite', jsonEncode(j));
  }

  Future<void> _demarrer() async {
    final r = _reglages = await Stockage.persistant('amani-reglages');
    final v = await r.toutLire();
    // Adresse du serveur : config.json (si présent), sinon la dernière connue
    // (démarrage hors ligne), sinon la même adresse que l'application.
    final configuree = await Api.lireConfiguration();
    if (configuree != null) {
      _api.base = configuree;
      await r.ecrire('api', configuree.toString());
    } else if (v['api'] != null) {
      _api.base = Uri.parse(v['api']!);
    }
    if (v['abonnement'] != null) {
      try {
        _abonnement = EtatAbonnement.depuisJson(jsonDecode(v['abonnement']!) as Map<String, dynamic>);
        _etatAffiche = _abonnement.etatActuel;
      } catch (_) {}
    }
    if (v['identite'] != null) {
      try {
        _versionIdentite = (jsonDecode(v['identite']!) as Map<String, dynamic>)['version'] as String?;
      } catch (_) {}
    }
    // Le délai de grâce et la coupure arrivent aussi hors ligne, à la bonne date.
    _horloge = Timer.periodic(const Duration(minutes: 1), (_) {
      final e = _abonnement.etatActuel;
      if (e != _etatAffiche && mounted) setState(() => _etatAffiche = e);
    });
    if (v['demande'] != null) {
      try {
        _demande = DemandeEnCours.depuisJson(jsonDecode(v['demande']!) as Map<String, dynamic>);
      } catch (_) {}
    }
    if (v['jeton'] != null && v['restaurant'] != null) {
      _liaison = _Liaison(
        v['jeton']!,
        v['restaurant']!,
        v['appareil'] ?? '',
        v['nomAppareil'] ?? '',
        v['type'] ?? 'tablette',
        v['admin'] == '1',
        v['roles'] ?? '',
      );
      await _ouvrir();
    }
    if (mounted) setState(() => _chargement = false);
  }

  Future<void> _lier(String code) async => _enregistrerLiaison(await _api.lier(code));

  /// Première connexion du restaurant : le patron (identifiant + code PIN).
  Future<void> _lierPatron(String restaurant, String pin) async =>
      _enregistrerLiaison(await _api.lierPatron(restaurant: restaurant, pin: pin, nom: 'Appareil du patron'));

  DemandeEnCours? _demande;

  /// Appareil du personnel : demande envoyée au patron du restaurant.
  Future<DemandeEnCours> _demander(String restaurant, String nom, String type) async {
    final r = await _api.demanderLiaison(restaurant: restaurant, nom: nom, type: type);
    final d = DemandeEnCours(
      id: r['id'] as String,
      secret: r['secret'] as String,
      restaurant: restaurant,
      nomRestaurant: (r['restaurant'] as Map?)?['nom'] as String? ?? '',
      nomAppareil: nom,
    );
    _demande = d;
    await _reglages?.ecrire('demande', jsonEncode(d.versJson()));
    return d;
  }

  /// Réponse du patron : la liaison est enregistrée dès qu'il accepte.
  Future<String> _suivre(DemandeEnCours d) async {
    final r = await _api.suivreDemande(d.id, d.secret);
    final statut = r['statut'] as String? ?? 'attente';
    if (statut == 'acceptee') await _enregistrerLiaison(r);
    if (statut != 'attente') {
      _demande = null;
      await _reglages?.supprimerTout(['demande']);
    }
    return statut;
  }

  Future<void> _annulerDemande(DemandeEnCours d) async {
    _demande = null;
    await _reglages?.supprimerTout(['demande']);
    await _api.annulerDemande(d.id, d.secret);
  }

  /// Garde la liaison, l'identité du restaurant et son abonnement sur l'appareil.
  Future<void> _enregistrerLiaison(Map<String, dynamic> r) async {
    final a = r['appareil'] as Map<String, dynamic>;
    final resto = r['restaurant'] as Map<String, dynamic>;
    await _reglages!.ecrireTout({
      'jeton': r['jeton'] as String,
      'restaurant': resto['id'] as String,
      'appareil': a['id'] as String,
      'nomAppareil': a['nom'] as String,
      'type': a['type'] as String,
      'admin': a['admin'] == true ? '1' : '0',
      'roles': (a['roles'] as List? ?? const []).join(','),
      if (r['identite'] is Map) 'identite': jsonEncode(r['identite']),
      if (r['abonnement'] is Map) 'abonnement': jsonEncode(r['abonnement']),
    });
    if (r['identite'] is Map) {
      appliquerIdentite(r['identite'] as Map<String, dynamic>);
      _versionIdentite = (r['identite'] as Map)['version'] as String?;
    }
    if (r['abonnement'] is Map) _abonnement = EtatAbonnement.depuisJson(r['abonnement'] as Map<String, dynamic>);
    _liaison = _Liaison(
      r['jeton'] as String,
      resto['id'] as String,
      a['id'] as String,
      a['nom'] as String,
      a['type'] as String,
      a['admin'] == true,
      (a['roles'] as List? ?? const []).join(','),
    );
  }

  Future<void> _ouvrir() async {
    final l = _liaison!;
    _api.jetonAppareil = l.jeton;
    final base = BaseLocale(await Stockage.persistant('amani-donnees-${l.idRestaurant}'));
    await base.ouvrir();
    final db = RestoDb(fs: base, idRestaurant: l.idRestaurant, appareil: '${l.type}-${l.idAppareil.substring(0, 6)}');
    final serveur = ServeurApi(api: _api, base: base, appareilAdmin: l.admin, postes: lirePostes(l.roles));
    // Postes, abonnement et identité à jour depuis le serveur (en arrière-plan ;
    // hors ligne : ce qui est gardé sur l'appareil).
    _serveur = serveur;
    unawaited(_verifierAbonnement());
    db.adminConfirme = () => serveur.appareilAdmin || _api.session != null;
    final synchro = Synchro(base: base, api: _api, idRestaurant: l.idRestaurant)
      ..surAppareilRetire = _appareilRetire
      ..surAbonnementBloque = () => unawaited(_verifierAbonnement());
    synchro.etat.addListener(() {
      db.enLigne.value = synchro.etat.value.enLigne;
      db.enAttente.value = synchro.etat.value.enAttente;
      final err = synchro.etat.value.derniereErreur;
      if (err != null) db.derniereErreur.value = err;
    });
    // Premier démarrage : on attend les données avant d'afficher l'accueil.
    if (base.revision == 0) {
      try {
        await synchro.recevoir().timeout(const Duration(seconds: 30));
      } catch (_) {}
    }
    synchro.demarrer();
    _db = db;
    _synchro = synchro;
    _serveur = serveur;
  }

  /// L'administrateur a retiré cet appareil : on efface tout ce qu'il gardait.
  Future<void> _appareilRetire() async {
    final l = _liaison;
    _synchro?.arreter();
    await _reglages?.vider();
    if (l != null) await (await Stockage.persistant('amani-donnees-${l.idRestaurant}')).vider();
    if (!mounted) return;
    setState(() {
      _liaison = null;
      _db = null;
      _synchro = null;
      _serveur = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_chargement) return const GestionRestaurantApp(key: ValueKey('demarrage'), accueil: _Demarrage());
    if (_db == null) {
      return GestionRestaurantApp(
        key: const ValueKey('liaison'),
        accueil: EcranLiaison(
          lier: _lier,
          lierPatron: _lierPatron,
          demander: _demander,
          suivre: _suivre,
          annuler: _annulerDemande,
          demandeInitiale: _demande,
          onLie: () async {
            // Redémarrage : l'identité du restaurant (thème, nom, logo) s'applique partout.
            if (rechargerPage()) return;
            setState(() => _chargement = true);
            await _ouvrir();
            if (mounted) setState(() => _chargement = false);
          },
        ),
      );
    }
    // Le ProviderScope est AU-DESSUS de MaterialApp : tous les écrans et
    // dialogues ouverts par la navigation ont accès aux données.
    // Abonnement impayé (après le délai de grâce) ou restaurant suspendu :
    // l'application est bloquée pour tout le personnel.
    if (_abonnement.bloque) {
      return GestionRestaurantApp(
        key: const ValueKey('blocage'),
        accueil: EcranBlocage(abonnement: _abonnement, reessayer: _verifierAbonnement),
      );
    }
    return ProviderScope(
      key: ValueKey(_db),
      overrides: [dbProvider.overrideWithValue(_db!), serveurAppareilsProvider.overrideWithValue(_serveur!)],
      child: GestionRestaurantApp(
        accueil: const Accueil(),
        bandeau: _abonnement.enRetard ? BandeauAbonnement(abonnement: _abonnement) : null,
      ),
    );
  }
}

class _Demarrage extends StatelessWidget {
  const _Demarrage();
  @override
  Widget build(BuildContext context) => Theme(
    data: AppTheme.sombre,
    child: Scaffold(
      backgroundColor: identite.nuit,
      body: FondMotif(
        couleurFond: identite.nuit,
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TweenAnimationBuilder<double>(
                tween: Tween(begin: 0.6, end: 1),
                duration: duree(context, 900),
                curve: Curves.elasticOut,
                builder: (_, v, c) => Transform.scale(scale: v, child: c),
                child: const LogoResto(nom: '', taille: 150),
              ),
              const SizedBox(height: 24),
              SizedBox(width: 180, child: LinearProgressIndicator(color: identite.principale, minHeight: 3)),
            ],
          ),
        ),
      ),
    ),
  );
}
