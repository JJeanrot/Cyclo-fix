import { pool } from '../db.js';

export async function creerClient({ prenom, nom, email, hash }) {
  const { rows } = await pool.query(
    `INSERT INTO clients (prenom, nom, email, mot_de_passe_hash)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [prenom, nom, email, hash]
  );
  return rows[0].id;
}

export async function trouverParEmail(email) {
  const { rows } = await pool.query(
    'SELECT id, mot_de_passe_hash FROM clients WHERE email = $1', [email]);
  return rows[0];
}

export async function trouverParId(id) {
  const { rows } = await pool.query(
    'SELECT prenom, nom, email, cree_le FROM clients WHERE id = $1', [id]);
  return rows[0];
}

export async function trouverHash(id) {
  const { rows } = await pool.query(
    'SELECT mot_de_passe_hash FROM clients WHERE id = $1', [id]);
  return rows[0]?.mot_de_passe_hash;
}

// Change le mot de passe et ferme toutes les sessions du client
export async function changerMotDePasse(id, hash) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query('UPDATE clients SET mot_de_passe_hash = $1 WHERE id = $2', [hash, id]);
    await db.query("DELETE FROM session WHERE sess->>'clientId' = $1", [String(id)]);
    await db.query('COMMIT');
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  } finally {
    db.release();
  }
}
