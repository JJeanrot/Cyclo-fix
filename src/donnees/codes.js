import { randomInt } from 'node:crypto';
import { pool } from '../db.js';

// Ne fait rien si l'email n'a pas de compte. Un nouveau code remplace l'ancien.
export async function creerCode(email) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await pool.query(
    `INSERT INTO codes_reinitialisation (client_id, code, expire_le)
     SELECT id, $2, now() + interval '15 minutes' FROM clients WHERE email = $1
     ON CONFLICT (client_id) DO UPDATE SET
       essais = CASE WHEN codes_reinitialisation.expire_le > now()
                      AND codes_reinitialisation.utilise_le IS NULL
                THEN codes_reinitialisation.essais ELSE 0 END,
       code = EXCLUDED.code, expire_le = EXCLUDED.expire_le, utilise_le = NULL`,
    [email, code]);
}

// Renvoie l'id du client si le code est bon (et le rend inutilisable), sinon undefined
export async function consommerCode(email, code) {
  const { rows } = await pool.query(
    `UPDATE codes_reinitialisation r SET essais = r.essais + 1
     FROM clients c
     WHERE c.id = r.client_id AND c.email = $1 AND r.utilise_le IS NULL
       AND r.expire_le > now() AND r.essais < 5
     RETURNING r.client_id, r.code`,
    [email]);
  if (rows[0]?.code !== code) return;

  const { rowCount } = await pool.query(
    `UPDATE codes_reinitialisation SET utilise_le = now()
     WHERE client_id = $1 AND code = $2 AND utilise_le IS NULL`,
    [rows[0].client_id, code]);
  if (rowCount === 1) return rows[0].client_id;
}
