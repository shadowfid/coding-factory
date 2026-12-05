# Coding Factory

Deux plugins Claude Code qui organisent une équipe d'agents spécialisés autour d'un projet logiciel :
cadrage, architecture, design, développement, revue, recette, sécurité, conformité, documentation.

| Boîte | Pour | Version | Guide |
|---|---|---|---|
| M | JavaScript / TypeScript (MERN, MEVN, Next.js, React Native) | 0.22.1 | [CodingFactory-M/coding-factory-m/README.md](CodingFactory-M/coding-factory-m/README.md) |
| N | .NET (ASP.NET Core, Blazor, MAUI) | 0.23.1 | [CodingFactory-N/coding-factory-n/README.md](CodingFactory-N/coding-factory-n/README.md) |

## Installer

```bash
git clone https://github.com/shadowfid/coding-factory.git
claude plugin marketplace add "$PWD/coding-factory/CodingFactory-M"
claude plugin install coding-factory-m@codingfactory-m-marketplace --scope user
```

Pour la boîte N, remplacer `M` par `N` et `m` par `n`. Redémarrer Claude Code ensuite. Les
prérequis (Node, Python, clés des fournisseurs externes) sont dans le guide de chaque boîte.

Les agents écrivent en français. Testé sur macOS uniquement.

## Licence

MIT, voir [LICENSE](LICENSE).
