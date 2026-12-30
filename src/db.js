import pg from 'pg';
 
export const pool = new pg.Pool();
pool.on('error', (err) => console.error('Erreur PostgreSQL :', err.message));
 
