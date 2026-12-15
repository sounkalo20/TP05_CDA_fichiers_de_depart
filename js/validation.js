// Les Paniers Solidaires du Val · commande v0.2 · règles de validation
// Fonctions pures : elles ne touchent ni la page ni le réseau.
// Le même fichier sert dans le navigateur et sur le serveur.

// Coût d'un panier pour l'association, en centimes (pas de décimales)
const TAILLES = {
  S: { libelle: "S", cout: 600 },
  M: { libelle: "M", cout: 800 },
  L: { libelle: "L", cout: 1000 }
};
const STOCK = { S: 40, M: 50, L: 30 };          // paniers que le producteur peut livrer cette semaine
const MAX_PAR_FAMILLE = 2;
const CRENEAUX = ["17h-18h", "18h-19h"];
const RE_NOM = /^[\p{L}][\p{L}' -]*$/u;          // lettres (accents compris), espaces, tirets, apostrophes

// ============================ PARTIE A ======================================

// Modèle complet : lisez-le, il sert d'exemple pour les trois fonctions suivantes.
function validerFamille(v) {
  v = v.trim();
  if (v === "") return "Indiquez le nom de la famille.";
  if (v.length < 2) return "Le nom de la famille doit contenir au moins 2 lettres.";
  if (!RE_NOM.test(v)) return "Le nom ne doit contenir que des lettres, espaces, tirets et apostrophes.";
  return "";
}

// TODO A3 : la taille doit être une clé de TAILLES (S, M ou L).
// Message : "Choisissez une taille de panier : S, M ou L."
// Piège : "toString" est une propriété de tout objet. Utilisez Object.hasOwn(TAILLES, v).
function validerTaille(v) {
  if (!Object.hasOwn(TAILLES, v)) {
    return "Choisissez une taille de panier : S, M ou L.";
  }
  return "";
}

// TODO A3 : le nombre de paniers est un entier de 1 à MAX_PAR_FAMILLE.
// Messages, dans cet ordre :
//   vide (espaces compris)  -> "Indiquez le nombre de paniers."
//   pas un entier           -> "Le nombre de paniers doit être un entier."
//   moins de 1              -> "Commandez au moins 1 panier."
//   plus de MAX_PAR_FAMILLE -> "Une famille ne peut pas commander plus de 2 paniers."
// Indice : String(v).trim(), Number(v), Number.isInteger(n).
function validerQuantite(v) {
  const qte = Number(v);
  if (String(v).trim() === "") return "Indiquez le nombre de paniers.";
  if (!Number.isInteger(qte)) return "Le nombre de paniers doit être un entier.";
  if (qte < 1) return "Commandez au moins 1 panier.";
  if (qte > MAX_PAR_FAMILLE) return "Une famille ne peut pas commander plus de 2 paniers.";
  return "";
}

// TODO A3 : le créneau doit être dans CRENEAUX. Message : "Choisissez un créneau de retrait."
function validerCreneau(v) {

  if (!CRENEAUX.includes(v)) {
    return "Choisissez un créneau de retrait.";
  }

  return ""
}



// ============================ PARTIE B ======================================

// Une clé de comparaison : sans espaces autour, sans majuscules, sans accents.
// Ainsi « Traoré » et « traore » désignent la même famille. (fournie)
function cleFamille(nom) {
  return nom.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

// TODO B2 : renvoie la commande déjà enregistrée pour cette famille (ou undefined).
// On compare avec cleFamille, et on ignore la commande dont l'id vaut `sauf` (celle qu'on modifie).
// Indice : commandes.find(...)
function commandeDeLaFamille(commandes, famille, sauf = null) {
  const cle = cleFamille(famille);
  return commandes.find(c => c.id !== sauf && cleFamille(c.famille) === cle);
}

// TODO B2 : nombre de paniers de cette taille encore disponibles = STOCK[taille] moins
// la somme des quantités déjà commandées pour cette taille (sans compter la commande `sauf`).
// Indice : filter puis reduce.
function stockRestant(commandes, taille, sauf = null) {
  const dejaCommandes = commandes
    .filter(c => c.id !== sauf && c.taille === taille)
    .reduce((total, c) => total + c.quantite, 0);
  return (STOCK[taille] ?? 0) - dejaCommandes;
}

// TODO B1a : ce que le trésorier envoie au producteur le lundi : le nombre de paniers par taille.
// Résultat attendu pour une liste vide : { S: 0, M: 0, L: 0 }
function totauxParTaille(commandes) {
  const totaux = { S: 0, M: 0, L: 0 };
  for (const commande of commandes) {
    totaux[commande.taille] += commande.quantite;
  }
  return totaux;
}

// TODO B1a : ce que les paniers coûtent à l'association, en centimes
// (somme de TAILLES[taille].cout x quantité). Indice : reduce.
function coutTotal(commandes) {
  return commandes.reduce((total, commande) => total + TAILLES[commande.taille].cout * commande.quantite, 0);
}

// Valide toute la commande : renvoie un objet { champ: message }, vide si tout va bien
function validerCommande(recu, commandes = [], sauf = null) {
  // Le serveur ne maîtrise pas ce qu'il reçoit : on force chaque champ en texte
  const d = {};
  for (const champ of ["famille", "taille", "quantite", "creneau"]) d[champ] = String(recu?.[champ] ?? "");
  const erreurs = {};
  const verif = (champ, message) => { if (message) erreurs[champ] = message; };

  const c = {
    famille: validerFamille(d.famille),
    taille: validerTaille(d.taille),
    quantite: validerQuantite(d.quantite),
    creneau: validerCreneau(d.creneau),
  };

  // TODO A4 : une ligne verif(...) par champ, avec les quatre fonctions de la partie A.

  verif("famille", c.famille);
  verif("taille", c.taille);
  verif("quantite", c.quantite);
  verif("creneau", c.creneau);

  // TODO B2 : deux règles qui dépendent des commandes déjà enregistrées.
  // 1. Une famille ne commande qu'une fois par semaine. Si la famille a déjà une commande :
  //    erreurs.famille = "La famille Diop a déjà une commande cette semaine."  (le nom saisi, sans espaces autour)
  // 2. Le stock : on ne teste que si la taille et la quantité sont valides. Si la quantité dépasse le reste :
  //    reste <= 0 -> erreurs.taille = "Plus de paniers de taille M cette semaine."
  //    sinon      -> erreurs.taille = "Il ne reste que 1 panier(s) de taille M."
  if (!erreurs.famille && commandeDeLaFamille(commandes, d.famille, sauf)) {
    erreurs.famille = `La famille ${d.famille.trim()} a déjà une commande cette semaine.`;
  }

  if (!erreurs.taille && !erreurs.quantite) {
    const reste = stockRestant(commandes, d.taille, sauf);
    if (Number(d.quantite) > reste) {
      erreurs.taille = reste <= 0
        ? `Plus de paniers de taille ${d.taille} cette semaine.`
        : `Il ne reste que ${reste} panier(s) de taille ${d.taille}.`;
    }
  }

  return erreurs;
}

if (typeof module !== "undefined") {
  module.exports = { TAILLES, STOCK, MAX_PAR_FAMILLE, CRENEAUX, validerFamille, validerTaille, validerQuantite, validerCreneau, cleFamille, commandeDeLaFamille, stockRestant, totauxParTaille, coutTotal, validerCommande };
}
