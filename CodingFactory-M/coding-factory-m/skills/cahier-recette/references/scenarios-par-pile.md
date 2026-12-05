# Le cahier de recette sur la pile JavaScript / TypeScript

Compagnon de la skill `cahier-recette`. Couvre les piles de la boîte M : MERN, MEVN et Next
full-stack, avec React Native / Expo côté mobile.

La skill dit **quoi** mettre dans le cahier. Ce fichier dit **où le trouver** sur cette pile, et
donne des scénarios d'exemple. Aucune commande ici n'installe quoi que ce soit.

## Où lire ce qui est livré

| Ce qu'on cherche | Où, sur cette pile |
|---|---|
| Le numéro de la livraison | `version` du `package.json` racine, ou de l'application livrée dans un monorepo (`apps/web`, `apps/api`, `apps/mobile`) ; l'étiquette `vX.Y.Z` posée par `ship` |
| La livraison précédente | l'étiquette `vX.Y.Z` qui précède, et la ligne du journal des recettes |
| Les ADR touchés depuis | `git diff --name-only <étiquette précédente>..HEAD -- docs/adr/` |
| Les ADR cités par les tests | les annotations `adr` des tests `@playwright/test` de conformité |
| Les critères d'acceptation | `docs/features/<slug>/scope.md` des fonctionnalités de la livraison |
| Où voir la version en ligne | la page ou la route qui l'affiche — pied de page, `/a-propos`, route de santé de l'API |

## Tests de conformité et cahier : deux vues d'un même inventaire

Les tests de conformité du `qa-tester` portent déjà, en annotations, le critère, l'écran et l'ADR.
Ils donnent la liste de départ des scénarios. Mais **un test automatisé n'est pas un scénario** :

- le test vérifie ce qu'un robot voit ; le scénario, ce que l'utilisateur doit voir ;
- un critère parti en « vérification manuelle requise » n'a pas de test : il a **forcément** un
  scénario dans le cahier ;
- un test qui passe ne dispense pas du scénario : l'utilisateur n'a pas vu le test passer.

## Les surfaces de la pile

- **Web — React, Vue ou Next.** Le scénario donne l'adresse exacte, sur l'environnement de recette
  déclaré dans `coding-factory.json` (`security.environnements`). Jamais une adresse de production
  sans l'accord de l'utilisateur.
- **Mobile — React Native / Expo.** Le préalable dit sur quel téléphone, et quelle version de
  l'application doit y être présente. Le cahier ne dit pas comment l'y mettre : ce n'est pas le
  travail de celui qui recette.
- **API seule.** L'utilisateur ne l'appelle pas lui-même. Le scénario passe par l'écran qui la
  consomme, ou par la page que l'équipe a prévue pour la montrer.

## Des ADR typiques de cette pile, et leur scénario

| Décision | Ce que le scénario fait voir | Signe d'échec |
|---|---|---|
| Validation des entrées par schéma, qui refuse les champs en trop | un formulaire envoyé avec une valeur interdite est refusé, avec un message en français | la valeur est enregistrée, ou une page d'erreur technique s'affiche |
| Erreurs au format problem+json, message et référence | une page introuvable affiche un message clair et une référence `REF-…` | une trace de pile, un texte en anglais, un écran blanc |
| Session qui expire après trente minutes sans activité | laisser l'application ouverte sans rien toucher, puis cliquer : un message invite à se reconnecter | la page continue de répondre comme si de rien n'était |
| Pagination par curseur | défiler soixante éléments : aucun ne se répète, même si on en ajoute pendant | un élément apparaît deux fois |
| Choix du SGBD (PostgreSQL, MariaDB/MySQL, MongoDB) | rarement visible à l'écran ; la page de santé prévue par l'équipe nomme le moteur | la page nomme un autre moteur, ou n'existe pas |
| Rendu serveur sur Next | le lien d'une fiche, collé dans une messagerie, montre son titre et son image dans l'aperçu | l'aperçu est vide, ou porte le titre générique du site |
| Mode hors ligne sur React Native | en mode avion, la liste reste lisible, marquée « Hors ligne » | écran vide ou message de chargement sans fin |

Quand un ADR n'a **aucun** effet visible, le scénario s'appuie sur ce que l'équipe a prévu pour le
montrer. S'il n'y a rien, le dire au rapport : c'est un manque de la livraison, pas du cahier.

## Scénario d'exemple complet

**Travail 2 · ADR-0012 · Une erreur affiche un message clair et une référence**

- **Où.** l'adresse de recette du projet, suivie de `/commandes/000000`.
- **Étapes.** Ouvrir l'adresse. Lire le message.
- **Résultat attendu.** « Cette commande est introuvable. » et une référence `REF-` suivie de
  chiffres.
- **Signe d'échec.** Un écran blanc, un texte en anglais, ou des lignes de code.
