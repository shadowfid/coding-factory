---
name: cloud-edge-cloudflare
description: "Mettre une application derrière Cloudflare : DNS, cache, WAF et limitation de débit, TLS, Workers et Pages, R2, Tunnel, Zero Trust. À utiliser pour placer un site ou une API derrière Cloudflare."
---

# Cloudflare — couche edge et plateforme

Cloudflare se rencontre dans deux rôles distincts. Identifie lequel avant d'agir.

1. **Devant une origine hébergée ailleurs** (Azure, AWS, on-premise) — DNS, cache, WAF, TLS, Tunnel. C'est le cas le plus fréquent.
2. **Comme plateforme d'hébergement** — Workers, Pages, R2, D1. Modèle d'exécution différent : les Workers tournent sur un runtime edge qui n'est pas Node — pertinent pour un front statique ou une logique edge légère, pas pour y déplacer l'API Express telle quelle (compatibilité Node partielle, `À VÉRIFIER` dépendance par dépendance).

## DNS et proxy

L'enregistrement proxifié (nuage orange) fait passer le trafic par Cloudflare : cache, WAF et masquage de l'IP d'origine. En mode DNS seul (nuage gris), Cloudflare ne fait que résoudre — aucune protection.

**Piège classique :** l'IP d'origine reste joignable directement si rien ne la protège. Le WAF est alors contournable en attaquant l'origine. Deux réponses : restreindre le pare-feu de l'origine aux plages Cloudflare, ou utiliser Tunnel pour que l'origine n'ait aucune IP publique.

## TLS

| Mode | Comportement | Verdict |
|---|---|---|
| Off | Aucun chiffrement | Jamais |
| Flexible | Chiffré jusqu'à Cloudflare, **en clair ensuite** | Jamais en production — cela donne une fausse impression de sécurité |
| Full | Chiffré de bout en bout, certificat d'origine non vérifié | Acceptable en transition |
| Full (strict) | Chiffré de bout en bout, certificat vérifié | **Le seul mode correct en production** |

Utiliser un certificat d'origine Cloudflare, ou un certificat public valide côté origine.

## Cache

Par défaut Cloudflare ne met en cache que les ressources statiques. Pour aller plus loin, des règles de cache explicites — et surtout :

- **Ne jamais mettre en cache une réponse personnalisée par utilisateur.** C'est la faute la plus grave possible sur cette couche : servir à un utilisateur la page d'un autre. En cas de doute sur un chemin, ne le mets pas en cache.
- Contourner le cache sur tout ce qui porte un cookie de session ou un en-tête d'autorisation.
- Purger de manière ciblée après un déploiement, pas la zone entière.
- `stale-while-revalidate` pour absorber les pics sans servir de contenu périmé trop longtemps.

## WAF et limitation de débit

Déployer les jeux de règles managés **en mode journalisation d'abord**, observer le trafic légitime, puis basculer en blocage. Passer directement en blocage sur un site en production casse des parcours utilisateurs que personne n'avait anticipés.

Limitation de débit sur les points sensibles : connexion, mot de passe oublié, création de compte, API publique. Seuils calibrés sur le trafic réel observé, pas sur une intuition.

## Tunnel

`cloudflared` établit une connexion sortante depuis l'origine : aucun port entrant à ouvrir, aucune IP publique nécessaire. C'est la meilleure façon d'exposer une application interne ou un environnement de recette. Combiné à Zero Trust Access, l'accès peut être restreint par identité plutôt que par adresse IP.

## Workers et Pages

- **Pages** pour un front statique (React, Vue, export statique Next) : build, prévisualisation par branche, domaine et TLS inclus.
- **Workers** pour la logique edge — redirections, en-têtes, tests A/B, authentification légère. Un complément de l'API applicative (Express ou route handlers Next), pas son remplacement : la logique métier reste dans l'origine.
- **R2** pour le stockage d'objets, sans frais de sortie — argument réel face à S3 ou Blob Storage, mais à vérifier au regard de la tarification en vigueur.

## Règles

- **Aucun changement DNS, WAF ou cache appliqué sans confirmation explicite de l'utilisateur.** Une règle DNS erronée met un site hors ligne en quelques secondes, et la propagation d'un retour arrière n'est pas instantanée.
- Configurer en IaC (provider Terraform Cloudflare ou `wrangler.toml`) plutôt qu'au tableau de bord.
- Toujours vérifier l'effet sur un sous-domaine de test avant d'appliquer à l'apex.
- **Les offres, quotas et tarifs Cloudflare évoluent régulièrement.** Ne présente jamais une limite de mémoire comme vérifiée : marque-la `À VÉRIFIER` et renvoie à la documentation officielle.
