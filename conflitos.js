/* ===== O que não combina =====
   Ideia simples: o conflitos.json é uma lista de "isto não combina com aquilo, por este motivo".
   Este arquivo olha a build do ninja (o que ele tem + o que está no plano) e, para cada
   talento, habilidade base ou técnica, responde: "isso briga com alguma coisa que já está aqui?".

   Além da lista, ele descobre sozinho dois tipos de briga, lendo os requisitos do build.json:
   - "não ter X": o fórum diz que A não aceita X (ex.: Berserk não aceita Juin);
   - "teto": uma desvantagem trava um atributo, e o outro item pede mais do que isso
     (ex.: Inapto em Ninjutsu trava em 2, e uma técnica Rank B pede Ninjutsu 3).

   Função que os outros arquivos usam:
     conflitosDe(tipo, id, X) → [{com, motivo, nivel, fonte, leitura, tipo, id}]
       tipo: "hb", "tal" ou "j" · id: o do planejador · X: o resultado de bctx(ficha)
     A lista vem vazia quando está tudo bem.
   Usa coisas do app.js: BD, BTS, BHS, BTN, BHN, JMAP, JREQ, JH, ATK, nkey, esc, bctx, cev, $ ... */

let CF = null; // o conteúdo do conflitos.json, já organizado por item
const CF_ORDEM = ["proibido", "naosoma", "atrapalha"]; // do mais grave para o mais leve

/* Cada item tem uma "etiqueta" de texto: "h:juin" (habilidade base), "t:calmo" (talento), "j:shiden" (técnica) */
const cfRef = (tipo, id) => tipo === "j" ? "j:" + nkey(id) : (tipo === "hb" ? "h:" : "t:") + id;
const cfTipo = ref => ref[0] === "h" ? "hb" : ref[0] === "t" ? "tal" : "j";
const cfId = ref => ref.slice(2);
const cfArruma = ref => ref[0] === "j" ? "j:" + nkey(ref.slice(2)) : ref;
function cfNome(ref) {
  const id = cfId(ref);
  if (ref[0] === "h") return BHS.get(id)?.n || id.replace(/^\?/, "");
  if (ref[0] === "t") { const t = BTS.get(id); return t ? t.n + (/^(vicio|sobrepeso)/.test(id) ? ` (${t.c} pt${t.c === 1 ? "" : "s"})` : "") : id; }
  return JMAP.get(id)?.[0] || CF?.nomes.get(id) || id;
}

/* Lê o conflitos.json e monta um índice: etiqueta → lista de pares em que ela aparece */
async function carregarConflitos() {
  try {
    const d = await (await fetch("conflitos.json", { cache: "no-cache" })).json();
    const indice = new Map(), nomes = new Map();
    const guarda = (de, para, par) => { if (!indice.has(de)) indice.set(de, []); indice.get(de).push({ para, par }); };
    d.pares.forEach(par => {
      [...par.a, ...par.b].forEach(r => { if (r[0] === "j") nomes.set(nkey(cfId(r)), cfId(r)); });
      par.a.forEach(a => par.b.forEach(b => { guarda(cfArruma(a), cfArruma(b), par); guarda(cfArruma(b), cfArruma(a), par); }));
    });
    CF = { ...d, indice, nomes };
  } catch (e) { CF = null; }
  conflitosProntos();
}

/* Redesenha as telas que mostram os avisos. O app.js também chama isto quando o build.json chega. */
function conflitosProntos() {
  if (!CF || !BD || BD.erro) return;
  if (!$("view-build").hidden) renderBuild();
  if (!editing && !$("view-personagens").hidden && selId) renderDetail();
  tabelaConflitos();
}

/* ---- Requisitos de um item (lista de condições do build.json) ---- */
// O que cada rank pede de atributo, pela página "Jutsus" das regras
const CF_BASE = {
  nin: { D: { nin: 1, sel: 1, int: 1 }, C: { nin: 2, sel: 1, int: 1 }, B: { nin: 3, sel: 2, int: 1 }, A: { nin: 4, sel: 3, int: 2 }, S: { nin: 5, sel: 3, int: 3 } },
  gen: { D: { gen: 1, int: 1, sel: 1 }, C: { gen: 2, int: 1, sel: 1 }, B: { gen: 3, int: 2, sel: 1 }, A: { gen: 4, int: 4, sel: 1 }, S: { gen: 5, int: 5, sel: 1 } },
  tai: { D: { tai: 1, vel: 1, for: 1 }, C: { tai: 2, vel: 1, for: 1 }, B: { tai: 3, vel: 2, for: 1 }, A: { tai: 4, vel: 3, for: 2 }, S: { tai: 5, vel: 3, for: 3 } }
};
function cfPedeRank(tipo, rank) {
  let r = String(rank || "").replace("Rank ", "").replace("S+", "S");
  if (r[0] === "—") r = "D"; // rank variável: dá para usar na versão mais fraca
  const fam = tipo === "Genjutsu" ? "gen" : ["Taijutsu", "Bukijutsu", "Shurikenjutsu", "Nintaijutsu"].includes(tipo) ? "tai" : "nin";
  const pede = { ...(CF_BASE[fam][r] || {}) };
  if (!CF_BASE[fam][r]) return pede;
  if (tipo === "Nintaijutsu") pede.nin = "DCBAS".indexOf(r);
  if (tipo === "Fūinjutsu" || tipo === "Juinjutsu") { pede.sel += 2; pede.int += 1; }
  return pede;
}
/* Devolve as condições do item. A técnica também pede uma das suas habilidades base. */
function cfReqs(ref) {
  const id = cfId(ref), lista = r => !r ? [] : Array.isArray(r) ? r : [r];
  if (ref[0] === "t") return lista(BTS.get(id)?.r);
  if (ref[0] === "h") { const h = BHS.get(id); return h ? [...lista(h.r), ...lista(h.qs?.[0]?.r)] : []; }
  const hbs = JH.get(id) || [], req = JREQ.get(id), j = JMAP.get(id);
  return [...(hbs.length ? [{ o: hbs.map(n => "h:" + n) }] : []), ...(req && typeof req === "object" ? lista(req) : []), ...(j ? [`u:${j[2]}:${j[1]}`] : [])];
}
// "h:Juin" (nome do fórum) → "h:juin" (etiqueta)
function cfDoNome(cond) {
  const m = /^~?(h|ht|t|j):(.+)$/.exec(cond); if (!m) return "";
  if (m[1] === "j") return "j:" + nkey(m[2]);
  if (m[1] === "t") { const t = BTN.get(nkey(m[2])); return t ? "t:" + t.s : ""; }
  const h = BHN.get(nkey(m[2].split(":")[0])); return h ? "h:" + h.s : "";
}
/* O que o item não aceita: as condições que começam com "!" */
const cfProibe = ref => new Set(cfReqs(ref).filter(c => typeof c === "string" && c[0] === "!").map(c => cfDoNome(c.slice(1))).filter(Boolean));
/* Tetos de atributo que o item traz. O item também herda o teto da desvantagem que ele exige (ex.: Samurai). */
function cfTetos(ref) {
  const out = []; const t = CF.tetos.find(x => x.de === ref); if (t) return [{ ...t, dono: ref }];
  cfReqs(ref).forEach(c => {
    const ops = typeof c === "string" ? [c] : c.o || []; if (!ops.length) return;
    const tts = ops.map(o => typeof o === "string" && CF.tetos.find(x => x.de === cfDoNome(o))); if (!tts.every(Boolean)) return;
    out.push({ ...tts.reduce((a, b) => Math.max(...Object.values(b.max)) > Math.max(...Object.values(a.max)) ? b : a), dono: ref }); // com várias opções, vale o teto mais folgado
  });
  return out;
}
/* A condição "c" (do outro item) bate no que A proíbe ou no teto que A traz? Devolve o motivo, ou null. */
function cfBate(c, A, visto) {
  if (c && typeof c === "object") {
    const rs = (c.o || c.a || []).map(x => cfBate(x, A, visto));
    return c.o ? (rs.length && rs.every(Boolean) ? rs[0] : null) : rs.find(Boolean) || null; // "um destes": só bate se todas as opções baterem
  }
  if (typeof c !== "string" || c[0] === "!") return null;
  let pede = null; const [ty, a, b] = c.replace(/^~/, "").split(":");
  if (ty === "a") pede = { [ATK[nkey(a)]]: +b };
  else if (ty === "u") pede = cfPedeRank(a, b);
  else if (ty === "q") pede = cfPedeRank(b, a);
  if (pede) {
    for (const t of A.tetos) for (const k in t.max) if ((pede[k] || 0) > t.max[k]) return { teto: t, k, pede: pede[k] };
    if (ty === "u" && nkey(a) === "genjutsu") { const t = A.tetos.find(x => x.semTipo === "Genjutsu"); if (t) return { teto: t, gen: true }; }
    return null;
  }
  const ref = cfDoNome(c); if (!ref) return null;
  if (A.proibe.has(ref)) return { ref };
  if (visto.has(ref) || ref === A.ref) return null;
  visto.add(ref);
  const r = cfReqs(ref).map(x => cfBate(x, A, visto)).find(Boolean); // olha também o que o requisito pede
  return r ? { ...r, via: r.via || ref } : null;
}
/* A proíbe B (direto, ou por algo que B exige)? Devolve um aviso pronto, ou null. */
function cfRegraAuto(refA, refB) {
  const A = cfItem(refA); if (!A.proibe.size && !A.tetos.length) return null;
  const nA = cfNome(refA), nB = cfNome(refB);
  if (A.proibe.has(refB)) return { nivel: "proibido", motivo: `${nA} não aceita quem tem ${nB}.`, fonte: cfFonteReq(refA) };
  const r = cfReqs(refB).map(c => cfBate(c, A, new Set([refB]))).find(Boolean); if (!r) return null;
  const via = r.via ? `${nB} precisa de ${cfNome(r.via)}, que` : nB;
  if (r.ref) return { nivel: "proibido", motivo: `${nB} precisa de ${cfNome(r.ref)}, e ${nA} não aceita quem tem ${cfNome(r.ref)}.`, fonte: cfFonteReq(refA) };
  const t = r.teto, dono = t.de === refA ? nA : `${nA} exige ${cfNome(t.de)}, que`;
  if (r.gen) return { nivel: "proibido", motivo: `${nB} é um genjutsu. ${dono} só deixa usar o Genjutsu: Kai.`, fonte: t.f };
  const attr = ATTRS.find(x => x[0] === r.k)[1];
  return { nivel: t.n || "proibido", motivo: `${via} pede ${attr} ${r.pede}. ${dono} trava ${attr} em ${t.max[r.k]}.`, fonte: t.f };
}
const cfFonteReq = ref => { const x = ref[0] === "t" ? BTS.get(cfId(ref)) : BHS.get(cfId(ref)); return x?.rt || x?.rqf || ""; };
/* Guarda as contas de cada item, para não refazer a cada tecla digitada */
const cfMemo = new Map(), cfAutoMemo = new Map();
function cfItem(ref) {
  if (!cfMemo.has(ref)) cfMemo.set(ref, { ref, proibe: cfProibe(ref), tetos: cfTetos(ref) });
  return cfMemo.get(ref);
}
function cfAuto(a, b) {
  const k = a + "|" + b;
  if (!cfAutoMemo.has(k)) cfAutoMemo.set(k, cfRegraAuto(a, b) || cfRegraAuto(b, a));
  return cfAutoMemo.get(k);
}

/* ---- A pergunta principal ---- */
function cfDaBuild(X) { // etiquetas de tudo que está na ficha ou no plano (guardadas no próprio X)
  if (!X._cf) X._cf = [...new Set([...[...X.ownH, ...X.planH].map(s => "h:" + s), ...[...X.ownT, ...X.planT].map(s => "t:" + s), ...[...X.ownJ, ...X.planJ].map(k => "j:" + k)])];
  return X._cf;
}
const cfTem = (cond, X) => cev(cond, X)[0] === 1;
const cfNoLimite = (L, ref) => L.itens ? L.itens.includes(ref) : L.categoria ? ref[0] === "h" && BHS.get(cfId(ref))?.k === L.categoria : ref[0] === "j" && JMAP.get(cfId(ref))?.[2] === L.tipo;

function conflitosDe(tipo, id, X) {
  if (!CF || !BD || BD.erro || !X) return [];
  const eu = cfRef(tipo, id), outros = cfDaBuild(X).filter(r => r !== eu), achados = new Map();
  // Um aviso por parceiro: se houver dois, fica o mais grave
  const anota = (ref, com, r) => {
    const novo = { com, motivo: r.motivo || r.m, nivel: r.nivel || r.n, fonte: r.fonte ?? r.f ?? "", leitura: !!r.l, tipo: ref ? cfTipo(ref) : "", id: ref ? cfId(ref) : "" };
    const chave = ref || com, velho = achados.get(chave);
    if (!velho || CF_ORDEM.indexOf(novo.nivel) < CF_ORDEM.indexOf(velho.nivel)) achados.set(chave, novo);
  };
  const naBuild = new Set(outros);
  // 1) pares do conflitos.json
  (CF.indice.get(eu) || []).forEach(({ para, par }) => {
    if (naBuild.has(para) && (!par.se || cfTem(par.se, X)) && !(par.exc && cfTem(par.exc, X))) anota(para, cfNome(para), par);
  });
  // 2) o que os requisitos do fórum já dizem
  outros.forEach(o => { const r = cfAuto(eu, o); if (r) anota(o, cfNome(o), r); });
  // 3) clã
  if (X.cla) CF.clas.forEach(c => { if (c.b.includes(eu) && (c.cla === "*" || nkey(X.cla).includes(nkey(c.cla)))) anota("", "clã " + X.cla, c); });
  // 4) limites ("no máximo N destes")
  CF.limites.forEach(L => {
    if (!cfNoLimite(L, eu)) return;
    const max = L.max + (L.mais && cfTem(L.mais, X) ? 1 : 0), juntos = outros.filter(o => cfNoLimite(L, o));
    if (juntos.length >= max) juntos.forEach(o => anota(o, cfNome(o), L));
  });
  // 5) bônus de Força/Velocidade que passam de +6
  const B = CF.bonusFV;
  if (B.itens[eu] && !cfTem(B.livre, X)) outros.forEach(o => { if (B.itens[o] && B.itens[o] + B.itens[eu] > B.limite) anota(o, cfNome(o), B); });
  // 6) Bom no que faz: até 4 habilidades base (sem contar as extras)
  //    O hbVagas tira as extras e as que viraram evolução (evolucoes.js)
  const V = CF.vagas, conta = r => r[0] === "h", nomesHB = outros.filter(conta).map(r => hbNome(cfId(r)));
  const hbs = hbVagas(nomesHB, X.evo), comEu = hbVagas([...nomesHB, hbNome(cfId(eu))], X.evo);
  if (eu === V.de && hbs > V.max) anota("", hbs + " habilidades base", V);
  else if (conta(eu) && naBuild.has(V.de) && comEu > V.max && comEu > hbs) anota(V.de, cfNome(V.de), V);
  // 7) Mestiço: kekkei genkais elementais precisam de um elemento em comum
  const M = CF.mestico, meus = M.elementos[eu];
  if (meus && cfTem(M.se, X)) outros.forEach(o => { const e = M.elementos[o]; if (e && !e.some(x => meus.includes(x))) anota(o, cfNome(o), M); });
  return [...achados.values()].sort((a, b) => CF_ORDEM.indexOf(a.nivel) - CF_ORDEM.indexOf(b.nivel) || a.com.localeCompare(b.com, "pt"));
}

/* Todos os conflitos da build, sem repetir (A com B é o mesmo que B com A) */
function conflitosDaBuild(X) {
  if (!CF || !BD || BD.erro) return [];
  const vistos = new Set(), out = [];
  cfDaBuild(X).forEach(ref => conflitosDe(cfTipo(ref), cfId(ref), X).forEach(c => {
    if (c.motivo === CF.vagas.m && c.id) return; // o "Bom no que faz" já avisa uma vez só, sem repetir em cada habilidade base
    const outro = c.id ? cfRef(c.tipo, c.id) : c.com, k = [ref, outro].sort().join("|");
    if (!vistos.has(k)) { vistos.add(k); out.push({ ...c, nome: cfNome(ref) }); }
  }));
  return out.sort((a, b) => CF_ORDEM.indexOf(a.nivel) - CF_ORDEM.indexOf(b.nivel));
}
/* A ficha só conta o que o ninja já tem: sem plano e sem simulação */
function ctxDaFicha(p0) {
  const X = bctx(p0); X.cla = p0.cla || ""; X.attrs = norm(p0).attrs;
  X.supT.forEach(s => X.ownT.add(s)); X.supT = new Set(); // a ficha ainda tem as que a build vai superar
  X.planT = new Set(); X.planH = new Set(); X.planJ = new Set(); evoNoCtx(X);
  return X;
}

/* ---- Desenho ---- */
const cfNivel = n => `<span class="cf-n cf-${n}">${esc(CF.niveis[n])}</span>`;
/* O "!" que aparece ao lado do nome */
function cfSelo(lista) {
  if (!lista || !lista.length) return "";
  const txt = "Não combina com " + lista.map(c => c.com).join(", ");
  return ` <span class="cf-selo cf-${lista[0].nivel}" role="img" aria-label="${esc(txt)}" title="${esc(txt)}">!</span>`;
}
/* Junta avisos com o mesmo motivo numa linha só ("Katon, Suiton: ...") */
function cfAgrupa(lista) {
  const g = new Map();
  lista.forEach(c => { const k = (c.nome || "") + "|" + c.nivel + "|" + c.motivo; if (g.has(k)) g.get(k).coms.push(c.com); else g.set(k, { ...c, coms: [c.com] }); });
  return [...g.values()];
}
const cfItemHtml = c => `<li>${cfNivel(c.nivel)} <b>${c.nome ? esc(c.nome) + " + " : ""}${esc(c.coms.join(", "))}</b><p>${esc(c.motivo)}</p>${c.fonte ? `<p class="note">Regra: “${esc(c.fonte)}”${c.leitura ? " O texto não cita este caso pelo nome; na dúvida, confirme com a staff." : ""}</p>` : ""}</li>`;
/* Aviso dentro do item aberto no planejador */
function cfDetalhe(lista) {
  return lista && lista.length ? `<div class="cf-box"><h3>! Não combina com a sua build</h3><ul>${cfAgrupa(lista).map(cfItemHtml).join("")}</ul></div>` : "";
}
/* Resumo no topo do planejador e na ficha */
function cfResumo(X, titulo) {
  const lista = conflitosDaBuild(X); if (!lista.length) return "";
  const g = cfAgrupa(lista);
  return `<details class="cf-box" data-cf-resumo${CF.fechado ? "" : " open"}><summary>! ${esc(titulo)} (${g.length})</summary><ul>${g.map(cfItemHtml).join("")}</ul></details>`;
}
// Lembra se a pessoa fechou o resumo, para ele não abrir de novo a cada clique
document.addEventListener("toggle", e => { if (CF && e.target.matches?.("[data-cf-resumo]")) CF.fechado = !e.target.open; }, true);

/* Lista completa na aba Tabelas */
function tabelaConflitos() {
  const el = $("tb-conf-lista"); if (!el || !CF || !BD || BD.erro) return;
  const linhas = [], nomes = refs => refs.map(r => cfNome(cfArruma(r))).join(", ");
  CF.pares.forEach(p => linhas.push([p.n, nomes(p.a), nomes(p.b), p.m]));
  CF.clas.forEach(c => linhas.push([c.n, c.cla === "*" ? "Qualquer clã" : "Clã " + c.cla, nomes(c.b), c.m]));
  CF.limites.forEach(L => linhas.push([L.n, L.nome, "mais de " + L.max, L.m]));
  CF.tetos.forEach(t => linhas.push([t.n || "proibido", nomes([t.de]), t.semTipo ? "Genjutsus e o que pede mais Genjutsu" : "O que pede mais " + Object.keys(t.max).map(k => ATTRS.find(x => x[0] === k)[1]).join(" ou "), t.f]));
  BD.t.forEach(t => { const pr = cfProibe("t:" + t.s); if (pr.size) linhas.push(["proibido", t.n, nomes([...pr]), "Requisito do fórum: " + t.rt]); });
  linhas.push([CF.bonusFV.n, "Transformações e bônus", nomes(Object.keys(CF.bonusFV.itens)), CF.bonusFV.m]);
  linhas.push([CF.vagas.n, cfNome(CF.vagas.de), "mais de 4 habilidades base", CF.vagas.m]);
  linhas.push([CF.mestico.n, "Mestiço", "kekkei genkais sem elemento em comum", CF.mestico.m]);
  el.innerHTML = CF_ORDEM.map(n => { const g = linhas.filter(l => l[0] === n);
    return `<details class="box"><summary>${esc(CF.niveis[n])} (${g.length})</summary><ul class="cf-lista">${g.map(l => `<li><b>${esc(l[1])}</b> com <b>${esc(l[2])}</b><p>${esc(l[3])}</p></li>`).join("")}</ul></details>`; }).join("");
}

carregarConflitos();
