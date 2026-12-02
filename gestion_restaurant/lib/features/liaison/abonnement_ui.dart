import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import '../../services/abonnement.dart';
import '../../theme/app_theme.dart';
import '../../theme/identite.dart';
import '../../theme/motif.dart';

final _date = DateFormat('d MMMM y', 'fr');

/// Écran affiché sur tous les appareils quand l'accès est coupé (abonnement
/// impayé après le délai de grâce, ou restaurant suspendu). Les données du
/// restaurant sont conservées ; l'accès revient dès le paiement enregistré.
class EcranBlocage extends StatefulWidget {
  final EtatAbonnement abonnement;
  final Future<void> Function() reessayer;
  const EcranBlocage({super.key, required this.abonnement, required this.reessayer});

  @override
  State<EcranBlocage> createState() => _EcranBlocageState();
}

class _EcranBlocageState extends State<EcranBlocage> {
  bool _verif = false;

  @override
  Widget build(BuildContext context) {
    final a = widget.abonnement;
    final suspendu = a.etatActuel == 'suspendu';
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
                    padding: const EdgeInsets.all(28),
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 520),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const LogoResto(nom: '', taille: 110),
                          const SizedBox(height: 18),
                          Text(identite.nomRestaurant, textAlign: TextAlign.center, style: AppTypo.marque(identite.texteSombre, taille: 26)),
                          const SizedBox(height: 28),
                          Container(
                            width: 88,
                            height: 88,
                            decoration: BoxDecoration(color: identite.erreur.withValues(alpha: 0.15), shape: BoxShape.circle),
                            child: Icon(Icons.lock_clock_rounded, size: 46, color: identite.erreur),
                          ),
                          const SizedBox(height: 20),
                          Text(suspendu ? 'Accès suspendu' : 'Abonnement expiré', textAlign: TextAlign.center, style: AppTypo.titre(Colors.white, taille: 30)),
                          const SizedBox(height: 10),
                          Text(
                            suspendu
                                ? 'L’accès à l’application est suspendu${a.motif.isNotEmpty ? ' (${a.motif})' : ''}.'
                                : 'L’abonnement a pris fin${a.fin != null ? ' le ${_date.format(a.fin!.toLocal())}' : ''} et le délai de paiement est dépassé. '
                                      'L’application est bloquée sur tous les appareils.',
                            textAlign: TextAlign.center,
                            style: AppTypo.etiquette(p.texteSecondaire, taille: 16, poids: FontWeight.w500),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            'Vos données sont conservées : tout redevient accessible dès le paiement enregistré.',
                            textAlign: TextAlign.center,
                            style: AppTypo.etiquette(p.texteDiscret, taille: 14, poids: FontWeight.w500),
                          ),
                          if (a.contactTelephone.isNotEmpty || a.contactEmail.isNotEmpty) ...[
                            const SizedBox(height: 26),
                            Container(
                              width: double.infinity,
                              padding: const EdgeInsets.all(18),
                              decoration: BoxDecoration(
                                color: p.surface,
                                borderRadius: BorderRadius.circular(identite.arrondi),
                                border: Border.all(color: identite.principale.withValues(alpha: 0.4)),
                              ),
                              child: Column(
                                children: [
                                  Text(
                                    'Pour régulariser, contactez ${a.contactNom.isEmpty ? 'votre fournisseur' : a.contactNom}',
                                    textAlign: TextAlign.center,
                                    style: AppTypo.etiquette(p.texte, taille: 15),
                                  ),
                                  if (a.contactTelephone.isNotEmpty) ...[
                                    const SizedBox(height: 8),
                                    SelectableText(a.contactTelephone, style: AppTypo.montant(identite.principale, taille: 24)),
                                  ],
                                  if (a.contactEmail.isNotEmpty) SelectableText(a.contactEmail, style: AppTypo.etiquette(p.texteSecondaire, taille: 15)),
                                ],
                              ),
                            ),
                          ],
                          const SizedBox(height: 26),
                          OutlinedButton.icon(
                            onPressed: _verif
                                ? null
                                : () async {
                                    setState(() => _verif = true);
                                    try {
                                      await widget.reessayer();
                                    } finally {
                                      if (mounted) setState(() => _verif = false);
                                    }
                                  },
                            icon: _verif
                                ? const SizedBox.square(dimension: 18, child: CircularProgressIndicator(strokeWidth: 2))
                                : const Icon(Icons.refresh_rounded),
                            label: const Text('J’ai payé : vérifier à nouveau'),
                          ),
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

/// Bandeau discret en haut de l'écran pendant le délai de grâce.
class BandeauAbonnement extends StatelessWidget {
  final EtatAbonnement abonnement;
  const BandeauAbonnement({super.key, required this.abonnement});

  @override
  Widget build(BuildContext context) {
    final a = abonnement;
    final j = a.joursAvantCoupure;
    final contact = a.contactTelephone.isNotEmpty ? ' · ${a.contactTelephone}' : '';
    return Material(
      color: const Color(0xFFB45309),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
          child: Row(
            children: [
              const Icon(Icons.schedule_rounded, color: Colors.white, size: 18),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Abonnement à renouveler : l’application sera suspendue ${j <= 1 ? 'demain' : 'dans $j jours'}$contact',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 13.5),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
