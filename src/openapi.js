const champs = (noms, type) => ({
  required: true,
  content: { [type]: { schema: {
    type: 'object', required: noms,
    properties: Object.fromEntries(noms.map((n) => [n, { type: 'string' }])),
  } } },
});
const formulaire = (...noms) => champs(noms, 'application/x-www-form-urlencoded');
const route = (summary, reponses, extra = {}) => ({
  summary, ...extra,
  responses: Object.fromEntries(
    Object.entries(reponses).map(([code, description]) => [code, { description }])),
});
const connecte = { security: [{ session: [] }] };

export default {
  openapi: '3.0.3',
  info: { title: "Cyclo'Fix, espace client", version: '1.0.0' },
  components: { securitySchemes: {
    session: { type: 'apiKey', in: 'cookie', name: 'cyclofix.sid' },
    comptoir: { type: 'apiKey', in: 'header', name: 'X-Cle-Comptoir' },
  } },
  paths: {
    '/inscription': {
      get: route("Formulaire d'inscription", { 200: 'Page HTML' }),
      post: route('Créer un compte', { 302: 'Compte créé, vers /espace', 400: 'Saisie refusée ou email déjà utilisé' },
        { requestBody: formulaire('prenom', 'nom', 'email', 'motDePasse', 'confirmation') }),
    },
    '/connexion': {
      get: route('Formulaire de connexion', { 200: 'Page HTML' }),
      post: route('Se connecter', { 302: 'Connecté, vers la page voulue', 401: 'Email ou mot de passe incorrect' },
        { requestBody: formulaire('email', 'motDePasse') }),
    },
    '/deconnexion': { post: route('Se déconnecter', { 302: 'Vers /connexion' }) },
    '/espace': { get: route('Nom, email et date de création', { 200: 'Page HTML', 302: 'Non connecté' }, connecte) },
    '/mot-de-passe': {
      get: route('Formulaire de changement', { 200: 'Page HTML', 302: 'Non connecté' }, connecte),
      post: route('Changer son mot de passe', { 302: 'Changé, ou non connecté', 400: 'Saisie refusée' },
        { ...connecte, requestBody: formulaire('actuel', 'nouveau', 'confirmation') }),
    },
    '/mot-de-passe-oublie': {
      get: route('Formulaire de demande', { 200: 'Page HTML' }),
      post: route('Demander un code', { 200: 'Même réponse que le compte existe ou non' },
        { requestBody: formulaire('email') }),
    },
    '/code': {
      get: route('Formulaire de saisie du code', { 200: 'Page HTML' }),
      post: route('Changer le mot de passe avec un code', { 302: 'Vers /connexion', 400: 'Saisie ou code refusé' },
        { requestBody: formulaire('email', 'code', 'nouveau', 'confirmation') }),
    },
    '/api/outil/code': {
      post: route('Outil de Karim : lire le code', {
        200: 'JSON { code, expireLe (heure UTC) }', 401: 'Clé incorrecte', 404: 'Aucun code valable',
      }, { security: [{ comptoir: [] }], requestBody: champs(['email'], 'application/json') }),
    },
  },
};
