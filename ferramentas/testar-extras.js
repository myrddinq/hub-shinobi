/* Confere os jutsus extras: node ferramentas/testar-extras.js */
const fs = require("fs"), path = require("path"), assert = require("assert");
const { extrair } = require("./extrair-extras.js");
const ler = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const X = JSON.parse(ler("jutsus-extras.json")).j, J = JSON.parse(ler("jutsus.json")).j, B = JSON.parse(ler("build.json")), regras = ler("regras/regras.md");
assert.deepStrictEqual(JSON.parse(JSON.stringify(extrair(regras))), X, "Rode node ferramentas/extrair-extras.js");

const nomes = X.map(x => x.l[0]), daHB = new Set(J.map(j => j[0]));
assert.strictEqual(new Set(nomes).size, nomes.length, "nome repetido");
nomes.forEach(n => assert(!daHB.has(n), n + " já está no jutsus.json"));
X.forEach(x => { assert.strictEqual(x.l.length, 11); assert(x.d, x.l[0] + " sem descrição"); });
// Toda linha "Rank: …" da página virou uma técnica (as outras 3 vêm sem rank)
const pag = regras.split("\n# Jutsus Extras\n")[1].split("\n# ")[0];
assert.strictEqual(X.filter(x => x.l[1] !== "?").length, pag.match(/^Rank:/gm).length);
// Os requisitos apontam para coisas que existem
const tem = { t: new Set(B.t.map(t => t.n)), h: new Set(B.h.map(h => h.n)), j: new Set([...daHB, ...nomes]) }; tem.ht = tem.h;
const anda = r => typeof r === "object" ? (Array.isArray(r) ? r : r.o || r.a).forEach(anda)
  : tem[r.split(":")[0]] && assert(tem[r.split(":")[0]].has(r.slice(r.indexOf(":") + 1)), "Não existe: " + r);
X.filter(x => typeof x.r === "object").forEach(x => anda(x.r));
console.log(`Tudo certo: ${X.length} jutsus extras conferidos.`);
