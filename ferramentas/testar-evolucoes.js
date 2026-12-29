/* Confere as evoluções: node ferramentas/testar-evolucoes.js
   1) os nomes existem no build.json e os trechos existem nas regras; 2) as contas de vaga estão certas. */
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const ler = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const nkey = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const B = JSON.parse(ler("build.json")), regras = ler("regras/regras.md");
const { EVO, HB_EXTRA, hbVagas } = vm.runInNewContext(ler("evolucoes.js") + "\n({ EVO, HB_EXTRA, hbVagas })", { nkey });
EVO.forEach(e => {
  [e.evo, ...e.de].forEach(n => assert(B.h.some(h => h.n === n), "Não existe no build.json: " + n));
  assert(regras.includes(e.fonte), "Trecho não encontrado nas regras: " + e.fonte);
});
HB_EXTRA.forEach(n => assert(B.h.some(h => h.n === n), "Não existe no build.json: " + n));
assert(regras.includes("Todas kekkei genkais elementais são habilidades base extra"));
const vagas = (nomes, escolhas) => hbVagas(nomes.map(nkey), escolhas), F = "Fūton: Rasenshuriken";
assert.equal(vagas(["Katon", "Sharingan", "Mangekyō Sharingan - Enton"]), 2);
assert.equal(vagas(["Mangekyō Sharingan - Enton"]), 1);
assert.equal(vagas(["Byakugan - Sōke", "Tenseigan"]), 1);
assert.equal(vagas(["Kyūinjutsu", "Meiton"]), 1);
assert.equal(vagas(["Sharingan", "Rinnegan"]), 2);          // a regra diz que são separadas
assert.equal(vagas(["Raiton", "Kuroi Kaminari"]), 2);       // ocupa vaga própria
assert.equal(vagas(["Fūton", F]), 2);                       // sem escolher, ocupa vaga
assert.equal(vagas(["Fūton", F], [nkey(F)]), 1);            // escolheu evoluir
assert.equal(vagas(["Doton", "Raiton", "Bakuton"]), 2);     // extra não conta
assert.equal(vagas(["Doton", "Shōton"]), 2);                // esta ocupa o próprio slot
console.log(`Tudo certo: ${EVO.length} evoluções e ${HB_EXTRA.length} extras conferidas.`);
