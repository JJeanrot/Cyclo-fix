import { Router } from 'express';
import argon2 from 'argon2';
import { creerClient, trouverParEmail, trouverParId } from '../donnees/clients.js';
import { exigerConnexion } from '../middlewares/auth.js';

const router = Router();
const texte = (v) => (typeof v === 'string' ? v : '');

router.get('/inscription', (req, res) => {
  res.render('inscription', { erreurs: [], valeurs: {} });
});

router.post('/inscription', async (req, res, next) => {
  const corps = req.body ?? {};
  const valeurs = {
    prenom: texte(corps.prenom).trim(),
    nom: texte(corps.nom).trim(),
    email: texte(corps.email).trim().toLowerCase(),
  };
  const motDePasse = texte(corps.motDePasse);
  const refuser = (erreurs) =>
    res.status(400).render('inscription', { erreurs, valeurs });

  const erreurs = [];
  if (!valeurs.prenom) erreurs.push('Le prénom est obligatoire.');
  if (!valeurs.nom) erreurs.push('Le nom est obligatoire.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valeurs.email)) erreurs.push("L'email n'est pas valide.");
  if (motDePasse.length < 10 || !/\d/.test(motDePasse)) {
    erreurs.push('Le mot de passe doit contenir au moins 10 caractères, dont un chiffre.');
  }
  if (motDePasse !== texte(corps.confirmation)) erreurs.push('Les deux mots de passe sont différents.');
  if (erreurs.length) return refuser(erreurs);

  let id;
  try {
    id = await creerClient({ ...valeurs, hash: await argon2.hash(motDePasse) });
  } catch (err) {
    if (err.code === '23505') return refuser(['Un compte existe déjà avec cet email.']);
    throw err;
  }

  // Nouvelle session : le client est directement connecté
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.clientId = id;
    req.session.connecteLe = Date.now();
    res.redirect('/espace');
  });
});

const fauxHash = await argon2.hash('mot-de-passe-factice');

router.get('/connexion', (req, res) => {
  const message = req.query.change ? 'Mot de passe changé, connectez-vous.'
  : req.query.deconnecte ? 'Vous êtes déconnecté' : null;
  res.render('connexion', { erreur: null, email: '', message });
});

router.post('/connexion', async (req, res, next) => {
  const email = texte(req.body?.email).trim().toLowerCase();
  const client = await trouverParEmail(email);
  const valide = await argon2.verify(
    client?.mot_de_passe_hash ?? fauxHash, texte(req.body?.motDePasse));

  if (!client || !valide) {
    return res.status(401).render('connexion',
      { erreur: 'Email ou mot de passe incorrect.', email });
  }

  const retour = req.session.retour; // à lire avant regenerate
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.clientId = client.id;
    req.session.connecteLe = Date.now();
    const interne = retour?.startsWith('/') && !retour.startsWith('//');
    res.redirect(interne ? retour : '/espace');
  });
});

router.get('/espace', exigerConnexion, async (req, res) => {
  const client = await trouverParId(req.session.clientId);
  res.set('Cache-Control', 'no-store'); // pas de page gardée par le navigateur
  res.render('espace', { client });
});

router.post('/deconnexion', (req, res, next) => {
  req.session.destroy((err) => {      // supprime la session dans la base
    if (err) return next(err);
    res.clearCookie('cyclofix.sid');
    res.redirect('/connexion?deconnecte=1');
  });
});

export default router;
