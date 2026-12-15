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
try {
  commandes = JSON.parse(localStorage.getItem("commandes") || "[]") || [];
} catch {
  commandes = [];
}
let prochainId = commandes.reduce((max, c) => Math.max(max, c.id ?? 0), 0) + 1;
let enEdition = null;                      // id de la commande en cours de modification

// TODO B7 : enregistrer le tableau dans localStorage (JSON.stringify).
function sauvegarder() {
  localStorage.setItem("commandes", JSON.stringify(commandes));
}

// ============================ PARTIE A ======================================

// TODO A2 : lire tout le formulaire d'un coup avec FormData et renvoyer
// { famille, taille, quantite, creneau }, chaque valeur étant du texte.
// Piège (question A1) : un radio non coché est ABSENT de FormData. Remplacez l'absence par "".
function lireFormulaire() {
  const d = Object.fromEntries(new FormData(formulaire));

  return {
    famille: (d.famille ?? "").trim(),
    taille: (d.taille ?? "").trim(),
    quantite: (d.quantite ?? "").trim(),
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
  //vider le corps du tableau 
  corps.replaceChildren();
  //garder les commandes visibles : statut égal au filtre (sauf "toutes") ET nom contenant
  //le texte cherché (comparez avec cleFamille des deux côtés)
  const texteRecherche = cleFamille(recherche.value);
  const filtreActif = filtre.value;
  const commandesVisibles = commandes.filter(commande => {
    const statutCorrespond = filtreActif === "toutes" || commande.statut === filtreActif;
    const nomCorrespond = cleFamille(commande.famille).includes(texteRecherche);
    return statutCorrespond && nomCorrespond;
  });

  // trie des element 
  const tries = [...commandesVisibles].sort((a,b) => 
    cleFamille(a.famille).localeCompare(cleFamille(b.famille))
    || a.taille.localeCompare(b.taille)
    || a.creneau.localeCompare(b.creneau)
    || a.statut.localeCompare(b.statut)
  );

  //verifier s'il y a des commandes
  const aDesCommandes = tries.length > 0;

  //afficher ou cacher le message « Aucune commande »
  vide.hidden = aDesCommandes;

  //On construit chaque ligne <tr> du tableau
  for (const commande of tries) {
    const tr = document.createElement("tr");
    if (commande.statut === "retiré") {
      tr.classList.add("retire");
    }

    // Famille
    tr.appendChild(creerCellule(commande.famille));

    // Quantité
    tr.appendChild(creerCellule(`${commande.quantite} × ${commande.taille}`));

    // Créneau
    tr.appendChild(creerCellule(commande.creneau));

    // Statut
    tr.appendChild(creerCellule(commande.statut));

    // Actions
    const tdActions = document.createElement("td");
    tdActions.appendChild(creerBouton("Modifier", "modifier", commande.id));
    tdActions.appendChild(creerBouton("Retiré", "retire", commande.id));
    tdActions.appendChild(creerBouton("Supprimer", "supprimer", commande.id));
    tr.appendChild(tdActions);

    corps.appendChild(tr);
  }

  // Résumé global des commandes de la semaine
  const totaux = totauxParTaille(commandes);
  const totalPaniers = totaux.S + totaux.M + totaux.L;
  resume.textContent = `${totalPaniers} panier(s) commandé(s) · ${euros(coutTotal(commandes))} · à commander au producteur : S ${totaux.S}, M ${totaux.M}, L ${totaux.L}`;
}

// TODO B1c, B4 : le gestionnaire du formulaire. Partie A : déjà écrit jusqu'à la validation.
function envoyer(evenement) {
  evenement.preventDefault();
  const donnees = lireFormulaire();
  const erreurs = validerCommande(donnees, commandes, enEdition);
  afficherErreurs(erreurs);
  if (Object.keys(erreurs).length > 0) {
    // TODO A6 : message rouge "Corrigez les 3 champ(s) signalé(s)." (le nombre d'erreurs) puis return
    const n = Object.keys(erreurs).length;
    afficherMessage(`Corrigez les ${n} champ(s) signalé(s).`, true);
    return;
  }
  const commande = {
    famille: donnees.famille.trim(),
    taille: donnees.taille,
    quantite: Number(donnees.quantite),
    creneau: donnees.creneau,
    statut: "à retirer",
  };
  if (enEdition === null) {
    commandes = [...commandes, { id: prochainId++, ...commande }];
    afficherMessage(`Merci : la commande de la famille ${commande.famille} est enregistrée.`, false);
  } else {
    commandes = commandes.map(c => (c.id === enEdition ? { ...c, ...commande } : c));
    afficherMessage("Commande modifiée.", false);
    quitterEdition();
  }
  sauvegarder();
  formulaire.reset();
  formulaire.elements.quantite.value = 1;
  afficher();
}

// TODO B4 : remplir le formulaire avec la commande d'identifiant `id`, mémoriser enEdition = id,
// changer le texte du bouton en "Enregistrer la modification", montrer le bouton d'annulation
// (hidden = false) et donner le focus au champ famille.
function commencerEdition(id) {
  const c = commandes.find(item => item.id === id);
  if (!c) return;
  formulaire.elements.famille.value = c.famille;
  formulaire.elements.taille.value = c.taille;
  formulaire.elements.quantite.value = c.quantite;
  for (const radio of formulaire.querySelectorAll("[name=creneau]")) {
    radio.checked = radio.value === c.creneau;
  }
  enEdition = id;
  boutonEnvoyer.textContent = "Enregistrer la modification";
  boutonAnnuler.hidden = false;
  afficherErreurs({});
  formulaire.elements.famille.focus();
}
function quitterEdition() { enEdition = null; boutonEnvoyer.textContent = "Enregistrer la commande"; boutonAnnuler.hidden = true; }

// TODO B3, B5 : UN SEUL écouteur sur la liste (délégation). Retrouver le bouton cliqué avec
// closest("button[data-action]"), lire son data-id (Number), puis selon data-action :
//   "supprimer" -> retirer la commande avec filter (et quitter l'édition si c'était elle) ;
//   "retire"    -> passer le statut à "retiré" avec map, sans muter l'objet d'origine ;
//   "modifier"  -> commencerEdition(id) puis return ;
// et enfin sauvegarder() puis afficher().
function actionListe(evenement) {
  const bouton = evenement.target.closest("button[data-action]");
  if (!bouton) return;
  const id = Number(bouton.dataset.id);
  const action = bouton.dataset.action;

  if (action === "modifier") {
    commencerEdition(id);
    return;
  }
  if (action === "supprimer") {
    commandes = commandes.filter(c => c.id !== id);
    if (enEdition === id) {
      quitterEdition();
      formulaire.reset();
      formulaire.elements.quantite.value = 1;
      afficherErreurs({});
    }
  } else if (action === "retire") {
    commandes = commandes.map(c => (c.id === id ? { ...c, statut: "retiré" } : c));
  }
  sauvegarder();
  afficher();
}

// --- Branchements (fournis) -----------------------------------------------
formulaire.addEventListener("submit", envoyer);
boutonAnnuler.addEventListener("click", () => { quitterEdition(); formulaire.reset(); formulaire.elements.quantite.value = 1; afficherErreurs({}); });
corps.addEventListener("click", actionListe);
filtre.addEventListener("change", afficher);
recherche.addEventListener("input", afficher);
afficher();
