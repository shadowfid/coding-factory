#!/usr/bin/env node
// lancer.mjs — démarre un serveur MCP de Coding Factory avec un Python qui sait le faire tourner.
//
//   node lancer.mjs <serveur>.py
//
// Pourquoi ce fichier : `.mcp.json` ne peut pas écrire le chemin d'un Python. Il change d'un poste
// à l'autre (Mac, Linux, Windows) et un chemin écrit en dur ne marchait que sur un seul Mac. Ce
// lanceur cherche, dans l'ordre, un Python qui importe `mcp` (2 ou plus) et `openai`, puis lui
// passe la main sans toucher aux entrées et sorties : le protocole MCP va droit au serveur.
//
// Il n'écrit jamais sur la sortie standard (réservée au protocole) et n'affiche aucune variable.
// Node 18 ou plus, aucune dépendance.

import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ICI = path.dirname(fileURLToPath(import.meta.url));   // <plugin>/mcp-servers
const PLUGIN = path.dirname(ICI);
const WINDOWS = process.platform === "win32";
const ESSAI = "import openai; import mcp.server.mcpserver";

// Une variable non remplacée par l'application (« ${NOM} ») compte comme absente.
const vraie = (v) => (typeof v === "string" && v.trim() && !v.trim().startsWith("${") ? v.trim() : "");

const dansVenv = (venv) => path.join(venv, ...(WINDOWS ? ["Scripts", "python.exe"] : ["bin", "python"]));

// Les dossiers des places de marché « codingfactory » que Claude Code connaît sur ce poste : un
// environnement `.venv` posé dans l'un d'eux sert aux deux boîtes, même lancées depuis le cache.
function placesDeMarche() {
  try {
    const f = path.join(os.homedir(), ".claude", "plugins", "known_marketplaces.json");
    return Object.entries(JSON.parse(fs.readFileSync(f, "utf8")))
      .filter(([nom, v]) => /codingfactory/i.test(nom) && v?.source?.source === "directory" && v.source.path)
      .map(([, v]) => v.source.path);
  } catch {
    return [];
  }
}

export function candidats() {
  const liste = [];
  const impose = vraie(process.env.CODING_FACTORY_PYTHON);
  if (impose) liste.push({ cmd: impose, args: [], origine: "CODING_FACTORY_PYTHON" });
  const venvs = [
    [path.join(os.homedir(), ".coding-factory", "venv"), "~/.coding-factory/venv"],
    [path.join(PLUGIN, "..", ".venv"), "venv de la boîte"],
    [path.join(PLUGIN, "..", "..", "CodingFactory-M", ".venv"), "venv de la boîte M voisine"],
    ...placesDeMarche().map((d) => [path.join(d, ".venv"), "venv d'une place de marché"]),
  ];
  for (const [venv, origine] of venvs) {
    const py = dansVenv(venv);
    if (fs.existsSync(py) && !liste.some((c) => c.cmd === py)) liste.push({ cmd: py, args: [], origine });
  }
  for (const [cmd, args] of WINDOWS ? [["py", ["-3"]], ["python", []], ["python3", []]] : [["python3", []], ["python", []]]) {
    liste.push({ cmd, args, origine: "PATH" });
  }
  return liste;
}

export function trouver(liste = candidats()) {
  for (const c of liste) {
    const r = spawnSync(c.cmd, [...c.args, "-c", ESSAI], { stdio: "ignore", timeout: 15000 });
    if (!r.error && r.status === 0) return c;
  }
  return null;
}

function aide() {
  const venv = WINDOWS ? '"$HOME\\.coding-factory\\venv"' : "~/.coding-factory/venv";
  const creer = WINDOWS ? `py -3 -m venv ${venv}` : `python3 -m venv ${venv}`;
  const pip = WINDOWS ? '& "$HOME\\.coding-factory\\venv\\Scripts\\pip.exe"' : `${venv}/bin/pip`;
  return [
    "Coding Factory : aucun Python capable de lancer les serveurs externes (il faut « mcp » 2 ou plus, et « openai »).",
    "Python 3.10 ou plus récent, puis, une fois sur ce poste :",
    "  " + creer,
    "  " + pip + ' install "mcp>=2" openai',
    "Ou désigner un Python existant par la variable CODING_FACTORY_PYTHON.",
  ].join("\n");
}

function main(argv) {
  const serveur = argv[0];
  if (!serveur || argv.length > 1) { console.error("Usage : node lancer.mjs <serveur>.py"); return 1; }
  const script = path.join(ICI, path.basename(serveur));
  if (!fs.existsSync(script)) { console.error("Coding Factory : serveur introuvable : " + script); return 1; }
  const python = trouver();
  if (!python) { console.error(aide()); return 1; }
  const enfant = spawn(python.cmd, [...python.args, script], { stdio: "inherit" });
  enfant.on("error", (e) => { console.error("Coding Factory : le serveur n'a pas démarré : " + e.message); process.exit(1); });
  enfant.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
  for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => enfant.kill(s));
  return null;                                              // le processus vit tant que le serveur vit
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const code = main(process.argv.slice(2));
  if (code !== null) process.exitCode = code;
}
