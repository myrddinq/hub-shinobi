/* Confere as habilidades exclusivas de clã: node ferramentas/testar-cla-exclusivas.js
   1) os nomes existem no build.json e os trechos existem nas regras;
   2) para cada tipo de ninja, some só o que deve sumir. */
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const ler = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const nkey = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const BD = JSON.parse(ler("build.json")), regras = ler("regras/regras.md");
const cev = (c, X) => [c.startsWith("c:") && X.cla && nkey(X.cla).includes(nkey(c.slice(2))) ? 1 : 0]; // versão curta do app.js
const { TRANSPLANTES, claEscondidas } = vm.runInNewContext(ler("cla-exclusivas.js") + "\n({ TRANSPLANTES, claEscondidas })", { nkey, cev, BD, JH: new Map() });

Object.entries(TRANSPLANTES).forEach(([n, t]) => {
  [n, ...(t.elementos || [])].forEach(x => assert(BD.h.some(h => h.n === x), "Não existe no build.json: " + x));
  assert(regras.includes(t.fonte), "Trecho não encontrado nas regras: " + t.fonte);
});
const some = (cla, ficha = []) => {
  const X = { cla, ownH: new Set(ficha), planH: new Set(), ownJ: new Set(), planJ: new Set() };
  return [...claEscondidas(X).h].map(h => h.s).sort();
};
const todas = ["kagemane-no-jutsu", "karori-kontororu", "kikaichu-no-jutsu", "kongo-fusa", "nekokaburi", "shikyaku-no-jutsu", "shintenshin-no-jutsu", "suika-no-jutsu"];
assert.deepStrictEqual(some(""), todas);                                                             // sem clã
assert.deepStrictEqual(some("Uchiha"), todas);                                                       // clã que não é dono de nenhuma delas
assert.deepStrictEqual(some("Aburame"), todas.filter(s => s !== "kikaichu-no-jutsu"));               // a do próprio clã aparece
assert.deepStrictEqual(some("", ["karori-kontororu"]), todas.filter(s => s !== "karori-kontororu")); // já está na ficha: não some
console.log(`Tudo certo: ${todas.length} exclusivas de clã e ${Object.keys(TRANSPLANTES).length} transplantáveis conferidas.`);
