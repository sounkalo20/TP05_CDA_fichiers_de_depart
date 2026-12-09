// Tests automatiques du TP 05 · Les Paniers Solidaires du Val
// Lancer : node test_tp05.js          (tout)
//          node test_tp05.js A         (partie A seulement)
//          node test_tp05.js B         (partie B seulement)
// Une fois jsdom installé : npm install jsdom
const { JSDOM } = require("jsdom");
const fs = require("fs");
const dir = __dirname;
const V = require("./js/validation.js");
const partie = (process.argv[2] || "tout").toUpperCase();

let ok = 0, ko = 0;
function t(nom, condition) { if (condition) ok++; else { ko++; console.log("ECHEC", nom); } }
function essai(nom, f) { try { f(); } catch (e) { ko++; console.log("ECHEC", nom, "(erreur :", e.message + ")"); } }

function charger() {
  const html = fs.readFileSync(dir + "/index.html", "utf8").replace(/<script[^>]*><\/script>/g, "");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "http://localhost/" });
  const w = dom.window;
  w.eval(fs.readFileSync(dir + "/js/validation.js", "utf8") + "\n" + fs.readFileSync(dir + "/js/app.js", "utf8"));
  return w;
}

// ---------------------------------------------------------------- Partie A
function testsA() {
  essai("famille", () => {
    t("famille vide", V.validerFamille("   ") === "Indiquez le nom de la famille.");
    t("famille 1 lettre", V.validerFamille("D") === "Le nom de la famille doit contenir au moins 2 lettres.");
    t("famille chiffres", V.validerFamille("Diop3") === "Le nom ne doit contenir que des lettres, espaces, tirets et apostrophes.");
    t("famille balise", V.validerFamille("<b>Diop</b>") !== "");
    t("famille valide", V.validerFamille("Traoré") === "" && V.validerFamille("  Le Gall-Martin ") === "" && V.validerFamille("N'Diaye") === "");
  });
  essai("taille", () => {
    t("taille vide", V.validerTaille("") === "Choisissez une taille de panier : S, M ou L.");
    t("taille XL", V.validerTaille("XL") !== "");
    t("taille valide", V.validerTaille("S") === "" && V.validerTaille("M") === "" && V.validerTaille("L") === "");
    t("taille toString", V.validerTaille("toString") !== "");
  });
  essai("quantite", () => {
    t("quantite vide", V.validerQuantite("  ") === "Indiquez le nombre de paniers.");
    t("quantite 1.5", V.validerQuantite("1.5") === "Le nombre de paniers doit être un entier.");
    t("quantite abc", V.validerQuantite("abc") === "Le nombre de paniers doit être un entier.");
    t("quantite 0", V.validerQuantite("0") === "Commandez au moins 1 panier.");
    t("quantite 3", V.validerQuantite("3") === "Une famille ne peut pas commander plus de 2 paniers.");
    t("quantite valide", V.validerQuantite("1") === "" && V.validerQuantite("2") === "" && V.validerQuantite(2) === "");
  });
  essai("creneau", () => {
    t("creneau vide", V.validerCreneau("") === "Choisissez un créneau de retrait.");
    t("creneau inconnu", V.validerCreneau("19h-20h") !== "");
    t("creneau valide", V.validerCreneau("17h-18h") === "" && V.validerCreneau("18h-19h") === "");
  });
  essai("validerCommande A", () => {
    const vide = V.validerCommande({}, []);
    t("objet vide : 4 erreurs", Object.keys(vide).length === 4);
    const bonne = { famille: "Diop", taille: "M", quantite: "1", creneau: "17h-18h" };
    t("commande correcte", Object.keys(V.validerCommande(bonne, [])).length === 0);
    t("null toléré", Object.keys(V.validerCommande(null, [])).length === 4);
    t("nombre accepté", Object.keys(V.validerCommande({ ...bonne, quantite: 2 }, [])).length === 0);
  });
  essai("page A", () => {
    const w = charger(); const d = w.document, f = d.querySelector("#form-commande");
    const envoyer = () => f.dispatchEvent(new w.Event("submit", { cancelable: true }));
    t("lireFormulaire sans radio", w.eval("lireFormulaire().creneau") === "");
    envoyer();
    t("message 3 champs", d.querySelector("#message").textContent.includes("Corrigez les 3"));
    t("erreur famille affichée", d.querySelector("#erreur-famille").textContent === "Indiquez le nom de la famille.");
    t("aria-invalid vrai", f.elements.famille.getAttribute("aria-invalid") === "true");
    t("focus sur famille", d.activeElement === f.elements.famille);
    t("message en rouge", d.querySelector("#message").classList.contains("erreur"));
    f.elements.famille.value = "Diop"; f.elements.taille.value = "M"; f.elements.quantite.value = "1";
    envoyer();
    t("une seule erreur : creneau", d.querySelector("#erreur-creneau").textContent !== "" && d.querySelector("#erreur-famille").textContent === "");
    t("aria-invalid remis à faux", f.elements.famille.getAttribute("aria-invalid") === "false");
  });
}

// ---------------------------------------------------------------- Partie B
function testsB() {
  const c = (id, famille, taille, quantite) => ({ id, famille, taille, quantite, creneau: "17h-18h", statut: "à retirer" });
  essai("règles croisées", () => {
    const base = { famille: "Diop", taille: "M", quantite: "1", creneau: "17h-18h" };
    t("doublon famille", V.validerCommande(base, [c(1, "Diop", "S", 1)]).famille === "La famille Diop a déjà une commande cette semaine.");
    t("doublon sans accent ni casse", V.validerCommande({ ...base, famille: "TRAORE" }, [c(1, "Traoré", "L", 1)]).famille !== undefined);
    t("modification de soi-même permise", Object.keys(V.validerCommande(base, [c(1, "Diop", "M", 1)], 1)).length === 0);
    t("stock restant", V.validerCommande({ ...base, famille: "Sow", quantite: "2" }, [c(1, "A", "M", 49)]).taille === "Il ne reste que 1 panier(s) de taille M.");
    t("stock épuisé", V.validerCommande({ ...base, famille: "Sow" }, [c(1, "A", "L", 30), c(2, "B", "M", 50)]).taille === "Plus de paniers de taille M cette semaine.");
    t("stock S correct", V.stockRestant([c(1, "A", "S", 2), c(2, "B", "S", 1), c(3, "C", "M", 2)], "S") === 37);
    t("stock hors soi", V.stockRestant([c(1, "A", "S", 2)], "S", 1) === 40);
  });
  essai("calculs", () => {
    const l = [c(1, "A", "S", 2), c(2, "B", "M", 1), c(3, "C", "S", 1), c(4, "D", "L", 2)];
    const tot = V.totauxParTaille(l);
    t("totaux par taille", tot.S === 3 && tot.M === 1 && tot.L === 2);
    t("coût total", V.coutTotal(l) === 3 * 600 + 800 + 2 * 1000);
    t("liste vide", V.coutTotal([]) === 0 && V.totauxParTaille([]).S === 0);
    const avant = JSON.stringify(l); V.totauxParTaille(l); V.coutTotal(l);
    t("pas de mutation", JSON.stringify(l) === avant);
  });
  essai("page B", () => {
    const w = charger(); const d = w.document, f = d.querySelector("#form-commande");
    const set = (n, v) => { if (n === "creneau") { [...f.querySelectorAll("[name=creneau]")].forEach(r => r.checked = r.value === v); } else f.elements[n].value = v; };
    const envoyer = () => f.dispatchEvent(new w.Event("submit", { cancelable: true }));
    const lignes = () => d.querySelectorAll("#liste-commandes tr").length;
    const remplir = (fam, ta, q, cr) => { set("famille", fam); set("taille", ta); set("quantite", q); set("creneau", cr); };
    t("vide au départ", lignes() === 0 && !d.querySelector("#vide").hidden);
    remplir("Diop", "M", "1", "17h-18h"); envoyer();
    t("ajout", lignes() === 1);
    t("message de succès", d.querySelector("#message").textContent.includes("Diop") && !d.querySelector("#message").classList.contains("erreur"));
    t("formulaire vidé", f.elements.famille.value === "");
    t("résumé", d.querySelector("#resume").textContent.startsWith("1 panier(s) commandé(s) · 8,00 €") && d.querySelector("#resume").textContent.includes("M 1"));
    remplir("diop", "S", "1", "18h-19h"); envoyer();
    t("doublon refusé", lignes() === 1 && d.querySelector("#erreur-famille").textContent.includes("déjà une commande"));
    remplir("Traoré", "L", "2", "18h-19h"); envoyer();
    t("deuxième famille", lignes() === 2);
    t("résumé à jour", d.querySelector("#resume").textContent.includes("3 panier(s)") && d.querySelector("#resume").textContent.includes("L 2"));
    d.querySelector("button[data-action=modifier]").click();
    t("modification : champs remplis", f.elements.famille.value === "Diop" && f.elements.taille.value === "M");
    t("modification : bouton changé", d.querySelector("#bouton-envoyer").textContent.includes("Enregistrer la modification") && !d.querySelector("#bouton-annuler").hidden);
    set("quantite", "2"); envoyer();
    t("modification enregistrée", d.querySelector("#liste-commandes").textContent.includes("2 × M") && lignes() === 2);
    t("modification : retour à l'ajout", d.querySelector("#bouton-envoyer").textContent.includes("Enregistrer la commande"));
    d.querySelector("button[data-action=retire]").click();
    t("statut retiré", d.querySelector("#liste-commandes tr").className === "retire");
    d.querySelector("#filtre").value = "à retirer"; d.querySelector("#filtre").dispatchEvent(new w.Event("change"));
    t("filtre à retirer", lignes() === 1);
    d.querySelector("#filtre").value = "retiré"; d.querySelector("#filtre").dispatchEvent(new w.Event("change"));
    t("filtre retirées", lignes() === 1);
    d.querySelector("#filtre").value = "toutes"; d.querySelector("#filtre").dispatchEvent(new w.Event("change"));
    d.querySelector("#recherche").value = "TRAORE"; d.querySelector("#recherche").dispatchEvent(new w.Event("input"));
    t("recherche sans accent ni casse", lignes() === 1);
    d.querySelector("#recherche").value = "zz"; d.querySelector("#recherche").dispatchEvent(new w.Event("input"));
    t("recherche sans résultat", lignes() === 0 && !d.querySelector("#vide").hidden);
    d.querySelector("#recherche").value = ""; d.querySelector("#recherche").dispatchEvent(new w.Event("input"));
    t("sauvegarde", JSON.parse(w.localStorage.getItem("commandes")).length === 2);
    const w2 = (() => { const dom = new JSDOM(fs.readFileSync(dir + "/index.html", "utf8").replace(/<script[^>]*><\/script>/g, ""), { runScripts: "outside-only", url: "http://localhost/" });
      dom.window.localStorage.setItem("commandes", w.localStorage.getItem("commandes"));
      dom.window.eval(fs.readFileSync(dir + "/js/validation.js", "utf8") + "\n" + fs.readFileSync(dir + "/js/app.js", "utf8")); return dom.window; })();
    t("rechargement : liste retrouvée", w2.document.querySelectorAll("#liste-commandes tr").length === 2);
    d.querySelector("button[data-action=supprimer]").click();
    t("suppression", lignes() === 1);
    t("suppression sauvegardée", JSON.parse(w.localStorage.getItem("commandes")).length === 1);
    remplir("Kaya", "S", "1", "17h-18h"); envoyer();
    const ids = JSON.parse(w.localStorage.getItem("commandes")).map(x => x.id);
    t("identifiants distincts", new Set(ids).size === ids.length);
    set("famille", "<img src=x onerror=alert(1)>"); set("taille", "S"); set("quantite", "1"); set("creneau", "17h-18h"); envoyer();
    t("balise refusée par la règle du nom", d.querySelectorAll("#liste-commandes img").length === 0);
  });
  essai("injection dans les données", () => {
    const dom = new JSDOM(fs.readFileSync(dir + "/index.html", "utf8").replace(/<script[^>]*><\/script>/g, ""), { runScripts: "outside-only", url: "http://localhost/" });
    dom.window.localStorage.setItem("commandes", JSON.stringify([{ id: 1, famille: "<img src=x onerror=alert(1)>", taille: "S", quantite: 1, creneau: "17h-18h", statut: "à retirer" }]));
    dom.window.eval(fs.readFileSync(dir + "/js/validation.js", "utf8") + "\n" + fs.readFileSync(dir + "/js/app.js", "utf8"));
    const d = dom.window.document;
    t("texte affiché tel quel", d.querySelector("#liste-commandes td").textContent === "<img src=x onerror=alert(1)>" && d.querySelectorAll("#liste-commandes img").length === 0);
  });
}

if (partie === "A" || partie === "TOUT") testsA();
if (partie === "B" || partie === "TOUT") testsB();
console.log((partie === "TOUT" ? "Tout" : "Partie " + partie) + " : OK " + ok + "  KO " + ko);
process.exit(ko ? 1 : 0);
