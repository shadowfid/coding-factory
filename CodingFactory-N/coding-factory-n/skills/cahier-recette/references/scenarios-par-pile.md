# Le cahier de recette sur la pile .NET

Compagnon de la skill `cahier-recette`. Couvre les piles de la boîte N : ASP.NET Core côté serveur,
Blazor, Angular ou React côté web, .NET MAUI ou React Native côté mobile.

La skill dit **quoi** mettre dans le cahier. Ce fichier dit **où le trouver** sur cette pile, et
donne des scénarios d'exemple. Aucune commande ici n'installe quoi que ce soit.

## Où lire ce qui est livré

| Ce qu'on cherche | Où, sur cette pile |
|---|---|
| Le numéro de la livraison | `<Version>` ou `<InformationalVersion>` du `.csproj` livré, ou de `Directory.Build.props` ; l'étiquette `vX.Y.Z` posée par `ship` |
| La livraison précédente | l'étiquette `vX.Y.Z` qui précède, et la ligne du journal des recettes |
| Les ADR touchés depuis | `git diff --name-only <étiquette précédente>..HEAD -- docs/adr/` |
| Les ADR cités par les tests | les traits `adr` des tests de conformité Playwright pilotés depuis .NET, ou les annotations `adr` des tests `@playwright/test` du front |
| Les critères d'acceptation | `docs/features/<slug>/scope.md` des fonctionnalités de la livraison |
| Où voir la version en ligne | la page ou le point de terminaison qui l'affiche — pied de page, `/a-propos`, point de santé de l'API |

## Tests de conformité et cahier : deux vues d'un même inventaire

Les tests de conformité du `qa-tester` portent déjà le critère, l'écran et l'ADR. Ils donnent la
liste de départ des scénarios. Mais **un test automatisé n'est pas un scénario** :

- le test vérifie ce qu'un robot voit ; le scénario, ce que l'utilisateur doit voir ;
- un critère parti en « vérification manuelle requise » n'a pas de test : il a **forcément** un
  scénario dans le cahier ;
- un test qui passe ne dispense pas du scénario : l'utilisateur n'a pas vu le test passer.

## Les surfaces de la pile

- **Web — Blazor, Angular ou React.** Le scénario donne l'adresse exacte, sur l'environnement de
  recette déclaré dans `coding-factory.json` (`security.environnements`). Jamais une adresse de
  production sans l'accord de l'utilisateur.
- **Blazor Server.** Une coupure de réseau fait apparaître le bandeau de reconnexion. Un scénario
  qui coupe le réseau dit ce que l'utilisateur doit voir à ce moment-là.
- **Mobile — .NET MAUI ou React Native.** Le préalable dit sur quel téléphone, et quelle version de
  l'application doit y être présente. Le cahier ne dit pas comment l'y mettre : ce n'est pas le
  travail de celui qui recette.
- **API seule.** L'utilisateur ne l'appelle pas lui-même. Le scénario passe par l'écran qui la
  consomme, ou par la page que l'équipe a prévue pour la montrer.

## Des ADR typiques de cette pile, et leur scénario

| Décision | Ce que le scénario fait voir | Signe d'échec |
|---|---|---|
| Erreurs au format ProblemDetails, message et référence | une page introuvable affiche un message clair et une référence `REF-…` | une page d'exception détaillée, un texte en anglais, un écran blanc |
| Validation des entrées côté serveur | un formulaire envoyé avec une valeur interdite est refusé, avec un message en français | la valeur est enregistrée, ou une erreur 500 s'affiche |
| Notifications en temps réel par SignalR | deux navigateurs ouverts : une action dans l'un apparaît dans l'autre sans recharger | il faut recharger pour voir le changement |
| Autorisation par politiques | un compte sans le droit ne voit pas le bouton, et l'adresse directe le refuse | le bouton est absent mais l'adresse directe ouvre la page |
| Choix du SGBD et des migrations EF Core | rarement visible à l'écran ; la page de santé prévue par l'équipe nomme le moteur et la dernière migration | la page nomme une autre migration, ou n'existe pas |
| Mode hors ligne sur MAUI | en mode avion, la liste reste lisible, marquée « Hors ligne » | écran vide ou chargement sans fin |

Quand un ADR n'a **aucun** effet visible, le scénario s'appuie sur ce que l'équipe a prévu pour le
montrer. S'il n'y a rien, le dire au rapport : c'est un manque de la livraison, pas du cahier.

## Scénario d'exemple complet

**Travail 2 · ADR-0012 · Une erreur affiche un message clair et une référence**

- **Où.** l'adresse de recette du projet, suivie de `/commandes/000000`.
- **Étapes.** Ouvrir l'adresse. Lire le message.
- **Résultat attendu.** « Cette commande est introuvable. » et une référence `REF-` suivie de
  chiffres.
- **Signe d'échec.** Une page d'exception détaillée, un texte en anglais, ou un écran blanc.
