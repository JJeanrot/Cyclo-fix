export const texte = (v) => (typeof v === 'string' ? v : '');

export function erreursNouveauMotDePasse(motDePasse, confirmation) {
  const erreurs = [];
  if (motDePasse.length < 10 || !/\d/.test(motDePasse)) {
    erreurs.push('Le mot de passe doit contenir au moins 10 caractères, dont un chiffre.');
  }
  if (motDePasse !== confirmation) erreurs.push('Les deux mots de passe sont différents.');
  return erreurs;
}
