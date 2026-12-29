/* Habilidades base de clã: quem não é do clã só pode ter as que dão para TRANSPLANTAR.
   As outras (Kikaichū, Karorī Kontorōru...) ficam escondidas no planejador.

   De onde vem a lista: página "Transplantes" e página "Habilidades Base" das regras
   ("Certas HBs como Kekkei Genkai, Técnicas Oculares e alguns Hijutsus são transplantáveis").
   Para liberar mais uma, copie uma linha e troque o nome (igual ao do fórum):
     fonte     o trecho da regra
     elementos precisa já ter um destes para o corpo aceitar o transplante
   Depois rode: node ferramentas/testar-cla-exclusivas.js */
const TP_OCULAR = "Certas HBs como Kekkei Genkai, Técnicas Oculares e alguns Hijutsus são transplantáveis";
const TP_ELEMENTO = "O paciente precisa possuir pelo menos um dos elemento que compõem a kekkei genkai, antes do transplante";
const TRANSPLANTES = {
  "Sharingan": { fonte: "O paciente recebe um ou mais olhos com Sharingan" },
  "Byakugan - Sōke": { fonte: "O paciente recebe um ou mais olhos com Byakugan" },
  "Byakugan - Bunke": { fonte: "O paciente recebe um ou mais olhos com Byakugan" },
  "Akagan": { fonte: TP_OCULAR },
  "Ketsuryūgan": { fonte: TP_OCULAR },
  "Shikotsumyaku": { fonte: TP_OCULAR },
  "Sōma no Kō": { fonte: TP_OCULAR },
  "Senninka": { fonte: "para aqueles que obtém suas células transplantadas em seu corpo" },
  "Hyōton": { fonte: TP_ELEMENTO, elementos: ["Fūton", "Suiton"] },
  "Mokuton": { fonte: TP_ELEMENTO, elementos: ["Doton", "Suiton"] }
};

/* Clãs que os requisitos da habilidade pedem. Ex.: Kikaichū → ["Aburame"]; Katon → [].
   Mangekyō e Tenseigan não entram: pedem o olho anterior, que pode ser transplantado. */
function hbClas(h) {
  const clas = new Set();
  const anda = r => {
    if (!r) return;
    if (typeof r === "object") (Array.isArray(r) ? r : r.o || r.a || []).forEach(anda);
    else if (r.startsWith("c:")) clas.add(r.slice(2));
  };
  anda(h.r); anda(h.qs && h.qs[0] && h.qs[0].r);
  return [...clas];
}
/* É de clã, e o ninja não é desse clã? */
function hbDeOutroCla(h, X) {
  const clas = hbClas(h);
  return clas.length > 0 && !clas.some(c => cev("c:" + c, X)[0] === 1);
}
/* O transplante que daria esta habilidade a este ninja (ou null) */
const hbTransplante = (h, X) => hbDeOutroCla(h, X) ? TRANSPLANTES[h.n] || null : null;
/* Esconder da lista? O que já está na ficha ou no plano nunca some. */
const hbEscondida = (h, X) => !X.ownH.has(h.s) && !X.planH.has(h.s) && hbDeOutroCla(h, X) && !TRANSPLANTES[h.n];
/* Requisitos do caminho por transplante, no mesmo formato do hbEval (app.js) */
function tpItens(tp, X) {
  const it = [[2, "transplante (precisa de amostra e de vaga; conferir com a staff)"]];
  if (tp.elementos) it.push(cev({ o: tp.elementos.map(e => "h:" + e) }, X));
  return it;
}
/* Tudo o que o planejador deixa de mostrar: habilidades (h) e as técnicas que só elas ensinam (j) */
function claEscondidas(X) {
  const h = BD.h.filter(x => hbEscondida(x, X)), nomes = new Set(h.map(x => nkey(x.n)));
  const j = r => { const k = nkey(r[0]), donos = JH.get(k) || []; return donos.length > 0 && donos.every(n => nomes.has(nkey(n))) && !X.ownJ.has(k) && !X.planJ.has(k); };
  return { h, nomes, j };
}
/* Aviso para ninguém achar que sumiu coisa do catálogo */
function claAviso(fora, oque) {
  if (!fora.h.length) return "";
  return `<p class="note">${oque} de outros clãs que não dão para transplantar não aparecem aqui: ${esc(fora.h.map(x => x.n).join(", "))}. Para ver as de um clã, escolha-o em “Simular atributos, graduação e clã”.</p>`;
}
