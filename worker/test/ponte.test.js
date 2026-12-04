// Testes da ponte com uma "IA de mentira" local (não gasta nada).
// Rode com: npm test
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { readFileSync } from "node:fs";
import ponte from "../src/index.js";

const catalogo = readFileSync(new URL("../../build.json", import.meta.url), "utf8");
let servidor, base, ultimoPedido, respostaFalsa;

before(async () => {
  servidor = http.createServer((req, res) => {
    let dados = "";
    req.on("data", (c) => (dados += c));
    req.on("end", () => {
      if (req.url === "/build.json") return res.end(catalogo);
      ultimoPedido = { url: req.url, headers: req.headers, body: JSON.parse(dados) };
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(respostaFalsa));
    });
  });
  await new Promise((r) => servidor.listen(0, r));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

const SITE = "https://myrddinq.github.io";
const env = () => ({
  SITES_PERMITIDOS: `${SITE},http://localhost:8000`,
  CATALOGO_URL: `${base}/build.json`,
  ANTHROPIC_API_KEY: "chave-de-teste",
  ANTHROPIC_BASE_URL: base,
});
const pedir = (corpo, origem = SITE) =>
  new Request("https://ponte.exemplo/", { method: "POST", headers: { Origin: origem, "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
const ok = (texto, stop = "end_turn") => ({
  id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5",
  content: [{ type: "text", text: texto }], stop_reason: stop, stop_sequence: null,
  usage: { input_tokens: 1, output_tokens: 1 },
});

test("recusa site de fora", async () => {
  const r = await ponte.fetch(pedir({ pergunta: "oi" }, "https://malvado.com"), env());
  assert.equal(r.status, 403);
});

test("responde ao preflight do navegador", async () => {
  const r = await ponte.fetch(new Request("https://ponte.exemplo/", { method: "OPTIONS", headers: { Origin: SITE } }), env());
  assert.equal(r.status, 204);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), SITE);
});

test("recusa pergunta vazia ou longa demais", async () => {
  assert.equal((await ponte.fetch(pedir({ pergunta: "  " }), env())).status, 400);
  assert.equal((await ponte.fetch(pedir({ pergunta: "a".repeat(801) }), env())).status, 400);
});

test("manda ficha, pergunta e catálogo para a IA e devolve a resposta", async () => {
  respostaFalsa = ok("Tire Fūton e pegue Mokuton.");
  const r = await ponte.fetch(pedir({ pergunta: "Faltou vaga para Mokuton", ninja: { nome: "Teste", hbs: ["Katon"] } }), env());
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { resposta: "Tire Fūton e pegue Mokuton.", cortada: false });
  const b = ultimoPedido.body;
  assert.equal(b.model, "claude-opus-5-5");
  assert.equal(b.fallbacks, "default");
  assert.match(ultimoPedido.headers["anthropic-beta"], /server-side-fallback-2026-07-01/);
  assert.equal(b.system[1].cache_control.type, "ephemeral");
  assert.match(b.system[1].text, /Mokuton/);
  assert.match(b.messages[0].content, /Faltou vaga para Mokuton/);
  assert.match(b.messages[0].content, /"nome":"Teste"/);
});

test("avisa quando a IA recusa", async () => {
  respostaFalsa = ok("", "refusal");
  const r = await ponte.fetch(pedir({ pergunta: "algo" }), env());
  assert.match((await r.json()).erro, /não quis responder/);
});

test("aplica o limite por pessoa", async () => {
  const e = { ...env(), LIMITE: { limit: async () => ({ success: false }) } };
  const r = await ponte.fetch(pedir({ pergunta: "oi" }), e);
  assert.equal(r.status, 429);
});
