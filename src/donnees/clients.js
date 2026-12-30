import { pool } from '../db.js';

export async function creerClient({ prenom, nom, email, hash }) {
  const { rows } = await pool.query(
    `INSERT INTO clients (prenom, nom, email, mot_de_passe_hash)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [prenom, nom, email, hash]
  );
  return rows[0].id;
}
