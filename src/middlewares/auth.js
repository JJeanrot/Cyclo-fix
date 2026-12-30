export function exigerConnexion(req, res, next) {
  if (req.session.clientId) return next();
  if (req.method === 'GET') req.session.retour = req.originalUrl;
  res.redirect('/connexion');
}
