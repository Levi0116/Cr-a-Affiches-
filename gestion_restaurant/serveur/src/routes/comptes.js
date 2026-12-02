/**
 * Liaison des appareils, connexion par PIN, gestion des comptes et des
 * appareils (réservée à l'administrateur connecté en ligne).
 */
import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { abonnementPublic, accesCoupe, etatAbonnement, identitePublique } from '../abonnement.js';
import { notification } from '../alertes.js';
import { erreurBlocage, exigerAdminEnLigne, exigerAppareil, lireRoles } from '../auth.js';
import { transaction } from '../bd.js';
import { lireDoc, lireDocs } from '../documents.js';
import {
  BLOCAGE_MIN, DUREE_CODE_MIN, ErreurApi, ESSAIS_MAX, empreinte, hacherPin, nouveauCode, nouveauJeton, pinCorrect,
  signerSession, verifierFormatPin,
} from '../securite.js';
import { ecrireServeur } from '../sync.js';
import { horodatage } from '../valeurs.js';

const ROLES = ['serveuse', 'caissier', 'gestionnaire', 'admin'];
const TYPES = ['tablette', 'caisse', 'telephone'];
const LIBELLES_ROLES = { serveuse: 'serveuse', caissier: 'caissier', gestionnaire: 'gestionnaire de stock', admin: 'administrateur' };
/** Poste par défaut selon le type d'appareil. */
const rolesParDefaut = (type, admin) => (admin ? ['admin'] : { tablette: ['serveuse'], caisse: ['caissier'], telephone: ['serveuse'] }[type] ?? []);
const texte = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function routesComptes(pool, cfg) {
  const r = Router();
  const appareil = exigerAppareil(pool);
  const appareilMemeBloque = exigerAppareil(pool, { tolererBlocage: true });
  const admin = exigerAdminEnLigne(cfg.secret);
  const limiteSensible = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false, message: { erreur: 'Trop de tentatives : réessayez dans quelques minutes.' } });

  const audit = (rid, auteur, action, detail) => ({
    chemin: `journalAudit/${crypto.randomUUID()}`,
    donnees: { creeLe: horodatage(), heureAppareil: horodatage(), employe: auteur, idEmploye: '', appareil: 'serveur', action, detail },
  });

  // --- Liaison d'un nouvel appareil avec un code créé par l'administrateur.
  r.post('/liaison', limiteSensible, async (req, res) => {
    const code = texte(req.body?.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 8) throw new ErreurApi(400, 'Code de liaison invalide.');
    const jeton = nouveauJeton();
    const lien = await transaction(pool, async (cx) => {
      const [c] = await cx.query('SELECT * FROM codes_liaison WHERE code = ? FOR UPDATE', [code]);
      if (!c.length || c[0].utilise || new Date(c[0].expire) < new Date()) throw new ErreurApi(400, 'Code inconnu, expiré ou déjà utilisé.');
      const [[etat]] = await cx.query('SELECT abonnement_fin, delai_grace, suspendu, motif_suspension FROM restaurants WHERE id = ?', [c[0].restaurant_id]);
      const e = etatAbonnement(etat);
      if (accesCoupe(e)) throw erreurBlocage(e);
      const id = crypto.randomUUID();
      await cx.query('UPDATE codes_liaison SET utilise = 1 WHERE code = ?', [code]);
      await cx.query(
        'INSERT INTO appareils (id, restaurant_id, nom, type, admin, jeton_empreinte, roles) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, c[0].restaurant_id, c[0].nom, c[0].type, c[0].admin, empreinte(jeton), c[0].roles ?? ''],
      );
      const [[resto]] = await cx.query('SELECT * FROM restaurants WHERE id = ?', [c[0].restaurant_id]);
      return { id, rid: c[0].restaurant_id, nom: c[0].nom, type: c[0].type, admin: !!c[0].admin, roles: lireRoles(c[0].roles), resto };
    });
    await ecrireServeur(pool, lien.rid, [
      { chemin: `appareils/${lien.id}`, donnees: { nom: lien.nom, type: lien.type, admin: lien.admin, roles: lien.roles, revoque: false, lieLe: horodatage() } },
      audit(lien.rid, 'serveur', 'liaison_appareil', `${lien.nom} (${lien.type})`),
    ]);
    res.json({
      jeton,
      appareil: { id: lien.id, nom: lien.nom, type: lien.type, admin: lien.admin, roles: lien.roles },
      restaurant: { id: lien.rid, nom: lien.resto.nom },
      identite: identitePublique(lien.resto),
      abonnement: await abonnementPublic(pool, lien.resto),
    });
  });

  // --- Première connexion d'un restaurant : réservée au PATRON (compte
  // administrateur) avec l'identifiant du restaurant et son code PIN.
  // L'appareil devient « appareil du patron » ; c'est ensuite lui qui lie les
  // autres appareils et crée les comptes de son personnel.
  r.post('/liaison-patron', limiteSensible, async (req, res) => {
    const rid = texte(req.body?.restaurant, 40).toLowerCase();
    const pin = texte(req.body?.pin, 12);
    const nomAppareil = texte(req.body?.nom, 60) || 'Appareil du patron';
    const type = TYPES.includes(req.body?.type) ? req.body.type : 'telephone';
    const [[resto]] = await pool.query('SELECT * FROM restaurants WHERE id = ?', [rid]);
    if (!resto) throw new ErreurApi(400, 'Identifiant du restaurant ou code incorrect.', 'identifiants');
    const cle = '__liaison_patron__';
    const [[essai]] = await pool.query('SELECT echecs, bloque_jusqua FROM essais_pin WHERE restaurant_id = ? AND employe_id = ?', [rid, cle]);
    if (essai?.bloque_jusqua && new Date(essai.bloque_jusqua) > new Date()) {
      throw new ErreurApi(423, `Trop d’erreurs : réessayez dans ${Math.ceil((new Date(essai.bloque_jusqua) - new Date()) / 60_000)} min.`, 'bloque');
    }
    const e = etatAbonnement(resto);
    if (accesCoupe(e)) throw erreurBlocage(e);
    const patron = (await employesActifs(rid)).find((d) => d.donnees.role === 'admin' && d.donnees.actif !== false && pinCorrect(pin, d.donnees.pinVerif));
    if (!patron) {
      const echecs = (essai?.echecs ?? 0) + 1;
      const bloque = echecs >= ESSAIS_MAX ? new Date(Date.now() + BLOCAGE_MIN * 60_000) : null;
      await pool.query(
        `INSERT INTO essais_pin (restaurant_id, employe_id, echecs, bloque_jusqua) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE echecs = VALUES(echecs), bloque_jusqua = VALUES(bloque_jusqua)`,
        [rid, cle, bloque ? 0 : echecs, bloque],
      );
      throw new ErreurApi(401, 'Identifiant du restaurant ou code incorrect. Seul le patron (administrateur) peut faire la première connexion.', 'identifiants');
    }
    await pool.query('DELETE FROM essais_pin WHERE restaurant_id = ? AND employe_id = ?', [rid, cle]);
    const jeton = nouveauJeton();
    const id = crypto.randomUUID();
    await pool.query('INSERT INTO appareils (id, restaurant_id, nom, type, admin, jeton_empreinte, roles) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      id, rid, nomAppareil, type, 1, empreinte(jeton), 'admin',
    ]);
    await ecrireServeur(pool, rid, [
      { chemin: `appareils/${id}`, donnees: { nom: nomAppareil, type, admin: true, roles: ['admin'], revoque: false, lieLe: horodatage() } },
      audit(rid, patron.donnees.nom, 'liaison_appareil', `${nomAppareil} (${type}) lié par le patron`),
    ]);
    res.json({
      jeton,
      appareil: { id, nom: nomAppareil, type, admin: true, roles: ['admin'] },
      restaurant: { id: rid, nom: resto.nom },
      identite: identitePublique(resto),
      abonnement: await abonnementPublic(pool, resto),
    });
  });

  // --- Appareils du personnel : demande de liaison avec l'identifiant du
  // restaurant. Le patron l'accepte depuis son compte et choisit le poste ;
  // l'appareil reçoit alors son jeton et reste lié au restaurant.
  const DEMANDES_MAX = 10;
  const DUREE_DEMANDE_H = 24;
  r.post('/liaison-demande', limiteSensible, async (req, res) => {
    const rid = texte(req.body?.restaurant, 40).toLowerCase();
    const nom = texte(req.body?.nom, 60) || 'Appareil';
    const type = TYPES.includes(req.body?.type) ? req.body.type : 'tablette';
    const [[resto]] = await pool.query('SELECT * FROM restaurants WHERE id = ?', [rid]);
    if (!resto) throw new ErreurApi(404, 'Aucun restaurant ne correspond à cet identifiant.', 'restaurant_inconnu');
    const e = etatAbonnement(resto);
    if (accesCoupe(e)) throw erreurBlocage(e);
    await pool.query(`UPDATE demandes_liaison SET statut = 'expiree' WHERE statut = 'attente' AND cree_le < NOW() - INTERVAL ${DUREE_DEMANDE_H} HOUR`);
    const [[n]] = await pool.query("SELECT COUNT(*) AS n FROM demandes_liaison WHERE restaurant_id = ? AND statut = 'attente'", [rid]);
    if (Number(n.n) >= DEMANDES_MAX) throw new ErreurApi(429, 'Trop de demandes en attente pour ce restaurant : demandez au patron de les traiter.');
    const id = crypto.randomUUID();
    const secret = nouveauJeton();
    await pool.query('INSERT INTO demandes_liaison (id, restaurant_id, nom, type, secret_empreinte) VALUES (?, ?, ?, ?, ?)', [id, rid, nom, type, empreinte(secret)]);
    await ecrireServeur(pool, rid, [
      { chemin: `demandesLiaison/${id}`, donnees: { nom, type, statut: 'attente', creeLe: horodatage() } },
      notification('demande_liaison', 'Nouvel appareil à accepter', `« ${nom} » demande à rejoindre le restaurant (Administration → Appareils).`, 'admin'),
    ]);
    res.status(201).json({ id, secret, restaurant: { id: rid, nom: resto.nom }, identite: identitePublique(resto) });
  });

  /** Demande lue par l'appareil qui l'a envoyée (secret reçu à la création). */
  async function lireDemande(req) {
    const [[d]] = await pool.query('SELECT * FROM demandes_liaison WHERE id = ?', [texte(req.params.id, 36)]);
    const secret = req.get('x-demande') ?? '';
    if (!d || !secret || d.secret_empreinte !== empreinte(secret)) throw new ErreurApi(404, 'Demande introuvable.', 'demande_inconnue');
    return d;
  }

  r.get('/liaison-demande/:id', async (req, res) => {
    const d = await lireDemande(req);
    if (d.statut === 'attente' && new Date(d.cree_le) < new Date(Date.now() - DUREE_DEMANDE_H * 3600_000)) {
      await pool.query("UPDATE demandes_liaison SET statut = 'expiree' WHERE id = ?", [d.id]);
      return res.json({ statut: 'expiree' });
    }
    if (d.statut !== 'acceptee') return res.json({ statut: d.statut });
    if (!d.jeton_remis) return res.json({ statut: 'expiree' }); // déjà récupéré : refaire une demande
    // Le jeton n'est remis qu'une fois, puis effacé du serveur.
    await pool.query('UPDATE demandes_liaison SET jeton_remis = NULL WHERE id = ?', [d.id]);
    const [[a]] = await pool.query('SELECT id, nom, type, admin, roles FROM appareils WHERE id = ?', [d.appareil_id]);
    const [[resto]] = await pool.query('SELECT * FROM restaurants WHERE id = ?', [d.restaurant_id]);
    res.json({
      statut: 'acceptee',
      jeton: d.jeton_remis,
      appareil: { id: a.id, nom: a.nom, type: a.type, admin: !!a.admin, roles: lireRoles(a.roles) },
      restaurant: { id: resto.id, nom: resto.nom },
      identite: identitePublique(resto),
      abonnement: await abonnementPublic(pool, resto),
    });
  });

  r.delete('/liaison-demande/:id', async (req, res) => {
    const d = await lireDemande(req);
    if (d.statut === 'attente') {
      await pool.query("UPDATE demandes_liaison SET statut = 'expiree', traite_le = CURRENT_TIMESTAMP(3) WHERE id = ?", [d.id]);
      await ecrireServeur(pool, d.restaurant_id, [{ chemin: `demandesLiaison/${d.id}`, donnees: { statut: 'annulee' }, fusion: true }]);
    }
    res.json({ ok: true });
  });

  // Le patron (administrateur connecté) accepte la demande et choisit le poste.
  r.post('/appareils/demandes/:id/accepter', appareil, admin, async (req, res) => {
    const { rid } = req.appareil;
    const roles = Array.isArray(req.body?.roles) ? [...new Set(req.body.roles.filter((x) => ROLES.includes(x)))] : [];
    if (!roles.length) throw new ErreurApi(400, 'Choisissez au moins un poste pour cet appareil.');
    const jeton = nouveauJeton();
    const idApp = crypto.randomUUID();
    const d = await transaction(pool, async (cx) => {
      const [[x]] = await cx.query('SELECT * FROM demandes_liaison WHERE id = ? AND restaurant_id = ? FOR UPDATE', [texte(req.params.id, 36), rid]);
      if (!x || x.statut !== 'attente') throw new ErreurApi(404, 'Demande introuvable ou déjà traitée.');
      const nom = texte(req.body?.nom, 60) || x.nom;
      await cx.query('INSERT INTO appareils (id, restaurant_id, nom, type, admin, jeton_empreinte, roles) VALUES (?, ?, ?, ?, 0, ?, ?)', [
        idApp, rid, nom, x.type, empreinte(jeton), roles.join(','),
      ]);
      await cx.query("UPDATE demandes_liaison SET statut = 'acceptee', jeton_remis = ?, appareil_id = ?, traite_le = CURRENT_TIMESTAMP(3) WHERE id = ?", [jeton, idApp, x.id]);
      return { ...x, nom };
    });
    await ecrireServeur(pool, rid, [
      { chemin: `appareils/${idApp}`, donnees: { nom: d.nom, type: d.type, admin: false, roles, revoque: false, lieLe: horodatage() } },
      { chemin: `demandesLiaison/${d.id}`, donnees: { statut: 'acceptee', traiteLe: horodatage() }, fusion: true },
      audit(rid, req.session.nom, 'liaison_appareil', `${d.nom} (${d.type}) accepté — poste : ${roles.map((x) => LIBELLES_ROLES[x] ?? x).join(', ')}`),
    ]);
    res.json({ ok: true, appareil: { id: idApp, nom: d.nom, type: d.type, roles } });
  });

  r.post('/appareils/demandes/:id/refuser', appareil, admin, async (req, res) => {
    const { rid } = req.appareil;
    const [x] = await pool.query("UPDATE demandes_liaison SET statut = 'refusee', traite_le = CURRENT_TIMESTAMP(3) WHERE id = ? AND restaurant_id = ? AND statut = 'attente'", [texte(req.params.id, 36), rid]);
    if (!x.affectedRows) throw new ErreurApi(404, 'Demande introuvable ou déjà traitée.');
    await ecrireServeur(pool, rid, [{ chemin: `demandesLiaison/${texte(req.params.id, 36)}`, donnees: { statut: 'refusee', traiteLe: horodatage() }, fusion: true }]);
    res.json({ ok: true });
  });

  // État de l'appareil : postes, identité du restaurant, abonnement.
  // Toujours accessible (même accès coupé) pour afficher l'écran de blocage.
  r.get('/appareil', appareilMemeBloque, async (req, res) => {
    const [[resto]] = await pool.query('SELECT * FROM restaurants WHERE id = ?', [req.appareil.rid]);
    const avecLogo = req.query.identite !== identitePublique(resto).version;
    const identite = identitePublique(resto);
    if (!avecLogo) delete identite.logo;
    res.json({
      appareil: req.appareil,
      restaurant: { id: req.appareil.rid, nom: resto.nom },
      identite,
      abonnement: await abonnementPublic(pool, resto),
      version: cfg.version,
    });
  });

  // --- Connexion d'un employé par PIN (blocage après 5 erreurs).
  r.post('/connexion', limiteSensible, appareil, async (req, res) => {
    const { rid } = req.appareil;
    const id = texte(req.body?.employeId, 36);
    const pin = texte(req.body?.pin, 12);
    const employe = id ? await lireDoc(pool, rid, `employes/${id}`) : null;
    if (!employe || employe.actif === false || employe.supprime === true) throw new ErreurApi(400, 'Employé inconnu ou désactivé.');
    // Poste de l'appareil : seuls les comptes de ce poste peuvent s'y connecter.
    if (req.appareil.roles.length && !req.appareil.roles.includes(employe.role)) {
      const postes = req.appareil.roles.map((r) => LIBELLES_ROLES[r] ?? r).join(', ');
      throw new ErreurApi(403, `Ce compte ne peut pas se connecter sur cet appareil (poste : ${postes}).`, 'poste_refuse');
    }
    const [[essai]] = await pool.query('SELECT echecs, bloque_jusqua FROM essais_pin WHERE restaurant_id = ? AND employe_id = ?', [rid, id]);
    if (essai?.bloque_jusqua && new Date(essai.bloque_jusqua) > new Date()) {
      const min = Math.ceil((new Date(essai.bloque_jusqua) - new Date()) / 60_000);
      throw new ErreurApi(423, `Trop d’erreurs : compte bloqué encore ${min} min.`, 'bloque');
    }
    if (!pinCorrect(pin, employe.pinVerif)) {
      const echecs = (essai?.echecs ?? 0) + 1;
      const bloque = echecs >= ESSAIS_MAX ? new Date(Date.now() + BLOCAGE_MIN * 60_000) : null;
      await pool.query(
        `INSERT INTO essais_pin (restaurant_id, employe_id, echecs, bloque_jusqua) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE echecs = VALUES(echecs), bloque_jusqua = VALUES(bloque_jusqua)`,
        [rid, id, bloque ? 0 : echecs, bloque],
      );
      if (bloque) {
        await ecrireServeur(pool, rid, [audit(rid, employe.nom, 'pin_bloque', `${ESSAIS_MAX} codes faux sur ${req.appareil.nom}`)]);
        throw new ErreurApi(423, `Trop d’erreurs : compte bloqué ${BLOCAGE_MIN} min.`, 'bloque');
      }
      throw new ErreurApi(401, `Code incorrect (${ESSAIS_MAX - echecs} essai(s) restant(s)).`, 'pin_faux');
    }
    await pool.query('DELETE FROM essais_pin WHERE restaurant_id = ? AND employe_id = ?', [rid, id]);
    const session = signerSession(cfg.secret, { sub: id, rid, role: employe.role, app: req.appareil.id, nom: employe.nom }, cfg.dureeSessionH);
    res.json({ session, employe: { id, nom: employe.nom, role: employe.role }, expireDansH: cfg.dureeSessionH });
  });

  // --- Comptes employés : l'administrateur seul crée, modifie, supprime.
  r.post('/employes', appareil, admin, async (req, res) => {
    const nom = texte(req.body?.nom, 60);
    const role = req.body?.role;
    const pin = texte(req.body?.pin, 12);
    if (nom.length < 2) throw new ErreurApi(400, 'Nom trop court.');
    if (!ROLES.includes(role)) throw new ErreurApi(400, 'Rôle invalide.');
    const e = verifierFormatPin(pin);
    if (e) throw new ErreurApi(400, e);
    const { rid } = req.appareil;
    await refuserPinDejaPris(rid, pin);
    const id = crypto.randomUUID();
    await ecrireServeur(pool, rid, [
      { chemin: `employes/${id}`, donnees: { nom, role, actif: true, supprime: false, pinVerif: hacherPin(pin), creeLe: horodatage(), creePar: req.session.sub } },
      audit(rid, req.session.nom, 'compte_cree', `${nom} (${role})`),
    ]);
    res.status(201).json({ id, nom, role });
  });

  r.patch('/employes/:id', appareil, admin, async (req, res) => {
    const { rid } = req.appareil;
    const id = texte(req.params.id, 36);
    const avant = await lireDoc(pool, rid, `employes/${id}`);
    if (!avant || avant.supprime) throw new ErreurApi(404, 'Compte introuvable.');
    const maj = {};
    const changements = [];
    if (req.body?.nom !== undefined) {
      const nom = texte(req.body.nom, 60);
      if (nom.length < 2) throw new ErreurApi(400, 'Nom trop court.');
      maj.nom = nom;
      changements.push(`nom → ${nom}`);
    }
    if (req.body?.role !== undefined) {
      if (!ROLES.includes(req.body.role)) throw new ErreurApi(400, 'Rôle invalide.');
      if (avant.role === 'admin' && req.body.role !== 'admin') await garderUnAdmin(rid, id);
      maj.role = req.body.role;
      changements.push(`rôle → ${req.body.role}`);
    }
    if (req.body?.actif !== undefined) {
      if (req.body.actif === false) {
        if (id === req.session.sub) throw new ErreurApi(400, 'Vous ne pouvez pas désactiver votre propre compte.');
        if (avant.role === 'admin') await garderUnAdmin(rid, id);
      }
      maj.actif = req.body.actif === true;
      changements.push(maj.actif ? 'réactivé' : 'désactivé');
    }
    if (req.body?.pin !== undefined) {
      const pin = texte(req.body.pin, 12);
      const e = verifierFormatPin(pin);
      if (e) throw new ErreurApi(400, e);
      await refuserPinDejaPris(rid, pin, id);
      maj.pinVerif = hacherPin(pin);
      changements.push('code PIN changé');
      await pool.query('DELETE FROM essais_pin WHERE restaurant_id = ? AND employe_id = ?', [rid, id]);
    }
    if (!changements.length) throw new ErreurApi(400, 'Aucune modification.');
    maj.modifieLe = horodatage();
    maj.modifiePar = req.session.sub;
    await ecrireServeur(pool, rid, [
      { chemin: `employes/${id}`, donnees: maj, fusion: true },
      audit(rid, req.session.nom, 'compte_modifie', `${avant.nom} : ${changements.join(', ')}`),
    ]);
    res.json({ ok: true });
  });

  r.delete('/employes/:id', appareil, admin, async (req, res) => {
    const { rid } = req.appareil;
    const id = texte(req.params.id, 36);
    if (id === req.session.sub) throw new ErreurApi(400, 'Vous ne pouvez pas supprimer votre propre compte.');
    const avant = await lireDoc(pool, rid, `employes/${id}`);
    if (!avant || avant.supprime) throw new ErreurApi(404, 'Compte introuvable.');
    if (avant.role === 'admin') await garderUnAdmin(rid, id);
    // Le compte disparaît des listes ; son nom reste lisible dans l'historique (factures, journal).
    await ecrireServeur(pool, rid, [
      { chemin: `employes/${id}`, donnees: { actif: false, supprime: true, pinVerif: null, supprimeLe: horodatage(), supprimePar: req.session.sub }, fusion: true },
      audit(rid, req.session.nom, 'compte_supprime', avant.nom),
    ]);
    res.json({ ok: true });
  });

  async function employesActifs(rid) {
    return (await lireDocs(pool, rid, 'employes')).filter((d) => d.donnees.supprime !== true);
  }
  async function garderUnAdmin(rid, saufId) {
    const admins = (await employesActifs(rid)).filter((d) => d.donnees.role === 'admin' && d.donnees.actif !== false && d.chemin !== `employes/${saufId}`);
    if (!admins.length) throw new ErreurApi(400, 'Il doit toujours rester au moins un administrateur actif.');
  }
  /** Deux employés ne peuvent pas avoir le même code (sinon l'un se connecterait en tant que l'autre). */
  async function refuserPinDejaPris(rid, pin, saufId) {
    for (const d of await employesActifs(rid)) {
      if (d.chemin !== `employes/${saufId}` && pinCorrect(pin, d.donnees.pinVerif)) throw new ErreurApi(400, 'Ce code est déjà utilisé par un autre employé.');
    }
  }

  // --- Appareils : codes de liaison, liste, retrait à distance.
  r.post('/appareils/codes', appareil, admin, async (req, res) => {
    const { rid } = req.appareil;
    const type = TYPES.includes(req.body?.type) ? req.body.type : 'tablette';
    const nom = texte(req.body?.nom, 60) || { tablette: 'Tablette', caisse: 'Caisse', telephone: 'Téléphone' }[type];
    const estAdmin = req.body?.admin === true && type === 'telephone';
    let roles = Array.isArray(req.body?.roles) ? [...new Set(req.body.roles.filter((r) => ROLES.includes(r)))] : rolesParDefaut(type, estAdmin);
    if (estAdmin && !roles.includes('admin')) roles = ['admin', ...roles];
    if (!roles.length) throw new ErreurApi(400, 'Choisissez au moins un poste pour cet appareil.');
    const code = nouveauCode();
    const expire = new Date(Date.now() + DUREE_CODE_MIN * 60_000);
    await pool.query('INSERT INTO codes_liaison (code, restaurant_id, nom, type, admin, expire, roles) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      code, rid, nom, type, estAdmin, expire, roles.join(','),
    ]);
    res.status(201).json({ code, expire: expire.toISOString(), nom, type, admin: estAdmin, roles });
  });

  r.delete('/appareils/:id', appareil, admin, async (req, res) => {
    const { rid } = req.appareil;
    const id = texte(req.params.id, 36);
    if (id === req.appareil.id) throw new ErreurApi(400, 'Retirez cet appareil depuis un autre appareil.');
    const [r2] = await pool.query('UPDATE appareils SET revoque = 1 WHERE id = ? AND restaurant_id = ?', [id, rid]);
    if (!r2.affectedRows) throw new ErreurApi(404, 'Appareil introuvable.');
    const [[a]] = await pool.query('SELECT nom FROM appareils WHERE id = ?', [id]);
    await ecrireServeur(pool, rid, [
      { chemin: `appareils/${id}`, donnees: { revoque: true, revoqueLe: horodatage() }, fusion: true },
      audit(rid, req.session.nom, 'appareil_retire', a.nom),
    ]);
    res.json({ ok: true });
  });

  return r;
}
