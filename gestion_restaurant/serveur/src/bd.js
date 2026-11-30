import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const ici = path.dirname(fileURLToPath(import.meta.url));

export function creerPool(cfg) {
  return mysql.createPool({
    ...cfg,
    connectionLimit: 10,
    charset: 'utf8mb4',
    timezone: 'Z',
    // Colonnes DATE (abonnements) lues telles quelles : "AAAA-MM-JJ", sans fuseau.
    dateStrings: ['DATE'],
    supportBigNumbers: true,
    bigNumberStrings: false,
  });
}

/** Crée les tables manquantes (sans rien effacer). */
export async function migrer(pool) {
  const sql = await fs.readFile(path.join(ici, 'schema.sql'), 'utf8');
  const instructions = sql
    .split(/;\s*\n/)
    .map((s) => s.replace(/^\s*--.*$/gm, '').trim())
    .filter(Boolean);
  for (const i of instructions) await pool.query(i);
  // Évolutions de tables déjà créées (version 2.1 : poste des appareils).
  await ajouterColonne(pool, 'appareils', 'roles', "VARCHAR(100) NOT NULL DEFAULT ''");
  await ajouterColonne(pool, 'codes_liaison', 'roles', "VARCHAR(100) NOT NULL DEFAULT ''");
  // Version 3 (location) : identité et abonnement de chaque restaurant.
  // Abonnement vide = accès illimité (restaurants installés avant la location).
  for (const [colonne, definition] of [
    ['slogan', "VARCHAR(160) NOT NULL DEFAULT ''"],
    ['prestations', "VARCHAR(160) NOT NULL DEFAULT ''"],
    ['couleur_principale', "CHAR(7) NOT NULL DEFAULT ''"],
    ['couleur_secondaire', "CHAR(7) NOT NULL DEFAULT ''"],
    ['logo', 'MEDIUMTEXT NULL'],
    ['identite_maj', 'TIMESTAMP(3) NULL'],
    ['contact_nom', "VARCHAR(80) NOT NULL DEFAULT ''"],
    ['contact_telephone', "VARCHAR(40) NOT NULL DEFAULT ''"],
    ['ville', "VARCHAR(80) NOT NULL DEFAULT ''"],
    ['domaine', "VARCHAR(120) NOT NULL DEFAULT ''"],
    ['tarif_mensuel', 'INT NOT NULL DEFAULT 0'],
    ['abonnement_debut', 'DATE NULL'],
    ['abonnement_fin', 'DATE NULL'],
    ['delai_grace', 'INT NOT NULL DEFAULT 5'],
    ['suspendu', 'TINYINT(1) NOT NULL DEFAULT 0'],
    ['motif_suspension', "VARCHAR(160) NOT NULL DEFAULT ''"],
    ['notes', 'TEXT NULL'],
    ['dernier_etat', "VARCHAR(12) NOT NULL DEFAULT ''"],
    ['patron_id', "CHAR(36) NOT NULL DEFAULT ''"],
  ]) {
    await ajouterColonne(pool, 'restaurants', colonne, definition);
  }
}

async function ajouterColonne(pool, table, colonne, definition) {
  const [r] = await pool.query(
    'SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?',
    [table, colonne],
  );
  if (Number(r[0].n) === 0) await pool.query(`ALTER TABLE ${table} ADD COLUMN ${colonne} ${definition}`);
}

/** Exécute `fn` dans une transaction (validation ou annulation automatique). */
export async function transaction(pool, fn) {
  const cx = await pool.getConnection();
  try {
    await cx.beginTransaction();
    const r = await fn(cx);
    await cx.commit();
    return r;
  } catch (e) {
    await cx.rollback().catch(() => {});
    throw e;
  } finally {
    cx.release();
  }
}
