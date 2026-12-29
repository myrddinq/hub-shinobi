/* Vagas de habilidade base (HB): evoluções, que tomam o lugar de outra, e extras, que não contam no limite de 6.
   Para incluir um caso, copie uma linha do EVO e troque os nomes (iguais aos do fórum):
     evo      a habilidade nova
     de       a habilidade que ela substitui
     mantem   true = quem tem a nova ainda cumpre os requisitos da antiga
     opcional true = só substitui se o jogador marcar a caixinha (fica guardado em ficha.evo)
     fonte    o trecho da regra
   Depois rode: node ferramentas/testar-evolucoes.js
   Ficam de fora, porque a regra diz que ocupam vaga própria: Kuroi Kaminari, Shōton, Taiton e Rinnegan;
   e as Evoluções Maiores que não dizem "substitui" (Kibaku Nendo, Hitokugutsu, Shirohigi). */
const EVO = [
  ...["Enton", "Kamui", "Kotoamatsukami", "Tsukuyomi"].map(n => ({ evo: "Mangekyō Sharingan - " + n, de: ["Sharingan"], mantem: true, fonte: "o substitui como habilidade base" })),
  { evo: "Tenseigan", de: ["Byakugan - Sōke", "Byakugan - Bunke"], mantem: true, fonte: "O Tenseigan substitui o Byakugan como habilidade e retem todas as suas técnicas derivadas" },
  { evo: "Meiton", de: ["Kyūinjutsu"], mantem: false, fonte: "Meiton substitui o Kyūinjutsu como habilidade base" },
  { evo: "Fūton: Rasenshuriken", de: ["Fūton"], mantem: true, opcional: true, fonte: "substituindo a habilidade base Fūton permanentemente, caso deseje. Essa escolha não pode ser revertida" }
];

/* HBs "extra": aparecem na ficha, mas não contam no limite de 6.
   "Todas kekkei genkais elementais são habilidades base extra" (quem gasta vaga são os elementos que as formam).
   Shōton e Taiton ficam de fora: a regra delas diz que ocupam o próprio slot. */
const HB_EXTRA = ["Bakuton", "Futton", "Hyōton", "Jinton", "Jiton", "Mokuton", "Shakuton", "Yōton", "Fushi Tensei"];
const hbExtra = nome => HB_EXTRA.some(n => nkey(n) === nkey(nome));

/* ---- Contas ---- (as listas usam o nome sem acento e em minúsculas, que é o que o nkey devolve) */
const evoVale = (e, escolhas) => !e.opcional || (Array.isArray(escolhas) && escolhas.includes(nkey(e.evo)));
/* Quem foi substituído por quem: Map { "sharingan" → "mangekyo sharingan - enton" } */
function hbTrocas(nomes, escolhas) {
  const tem = new Set(nomes), trocas = new Map();
  EVO.forEach(e => { if (tem.has(nkey(e.evo)) && evoVale(e, escolhas)) e.de.map(nkey).forEach(d => { if (tem.has(d)) trocas.set(d, nkey(e.evo)); }); });
  return trocas;
}
/* Quantas vagas a lista ocupa de verdade */
const hbVagas = (nomes, escolhas) => new Set(nomes.filter(n => !hbExtra(n))).size - hbTrocas(nomes, escolhas).size;
/* Endereço da HB ("sharingan") ou "?nome" → nome para comparar */
const hbNome = s => BHS.has(s) ? nkey(BHS.get(s).n) : String(s).replace(/^\?/, "");

/* Coloca as contas de vaga no contexto da build (chamado pelo bctx e pelo ctxDaFicha) */
function evoNoCtx(X) {
  const nomes = [...X.ownH, ...X.planH].map(hbNome);
  X.trocas = hbTrocas(nomes, X.evo);
  X.extras = [...new Set(nomes.filter(hbExtra))];
  X.hbN = hbVagas(nomes, X.evo);
  // Não cabe mais esta HB? (evolução e extra cabem mesmo com as 6 vagas cheias, porque não gastam vaga)
  X.hbCheio = s => { const n = hbVagas([...nomes, hbNome(s)], X.evo); return n > 6 && n > X.hbN; };
}
/* A evolução que já faz o papel desta HB (ex.: Sharingan para quem tem o Mangekyō) */
function evoQueCobre(nome, X) {
  const k = nkey(nome), nomes = new Set([...X.ownH, ...X.planH].map(hbNome));
  return EVO.find(e => nomes.has(nkey(e.evo)) && evoVale(e, X.evo) && e.de.some(d => nkey(d) === k)) || null;
}
const evoMantem = (nome, X) => !!evoQueCobre(nome, X)?.mantem;

/* ---- Desenho ---- */
const evoLista = L => L.join(" ou ");
function evoEtiqueta(h, X) {
  if (hbExtra(h.n)) return `<span class="b-pts">extra${h.v ? " ·" : ""}</span>`;
  const e = EVO.find(e => nkey(e.evo) === nkey(h.n)), por = evoQueCobre(h.n, X);
  const txt = por ? `virou ${por.evo}` : e ? (e.opcional && !evoVale(e, X.evo) ? `pode substituir ${evoLista(e.de)}` : `evolução de ${evoLista(e.de)}`) : "";
  return txt ? `<span class="b-pts">${esc(txt)}${h.v ? " ·" : ""}</span>` : "";
}
function evoCaixa(e, X, pode) {
  return `<label class="c"><input type="checkbox" data-evo="${esc(nkey(e.evo))}"${evoVale(e, X.evo) ? " checked" : ""}${pode ? "" : " disabled"}> Usar como evolução: ${esc(e.evo)} fica no lugar de ${esc(evoLista(e.de))}</label>
    <p class="note">Assim não gasta vaga nova. No fórum essa troca é permanente; aqui você pode marcar e desmarcar para testar. A regra não diz se as técnicas de ${esc(evoLista(e.de))} continuam disponíveis: confirme com a staff.</p>`;
}
/* Dentro da HB aberta */
function evoDetalhe(h, X, pode) {
  if (hbExtra(h.n)) return `<p><b>Habilidade extra:</b> aparece na ficha, mas não conta no limite de 6.</p>`;
  const e = EVO.find(e => nkey(e.evo) === nkey(h.n)), por = evoQueCobre(h.n, X);
  if (por) return `<p><b>Não ocupa vaga:</b> ${esc(por.evo)} está no lugar desta habilidade.</p>`;
  if (!e) return "";
  return `<div class="stack tight"><h3>Evolução</h3>${e.opcional ? evoCaixa(e, X, pode) : `<p>Toma o lugar de ${esc(evoLista(e.de))}, sem gastar vaga nova.</p>`}<p class="note">Regra: “${esc(e.fonte)}”</p></div>`;
}
/* Embaixo dos números do planejador */
function evoResumo(X, pode) {
  const nomes = new Set([...X.ownH, ...X.planH].map(hbNome)), real = k => BHN.get(k)?.n || k;
  const feitas = [...X.trocas].filter(([, evo]) => !EVO.find(e => nkey(e.evo) === evo).opcional);
  const opc = EVO.filter(e => e.opcional && nomes.has(nkey(e.evo)) && e.de.some(d => nomes.has(nkey(d))));
  return (feitas.length ? `<p class="note"><b>Evoluções:</b> ${feitas.map(([d, evo]) => `${esc(real(evo))} no lugar de ${esc(real(d))}`).join("; ")}. Não gastam vaga nova.</p>` : "")
    + opc.map(e => `<div class="stack tight">${evoCaixa(e, X, pode)}</div>`).join("");
}
/* Para a IA saber por que a lista tem mais nomes do que vagas ocupadas */
const evoParaIA = X => ({ ...(X.extras.length ? { extras_que_nao_ocupam_vaga: X.extras.map(k => BHN.get(k)?.n || k) } : {}), ...(X.trocas.size ? { evolucoes_que_nao_ocupam_vaga_nova: [...X.trocas].map(([d, e]) => `${BHN.get(e)?.n || e} no lugar de ${BHN.get(d)?.n || d}`) } : {}) });
