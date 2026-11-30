import 'dart:convert';

import 'package:http/http.dart' as http;

/// Erreur renvoyée par le serveur, avec un message lisible.
class ErreurApi implements Exception {
  final int statut;
  final String message;
  final String code;
  ErreurApi(this.statut, this.message, [this.code = 'erreur']);
  bool get horsLigne => statut == 0;
  bool get appareilRetire => code == 'appareil_revoque' || code == 'appareil_absent';

  /// Abonnement impayé après le délai de grâce, ou restaurant suspendu.
  bool get abonnementBloque => code == 'abonnement_bloque';
  @override
  String toString() => message;
}

/// Client de l'API Node.js (même origine que la PWA par défaut).
class Api {
  /// Adresse de l'API (modifiable après lecture de config.json).
  Uri base;
  final http.Client _http;
  String? jetonAppareil;
  String? session;

  Api({Uri? base, http.Client? client, this.jetonAppareil}) : base = base ?? Uri.base.resolve('/api/'), _http = client ?? http.Client();

  /// Adresse du serveur : `--dart-define=API=https://…/api/`, sinon même origine.
  static Uri adresseParDefaut() {
    const configuree = String.fromEnvironment('API');
    return configuree.isEmpty ? Uri.base.resolve('/api/') : normaliser(configuree);
  }

  static Uri normaliser(String adresse) {
    var a = adresse.trim();
    if (!a.endsWith('/')) a = '$a/';
    if (!a.endsWith('api/')) a = '${a}api/';
    return Uri.parse(a);
  }

  /// Lit `config.json` posé à côté de l'application : `{"api": "https://…/api/"}`.
  /// Permet d'héberger l'application et le serveur à deux adresses différentes
  /// (ex. application chez LWS, serveur chez alwaysdata) sans reconstruire.
  /// Renvoie null si le fichier est absent ou illisible (ex. hors ligne).
  static Future<Uri?> lireConfiguration({http.Client? client}) async {
    try {
      final r = await (client ?? http.Client())
          .get(Uri.base.resolve('config.json').replace(queryParameters: {'v': '${DateTime.now().millisecondsSinceEpoch}'}))
          .timeout(const Duration(seconds: 6));
      if (r.statusCode != 200) return null;
      final j = jsonDecode(utf8.decode(r.bodyBytes));
      final a = j is Map ? j['api'] : null;
      if (a is! String || a.trim().isEmpty || a.contains('VOTRE-COMPTE')) return null;
      return normaliser(a);
    } catch (_) {
      return null;
    }
  }

  Map<String, String> get _entetes => {
    'content-type': 'application/json',
    if (jetonAppareil != null) 'authorization': 'Appareil $jetonAppareil',
    if (session != null) 'x-session': session!,
    if (_demandeSecret != null) 'x-demande': _demandeSecret!,
  };

  Future<Map<String, dynamic>> appel(String methode, String chemin, {Object? corps, Duration delai = const Duration(seconds: 20)}) async {
    final uri = base.resolve(chemin);
    http.Response r;
    try {
      final req = http.Request(methode, uri)..headers.addAll(_entetes);
      if (corps != null) req.body = jsonEncode(corps);
      r = await http.Response.fromStream(await _http.send(req).timeout(delai));
    } catch (_) {
      throw ErreurApi(0, 'Pas de connexion au serveur.', 'hors_ligne');
    }
    Map<String, dynamic> json;
    try {
      json = r.body.isEmpty ? {} : jsonDecode(utf8.decode(r.bodyBytes)) as Map<String, dynamic>;
    } catch (_) {
      throw ErreurApi(r.statusCode, 'Réponse inattendue du serveur (${r.statusCode}).');
    }
    if (r.statusCode >= 400) {
      throw ErreurApi(r.statusCode, json['erreur'] as String? ?? 'Erreur ${r.statusCode}', json['code'] as String? ?? 'erreur');
    }
    return json;
  }

  Future<Map<String, dynamic>> lier(String code) => appel('POST', 'liaison', corps: {'code': code});

  /// Première connexion d'un restaurant : réservée au patron (identifiant du
  /// restaurant + son code PIN). L'appareil devient l'appareil du patron.
  Future<Map<String, dynamic>> lierPatron({required String restaurant, required String pin, String? nom}) =>
      appel('POST', 'liaison-patron', corps: {'restaurant': restaurant, 'pin': pin, 'nom': ?nom});

  /// État de l'appareil : postes, identité du restaurant (logo renvoyé seulement
  /// si `versionIdentite` a changé) et abonnement.
  Future<Map<String, dynamic>> etatAppareil({String? versionIdentite}) =>
      appel('GET', versionIdentite == null ? 'appareil' : 'appareil?identite=${Uri.encodeQueryComponent(versionIdentite)}');
  Future<Map<String, dynamic>> connexion(String idEmploye, String pin) => appel('POST', 'connexion', corps: {'employeId': idEmploye, 'pin': pin});

  Future<Map<String, dynamic>> creerEmploye({required String nom, required String role, required String pin}) =>
      appel('POST', 'employes', corps: {'nom': nom, 'role': role, 'pin': pin});
  Future<Map<String, dynamic>> modifierEmploye(String id, Map<String, Object?> champs) => appel('PATCH', 'employes/$id', corps: champs);
  Future<Map<String, dynamic>> supprimerEmploye(String id) => appel('DELETE', 'employes/$id');

  /// Appareil du personnel : demande de liaison avec l'identifiant du restaurant.
  Future<Map<String, dynamic>> demanderLiaison({required String restaurant, required String nom, required String type}) =>
      appel('POST', 'liaison-demande', corps: {'restaurant': restaurant, 'nom': nom, 'type': type});

  /// Suivi de la demande (attente, acceptee + jeton, refusee, expiree).
  Future<Map<String, dynamic>> suivreDemande(String id, String secret) => _avecDemande('GET', id, secret);
  Future<Map<String, dynamic>> annulerDemande(String id, String secret) => _avecDemande('DELETE', id, secret);

  Future<Map<String, dynamic>> _avecDemande(String methode, String id, String secret) async {
    final sauve = session;
    final jeton = jetonAppareil;
    session = null;
    jetonAppareil = null;
    try {
      _demandeSecret = secret;
      return await appel(methode, 'liaison-demande/$id');
    } finally {
      _demandeSecret = null;
      session = sauve;
      jetonAppareil = jeton;
    }
  }

  String? _demandeSecret;

  /// Le patron accepte la demande d'un appareil et choisit son poste.
  Future<Map<String, dynamic>> accepterDemande(String id, {required List<String> roles, String? nom}) =>
      appel('POST', 'appareils/demandes/$id/accepter', corps: {'roles': roles, 'nom': ?nom});
  Future<Map<String, dynamic>> refuserDemande(String id) => appel('POST', 'appareils/demandes/$id/refuser');

  Future<Map<String, dynamic>> creerCodeLiaison({required String type, required String nom, bool admin = false, List<String>? roles}) =>
      appel('POST', 'appareils/codes', corps: {'type': type, 'nom': nom, 'admin': admin, 'roles': ?roles});
  Future<Map<String, dynamic>> retirerAppareil(String id) => appel('DELETE', 'appareils/$id');

  Future<Map<String, dynamic>> pull(int depuis) => appel('GET', 'sync/pull?depuis=$depuis', delai: const Duration(seconds: 60));
  Future<Map<String, dynamic>> attendre(int depuis) => appel('GET', 'sync/attendre?depuis=$depuis', delai: const Duration(seconds: 40));
  Future<Map<String, dynamic>> push(List<Map<String, dynamic>> lots) => appel('POST', 'sync/push', corps: {'lots': lots}, delai: const Duration(seconds: 60));
}
