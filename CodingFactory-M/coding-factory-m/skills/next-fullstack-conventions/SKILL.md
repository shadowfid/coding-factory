---
name: next-fullstack-conventions
description: "Conventions Next.js full-stack (App Router) : frontière client/serveur, route handlers, server actions, cache, authentification, environnement, structure. À utiliser dès que la stack est next-fullstack."
---

# Conventions Next.js full-stack

Next porte ici le front **et** l'API : il n'y a pas de serveur Express separe. La discipline centrale
de ce profil est la **frontiere client/serveur** — c'est elle qui remplace la frontiere reseau du
monorepo MERN/MEVN, et c'est elle qu'on casse le plus facilement.

## Structure

```
app/                       # routes, layouts, pages, loading/error/not-found
  api/**/route.ts          # route handlers — le contrat HTTP consomme par le mobile et les tiers
src/
  server/                  # cas d'usage, acces donnees (Prisma), services — marques `server-only`
  components/              # composants d'interface (server et client)
  lib/                     # utilitaires partages client/serveur : purs, sans secret, sans acces donnees
prisma/                    # schema.prisma, migrations
```

- `src/server/**` importe `server-only` (le paquet) : tout import accidentel depuis un composant client **casse le build** au lieu d'expedier du code serveur au navigateur. C'est la meme logique qu'une frontiere d'assemblage : la fuite devient une erreur de compilation.
- `src/lib` ne contient que du pur partageable. Au premier secret ou acces base, le module part dans `src/server`.

## Frontiere client/serveur

- **Server components par defaut.** `"use client"` uniquement pour l'interactivite reelle (etat local, gestionnaires d'evenements, API navigateur), et le plus bas possible dans l'arbre.
- Aucun secret, aucune chaine de connexion, aucun client Prisma dans un composant client.
- Seules les variables `NEXT_PUBLIC_*` atteignent le navigateur — et aucun secret ne doit porter ce prefixe. Les autres variables ne sont lues que dans du code serveur, validees au demarrage par un schema zod.
- Les props passees d'un server component a un client component sont serialisees : pas de fonction, pas d'instance de classe. Les donnees y passent en DTO, comme dans toute reponse (regle de projection de `node-backend-conventions`).

## Lecture de donnees

- Les server components lisent directement via les cas d'usage de `src/server` — pas de `fetch` vers sa propre API pour se parler a soi-meme.
- Options de cache **explicites** sur chaque `fetch` externe et chaque lecture (`cache`, `revalidate`, tags). Le comportement par defaut a change d'une version majeure a l'autre : ne pas le supposer, l'ecrire.
- Etats de chargement et d'erreur par les fichiers dedies : `loading.tsx`, `error.tsx`, `not-found.tsx`.

## Mutations — server actions

- `"use server"` en tete de module dedie, pas disperse dans les composants.
- **Toute server action valide son entree avec zod et reverifie l'autorisation.** Une server action est un endpoint HTTP public de fait : l'authentification du composant qui l'affiche ne protege rien.
- Apres mutation : `revalidatePath`/`revalidateTag` cibles — pas de revalidation globale par facilite.
- Retourner des erreurs typees exploitables par le formulaire, pas des exceptions brutes.

## Route handlers — le contrat pour les clients externes

- `app/api/**/route.ts` porte le contrat consomme par le mobile et les integrations tierces. Memes regles que `node-backend-conventions` : validation zod en entree, erreurs `application/problem+json`, pagination, DTO en sortie.
- Les route handlers reutilisent les cas d'usage de `src/server` — la logique metier n'est jamais dupliquee entre server actions et route handlers.
- Preciser le runtime quand ca compte : Prisma et la plupart des acces base exigent le runtime Node, pas Edge. Next 15 et avant : `middleware.ts` tourne par defaut sur le runtime Edge ; ne pas lui faire importer du code qui ne s'y execute pas. Next 16 : le fichier devient `proxy.ts`, sur le runtime Node (`middleware.ts` y est deprecie). La version de Next se lit dans le `package.json` du projet ; tant qu'elle n'est pas lue, la regle a appliquer est `À VÉRIFIER`.

## Authentification

- Session en cookie `httpOnly`, `secure`, `sameSite` — jamais un jeton en `localStorage`.
- La verification d'acces vit **cote serveur** : layout/page serveur et server actions verifient la session ; le middleware (`proxy.ts` en Next 16) peut rediriger tot mais n'est pas la barriere de securite a lui seul.
- La strategie (bibliotheque d'auth, fournisseurs, sessions) est un ADR de l'`architect`.

## Ce qui se remonte toujours

- Un besoin qui pousse a sortir de Next (worker long, WebSocket persistant, job planifie lourd) : c'est un choix d'architecture — file de jobs, service dedie ou runtime externe — pas un contournement a improviser.
- Un composant serveur transforme en client pour « faire marcher » un import : c'est le symptome d'une fuite de frontiere, pas une solution.
