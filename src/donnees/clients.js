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
