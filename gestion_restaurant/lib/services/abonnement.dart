/// Abonnement du restaurant (location de l'application), tel que renvoyé par
/// le serveur et gardé sur l'appareil.
///
/// L'état est recalculé sur l'appareil à partir des dates : un appareil hors
/// ligne passe lui aussi en « délai de grâce » puis en « bloqué » à la bonne
/// date, même sans joindre le serveur.
class EtatAbonnement {
  /// illimite | actif | grace | bloque | suspendu
  final String etat;
  final DateTime? fin;
  final DateTime? finGrace;
  final String motif;
  final String contactNom;
  final String contactTelephone;
  final String contactEmail;

  const EtatAbonnement({
    required this.etat,
    this.fin,
    this.finGrace,
    this.motif = '',
    this.contactNom = '',
    this.contactTelephone = '',
    this.contactEmail = '',
  });

  static const illimite = EtatAbonnement(etat: 'illimite');

  factory EtatAbonnement.depuisJson(Map<String, dynamic>? j) {
    if (j == null) return illimite;
    final contact = j['contact'] is Map ? j['contact'] as Map : const {};
    DateTime? date(Object? v) => v is String && v.isNotEmpty ? DateTime.tryParse(v.length == 10 ? '${v}T00:00:00Z' : v) : null;
    return EtatAbonnement(
      etat: j['etat'] as String? ?? 'illimite',
      fin: date(j['fin']),
      finGrace: date(j['finGrace']),
      motif: j['motif'] as String? ?? '',
      contactNom: contact['nom'] as String? ?? '',
      contactTelephone: contact['telephone'] as String? ?? '',
      contactEmail: contact['email'] as String? ?? '',
    );
  }

  /// État à l'instant [maintenant], dates comprises (fonctionne hors ligne).
  String etatA(DateTime maintenant) {
    if (etat == 'suspendu' || etat == 'bloque' || etat == 'illimite') return etat;
    final finJour = fin?.add(const Duration(days: 1));
    if (finGrace != null && !maintenant.isBefore(finGrace!)) return 'bloque';
    if (finJour != null && !maintenant.isBefore(finJour)) return 'grace';
    return etat;
  }

  String get etatActuel => etatA(DateTime.now());
  bool get bloque => etatActuel == 'bloque' || etatActuel == 'suspendu';
  bool get enRetard => etatActuel == 'grace';

  /// Jours avant la coupure (délai de grâce).
  int get joursAvantCoupure {
    if (finGrace == null) return 0;
    final h = finGrace!.difference(DateTime.now()).inHours;
    return h <= 0 ? 0 : (h / 24).ceil();
  }
}
