# Méthodologie en V – Boutik

| Phase de conception (descendante) | Phase de test (montante) | Application à Boutik |
|---|---|---|
| 1. Analyse des besoins | 8. Recette utilisateur | Gérer produits, stock, ventes, paiements, achats, fournisseurs, dépenses, utilisateurs, avec connexion sécurisée |
| 2. Spécifications fonctionnelles | 7. Tests de validation | Règles : stock jamais négatif, total = prix × quantité, un mouvement par entrée ou sortie |
| 3. Conception générale | 6. Tests d'intégration | Pages HTML + styles CSS + logique JS ; données dans le localStorage |
| 4. Conception détaillée | 5. Tests unitaires | Modèle de données (products, sales, purchases, suppliers, expenses, users, moves) |
| Codage (pointe du V) | | login.html, index.html, css/style.css, css/login.css, js/auth.js, js/login.js, js/app.js |

## Cas de test à exécuter
- Ajouter un produit avec stock 10 : un mouvement « Stock initial » apparaît.
- Vendre 3 unités : stock −3, mouvement « Sortie », paiement enregistré.
- Vendre plus que le stock : refus avec message.
- Enregistrer un achat de 20 unités : stock +20, mouvement « Entrée ».
- Supprimer une vente : le stock est rétabli.
- Produit sous le seuil : visible dans « Stock à réapprovisionner ».
- Page de connexion : un mauvais mot de passe est refusé avec un message.
- Sans connexion, ouvrir index.html renvoie vers login.html.
- Vendeur : le menu n'affiche que ses modules ; forcer #purchases dans l'adresse renvoie au tableau de bord.
- Déconnexion : retour à login.html et accès bloqué tant qu'on ne se reconnecte pas.
- Utilisateurs : e-mail unique, impossible de supprimer son propre compte ou le dernier administrateur.
