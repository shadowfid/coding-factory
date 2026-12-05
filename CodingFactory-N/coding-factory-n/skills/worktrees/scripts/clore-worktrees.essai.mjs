#!/usr/bin/env node
// Essais de clore-worktrees.mjs sur un depot jetable.
//
//   node clore-worktrees.essai.mjs
//
// Imprime « ESSAIS OK (n) » et sort en 0 si tout passe ; sinon la liste des echecs, et sort en 1.
// Controle transversal : apres chaque cas, tous les worktrees existent encore — le script teste
// n'en retire jamais aucun.

import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "clore-worktrees.mjs");
const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "essai-worktrees-")));
const depot = path.join(base, "depot");
const wt = path.join(base, "depot-wt");
const archives = path.join(wt, "_archives-unlazy");
const echecs = [];
let passes = 0;

function sh(cwd, cmd, args) {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(cmd + " " + args.join(" ") + " : " + r.stderr);
  return r.stdout;
}
const git = (cwd, ...args) => sh(cwd, "git", args);
function ecrire(fichier, contenu) { fs.mkdirSync(path.dirname(fichier), { recursive: true }); fs.writeFileSync(fichier, contenu); }

function lancer(args, env = {}) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args, "--root", depot], { cwd: depot, encoding: "utf8", env: { ...process.env, ...env } });
  return { code: r.status, texte: (r.stdout || "") + (r.stderr || "") };
}

function ouvrir(nom, { detache = false, commit = true, preuves = true } = {}) {
  const chemin = path.join(wt, nom);
  if (detache) git(depot, "worktree", "add", "-q", "--detach", chemin, "main");
  else git(depot, "worktree", "add", "-q", "-b", "feat/" + nom, chemin, "main");
  if (commit) { ecrire(path.join(chemin, nom + ".txt"), nom + "\n"); git(chemin, "add", "-A"); git(chemin, "commit", "-qm", "travail " + nom); }
  if (preuves) {
    ecrire(path.join(chemin, ".unlazy", "s", "GATES.md"), "- [x] G1 : " + nom + "\n");
    ecrire(path.join(chemin, ".unlazy", "s", "__pycache__", "x.pyc"), "cache");
    ecrire(path.join(chemin, "bin", "x.dll"), "binaire");
  }
  return chemin;
}

const tousLesWorktrees = () => git(depot, "worktree", "list", "--porcelain").split("\n").filter((l) => l.startsWith("worktree ")).map((l) => l.slice(9));
let attendus = [];

function cas(nom, fn) {
  try { fn(); passes++; }
  catch (e) { echecs.push(nom + " — " + e.message); }
  const manquants = attendus.filter((p) => !fs.existsSync(p));
  if (manquants.length) echecs.push(nom + " — WORKTREE DISPARU : " + manquants.join(", "));
}
function exige(cond, message) { if (!cond) throw new Error(message); }
// Un etat des lieux coute une seconde : on le lit une fois, sauf si le cas demande une lecture fraiche.
let dernierEtat = null;
function etatDe(nom, { frais = false } = {}) {
  if (frais || !dernierEtat) {
    const r = lancer(["etat"]);
    exige(r.code === 0, "etat a rendu " + r.code + " : " + r.texte);
    dernierEtat = r.texte;
  }
  const ligne = dernierEtat.split("\n").find((l) => l.includes(path.join(wt, nom) + "  ["));
  exige(ligne, "pas de ligne pour " + nom + " dans : " + dernierEtat);
  return ligne.trim().split(/\s+/)[0];
}
function attend(nom, voulu, options) {
  const vu = etatDe(nom, options);
  exige(vu === voulu, nom + " : " + vu + " au lieu de " + voulu);
}

try {
  // --- Montage ---------------------------------------------------------------------------------
  fs.mkdirSync(depot, { recursive: true });
  git(depot, "init", "-q", "-b", "main");
  git(depot, "config", "user.email", "essai@example.invalid");
  git(depot, "config", "user.name", "essai");
  git(depot, "config", "commit.gpgsign", "false");
  ecrire(path.join(depot, ".gitignore"), ".unlazy/\nbin/\n.playwright-cli/\n.env\n");
  ecrire(path.join(depot, "a.txt"), "a\n");
  git(depot, "add", "-A"); git(depot, "commit", "-qm", "init");

  const fusion = ouvrir("fusion"), squash = ouvrir("squash"), reprise = ouvrir("reprise"), ouvert = ouvrir("ouvert");
  const conflit = ouvrir("conflit"), sale = ouvrir("sale"), nonsuivi = ouvrir("nonsuivi"), verrou = ouvrir("verrou");
  const inconnu = ouvrir("inconnu"), secret = ouvrir("secret"), lien = ouvrir("lien"), vide = ouvrir("vide", { preuves: false });
  const occupe = ouvrir("occupe");
  const neuf = ouvrir("neuf", { commit: false, preuves: false });
  const detInt = ouvrir("det-int", { detache: true, commit: false, preuves: false });
  const detOuv = ouvrir("det-ouv", { detache: true, preuves: false });
  ecrire(path.join(detInt, "bouge.txt"), "x\n"); git(detInt, "add", "-A"); git(detInt, "commit", "-qm", "commit detache integre");
  const teteDetInt = git(detInt, "rev-parse", "HEAD").trim();

  for (const b of ["fusion", "sale", "nonsuivi", "verrou", "inconnu", "secret", "lien", "vide", "occupe"]) git(depot, "merge", "-q", "--no-ff", "feat/" + b, "-m", "fusion " + b);
  git(depot, "merge", "-q", "--no-ff", teteDetInt, "-m", "fusion du commit detache");
  ecrire(path.join(squash, "squash.txt"), "squash\ndeux\n"); git(squash, "commit", "-qam", "travail squash 2");
  git(depot, "merge", "-q", "--squash", "feat/squash"); git(depot, "commit", "-qm", "squash de feat/squash");
  git(depot, "cherry-pick", "feat/reprise");
  git(depot, "merge", "-q", "--squash", "feat/conflit"); git(depot, "commit", "-qm", "squash de feat/conflit");
  ecrire(path.join(depot, "conflit.txt"), "reecrit par la suite\n"); git(depot, "commit", "-qam", "la suite modifie les memes lignes");

  ecrire(path.join(sale, "a.txt"), "a modifie\n");
  ecrire(path.join(nonsuivi, "nouveau.txt"), "n\n");
  git(depot, "worktree", "lock", "--reason", "garde sur decision", verrou);
  ecrire(path.join(inconnu, ".env"), "CLE=valeur\n");
  ecrire(path.join(inconnu, ".playwright-cli", "page.yml"), "capture\n");
  // Faux jeton, fabrique a l'execution : rien dans ce fichier ne ressemble a un secret.
  const fauxJeton = "gh" + "p_" + randomBytes(27).toString("base64").replace(/[^A-Za-z0-9]/g, "a").slice(0, 36);
  ecrire(path.join(secret, ".unlazy", "s", "status.log"), "token=" + fauxJeton + "\n");
  ecrire(path.join(base, "dehors.txt"), "hors du worktree\n");
  fs.symlinkSync(path.join(base, "dehors.txt"), path.join(lien, ".unlazy", "s", "vers-dehors"));
  attendus = tousLesWorktrees();

  const gitleaksLa = spawnSync("gitleaks", ["version"], { encoding: "utf8" }).status === 0;
  const dateJour = (() => { const d = new Date(), z = (n) => String(n).padStart(2, "0"); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); })();
  const entree = (nom) => path.join(archives, dateJour + "-" + nom);

  // --- Etats -----------------------------------------------------------------------------------
  cas("fusion normale -> INTEGRE", () => attend("fusion", "INTEGRE"));
  cas("squash -> INTEGRE-AUTREMENT", () => attend("squash", "INTEGRE-AUTREMENT"));
  cas("reprise de commit -> INTEGRE-AUTREMENT", () => attend("reprise", "INTEGRE-AUTREMENT"));
  cas("branche en cours -> EN-COURS", () => attend("ouvert", "EN-COURS"));
  cas("conflit apres squash -> NON-PROUVE", () => attend("conflit", "NON-PROUVE"));
  cas("HEAD detache integre -> INTEGRE", () => attend("det-int", "INTEGRE"));
  cas("HEAD detache non integre -> EN-COURS", () => attend("det-ouv", "EN-COURS"));
  cas("fichier suivi modifie -> SALE", () => attend("sale", "SALE"));
  cas("fichier non suivi -> SALE", () => attend("nonsuivi", "SALE"));
  cas("worktree verrouille -> VERROUILLE", () => attend("verrou", "VERROUILLE"));
  cas("worktree neuf -> NEUF", () => attend("neuf", "NEUF"));
  cas("l'etat des lieux ne cree rien", () => exige(!fs.existsSync(archives), "le dossier d'archives a ete cree par `etat`"));

  // --- Refus d'archiver ------------------------------------------------------------------------
  for (const nom of ["ouvert", "conflit", "det-ouv", "sale", "verrou", "neuf"]) {
    cas("archiver refuse " + nom, () => {
      const r = lancer(["archiver", path.join(wt, nom)]);
      exige(r.code === 2 && r.texte.includes("REFUS"), "code " + r.code + " : " + r.texte);
      exige(!fs.existsSync(entree(nom)), "une archive a ete ecrite malgre le refus");
    });
  }
  cas("archiver refuse le checkout principal", () => { const r = lancer(["archiver", depot]); exige(r.code === 2, "code " + r.code); });
  cas("archiver refuse un chemin qui n'est pas un worktree", () => { const r = lancer(["archiver", base]); exige(r.code === 2, "code " + r.code); });

  cas("processus dans le worktree -> OCCUPE, archivage refuse", () => {
    const dort = spawn("sleep", ["30"], { cwd: occupe, stdio: "ignore" });
    try {
      spawnSync("sleep", ["0.4"]);
      attend("occupe", "OCCUPE", { frais: true });
      exige(lancer(["archiver", occupe]).code === 2, "archivage accepte sur un worktree occupe");
    } finally { dort.kill(); spawnSync("sleep", ["0.3"]); }
  });

  cas("contenu ignore inconnu -> arret et liste", () => {
    const r = lancer(["archiver", inconnu]);
    exige(r.code === 2 && r.texte.includes(".env") && r.texte.includes(".playwright-cli"), "code " + r.code + " : " + r.texte);
    exige(!fs.existsSync(entree("inconnu")), "archive ecrite avant la decision");
    exige(lancer(["archiver", inconnu, "--jeter", "pas-la"]).code === 2, "un chemin inconnu en --jeter est passe");
  });

  if (gitleaksLa) {
    cas("secret factice -> rien n'est copie, la valeur n'est pas imprimee", () => {
      const r = lancer(["archiver", secret]);
      exige(r.code === 2 && r.texte.includes("gitleaks signale"), "code " + r.code + " : " + r.texte.replace(fauxJeton, "<jeton>"));
      exige(!r.texte.includes(fauxJeton), "la valeur du faux jeton apparait dans la sortie");
      exige(r.texte.includes("status.log"), "le chemin du fichier n'est pas cite");
      exige(!fs.existsSync(entree("secret")) && !fs.existsSync(entree("secret") + ".incomplet"), "une copie a ete ecrite");
    });
    cas("gitleaks absent -> rien n'est copie", () => {
      const gitDir = path.dirname(spawnSync("which", ["git"], { encoding: "utf8" }).stdout.trim());
      const r = lancer(["archiver", lien], { PATH: [gitDir, "/usr/bin", "/bin", "/usr/sbin"].join(":") });
      const encoreLa = spawnSync("gitleaks", ["version"], { encoding: "utf8", env: { PATH: [gitDir, "/usr/bin", "/bin", "/usr/sbin"].join(":") } }).status === 0;
      if (encoreLa) return;                                   // gitleaks installe dans un dossier systeme : cas non jouable ici
      exige(r.code === 2 && r.texte.includes("controle des secrets impossible"), "code " + r.code + " : " + r.texte);
      exige(!fs.existsSync(entree("lien")), "archive ecrite sans controle des secrets");
    });
  } else {
    console.log("NOTE — gitleaks absent de ce poste : les cas « secret factice », « archivage » et « lien » ne sont pas joues.");
  }

  // --- Archivages reussis ----------------------------------------------------------------------
  cas("rien a archiver -> commande de retrait seule", () => {
    const r = lancer(["archiver", vide]);
    exige(r.code === 0 && r.texte.includes("RIEN A ARCHIVER") && r.texte.includes("worktree remove"), "code " + r.code + " : " + r.texte);
  });

  if (gitleaksLa) {
    cas("archivage complet d'un worktree integre", () => {
      const r = lancer(["archiver", fusion]);
      exige(r.code === 0 && r.texte.includes("ARCHIVE OK"), "code " + r.code + " : " + r.texte);
      exige(r.texte.includes("worktree remove " + fusion) || r.texte.includes("worktree remove '" + fusion + "'"), "commande de retrait absente");
      exige(!/--force|worktree prune|rm -rf/.test(r.texte), "la sortie propose une commande interdite");
      const copie = path.join(entree("fusion"), ".unlazy", "s", "GATES.md");
      exige(fs.readFileSync(copie, "utf8") === fs.readFileSync(path.join(fusion, ".unlazy", "s", "GATES.md"), "utf8"), "copie differente");
      exige(!fs.existsSync(path.join(entree("fusion"), ".unlazy", "s", "__pycache__")), "__pycache__ archive");
      exige(!fs.existsSync(path.join(entree("fusion"), "bin")), "le jetable a ete archive");
      exige((fs.statSync(copie).mode & 0o077) === 0, "droits ouverts au groupe ou aux autres");
      const index = fs.readFileSync(path.join(archives, "INDEX.md"), "utf8");
      exige(index.includes(dateJour + "-fusion") && index.includes("feat/fusion") && index.includes("INTEGRE"), "ligne d'index incomplete");
      exige(fs.existsSync(path.join(fusion, ".unlazy", "s", "GATES.md")), "l'original a ete touche");
    });
    cas("destination deja presente -> refus, pas d'ecrasement", () => {
      const avant = fs.readFileSync(path.join(archives, "INDEX.md"), "utf8");
      const r = lancer(["archiver", fusion]);
      exige(r.code === 2 && r.texte.includes("existe deja"), "code " + r.code + " : " + r.texte);
      exige(fs.readFileSync(path.join(archives, "INDEX.md"), "utf8") === avant, "l'index a ete modifie par un refus");
    });
    cas("squash archive, etat note dans l'index", () => {
      const r = lancer(["archiver", squash]);
      exige(r.code === 0 && r.texte.includes("ARCHIVE OK"), "code " + r.code + " : " + r.texte);
      exige(fs.readFileSync(path.join(archives, "INDEX.md"), "utf8").includes("INTEGRE-AUTREMENT"), "etat absent de l'index");
    });
    cas("--garder archive le reste choisi, --jeter le laisse", () => {
      const r = lancer(["archiver", inconnu, "--garder", ".playwright-cli", "--jeter", ".env"]);
      exige(r.code === 0 && r.texte.includes("ARCHIVE OK"), "code " + r.code + " : " + r.texte);
      exige(fs.existsSync(path.join(entree("inconnu"), ".playwright-cli", "page.yml")), "le dossier garde n'est pas archive");
      exige(!fs.existsSync(path.join(entree("inconnu"), ".env")), "le fichier jete a ete archive");
    });
    cas("lien symbolique sortant -> copie comme lien, non suivi", () => {
      const r = lancer(["archiver", lien]);
      exige(r.code === 0 && r.texte.includes("Liens symboliques"), "code " + r.code + " : " + r.texte);
      const copie = path.join(entree("lien"), ".unlazy", "s", "vers-dehors");
      exige(fs.lstatSync(copie).isSymbolicLink(), "le lien a ete suivi : son contenu est entre dans l'archive");
    });
    cas("copie inachevee laissee par un essai precedent -> refus", () => {
      fs.mkdirSync(entree("reprise") + ".incomplet", { recursive: true });
      const r = lancer(["archiver", reprise]);
      exige(r.code === 2 && r.texte.includes("inachevee"), "code " + r.code + " : " + r.texte);
      exige(fs.existsSync(entree("reprise") + ".incomplet"), "la copie inachevee a ete supprimee");
    });
  }

  cas("aucun worktree retire par le script", () => {
    const maintenant = tousLesWorktrees();
    exige(maintenant.length === attendus.length, attendus.length + " attendus, " + maintenant.length + " presents");
  });
} catch (e) {
  echecs.push("MONTAGE — " + e.message);
} finally {
  // Menage du dossier jetable de ces essais (jamais d'un depot reel).
  try { spawnSync("git", ["-C", depot, "worktree", "unlock", path.join(wt, "verrou")]); } catch { /* ignore */ }
  fs.rmSync(base, { recursive: true, force: true });
}

if (echecs.length) {
  console.error("ESSAIS EN ECHEC (" + echecs.length + ") :\n" + echecs.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}
console.log("ESSAIS OK (" + passes + ")");
