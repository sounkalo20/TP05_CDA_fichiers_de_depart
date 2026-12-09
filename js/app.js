// Les Paniers Solidaires du Val · v0.2 · commande, validation et données en mémoire

// --- Éléments de la page (fournis) ---------------------------------------
const formulaire = document.querySelector("#form-commande");
const message = document.querySelector("#message");
const corps = document.querySelector("#liste-commandes");
const resume = document.querySelector("#resume");
const vide = document.querySelector("#vide");
const filtre = document.querySelector("#filtre");
const recherche = document.querySelector("#recherche");
const boutonEnvoyer = document.querySelector("#bouton-envoyer");
const boutonAnnuler = document.querySelector("#bouton-annuler");
const CHAMPS = ["famille", "taille", "quantite", "creneau"];
const euros = centimes => (centimes / 100).toFixed(2).replace(".", ",") + " €";

// --- L'état : un tableau d'objets (fourni) --------------------------------
// TODO B7 : au chargement, relire les commandes dans localStorage (clé "commandes"),
// avec [] si rien n'est enregistré, et calculer prochainId (le plus grand id + 1).
let commandes = [];
let prochainId = 1;
let enEdition = null;                      // id de la commande en cours de modification

// TODO B7 : enregistrer le tableau dans localStorage (JSON.stringify).
function sauvegarder() { }

// ============================ PARTIE A ======================================

// TODO A2 : lire tout le formulaire d'un coup avec FormData et renvoyer
// { famille, taille, quantite, creneau }, chaque valeur étant du texte.
// Piège (question A1) : un radio non coché est ABSENT de FormData. Remplacez l'absence par "".
function lireFormulaire() {
  const d = Object.fromEntries(new FormData(formulaire));

  return {
    famille: (d.famille ?? "").trim(),
    taille: (d.taille ?? "").trim(),
    quantite: parseInt(d.quantite ?? 1),
    creneau: (d.creneau ?? "").trim(),
  };
}

// TODO A5 : pour chaque nom de CHAMPS :
//   - écrire le message (ou "") dans la zone #erreur-<nom> avec textContent ;
//   - poser aria-invalid="true" ou "false" sur le champ (formulaire.elements[nom]),
//     SAUF pour "creneau" : un groupe de radios n'a pas de tagName, il n'a pas d'aria-invalid ;
// puis donner le focus au premier champ en erreur (pour un groupe de radios : son premier bouton).
function afficherErreurs(erreurs) {
  let premierChampEnErreur = null;

  for (const nomChamp of CHAMPS) {
    const aErreur = Boolean(erreurs[nomChamp]);
    const msg = document.querySelector("#erreur-" + nomChamp);
    if (msg) {
      msg.textContent = erreurs[nomChamp] ?? "";
    }

    const element = formulaire.elements[nomChamp];

    // Pas d'aria-invalid sur le groupe de radios "creneau"
    if (nomChamp !== "creneau" && element) {
      element.setAttribute("aria-invalid", aErreur ? "true" : "false");
    }

    // On mémorise uniquement le premier champ en erreur
    if (aErreur && premierChampEnErreur === null && element) {
      premierChampEnErreur = element instanceof RadioNodeList ? element[0] : element;
    }
  }

  if (premierChampEnErreur) {
    premierChampEnErreur.focus();
  }
}

function afficherMessage(texte, estErreur) {
  message.textContent = texte;
  message.classList.toggle("erreur", estErreur === true);
}

// ============================ PARTIE B ======================================

function creerCellule(texte) { const td = document.createElement("td"); td.textContent = texte; return td; }
function creerBouton(texte, action, id) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = texte; b.dataset.action = action; b.dataset.id = id;
  return b;
}

// TODO B1b + B6 : redessiner la liste depuis le tableau `commandes`.
//  1. vider le corps du tableau (replaceChildren) ;
//  2. garder les commandes visibles : statut égal au filtre (sauf "toutes") ET nom contenant
//     le texte cherché (comparez avec cleFamille des deux côtés) ;
//  3. pour chacune, créer une ligne <tr> avec creerCellule : famille, "2 × M", créneau, statut,
//     puis une cellule d'actions avec trois boutons (creerBouton) : "Modifier", "Retiré", "Supprimer"
//     (actions "modifier", "retire", "supprimer") ; la classe "retire" sur la ligne si statut "retiré" ;
//  4. afficher ou cacher le message « Aucune commande » (vide.hidden) ;
//  5. écrire le résumé avec textContent, par exemple :
//     "3 panier(s) commandé(s) · 22,00 € · à commander au producteur : S 1, M 0, L 2"
//     (utilisez totauxParTaille, coutTotal et euros).
// Tout texte venant d'une saisie passe par textContent, jamais par innerHTML.
function afficher() {
}

// TODO B1c, B4 : le gestionnaire du formulaire. Partie A : déjà écrit jusqu'à la validation.
function envoyer(evenement) {
  evenement.preventDefault();
  console.log(Object.fromEntries(new FormData(formulaire)))
  const donnees = lireFormulaire();
  const erreurs = validerCommande(donnees, commandes, enEdition);
  afficherErreurs(erreurs);
  if (Object.keys(erreurs).length > 0) {
    // TODO A6 : message rouge "Corrigez les 3 champ(s) signalé(s)." (le nombre d'erreurs) puis return
    const n = Object.keys(erreurs).length;
    afficherMessage(`Corrigez les ${n} champ(s) signalé(s).`, true);
    return;
  }
  // La commande est correcte. TODO B1c : créer l'objet { famille (sans espaces), taille, quantite (nombre),
  // creneau, statut: "à retirer" }.
  // - si enEdition vaut null : l'ajouter avec un id (prochainId++), message
  //   "Merci : la commande de la famille Diop est enregistrée." ;
  // - sinon (B4) : remplacer la commande d'identifiant enEdition SANS modifier l'objet d'origine
  //   (map et { ...c, ...commande }), message "Commande modifiée.", puis quitterEdition().
  // Dans les deux cas : sauvegarder(), vider le formulaire (reset, puis quantité remise à 1) et redessiner.
}

// TODO B4 : remplir le formulaire avec la commande d'identifiant `id`, mémoriser enEdition = id,
// changer le texte du bouton en "Enregistrer la modification", montrer le bouton d'annulation
// (hidden = false) et donner le focus au champ famille.
function commencerEdition(id) {
}
function quitterEdition() { enEdition = null; boutonEnvoyer.textContent = "Enregistrer la commande"; boutonAnnuler.hidden = true; }

// TODO B3, B5 : UN SEUL écouteur sur la liste (délégation). Retrouver le bouton cliqué avec
// closest("button[data-action]"), lire son data-id (Number), puis selon data-action :
//   "supprimer" -> retirer la commande avec filter (et quitter l'édition si c'était elle) ;
//   "retire"    -> passer le statut à "retiré" avec map, sans muter l'objet d'origine ;
//   "modifier"  -> commencerEdition(id) puis return ;
// et enfin sauvegarder() puis afficher().
function actionListe(evenement) {
}

// --- Branchements (fournis) -----------------------------------------------
formulaire.addEventListener("submit", envoyer);
boutonAnnuler.addEventListener("click", () => { quitterEdition(); formulaire.reset(); formulaire.elements.quantite.value = 1; afficherErreurs({}); });
corps.addEventListener("click", actionListe);
filtre.addEventListener("change", afficher);
recherche.addEventListener("input", afficher);
afficher();
