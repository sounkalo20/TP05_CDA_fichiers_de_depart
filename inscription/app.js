// Les Paniers Solidaires du Val · inscription · interface et état en mémoire

const formulaire = document.querySelector("#form-inscription");
const message = document.querySelector("#message");
const corps = document.querySelector("#liste-inscriptions");
const resume = document.querySelector("#resume");
const vide = document.querySelector("#vide");
const CHAMPS = ["nom", "prenom", "telephone", "email", "personnes", "taille"];

let inscriptions = [];
let prochainId = 1;

/** Lit les 6 champs du formulaire sous forme de texte. */
function lireFormulaire() {
  const d = Object.fromEntries(new FormData(formulaire));
  return {
    nom: String(d.nom ?? ""),
    prenom: String(d.prenom ?? ""),
    telephone: String(d.telephone ?? ""),
    email: String(d.email ?? ""),
    personnes: String(d.personnes ?? ""),
    taille: String(d.taille ?? ""),
  };
}

/** Affiche les erreurs de façon accessible (texte, aria-invalid et focus sur la première). */
function afficherErreurs(erreurs) {
  let premierChamp = null;
  for (const champ of CHAMPS) {
    const msg = erreurs[champ] ?? "";
    const zone = document.querySelector("#erreur-" + champ);
    if (zone) zone.textContent = msg;

    const element = formulaire.elements[champ];
    if (element) {
      element.setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg && !premierChamp) premierChamp = element;
    }
  }
  if (premierChamp) premierChamp.focus();
}

function afficherMessage(texte, estErreur) {
  message.textContent = texte;
  message.classList.toggle("erreur", estErreur === true);
}

function creerCellule(texte) {
  const td = document.createElement("td");
  td.textContent = texte;
  return td;
}

/** Redessine la liste des inscriptions en mémoire. */
function afficher() {
  corps.replaceChildren();
  vide.hidden = inscriptions.length > 0;

  for (const insc of inscriptions) {
    const tr = document.createElement("tr");
    tr.appendChild(creerCellule(`${insc.prenom} ${insc.nom}`));
    tr.appendChild(creerCellule(insc.telephone));
    tr.appendChild(creerCellule(insc.email || "—"));
    tr.appendChild(creerCellule(`${insc.personnes} pers. · ${insc.taille}`));
    corps.appendChild(tr);
  }

  resume.textContent = `${inscriptions.length} foyer(s) inscrit(s)`;
}

/** Gère la soumission du formulaire d'inscription. */
function envoyer(evenement) {
  evenement.preventDefault();
  const donnees = lireFormulaire();
  const erreurs = validerInscription(donnees, inscriptions);
  afficherErreurs(erreurs);

  const nbErreurs = Object.keys(erreurs).length;
  if (nbErreurs > 0) {
    afficherMessage(`Corrigez les ${nbErreurs} champ(s) signalé(s).`, true);
    return;
  }

  const nouvelle = {
    id: prochainId++,
    nom: donnees.nom.trim(),
    prenom: donnees.prenom.trim(),
    telephone: donnees.telephone.trim(),
    email: donnees.email.trim(),
    personnes: Number(donnees.personnes.trim()),
    taille: donnees.taille,
  };
  inscriptions = [...inscriptions, nouvelle];
  afficherMessage(`Merci : l'inscription de ${nouvelle.prenom} ${nouvelle.nom} est enregistrée.`, false);
  formulaire.reset();
  formulaire.elements.personnes.value = "1";
  afficher();
}

formulaire.addEventListener("submit", envoyer);
afficher();
