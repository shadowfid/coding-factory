#!/usr/bin/env node
// fabriquer-page.mjs — fabrique les jumeaux HTML d'une documentation (skill doc-html).
//
// Node 18 ou plus, aucune dependance. Le script fait tout ce qui est mecanique :
// prologue et langue, feuille de style collee, lien d'evitement, bande de tete, rail,
// sommaire, pied, index, les deux arbres (depot et publie) avec leurs liens calcules,
// puis le controle. L'agent n'ecrit que le contenu : le .md, et le manifeste du site.
//
//   node fabriquer-page.mjs tout      [--site docs/site.json] [--sans-publication]
//   node fabriquer-page.mjs verifier  [--site docs/site.json] [--strict]
//   node fabriquer-page.mjs modele    > docs/site.json
//
// Il s'importe aussi, pour une page dont le corps est ecrit a la main :
//   import { pageHtml, railHtml, tocHtml, mdVersHtml, lienRelatif, lireFeuille } from '.../fabriquer-page.mjs'

import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const FEUILLE = join(ICI, '..', 'assets', 'design-system.css');

// ── Petits outils ───────────────────────────────────────────────────────────────────────────
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const escAttr = (s) => esc(s).replace(/"/g, '&quot;');
const texteNu = (html) => html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
const versSlash = (p) => p.split('\\').join('/');

/** Chemin relatif du dossier de la page vers la cible. Les deux chemins sont relatifs a la meme racine. */
export const lienRelatif = (depuis, vers) => versSlash(relative(dirname(join('/', depuis)), join('/', vers))) || basename(vers);

export function slug(texte, pris = new Set()) {
  let s = texteNu(texte).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
  if (/^[0-9]/.test(s)) s = 's-' + s;
  let id = s; let n = 2;
  while (pris.has(id)) id = `${s}-${n++}`;
  pris.add(id);
  return id;
}

/** La feuille du systeme, collee telle quelle. Sans elle, ou sans ses polices, on ne fabrique rien. */
export function lireFeuille(chemin = FEUILLE) {
  if (!existsSync(chemin)) throw new Error(`feuille de style introuvable : ${chemin}. La page ne se fabrique pas sans elle.`);
  const css = readFileSync(chemin, 'utf8');
  if (!/@font-face/.test(css) || !/url\(\s*["']?data:/.test(css)) throw new Error(`feuille de style sans polices embarquees : ${chemin}. La page ne se fabrique pas sans elles.`);
  return css;
}

// Ajouts du fabricant : seulement des jetons de la charte, aucune couleur nouvelle.
const CSS_AJOUTS = `
  blockquote{margin:0 0 16px; padding:12px 16px; border-left:4px solid var(--pointille); background:var(--tuile); border-radius:0 12px 12px 0}
  blockquote p:last-child{margin-bottom:0}
  hr{border:0; border-top:1px solid var(--rule); margin:28px 0}
  .carte.a-venir{opacity:.6; box-shadow:none; border-style:dashed}
  .carte.a-venir:hover{transform:none; border-color:var(--rule)}
  .carte .badges{display:flex; flex-wrap:wrap; gap:6px; margin:8px 0 0}
  @media (max-width:1180px){ details.toc ol{max-height:260px; overflow:auto} }
`;

// ── En-tete YAML d'un .md (cle: valeur, listes entre crochets) ──────────────────────────────
export function lireEntete(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { entete: {}, corps: md };
  const entete = {};
  for (const ligne of m[1].split(/\r?\n/)) {
    const k = ligne.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*?)\s*(?:#.*)?$/);
    if (!k) continue;
    let v = k[2].replace(/^["']|["']$/g, '');
    if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    entete[k[1]] = v;
  }
  return { entete, corps: md.slice(m[0].length) };
}

// ── Markdown vers HTML : le sous-ensemble dont un document a besoin ─────────────────────────
function enLigne(texte, lienDe, imageDe) {
  const codes = [];
  let t = texte.replace(/`([^`]+)`/g, (_, c) => { codes.push(`<code>${esc(c)}</code>`); return `\u0000${codes.length - 1}\u0000`; });
  t = esc(t).replace(/&lt;br\s*\/?&gt;/g, '<br>');
  t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) => `<img alt="${escAttr(alt)}" src="${escAttr(imageDe ? imageDe(src) : src)}">`);
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, lib, cible) => {
    const href = lienDe ? lienDe(cible) : cible;
    return href === null ? lib : `<a href="${escAttr(href)}">${lib}</a>`;
  });
  t = t.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(«])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>').replace(/(^|[\s(«])_([^_\s][^_]*)_(?=$|[\s.,;:!?)»])/g, '$1<em>$2</em>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[+i]);
}

const decouperRangee = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

/**
 * Convertit un Markdown en HTML. Rend { html, titres: [{niveau,id,texte}], h1 }.
 * options : decalage (1 = les titres descendent d'un niveau), ids (Set partage), lienDe (reecrit les liens).
 */
export function mdVersHtml(md, { decalage = 0, ids = new Set(), lienDe = null, imageDe = null, prefixeId = '' } = {}) {
  const lignes = md.replace(/\r\n/g, '\n').split('\n');
  const sortie = []; const titres = []; let h1 = null;
  const inl = (t) => enLigne(t, lienDe, imageDe);
  const suite = { decalage, ids, lienDe, imageDe, prefixeId };
  let i = 0;
  let eli5 = false;
  let nScn = 0;
  const fermerEli5 = () => { if (eli5) { sortie.push('</div>'); eli5 = false; } };

  const liste = (indentBase) => {
    const ordonnee = /^\s*\d+[.)]\s/.test(lignes[i]);
    const items = [];
    while (i < lignes.length) {
      const l = lignes[i];
      const m = l.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
      if (!m) { if (l.trim() === '' && /^(\s*)([-*+]|\d+[.)])\s+/.test(lignes[i + 1] ?? '') ) { i++; continue; } break; }
      const indent = m[1].length;
      if (indent < indentBase) break;
      if (indent > indentBase) { items[items.length - 1] += '\n' + liste(indent); continue; }
      let texte = m[3]; i++;
      while (i < lignes.length && lignes[i].trim() !== '' && !/^(\s*)([-*+]|\d+[.)])\s+/.test(lignes[i]) && /^\s+/.test(lignes[i])) { texte += ' ' + lignes[i].trim(); i++; }
      texte = texte.replace(/^\[ \]\s+/, '☐ ').replace(/^\[[xX]\]\s+/, '☑ ');
      items.push(inl(texte));
    }
    const b = ordonnee ? 'ol' : 'ul';
    return `<${b}>\n${items.map((x) => `<li>${x}</li>`).join('\n')}\n</${b}>`;
  };

  while (i < lignes.length) {
    const l = lignes[i];
    if (l.trim() === '') { i++; continue; }

    // bloc de code
    const f = l.match(/^(\s*)(```+|~~~+)\s*([A-Za-z0-9_-]*)\s*$/);
    if (f) {
      const corps = []; i++;
      while (i < lignes.length && !lignes[i].trim().startsWith(f[2])) corps.push(lignes[i++]);
      i++;
      sortie.push(`<pre${f[3] ? ` data-langage="${escAttr(f[3])}"` : ''}><code>${esc(corps.join('\n'))}</code></pre>`);
      continue;
    }

    // conteneur :::classe titre … :::
    const c = l.match(/^:::\s*([a-z0-9][a-z0-9 -]*?)(?:\s*\|\s*(.*))?\s*$/);
    if (c) {
      fermerEli5();
      const dedans = []; i++; let prof = 1;
      while (i < lignes.length) {
        if (/^:::\s*[a-z0-9]/.test(lignes[i])) prof++;
        else if (/^:::\s*$/.test(lignes[i])) { prof--; if (prof === 0) break; }
        dedans.push(lignes[i++]);
      }
      i++;
      const interieur = mdVersHtml(dedans.join('\n'), suite);
      titres.push(...interieur.titres);
      const classes = c[1].trim();
      // Deux blocs de la charte ont une forme imposee : les puces de decisions et les scenarios.
      if (classes === 'dchips') {
        sortie.push(`<div class="dchips">${dedans.map((x) => x.replace(/^\s*[-*+]\s+/, '').trim()).filter(Boolean).map((x) => `<span>${inl(x)}</span>`).join('')}</div>`);
        continue;
      }
      if (/^scn( contre)?$/.test(classes)) {
        const contre = classes !== 'scn';
        sortie.push(`<div class="${classes}"><span class="n">${contre ? '✗' : ++nScn}</span>${c[2] ? `<b class="q">${inl(c[2])}</b>` : ''}\n${interieur.html}\n</div>`);
        continue;
      }
      if (/^col-(pos|neg)$/.test(classes)) {
        sortie.push(`<div class="${classes}">${c[2] ? `<h4>${classes === 'col-pos' ? '✓' : '⚠'} ${inl(c[2])}</h4>` : ''}\n${interieur.html}\n</div>`);
        continue;
      }
      const titre = c[2] ? (classes.split(' ')[0] === 'eli5' ? `<p class="titre"><span class="pic">🧸</span>${inl(c[2])}</p>\n` : `<p class="titre">${inl(c[2])}</p>\n`) : '';
      if (classes === 'essentiel' && /^<div class="essentiel">[\s\S]*<\/div>$/.test(interieur.html.trim())) sortie.push(interieur.html.trim());
      else sortie.push(`<div class="${escAttr(classes)}">\n${titre}${interieur.html}\n</div>`);
      continue;
    }

    // titre
    const t = l.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (t) {
      fermerEli5();
      const brut = t[1].length;
      if (brut === 1 && decalage === 0 && h1 === null) { h1 = inl(t[2]); i++; continue; }
      const niveau = Math.min(6, brut + decalage);
      const html = inl(t[2]);
      const id = slug(prefixeId + texteNu(html), ids);
      titres.push({ niveau, id, texte: texteNu(html) });
      sortie.push(`<h${niveau} id="${id}">${html}</h${niveau}>`);
      if (/comme si j.avais 5 ans/i.test(texteNu(html))) { sortie.push('<div class="eli5">'); eli5 = true; }
      i++; continue;
    }

    // filet
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { sortie.push('<hr>'); i++; continue; }

    // tableau
    if (/^\s*\|/.test(l) && /^\s*\|?\s*:?-{2,}/.test(lignes[i + 1] ?? '')) {
      const tete = decouperRangee(l); i += 2; const rangs = [];
      while (i < lignes.length && /^\s*\|/.test(lignes[i])) rangs.push(decouperRangee(lignes[i++]));
      sortie.push(`<div class="twrap"><table>\n<thead><tr>${tete.map((h) => `<th scope="col">${inl(h)}</th>`).join('')}</tr></thead>\n<tbody>\n${rangs.map((r) => `<tr>${r.map((x) => `<td>${inl(x)}</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`);
      continue;
    }

    // citation
    if (/^\s*>/.test(l)) {
      const dedans = [];
      while (i < lignes.length && /^\s*>/.test(lignes[i])) dedans.push(lignes[i++].replace(/^\s*>\s?/, ''));
      sortie.push(`<blockquote>\n${mdVersHtml(dedans.join('\n'), suite).html}\n</blockquote>`);
      continue;
    }

    // liste
    if (/^(\s*)([-*+]|\d+[.)])\s+/.test(l)) { sortie.push(liste(l.match(/^(\s*)/)[1].length)); continue; }

    // bloc HTML ecrit tel quel dans le .md
    if (/^\s*<(div|section|figure|table|details|svg|img|p|ul|ol|aside)\b/i.test(l)) {
      const dedans = [];
      while (i < lignes.length && lignes[i].trim() !== '') dedans.push(lignes[i++]);
      sortie.push(dedans.join('\n'));
      continue;
    }

    // paragraphe
    const para = [];
    while (i < lignes.length && lignes[i].trim() !== '' && !/^(#{1,6}\s|```|~~~|:::|\s*>|\s*\|)/.test(lignes[i]) && !/^(\s*)([-*+]|\d+[.)])\s+/.test(lignes[i])) para.push(lignes[i++].trim());
    const texte = inl(para.join(' '));
    if (/^<b>L.essentiel\s*\.?<\/b>/i.test(texte)) sortie.push(`<div class="essentiel">${texte}</div>`);
    else if (/^<img\b[^>]*>$/.test(texte)) sortie.push(`<div class="illu">${texte}</div>`);
    else sortie.push(`<p>${texte}</p>`);
  }
  fermerEli5();
  return { html: sortie.join('\n'), titres, h1 };
}

// ── Rail, sommaire, charpente ───────────────────────────────────────────────────────────────
const pagesDe = (site) => site.rail.flatMap((g) => g.pages);
const cheminDans = (page, arbre) => (arbre === 'publie' ? page.publie : page.depot);

/** Le rail : le meme sur toutes les pages, aux liens et a l'entree courante pres. */
export function railHtml(site, courante, arbre) {
  const lignes = [`<nav class="rail" aria-label="Documentation ${escAttr(site.projet)}">`, `  <p class="rail-titre">Documentation ${esc(site.projet)}</p>`, '  <ul>'];
  for (const g of site.rail) {
    const visibles = g.pages.filter((p) => p.existe && !p.horsRail);
    if (!visibles.length) continue;
    lignes.push(`    <li class="rail-grp">${esc(g.groupe)}</li>`);
    for (const p of visibles) {
      const ici = p === courante;
      lignes.push(`    <li><a href="${escAttr(lienRelatif(cheminDans(courante, arbre), cheminDans(p, arbre)))}"${ici ? ' aria-current="page"' : ''}>${esc(p.titre)}</a></li>`);
    }
  }
  lignes.push('  </ul>', '</nav>');
  return lignes.join('\n');
}

/** Le sommaire de la page : ses titres de niveau 2 et 3, et rien d'autre. */
export function tocHtml(titres) {
  const vus = titres.filter((t) => t.niveau === 2 || t.niveau === 3);
  if (vus.filter((t) => t.niveau === 2).length < 2) return '';
  const li = vus.map((t) => `      <li class="${t.niveau === 2 ? 'grp' : 'sub'}"><a href="#${t.id}">${esc(t.texte)}</a></li>`).join('\n');
  return `<aside class="nav-wrap" aria-label="Sommaire de la page">\n  <details class="toc" open>\n    <summary>Sur cette page</summary>\n    <ol>\n${li}\n    </ol>\n  </details>\n</aside>`;
}

/** La charpente complete. Tout ce qui est passe en « Html » est deja du HTML. */
export function pageHtml({ langue = 'fr', titreOnglet, source, css, surtitre, h1Html, chapoHtml = '', meta = [], bandeauHtml = '', rail, corpsHtml, toc = '', pied, date }) {
  return `<!doctype html>
<html lang="${escAttr(langue)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titreOnglet)}</title>
<!-- Jumeau HTML de ${esc(source)} — le .md fait foi. Fabrique le ${date} par fabriquer-page.mjs. Page autonome : aucune ressource externe. Ne pas corriger ici : corriger le .md et refabriquer. -->
<style>
${css}
</style>
<style>${CSS_AJOUTS}</style>
</head>
<body>
<a class="saut" href="#corps">Aller au contenu</a>
<div class="page">

<header class="doc" id="haut">
  <p class="surtitre">${esc(surtitre)}</p>
  <h1>${h1Html}</h1>
${chapoHtml ? `  <p class="chapo">${chapoHtml}</p>\n` : ''}${meta.length ? `  <ul class="meta">\n${meta.map((m) => `    <li>${m}</li>`).join('\n')}\n  </ul>\n` : ''}</header>

${bandeauHtml}

${rail}

<main class="contenu" id="corps">

${corpsHtml}

</main>

${toc}

<footer class="doc">
  <p>${pied}</p>
</footer>

</div>
</body>
</html>
`;
}

// ── Manifeste du site ───────────────────────────────────────────────────────────────────────
const MODELE = {
  projet: 'NomDuProjet',
  langue: 'fr',
  decideur: 'Nom de la personne qui decide',
  racine: 'docs',
  publier: '../00-PRESENTATION/01-DOCUMENTATION',
  rail: [
    { groupe: "Vue d'ensemble", pages: [{ titre: 'La documentation du projet', depot: 'docs/index.html', index: true }] },
    { groupe: 'Architecture', pages: [
      { titre: "Les decisions d'architecture", depot: 'docs/adr/INDEX.html', md: ['docs/adr/0001-exemple.md'], nature: "Decisions d'architecture", description: 'Une phrase qui dit ce que le lecteur y trouve.' },
    ] },
    { groupe: 'Produit', pages: [
      { titre: 'Cadrage de la fonctionnalite X', depot: 'docs/features/x/scope.html', md: 'docs/features/x/scope.md', description: 'Une phrase.' },
      { titre: 'Journal des modifications', depot: 'CHANGELOG.html', publie: 'CHANGELOG.html', md: 'CHANGELOG.md', description: 'Une phrase.' },
    ] },
  ],
};

function lireSite(cheminSite) {
  if (!existsSync(cheminSite)) throw new Error(`manifeste introuvable : ${cheminSite}. Le creer avec : node fabriquer-page.mjs modele > ${cheminSite}`);
  const site = JSON.parse(readFileSync(cheminSite, 'utf8'));
  const depot = process.cwd();
  for (const k of ['projet', 'rail']) if (!site[k]) throw new Error(`manifeste : cle « ${k} » absente`);
  site.langue ??= 'fr'; site.racine ??= 'docs';
  if (!site.publier) {
    const cf = join(depot, 'coding-factory.json');
    if (existsSync(cf)) site.publier = JSON.parse(readFileSync(cf, 'utf8'))?.documentation?.publier;
  }
  const vus = new Set();
  for (const p of pagesDe(site)) {
    if (!p.titre || !p.depot) throw new Error(`manifeste : une page sans « titre » ou sans « depot »`);
    if (vus.has(p.depot)) throw new Error(`manifeste : ${p.depot} est declare deux fois`);
    vus.add(p.depot);
    if (!p.publie) {
      const prefixe = site.racine.replace(/\/+$/, '') + '/';
      if (!p.depot.startsWith(prefixe)) throw new Error(`manifeste : ${p.depot} vit hors de « ${site.racine} » ; lui donner sa place publiee avec « publie »`);
      p.publie = p.depot.slice(prefixe.length);
    }
    p.sources = p.md ? [].concat(p.md) : [];
    for (const s of p.sources) if (!existsSync(join(depot, s))) throw new Error(`manifeste : source absente ${s} (page ${p.depot})`);
    if (p.corps && !existsSync(join(depot, p.corps))) throw new Error(`manifeste : corps absent ${p.corps}`);
    p.fabriquee = Boolean(p.index || p.sources.length || p.corps);
    // Une page qu'on ne fabrique pas (cahier de recette, maquette) doit deja exister pour entrer au rail.
    p.existe = p.fabriquee || existsSync(join(depot, p.depot));
  }
  return { site, depot };
}

// Les en-tetes s'ecrivent sans accent (voir project-file-conventions) ; la page, elle, les affiche.
const LIBELLES = { accepte: 'Accepté', propose: 'Proposé', deprecie: 'Déprécié', eleve: 'élevé', brouillon: 'Brouillon', pret: 'Prêt', livre: 'Livré', lance: 'Lancé' };
const libelle = (v) => LIBELLES[String(v).toLowerCase()] ?? String(v).replace(/^remplace-par-/i, 'Remplacé par ');
const BADGE_STATUT = [[/^accept/i, 'accepte'], [/^propos/i, 'propose'], [/^(deprec|remplac|perim)/i, 'peremption']];
const badgeStatut = (s) => { const c = BADGE_STATUT.find(([re]) => re.test(s))?.[1]; return `<span class="badge${c ? ' ' + c : ''}">${esc(libelle(s))}</span>`; };
const badgeCout = (c) => `<span class="badge ${/^elev/i.test(c) ? 'eleve' : /^faible/i.test(c) ? 'faible' : ''}">Sortie&nbsp;: ${esc(libelle(c))}</span>`;
const numeroDe = (entete, source) => (entete.id ? String(entete.id) : (basename(source).match(/^(\d{3,4})/)?.[1] ?? ''));
const dateDe = (chemin) => statSync(chemin).mtime.toISOString().slice(0, 10);

function fabriquerPage(site, depot, page, arbre, css, aujourdhui) {
  const moi = cheminDans(page, arbre);
  // Un lien vers un autre document du site se recalcule dans chaque arbre ; un lien vers un .md
  // qui n'a pas de page devient du texte dans l'arbre publie, ou il ne menerait nulle part.
  const lienDe = (source) => (cible) => {
    if (/^([a-z]+:|#|\/\/)/i.test(cible)) return cible;
    const [chemin, ancre = ''] = cible.split('#');
    const absolu = versSlash(relative(depot, resolve(depot, dirname(source), chemin)));
    const html = absolu.replace(/\.md$/i, '.html');
    const visee = pagesDe(site).find((p) => p.depot === html || p.depot.toLowerCase() === html.toLowerCase() || p.sources.includes(absolu));
    if (visee) {
      let cible2 = ancre;
      if (!cible2 && visee.sources.length > 1 && visee.sources.includes(absolu)) {
        // Meme calcul que la page visee : numero du document, puis son titre.
        const { entete, corps } = lireEntete(readFileSync(join(depot, absolu), 'utf8'));
        const h1 = corps.match(/^#\s+(.*?)\s*#*\s*$/m)?.[1];
        const num = numeroDe(entete, absolu);
        if (h1) cible2 = slug((num ? `${num}-` : '') + texteNu(enLigne(h1)));
      }
      return lienRelatif(moi, cheminDans(visee, arbre)) + (cible2 ? '#' + cible2 : '');
    }
    if (arbre === 'publie') return null;
    return lienRelatif(page.depot, absolu) + (ancre ? '#' + ancre : '');
  };

  // Une image vit DANS la page : un fichier voisin est encode, une adresse du reseau est refusee.
  const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };
  const imageDe = (source) => (src) => {
    if (/^data:/i.test(src)) return src;
    if (/^([a-z]+:|\/\/)/i.test(src)) throw new Error(`${source} : image liee au reseau (${src}). Une page n'a aucune ressource externe.`);
    const fichier = resolve(depot, dirname(source), src);
    const type = TYPES[src.split('.').pop().toLowerCase()];
    if (!existsSync(fichier) || !type) throw new Error(`${source} : image introuvable ou de type inconnu (${src})`);
    return `data:${type};base64,${readFileSync(fichier).toString('base64')}`;
  };

  let h1Html; let corpsHtml; let titres = []; let meta = []; let bandeauHtml = ''; let chapoHtml = page.chapo ? esc(page.chapo) : '';
  const ids = new Set(['haut', 'corps']);

  if (page.index) {
    h1Html = esc(page.titre);
    const tuiles = pagesDe(site).filter((p) => p !== page).map((p) => {
      const dedans = `<h3>${esc(p.titre)}</h3>${p.description ? `\n    <p>${esc(p.description)}</p>` : ''}`;
      if (!p.existe) return `  <div class="carte a-venir">${dedans}\n    <span class="badge">À venir</span></div>`;
      const maj = p.sources.length ? Math.max(...p.sources.map((s) => statSync(join(depot, s)).mtimeMs)) : statSync(join(depot, p.corps ?? p.depot)).mtimeMs;
      return `  <a class="carte" href="${escAttr(lienRelatif(moi, cheminDans(p, arbre)))}">${dedans}\n    <span class="badges"><span class="badge">Mis à jour le ${new Date(maj).toISOString().slice(0, 10)}</span>${p.etat ? ' ' + badgeStatut(p.etat) : ''}</span></a>`;
    });
    corpsHtml = `<div class="cartes">\n${tuiles.join('\n')}\n</div>`;
    meta = [`<b>${pagesDe(site).filter((p) => p !== page && p.existe).length} documents</b>`, ...(site.decideur ? [`Décideur&nbsp;: <b>${esc(site.decideur)}</b>`] : []), 'Les <code>.md</code> font foi'];
  } else if (page.corps) {
    h1Html = esc(page.titre);
    corpsHtml = readFileSync(join(depot, page.corps), 'utf8');
    for (const m of corpsHtml.matchAll(/<h([23])\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g)) titres.push({ niveau: +m[1], id: m[2], texte: texteNu(m[3]) });
    meta = [...(site.decideur ? [`Décideur&nbsp;: <b>${esc(site.decideur)}</b>`] : [])];
  } else if (page.sources.length === 1) {
    const source = page.sources[0];
    const { entete, corps } = lireEntete(readFileSync(join(depot, source), 'utf8'));
    const r = mdVersHtml(corps, { ids, lienDe: lienDe(source), imageDe: imageDe(source) });
    h1Html = r.h1 ?? esc(entete.titre ?? page.titre);
    corpsHtml = r.html; titres = r.titres;
    const decideurs = [].concat(entete.decideurs ?? site.decideur ?? []).filter(Boolean);
    meta = [...(entete.date ? [`<b>${esc(entete.date)}</b>`] : []), ...(decideurs.length ? [`Décideur&nbsp;: <b>${esc(decideurs.join(', '))}</b>`] : []), `Le <code>.md</code> fait foi`];
    if (entete.statut) bandeauHtml = `<div class="bandeau${/^accept/i.test(entete.statut) ? ' ok' : ''}"><b>Statut&nbsp;: ${esc(libelle(entete.statut))}.</b></div>`;
  } else {
    // Plusieurs .md sur une page : une tuile par document, puis chaque document en section.
    h1Html = esc(page.titre);
    const tuiles = []; const sections = []; const dates = [];
    for (const source of page.sources) {
      const { entete, corps } = lireEntete(readFileSync(join(depot, source), 'utf8'));
      const num = numeroDe(entete, source);
      const r = mdVersHtml(corps, { decalage: 1, ids, lienDe: lienDe(source), imageDe: imageDe(source), prefixeId: num ? `${num}-` : '' });
      const titre = r.h1 ?? '';
      const premier = r.titres.find((t) => t.niveau === 2);
      if (!premier) throw new Error(`${source} : aucun titre de niveau 1, la page ne peut pas le ranger`);
      titres.push(...r.titres);
      if (entete.date) dates.push(entete.date);
      const badges = [entete.statut ? badgeStatut(entete.statut) : '', entete['cout-de-sortie'] ? badgeCout(entete['cout-de-sortie']) : ''].filter(Boolean).join(' ');
      tuiles.push(`  <a class="carte" href="#${premier.id}">${num ? `<span class="num">${esc(num)}</span>` : ''}<h3>${esc(premier.texte)}</h3>${badges ? `\n    <span class="badges">${badges}</span>` : ''}</a>`);
      sections.push(r.html + (titre ? '' : ''));
    }
    const idVue = slug("Vue d'ensemble", ids);
    titres.unshift({ niveau: 2, id: idVue, texte: "Vue d'ensemble" });
    corpsHtml = `<h2 id="${idVue}">Vue d'ensemble</h2>\n<div class="cartes">\n${tuiles.join('\n')}\n</div>\n\n${sections.join('\n\n')}`;
    dates.sort();
    meta = [`<b>${page.sources.length} documents</b>${dates.length ? `&nbsp;· du ${esc(dates[0])} au ${esc(dates[dates.length - 1])}` : ''}`, ...(site.decideur ? [`Décideur&nbsp;: <b>${esc(site.decideur)}</b>`] : []), 'Les <code>.md</code> font foi'];
  }

  const source = page.index ? 'site.json' : page.corps ?? page.sources.join(', ');
  return pageHtml({
    langue: site.langue,
    titreOnglet: `${texteNu(h1Html)} — ${site.projet}`,
    source, css,
    surtitre: [site.projet, page.nature ?? (page.index ? 'Documentation' : null), 'Coding Factory'].filter(Boolean).join(' · '),
    h1Html, chapoHtml, meta, bandeauHtml,
    rail: railHtml(site, page, arbre),
    corpsHtml, toc: tocHtml(titres),
    pied: `${esc(site.projet)} · Généré depuis ${page.sources.length > 1 ? 'les fichiers' : 'le fichier'} <code>.md</code>, qui ${page.sources.length > 1 ? 'font' : 'fait'} foi · ${aujourdhui}`,
    date: aujourdhui,
  });
}

// ── Controle ────────────────────────────────────────────────────────────────────────────────
/** Compte les mots phrase par phrase, bloc par bloc : jamais sur la page aplatie. */
// La feuille collee parle de <main> dans ses commentaires : on ne cherche qu'apres <body>.
const corpsDe = (html) => html.slice(Math.max(0, html.indexOf('<body>'))).match(/<main[\s\S]*?<\/main>/)?.[0] ?? '';

export function phrasesLongues(html, max = 20) {
  const corps = corpsDe(html);
  const sansCode = corps.replace(/<pre[\s\S]*?<\/pre>/g, '').replace(/<code[\s\S]*?<\/code>/g, ' code ');
  const trop = [];
  for (const m of sansCode.matchAll(/<(p|li|h[1-6]|td|th|summary|dd|dt)\b[^>]*>([\s\S]*?)(?=<\/\1>|<(?:p|li|h[1-6]|td|th|ul|ol|div|table)\b)/g)) {
    for (const phrase of texteNu(m[2]).split(/(?<=[.!?…])\s+|\s*[;:]\s+(?=[A-ZÀ-Ý«])/)) {
      const mots = phrase.trim().split(/\s+/).filter((x) => /[A-Za-zÀ-ÿ0-9]/.test(x));
      if (mots.length > max) trop.push({ mots: mots.length, texte: phrase.trim().slice(0, 110) });
    }
  }
  return trop;
}

function verifierPage(racine, chemin) {
  const erreurs = []; const fichier = join(racine, chemin);
  if (!existsSync(fichier)) return { erreurs: [`page absente : ${chemin}`], longues: [] };
  const html = readFileSync(fichier, 'utf8');
  const page = html.slice(Math.max(0, html.indexOf('<body>')));
  if (!/^<!doctype html>/i.test(html)) erreurs.push('prologue <!doctype html> absent');
  if (!/<html[^>]*\blang="[a-z-]+"/i.test(html)) erreurs.push('attribut de langue absent');
  if (!/@font-face/.test(html)) erreurs.push('polices absentes de la page');
  if (/<link\b[^>]*rel="stylesheet"|<script\b[^>]*\bsrc=|\bsrc="https?:/i.test(html)) erreurs.push('ressource externe liee');
  if (!/<a class="saut" href="#corps">/.test(page) || !/<main[^>]*\bid="corps"/.test(page)) erreurs.push("lien d'evitement ou cible « corps » absent");
  const ids = new Set([...page.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of page.matchAll(/<(?:nav class="rail"|aside class="nav-wrap")[\s\S]*?<\/(?:nav|aside)>/g)) {
    const rail = m[0].startsWith('<nav');
    for (const a of m[0].matchAll(/href="([^"]+)"/g)) {
      const cible = a[1];
      if (rail) {
        if (cible.startsWith('#')) erreurs.push(`rail : ancrage interdit ${cible}`);
        else if (!existsSync(resolve(dirname(fichier), cible))) erreurs.push(`rail : lien mort ${cible}`);
      } else if (!cible.startsWith('#') || !ids.has(cible.slice(1))) erreurs.push(`sommaire : cible absente ${cible}`);
    }
  }
  for (const a of corpsDe(html).matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
    const cible = a[1];
    if (/^([a-z]+:|\/\/)/i.test(cible)) continue;
    if (cible.startsWith('#')) { if (!ids.has(cible.slice(1))) erreurs.push(`lien interne mort ${cible}`); continue; }
    if (!existsSync(resolve(dirname(fichier), cible.split('#')[0]))) erreurs.push(`lien mort ${cible}`);
  }
  return { erreurs, longues: phrasesLongues(html) };
}

function verifier(site, depot, { strict = false, publication = true } = {}) {
  let nbErreurs = 0; let nbLongues = 0;
  const arbres = [['depot', depot]];
  if (publication && site.publier) arbres.push(['publie', resolve(depot, site.publier)]);
  for (const [arbre, racine] of arbres) {
    for (const p of pagesDe(site).filter((x) => x.fabriquee)) {
      const { erreurs, longues } = verifierPage(racine, cheminDans(p, arbre));
      for (const e of erreurs) { console.log(`ERREUR  [${arbre}] ${cheminDans(p, arbre)} : ${e}`); nbErreurs++; }
      if (arbre === 'depot') for (const l of longues) { console.log(`PHRASE  ${p.depot} : ${l.mots} mots — « ${l.texte}… »`); nbLongues++; }
    }
  }
  console.log(`\nControle : ${nbErreurs} erreur(s), ${nbLongues} phrase(s) de plus de 20 mots.`);
  if (nbLongues) console.log('Une phrase longue se corrige dans le .md, puis on refabrique.');
  return nbErreurs > 0 || (strict && nbLongues > 0) ? 1 : 0;
}

// ── Commandes ───────────────────────────────────────────────────────────────────────────────
function tout(site, depot, { publication }) {
  const css = lireFeuille();
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const arbres = [['depot', depot]];
  if (publication) {
    if (!site.publier) throw new Error('PUBLICATION IMPOSSIBLE : ni « publier » dans le manifeste, ni documentation.publier dans coding-factory.json. Demander le chemin, ou relancer avec --sans-publication en le disant dans le rapport.');
    arbres.push(['publie', resolve(depot, site.publier)]);
  }
  let n = 0;
  // L'index en dernier : sa date de mise a jour lit les pages deja fabriquees.
  const ordre = [...pagesDe(site).filter((p) => p.fabriquee && !p.index), ...pagesDe(site).filter((p) => p.index)];
  for (const [arbre, racine] of arbres) {
    for (const p of ordre) {
      const fichier = join(racine, cheminDans(p, arbre));
      mkdirSync(dirname(fichier), { recursive: true });
      writeFileSync(fichier, fabriquerPage(site, depot, p, arbre, css, aujourdhui));
      n++;
    }
    // Une page qu'on ne fabrique pas se publie par copie : son HTML est la source.
    if (arbre === 'publie') for (const p of pagesDe(site).filter((x) => !x.fabriquee && x.existe)) {
      const fichier = join(racine, p.publie);
      mkdirSync(dirname(fichier), { recursive: true });
      writeFileSync(fichier, readFileSync(join(depot, p.depot)));
    }
  }
  console.log(`${n} page(s) ecrite(s) dans ${arbres.length} arbre(s).`);
  for (const p of pagesDe(site).filter((x) => !x.existe)) console.log(`A VENIR  ${p.depot} : annoncee dans l'index, absente du rail.`);
  if (!publication) console.log('PUBLICATION NON FAITE (--sans-publication) : le dire dans le rapport.');
  return verifier(site, depot, { publication });
}

function main(argv) {
  const [commande, ...reste] = argv;
  const opt = (nom) => { const i = reste.indexOf(nom); return i >= 0 ? reste[i + 1] : undefined; };
  const a = (nom) => reste.includes(nom);
  if (commande === 'modele') { console.log(JSON.stringify(MODELE, null, 2)); return 0; }
  if (commande !== 'tout' && commande !== 'verifier') {
    console.log('Usage : node fabriquer-page.mjs tout|verifier [--site docs/site.json] [--sans-publication] [--strict]\n        node fabriquer-page.mjs modele > docs/site.json\nA lancer depuis la racine du depot.');
    return commande ? 2 : 0;
  }
  const { site, depot } = lireSite(resolve(opt('--site') ?? 'docs/site.json'));
  if (commande === 'tout') return tout(site, depot, { publication: !a('--sans-publication') });
  return verifier(site, depot, { strict: a('--strict'), publication: !a('--sans-publication') });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(`ARRET : ${e.message}`); process.exitCode = 2; }
}
