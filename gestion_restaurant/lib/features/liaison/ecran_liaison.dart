import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../../donnees/api.dart';
import '../../services/serveur_appareils.dart';
import '../../theme/animated_widgets.dart';
import '../../theme/app_theme.dart';
import '../../theme/identite.dart';
import '../../theme/motif.dart';

/// Demande de liaison envoyée par un appareil du personnel, gardée sur
/// l'appareil jusqu'à la réponse du patron.
class DemandeEnCours {
  final String id;
  final String secret;
  final String restaurant;
  final String nomRestaurant;
  final String nomAppareil;
  const DemandeEnCours({required this.id, required this.secret, required this.restaurant, required this.nomRestaurant, required this.nomAppareil});

  Map<String, String> versJson() => {'id': id, 'secret': secret, 'restaurant': restaurant, 'nomRestaurant': nomRestaurant, 'nomAppareil': nomAppareil};
  static DemandeEnCours? depuisJson(Map<String, dynamic>? j) => j == null || j['id'] == null
      ? null
      : DemandeEnCours(
          id: j['id'] as String,
          secret: j['secret'] as String,
          restaurant: j['restaurant'] as String? ?? '',
          nomRestaurant: j['nomRestaurant'] as String? ?? '',
          nomAppareil: j['nomAppareil'] as String? ?? '',
        );
}

enum _Mode { choix, patron, employe, attente, code }

/// Première mise en service d'un appareil, une seule fois :
/// 1. on saisit l'**identifiant du restaurant** ;
/// 2. **le patron** saisit son code : l'appareil devient le sien ;
///    **un employé** envoie une demande : le patron l'accepte depuis
///    Administration → Appareils et choisit le poste de l'appareil.
/// L'appareil reste ensuite lié au restaurant : aux connexions suivantes, on
/// choisit simplement son compte et on tape son code PIN.
class EcranLiaison extends StatefulWidget {
  /// Liaison par code ou QR code (montré par le patron) ; lève [ErreurApi] si refusé.
  final Future<void> Function(String code) lier;

  /// Première connexion par le patron (identifiant du restaurant, code PIN).
  final Future<void> Function(String restaurant, String pin)? lierPatron;

  /// Demande de liaison d'un appareil du personnel.
  final Future<DemandeEnCours> Function(String restaurant, String nom, String type)? demander;

  /// Suit la demande : « attente », « acceptee » (liaison enregistrée), « refusee », « expiree ».
  final Future<String> Function(DemandeEnCours demande)? suivre;
  final Future<void> Function(DemandeEnCours demande)? annuler;

  /// Demande envoyée avant un redémarrage de l'application.
  final DemandeEnCours? demandeInitiale;
  final VoidCallback onLie;
  const EcranLiaison({super.key, required this.lier, required this.onLie, this.lierPatron, this.demander, this.suivre, this.annuler, this.demandeInitiale});

  @override
  State<EcranLiaison> createState() => _EcranLiaisonState();
}

class _EcranLiaisonState extends State<EcranLiaison> {
  final _ctrl = TextEditingController();
  final _resto = TextEditingController();
  final _pin = TextEditingController();
  final _nomAppareil = TextEditingController(text: 'Tablette');
  final _secousse = GlobalKey<ShakeWrapperState>();
  bool _envoi = false;
  String? _erreur;
  String _type = 'tablette';
  late _Mode _mode = widget.demandeInitiale != null
      ? _Mode.attente
      : widget.lierPatron != null
      ? _Mode.choix
      : _Mode.code;
  DemandeEnCours? _demande;
  Timer? _suivi;

  bool get _cameraDisponible => kIsWeb || defaultTargetPlatform == TargetPlatform.android;

  @override
  void initState() {
    super.initState();
    _demande = widget.demandeInitiale;
    if (_demande != null) _suivre();
  }

  @override
  void dispose() {
    _suivi?.cancel();
    super.dispose();
  }

  String get _identifiant => _resto.text.trim().toLowerCase();

  void _aller(_Mode m) {
    if ((m == _Mode.patron || m == _Mode.employe) && _identifiant.length < 3) {
      setState(() => _erreur = 'Saisissez d’abord l’identifiant du restaurant (fourni au patron)');
      _secousse.currentState?.secouer();
      return;
    }
    setState(() {
      _mode = m;
      _erreur = null;
    });
  }

  Future<void> _envoyer(Future<void> Function() f, {bool lie = true}) async {
    setState(() {
      _envoi = true;
      _erreur = null;
    });
    try {
      await f();
      if (!mounted || !lie) return;
      showSuccessBurst(context, 'Appareil lié');
      await Future<void>.delayed(duree(context, 900));
      widget.onLie();
    } on ErreurApi catch (e) {
      setState(() => _erreur = e.horsLigne ? 'Connexion impossible : vérifiez le Wi-Fi ou les données mobiles.' : e.message);
      _secousse.currentState?.secouer();
    } catch (_) {
      setState(() => _erreur = 'Connexion impossible : vérifiez le Wi-Fi ou les données mobiles.');
      _secousse.currentState?.secouer();
    } finally {
      if (mounted) setState(() => _envoi = false);
    }
  }

  Future<void> _lierPatron() async {
    final pin = _pin.text.trim();
    if (pin.length < 6) {
      setState(() => _erreur = 'Le code du patron comporte au moins 6 chiffres');
      _secousse.currentState?.secouer();
      return;
    }
    await _envoyer(() => widget.lierPatron!(_identifiant, pin));
  }

  Future<void> _demander() async {
    final nom = _nomAppareil.text.trim();
    if (nom.length < 2) {
      setState(() => _erreur = 'Donnez un nom à cet appareil (ex. Tablette terrasse)');
      _secousse.currentState?.secouer();
      return;
    }
    await _envoyer(() async {
      _demande = await widget.demander!(_identifiant, nom, _type);
      if (!mounted) return;
      setState(() => _mode = _Mode.attente);
      _suivre();
    }, lie: false);
  }

  /// Interroge le serveur toutes les 4 secondes jusqu'à la réponse du patron.
  void _suivre() {
    _suivi?.cancel();
    _suivi = Timer.periodic(const Duration(seconds: 4), (_) => _verifier());
    unawaited(_verifier());
  }

  bool _verifEnCours = false;
  Future<void> _verifier() async {
    final d = _demande;
    if (d == null || _verifEnCours || widget.suivre == null) return;
    _verifEnCours = true;
    try {
      final statut = await widget.suivre!(d);
      if (!mounted) return;
      if (statut == 'acceptee') {
        _suivi?.cancel();
        showSuccessBurst(context, 'Demande acceptée');
        await Future<void>.delayed(duree(context, 900));
        widget.onLie();
      } else if (statut == 'refusee' || statut == 'expiree') {
        _suivi?.cancel();
        setState(() {
          _demande = null;
          _mode = _Mode.employe;
          _erreur = statut == 'refusee' ? 'Le patron a refusé cette demande.' : 'La demande a expiré : envoyez-en une nouvelle.';
        });
      }
    } catch (_) {
      // hors ligne : on réessaie au prochain passage
    } finally {
      _verifEnCours = false;
    }
  }

  Future<void> _annulerDemande() async {
    final d = _demande;
    _suivi?.cancel();
    if (d != null && widget.annuler != null) {
      try {
        await widget.annuler!(d);
      } catch (_) {}
    }
    if (mounted) {
      setState(() {
        _demande = null;
        _mode = _Mode.choix;
      });
    }
  }

  Future<void> _lier([String? code]) async {
    final c = (code ?? _ctrl.text).trim().toUpperCase();
    if (c.length != 8) {
      setState(() => _erreur = 'Le code comporte 8 caractères');
      _secousse.currentState?.secouer();
      return;
    }
    await _envoyer(() => widget.lier(c));
  }

  Future<void> _scanner() async {
    final brut = await Navigator.of(context).push<String>(MaterialPageRoute(builder: (_) => const _Scanner()));
    if (brut == null) return;
    final code = CodeLiaison.lireQr(brut);
    if (code == null) {
      setState(() => _erreur = 'Ce QR code n’est pas un code de liaison');
      return;
    }
    _ctrl.text = code;
    await _lier(code);
  }

  // ------------------------------------------------------------------ vues
  Widget _titre(AppPalette p, String titre, String texte) => Column(
    children: [
      Text(titre, textAlign: TextAlign.center, style: AppTypo.marque(identite.texteSombre, taille: 32)),
      const SizedBox(height: 8),
      Text(
        texte,
        textAlign: TextAlign.center,
        style: AppTypo.etiquette(p.texteSecondaire, taille: 15, poids: FontWeight.w500),
      ),
      const SizedBox(height: 24),
    ],
  );

  Widget _champIdentifiant({bool autofocus = false}) => TextField(
    controller: _resto,
    autocorrect: false,
    autofocus: autofocus,
    textInputAction: TextInputAction.done,
    inputFormatters: [
      FilteringTextInputFormatter.allow(RegExp('[a-zA-Z0-9-]')),
      TextInputFormatter.withFunction((_, v) => v.copyWith(text: v.text.toLowerCase())),
    ],
    decoration: const InputDecoration(labelText: 'Identifiant du restaurant', hintText: 'ex. grill-plateau-482', prefixIcon: Icon(Icons.storefront_rounded)),
  );

  Widget _choix(AppPalette p, {required IconData icone, required String titre, required String texte, required VoidCallback onTap, bool principal = false}) =>
      BouncyTapWrapper(
        onTap: _envoi ? null : onTap,
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: principal ? identite.principale.withValues(alpha: 0.16) : p.surface,
            borderRadius: BorderRadius.circular(identite.arrondi),
            border: Border.all(color: principal ? identite.principale : p.bordure, width: principal ? 2 : 1),
          ),
          child: Row(
            children: [
              Container(
                width: 52,
                height: 52,
                decoration: BoxDecoration(color: principal ? identite.principale : p.surfaceElevee, borderRadius: BorderRadius.circular(16)),
                child: Icon(icone, color: Colors.white, size: 28),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(titre, style: AppTypo.titre(Colors.white, taille: 18)),
                    const SizedBox(height: 2),
                    Text(texte, style: AppTypo.etiquette(p.texteSecondaire, taille: 13, poids: FontWeight.w500)),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: p.texteDiscret),
            ],
          ),
        ),
      );

  Widget _retour(String texte, _Mode m) => TextButton.icon(
    onPressed: _envoi
        ? null
        : () => setState(() {
            _mode = m;
            _erreur = null;
          }),
    icon: const Icon(Icons.arrow_back_rounded, size: 18),
    label: Text(texte),
  );

  Widget _erreurTexte() => _erreur == null
      ? const SizedBox.shrink()
      : Padding(
          padding: const EdgeInsets.only(top: 12),
          child: Text(
            _erreur!,
            textAlign: TextAlign.center,
            style: AppTypo.etiquette(identite.erreur, taille: 14, poids: FontWeight.w700),
          ),
        );

  List<Widget> _vueChoix(AppPalette p) => [
    _titre(p, 'Bienvenue', 'Pour commencer, saisissez l’identifiant de votre restaurant. Cet appareil y restera lié : vous n’aurez plus à le refaire.'),
    ShakeWrapper(key: _secousse, child: _champIdentifiant(autofocus: true)),
    _erreurTexte(),
    const SizedBox(height: 20),
    _choix(
      p,
      icone: Icons.verified_user_rounded,
      titre: 'Je suis le patron',
      texte: 'Première connexion du restaurant, avec votre code patron',
      principal: true,
      onTap: () => _aller(_Mode.patron),
    ),
    const SizedBox(height: 12),
    _choix(
      p,
      icone: Icons.groups_rounded,
      titre: 'Je fais partie du personnel',
      texte: 'Le patron acceptera cet appareil depuis son compte',
      onTap: () => _aller(_Mode.employe),
    ),
    const SizedBox(height: 18),
    TextButton(onPressed: () => _aller(_Mode.code), child: const Text('J’ai un code de liaison ou un QR code')),
  ];

  List<Widget> _vuePatron(AppPalette p) => [
    _titre(p, 'Je suis le patron', 'Restaurant « $_identifiant ». Saisissez votre code patron, reçu à l’inscription.'),
    ShakeWrapper(
      key: _secousse,
      child: TextField(
        controller: _pin,
        autofocus: true,
        obscureText: true,
        keyboardType: TextInputType.number,
        maxLength: 10,
        textAlign: TextAlign.center,
        inputFormatters: [FilteringTextInputFormatter.digitsOnly],
        style: AppTypo.montant(Colors.white, taille: 28).copyWith(letterSpacing: 8),
        decoration: const InputDecoration(labelText: 'Code du patron', counterText: '', prefixIcon: Icon(Icons.lock_rounded)),
        onSubmitted: (_) => _lierPatron(),
      ),
    ),
    _erreurTexte(),
    const SizedBox(height: 18),
    SizedBox(
      width: double.infinity,
      child: GradientActionButton(
        label: _envoi ? 'Connexion…' : 'Lier cet appareil au restaurant',
        icone: Icons.verified_user_rounded,
        hauteur: 58,
        onPressed: _envoi ? null : _lierPatron,
      ),
    ),
    const SizedBox(height: 10),
    _retour('Changer d’identifiant', _Mode.choix),
  ];

  List<Widget> _vueEmploye(AppPalette p) {
    Widget type(String v, IconData i, String t) => Expanded(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 4),
        child: ChoiceChip(
          avatar: Icon(i, size: 18),
          label: Text(t),
          selected: _type == v,
          onSelected: (_) => setState(() {
            final ancien = {'tablette': 'Tablette', 'caisse': 'Caisse', 'telephone': 'Téléphone'}[_type];
            _type = v;
            if (_nomAppareil.text.trim().isEmpty || _nomAppareil.text == ancien) _nomAppareil.text = t;
          }),
        ),
      ),
    );
    return [
      _titre(p, 'Rejoindre le restaurant', 'Restaurant « $_identifiant ». Le patron recevra votre demande et choisira le poste de cet appareil.'),
      Row(
        children: [
          type('tablette', Icons.tablet_android_rounded, 'Tablette'),
          type('caisse', Icons.desktop_windows_rounded, 'Caisse'),
          type('telephone', Icons.smartphone_rounded, 'Téléphone'),
        ],
      ),
      const SizedBox(height: 14),
      ShakeWrapper(
        key: _secousse,
        child: TextField(
          controller: _nomAppareil,
          decoration: const InputDecoration(labelText: 'Nom de cet appareil', hintText: 'ex. Tablette terrasse', prefixIcon: Icon(Icons.edit_rounded)),
        ),
      ),
      _erreurTexte(),
      const SizedBox(height: 18),
      SizedBox(
        width: double.infinity,
        child: GradientActionButton(
          label: _envoi ? 'Envoi…' : 'Envoyer la demande au patron',
          icone: Icons.send_rounded,
          hauteur: 58,
          onPressed: _envoi ? null : _demander,
        ),
      ),
      const SizedBox(height: 10),
      _retour('Changer d’identifiant', _Mode.choix),
    ];
  }

  List<Widget> _vueAttente(AppPalette p) {
    final d = _demande;
    return [
      const SizedBox(height: 8),
      const SizedBox.square(dimension: 64, child: CircularProgressIndicator(strokeWidth: 5)),
      const SizedBox(height: 26),
      Text('Demande envoyée', textAlign: TextAlign.center, style: AppTypo.marque(identite.texteSombre, taille: 32)),
      const SizedBox(height: 10),
      Text(
        'En attente de l’accord du patron${d != null && d.nomRestaurant.isNotEmpty ? ' de « ${d.nomRestaurant} »' : ''}.',
        textAlign: TextAlign.center,
        style: AppTypo.etiquette(Colors.white, taille: 17, poids: FontWeight.w700),
      ),
      const SizedBox(height: 10),
      Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: p.surface, borderRadius: BorderRadius.circular(identite.arrondi)),
        child: Text(
          'Le patron ouvre Administration → Appareils, touche « Accepter » sur « ${d?.nomAppareil ?? 'cet appareil'} » et choisit le poste. '
          'Cet écran s’ouvrira tout seul dès qu’il aura accepté.',
          textAlign: TextAlign.center,
          style: AppTypo.etiquette(p.texteSecondaire, taille: 14, poids: FontWeight.w500),
        ),
      ),
      const SizedBox(height: 20),
      OutlinedButton.icon(onPressed: _annulerDemande, icon: const Icon(Icons.close_rounded), label: const Text('Annuler la demande')),
    ];
  }

  List<Widget> _vueCode(AppPalette p) => [
    _titre(p, 'Lier avec un code', 'Le patron ouvre Administration → Appareils → « Lier un appareil » et vous montre le QR code.'),
    if (_cameraDisponible) ...[
      SizedBox(
        width: double.infinity,
        child: GradientActionButton(label: 'Scanner le QR code', icone: Icons.qr_code_scanner_rounded, hauteur: 60, onPressed: _envoi ? null : _scanner),
      ),
      const SizedBox(height: 18),
      Text('ou tapez le code', style: AppTypo.etiquette(p.texteDiscret, taille: 14)),
      const SizedBox(height: 10),
    ],
    ShakeWrapper(
      key: _secousse,
      child: TextField(
        controller: _ctrl,
        textAlign: TextAlign.center,
        maxLength: 8,
        autofocus: !_cameraDisponible,
        textCapitalization: TextCapitalization.characters,
        inputFormatters: [
          FilteringTextInputFormatter.allow(RegExp('[a-zA-Z0-9]')),
          TextInputFormatter.withFunction((_, v) => v.copyWith(text: v.text.toUpperCase())),
        ],
        style: AppTypo.montant(Colors.white, taille: 30).copyWith(letterSpacing: 10),
        decoration: InputDecoration(counterText: '', hintText: '••••••••', errorText: _erreur),
        onSubmitted: (_) => _lier(),
      ),
    ),
    const SizedBox(height: 14),
    SizedBox(
      width: double.infinity,
      child: OutlinedButton(
        onPressed: _envoi ? null : _lier,
        child: _envoi ? const SizedBox.square(dimension: 22, child: CircularProgressIndicator(strokeWidth: 2.5)) : const Text('Lier avec ce code'),
      ),
    ),
    if (widget.lierPatron != null) ...[const SizedBox(height: 10), _retour('Retour', _Mode.choix)],
  ];

  @override
  Widget build(BuildContext context) {
    return Theme(
      data: AppTheme.sombre,
      child: Builder(
        builder: (context) {
          final p = context.pal;
          final vue = switch (_mode) {
            _Mode.choix => _vueChoix(p),
            _Mode.patron => _vuePatron(p),
            _Mode.employe => _vueEmploye(p),
            _Mode.attente => _vueAttente(p),
            _Mode.code => _vueCode(p),
          };
          return Scaffold(
            backgroundColor: identite.nuit,
            body: FondMotif(
              couleurFond: identite.nuit,
              child: SafeArea(
                child: Center(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(24),
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 460),
                      child: AnimatedSwitcher(
                        duration: duree(context, 280),
                        child: Column(
                          key: ValueKey(_mode),
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const LogoResto(nom: '', taille: 110),
                            const SizedBox(height: 14),
                            const TitreMarque(taille: 20),
                            const SizedBox(height: 22),
                            const BandeKita(hauteur: 6),
                            const SizedBox(height: 24),
                            ...vue,
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _Scanner extends StatefulWidget {
  const _Scanner();
  @override
  State<_Scanner> createState() => _ScannerState();
}

class _ScannerState extends State<_Scanner> {
  bool _fini = false;

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: Colors.black,
    appBar: AppBar(title: const Text('Scanner le QR code'), backgroundColor: Colors.black),
    body: Stack(
      alignment: Alignment.center,
      children: [
        MobileScanner(
          onDetect: (capture) {
            final v = capture.barcodes.firstOrNull?.rawValue;
            if (v == null || _fini) return;
            _fini = true;
            HapticFeedback.mediumImpact();
            Navigator.pop(context, v);
          },
        ),
        // Cadre de visée.
        IgnorePointer(
          child: Container(
            width: 250,
            height: 250,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(28),
              border: Border.all(color: identite.principale, width: 4),
            ),
          ),
        ),
      ],
    ),
  );
}
