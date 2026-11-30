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
  return { id, admin, code };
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
