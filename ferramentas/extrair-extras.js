#!/usr/bin/env node
/* Monta o jutsus-extras.json a partir da página "Jutsus Extras" copiada em regras/regras.md.
   Como usar: node ferramentas/extrair-extras.js
   Quando a página do fórum mudar, troque o texto dela no regras.md e rode de novo. */
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, ".."), LIDO = "2026-12-10"; // dia em que a página foi copiada

/* Requisitos no formato curto do Hub (veja a função cev no app.js). Requisito novo? Copie uma linha. */
const FUIN = "t:Especialista em Fūinjutsu"; // a página chama de "Perito em Fūinjutsu"
const REQ = {
  "Fūnyū no Jutsu": ["j:Fūnyū no Jutsu"],
  "Genjutsu 01": ["a:Genjutsu:1"],
  "Mestre em Selos": ["t:Mestre em Selos"],
  "Ranjishigami no Jutsu": ["j:Ranjishigami no Jutsu"],
  "Todos os participantes devem possuir a técnica.": ["z:todos os participantes devem ter a técnica"],
  "Ser parte dos Shugonin Jūnishi descritos em Graduações.": ["z:ser dos Shugonin Jūnishi"],
  "Kage": ["g:Kage"],
  "Taijutsu 03": ["a:Taijutsu:3"],
  "Perito armamentista (Kenjutsu), Kakuran Taijutsu": ["t:Perito em Kenjutsu", "j:Kakuran Taijutsu"],
  "Kage Buyō": ["j:Kage Buyō"],
  "Total falta de maturidade": ["z:total falta de maturidade"],
  "Ser da Kaiseki-han ou Clã Yamanaka.": [{ o: ["c:Yamanaka", "z:ser da Kaiseki-han"] }],
  "ANBU": ["z:ser da ANBU"],
  "Kuchiyose no Jutsu": ["h:Kuchiyose no Jutsu"],
  "Conhecer os selos de Fūja Hōin": ["z:conhecer os selos de Fūja Hōin"],
  "Tokubetsu Jōnin": ["g:Tokubetsu Jōnin"],
  "Perito em Fūinjutsu, Katon": [FUIN, "h:Katon"],
  "Perito em Fūinjutsu": [FUIN],
  "Perito em Fūinjutsu (opcional)": "Perito em Fūinjutsu (opcional)",
  "Yang 10, Grande Vitalidade. Ser do Clã Senju (Mokuton), ou Clã Uzumaki com Kongō Fūsa completo, Clã Kaguya, ou ser hospedeiro de Kurama (Bijū).Um usuário do Shirohebi no Chikara pode adquirir a habilidade sem Grande Vitalidade.":
    ["s:Yang:10", { o: ["t:Grande Vitalidade", "z:ter Shirohebi no Chikara"] },
      { o: ["c:Senju", { a: ["c:Uzumaki", "ht:Kongō Fūsa"] }, "c:Kaguya", "z:ser hospedeiro de Kurama"] }]
};
/* Técnicas que a cópia da página traz sem a linha "Rank: …" (rank "?" = o Hub avisa para conferir no fórum) */
const SEM_RANK = {
  "Kakuremino no Jutsu": "Ninjutsu",
  "Kumo-Ryū Omotegiri": "Taijutsu, Kenjutsu",
  "Kumo-Ryū Omotegiri (giratório)": "Taijutsu, Kenjutsu"
};
/* O fórum dá vários tipos à técnica; o Hub usa um só (mesma ordem do atualizar-dados.js) */
const TIPOS = [["Bukijutsu"], ["Kenjutsu", "Bukijutsu"], ["Shurikenjutsu"], ["Fūinjutsu"], ["Juinjutsu"], ["Kekkaijutsu"], ["Genjutsu"], ["Bunshinjutsu"], ["Taijutsu"]];
const tipoDe = t => { const r = TIPOS.find(([n]) => t.includes(n)); return r ? r[1] || r[0] : "Ninjutsu"; };
const traco = s => (s || "").trim().replace(/^—$/, "");
const CAMPOS = /^Rank:\s*(\S+)\s+Requisitos:\s*(.*?)\s*(?:Tipo:\s*(.*?)\s*)?(?:Elemento:\s*(.*?)\s*Classe:\s*(.*?)\s*Selos de mão:\s*(.*?)\s*Alcance:\s*([^()]*)\([^)]*\))?\s*(?:Descrição:\s*(.*))?$/;

function extrair(regras) {
  const ini = regras.indexOf("\n# Jutsus Extras\n"); if (ini < 0) throw new Error("Não achei a página “# Jutsus Extras” no regras.md.");
  const fim = regras.indexOf("\n# ", ini + 5);
  const L = regras.slice(ini, fim < 0 ? undefined : fim).split("\n").map(s => s.trim()).filter(Boolean);
  const out = []; let grupo = "", at = null, parte = "";
  const novo = (nome, campos) => {
    const [, rank, rt, tipo, elem, classe, selos, alc, desc] = campos || [null, "?", "", SEM_RANK[nome]];
    if (traco(rt) && !(rt in REQ)) throw new Error(`Requisito novo em ${nome}: "${rt}". Inclua na tabela REQ.`);
    const letras = (s, m) => Object.entries(m).filter(([n]) => (s || "").includes(n)).map(([, l]) => l).join("");
    at = { l: [nome, rank, tipoDe(tipo || ""), letras(classe, { Ofensivo: "O", Defensivo: "D", Suplementar: "S" }), letras(alc, { Curto: "C", Médio: "M", Longo: "L" }),
      "", { Yin: "y", Yang: "Y" }[elem] || "", "", traco(selos), (/Cooperação/.test(tipo) ? "c" : "") + (/Kinjutsu/.test(tipo) ? "k" : ""), ""], g: grupo };
    if (traco(rt)) { at.r = REQ[rt]; at.rt = rt.replace(/\.(?=[A-Z])/, ". "); }
    at.d = desc || ""; at.e = ""; parte = "d"; out.push(at);
  };
  L.forEach((l, i) => {
    const prox = L[i + 1] || "", campos = CAMPOS.exec(prox);
    if (/^Jutsus Básicos/.test(l)) { grupo = "Básicos"; at = null; return; }
    if (/^(Ninjutsus|Taijutsus|Genjutsus|Fūinjutsus) Extras$/.test(l)) { grupo = l; at = null; return; }
    if (l === "Habilidades Gerais") { grupo = "Habilidade geral"; at = null; return; }
    if (campos) return novo(l, campos);
    if (CAMPOS.test(l) || /^Estreia:/.test(l)) return;
    if (l in SEM_RANK) return novo(l, null);
    if (!at) return;
    // O segundo Omotegiri vem sem nome: é uma "Descrição:" repetida logo depois do "Especial:"
    if (/^Descrição:/.test(l) && at.d) novo("Kumo-Ryū Omotegiri (giratório)", null);
    const m = /^(Descrição|Especial):\s*(.*)$/.exec(l); if (m) parte = m[1] === "Especial" ? "e" : "d";
    const txt = m ? traco(m[2]) : l; if (txt) at[parte] += (at[parte] ? "\n" : "") + txt;
  });
  out.forEach(x => { if (!x.e) delete x.e; });
  return out;
}

if (require.main === module) {
  const j = extrair(fs.readFileSync(path.join(RAIZ, "regras/regras.md"), "utf8"));
  fs.writeFileSync(path.join(RAIZ, "jutsus-extras.json"), `{"fonte":"dattebayo.ninja/regras/jutsus-extras","lido":"${LIDO}","j":[\n${j.map(x => JSON.stringify(x)).join(",\n")}\n]}\n`);
  console.log(`Pronto: ${j.length} jutsus extras. Sem rank na cópia da página: ${j.filter(x => x.l[1] === "?").map(x => x.l[0]).join(", ") || "nenhum"}.`);
}
module.exports = { extrair, REQ };
