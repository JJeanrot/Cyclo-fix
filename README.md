# Cyclo’Fix : espace client

Comptes clients de l’atelier : inscription, connexion, déconnexion, changement et oubli du mot de passe.
Node.js 24, Express, EJS, PostgreSQL.

## 1. À installer

- [Node.js 24](https://nodejs.org)
- [PostgreSQL](https://www.postgresql.org/download/) : notez le mot de passe choisi pour l’utilisateur `postgres`
- Le projet : sur GitHub, **Code › Download ZIP**, puis décompressez-le

Ouvrez ensuite un terminal dans le dossier du projet (celui qui contient `package.json`).

## 2. Configurer

Installez les dépendances et copiez l’exemple de configuration :

```bash
npm install
cp .env.example .env
```

Sous Windows (invite de commandes), remplacez `cp` par `copy`.

Ouvrez `.env` avec un éditeur de texte et complétez-le :

| Variable | Contenu |
|---|---|
| `PGHOST`, `PGPORT` | `localhost` et `5432` |
| `PGUSER`, `PGPASSWORD` | l’utilisateur PostgreSQL et son mot de passe |
| `PGDATABASE` | `cyclofix` |
| `PORT` | `3000` |
| `SESSION_SECRET` | une longue chaîne aléatoire (commande ci-dessous) |
| `CLE_COMPTOIR` | la clé secrète de Karim (longue et aléatoire elle aussi) |

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

## 3. Créer la base et lancer

PostgreSQL doit être démarré.

```bash
npm run db:init
npm run db:seed
npm start
```

`db:init` crée la base et les tables, `db:seed` ajoute les comptes d’exemple.
L’application est sur http://localhost:3000. Pour l’arrêter : `Ctrl + C`.

## Comptes d’exemple

| Email | Mot de passe |
|---|---|
| paul.martin@example.com | velorouge2026 |
| julie.durand@example.com | pedalevite2026 |

## Outil de Karim (mot de passe oublié)

1. Le client demande un code sur le site, puis appelle l’atelier.
2. Karim ouvre http://localhost:3000/api-docs, clique sur **Authorize** et saisit la clé dans `comptoir`.
3. Dans `POST /api/outil/code`, **Try it out**, il saisit l’email du client et lit le code (l’heure de fin est en UTC).
4. Le client tape le code et son nouveau mot de passe sur la page `/code`.

## Rangement du code

```
sql/schema.sql     tables
scripts/           création de la base, comptes d’exemple
public/            feuille de style
src/server.js      configuration et branchement des routes
src/routes/        adresses du site et de l’outil
src/donnees/       requêtes SQL sur les clients et les codes
src/middlewares/   protection des pages
src/views/         pages EJS
src/openapi.js     documentation Swagger (à compléter à chaque nouvelle route)
```

## Choix techniques

- Mots de passe hachés avec argon2 : ils ne sont pas lisibles dans la base.
- Sessions gardées dans PostgreSQL, valables 2 h à partir de la connexion.
- Cookie `HttpOnly` et `SameSite=Lax`, et refus des envois venant d’un autre site (en-tête `Origin`).
- Code à 6 chiffres valable 15 minutes, une seule fois, avec 5 essais au maximum. Au-delà, il faut attendre 15 minutes après la dernière demande.
- Le nombre d’essais de connexion n’est pas limité.
- L’application est prévue pour un essai en local. En ligne, il faut HTTPS et `NODE_ENV=production`.
