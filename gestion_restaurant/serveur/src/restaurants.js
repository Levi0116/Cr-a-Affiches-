/**
 * Création d'un restaurant (console de la plateforme ou script) : fiche,
 * compte administrateur du restaurant et code de liaison du premier appareil.
 */
import crypto from 'node:crypto';
import { ErreurApi, DUREE_CODE_MIN, hacherPin, nouveauCode, verifierFormatPin } from './securite.js';
import { ecrireServeur } from './sync.js';
import { horodatage } from './valeurs.js';

export const ID_VALIDE = /^[a-z0-9-]{3,40}$/;
export const COULEUR_VALIDE = /^#[0-9A-Fa-f]{6}$/;

/** "Le Grill du Plateau" → "le-grill-du-plateau" */
export function identifiantDepuisNom(nom) {
  return nom
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

const MOTS_VIDES = new Set(['le', 'la', 'les', 'de', 'du', 'des', 'chez', 'l', 'au', 'aux', 'et', 'restaurant', 'maquis', 'resto']);

/**
 * Identifiant court et facile à taper, généré à partir du nom :
 * « Le Grill du Plateau » → « grill-plateau-482 ». Unique sur la plateforme.
 */
export async function genererIdentifiant(pool, nom) {
  const mots = identifiantDepuisNom(nom).split('-').filter((m) => m && !MOTS_VIDES.has(m));
  const base = (mots.slice(0, 2).join('-') || 'resto').slice(0, 24);
  for (let essai = 0; essai < 50; essai++) {
    const id = `${base}-${crypto.randomInt(100, 1000)}`;
    const [deja] = await pool.query('SELECT id FROM restaurants WHERE id = ?', [id]);
    if (!deja.length) return id;
  }
  return `${base}-${crypto.randomInt(10_000, 100_000)}`;
}

/** Code PIN du patron (6 chiffres, jamais une suite ou un motif trop simple). */
export function genererPin() {
  for (;;) {
    const pin = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
    if (!verifierFormatPin(pin)) return pin;
  }
}

/** Logo : image PNG/JPEG/WebP/SVG en data URL, 400 Ko au plus. */
export function verifierLogo(logo) {
  if (logo === undefined || logo === null || logo === '') return null;
  if (typeof logo !== 'string' || !/^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(logo)) {
    throw new ErreurApi(400, 'Logo invalide : image PNG, JPEG, WebP ou SVG attendue.');
  }
  if (logo.length > 560_000) throw new ErreurApi(400, 'Logo trop lourd (400 Ko au maximum).');
  return logo;
}

export async function creerRestaurant(pool, o) {
  const { id, nom, admin = 'Administrateur', pin } = o;
  if (!ID_VALIDE.test(id ?? '')) throw new ErreurApi(400, 'Identifiant invalide : 3 à 40 caractères, minuscules, chiffres et tirets.');
  if (!nom || nom.trim().length < 2) throw new ErreurApi(400, 'Nom du restaurant trop court.');
  const erreurPin = verifierFormatPin(pin);
  if (erreurPin) throw new ErreurApi(400, `Code de l’administrateur : ${erreurPin}`);
  for (const c of [o.couleurPrincipale, o.couleurSecondaire]) {
    if (c && !COULEUR_VALIDE.test(c)) throw new ErreurApi(400, 'Couleur invalide (format #RRGGBB).');
  }
  const logo = verifierLogo(o.logo);
  const [deja] = await pool.query('SELECT id FROM restaurants WHERE id = ?', [id]);
  if (deja.length) throw new ErreurApi(409, `Le restaurant « ${id} » existe déjà.`);
  await pool.query(
    `INSERT INTO restaurants (id, nom, slogan, prestations, couleur_principale, couleur_secondaire, logo, identite_maj,
       contact_nom, contact_telephone, ville, domaine, tarif_mensuel, abonnement_debut, abonnement_fin, delai_grace, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP(3), ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, nom.trim(), o.slogan ?? '', o.prestations ?? '', o.couleurPrincipale ?? '', o.couleurSecondaire ?? '', logo,
      o.contactNom ?? '', o.telephone ?? '', o.ville ?? '', o.domaine ?? '', Number(o.tarifMensuel ?? 0),
      o.abonnementDebut ?? null, o.abonnementFin ?? null, Number(o.delaiGrace ?? 5), o.notes ?? null,
    ],
  );
  const idAdmin = crypto.randomUUID();
  await pool.query('UPDATE restaurants SET patron_id = ? WHERE id = ?', [idAdmin, id]);
  await ecrireServeur(pool, id, [
    {
      chemin: '@',
      donnees: {
        nom: nom.trim(),
        slogan: o.slogan ?? '',
        adresse: o.adresse ?? o.ville ?? '',
        telephone: o.telephone ?? '',
        mentionsFacture: '',
        messageBasTicket: o.messageTicket ?? `Merci et à bientôt chez ${nom.trim()} !`,
        soumisTva: false,
        tauxTva: 18,
        deconnexionMinutes: 5,
        creeLe: horodatage(),
      },
    },
    { chemin: `employes/${idAdmin}`, donnees: { nom: admin, role: 'admin', actif: true, supprime: false, pinVerif: hacherPin(pin), creeLe: horodatage() } },
    { chemin: 'compteurs/principal', donnees: {} },
  ]);
  const code = await creerCodeLiaison(pool, id, { nom: `Téléphone de ${admin}`, type: 'telephone', admin: true });
  // Le patron peut aussi lier son appareil avec l'identifiant du restaurant + son code PIN.
  return { id, admin, pin, code };
}

/** Nouveau code PIN pour le patron (code oublié) : renvoyé une seule fois. */
export async function reinitialiserCodePatron(pool, rid) {
  const [[resto]] = await pool.query('SELECT patron_id FROM restaurants WHERE id = ?', [rid]);
  if (!resto) throw new ErreurApi(404, 'Restaurant introuvable.');
  let patronId = resto.patron_id;
  let nom = '';
  const [admins] = await pool.query(
    `SELECT chemin, JSON_UNQUOTE(JSON_EXTRACT(donnees, '$.nom')) AS nom FROM documents
      WHERE restaurant_id = ? AND collection = 'employes' AND JSON_UNQUOTE(JSON_EXTRACT(donnees, '$.role')) = 'admin'
        AND COALESCE(JSON_EXTRACT(donnees, '$.supprime'), false) = false ORDER BY maj`,
    [rid],
  );
  const patron = admins.find((a) => a.chemin === `employes/${patronId}`) ?? admins[0];
  if (!patron) throw new ErreurApi(404, 'Aucun compte patron dans ce restaurant.');
  patronId = patron.chemin.slice('employes/'.length);
  nom = patron.nom;
  const pin = genererPin();
  await ecrireServeur(pool, rid, [{ chemin: `employes/${patronId}`, donnees: { pinVerif: hacherPin(pin), actif: true, modifieLe: horodatage() }, fusion: true }]);
  await pool.query('UPDATE restaurants SET patron_id = ? WHERE id = ?', [patronId, rid]);
  await pool.query('DELETE FROM essais_pin WHERE restaurant_id = ?', [rid]);
  return { pin, admin: nom };
}

/** Code de liaison (15 min) créé par la plateforme, ex. pour le téléphone du gérant. */
export async function creerCodeLiaison(pool, rid, { nom, type = 'telephone', admin = true }) {
  const code = nouveauCode();
  const expire = new Date(Date.now() + DUREE_CODE_MIN * 60_000);
  const roles = admin ? 'admin' : { tablette: 'serveuse', caisse: 'caissier', telephone: 'serveuse' }[type] ?? '';
  await pool.query('INSERT INTO codes_liaison (code, restaurant_id, nom, type, admin, expire, roles) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    code, rid, nom, type, admin && type === 'telephone' ? 1 : 0, expire, roles,
  ]);
  return { code, expire: expire.toISOString() };
}
