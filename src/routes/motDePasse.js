import { Router } from 'express';
import argon2 from 'argon2';
import { trouverHash, changerMotDePasse } from '../donnees/clients.js';
import { exigerConnexion } from '../middlewares/auth.js';
import { texte, erreursNouveauMotDePasse } from '../validation.js';

const router = Router();

router.get('/mot-de-passe', exigerConnexion, (req, res) => {
  const message = req.query.change ? 'Mot de passe changé.' : null;
  res.render('mot-de-passe', { erreurs: [], message });
});

router.post('/mot-de-passe', exigerConnexion, async (req, res, next) => {
  const { clientId, connecteLe } = req.session;
  const actuel = texte(req.body?.actuel);
  const nouveau = texte(req.body?.nouveau);

  const erreurs = erreursNouveauMotDePasse(nouveau, texte(req.body?.confirmation));
  if (!await argon2.verify(await trouverHash(clientId), actuel)) {
    erreurs.unshift('Le mot de passe actuel est incorrect.');
  }
  if (erreurs.length) {
    return res.status(400).render('mot-de-passe', { erreurs, message: null });
  }

  await changerMotDePasse(clientId, await argon2.hash(nouveau));

  // Cet appareil reste connecté, avec un nouvel identifiant de session
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.clientId = clientId;
    req.session.connecteLe = connecteLe; // la limite de 2 h ne repart pas
    res.redirect('/mot-de-passe?change=1');
  });
});

export default router;
