import argon2 from 'argon2';
import pg from 'pg';
 
const comptes = [
  ['Paul', 'Martin', 'paul.martin@example.com', 'velorouge2026'],
  ['Julie', 'Durand', 'julie.durand@example.com', 'pedalevite2026'],
];
 
const client = new pg.Client();
await client.connect();
try {
  for (const [prenom, nom, email, motDePasse] of comptes) {
    await client.query(
      `INSERT INTO clients (prenom, nom, email, mot_de_passe_hash)
       VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO NOTHING`,
      [prenom, nom, email, await argon2.hash(motDePasse)]);
  }
  console.log("Comptes d'exemple prêts.");
} finally {
  await client.end();
}
 
