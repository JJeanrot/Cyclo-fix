import { readFile } from 'node:fs/promises';
import pg from 'pg';
 
// pg lit directement PGHOST, PGPORT, PGUSER, PGPASSWORD et PGDATABASE
const { PGDATABASE } = process.env;
if (!PGDATABASE) throw new Error('PGDATABASE manque dans le fichier .env');
 
// Crée la base si elle n'existe pas encore
async function creerBaseSiAbsente() {
  const client = new pg.Client({ database: 'postgres' });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [PGDATABASE]);
    if (rowCount === 0) {
      await client.query(`CREATE DATABASE ${client.escapeIdentifier(PGDATABASE)}`);
      console.log(`Base « ${PGDATABASE} » créée.`);
    }
  } finally {
    await client.end();
  }
}
 
async function creerTables() {
  const sql = await readFile(new URL('../sql/schema.sql', import.meta.url), 'utf8');
  const client = new pg.Client();
  await client.connect();
  try {
    await client.query(sql);
    console.log('Tables prêtes.');
  } finally {
    await client.end();
  }
}
 
await creerBaseSiAbsente();
await creerTables();
 
