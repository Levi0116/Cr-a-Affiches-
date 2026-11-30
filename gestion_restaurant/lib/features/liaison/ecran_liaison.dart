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

/// Première mise en service d'un appareil :
/// - **le patron** (premier appareil du restaurant) : identifiant du
///   restaurant + son code PIN ; l'appareil garde ensuite l'identité du
///   restaurant ;
/// - **le personnel** : le patron affiche un QR code (Administration →
///   Appareils) ; on le scanne, ou on tape les 8 caractères.
class EcranLiaison extends StatefulWidget {
  /// Envoie le code au serveur ; lève [ErreurApi] si refusé.
  final Future<void> Function(String code) lier;

  /// Première connexion par le patron (identifiant du restaurant, code PIN).
  final Future<void> Function(String restaurant, String pin)? lierPatron;
  final VoidCallback onLie;
  const EcranLiaison({super.key, required this.lier, required this.onLie, this.lierPatron});

  @override
  State<EcranLiaison> createState() => _EcranLiaisonState();
}

class _EcranLiaisonState extends State<EcranLiaison> {
  final _ctrl = TextEditingController();
  final _resto = TextEditingController();
  final _pin = TextEditingController();
  final _secousse = GlobalKey<ShakeWrapperState>();
  bool _envoi = false;
  String? _erreur;
  late bool _modePatron = widget.lierPatron != null;

  Future<void> _lierPatron() async {
    final resto = _resto.text.trim().toLowerCase();
    final pin = _pin.text.trim();
    if (resto.length < 3 || pin.length < 6) {
      setState(() => _erreur = 'Saisissez l’identifiant du restaurant et votre code (6 chiffres ou plus)');
      _secousse.currentState?.secouer();
      return;
    }
    await _envoyer(() => widget.lierPatron!(resto, pin));
  }

  Future<void> _envoyer(Future<void> Function() f) async {
    setState(() {
      _envoi = true;
      _erreur = null;
    });
    try {
      await f();
      if (!mounted) return;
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

  bool get _cameraDisponible => kIsWeb || defaultTargetPlatform == TargetPlatform.android;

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

  /// Première connexion du restaurant, réservée au patron.
  List<Widget> _formPatron(AppPalette p) => [
    Text('Première connexion', style: AppTypo.marque(identite.texteSombre, taille: 34)),
    const SizedBox(height: 8),
    Text(
      'Réservée au patron du restaurant. Saisissez l’identifiant du restaurant reçu à l’inscription et votre code personnel. '
      'Vous ajouterez ensuite vous-même les appareils et les comptes de votre personnel.',
      textAlign: TextAlign.center,
      style: AppTypo.etiquette(p.texteSecondaire, taille: 15, poids: FontWeight.w500),
    ),
    const SizedBox(height: 24),
    ShakeWrapper(
      key: _secousse,
      child: Column(
        children: [
          TextField(
            controller: _resto,
            autocorrect: false,
            textInputAction: TextInputAction.next,
            inputFormatters: [
              FilteringTextInputFormatter.allow(RegExp('[a-zA-Z0-9-]')),
              TextInputFormatter.withFunction((_, v) => v.copyWith(text: v.text.toLowerCase())),
            ],
            decoration: const InputDecoration(
              labelText: 'Identifiant du restaurant',
              hintText: 'ex. le-grill-du-plateau',
              prefixIcon: Icon(Icons.storefront_rounded),
            ),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _pin,
            obscureText: true,
            keyboardType: TextInputType.number,
            maxLength: 10,
            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
            decoration: InputDecoration(
              labelText: 'Code du patron',
              counterText: '',
              prefixIcon: const Icon(Icons.lock_rounded),
              errorText: _erreur,
              errorMaxLines: 3,
            ),
            onSubmitted: (_) => _lierPatron(),
          ),
        ],
      ),
    ),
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
  ];

  @override
  Widget build(BuildContext context) {
    return Theme(
      data: AppTheme.sombre,
      child: Builder(
        builder: (context) {
          final p = context.pal;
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
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const LogoResto(nom: '', taille: 130),
                          const SizedBox(height: 18),
                          const TitreMarque(taille: 22),
                          const SizedBox(height: 26),
                          const BandeKita(hauteur: 6),
                          const SizedBox(height: 26),
                          if (_modePatron)
                            ..._formPatron(p)
                          else ...[
                            Text('Lier cet appareil', style: AppTypo.marque(identite.texteSombre, taille: 34)),
                            const SizedBox(height: 8),
                            Text(
                              'Le patron, connecté sur son appareil, ouvre Administration → Appareils → « Lier un appareil » et vous montre le QR code.',
                              textAlign: TextAlign.center,
                              style: AppTypo.etiquette(p.texteSecondaire, taille: 15, poids: FontWeight.w500),
                            ),
                            const SizedBox(height: 26),
                            if (_cameraDisponible) ...[
                              SizedBox(
                                width: double.infinity,
                                child: GradientActionButton(
                                  label: 'Scanner le QR code',
                                  icone: Icons.qr_code_scanner_rounded,
                                  hauteur: 60,
                                  onPressed: _envoi ? null : _scanner,
                                ),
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
                                child: _envoi
                                    ? const SizedBox.square(dimension: 22, child: CircularProgressIndicator(strokeWidth: 2.5))
                                    : const Text('Lier avec ce code'),
                              ),
                            ),
                          ],
                          if (widget.lierPatron != null) ...[
                            const SizedBox(height: 22),
                            TextButton(
                              onPressed: _envoi
                                  ? null
                                  : () => setState(() {
                                      _modePatron = !_modePatron;
                                      _erreur = null;
                                    }),
                              child: Text(
                                _modePatron ? 'Je fais partie du personnel : j’ai un code de liaison' : 'Je suis le patron : première connexion du restaurant',
                                textAlign: TextAlign.center,
                              ),
                            ),
                          ],
                        ],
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
