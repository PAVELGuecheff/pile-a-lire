# Ma pile à lire

Petite appli web (aucun serveur, aucune inscription) pour ranger sa pile de livres à lire.

- **Ajouter un livre** : bouton `+` → scanner le code-barres (ISBN) au dos du livre,
  chercher par titre/auteur, ou « Écrire le titre » (livres Kindle) : la couverture est trouvée automatiquement.
- **Infos et couvertures** : catalogue de la BnF, puis Google Books et Open Library en secours.
- **Étagères et sous-étagères** : menu `⋯` → créer, renommer, réordonner, supprimer ; une étagère peut avoir des sous-étagères (Romans › Policier).
- **Statut** : à commencer / en cours / terminé (pastille sur la couverture).
- **Tri** : mon ordre (boutons Avant/Après dans la fiche), titre, auteur, ajout récent.
- **Vues** : bibliothèque (livres debout sur des étagères en bois, qui se remplissent au fil des ajouts), couvertures sur étagères, ou « pile » façon tsundoku.
- **Bibliothèque** : une seule grande bibliothèque en 3D, sans les genres, qui se remplit rayon par rayon. On la fait pivoter du doigt pour voir les couvertures.
- **Prêté** : case à cocher dans la fiche du livre, avec le prénom de la personne ; le livre apparaît « en creux » sur l'étagère.
- **Décor** : plantes, bougie et objets sur les étagères ; les tranches prennent la couleur de la couverture.
- **Fiche d'un livre** : sur téléphone, la faire glisser vers le bas pour la fermer.
- **Sauvegarde** : les données restent sur le téléphone (navigateur). Menu `⋯` → Exporter / Importer.

## Mettre en ligne (obligatoire pour la caméra : il faut du HTTPS)

Le plus simple : https://app.netlify.com/drop → glisser ce dossier → on obtient une adresse https.
(Ou GitHub Pages.)

Sur iPhone : ouvrir l'adresse dans Safari → Partager → « Sur l'écran d'accueil ».
L'appli s'ouvre alors comme une vraie appli.

⚠️ Les livres sont enregistrés dans le navigateur de l'appareil : penser à exporter de temps en temps.

## Tester en local

    python3 -m http.server 8765

puis ouvrir http://localhost:8765
