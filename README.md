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

---

### Partie C — Règles de validation du formulaire d'inscription (`inscription/`)

#### C1 — Les 6 champs et leurs règles

| Champ | Règle | Message d'erreur précis |
| --- | --- | --- |
| `nom` | Obligatoire (après `.trim()`) | `"Indiquez le nom."` |
| `nom` | Au moins 2 caractères | `"Le nom doit contenir au moins 2 lettres."` |
| `nom` | Uniquement lettres (avec accents), espaces, tirets et apostrophes (`/^\p{L}[\p{L}' -]*$/u`) | `"Le nom ne doit contenir que des lettres, espaces, tirets et apostrophes."` |
| `prenom` | Obligatoire (après `.trim()`) | `"Indiquez le prénom."` |
| `prenom` | Au moins 2 caractères | `"Le prénom doit contenir au moins 2 lettres."` |
| `prenom` | Uniquement lettres (avec accents), espaces, tirets et apostrophes (`/^\p{L}[\p{L}' -]*$/u`) | `"Le prénom ne doit contenir que des lettres, espaces, tirets et apostrophes."` |
| `telephone` | Obligatoire (après `.trim()`) | `"Indiquez le numéro de téléphone."` |
| `telephone` | Uniquement chiffres, espaces, points et tirets (`/^[\d .-]+$/`) | `"Le numéro de téléphone ne doit contenir que des chiffres, espaces, points ou tirets."` |
| `telephone` | Exactement 10 chiffres (après `.replace(/\D/g, "")`) | `"Le numéro de téléphone doit contenir exactement 10 chiffres."` |
| `telephone` | Commence par `0` suivi d'un chiffre de `1` à `9` (`/^0[1-9]\d{8}$/`) | `"Le numéro de téléphone doit commencer par 0 suivi d'un chiffre de 1 à 9."` |
| `email` | Facultatif : accepté si vide (après `.trim()`) | *(aucune erreur)* |
| `email` | Si renseigné : format valide (`/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/`) | `"Indiquez une adresse e-mail valide (exemple : nom@domaine.fr)."` |
| `personnes` | Obligatoire (après `.trim()`) | `"Indiquez le nombre de personnes."` |
| `personnes` | Nombre entier (`Number.isInteger(Number(v))`) | `"Le nombre de personnes doit être un entier."` |
| `personnes` | Au moins 1 | `"Le foyer doit compter au moins 1 personne."` |
| `personnes` | Au plus 12 | `"Le nombre de personnes ne peut pas dépasser 12."` |
| `taille` | Doit être une clé propre de `TAILLES` (`S`, `M` ou `L`) | `"Choisissez une taille de panier : S, M ou L."` |

#### C2 — Les deux règles croisées

| Règle croisée | Condition | Message d'erreur précis |
| --- | --- | --- |
| Cohérence `taille` / `personnes` | Si `personnes` et `taille` sont valides : `1–2` → `S`, `3–4` → `M`, `5–12` → `L` ; refus sinon | `"Pour <n> personne(s), la taille de panier doit être <attendue>."` |
| Doublon de `telephone` | Si `telephone` est valide : comparaison sur les chiffres uniquement (`.replace(/\D/g, "")`) avec les inscriptions déjà enregistrées | `"Ce numéro de téléphone est déjà inscrit."` |

