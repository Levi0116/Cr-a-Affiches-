import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { ajouterMois, etatAbonnement, periodePaiement } from '../src/abonnement.js';
import { hacherPin } from '../src/securite.js';
import { demarrer, PIN_ADMIN, RID } from './outils.js';

const J = 86_400_000;
const jour = (decalage) => new Date(Date.now() + decalage * J).toISOString().slice(0, 10);

describe('abonnements (calculs)', () => {
  const maintenant = Date.parse('2026-12-10T10:00:00Z');
  test('états : illimité, actif, grâce, bloqué, suspendu', () => {
    assert.equal(etatAbonnement({ abonnement_fin: null }, maintenant).etat, 'illimite');
    const actif = etatAbonnement({ abonnement_fin: '2026-12-10', delai_grace: 5 }, maintenant);
    assert.equal(actif.etat, 'actif');
    assert.equal(actif.joursRestants, 1);
    assert.equal(etatAbonnement({ abonnement_fin: '2026-12-08', delai_grace: 5 }, maintenant).etat, 'grace');
    // fin le 5 : grâce du 6 au 10 inclus ; fin le 4 : coupé dès le 10 à 0 h
    assert.equal(etatAbonnement({ abonnement_fin: '2026-12-05', delai_grace: 5 }, maintenant).etat, 'grace');
    assert.equal(etatAbonnement({ abonnement_fin: '2026-12-04', delai_grace: 5 }, maintenant).etat, 'bloque');
    assert.equal(etatAbonnement({ abonnement_fin: '2026-12-09', delai_grace: 0 }, maintenant).etat, 'bloque');
    assert.equal(etatAbonnement({ abonnement_fin: '2027-01-01', suspendu: 1 }, maintenant).etat, 'suspendu');
  });
  test('ajout de mois et période d’un paiement', () => {
    assert.equal(ajouterMois('2026-01-31', 1), '2026-02-28');
    assert.equal(ajouterMois('2026-11-15', 2), '2027-01-15');
    // à jour : la période suit la fin actuelle
    assert.deepEqual(periodePaiement({ abonnement_fin: '2026-12-20', delai_grace: 5 }, 1, maintenant), { debut: '2026-12-21', fin: '2027-01-20' });
    // en retard (grâce) : les jours de retard sont dus
    assert.deepEqual(periodePaiement({ abonnement_fin: '2026-12-07', delai_grace: 5 }, 1, maintenant), { debut: '2026-12-08', fin: '2027-01-07' });
    // coupé : redémarre aujourd'hui
    assert.deepEqual(periodePaiement({ abonnement_fin: '2026-11-01', delai_grace: 5 }, 1, maintenant), { debut: '2026-12-10', fin: '2027-01-09' });
  });
});

describe('plateforme (API)', () => {
  let t;
  let jeton;
  const plateforme = (methode, chemin, corps) => t.appel(methode, `/plateforme${chemin}`, { corps, entetes: jeton ? { authorization: `Plateforme ${jeton}` } : {} });
  before(async () => {
    t = await demarrer();
    await t.pool.query('INSERT INTO super_admins (id, identifiant, nom, mdp) VALUES (?, ?, ?, ?)', [crypto.randomUUID(), 'joel', 'Joël', JSON.stringify(hacherPin('mot-de-passe-solide'))]);
  });
  after(() => t.fermer());

  test('connexion : mauvais mot de passe refusé, jeton exigé', async () => {
    assert.equal((await plateforme('GET', '/tableau')).statut, 401);
    assert.equal((await plateforme('POST', '/connexion', { identifiant: 'joel', motDePasse: 'faux-mot-de-passe' })).statut, 401);
    const r = await plateforme('POST', '/connexion', { identifiant: 'Joel', motDePasse: 'mot-de-passe-solide' });
    assert.equal(r.statut, 200);
    jeton = r.corps.jeton;
    // un jeton d'employé ne donne pas accès à la plateforme
    const tel = await t.lier({ type: 'telephone', admin: true });
    const s = (await t.connecter(tel.jeton, t.idAdmin, PIN_ADMIN)).corps.session;
    const refus = await t.appel('GET', '/plateforme/tableau', { entetes: { authorization: `Plateforme ${s}` } });
    assert.equal(refus.statut, 401);
  });

  test('création d’un restaurant, première connexion réservée au patron', async () => {
    const r = await plateforme('POST', '/restaurants', {
      nom: 'Le Grill du Plateau', pin: '506172', admin: 'Konan', couleurPrincipale: '#AA3300', couleurSecondaire: '#102030',
      tarifMensuel: 40000, moisPayes: 1, montantPaye: 40000, moyen: 'Wave', delaiGrace: 5,
    });
    assert.equal(r.statut, 201, JSON.stringify(r.corps));
    assert.match(r.corps.id, /^grill-plateau-\d{3}$/);
    const idGrill = r.corps.id;
    assert.match(r.corps.code.code, /^[A-Z2-9]{8}$/);
    // un mauvais code PIN, ou un code d'employé non patron : refusé
    assert.equal((await t.appel('POST', '/liaison-patron', { corps: { restaurant: idGrill, pin: '999888' } })).statut, 401);
    const ok = await t.appel('POST', '/liaison-patron', { corps: { restaurant: idGrill, pin: '506172', nom: 'Téléphone de Konan' } });
    assert.equal(ok.statut, 200, JSON.stringify(ok.corps));
    assert.equal(ok.corps.appareil.admin, true);
    assert.deepEqual(ok.corps.appareil.roles, ['admin']);
    assert.equal(ok.corps.identite.couleurPrincipale, '#AA3300');
    assert.equal(ok.corps.abonnement.etat, 'actif');
    const etatApp = await t.appel('GET', '/appareil', { jeton: ok.corps.jeton });
    assert.equal(etatApp.corps.identite.nom, 'Le Grill du Plateau');
  });

  test('impayé : délai de grâce puis coupure automatique de tous les appareils', async () => {
    const tab = await t.lier({ type: 'tablette' });
    await t.pool.query('UPDATE restaurants SET abonnement_fin = ?, delai_grace = 5 WHERE id = ?', [jour(-2), RID]);
    let r = await t.appel('GET', '/appareil', { jeton: tab.jeton });
    assert.equal(r.corps.abonnement.etat, 'grace');
    assert.equal((await t.appel('GET', `/sync/pull?depuis=0`, { jeton: tab.jeton })).statut, 200);
    await t.pool.query('UPDATE restaurants SET abonnement_fin = ? WHERE id = ?', [jour(-10), RID]);
    r = await t.appel('GET', `/sync/pull?depuis=0`, { jeton: tab.jeton });
    assert.equal(r.statut, 402);
    assert.equal(r.corps.code, 'abonnement_bloque');
    assert.equal((await t.connecter(tab.jeton, t.idServeuse, '739204')).statut, 402);
    // l'état reste lisible pour afficher l'écran de blocage
    r = await t.appel('GET', '/appareil', { jeton: tab.jeton });
    assert.equal(r.statut, 200);
    assert.equal(r.corps.abonnement.etat, 'bloque');
    // paiement : la période redémarre aujourd'hui, l'accès revient
    const p = await plateforme('POST', `/restaurants/${RID}/paiements`, { mois: 2, montant: 80000, moyen: 'Orange Money' });
    assert.equal(p.statut, 201, JSON.stringify(p.corps));
    assert.equal(p.corps.debut, jour(0));
    assert.equal((await t.appel('GET', `/sync/pull?depuis=0`, { jeton: tab.jeton })).statut, 200);
  });

  test('suspension, tableau de bord, historique, réglages', async () => {
    assert.equal((await plateforme('PATCH', `/restaurants/${RID}`, { suspendu: true, motif: 'Contrat résilié' })).statut, 200);
    const tab = await t.lier({ type: 'caisse' });
    assert.equal(tab.code, 'abonnement_bloque');
    await plateforme('PATCH', `/restaurants/${RID}`, { suspendu: false });
    await plateforme('PATCH', '/reglages', { hebergementFin: jour(20), contactTelephone: '+225 01 40 68 49 67' });
    const d = await plateforme('GET', '/tableau');
    assert.equal(d.statut, 200);
    assert.equal(d.corps.restaurants.length, 2);
    assert.equal(d.corps.hebergement.niveau, 'urgent');
    assert.ok(d.corps.chiffres.encaisseMois >= 120000);
    assert.equal(d.corps.revenus.length, 12);
    assert.ok(d.corps.revenus.at(-1).total >= 120000);
    const tous = await plateforme('GET', '/paiements');
    assert.equal(tous.corps.paiements.length, 2);
    const j = await plateforme('GET', '/journal');
    const types = j.corps.journal.map((x) => x.type);
    for (const ty of ['creation', 'paiement', 'suspension', 'reactivation', 'reglages']) assert.ok(types.includes(ty), ty);
    const fiche = await plateforme('GET', `/restaurants/${RID}`);
    assert.equal(fiche.corps.paiements.length, 1);
    // annulation du paiement : la fin revient à la veille de la période annulée
    const annule = await plateforme('DELETE', `/paiements/${fiche.corps.paiements[0].id}`);
    assert.equal(annule.corps.fin, jour(-1));
  });

  test('identifiant du restaurant et code du patron générés par la plateforme', async () => {
    const r = await plateforme('POST', '/restaurants', { nom: 'Le Maquis du Bonheur', tarifMensuel: 35000, joursEssai: 7 });
    assert.equal(r.statut, 201, JSON.stringify(r.corps));
    assert.match(r.corps.id, /^bonheur-\d{3}$/);
    assert.match(r.corps.pin, /^\d{6}$/);
    const lien = await t.appel('POST', '/liaison-patron', { corps: { restaurant: r.corps.id, pin: r.corps.pin } });
    assert.equal(lien.statut, 200);
    // code oublié : nouveau code, l'ancien ne marche plus
    const n = await plateforme('POST', `/restaurants/${r.corps.id}/code-patron`);
    assert.match(n.corps.pin, /^\d{6}$/);
    assert.equal((await t.appel('POST', '/liaison-patron', { corps: { restaurant: r.corps.id, pin: r.corps.pin } })).statut, n.corps.pin === r.corps.pin ? 200 : 401);
    assert.equal((await t.appel('POST', '/liaison-patron', { corps: { restaurant: r.corps.id, pin: n.corps.pin } })).statut, 200);
  });

  test('employé : demande avec l’identifiant du restaurant, acceptée par le patron avec un poste', async () => {
    const inconnu = await t.appel('POST', '/liaison-demande', { corps: { restaurant: 'nexiste-pas', nom: 'Tablette' } });
    assert.equal(inconnu.statut, 404);
    const dem = await t.appel('POST', '/liaison-demande', { corps: { restaurant: RID, nom: 'Tablette terrasse', type: 'tablette' } });
    assert.equal(dem.statut, 201, JSON.stringify(dem.corps));
    const suivi = (secret = dem.corps.secret) => t.appel('GET', `/liaison-demande/${dem.corps.id}`, { entetes: { 'x-demande': secret } });
    assert.equal((await suivi()).corps.statut, 'attente');
    assert.equal((await suivi('mauvais-secret')).statut, 404);
    // le patron accepte (administrateur connecté en ligne)
    const tel = await t.lier({ type: 'telephone', admin: true });
    const s = (await t.connecter(tel.jeton, t.idAdmin, PIN_ADMIN)).corps.session;
    const sansPoste = await t.appel('POST', `/appareils/demandes/${dem.corps.id}/accepter`, { jeton: tel.jeton, session: s, corps: { roles: [] } });
    assert.equal(sansPoste.statut, 400);
    const ok = await t.appel('POST', `/appareils/demandes/${dem.corps.id}/accepter`, { jeton: tel.jeton, session: s, corps: { roles: ['serveuse'] } });
    assert.equal(ok.statut, 200, JSON.stringify(ok.corps));
    const lie = await suivi();
    assert.equal(lie.corps.statut, 'acceptee');
    assert.deepEqual(lie.corps.appareil.roles, ['serveuse']);
    // jeton remis une seule fois
    assert.equal((await suivi()).corps.statut, 'expiree');
    const etatApp = await t.appel('GET', '/appareil', { jeton: lie.corps.jeton });
    assert.equal(etatApp.statut, 200);
    assert.deepEqual(etatApp.corps.appareil.roles, ['serveuse']);
    // demande refusée
    const dem2 = await t.appel('POST', '/liaison-demande', { corps: { restaurant: RID, nom: 'Téléphone inconnu', type: 'telephone' } });
    assert.equal((await t.appel('POST', `/appareils/demandes/${dem2.corps.id}/refuser`, { jeton: tel.jeton, session: s })).statut, 200);
    assert.equal((await t.appel('GET', `/liaison-demande/${dem2.corps.id}`, { entetes: { 'x-demande': dem2.corps.secret } })).corps.statut, 'refusee');
    // un employé ne peut pas accepter
    const dem3 = await t.appel('POST', '/liaison-demande', { corps: { restaurant: RID, nom: 'X' } });
    const sServeuse = (await t.connecter(lie.corps.jeton, t.idServeuse, '739204')).corps.session;
    assert.equal((await t.appel('POST', `/appareils/demandes/${dem3.corps.id}/accepter`, { jeton: lie.corps.jeton, session: sServeuse, corps: { roles: ['serveuse'] } })).statut, 403);
  });
});
