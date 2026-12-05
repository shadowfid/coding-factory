#!/usr/bin/env node
// clore-worktrees.mjs — etat des lieux et archivage des worktrees de chantier (skill worktrees).
//
//   node clore-worktrees.mjs etat [--root <depot>]
//   node clore-worktrees.mjs archiver <chemin> [--root <depot>] [--garder <c>]... [--jeter <c>]...
//
// CE SCRIPT NE RETIRE JAMAIS RIEN. Il n'appelle ni `git worktree remove`, ni `prune`, ni `rm`,
// ni `fetch`. Il n'ecrit que dans le dossier d'archives. Le retrait reste une commande que le
// driver lance lui-meme, une par worktree, apres l'accord de l'utilisateur.
//
// Sortie : 0 = fait (ou rien a faire) ; 2 = refus (l'etat ou un controle l'interdit) ; 1 = erreur.
// Node 18 ou plus, aucune dependance.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const JETABLES = [
  "bin", "obj", "TestResults", "node_modules", "dist", ".next", "coverage", "__pycache__", ".DS_Store",
];
const PREUVES = ".unlazy";
const PROPOSABLES = new Set(["INTEGRE", "INTEGRE-AUTREMENT"]);

class Refus extends Error {}

function git(cwd, args, { ok = [0] } = {}) {
  const r = spawnSync("git", ["-C", cwd, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new Error("git introuvable : " + r.error.message);
  if (!ok.includes(r.status)) {
    throw new Error("git " + args.join(" ") + " a echoue (" + r.status + ") : " + (r.stderr || "").trim());
  }
  return { code: r.status, out: r.stdout };
}

function reel(p) {
  try { return fs.realpathSync(p); } catch { return path.resolve(p); }
}

function dedans(enfant, parent) {
  const rel = path.relative(parent, enfant);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

// --- Lecture du depot ---------------------------------------------------------------------------

export function lireWorktrees(depuis) {
  const { out } = git(depuis, ["worktree", "list", "--porcelain"]);
  const liste = [];
  let w = null;
  for (const ligne of out.split("\n")) {
    if (ligne.startsWith("worktree ")) { w = { chemin: ligne.slice(9) }; liste.push(w); }
    else if (!w) continue;
    else if (ligne.startsWith("HEAD ")) w.head = ligne.slice(5);
    else if (ligne.startsWith("branch ")) w.branche = ligne.slice(7).replace(/^refs\/heads\//, "");
    else if (ligne === "detached") w.detache = true;
    else if (ligne === "bare") w.nu = true;
    else if (ligne.startsWith("locked")) { w.verrou = true; w.raisonVerrou = ligne.slice(7).trim(); }
    else if (ligne.startsWith("prunable")) w.disparu = true;
  }
  return liste;
}

export function lireReglages(principal) {
  let cfg = {};
  try {
    const brut = JSON.parse(fs.readFileSync(path.join(principal, "coding-factory.json"), "utf8"));
    if (brut && typeof brut.worktrees === "object" && brut.worktrees) cfg = brut.worktrees;
  } catch { /* fichier absent ou illisible : les defauts */ }
  const texte = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const abs = (p) => path.resolve(principal, p);
  const dossier = abs(texte(cfg.dossier) || path.join("..", path.basename(principal) + "-wt"));
  const archives = texte(cfg.archives) ? abs(texte(cfg.archives)) : path.join(dossier, "_archives-unlazy");
  const jetables = Array.isArray(cfg.jetables) ? cfg.jetables.filter((x) => typeof x === "string" && x.trim()) : [];
  return { dossier, archives, jetables, integration: texte(cfg.integration) };
}

function resoudreIntegration(principal, voulue) {
  const existe = (ref) => git(principal, ["rev-parse", "--verify", "--quiet", ref + "^{commit}"], { ok: [0, 1] }).code === 0;
  if (voulue) {
    if (!existe(voulue)) throw new Error("la reference d'integration « " + voulue + " » (cle worktrees.integration) n'existe pas dans ce depot");
    return voulue;
  }
  if (existe("main")) return "main";
  if (existe("master")) return "master";
  throw new Error("ni « main » ni « master » : renseigner worktrees.integration dans coding-factory.json");
}

// --- Etat d'un worktree -------------------------------------------------------------------------

// Un worktree est neuf si sa tete n'a jamais bouge depuis son ouverture : toutes les lignes de son
// journal de tete portent le meme commit. Un journal vide (expire) ne prouve rien : pas neuf.
function estNeuf(chemin) {
  try {
    const f = git(chemin, ["rev-parse", "--git-path", "logs/HEAD"]).out.trim();
    const lignes = fs.readFileSync(path.resolve(chemin, f), "utf8").split("\n").filter(Boolean);
    if (!lignes.length) return false;
    return new Set(lignes.map((l) => l.split(" ")[1])).size === 1;
  } catch { return false; }
}

// Processus dont le dossier courant est dans un worktree. Rapide : une seule commande pour tous.
function dossiersCourants() {
  const r = spawnSync("lsof", ["-a", "-d", "cwd", "-F", "pcn"], { encoding: "utf8", timeout: 20000, maxBuffer: 64 * 1024 * 1024 });
  if (r.error || typeof r.stdout !== "string" || !r.stdout) return null;
  const procs = [];
  let p = null;
  for (const l of r.stdout.split("\n")) {
    if (l[0] === "p") { p = { pid: Number(l.slice(1)) }; procs.push(p); }
    else if (p && l[0] === "c") p.cmd = l.slice(1);
    else if (p && l[0] === "n") p.cwd = l.slice(1);
  }
  // Chemins reels calcules une seule fois : plusieurs milliers de processus, souvent le meme dossier.
  const reels = new Map();
  const vrai = (d) => { if (!reels.has(d)) reels.set(d, reel(d)); return reels.get(d); };
  return procs.filter((x) => x.cwd && x.pid !== process.pid).map((x) => ({ ...x, cwd: vrai(x.cwd) }));
}

// Fichiers ouverts sous un worktree : plus lent, reserve a `archiver`.
function fichiersOuverts(chemin) {
  const r = spawnSync("lsof", ["+D", chemin, "-F", "pc"], { encoding: "utf8", timeout: 30000, maxBuffer: 64 * 1024 * 1024 });
  if (r.error) return null;                       // lsof absent, ou delai depasse
  const cmds = [];
  let pid = null;
  for (const l of (r.stdout || "").split("\n")) {
    if (l[0] === "p") pid = Number(l.slice(1));
    else if (l[0] === "c" && pid !== process.pid) cmds.push(l.slice(1) + " (" + pid + ")");
  }
  return cmds;
}

function integration(principal, ref, w) {
  if (git(principal, ["merge-base", "--is-ancestor", w.head, ref], { ok: [0, 1] }).code === 0) return ["INTEGRE", ""];
  if (w.detache) return ["EN-COURS", "HEAD detache : aucune branche ne garde ce travail"];
  const r = spawnSync("git", ["-C", principal, "merge-tree", "--write-tree", ref, w.head], { encoding: "utf8" });
  if (r.status === 1) return ["NON-PROUVE", "la reference a modifie les memes lignes depuis : fusion ni prouvee ni exclue"];
  if (r.status !== 0) return ["NON-PROUVE", "git merge-tree indisponible (git 2.38 ou plus requis)"];
  const arbre = (r.stdout || "").split("\n")[0].trim();
  const arbreRef = git(principal, ["rev-parse", ref + "^{tree}"]).out.trim();
  if (arbre === arbreRef) return ["INTEGRE-AUTREMENT", "squash ou reprise de commits : fusionner n'apporterait plus rien"];
  const n = git(principal, ["rev-list", "--count", ref + ".." + w.head]).out.trim();
  return ["EN-COURS", n + " commit(s) non integre(s)"];
}

// `completPour` : le worktree dont on verifie aussi les fichiers ouverts (plus lent, un seul a la fois).
export function examiner(depuis, { completPour = null } = {}) {
  const racine = git(depuis, ["rev-parse", "--show-toplevel"]).out.trim();
  const tous = lireWorktrees(racine);
  if (!tous.length || tous[0].nu) throw new Error("depot nu ou sans checkout principal");
  const principal = reel(tous[0].chemin);
  const reglages = lireReglages(principal);
  const ref = resoudreIntegration(principal, reglages.integration);
  const dossier = reel(reglages.dossier);
  const ici = reel(process.cwd());
  const courants = dossiersCourants();
  const lignes = tous.map((w, i) => {
    const chemin = reel(w.chemin);
    const base = { ...w, chemin, nom: path.basename(chemin) };
    if (i === 0) return { ...base, etat: "PRINCIPAL", detail: "le checkout principal n'est jamais candidat" };
    if (w.disparu) return { ...base, etat: "DISPARU", detail: "le dossier n'existe plus ; git en garde la trace" };
    if (!dedans(chemin, dossier)) return { ...base, etat: "HORS-DOSSIER", detail: "hors du dossier des worktrees de chantier" };
    if (dedans(ici, chemin)) return { ...base, etat: "COURANT", detail: "tu travailles dedans" };
    if (w.verrou) return { ...base, etat: "VERROUILLE", detail: "garde" + (w.raisonVerrou ? " : " + w.raisonVerrou : "") };
    const sale = git(chemin, ["status", "--porcelain"]).out.split("\n").filter(Boolean);
    if (sale.length) return { ...base, etat: "SALE", detail: sale.length + " fichier(s) modifie(s) ou non suivi(s)" };
    if (courants === null) return { ...base, etat: "OCCUPATION-INCONNUE", detail: "lsof indisponible : impossible de dire si un processus y travaille" };
    const occupants = courants.filter((p) => dedans(p.cwd, chemin)).map((p) => (p.cmd || "?") + " (" + p.pid + ")");
    if (occupants.length) return { ...base, etat: "OCCUPE", detail: "processus : " + occupants.slice(0, 4).join(", ") };
    if (completPour && chemin === completPour) {
      const ouverts = fichiersOuverts(chemin);
      if (ouverts === null) return { ...base, etat: "OCCUPATION-INCONNUE", detail: "lsof n'a pas repondu a temps" };
      if (ouverts.length) return { ...base, etat: "OCCUPE", detail: "fichiers ouverts par : " + [...new Set(ouverts)].slice(0, 4).join(", ") };
    }
    if (estNeuf(chemin)) return { ...base, etat: "NEUF", detail: "ouvert, aucun commit : rien a clore" };
    const [etat, detail] = integration(principal, ref, w);
    return { ...base, etat, detail };
  });
  return { principal, reglages: { ...reglages, dossier }, ref, refCommit: git(principal, ["rev-parse", "--short", ref]).out.trim(), lignes };
}

// --- Commande : etat ----------------------------------------------------------------------------

function poids(dossier) {
  let fichiers = 0, octets = 0, entrees = 0;
  const marche = (d, niveau) => {
    let noms;
    try { noms = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const n of noms) {
      const p = path.join(d, n.name);
      if (niveau === 0 && n.isDirectory()) entrees++;
      if (n.isDirectory()) marche(p, niveau + 1);
      else { fichiers++; try { octets += fs.lstatSync(p).size; } catch { /* ignore */ } }
    }
  };
  marche(dossier, 0);
  return { entrees, fichiers, octets };
}

function cmdEtat(depuis) {
  const e = examiner(depuis);
  console.log("Depot : " + e.principal);
  console.log("Dossier des worktrees : " + e.reglages.dossier + (fs.existsSync(e.reglages.dossier) ? "" : " (absent)"));
  console.log("Reference d'integration : " + e.ref + " (" + e.refCommit + ") — non mise a jour par ce script");
  console.log("");
  const larg = Math.max(...e.lignes.map((l) => l.etat.length));
  for (const l of e.lignes) {
    const br = l.branche || (l.detache ? "(HEAD detache " + (l.head || "").slice(0, 8) + ")" : "?");
    console.log(l.etat.padEnd(larg) + "  " + l.chemin + "  [" + br + "]" + (l.detail ? "  — " + l.detail : ""));
  }
  const aClore = e.lignes.filter((l) => PROPOSABLES.has(l.etat));
  console.log("");
  console.log(aClore.length + " worktree(s) a proposer a l'utilisateur pour cloture" + (aClore.length ? " : " + aClore.map((l) => l.nom).join(", ") : ""));
  if (fs.existsSync(e.reglages.archives)) {
    const p = poids(e.reglages.archives);
    console.log("Archives : " + e.reglages.archives + " — " + p.entrees + " entree(s), " + p.fichiers + " fichier(s), " + (p.octets / 1048576).toFixed(1) + " Mo");
  } else {
    console.log("Archives : " + e.reglages.archives + " (aucune pour l'instant)");
  }
  console.log("ETAT OK — rien n'a ete modifie");
}

// --- Commande : archiver ------------------------------------------------------------------------

function normal(rel) { return rel.replace(/\\/g, "/").replace(/\/+$/, ""); }

function lireIgnores(chemin) {
  const { out } = git(chemin, ["status", "--porcelain", "--ignored", "-z"]);
  return out.split("\0").filter((x) => x.startsWith("!! ")).map((x) => normal(x.slice(3)));
}

export function trier(ignores, jetablesProjet = []) {
  const jet = new Set([...JETABLES, ...jetablesProjet.map(normal)]);
  const tri = { preuves: [], jetable: [], reste: [] };
  for (const rel of ignores) {
    const segments = rel.split("/");
    if (segments[0] === PREUVES) tri.preuves.push(rel);
    else if (jet.has(rel) || segments.some((s) => jet.has(s))) tri.jetable.push(rel);
    else tri.reste.push(rel);
  }
  return tri;
}

function controlerSecrets(cible) {
  // Rapport sur la sortie standard : aucun fichier temporaire a creer ni a supprimer.
  const r = spawnSync("gitleaks", ["dir", "--no-banner", "--redact", "--exit-code", "1", "--report-format", "json", "--report-path", "-", cible], { encoding: "utf8", timeout: 300000, maxBuffer: 64 * 1024 * 1024 });
  let trouves = null;
  try { trouves = JSON.parse(r.stdout); } catch { /* pas de rapport lisible */ }
  if (r.error) throw new Refus("controle des secrets impossible : gitleaks est introuvable ou n'a pas repondu. Rien n'est copie.");
  if (r.status === 0) return;
  if (r.status === 1) {
    // Jamais la valeur : seulement le fichier et la regle.
    const lignes = Array.isArray(trouves) ? [...new Set(trouves.map((t) => "  - " + t.File + " (regle " + t.RuleID + ")"))] : ["  - (rapport illisible)"];
    throw new Refus("gitleaks signale " + lignes.length + " emplacement(s) dans " + cible + ". Rien n'est copie, rien n'est a retirer.\n" + lignes.join("\n") + "\nMontre ces chemins a l'utilisateur. Jamais les valeurs.");
  }
  throw new Refus("controle des secrets impossible : gitleaks a rendu le code " + r.status + ". Rien n'est copie.");
}

// Liste des fichiers d'une source, sans __pycache__. Les liens restent des liens : jamais suivis.
function inventaire(racine, rel, acc = []) {
  const abs = path.join(racine, rel);
  const st = fs.lstatSync(abs);
  if (st.isSymbolicLink()) acc.push({ rel, type: "lien", cible: fs.readlinkSync(abs) });
  else if (st.isDirectory()) {
    if (path.basename(abs) === "__pycache__") return acc;
    acc.push({ rel, type: "dossier" });
    for (const n of fs.readdirSync(abs).sort()) inventaire(racine, path.join(rel, n), acc);
  } else if (st.isFile()) acc.push({ rel, type: "fichier", mode: st.mode });
  else acc.push({ rel, type: "special" });
  return acc;
}

function empreinte(fichier) {
  return createHash("sha256").update(fs.readFileSync(fichier)).digest("hex");
}

function copier(racine, items, dest) {
  for (const it of items) {
    const de = path.join(racine, it.rel), vers = path.join(dest, it.rel);
    fs.mkdirSync(path.dirname(vers), { recursive: true, mode: 0o700 });
    if (it.type === "dossier") fs.mkdirSync(vers, { recursive: true, mode: 0o700 });
    else if (it.type === "lien") fs.symlinkSync(it.cible, vers);
    else if (it.type === "fichier") {
      fs.copyFileSync(de, vers, fs.constants.COPYFILE_EXCL);
      const st = fs.statSync(de);
      fs.utimesSync(vers, st.atime, st.mtime);
      fs.chmodSync(vers, st.mode & 0o700);              // droits reserves au proprietaire
    }
  }
  for (const it of items) if (it.type === "dossier") fs.chmodSync(path.join(dest, it.rel), 0o700);
}

function verifier(racine, items, dest) {
  const ecarts = [];
  for (const it of items) {
    const de = path.join(racine, it.rel), vers = path.join(dest, it.rel);
    let st;
    try { st = fs.lstatSync(vers); } catch { ecarts.push("manquant : " + it.rel); continue; }
    if (it.type === "lien") { if (!st.isSymbolicLink() || fs.readlinkSync(vers) !== it.cible) ecarts.push("lien different : " + it.rel); }
    else if (it.type === "fichier") { if (!st.isFile() || empreinte(de) !== empreinte(vers)) ecarts.push("contenu different : " + it.rel); }
  }
  const attendus = new Set();
  for (const i of items) {                                // chaque element, et ses dossiers parents
    const segments = normal(i.rel).split("/");
    for (let k = 1; k <= segments.length; k++) attendus.add(segments.slice(0, k).join("/"));
  }
  const marche = (rel) => {
    for (const n of fs.readdirSync(path.join(dest, rel))) {
      const r = path.join(rel, n);
      if (!attendus.has(normal(r))) ecarts.push("en trop : " + r);
      else if (fs.lstatSync(path.join(dest, r)).isDirectory()) marche(r);
    }
  };
  marche("");
  return ecarts;
}

function aujourdhui() {
  const d = new Date();
  const z = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
}

function guillemets(p) { return /^[A-Za-z0-9_@%+=:,.\/-]+$/.test(p) ? p : "'" + p.replace(/'/g, "'\\''") + "'"; }

function commandeRetrait(principal, chemin) {
  return "git -C " + guillemets(principal) + " worktree remove " + guillemets(chemin);
}

function cmdArchiver(depuis, cible, garder, jeter) {
  const voulu = reel(path.resolve(cible));
  const e = examiner(depuis, { completPour: voulu });
  const w = e.lignes.find((l) => l.chemin === voulu);
  if (!w) throw new Refus("« " + cible + " » n'est pas un worktree de ce depot. Lance `etat` pour voir la liste.");
  if (!PROPOSABLES.has(w.etat)) throw new Refus("ce worktree est " + w.etat + (w.detail ? " (" + w.detail + ")" : "") + " : il ne se clot pas par cette regle.");

  const tri = trier(lireIgnores(w.chemin), e.reglages.jetables);
  const g = garder.map(normal), j = jeter.map(normal);
  for (const p of [...g, ...j]) {
    if (!tri.reste.includes(p)) throw new Refus("« " + p + " » n'est pas dans la liste a decider. Chemins attendus : " + (tri.reste.join(", ") || "(aucun)"));
  }
  const sansDecision = tri.reste.filter((p) => !g.includes(p) && !j.includes(p));
  console.log("Worktree : " + w.chemin + "  [" + (w.branche || "HEAD detache") + "]  " + w.etat);
  console.log("Preuves a archiver : " + (tri.preuves.join(", ") || "(aucune)"));
  console.log("Jetable (part avec le worktree) : " + ([...tri.jetable, ...j].join(", ") || "(rien)"));
  if (g.length) console.log("Garde aussi, sur decision : " + g.join(", "));
  if (sansDecision.length) {
    throw new Refus("contenu ignore par git, ni preuve ni jetable connu — a montrer a l'utilisateur :\n"
      + sansDecision.map((p) => "  - " + p).join("\n")
      + "\nSelon sa reponse, relance avec --garder <chemin> (archive aussi) ou --jeter <chemin> (part avec le worktree).");
  }

  const sources = [...tri.preuves, ...g];
  if (!sources.length) {
    console.log("RIEN A ARCHIVER");
    console.log("Commande de retrait, a lancer toi-meme apres l'accord de l'utilisateur :");
    console.log("  " + commandeRetrait(e.principal, w.chemin));
    return;
  }

  const dest = path.join(e.reglages.archives, aujourdhui() + "-" + w.nom);
  const partiel = dest + ".incomplet";
  if (fs.existsSync(dest)) throw new Refus("l'archive existe deja : " + dest + ". Jamais d'ecrasement : renomme le worktree ou range l'ancienne archive toi-meme.");
  if (fs.existsSync(partiel)) throw new Refus("une copie inachevee existe : " + partiel + ". Montre-la a l'utilisateur ; ce script ne la supprime pas.");

  for (const s of sources) controlerSecrets(path.join(w.chemin, s));
  console.log("Secrets : aucun signalement (gitleaks, regles par defaut)");

  const items = sources.flatMap((s) => inventaire(w.chemin, s));
  const speciaux = items.filter((i) => i.type === "special");
  if (speciaux.length) throw new Refus("fichiers speciaux (ni fichier, ni dossier, ni lien) : " + speciaux.map((s) => s.rel).join(", "));
  const liens = items.filter((i) => i.type === "lien");

  fs.mkdirSync(e.reglages.archives, { recursive: true, mode: 0o700 });
  fs.mkdirSync(partiel, { mode: 0o700 });
  copier(w.chemin, items, partiel);
  const ecarts = verifier(w.chemin, items, partiel);
  if (ecarts.length) {
    throw new Refus("la copie ne correspond pas a l'original (" + ecarts.length + " ecart(s)). Le worktree reste. Copie laissee en l'etat : " + partiel
      + "\n" + ecarts.slice(0, 20).map((x) => "  - " + x).join("\n"));
  }
  fs.renameSync(partiel, dest);

  const nb = items.filter((i) => i.type === "fichier").length;
  const index = path.join(e.reglages.archives, "INDEX.md");
  if (!fs.existsSync(index)) {
    fs.writeFileSync(index, [
      "# Archives des preuves de portes (.unlazy) des worktrees clos",
      "",
      "Depot : `" + e.principal + "`. Une ligne par worktree archive, ecrite par la skill `worktrees`.",
      "Les branches ne sont pas supprimees. Recreer un worktree : `git worktree add <dossier> <branche>`,",
      "puis recopier le `.unlazy/` voulu depuis l'entree correspondante.",
      "",
      "| Date | Entree | Branche | Tete | Integration | Etat | Fichiers |",
      "|---|---|---|---|---|---|---|",
      "",
    ].join("\n"), { mode: 0o600 });
  }
  fs.appendFileSync(index, "| " + [aujourdhui(), path.basename(dest), w.branche || "(HEAD detache)", (w.head || "").slice(0, 8), e.ref + " " + e.refCommit, w.etat, nb].join(" | ") + " |\n");

  console.log("Copie verifiee : " + nb + " fichier(s), memes empreintes — " + dest);
  if (liens.length) console.log("Liens symboliques copies comme liens, non suivis : " + liens.map((l) => l.rel).join(", "));
  console.log("ARCHIVE OK");
  console.log("Commande de retrait, a lancer toi-meme apres l'accord de l'utilisateur :");
  console.log("  " + commandeRetrait(e.principal, w.chemin));
}

// --- Entree -------------------------------------------------------------------------------------

function main(argv) {
  const args = [...argv];
  const cmd = args.shift();
  const opt = { root: process.cwd(), garder: [], jeter: [], reste: [] };
  while (args.length) {
    const a = args.shift();
    if (a === "--root" || a === "--garder" || a === "--jeter") {
      const v = args.shift();
      if (!v) throw new Error(a + " attend une valeur");
      if (a === "--root") opt.root = v; else opt[a.slice(2)].push(v);
    } else if (a.startsWith("--")) throw new Error("option inconnue : " + a);
    else opt.reste.push(a);
  }
  if (cmd === "etat" && !opt.reste.length) return cmdEtat(opt.root);
  if (cmd === "archiver" && opt.reste.length === 1) return cmdArchiver(opt.root, opt.reste[0], opt.garder, opt.jeter);
  console.error("Usage :\n  node clore-worktrees.mjs etat [--root <depot>]\n  node clore-worktrees.mjs archiver <chemin> [--root <depot>] [--garder <c>]... [--jeter <c>]...\nCe script ne retire jamais rien.");
  process.exitCode = 1;
}

if (process.argv[1] && reel(process.argv[1]) === reel(fileURLToPath(import.meta.url))) {
  try { main(process.argv.slice(2)); }
  catch (err) {
    if (err instanceof Refus) { console.error("REFUS — " + err.message); process.exitCode = 2; }
    else { console.error("ERREUR — " + (err && err.message ? err.message : String(err))); process.exitCode = 1; }
  }
}
