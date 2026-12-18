/* ============================================================================
   scripts/build.mjs
   Prepara os arquivos que vão para dentro do aplicativo (offline):
   1) Copia as fontes (Sora/Manrope) para a pasta fonts/
   2) Gera os ícones PNG a partir de favicon.svg
   3) Monta a pasta www/ (usada pelo Capacitor para empacotar o app Android)
   Rode com:  npm run build
   ============================================================================ */

import { mkdirSync, rmSync, cpSync, copyFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = (...p) => path.join(raiz, ...p);

/* ------------------------------------------------------------------ 1) Fontes */
/* Pesos usados no app, para as duas fontes */
const pesos = [400, 500, 600, 700, 800];
const fontes = [];
for (const peso of pesos) {
  fontes.push({
    origem: dir("node_modules", "@fontsource", "sora", "files", `sora-latin-${peso}-normal.woff2`),
    destino: dir("fonts", `sora-latin-${peso}-normal.woff2`),
  });
  fontes.push({
    origem: dir("node_modules", "@fontsource", "manrope", "files", `manrope-latin-${peso}-normal.woff2`),
    destino: dir("fonts", `manrope-latin-${peso}-normal.woff2`),
  });
}
mkdirSync(dir("fonts"), { recursive: true });
for (const f of fontes) copyFileSync(f.origem, f.destino);

/* ------------------------------------------------------------------ 2) Ícones */
const icones = [
  { nome: "icons/icone-192.png", tamanho: 192 },
  { nome: "icons/icone-512.png", tamanho: 512 },
  { nome: "icons/maskable-512.png", tamanho: 512 },
];
mkdirSync(dir("icons"), { recursive: true });
for (const icone of icones) {
  await sharp(dir("favicon.svg")).resize(icone.tamanho, icone.tamanho).png().toFile(dir(icone.nome));
}

/* ------------------------------------------------------------------ 3) www */
const www = dir("www");
rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });

const arquivos = ["index.html", "favicon.svg", "manifest.webmanifest", "sw.js"];
const pastas = ["css", "js", "icons", "fonts"];

for (const arquivo of arquivos) cpSync(dir(arquivo), path.join(www, arquivo));
for (const pasta of pastas) cpSync(dir(pasta), path.join(www, pasta), { recursive: true });

console.log("OK: fontes copiadas, ícones gerados e pasta www/ montada.");
