/**
 * Crée (ou réinitialise) le compte du propriétaire de la plateforme, utilisé
 * pour se connecter à la console https://<serveur>/plateforme/.
 *
 *   npm run creer-proprietaire -- --identifiant joel --nom "Joël"
 *   (le mot de passe est demandé ; 10 caractères au moins)
 */
import crypto from 'node:crypto';
import readline from 'node:readline';
import { creerPool, migrer } from '../src/bd.js';
import { lireConfig } from '../src/config.js';
import { MDP_MIN } from '../src/routes/plateforme.js';
import { hacherPin } from '../src/securite.js';

const arg = (nom) => {
  const i = process.argv.indexOf(`--${nom}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const identifiant = (arg('identifiant') ?? '').trim().toLowerCase();
const nom = (arg('nom') ?? identifiant).trim();
if (!/^[a-z0-9._-]{3,60}$/.test(identifiant)) {
  console.error('Usage : npm run creer-proprietaire -- --identifiant joel --nom "Joël"');
  process.exit(1);
}

/** Saisie du mot de passe sans l'afficher. */
function demander(question) {
  if (process.env.MOT_DE_PASSE) return Promise.resolve(process.env.MOT_DE_PASSE);
  return new Promise((ok) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => rl.output.write(s.includes(question) ? s : '*');
    rl.question(question, (r) => {
      rl.close();
      process.stdout.write('\n');
      ok(r);
    });
  });
}

const mdp = await demander('Mot de passe de la plateforme : ');
if (mdp.length < MDP_MIN) {
  console.error(`Mot de passe trop court (${MDP_MIN} caractères au moins).`);
  process.exit(1);
}
if (!process.env.MOT_DE_PASSE && (await demander('Confirmez le mot de passe : ')) !== mdp) {
  console.error('Les deux mots de passe sont différents.');
  process.exit(1);
}
const pool = creerPool(lireConfig().mysql);
await migrer(pool);
await pool.query(
  `INSERT INTO super_admins (id, identifiant, nom, mdp) VALUES (?, ?, ?, ?)
   ON DUPLICATE KEY UPDATE nom = VALUES(nom), mdp = VALUES(mdp), echecs = 0, bloque_jusqua = NULL`,
  [crypto.randomUUID(), identifiant, nom, JSON.stringify(hacherPin(mdp))],
);
console.log(`\nCompte « ${identifiant} » prêt. Console : https://<adresse-du-serveur>/plateforme/\n`);
await pool.end();
