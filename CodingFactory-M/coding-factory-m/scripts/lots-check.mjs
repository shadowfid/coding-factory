#!/usr/bin/env node
// lots-check.mjs — rend executable la « Verification de la partition » du manifeste LOTS.md
// (skill work-lots), a partir des fichiers de portes des lots (skill unlazy).
//
// Pour un scope .unlazy/<scope>/, il verifie :
//   1. chaque feuille leaf-*.md declare un OWNS: non vide, sans chemin absolu ni « .. » ;
//   2. aucun lot ne possede un fichier de dependances ni une migration (ils vont aux fondations) ;
//   3. chaque feuille a au moins une porte executable et passe gate-lint ;
//   4. les OWNS sont deux a deux disjoints — prouve par le --claim de la skill elle-meme,
//      feuille par feuille, puis libere aussitot (essai a blanc : rien n'est garde).
// Il imprime « PARTITION OK » seulement si tout passe. Il n'execute aucun CHECK:.
//
// Usage :
//   node scripts/gates/lots-check.mjs --scope <slug> [--root .] [--skill-dir <dir>] [--garder]
//     --garder : conserver les revendications (a utiliser par l'orchestrateur juste avant la salve)
//
// A copier une fois dans scripts/gates/ du projet. Aucune dependance. Node 16 ou plus recent.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";

const FORBIDDEN = [
  // dependances et verrous — jamais dans un lot
  /(^|\/)package\.json$/, /(^|\/)package-lock\.json$/, /(^|\/)pnpm-lock\.yaml$/, /(^|\/)yarn\.lock$/,
  /\.csproj$/, /(^|\/)Directory\.Packages\.props$/, /(^|\/)packages\.lock\.json$/,
  // migrations de schema — fondations, en sequentiel
  /(^|\/)prisma\/migrations(\/|$)/, /(^|\/)Migrations(\/|$)/,
];

function arg(name, dflt) {
  const i = process.argv.indexOf(name);
  return i === -1 ? dflt : process.argv[i + 1];
}
const scope = arg("--scope", null);
const root = resolve(arg("--root", "."));
const keep = process.argv.includes("--garder");
if (!scope) {
  console.error("usage: lots-check.mjs --scope <slug> [--root .] [--skill-dir <dir>] [--garder]");
  process.exit(2);
}

function expandHome(p) {
  return p && p.startsWith("~") ? join(homedir(), p.slice(1)) : p;
}
function skillDir() {
  const explicit = arg("--skill-dir", null);
  if (explicit) return expandHome(explicit);
  const cfg = join(root, "coding-factory.json");
  if (existsSync(cfg)) {
    try {
      const j = JSON.parse(readFileSync(cfg, "utf8"));
      if (j.unlazy && typeof j.unlazy.skillDir === "string") return expandHome(j.unlazy.skillDir);
    } catch (_) { /* on retombe sur le defaut */ }
  }
  return join(homedir(), ".claude", "skills", "unlazy");
}
const SKILL = skillDir();
const GATE_CHECK = join(SKILL, "scripts", "gate-check.mjs");
const GATE_LINT = join(SKILL, "scripts", "gate-lint.mjs");
if (!existsSync(GATE_CHECK) || !existsSync(GATE_LINT)) {
  console.error("lots-check: skill unlazy introuvable dans " + SKILL + " (cle unlazy.skillDir de coding-factory.json)");
  process.exit(2);
}

const gatesDir = join(root, ".unlazy", scope, "gates");
if (!existsSync(gatesDir)) {
  console.error("lots-check: dossier " + gatesDir + " introuvable");
  process.exit(2);
}
const leaves = readdirSync(gatesDir).filter((f) => /^leaf-.*\.md$/.test(f)).sort();
if (leaves.length === 0) {
  console.error("lots-check: aucune feuille leaf-*.md dans " + gatesDir);
  process.exit(1);
}

let problems = 0;
function problem(msg) { problems += 1; console.log("  PROBLEME " + msg); }

// Lecture hors blocs de code, comme le parseur de la skill (approximation suffisante ici :
// une cloture ``` ferme le bloc ouvert par ```).
function meaningfulLines(text) {
  const out = [];
  let fence = null;
  for (const raw of text.split(/\r?\n/)) {
    const m = raw.match(/^ {0,3}(`{3,}|~{3,})/);
    if (m) {
      if (!fence) fence = m[1][0];
      else if (m[1][0] === fence) fence = null;
      continue;
    }
    if (!fence) out.push(raw);
  }
  return out;
}

const seenOwns = new Map();
for (const leaf of leaves) {
  const file = join(gatesDir, leaf);
  const lines = meaningfulLines(readFileSync(file, "utf8"));
  const owns = lines.find((l) => /^OWNS:/.test(l));
  const paths = owns ? owns.slice(5).split(",").map((s) => s.trim()).filter(Boolean) : [];
  if (paths.length === 0) problem(leaf + " : pas de ligne OWNS: (ou vide) — un lot sans partition n'est pas un lot");
  for (const p of paths) {
    if (p.startsWith("/") || /^[A-Za-z]:[\\/]/.test(p) || p.split(/[\\/]/).includes("..")) {
      problem(leaf + " : chemin OWNS invalide « " + p + " » (absolu ou traversant)");
    }
    for (const rx of FORBIDDEN) {
      if (rx.test(p.replace(/\*\*?/g, "x"))) problem(leaf + " : « " + p + " » est une dependance ou une migration — cela va aux fondations, pas dans un lot");
    }
  }
  seenOwns.set(leaf, paths);
  const runnable = lines.filter((l) => /^\s+CHECK:/.test(l)).length;
  if (runnable === 0) problem(leaf + " : aucune porte executable — le critere de recette du lot n'est pas verifiable sans lecture humaine");
  const lint = spawnSync(process.execPath, [GATE_LINT, file], { encoding: "utf8" });
  if (lint.status !== 0) {
    problem(leaf + " : gate-lint echoue");
    process.stdout.write((lint.stdout || "") + (lint.stderr || ""));
  }
}

// Disjonction : revendication reelle par la skill, feuille par feuille.
const claimed = [];
for (const leaf of leaves) {
  const stem = basename(leaf, ".md");
  const r = spawnSync(process.execPath, [GATE_CHECK, "--root", root, "--scope", scope, "--leaf", stem, "--claim"], { encoding: "utf8" });
  if (r.status === 0) {
    claimed.push(stem);
  } else {
    problem(leaf + " : revendication refusee (code " + r.status + ")");
    process.stdout.write((r.stdout || "") + (r.stderr || ""));
  }
}
if (!keep || problems > 0) {
  for (const stem of claimed) {
    spawnSync(process.execPath, [GATE_CHECK, "--root", root, "--scope", scope, "--leaf", stem, "--release"], { encoding: "utf8" });
  }
}

console.log(leaves.length + " feuille(s) examinee(s) dans .unlazy/" + scope + "/gates");
if (problems > 0) {
  console.log("PARTITION REFUSEE (" + problems + " probleme(s)) — le manifeste retourne a l'architecte");
  process.exit(1);
}
console.log(keep ? "revendications conservees : " + claimed.join(", ") : "revendications liberees (essai a blanc)");
console.log("PARTITION OK");
