#!/usr/bin/env node
// gate-run.mjs — enveloppe de commande pour les fichiers de portes (skill unlazy).
//
// Execute une commande du bloc "commands" de coding-factory.json et n'imprime le marqueur
// "<CLE> OK" que si elle sort en code 0. Le marqueur ne depend ni de la langue des outils
// (dotnet imprime « Build succeeded » ou « Génération réussie » selon le poste) ni de leur
// verbosité. En cas d'echec, la fin de la sortie est reproduite, plafonnee, et le code de
// sortie est conserve : la porte reste fermee.
//
// En succes, si la sortie contient la ligne de resume d'un outil de test (vitest, jest,
// dotnet test en toute langue, Playwright), cette ligne est recopiee juste avant le marqueur,
// debarrassee de ses codes couleur. Deux executions qui ne passent pas le meme nombre de tests
// ont ainsi deux empreintes dans le fichier de portes ; sans cette ligne, toutes les preuves
// « TEST OK » se ressemblaient. Le marqueur reste le seul critere de la porte.
//
// Usage :
//   node scripts/gates/gate-run.mjs <cle>              -> commands.<cle> de coding-factory.json
//   node scripts/gates/gate-run.mjs <cle> -- <args>    -> memes, arguments ajoutes a la commande
//   node scripts/gates/gate-run.mjs --cmd "<commande>" --marker <MARQUEUR>
//
// A copier une fois dans scripts/gates/ du projet (le chemin d'un plugin n'est pas stable).
// Aucune dependance. Node 16 ou plus recent.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const MAX_TAIL = 64 * 1024; // sortie reproduite en cas d'echec : la fin, jamais plus

function usage(code) {
  const out = code === 0 ? console.log : console.error;
  out("usage: gate-run.mjs <cle> [-- args...] | --cmd <commande> --marker <MARQUEUR>");
  process.exit(code);
}

function findConfig(from) {
  let dir = resolve(from);
  for (;;) {
    const candidate = join(dir, "coding-factory.json");
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function markerFromKey(key) {
  return String(key).toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "") + " OK";
}

// Lignes de resume des outils de test, dans l'ordre ou on les reconnait. Chaque motif vise une
// ligne entiere ; le premier motif qui trouve au moins une ligne gagne, et toutes ses lignes sont
// recopiees (dotnet test en imprime une par assembly).
const SUMMARY_PATTERNS = [
  /^\s*Tests\s+\d+ (?:passed|failed|skipped|todo)\b.*$/gm,            // vitest : Tests  89 passed (89)
  /^\s*Tests:\s+\d+ .*\btotal\b.*$/gm,                                // jest : Tests:  12 passed, 12 total
  /^\s*\S[^\n]*!\s*-\s*[^\n]*\btotal\s*:\s*\d+[^\n]*$/gim,          // dotnet test : Passed! - … Total: 12 / Réussi! - … total : 1
  /^\s*(?:test summary|résumé des tests)\s*:[^\n]*\btotal\b[^\n]*$/gim, // dotnet 9+ : Test summary: total: 12, failed: 0, …
  /^\s*\d+ (?:passed|failed|flaky|skipped)\b[^\n]*$/gm,                // Playwright : 7 passed (4.1s)
];
const MAX_SUMMARY_LINES = 20;

function stripAnsi(text) {
  // Sequences d'echappement des terminaux (couleurs, curseur) : retirees avant de reconnaitre.
  return text.replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, "").replace(/\r/g, "");
}

function testSummaryLines(output) {
  const clean = stripAnsi(output);
  for (const pattern of SUMMARY_PATTERNS) {
    const lines = [];
    for (const m of clean.matchAll(pattern)) {
      const line = m[0].trim();
      if (line) lines.push(line);
      if (lines.length >= MAX_SUMMARY_LINES) break;
    }
    if (lines.length) return lines;
  }
  return [];
}

const argv = process.argv.slice(2);
if (argv.length === 0 || argv[0] === "-h" || argv[0] === "--help") usage(argv.length === 0 ? 2 : 0);

let command = null;
let marker = null;
let label = null;

if (argv[0] === "--cmd") {
  command = argv[1];
  const mi = argv.indexOf("--marker");
  if (!command || mi === -1 || !argv[mi + 1]) usage(2);
  marker = argv[mi + 1];
  label = marker;
} else {
  const key = argv[0];
  const sep = argv.indexOf("--");
  const extra = sep === -1 ? [] : argv.slice(sep + 1);
  const cfgPath = findConfig(process.cwd());
  if (!cfgPath) {
    console.error("gate-run: coding-factory.json introuvable depuis " + process.cwd());
    process.exit(2);
  }
  let cfg;
  try {
    cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
  } catch (err) {
    console.error("gate-run: coding-factory.json illisible : " + err.message);
    process.exit(2);
  }
  const commands = cfg && cfg.commands && typeof cfg.commands === "object" ? cfg.commands : {};
  const base = commands[key];
  if (typeof base !== "string" || !base.trim()) {
    console.error("gate-run: aucune commande « " + key + " » dans le bloc commands de " + cfgPath);
    console.error("gate-run: cles disponibles : " + (Object.keys(commands).join(", ") || "(aucune)"));
    process.exit(2);
  }
  command = extra.length ? base + " " + extra.join(" ") : base;
  marker = markerFromKey(key);
  label = key;
}

const res = spawnSync(command, {
  shell: true,
  stdio: ["ignore", "pipe", "pipe"],
  env: process.env,
  maxBuffer: 64 * 1024 * 1024,
});

const combined = Buffer.concat([res.stdout || Buffer.alloc(0), res.stderr || Buffer.alloc(0)]);

if (res.error) {
  console.error("gate-run: impossible de lancer « " + command + " » : " + res.error.message);
  console.error(label + " ECHEC (lancement)");
  process.exit(2);
}

if (res.status === 0) {
  // Succes : la ligne de resume des tests si l'outil en a une, puis le marqueur. La sortie brute
  // n'est pas reproduite — elle peut etre longue, et une porte n'a besoin que du marqueur ; le
  // checker garde une empreinte de ce qui est imprime, d'ou le resume : il distingue deux runs.
  for (const line of testSummaryLines(combined.toString("utf8"))) console.log(line);
  console.log(marker);
  process.exit(0);
}

const tail = combined.length > MAX_TAIL ? combined.subarray(combined.length - MAX_TAIL) : combined;
process.stdout.write(tail);
if (tail.length && tail[tail.length - 1] !== 0x0a) process.stdout.write("\n");
const code = res.status === null ? 1 : res.status;
console.log(label + " ECHEC (code " + code + (res.signal ? ", signal " + res.signal : "") + ")");
process.exit(code || 1);
