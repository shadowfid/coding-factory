---
name: cloud-deploy-hostinger
description: "Déployer ASP.NET Core (Blazor, Angular, React) sur Hostinger : front statique, API sur VPS (Docker Compose ou Kestrel + Nginx), TLS, bases, CI par SSH. À utiliser par cloud-engineer et devsecops-engineer quand la cible est Hostinger."
---

# Deployer sur Hostinger — ASP.NET Core, Blazor, Angular, React

Hostinger n'est pas un cloud a services manages comme Azure ou AWS : c'est un **hebergeur** —
hebergement web mutualise, VPS, et des offres qui evoluent vite. Consequence structurante, a ecrire
dans l'ADR d'hebergement : **sur un VPS, l'exploitation t'appartient** — mises a jour systeme,
durcissement, sauvegardes, supervision. Le cout facture est plus bas ; le cout humain est plus haut.

> **Les offres Hostinger changent rapidement** (plans, panneaux, services manages eventuels). Chaque
> affirmation de cette skill sur une capacite d'offre est a reverifier dans la documentation Hostinger
> au moment de concevoir — en cas d'ecart, c'est la doc qui gagne, et l'ecart se note.

## Quel produit Hostinger pour quoi

| Besoin | Produit | Points d'attention |
|---|---|---|
| Front statique (Blazor WebAssembly, build Angular ou React) | Hebergement web (mutualise/cloud) | Servir des fichiers statiques est le cas nominal ; routes SPA a rediriger vers `index.html` (`.htaccess`) |
| API ASP.NET Core, Blazor Server ou Auto, SignalR | **VPS** | Processus .NET persistant : c'est le terrain du VPS. **Un plan mutualise Linux ne fait pas tourner ASP.NET Core** — ce n'est pas une limite de plan, c'est une absence de runtime. Si une offre .NET manage apparait sur le plan vise, `À VÉRIFIER` explicitement avant de s'y engager |
| Base de donnees | VPS (auto-geree) ou service externe | Voir plus bas |

**Defaut recommande pour une solution .NET complete : un VPS.** Le mutualise ne sert que le front
statique, avec l'API sur le VPS ou ailleurs.

### Blazor WebAssembly sur mutualise — le point qui bloque en premier

Le mutualise sert bien du statique, mais Blazor WebAssembly a des exigences que la configuration par
defaut d'Apache ne couvre pas. A regler dans `.htaccess`, sinon l'application ne demarre pas du tout :

- Types MIME pour `.wasm` (`application/wasm`), `.dll`, `.dat`, `.blat`, `.pdb`.
- Ne pas laisser un filtre de compression recompresser les fichiers `.br` precompiles par
  `dotnet publish` ; servir la variante Brotli avec le bon en-tete de codage.
- Repli vers `index.html` pour les routes profondes, **sans** capturer `_framework/`.
- Purge complete du cache a chaque publication : le manifeste d'intégrité rend un fichier
  `_framework` perime fatal pour l'application entiere.

## VPS — deux modes d'exploitation

**Docker Compose (recommande)** : un `docker-compose.yml` versionne porte l'API (image
`mcr.microsoft.com/dotnet/aspnet` multi-stage), le front derriere Nginx, la base si elle est
auto-hebergee, et les volumes. C'est l'IaC du pauvre — mais versionnee, relue en PR, et reproductible
sur un autre VPS, ce qui est exactement le cout de sortie qu'on veut garder bas.

**Kestrel + systemd + Nginx (sans Docker)** : une unite `systemd` porte le processus et son
redemarrage au boot, Nginx en proxy inverse vers le port de Kestrel, le runtime .NET installe depuis
les depots Microsoft, la version lue dans le `TargetFramework` du `csproj`. Legitime sur un projet
simple ; documenter chaque etape d'installation dans le depot, sinon le VPS devient un artisanat non
reproductible.

Dans les deux cas :

- **Nginx doit etre configure pour SignalR** si la solution utilise Blazor Server, Auto ou du temps
  reel : `Upgrade` et `Connection` transmis, `proxy_http_version 1.1`, delai de lecture long. Sans
  cela le circuit se rabat en interrogation longue, ou tombe a intervalles reguliers — un symptome
  qu'on attribue a tort a l'application.
- L'API derriere un proxy inverse a besoin de `ForwardedHeaders` configure, sinon elle croit parler en
  HTTP sur `localhost` : redirections cassees, adresses IP client fausses dans les journaux.
- **TLS** par certbot/Let's Encrypt (ou proxy Cloudflare devant le VPS — combinaison naturelle avec
  `cloud-edge-cloudflare`, qui ajoute WAF et cache sans rien changer au VPS).
- **Durcissement minimal non negociable** : acces SSH par cle uniquement (mot de passe desactive),
  pare-feu (ufw) n'exposant que 80/443 et SSH, `fail2ban`, mises a jour de securite automatiques.
  La base de donnees n'est **jamais** exposee sur l'IP publique.
- `ASPNETCORE_ENVIRONMENT=Production`, secrets dans un fichier d'environnement sur le serveur
  (permissions restreintes au compte de service), jamais dans `appsettings.json`, jamais dans le depot.
- **Cles de protection des donnees persistees** hors du conteneur (volume monte ou base) : sans cela,
  chaque redeploiement invalide cookies d'authentification et jetons antiforgery, et deconnecte tous
  les utilisateurs.

## Bases de donnees — selon l'ADR du SGBD

- **MariaDB/MySQL** : les plans d'hebergement web Hostinger incluent classiquement des bases
  MySQL/MariaDB (limites du plan `À VÉRIFIER`) ; sur VPS, MariaDB s'auto-heberge simplement. Provider
  EF Core : Pomelo.
- **PostgreSQL** : auto-heberge sur le VPS (paquet ou conteneur), ou service externe manage si l'equipe
  ne veut pas porter l'exploitation. C'est le defaut raisonnable sur ce type d'hebergement.
- **SQL Server** : tourne sur Linux, mais **c'est le choix le plus couteux ici**. Deux obstacles a
  chiffrer avant de s'engager : l'**empreinte memoire** (compter plusieurs gigaoctets pour le seul
  moteur — un petit VPS n'y suffit pas), et la **licence** (les editions Developer et Express sont
  gratuites mais bornees en usage et en capacite ; toute autre edition est payante). Si l'ADR retient
  SQL Server, un service manage ailleurs est souvent plus honnete qu'un VPS Hostinger.
- Auto-heberger une base = **assumer les sauvegardes** : dump planifie (`pg_dump`, `mariadb-dump`,
  sauvegarde SQL Server), copie **hors du VPS**, et restauration testee au moins une fois. Une
  sauvegarde Hostinger de plan (snapshots) ne remplace pas un dump testable — verifier ce que le plan
  inclut. Voir `efcore-data-access`.

## Migrations EF Core

Un **bundle de migration** (`dotnet ef migrations bundle`) ou un **script SQL idempotent**
(`dotnet ef migrations script --idempotent`) s'execute en etape de deploiement, avant la bascule du
trafic — jamais par `Database.Migrate()` au demarrage du processus. Le bundle a l'avantage de ne pas
exiger le SDK .NET sur le VPS. Migration destructive = validation explicite de l'utilisateur.

## CI/CD — GitHub Actions ou Azure DevOps vers le VPS

Pas d'OIDC ni de role manage ici : le deploiement passe par **SSH**.

- Cle SSH dediee au deploiement, restreinte a un utilisateur non-root, stockee en secret
  d'environnement (jamais la cle personnelle).
- Pipeline : `dotnet build` + `dotnet test --settings tests.runsettings` + `dotnet publish` -> artefact (image poussee sur un
  registre, ou archive rsync) -> connexion SSH -> `docker compose pull && up -d` (ou rsync +
  `systemctl restart`) -> verification de sante sur `/health` -> retour arriere documente (image
  precedente conservee).
- On construit une fois, on promeut : le VPS ne compile pas — il recoit un artefact deja teste.
- Approbation d'environnement avant la production, comme sur les autres plateformes.

## Ce qui se remonte toujours

- Le choix Hostinger lui-meme (vs Azure/AWS) est un **ADR** : cout facture bas contre exploitation a ta
  charge, pas de services manages, reversibilite portee par Docker Compose. Sur la pile .NET, l'ecart
  avec Azure est particulierement net — le dire, ne pas le taire.
- Toute exposition publique nouvelle (port, sous-domaine), tout changement DNS : confirmation explicite
  de l'utilisateur.
- Une capacite d'offre Hostinger non verifiee dans leur documentation du moment : `À VÉRIFIER`, jamais
  affirmee de memoire.
