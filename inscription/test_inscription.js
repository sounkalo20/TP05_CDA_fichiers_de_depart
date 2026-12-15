// Tests automatiques de la partie C · Inscription des foyers
// Lancer : node inscription/test_inscription.js

const { JSDOM } = require("jsdom");
const fs = require("fs");
const path = require("path");
const V = require("./validation.js");

const dir = __dirname;
let ok = 0;
let ko = 0;

function t(nom, condition) {
  if (condition) {
    ok++;
  } else {
    ko++;
    console.log("ECHEC", nom);
  }
}

function essai(nom, fn) {
  try {
    fn();
  } catch (e) {
    ko++;
    console.log("ECHEC", nom, "(erreur :", e.message + ")");
  }
}

function chargerPage() {
  const html = fs.readFileSync(path.join(dir, "index.html"), "utf8").replace(/<script[^>]*><\/script>/g, "");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "http://localhost/" });
  const w = dom.window;
  w.eval(
    fs.readFileSync(path.join(dir, "validation.js"), "utf8") +
      "\n" +
      fs.readFileSync(path.join(dir, "app.js"), "utf8")
  );
  return w;
}

const baseValide = {
  nom: "Diop",
  prenom: "Awa",
  telephone: "06 12 34 56 78",
  email: "",
  personnes: "1",
  taille: "S",
};

// 1. Nom et prénom
essai("nom et prénom", () => {
  t("nom vide refusé", V.validerNom("   ") === "Indiquez le nom.");
  t("nom 1 lettre refusé", V.validerNom("D") === "Le nom doit contenir au moins 2 lettres.");
  t("nom avec chiffres refusé", V.validerNom("Diop2") !== "");
  t("nom composé accentué accepté", V.validerNom("Le Gall-Traoré") === "");
  t("prénom vide refusé", V.validerPrenom("") === "Indiquez le prénom.");
  t("prénom avec apostrophe accepté", V.validerPrenom("N'Guessan") === "");
});

// 2. Téléphone
essai("téléphone", () => {
  t("téléphone vide refusé", V.validerTelephone("  ") === "Indiquez le numéro de téléphone.");
  t("téléphone avec espaces accepté", V.validerTelephone("06 12 34 56 78") === "");
  t("téléphone avec points accepté", V.validerTelephone("06.12.34.56.78") === "");
  t("téléphone trop court refusé", V.validerTelephone("06 12 34") === "Le numéro de téléphone doit contenir exactement 10 chiffres.");
  t("téléphone avec lettres refusé", V.validerTelephone("06 ab 34 56 78") !== "");
  t("téléphone ne commençant pas par 0 refusé", V.validerTelephone("1612345678") !== "");
});

// 3. E-mail (facultatif)
essai("e-mail facultatif", () => {
  t("e-mail vide accepté", V.validerEmail("") === "");
  t("e-mail espaces seuls accepté", V.validerEmail("   ") === "");
  t("e-mail valide accepté", V.validerEmail("awa.diop@exemple.fr") === "");
  t("e-mail sans domaine complet refusé", V.validerEmail("awa@exemple") !== "");
  t("e-mail sans arobase refusé", V.validerEmail("awa.exemple.fr") !== "");
});

// 4. Nombre de personnes (limites 1 et 12)
essai("nombre de personnes", () => {
  t("personnes vide refusé", V.validerPersonnes(" ") === "Indiquez le nombre de personnes.");
  t("1 personne acceptée (borne basse)", V.validerPersonnes("1") === "");
  t("12 personnes acceptées (borne haute)", V.validerPersonnes("12") === "");
  t("0 personne refusée", V.validerPersonnes("0") === "Le foyer doit compter au moins 1 personne.");
  t("13 personnes refusées", V.validerPersonnes("13") === "Le nombre de personnes ne peut pas dépasser 12.");
  t("nombre décimal refusé", V.validerPersonnes("2.5") === "Le nombre de personnes doit être un entier.");
});

// 5. Taille et règles croisées (personnes/taille + doublon téléphone)
essai("règles croisées", () => {
  t("taille inconnue refusée", V.validerTaille("XL") !== "");
  t("taille toString refusée", V.validerTaille("toString") !== "");
  t("1 personne avec S valide", Object.keys(V.validerInscription({ ...baseValide, personnes: "1", taille: "S" }, [])).length === 0);
  t("2 personnes avec S valide", Object.keys(V.validerInscription({ ...baseValide, personnes: "2", taille: "S" }, [])).length === 0);
  t("1 personne avec M refusée", V.validerInscription({ ...baseValide, personnes: "1", taille: "M" }, []).taille === "Pour 1 personne(s), la taille de panier doit être S.");
  t("3 personnes avec M valide", Object.keys(V.validerInscription({ ...baseValide, personnes: "3", taille: "M" }, [])).length === 0);
  t("4 personnes avec L refusée", V.validerInscription({ ...baseValide, personnes: "4", taille: "L" }, []).taille === "Pour 4 personne(s), la taille de panier doit être M.");
  t("5 personnes avec L valide", Object.keys(V.validerInscription({ ...baseValide, personnes: "5", taille: "L" }, [])).length === 0);
  t("12 personnes avec L valide", Object.keys(V.validerInscription({ ...baseValide, personnes: "12", taille: "L" }, [])).length === 0);
  t("12 personnes avec S refusée", V.validerInscription({ ...baseValide, personnes: "12", taille: "S" }, []).taille === "Pour 12 personne(s), la taille de panier doit être L.");

  const existants = [{ id: 1, nom: "Diop", prenom: "Awa", telephone: "06 12 34 56 78", email: "", personnes: 1, taille: "S" }];
  t(
    "doublon téléphone format différent (sans espaces) refusé",
    V.validerInscription({ ...baseValide, nom: "Traoré", telephone: "0612345678" }, existants).telephone === "Ce numéro de téléphone est déjà inscrit."
  );
  t(
    "doublon téléphone format différent (avec points) refusé",
    V.validerInscription({ ...baseValide, nom: "Traoré", telephone: "06.12.34.56.78" }, existants).telephone === "Ce numéro de téléphone est déjà inscrit."
  );

  // Vérification de non-mutation
  const recuAvant = JSON.stringify(baseValide);
  const listeAvant = JSON.stringify(existants);
  V.validerInscription(baseValide, existants);
  t("pas de mutation des entrées", JSON.stringify(baseValide) === recuAvant && JSON.stringify(existants) === listeAvant);
});

// 6. Intégration page DOM (accessibilité, erreurs, mémoire, XSS)
essai("page inscription DOM", () => {
  const w = chargerPage();
  const d = w.document;
  const f = d.querySelector("#form-inscription");
  const soumettre = () => f.dispatchEvent(new w.Event("submit", { cancelable: true }));
  const remplir = (donnees) => {
    for (const [k, v] of Object.entries(donnees)) f.elements[k].value = v;
  };

  soumettre();
  t("erreurs affichées sur soumission vide", d.querySelector("#erreur-nom").textContent === "Indiquez le nom.");
  t("aria-invalid posé sur nom", f.elements.nom.getAttribute("aria-invalid") === "true");
  t("focus donné au premier champ en erreur", d.activeElement === f.elements.nom);
  t("message global rouge", d.querySelector("#message").classList.contains("erreur"));

  remplir({ nom: "Diop", prenom: "Awa", telephone: "06 12 34 56 78", email: "", personnes: "12", taille: "L" });
  soumettre();
  t("inscription valide ajoutée à la liste", d.querySelectorAll("#liste-inscriptions tr").length === 1);
  t("aria-invalid remis à false", f.elements.nom.getAttribute("aria-invalid") === "false");
  t("message de confirmation affiché", d.querySelector("#message").textContent.includes("Awa Diop") && !d.querySelector("#message").classList.contains("erreur"));

  remplir({ nom: "Sow", prenom: "Moussa", telephone: "0612345678", email: "moussa@exemple.fr", personnes: "3", taille: "M" });
  soumettre();
  t("doublon téléphone refusé dans la page", d.querySelectorAll("#liste-inscriptions tr").length === 1 && d.querySelector("#erreur-telephone").textContent.includes("déjà inscrit"));
  t("focus donné sur téléphone en erreur", d.activeElement === f.elements.telephone);
});

console.log(`Partie C : OK ${ok}  KO ${ko}`);
process.exit(ko ? 1 : 0);
