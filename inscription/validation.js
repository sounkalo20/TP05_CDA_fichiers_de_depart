// Les Paniers Solidaires du Val · inscription · règles de validation
// Fonctions pures : elles ne modifient pas les données reçues et ne touchent ni le DOM ni le réseau.

const TAILLES = { S: "S", M: "M", L: "L" };
const MIN_PERSONNES = 1;
const MAX_PERSONNES = 12;
const RE_NOM = /^[\p{L}][\p{L}' -]*$/u;
const RE_TEL_CARACTERES = /^[\d .-]+$/;
const RE_TEL_CHIFFRES = /^0[1-9]\d{8}$/;
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Valide un nom ou un prénom selon la règle commune.
 * @param {string} valeur
 * @param {string} etiquette "nom" ou "prénom"
 * @returns {string}
 */
function validerTexteIdentite(valeur, etiquette) {
  const v = String(valeur ?? "").trim();
  if (v === "") return `Indiquez le ${etiquette}.`;
  if (v.length < 2) return `Le ${etiquette} doit contenir au moins 2 lettres.`;
  if (!RE_NOM.test(v)) return `Le ${etiquette} ne doit contenir que des lettres, espaces, tirets et apostrophes.`;
  return "";
}

/** Valide le nom de famille. */
function validerNom(v) {
  return validerTexteIdentite(v, "nom");
}

/** Valide le prénom. */
function validerPrenom(v) {
  return validerTexteIdentite(v, "prénom");
}

/** Ne garde que les chiffres d'un numéro de téléphone pour comparaison. */
function normaliserTelephone(v) {
  return String(v ?? "").replace(/\D/g, "");
}

/** Valide un numéro de téléphone français à 10 chiffres. */
function validerTelephone(valeur) {
  const v = String(valeur ?? "").trim();
  if (v === "") return "Indiquez le numéro de téléphone.";
  if (!RE_TEL_CARACTERES.test(v)) return "Le numéro de téléphone ne doit contenir que des chiffres, espaces, points ou tirets.";
  const chiffres = normaliserTelephone(v);
  if (chiffres.length !== 10) return "Le numéro de téléphone doit contenir exactement 10 chiffres.";
  if (!RE_TEL_CHIFFRES.test(chiffres)) return "Le numéro de téléphone doit commencer par 0 suivi d'un chiffre de 1 à 9.";
  return "";
}

/** Valide une adresse e-mail facultative (acceptée si vide). */
function validerEmail(valeur) {
  const v = String(valeur ?? "").trim();
  if (v === "") return "";
  if (!RE_EMAIL.test(v)) return "Indiquez une adresse e-mail valide (exemple : nom@domaine.fr).";
  return "";
}

/** Valide le nombre de personnes du foyer (entier de 1 à 12). */
function validerPersonnes(valeur) {
  const texte = String(valeur ?? "").trim();
  if (texte === "") return "Indiquez le nombre de personnes.";
  const n = Number(texte);
  if (!Number.isInteger(n)) return "Le nombre de personnes doit être un entier.";
  if (n < MIN_PERSONNES) return "Le foyer doit compter au moins 1 personne.";
  if (n > MAX_PERSONNES) return "Le nombre de personnes ne peut pas dépasser 12.";
  return "";
}

/** Valide la taille de panier souhaitée (S, M ou L). */
function validerTaille(valeur) {
  const v = String(valeur ?? "");
  if (!Object.hasOwn(TAILLES, v)) return "Choisissez une taille de panier : S, M ou L.";
  return "";
}

/** Renvoie la taille de panier attendue selon le nombre de personnes. */
function tailleAttendue(personnes) {
  const n = Number(personnes);
  if (n <= 2) return "S";
  if (n <= 4) return "M";
  return "L";
}

/** Recherche une inscription existante portant le même numéro de téléphone (chiffres uniquement). */
function inscriptionParTelephone(inscriptions, telephone) {
  const cible = normaliserTelephone(telephone);
  if (cible === "") return undefined;
  return inscriptions.find(insc => normaliserTelephone(insc.telephone) === cible);
}

/**
 * Valide l'ensemble d'une inscription (règles unitaires + règles croisées).
 * Renvoie un objet { champ: message }, vide si tout est valide.
 */
function validerInscription(recu, inscriptions = []) {
  const champs = ["nom", "prenom", "telephone", "email", "personnes", "taille"];
  const d = {};
  for (const champ of champs) d[champ] = String(recu?.[champ] ?? "");

  const erreurs = {};
  const verif = (champ, message) => { if (message) erreurs[champ] = message; };

  verif("nom", validerNom(d.nom));
  verif("prenom", validerPrenom(d.prenom));
  verif("telephone", validerTelephone(d.telephone));
  verif("email", validerEmail(d.email));
  verif("personnes", validerPersonnes(d.personnes));
  verif("taille", validerTaille(d.taille));

  // Règle croisée 1 : la taille doit correspondre au nombre de personnes
  if (!erreurs.personnes && !erreurs.taille) {
    const attendue = tailleAttendue(d.personnes);
    if (d.taille !== attendue) {
      erreurs.taille = `Pour ${Number(d.personnes)} personne(s), la taille de panier doit être ${attendue}.`;
    }
  }

  // Règle croisée 2 : un même numéro de téléphone ne peut être inscrit qu'une fois
  if (!erreurs.telephone && inscriptionParTelephone(inscriptions, d.telephone)) {
    erreurs.telephone = "Ce numéro de téléphone est déjà inscrit.";
  }

  return erreurs;
}

if (typeof module !== "undefined") {
  module.exports = {
    TAILLES,
    MIN_PERSONNES,
    MAX_PERSONNES,
    validerNom,
    validerPrenom,
    normaliserTelephone,
    validerTelephone,
    validerEmail,
    validerPersonnes,
    validerTaille,
    tailleAttendue,
    inscriptionParTelephone,
    validerInscription,
  };
}
