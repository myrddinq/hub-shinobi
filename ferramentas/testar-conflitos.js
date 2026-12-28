/* Confere o conflitos.json: node ferramentas/testar-conflitos.js
   1) todo talento, habilidade base e técnica citado existe nos dados do hub;
   2) todo trecho de regra citado existe mesmo nas regras (regras/regras.md ou build.json).
   Rode depois de mexer no conflitos.json ou de atualizar os dados do fórum. */
const fs = require("fs"), path = require("path");
const ler = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const C = JSON.parse(ler("conflitos.json")), B = JSON.parse(ler("build.json")), J = JSON.parse(ler("jutsus.json"));
const limpa = s => s.replace(/\s+/g, " ").toLowerCase();
const regras = limpa(ler("regras/regras.md")), dados = limpa(B.t.map(t => [t.rt, t.e, t.sp, t.d].join(" ")).join(" ") + B.h.map(h => [h.rqf, JSON.stringify(h.j), ...h.qs.map(q => q.t)].join(" ")).join(" "));
const existe = { h: new Set(B.h.map(h => h.s)), t: new Set(B.t.map(t => t.s)), j: new Set(J.j.map(j => j[0])) };
const erros = [];
const ref = r => { if (!existe[r[0]]?.has(r.slice(2)) && !(r[0] === "j" && regras.includes(limpa(r.slice(2))))) erros.push("Não existe: " + r); };
const fonte = f => { if (!regras.includes(limpa(f)) && !dados.includes(limpa(f))) erros.push("Trecho não encontrado nas regras: " + f); };
const nivel = n => { if (!C.niveis[n]) erros.push("Nível desconhecido: " + n); };
C.pares.forEach(p => { [...p.a, ...p.b].forEach(ref); fonte(p.f); nivel(p.n); });
C.clas.forEach(c => { c.b.forEach(ref); fonte(c.f); nivel(c.n); });
C.limites.forEach(l => { (l.itens || []).forEach(ref); fonte(l.f); nivel(l.n); });
C.tetos.forEach(t => { ref(t.de); fonte(t.f); });
Object.keys(C.bonusFV.itens).forEach(ref); fonte(C.bonusFV.f);
ref(C.vagas.de); C.vagas.extras.forEach(ref); fonte(C.vagas.f);
Object.keys(C.mestico.elementos).forEach(ref); fonte(C.mestico.f);
if (erros.length) { console.log(erros.join("\n")); process.exit(1); }
console.log(`Tudo certo: ${C.pares.length} regras de pares conferidas.`);
