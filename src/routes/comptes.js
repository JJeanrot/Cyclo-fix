import { Router } from 'express';
import argon2 from 'argon2';
import { creerClient } from '../donnees/clients.js';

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

export default router;
