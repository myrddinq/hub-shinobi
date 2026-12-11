// Testes da busca nas regras (rode com: npm test).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dividirRegras, escolherTrechos } from "../src/regras.js";

const md = `# Habilidades Base
Cada ninja pode ter até 6 habilidades base.

# Transplantes
Cada personagem comum pode ter 2 habilidades base de transplantes.

# Talentos
Grande Reserva de Chakra: o ninja começa com +100 de CH.

# Habilidades Base e Técnicas
Habilidade Base: Mokuton
Elemento madeira, do clã Senju.
Habilidade Base: Katon
Elemento fogo.`;

test("divide por fonte e por habilidade base", () => {
  const { pedacos } = dividirRegras(md);
  const assuntos = pedacos.map((p) => p.assunto);
  assert.ok(assuntos.includes("Mokuton"));
  assert.ok(assuntos.includes("Katon"));
  assert.ok(assuntos.includes("Transplantes"));
});

test("sempre manda a página de Habilidades Base", () => {
  const r = escolherTrechos(dividirRegras(md), "oi");
  assert.match(r, /até 6 habilidades base/);
  assert.doesNotMatch(r, /transplantes/i);
});

test("acha a página e a habilidade certas pela pergunta", () => {
  const idx = dividirRegras(md);
  assert.match(escolherTrechos(idx, "Quantos transplantes posso ter?"), /2 habilidades base de transplantes/);
  assert.match(escolherTrechos(idx, "Como funciona a Grande Reserva de Chakra?"), /\+100 de CH/);
  const r = escolherTrechos(idx, "Quero pegar Mokuton");
  assert.match(r, /madeira/);
  assert.doesNotMatch(r, /fogo/);
});

test("respeita o limite de letras", () => {
  const r = escolherTrechos(dividirRegras(md), "transplantes chakra mokuton katon", [], 120);
  assert.ok(r.length <= 200);
});

test("arquivo real de regras: cabe no limite e acha o essencial", { skip: !existsSync(new URL("../../regras/regras.md", import.meta.url)) }, () => {
  const idx = dividirRegras(readFileSync(new URL("../../regras/regras.md", import.meta.url), "utf8"));
  const r = escolherTrechos(idx, "Quantos transplantes eu posso ter? Quero um Byakugan", [], 60000);
  assert.ok(r.length <= 60000);
  assert.match(r, /## Transplantes/);
  assert.match(r, /## Habilidades Base\n/);
});
