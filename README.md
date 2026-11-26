# Boutik – Gestion de boutique
1. Dézippez le dossier, puis ouvrez-le dans Visual Studio Code (Fichier > Ouvrir un dossier).
2. Installez l'extension « Live Server », clic droit sur login.html (ou index.html) > Open with Live Server.

## Connexion
La page login.html s'ouvre en premier : sans connexion, index.html renvoie vers elle.

| Compte | E-mail | Mot de passe | Accès |
|---|---|---|---|
| Admin | admin@boutik.ml | admin123 | Tous les modules, gestion des utilisateurs |
| Vendeur | vendeur@boutik.ml | vendeur123 | Tableau de bord, produits, stock, ventes, paiements |
| Magasinier | magasinier@boutik.ml | stock123 | Tableau de bord, produits, stock, mouvements, achats, fournisseurs |

Si la connexion échoue : sur la page de connexion, cliquez sur « Problème de connexion ? Restaurer les comptes », puis utilisez un compte ci-dessus. Lancez toujours le site avec Live Server plutôt qu'en double-cliquant sur le fichier.

Depuis la page de connexion, « Créer un compte » permet de créer un compte Vendeur. Les comptes restent enregistrés localement dans le navigateur.

L’interface inclut également les rapports de vente (accessibles à l’Admin et au Vendeur) et les paramètres de la boutique. L’Admin peut modifier le nom affiché dans l’application.

Changez ces mots de passe : module Utilisateurs (Admin), bouton Modifier.
Attention : cette connexion est une démonstration côté navigateur. Les mots de passe sont chiffrés (SHA-256) mais les données restent dans le navigateur ; pour une vraie sécurité, il faudra un serveur (Node.js et base de données).

Les données sont enregistrées dans le navigateur (localStorage). Pour repartir de zéro : F12 > Application > Stockage local > supprimer « boutik ».
Méthodologie : voir docs/methodologie-en-V.md
