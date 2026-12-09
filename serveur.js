// Serveur de démonstration : il revalide tout, même ce que le navigateur a déjà vérifié.
// Lancer : node serveur.js   (il écoute sur http://localhost:3000)
const http = require("http");
const { validerCommande } = require("./js/validation.js");
const commandes = [];
let prochainId = 1;

const serveur = http.createServer((req, rep) => {
  if (req.method === "POST" && req.url === "/api/commandes") {
    let corps = "";
    req.on("data", morceau => { corps += morceau; });
    req.on("end", () => {
      let d;
      try { d = JSON.parse(corps); }
      catch { rep.writeHead(400, { "Content-Type": "application/json" }); return rep.end(JSON.stringify({ erreur: "JSON invalide" })); }
      const erreurs = validerCommande(d, commandes);
      if (Object.keys(erreurs).length > 0) {
        rep.writeHead(422, { "Content-Type": "application/json" });
        return rep.end(JSON.stringify({ erreurs }));
      }
      const c = { id: prochainId++, famille: String(d.famille).trim(), taille: d.taille, quantite: Number(d.quantite), creneau: d.creneau, statut: "à retirer" };
      commandes.push(c);
      rep.writeHead(201, { "Content-Type": "application/json" });
      rep.end(JSON.stringify(c));
    });
  } else { rep.writeHead(404); rep.end(); }
});
if (require.main === module) serveur.listen(3000, () => console.log("Serveur sur http://localhost:3000"));
module.exports = serveur;
