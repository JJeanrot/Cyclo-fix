import express from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';
import comptes from './routes/comptes.js';
import motDePasse from './routes/motDePasse.js';
import swaggerUi from 'swagger-ui-express';
import outilKarim from './routes/outilKarim.js';
import documentation from './openapi.js';
 
for (const nom of ['PGHOST', 'PGPORT', 'PGUSER', 'PGPASSWORD', 'PGDATABASE', 'SESSION_SECRET', 'CLE_COMPTOIR']) {
  if (!process.env[nom]) {
    console.error(`Configuration incomplète : ${nom} manque dans le fichier .env`);
    process.exit(1);
  }
}
 
const DEUX_HEURES = 2 * 60 * 60 * 1000;
const production = process.env.NODE_ENV === 'production';
const PgStore = connectPgSimple(session);
const app = express();
 
app.set('view engine', 'ejs');
app.set('views', fileURLToPath(new URL('./views', import.meta.url)));
if (production) app.set('trust proxy', 1);
 
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
 
app.use((req, res, next) => {
  console.log(req.method, req.originalUrl);
  next();
});

// Protection CSRF : refuse les envois venant d'un autre site
app.use((req, res, next) => {
  const origine = req.get('origin');
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || !origine) return next();
  if (URL.canParse(origine) && new URL(origine).host === req.get('host')) return next();
  res.status(403).send('Requête refusée.');
});

app.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));
 
app.use(session({
  name: 'cyclofix.sid',
  store: new PgStore({ pool }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: production, maxAge: DEUX_HEURES },
}));
 
// 2 h maximum après la connexion, même si le client navigue
app.use((req, res, next) => {
  const suite = () => {
    res.locals.connecte = Boolean(req.session.clientId);
    next();
  };
  const { clientId, connecteLe } = req.session;
  if (clientId && Date.now() - connecteLe >= DEUX_HEURES) {
    return req.session.regenerate((err) => (err ? next(err) : suite()));
  }
  suite();
}); 

app.get('/', (req, res) => res.render('accueil'));
 
// Router
app.use(comptes);
app.use(motDePasse);

app.use(outilKarim);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(documentation));

app.use((req, res) => res.status(404).send('Page introuvable.'));
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(err.status || 500).send('Une erreur est survenue.');
});
 
await pool.query('SELECT 1');
const port = process.env.PORT || 3000;
app.listen(port, (err) => {
  if (err) throw err;
  console.log(`Cyclo'Fix : http://localhost:${port}`);
});
 
