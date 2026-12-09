// Cinq requêtes de démonstration vers le serveur (il démarre tout seul sur un port libre).
// Lancer : node demo_requetes.js
const serveur = require("./serveur.js");
serveur.listen(0, async () => {
  const port = serveur.address().port;
  const url = "http://localhost:" + port + "/api/commandes";
  const envoyer = async (objet, brut) => {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: brut ?? JSON.stringify(objet) });
    return r.status + " " + await r.text();
  };
  const ok = { famille: "Diop", taille: "M", quantite: "1", creneau: "17h-18h" };
  console.log("A", await envoyer(ok));
  console.log("B", await envoyer({ ...ok, famille: "Traoré", quantite: "9" }));
  console.log("C", await envoyer({ ...ok, famille: "DIOP" }));
  console.log("D", await envoyer(null, "{pas du json"));
  console.log("E", await envoyer({ famille: "x" }));
  serveur.close();
});
