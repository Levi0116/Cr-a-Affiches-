/**
 * API de la plateforme (propriétaire de l'application louée) :
 * restaurants, abonnements, paiements, historique, hébergement.
 *
 * Authentification : identifiant + mot de passe (comptes `super_admins`),
 * puis en-tête `Authorization: Plateforme <jeton>` (8 h).
 */
import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  ajouterMois, aujourdhui, ecrireReglages, etatAbonnement, identitePublique, jourIso, journaliser, lireReglages, periodePaiement,
  REGLAGES_DEFAUT, verifierEtats,
} from '../abonnement.js';
import { COULEUR_VALIDE, creerCodeLiaison, creerRestaurant, genererIdentifiant, genererPin, reinitialiserCodePatron, verifierLogo } from '../restaurants.js';
import { ErreurApi, hacherPin, lireSession, pinCorrect, signerSession } from '../securite.js';

const texte = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const entier = (v, min, max) => {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
};
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const DUREE_H = 8;
const ESSAIS = 5;
const BLOCAGE_MIN = 15;
export const MDP_MIN = 10;

export function routesPlateforme(pool, cfg) {
  const r = Router();
  const limite = rateLimit({ windowMs: 15 * 60_000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { erreur: 'Trop de tentatives : réessayez dans quelques minutes.' } });

  const exiger = (req, _res, next) => {
    const m = /^Plateforme (.+)$/.exec(req.get('authorization') ?? '');
    const s = m ? lireSession(cfg.secret, m[1]) : null;
    if (!s || s.plateforme !== true) throw new ErreurApi(401, 'Session expirée : reconnectez-vous.', 'session_absente');
    req.proprio = s;
    next();
  };

  // ------------------------------------------------------------ connexion
  r.post('/connexion', limite, async (req, res) => {
    const identifiant = texte(req.body?.identifiant, 60).toLowerCase();
    const mdp = typeof req.body?.motDePasse === 'string' ? req.body.motDePasse : '';
    const [[c]] = await pool.query('SELECT * FROM super_admins WHERE identifiant = ?', [identifiant]);
    if (c?.bloque_jusqua && new Date(c.bloque_jusqua) > new Date()) {
      throw new ErreurApi(423, `Trop d’erreurs : réessayez dans ${Math.ceil((new Date(c.bloque_jusqua) - new Date()) / 60_000)} min.`, 'bloque');
    }
    const verif = c ? (typeof c.mdp === 'string' ? JSON.parse(c.mdp) : c.mdp) : null;
    if (!c || !pinCorrect(mdp, verif)) {
      if (c) {
        const echecs = c.echecs + 1;
        await pool.query('UPDATE super_admins SET echecs = ?, bloque_jusqua = ? WHERE id = ?', [
          echecs >= ESSAIS ? 0 : echecs, echecs >= ESSAIS ? new Date(Date.now() + BLOCAGE_MIN * 60_000) : null, c.id,
        ]);
      }
      throw new ErreurApi(401, 'Identifiant ou mot de passe incorrect.', 'identifiants');
    }
    await pool.query('UPDATE super_admins SET echecs = 0, bloque_jusqua = NULL, vu_le = CURRENT_TIMESTAMP(3) WHERE id = ?', [c.id]);
    await journaliser(pool, { type: 'connexion', message: `Connexion de ${c.nom}`, auteur: c.nom });
    res.json({ jeton: signerSession(cfg.secret, { sub: c.id, nom: c.nom, plateforme: true }, DUREE_H), nom: c.nom, expireDansH: DUREE_H });
  });

  r.post('/mot-de-passe', exiger, async (req, res) => {
    const ancien = String(req.body?.ancien ?? '');
    const nouveau = String(req.body?.nouveau ?? '');
    if (nouveau.length < MDP_MIN) throw new ErreurApi(400, `Le mot de passe doit contenir au moins ${MDP_MIN} caractères.`);
    const [[c]] = await pool.query('SELECT * FROM super_admins WHERE id = ?', [req.proprio.sub]);
    if (!c || !pinCorrect(ancien, typeof c.mdp === 'string' ? JSON.parse(c.mdp) : c.mdp)) throw new ErreurApi(400, 'Mot de passe actuel incorrect.');
    await pool.query('UPDATE super_admins SET mdp = ? WHERE id = ?', [JSON.stringify(hacherPin(nouveau)), c.id]);
    await journaliser(pool, { type: 'securite', message: 'Mot de passe de la plateforme changé', auteur: req.proprio.nom });
    res.json({ ok: true });
  });

  // -------------------------------------------------------- tableau de bord
  r.get('/tableau', exiger, async (_req, res) => {
    await verifierEtats(pool);
    const [restos] = await pool.query(
      `SELECT r.id, r.nom, r.ville, r.contact_nom, r.contact_telephone, r.tarif_mensuel, r.abonnement_debut, r.abonnement_fin,
              r.delai_grace, r.suspendu, r.motif_suspension, r.couleur_principale, r.cree_le,
              (SELECT COUNT(*) FROM appareils a WHERE a.restaurant_id = r.id AND a.revoque = 0) AS appareils,
              (SELECT MAX(a.vu_le) FROM appareils a WHERE a.restaurant_id = r.id) AS vu_le,
              (SELECT MAX(p.cree_le) FROM paiements p WHERE p.restaurant_id = r.id) AS dernier_paiement
         FROM restaurants r ORDER BY r.nom`,
    );
    const liste = restos.map((x) => ({
      id: x.id,
      nom: x.nom,
      ville: x.ville,
      contact: x.contact_nom,
      telephone: x.contact_telephone,
      tarif: x.tarif_mensuel,
      couleur: x.couleur_principale,
      debut: jourIso(x.abonnement_debut),
      appareils: Number(x.appareils),
      vuLe: x.vu_le,
      dernierPaiement: x.dernier_paiement,
      creeLe: x.cree_le,
      abonnement: etatAbonnement(x),
    }));
    const compte = (e) => liste.filter((x) => x.abonnement.etat === e).length;
    const debutMois = `${aujourdhui().slice(0, 7)}-01`;
    const [[mois]] = await pool.query('SELECT COALESCE(SUM(montant), 0) AS total, COUNT(*) AS n FROM paiements WHERE cree_le >= ?', [debutMois]);
    const [[total]] = await pool.query('SELECT COALESCE(SUM(montant), 0) AS total FROM paiements');
    const [[espace]] = await pool.query(
      'SELECT COALESCE(SUM(data_length + index_length), 0) AS octets FROM information_schema.tables WHERE table_schema = DATABASE()',
    );
    const reglages = await lireReglages(pool);
    // Encaissements des 12 derniers mois (graphique).
    const [parMois] = await pool.query(
      `SELECT DATE_FORMAT(cree_le, '%Y-%m') AS mois, SUM(montant) AS total, COUNT(*) AS n
         FROM paiements WHERE cree_le >= DATE_SUB(DATE_FORMAT(NOW(), '%Y-%m-01'), INTERVAL 11 MONTH)
        GROUP BY DATE_FORMAT(cree_le, '%Y-%m') ORDER BY mois`,
    );
    const revenus = [];
    const d0 = new Date();
    for (let k = 11; k >= 0; k--) {
      const m = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() - k, 1)).toISOString().slice(0, 7);
      const x = parMois.find((p) => p.mois === m);
      revenus.push({ mois: m, total: Number(x?.total ?? 0), n: Number(x?.n ?? 0) });
    }
    // Échéances : abonnements qui finissent dans les 30 jours, ou déjà en retard.
    const echeances = liste
      .filter((x) => x.abonnement.fin && ['actif', 'grace', 'bloque'].includes(x.abonnement.etat) && (x.abonnement.etat !== 'actif' || x.abonnement.joursRestants <= 30))
      .sort((a, b) => a.abonnement.fin.localeCompare(b.abonnement.fin))
      .map((x) => ({ id: x.id, nom: x.nom, contact: x.contact, telephone: x.telephone, tarif: x.tarif, couleur: x.couleur, abonnement: x.abonnement }));
    res.json({
      revenus,
      echeances,
      restaurants: liste,
      chiffres: {
        restaurants: liste.length,
        actifs: compte('actif') + compte('illimite'),
        grace: compte('grace'),
        bloques: compte('bloque') + compte('suspendu'),
        encaisseMois: Number(mois.total),
        paiementsMois: Number(mois.n),
        encaisseTotal: Number(total.total),
        revenuMensuelPrevu: liste.filter((x) => !['bloque', 'suspendu'].includes(x.abonnement.etat)).reduce((s, x) => s + (x.tarif || 0), 0),
        espaceOctets: Number(espace.octets),
      },
      hebergement: etatEcheance(reglages.hebergementFin),
      domaine: etatEcheance(reglages.domaineFin),
      reglages,
    });
  });

  // ------------------------------------------------------------ restaurants
  r.post('/restaurants', exiger, async (req, res) => {
    const b = req.body ?? {};
    const nom = texte(b.nom, 120);
    if (nom.length < 2) throw new ErreurApi(400, 'Nom du restaurant trop court.');
    // Identifiant du restaurant et code du patron générés par la plateforme.
    const id = texte(b.id, 40) || (await genererIdentifiant(pool, nom));
    const pin = texte(b.pin, 12) || genererPin();
    const mois = entier(b.moisPayes ?? 0, 0, 36) ?? 0;
    const essai = entier(b.joursEssai ?? 0, 0, 60) ?? 0;
    const debut = JOUR.test(b.debut ?? '') ? b.debut : aujourdhui();
    // Fin d'abonnement : mois payés d'avance, sinon période d'essai, sinon fixée plus tard (illimité).
    let fin = null;
    if (mois > 0) fin = new Date(Date.parse(`${ajouterMois(debut, mois)}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    else if (essai > 0) fin = new Date(Date.parse(`${debut}T00:00:00Z`) + (essai - 1) * 86_400_000).toISOString().slice(0, 10);
    const tarif = entier(b.tarifMensuel ?? 0, 0, 10_000_000) ?? 0;
    const cree = await creerRestaurant(pool, {
      id,
      nom,
      admin: texte(b.admin, 60) || 'Gérant',
      pin,
      slogan: texte(b.slogan, 160),
      prestations: texte(b.prestations, 160),
      couleurPrincipale: texte(b.couleurPrincipale, 7),
      couleurSecondaire: texte(b.couleurSecondaire, 7),
      logo: b.logo,
      contactNom: texte(b.contactNom, 80),
      telephone: texte(b.telephone, 40),
      ville: texte(b.ville, 80),
      domaine: texte(b.domaine, 120),
      tarifMensuel: tarif,
      abonnementDebut: debut,
      abonnementFin: fin,
      delaiGrace: entier(b.delaiGrace ?? 5, 0, 60) ?? 5,
      notes: texte(b.notes, 2000),
    });
    const auteur = req.proprio.nom;
    await journaliser(pool, { rid: id, type: 'creation', message: `Restaurant créé : ${nom}${fin ? ` (accès jusqu’au ${fin})` : ''}`, auteur });
    if (mois > 0 && b.montantPaye !== undefined) {
      const montant = entier(b.montantPaye, 0, 100_000_000) ?? tarif * mois;
      await pool.query(
        'INSERT INTO paiements (id, restaurant_id, montant, mois, periode_debut, periode_fin, moyen, reference, note, auteur) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [crypto.randomUUID(), id, montant, mois, debut, fin, texte(b.moyen, 40), texte(b.reference, 80), 'Paiement à l’inscription', auteur],
      );
      await journaliser(pool, { rid: id, type: 'paiement', message: `Paiement de ${montant} F (${mois} mois, jusqu’au ${fin})`, auteur });
    }
    await verifierEtats(pool);
    res.status(201).json(cree);
  });

  r.get('/restaurants/:id', exiger, async (req, res) => {
    const resto = await lireResto(req.params.id);
    const [paiements] = await pool.query('SELECT * FROM paiements WHERE restaurant_id = ? ORDER BY cree_le DESC', [resto.id]);
    const [journal] = await pool.query('SELECT * FROM journal_plateforme WHERE restaurant_id = ? ORDER BY cree_le DESC, id DESC LIMIT 200', [resto.id]);
    const [appareils] = await pool.query('SELECT id, nom, type, admin, roles, revoque, cree_le, vu_le FROM appareils WHERE restaurant_id = ? ORDER BY cree_le', [resto.id]);
    const [[activite]] = await pool.query(
      `SELECT COUNT(*) AS factures30j FROM documents WHERE restaurant_id = ? AND collection = 'factures' AND maj >= NOW() - INTERVAL 30 DAY`,
      [resto.id],
    );
    const [[volume]] = await pool.query('SELECT COUNT(*) AS documents, COALESCE(SUM(LENGTH(donnees)), 0) AS octets FROM documents WHERE restaurant_id = ?', [resto.id]);
    res.json({
      restaurant: ficheResto(resto),
      abonnement: etatAbonnement(resto),
      paiements: paiements.map((p) => ({ ...p, periode_debut: jourIso(p.periode_debut), periode_fin: jourIso(p.periode_fin) })),
      journal,
      appareils,
      activite: { factures30j: Number(activite.factures30j), documents: Number(volume.documents), octets: Number(volume.octets) },
    });
  });

  r.patch('/restaurants/:id', exiger, async (req, res) => {
    const resto = await lireResto(req.params.id);
    const b = req.body ?? {};
    const maj = {};
    const changes = [];
    const champ = (cle, colonne, max, libelle) => {
      if (b[cle] === undefined) return;
      maj[colonne] = texte(b[cle], max);
      changes.push(libelle);
    };
    champ('nom', 'nom', 120, 'nom');
    champ('slogan', 'slogan', 160, 'slogan');
    champ('prestations', 'prestations', 160, 'prestations');
    champ('contactNom', 'contact_nom', 80, 'contact');
    champ('telephone', 'contact_telephone', 40, 'téléphone');
    champ('ville', 'ville', 80, 'ville');
    champ('domaine', 'domaine', 120, 'domaine');
    champ('notes', 'notes', 2000, 'notes');
    for (const [cle, colonne] of [['couleurPrincipale', 'couleur_principale'], ['couleurSecondaire', 'couleur_secondaire']]) {
      if (b[cle] === undefined) continue;
      if (b[cle] && !COULEUR_VALIDE.test(b[cle])) throw new ErreurApi(400, 'Couleur invalide (format #RRGGBB).');
      maj[colonne] = b[cle];
      changes.push('couleurs');
    }
    if (b.logo !== undefined) {
      maj.logo = verifierLogo(b.logo);
      changes.push('logo');
    }
    if (maj.nom !== undefined && maj.nom.length < 2) throw new ErreurApi(400, 'Nom trop court.');
    if (b.tarifMensuel !== undefined) {
      const t = entier(b.tarifMensuel, 0, 10_000_000);
      if (t === null) throw new ErreurApi(400, 'Tarif invalide.');
      maj.tarif_mensuel = t;
      changes.push(`tarif → ${t} F/mois`);
    }
    if (b.delaiGrace !== undefined) {
      const g = entier(b.delaiGrace, 0, 60);
      if (g === null) throw new ErreurApi(400, 'Délai de grâce invalide (0 à 60 jours).');
      maj.delai_grace = g;
      changes.push(`délai de grâce → ${g} j`);
    }
    if (b.abonnementFin !== undefined) {
      if (b.abonnementFin !== null && !JOUR.test(b.abonnementFin)) throw new ErreurApi(400, 'Date de fin invalide.');
      maj.abonnement_fin = b.abonnementFin;
      changes.push(b.abonnementFin ? `fin d’abonnement fixée au ${b.abonnementFin}` : 'accès illimité');
    }
    if (b.suspendu !== undefined) {
      maj.suspendu = b.suspendu ? 1 : 0;
      maj.motif_suspension = b.suspendu ? texte(b.motif, 160) : '';
      changes.push(b.suspendu ? `suspendu${b.motif ? ` (${texte(b.motif, 160)})` : ''}` : 'réactivé');
    }
    if (!changes.length) throw new ErreurApi(400, 'Aucune modification.');
    if (['nom', 'slogan', 'prestations', 'couleur_principale', 'couleur_secondaire', 'logo'].some((c) => c in maj)) maj.identite_maj = new Date();
    const colonnes = Object.keys(maj);
    await pool.query(`UPDATE restaurants SET ${colonnes.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`, [...colonnes.map((c) => maj[c]), resto.id]);
    const suspension = b.suspendu !== undefined;
    await journaliser(pool, {
      rid: resto.id,
      type: suspension ? (b.suspendu ? 'suspension' : 'reactivation') : 'modification',
      message: `${resto.nom} : ${[...new Set(changes)].join(', ')}`,
      auteur: req.proprio.nom,
    });
    await verifierEtats(pool);
    res.json({ ok: true });
  });

  // Paiement : prolonge l'abonnement de `mois` mois.
  r.post('/restaurants/:id/paiements', exiger, async (req, res) => {
    const resto = await lireResto(req.params.id);
    const mois = entier(req.body?.mois, 1, 36);
    if (!mois) throw new ErreurApi(400, 'Nombre de mois invalide (1 à 36).');
    const montant = entier(req.body?.montant ?? resto.tarif_mensuel * mois, 0, 100_000_000);
    if (montant === null) throw new ErreurApi(400, 'Montant invalide.');
    const { debut, fin } = periodePaiement(resto, mois);
    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO paiements (id, restaurant_id, montant, mois, periode_debut, periode_fin, moyen, reference, note, auteur) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, resto.id, montant, mois, debut, fin, texte(req.body?.moyen, 40), texte(req.body?.reference, 80), texte(req.body?.note, 255), req.proprio.nom],
    );
    await pool.query('UPDATE restaurants SET abonnement_fin = ?, abonnement_debut = COALESCE(abonnement_debut, ?) WHERE id = ?', [fin, debut, resto.id]);
    await journaliser(pool, { rid: resto.id, type: 'paiement', message: `Paiement de ${montant} F (${mois} mois : du ${debut} au ${fin})`, auteur: req.proprio.nom });
    await verifierEtats(pool);
    res.status(201).json({ id, debut, fin, abonnement: etatAbonnement({ ...resto, abonnement_fin: fin }) });
  });

  // Annulation d'un paiement saisi par erreur : la fin d'abonnement revient au paiement précédent.
  r.delete('/paiements/:id', exiger, async (req, res) => {
    const [[p]] = await pool.query('SELECT * FROM paiements WHERE id = ?', [texte(req.params.id, 36)]);
    if (!p) throw new ErreurApi(404, 'Paiement introuvable.');
    await pool.query('DELETE FROM paiements WHERE id = ?', [p.id]);
    const [[dernier]] = await pool.query('SELECT MAX(periode_fin) AS fin FROM paiements WHERE restaurant_id = ?', [p.restaurant_id]);
    const finPrecedente = dernier.fin ? jourIso(dernier.fin) : jourIso(new Date(Date.parse(`${jourIso(p.periode_debut)}T00:00:00Z`) - 86_400_000));
    await pool.query('UPDATE restaurants SET abonnement_fin = ? WHERE id = ?', [finPrecedente, p.restaurant_id]);
    await journaliser(pool, { rid: p.restaurant_id, type: 'paiement_annule', message: `Paiement de ${p.montant} F annulé (fin ramenée au ${finPrecedente})`, auteur: req.proprio.nom });
    await verifierEtats(pool);
    res.json({ ok: true, fin: finPrecedente });
  });

  // Code du patron oublié : nouveau code généré, affiché une seule fois.
  r.post('/restaurants/:id/code-patron', exiger, async (req, res) => {
    const resto = await lireResto(req.params.id);
    const r2 = await reinitialiserCodePatron(pool, resto.id);
    await journaliser(pool, { rid: resto.id, type: 'securite', message: `${resto.nom} : nouveau code du patron (${r2.admin}) généré`, auteur: req.proprio.nom });
    res.json(r2);
  });

  r.post('/restaurants/:id/code-liaison', exiger, async (req, res) => {
    const resto = await lireResto(req.params.id);
    // La plateforme ne lie que l'appareil du patron : le patron lie ensuite
    // lui-même les appareils de son personnel.
    const nom = texte(req.body?.nom, 60) || 'Téléphone du patron';
    const code = await creerCodeLiaison(pool, resto.id, { nom, type: 'telephone', admin: true });
    await journaliser(pool, { rid: resto.id, type: 'code_liaison', message: `Code de liaison créé pour « ${nom} »`, auteur: req.proprio.nom });
    res.status(201).json(code);
  });

  r.delete('/restaurants/:id/appareils/:app', exiger, async (req, res) => {
    const resto = await lireResto(req.params.id);
    const [x] = await pool.query('UPDATE appareils SET revoque = 1 WHERE id = ? AND restaurant_id = ?', [texte(req.params.app, 36), resto.id]);
    if (!x.affectedRows) throw new ErreurApi(404, 'Appareil introuvable.');
    await journaliser(pool, { rid: resto.id, type: 'appareil_retire', message: 'Appareil retiré par la plateforme', auteur: req.proprio.nom });
    res.json({ ok: true });
  });

  // ------------------------------------------------------- journal, réglages
  r.get('/journal', exiger, async (req, res) => {
    const limite = entier(req.query.limite ?? 300, 1, 1000) ?? 300;
    const [lignes] = await pool.query(
      `SELECT j.*, r.nom AS restaurant FROM journal_plateforme j LEFT JOIN restaurants r ON r.id = j.restaurant_id
        ORDER BY j.cree_le DESC, j.id DESC LIMIT ?`,
      [limite],
    );
    res.json({ journal: lignes });
  });

  // Tous les paiements (page Paiements, exports) : ?depuis=AAAA-MM-JJ&jusqua=AAAA-MM-JJ
  r.get('/paiements', exiger, async (req, res) => {
    const depuis = JOUR.test(req.query.depuis ?? '') ? req.query.depuis : '2000-01-01';
    const jusqua = JOUR.test(req.query.jusqua ?? '') ? req.query.jusqua : '2999-12-31';
    const [lignes] = await pool.query(
      `SELECT p.*, r.nom AS restaurant, r.contact_nom, r.contact_telephone, r.ville
         FROM paiements p JOIN restaurants r ON r.id = p.restaurant_id
        WHERE p.cree_le >= ? AND p.cree_le < DATE_ADD(?, INTERVAL 1 DAY)
        ORDER BY p.cree_le DESC`,
      [depuis, jusqua],
    );
    res.json({
      paiements: lignes.map((p) => ({ ...p, periode_debut: jourIso(p.periode_debut), periode_fin: jourIso(p.periode_fin) })),
      total: lignes.reduce((s, p) => s + p.montant, 0),
    });
  });

  r.patch('/reglages', exiger, async (req, res) => {
    const b = req.body ?? {};
    const valeurs = {};
    for (const cle of Object.keys(REGLAGES_DEFAUT)) if (b[cle] !== undefined) valeurs[cle] = texte(String(b[cle]), 200);
    for (const cle of ['hebergementFin', 'domaineFin']) {
      if (valeurs[cle] && !JOUR.test(valeurs[cle])) throw new ErreurApi(400, 'Date invalide (AAAA-MM-JJ).');
    }
    await ecrireReglages(pool, valeurs);
    await journaliser(pool, { type: 'reglages', message: `Réglages modifiés : ${Object.keys(valeurs).join(', ')}`, auteur: req.proprio.nom });
    res.json({ ok: true, reglages: await lireReglages(pool) });
  });

  async function lireResto(id) {
    const [[resto]] = await pool.query('SELECT * FROM restaurants WHERE id = ?', [texte(id, 40)]);
    if (!resto) throw new ErreurApi(404, 'Restaurant introuvable.');
    return resto;
  }
  return r;
}

function ficheResto(r) {
  return {
    id: r.id,
    ...identitePublique(r),
    contactNom: r.contact_nom,
    telephone: r.contact_telephone,
    ville: r.ville,
    domaine: r.domaine,
    tarifMensuel: r.tarif_mensuel,
    abonnementDebut: jourIso(r.abonnement_debut),
    abonnementFin: jourIso(r.abonnement_fin),
    delaiGrace: r.delai_grace,
    suspendu: !!r.suspendu,
    motifSuspension: r.motif_suspension,
    notes: r.notes ?? '',
    creeLe: r.cree_le,
  };
}

/** Échéance de l'hébergement ou du domaine : jours restants et niveau d'alerte. */
function etatEcheance(jour) {
  if (!jour) return { fin: null, joursRestants: null, niveau: 'inconnu' };
  const jours = Math.ceil((Date.parse(`${jour}T00:00:00Z`) + 86_400_000 - Date.now()) / 86_400_000);
  return { fin: jour, joursRestants: jours, niveau: jours <= 0 ? 'expire' : jours <= 30 ? 'urgent' : jours <= 60 ? 'bientot' : 'ok' };
}
