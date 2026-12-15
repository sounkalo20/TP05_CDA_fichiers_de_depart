### Réponse à la question A1 (FormData)
* **Champ `creneau` sans radio coché :** la clé n'est pas présente dans l'objet (`undefined` lorsqu'on la lit).
* **Champ `quantite` :** il arrive sous forme de texte (chaîne de caractères, par exemple `"1"`), pas en nombre.

### Réponse à la question B4 (Immutabilité)
* **Pourquoi ne pas écrire `c.taille = commande.taille` directement ?** Parce que cela modifie l'objet d'origine en place (mutation), ce qui rend les changements plus difficiles à suivre et à sécuriser. En créant un nouvel objet avec `{ ...c, ...commande }` via `.map()`, on garde les données prévisibles et on évite les effets de bord.

### Réponses à la partie B8 (Validation côté serveur & `demo_requetes.js`)
* **Codes HTTP reçus avec `node demo_requetes.js` :**
  * **A (`201`) :** commande valide créée (`{"id":1,"famille":"Diop",...}`).
  * **B (`422`) :** quantité invalide (`quantite: "9"`, max 2 paniers).
  * **C (`422`) :** doublon de famille (`"DIOP"` déjà enregistrée comme `"Diop"`).
  * **D (`400`) :** corps de requête JSON invalide (`"{pas du json"`).
  * **E (`422`) :** plusieurs champs invalides ou manquants (`famille: "x"`, taille/quantite/creneau absents).
* **Pourquoi le serveur revérifie-t-il ce que la page a déjà vérifié ?** Parce que l'utilisateur peut contourner le navigateur (requête HTTP directe, console, modification du JS côté client) ; seul le serveur est fiable.
* **Quel fichier est partagé entre la page et le serveur ?** `js/validation.js`.

