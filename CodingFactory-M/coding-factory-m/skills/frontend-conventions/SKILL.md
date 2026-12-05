---
name: frontend-conventions
description: "Conventions frontend React (MERN), Vue (MEVN) et Next.js : composants, état, API, formulaires, erreurs, accessibilité, performance. À utiliser avant d'écrire ou de relire du code d'interface web."
---

# Conventions frontend web

La stack se lit dans `coding-factory.json` ou dans le prompt recu ; `stack-profiles` ne sert que si elle reste ambigue. Les sections ci-dessous ne se melangent pas.
Pour les specificites serveur de Next (server components, server actions), voir `next-fullstack-conventions`.

## Regles communes aux trois stacks

### Les trois etats obligatoires

Toute vue qui charge des donnees traite **chargement**, **erreur** et **vide**. Une vue qui n'implemente que le cas nominal est incomplete et sera refusee en revue.

### Consommation d'API

- Types et schemas partages avec le serveur (`packages/shared`, ou client genere depuis l'OpenAPI). Ne jamais retaper les DTO a la main : ils divergeront.
- Une seule couche d'acces aux donnees. Les composants ne font pas de `fetch` directement.
- Annuler les requetes devenues obsoletes, sinon les reponses arrivent dans le desordre.

### Formulaires

- Validation cote client pour le confort de saisie (reutiliser les schemas zod partages) ; le serveur revalide toujours.
- Les messages d'erreur du serveur s'affichent au niveau du champ concerne, pas dans une alerte generique.
- Etat de soumission visible, et double soumission empechee.

### Accessibilite (non negociable)

- HTML semantique : `button` pour une action, `a` pour une navigation. Un `div` cliquable est un bug.
- Chaque champ a un `label` relie.
- Navigation clavier complete, focus visible, ordre de tabulation logique.
- Contraste suffisant, information jamais portee par la couleur seule.
- `aria-live` pour les changements dynamiques importants.
- La preuve est la porte `a11y` (marqueur `A11Y OK`) : axe, joue par Playwright avec `@axe-core/playwright`, sur chaque page, regles WCAG 2.x A et AA, zero violation. La commande et le test type sont dans le livre de recettes de la skill `implementation-plan`. Les regles d'accessibilite du lint sont un complement, pas une preuve.
- Quand la porte rougit, corrige l'element que nomme axe, puis relance la porte jusqu'au vert. Une violation ne s'efface jamais en retirant sa page du test ou sa regle d'axe.

### Securite

- Aucun secret dans le code client — tout ce qui est expedie au navigateur est public.
- Aucune donnee sensible en `localStorage`. Les jetons suivent la strategie de l'`architect` (cookie httpOnly par defaut).
- Tout HTML injecte est assaini. `dangerouslySetInnerHTML` (React) et `v-html` (Vue) exigent une justification ecrite.

## React (MERN)

- Composants fonctionnels, TypeScript strict, aucun `any`.
- TanStack Query pour l'etat serveur ; `useState` local pour l'etat d'interface. Ne pas stocker les donnees serveur dans un store global.
- Dependances de `useEffect` exactes ; nettoyage retourne quand un abonnement ou une requete est en cours.
- `key` stable sur les listes — jamais l'index quand la liste peut etre reordonnee.
- Memoisation (`memo`, `useMemo`, `useCallback`) uniquement apres constat d'un probleme reel, pas par precaution.

## Vue (MEVN)

- Vue 3, Composition API avec `<script setup>` exclusivement — ne pas melanger avec l'Options API dans un meme projet.
- Props immuables : jamais de mutation directe d'une prop ; remonter par `emit` d'evenements types (`defineEmits`).
- Etat serveur dans la couche de cache : TanStack Query (Vue Query) par defaut, le meme outil qu'en React ; un projet existant garde le sien, Pinia Colada par exemple. Pinia pour l'etat client global s'il est reellement global.
- `computed` pour toute valeur derivee — pas de logique dans les templates.
- `watch`/`watchEffect` avec nettoyage quand ils declenchent des effets ; preferer `computed` quand c'est une derivation.
- `key` stable sur `v-for` ; jamais `v-if` et `v-for` sur le meme element.

## Next.js

- Server components par defaut ; `"use client"` uniquement quand l'interactivite le justifie — et le plus bas possible dans l'arbre.
- Les donnees se chargent cote serveur (server components, `fetch` avec ses options de cache) ; TanStack Query cote client pour ce qui est reellement dynamique apres hydratation.
- Mutations par server actions avec validation zod cote serveur — le formulaire client ne remplace jamais cette validation.
- Navigation par le routeur d'App Router (`Link`, `useRouter`) ; etats de chargement et d'erreur par les fichiers dedies (`loading.tsx`, `error.tsx`, `not-found.tsx`).
- Seules les variables `NEXT_PUBLIC_*` atteignent le client — et aucun secret ne doit porter ce prefixe.

## Performance

- Chargement paresseux des routes et des gros composants (`React.lazy`, `defineAsyncComponent`, `next/dynamic`).
- Listes longues virtualisees.
- Images dimensionnees et en format moderne (`next/image` en Next).
- Mesurer avant d'optimiser. Ne jamais annoncer un gain de performance qui n'a pas ete mesure.
