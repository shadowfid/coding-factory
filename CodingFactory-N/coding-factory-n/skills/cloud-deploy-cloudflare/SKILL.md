---
name: cloud-deploy-cloudflare
description: "Déployer ASP.NET Core (Blazor, Angular, React) sur Cloudflare : Pages et Blazor WebAssembly, limites des Workers, Blazor Server derrière le proxy, Wrangler, CI. À utiliser par cloud-engineer et devsecops-engineer."
---

# Deployer sur Cloudflare — ASP.NET Core, Blazor, Angular, React

Complement de `cloud-edge-cloudflare` (DNS, cache, WAF, Tunnel — Cloudflare **devant** une origine) :
cette skill traite Cloudflare **comme plateforme de deploiement**. La premiere decision est la — et
c'est un ADR : **Cloudflare en frontal d'une origine Azure/AWS/autre** ou **Cloudflare comme plateforme
d'execution**.

**Sur la pile .NET, cette decision est en grande partie deja tranchee**, et c'est la chose a savoir
avant tout le reste : voir la section suivante.

## La limite de fond : ASP.NET Core ne tourne pas sur Workers

Le runtime Workers execute du JavaScript et du WebAssembly dans des isolats V8. **Il n'heberge pas le
runtime .NET cote serveur.** Il n'existe donc pas, pour ASP.NET Core, d'equivalent du chemin
« reecrire la couche HTTP pour le runtime » qui existe cote JavaScript : ce n'est pas une question
d'effort de portage, c'est une absence de plateforme d'execution.

Consequence pratique : sur les trois stacks de ce plugin, **l'API reste hebergee ailleurs** (Azure
Container Apps ou App Service, AWS ECS, VPS) et Cloudflare intervient **devant** elle. C'est le chemin
par defaut, et il n'a aucune contrainte de runtime.

> Cloudflare a introduit une offre de **conteneurs** qui changerait ce raisonnement pour une image
> ASP.NET Core. Etat, disponibilite, limites et tarifs : **`À VÉRIFIER` au moment de l'usage**, et a
> prototyper avant tout engagement. Ne pas construire une architecture sur cette base sans l'avoir
> mesuree.

## Front web statique (Blazor WebAssembly, Angular, React)

**Cloudflare Pages** : previsualisation par branche, domaine et TLS inclus, atomicite des deploiements.
Chemin le plus simple du catalogue — c'est le seul endroit ou Cloudflare est reellement la plateforme
d'execution du code de ce plugin, et il fonctionne bien parce que Blazor WebAssembly s'execute **dans le
navigateur**, pas sur Workers.

- Application monopage : configurer le repli vers `index.html` pour les routes profondes.
- **Blazor WebAssembly, specificite** : verifier les types MIME de `.wasm`, `.dll` et `.dat`, servir la
  compression Brotli precompilee produite par `dotnet publish`, et laisser `_framework/` intact. Le
  manifeste d'intégrité impose une purge complete du cache a chaque publication : un fichier
  `_framework` servi depuis un cache perime casse le demarrage de l'application entiere.
- La configuration du front est figee au build ou chargee a l'execution depuis un fichier de
  configuration — un choix a trancher, comme partout.

## Blazor Server et Auto derriere le proxy

Un Blazor Web App en mode `Server` ou `Auto` tient une **connexion SignalR persistante** vers son
origine. Derriere le proxy Cloudflare, cela impose :

- WebSockets actives sur la zone, et **aucune regle de cache** sur le chemin du circuit.
- Un delai d'inactivite du proxy compatible avec la duree du circuit — sinon l'utilisateur perd son
  interface a intervalles reguliers, symptome qu'on attribue a tort a l'application.
- L'affinite de session geree **a l'origine** (equilibreur de l'hebergeur), pas par Cloudflare.
- Le mode WebSocket verifie explicitement en recette : le repli en interrogation longue fonctionne mais
  degrade fortement l'experience, et il passe inapercu en developpement.

## Donnees — selon l'ADR du SGBD

Comme l'API reste hors Cloudflare, **l'acces aux donnees reste chez le fournisseur de l'API** : c'est
elle qui parle a la base, avec les regles de `efcore-data-access`. Les briques de donnees Cloudflare ne
concernent ce plugin que si une tranche edge en Workers est ajoutee volontairement :

- **Hyperdrive** mutualise et accelere les connexions vers PostgreSQL et MySQL **depuis Workers**. Sans
  Worker qui parle a la base, il est sans objet. Aucun chemin Hyperdrive vers SQL Server —
  `À VÉRIFIER` si le besoin se presente.
- **D1 est du SQLite** : ce n'est **pas** un des trois SGBD du catalogue de ce plugin. L'utiliser, c'est
  changer de moteur — donc rouvrir l'ADR du SGBD, pas glisser discretement.
- **R2** (objets, compatible S3) remplace utilement un stockage de fichiers, y compris pour une origine
  hors Cloudflare. **KV** (cle-valeur, coherence eventuelle) sert de cache edge, jamais de base
  transactionnelle.

## Tranche edge en Workers — l'usage legitime

Ce qui se justifie en Workers devant une API .NET : redirections, reecritures, test A/B, en-tetes de
securite, limitation de debit, cache de reponses d'API, verification legere de jeton avant d'atteindre
l'origine. Regle : **l'API .NET reste la source de verite et refait toujours la verification
d'autorisation.** Un contrôle fait uniquement au bord n'est pas un contrôle de securite — l'origine
reste joignable.

## Outillage, secrets, CI

- **Wrangler** et `wrangler.toml` versionnes — la configuration de deploiement est du code, relue en PR.
- Secrets par `wrangler secret put` ou variables chiffrees du tableau de bord — jamais dans
  `wrangler.toml` ni dans le depot.
- CI GitHub Actions ou Azure DevOps : `dotnet publish` du projet WebAssembly, puis deploiement Pages ;
  jeton d'API Cloudflare a perimetre minimal stocke en secret d'environnement ; previsualisations par
  branche via Pages.
- On construit une fois, on promeut : la previsualisation qui a ete testee est celle qu'on promeut en
  production.

## Regles

- **Rien n'est deploye ni modifie (DNS, WAF, cache compris) sans confirmation explicite de l'utilisateur.**
- Les limites d'execution Workers (CPU, memoire, duree, taille de script) sont chiffrees dans la doc
  Cloudflare et **evoluent** : les verifier au moment de concevoir, ne jamais les reciter de memoire.
- Tout choix Cloudflare-plateforme (Workers, conteneurs, Hyperdrive, D1) se documente en ADR avec son
  cout de sortie — c'est la ou la reversibilite se perd le plus vite.
