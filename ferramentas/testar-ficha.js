/* Confere a leitura da ficha do fórum: node ferramentas/testar-ficha.js
   Usa uma ficha inventada (ficha-teste.txt) no mesmo formato da página do fórum. */
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const ler = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const B = JSON.parse(ler("build.json")), J = JSON.parse(ler("jutsus.json")), texto = ler("ferramentas/ficha-teste.txt");
const nkey = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const { lerTalentos, lerHabilidades } = vm.runInNewContext(ler("talentos.js") + "\n({ lerTalentos, lerHabilidades })", { nkey });
const igual = (a, b) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b);

const T = lerTalentos(texto, B.t), por = o => T.itens.filter(x => x.orig === o).map(x => x.t.s);
igual(por("inato"), ["grande-reserva-de-chakra"]);
igual(por("inicial").sort(), ["memoria-sobrehumana", "mestre-das-armas"]);
igual(por("adquirido").map(s => B.t.find(t => t.s === s).n), ["Perito em Kenjutsu", "Perícia Elemental - Katon", "Perícia Elemental - Raiton", "Iaidō", "Gênio do Trabalho Duro"]);
igual(T.itens.filter(x => !x.orig).map(x => [x.t.n, x.t.c]).sort(), [["Cego (01 — um olho)", 1], ["Cicatriz", 1], ["Sobrepeso", 2], ["Vício", 2]]);
igual(T.desconhecidos, ["Talento Que Não Existe"]);
assert.strictEqual(lerTalentos("Um texto qualquer sem ficha", B.t), null);

const nomes = new Set(J.j.map(j => nkey(j[0]))), H = lerHabilidades(texto, B.h.map(h => h.n), n => nomes.has(nkey(n)));
igual(H.hbs, ["Katon", "Kuchiyose no Jutsu", "Raiton", "Sharingan"]);
assert.strictEqual(H.tomoe, 2);
assert(!H.linhas.includes("Shishi Rendan"), "pergaminho não é técnica da ficha");
igual(H.desconhecidas, []);
console.log("Tudo certo: a ficha de teste foi lida como esperado.");
