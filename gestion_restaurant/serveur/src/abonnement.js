/**
 * Abonnements des restaurants (location de l'application).
 *
 * - `abonnement_fin` vide : accès illimité (restaurants installés avant la
 *   location, ou offerts) ;
 * - jusqu'à la fin du jour `abonnement_fin` : accès normal ;
 * - pendant `delai_grace` jours ensuite : accès maintenu, avec un bandeau
 *   « abonnement expiré » sur tous les appareils ;
 * - ensuite, ou si le propriétaire suspend le restaurant : tout est bloqué
 *   (appareils, employés, synchronisation). Les données sont conservées et
 *   l'accès revient dès le paiement enregistré.
 */
export const JOUR_MS = 86_400_000;

/** Date SQL (DATE) → "AAAA-MM-JJ" (sans décalage horaire). */
export function jourIso(d) {
  if (!d) return null;
  if (typeof d === 'string') return d.slice(0, 10);
  return d.toISOString().slice(0, 10);
}

/** Début du jour suivant `jour` (heure de Côte d'Ivoire = UTC), en millisecondes. */
const finDuJour = (jour) => Date.parse(`${jour}T00:00:00Z`) + JOUR_MS;

export function etatAbonnement(r, maintenant = Date.now()) {
  const fin = jourIso(r.abonnement_fin);
  const grace = Math.max(0, Number(r.delai_grace ?? 5));
  const base = { fin, delaiGrace: grace, finGrace: null, joursRestants: null };
  if (r.suspendu) return { ...base, etat: 'suspendu', motif: r.motif_suspension || '' };
  if (!fin) return { ...base, etat: 'illimite' };
  const t = typeof maintenant === 'number' ? maintenant : maintenant.getTime();
  const finMs = finDuJour(fin);
  const finGraceMs = finMs + grace * JOUR_MS;
  const finGrace = new Date(finGraceMs).toISOString();
  if (t < finMs) return { ...base, etat: 'actif', finGrace, joursRestants: Math.ceil((finMs - t) / JOUR_MS) };
  if (t < finGraceMs) return { ...base, etat: 'grace', finGrace, joursRestants: Math.ceil((finGraceMs - t) / JOUR_MS) };
  return { ...base, etat: 'bloque', finGrace, joursRestants: 0 };
}

export const accesCoupe = (e) => e.etat === 'bloque' || e.etat === 'suspendu';

/** Ajoute `mois` mois à une date "AAAA-MM-JJ" (le 31 janvier + 1 mois → 28/29 février). */
export function ajouterMois(jour, mois) {
  const [a, m, j] = jour.split('-').map(Number);
  const cible = new Date(Date.UTC(a, m - 1 + mois, 1));
  const dernier = new Date(Date.UTC(cible.getUTCFullYear(), cible.getUTCMonth() + 1, 0)).getUTCDate();
  cible.setUTCDate(Math.min(j, dernier));
  return cible.toISOString().slice(0, 10);
}

export const aujourdhui = (maintenant = Date.now()) => new Date(maintenant).toISOString().slice(0, 10);
export const jourSuivant = (jour) => new Date(Date.parse(`${jour}T00:00:00Z`) + JOUR_MS).toISOString().slice(0, 10);

/**
 * Période couverte par un paiement de `mois` mois.
 * - abonnement encore valide ou en délai de grâce : on prolonge à la suite
 *   (les jours de retard sont dus) ;
 * - aucun abonnement, ou accès déjà coupé : la période démarre aujourd'hui.
 */
export function periodePaiement(r, mois, maintenant = Date.now()) {
  const e = etatAbonnement({ ...r, suspendu: 0 }, maintenant);
  const debut = e.fin && (e.etat === 'actif' || e.etat === 'grace') ? jourSuivant(e.fin) : aujourdhui(maintenant);
  // La période couvre `mois` mois : du 5 mars au 4 avril pour un mois.
  const fin = new Date(Date.parse(`${ajouterMois(debut, mois)}T00:00:00Z`) - JOUR_MS).toISOString().slice(0, 10);
  return { debut, fin };
}

// ------------------------------------------------------------- réglages
export const REGLAGES_DEFAUT = {
  nomPlateforme: 'MonRestoDjaz',
  contactTelephone: '',
  contactEmail: '',
  hebergementOffre: '',
  hebergementFin: '',
  domaineFin: '',
  graceDefaut: '5',
  tarifDefaut: '40000',
  quotaBaseMo: '1024',
  adresseApp: '',
  fraisMiseEnService: '',
};

export async function lireReglages(pool) {
  const [r] = await pool.query('SELECT cle, valeur FROM reglages_plateforme');
  return { ...REGLAGES_DEFAUT, ...Object.fromEntries(r.map((x) => [x.cle, x.valeur])) };
}

export async function ecrireReglages(pool, valeurs) {
  for (const [cle, valeur] of Object.entries(valeurs)) {
    if (!(cle in REGLAGES_DEFAUT)) continue;
    await pool.query('INSERT INTO reglages_plateforme (cle, valeur) VALUES (?, ?) ON DUPLICATE KEY UPDATE valeur = VALUES(valeur)', [cle, String(valeur ?? '')]);
  }
}

// --------------------------------------------------------------- journal
export async function journaliser(pool, { rid = null, type, message, auteur = '' }) {
  await pool.query('INSERT INTO journal_plateforme (restaurant_id, type, message, auteur) VALUES (?, ?, ?, ?)', [rid, type, String(message).slice(0, 255), auteur]);
}

const LIBELLES = { actif: 'abonnement actif', grace: 'abonnement expiré (délai de grâce)', bloque: 'accès coupé (impayé)', suspendu: 'restaurant suspendu', illimite: 'accès illimité' };

/**
 * Note dans l'historique chaque changement d'état (passage en délai de
 * grâce, coupure automatique…). Lancé toutes les heures et à chaque
 * ouverture du tableau de bord de la plateforme.
 */
export async function verifierEtats(pool, maintenant = Date.now()) {
  const [restos] = await pool.query('SELECT id, nom, abonnement_fin, delai_grace, suspendu, motif_suspension, dernier_etat FROM restaurants');
  for (const r of restos) {
    const e = etatAbonnement(r, maintenant);
    if (e.etat === r.dernier_etat) continue;
    await pool.query('UPDATE restaurants SET dernier_etat = ? WHERE id = ?', [e.etat, r.id]);
    if (r.dernier_etat) await journaliser(pool, { rid: r.id, type: `etat_${e.etat}`, message: `${r.nom} : ${LIBELLES[e.etat]}`, auteur: 'automatique' });
  }
}

/** Ce que les appareils du restaurant reçoivent (bandeau, écran de blocage). */
export async function abonnementPublic(pool, r, maintenant = Date.now()) {
  const e = etatAbonnement(r, maintenant);
  const reglages = await lireReglages(pool);
  return {
    ...e,
    verifieLe: new Date(maintenant).toISOString(),
    contact: { nom: reglages.nomPlateforme, telephone: reglages.contactTelephone, email: reglages.contactEmail },
  };
}

/** Identité visuelle du restaurant (nom, slogan, couleurs, logo). */
export function identitePublique(r) {
  return {
    nom: r.nom,
    slogan: r.slogan ?? '',
    prestations: r.prestations ?? '',
    couleurPrincipale: r.couleur_principale ?? '',
    couleurSecondaire: r.couleur_secondaire ?? '',
    logo: r.logo ?? '',
    version: r.identite_maj ? new Date(r.identite_maj).toISOString() : '',
  };
}
