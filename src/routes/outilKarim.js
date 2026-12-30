import { Router } from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';
import { pool } from '../db.js';
import { texte } from '../validation.js';

const router = Router();
const empreinte = (v) => createHash('sha256').update(v).digest();

router.post('/api/outil/code', async (req, res) => {
  const cle = req.get('x-cle-comptoir') ?? '';
  if (!timingSafeEqual(empreinte(cle), empreinte(process.env.CLE_COMPTOIR))) {
    return res.status(401).json({ erreur: 'Clé du comptoir incorrecte.' });
  }
  const email = texte(req.body?.email).trim().toLowerCase();
  const { rows } = await pool.query(
    `SELECT r.code, r.expire_le AS "expireLe"
     FROM codes_reinitialisation r JOIN clients c ON c.id = r.client_id
     WHERE c.email = $1 AND r.utilise_le IS NULL
       AND r.expire_le > now() AND r.essais < 5`,
    [email]);
  res.set('Cache-Control', 'no-store');
  if (!rows[0]) return res.status(404).json({ erreur: 'Aucun code valable pour cet email.' });
  res.json(rows[0]);
});

export default router;
