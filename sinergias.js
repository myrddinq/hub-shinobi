/* ===== O que combina com o meu ninja (sinergias) =====
   Duas etapas, como um olheiro e um técnico de time:

   1. O OLHEIRO (este arquivo, sem IA): olha cada habilidade base e cada vantagem
      do catálogo e dá pontos quando ela "conversa" com a ficha: é do clã, usa um
      elemento que o ninja já tem, abre técnicas, combina com o atributo mais forte...
      Tudo sai dos dados do fórum, então ele nunca inventa uma habilidade.
   2. O TÉCNICO (a IA, só quando a pessoa clica): recebe a lista do olheiro e monta
      um conjunto que funcione junto, explicando o porquê.

   Este arquivo usa coisas do app.js (BD, JDB, bctx, cev, hbSt, talSt...), do clas.js
   (cadaReq, CLA_EXTRA) e, se existir, a lista do que não combina: conflitosDe(). */

/* ---------- Regras que o catálogo não traz em dados ---------- */
// Requisitos de atributo por rank (página "Jutsus" das regras)
const SN_RANK = {
  Ninjutsu: { D: { nin: 1, sel: 1, int: 1 }, C: { nin: 2, sel: 1, int: 1 }, B: { nin: 3, sel: 2, int: 1 }, A: { nin: 4, sel: 3, int: 2 }, S: { nin: 5, sel: 3, int: 3 } },
  Genjutsu: { D: { gen: 1, int: 1, sel: 1 }, C: { gen: 2, int: 1, sel: 1 }, B: { gen: 3, int: 2, sel: 1 }, A: { gen: 4, int: 4, sel: 1 }, S: { gen: 5, int: 5, sel: 1 } },
  Taijutsu: { D: { tai: 1, vel: 1, for: 1 }, C: { tai: 2, vel: 1, for: 1 }, B: { tai: 3, vel: 2, for: 1 }, A: { tai: 4, vel: 3, for: 2 }, S: { tai: 5, vel: 3, for: 3 } },
};
// Cada personagem pode ter até 2 Estilos de Luta (página "Habilidades Base")
const SN_ESTILOS = ["choju-giga", "goken", "kongoken", "samurai", "kugutsu", "oto", "shikigami-no-mai"];
const SN_OLHOS = /sharingan|byakugan|rinnegan|tenseigan|ketsuryugan|akagan|dojutsu/;
const SN_FISICO = ["Taijutsu", "Bukijutsu", "Shurikenjutsu", "Nintaijutsu"];
// Desvantagens que travam atributos: [atributos, máximo]
const SN_TETO = {
  "inapto-em-ninjutsu-02": [["nin"], 2], "inapto-em-ninjutsu-03": [["nin"], 0], "inapto-em-genjutsu": [["gen"], 2],
  "inapto-em-taijutsu-02": [["tai"], 2], "inapto-em-taijutsu-03": [["tai"], 0],
  enfermo: [["sta"], 3], idoso: [["for", "vel"], 3], crianca: [["int", "sel"], 3],
};
const SN_MAESTRIAS = ["Mestre em Ninjutsu", "Mestre em Taijutsu", "Mestre em Genjutsu", "Gênio", "Músculos de Aço", "Rápido", "Vitalidade Lendária", "Mestre em Selos"];
/* Vantagens cujo efeito combina com um jeito de lutar, mas cujo requisito não conta isso.
   [quando(f), motivo]. f = resumo do ninja feito em snFicha(). */
const SN_ESTILO_TAL = {
  "Instinto Superior": [f => f.fisico, "Ajuda quem luta de perto: conta +1 em Velocidade para reagir e +1 em Taijutsu na Aptidão Marcial."],
  "Contragolpeador": [f => f.fisico, "Você luta de perto: depois de defender um golpe, o próximo ataque básico causa o dobro."],
  "Investida": [f => f.fisico, "Você luta de perto: +1 de Velocidade ao avançar 10 m em linha reta."],
  "Hoje não!": [f => f.fisico && f.a.vel >= 3, "Com a sua Velocidade, desviar de um golpe pode jogar o ataque em outro inimigo."],
  "Arte Suave": [f => f.fisico, "Você luta de perto: imobilizar o oponente também causa dano."],
  "Ambidestro": [f => f.armas, "Você usa armas: dá para manejar duas sem perder Aptidão Marcial."],
  "Perito em Kenjutsu": [f => f.tipos.Bukijutsu, "Você tem técnicas de Bukijutsu: a perícia evita perder Aptidão Marcial com espadas."],
  "Perito em Shurikenjutsu": [f => f.tipos.Shurikenjutsu, "Você tem técnicas de Shurikenjutsu."],
  "Mestre das Armas": [f => f.armas, "Você usa armas: trocar de arma a cada turno aumenta o dano dos golpes."],
  "Especialista em Genjutsu": [f => f.a.gen >= 3 && f.a.gen >= f.a.nin && f.a.gen >= f.a.tai, "Genjutsu é o seu forte: libera genjutsus livres e armadilhas de genjutsu."],
  "Especialista em Kekkaijutsu": [f => f.tipos.Kekkaijutsu, "Você tem técnicas de barreira: elas passam a pedir só 1 selo de mão."],
  "Especialista em Fūinjutsu": [f => f.tipos["Fūinjutsu"], "Você tem técnicas de selamento: deixam de gastar o dobro de chakra."],
  "Mestre dos Elementos": [f => f.elems.length > 0 && f.a.nin >= 4, "Você já usa elementos: libera técnicas extras dos cinco elementos."],
  "Chakra Nagashi": [f => f.elems.length > 0 && (f.armas || f.fisico), "Você tem elemento e luta de perto: põe o efeito do elemento na arma."],
  "Técnica Assinatura": [f => f.altas > 0, "Você já tem técnica de Rank B ou maior: a escolhida fica mais barata."],
  "Bom no que faz": [f => f.hbN > 0 && f.hbN <= 4, "Você tem poucas habilidades base: quanto menos, maior o bônus."],
  "Perfeitamente Equilibrado": [f => num(f.X.sec.yin) > 0 && num(f.X.sec.yin) === num(f.X.sec.yang), "Seu Yin e Yang são iguais: a redução de custo aumenta."],
  "Kanchi": [f => f.a.nin >= 3 && f.a.int >= 3, "Com seu Ninjutsu e Inteligência, sentir chakra de longe ajuda a planejar a luta."],
  "O Mentalista": [f => f.a.int >= 4, "Sua Inteligência é alta: descobre mentiras de quem é 2 pontos menos inteligente."],
  "Sobrevida": [f => f.a.sta >= 3 && f.fisico, "Luta longa e de perto: recupera 1 de Vigor quando estiver gravemente ferido."],
};

/* ---------- O olheiro ---------- */
/* Só os pedidos positivos de um requisito: [["h","Raiton"],["a","Ninjutsu:3"]...] */
function snPedidos(r) { const L = []; cadaReq(r, (t, v) => L.push([t, v])); return L; }
const snNomeH = v => v.split(":")[0];

/* Resumo do ninja: o que ele tem, no que é forte e o que não pode */
function snFicha(X) {
  const a = {}; ATTRS.forEach(([k]) => a[k] = X.attrs[k] | 0);
  const hbs = [...X.ownH, ...X.planH].map(s => BHS.get(s)).filter(Boolean);
  const tipos = {}; X.tecs.forEach(t => { tipos[t.tipo] = (tipos[t.tipo] || 0) + 1; });
  const teto = {}; [...X.ownT, ...X.planT].forEach(s => { const t = SN_TETO[s]; if (t) t[0].forEach(k => teto[k] = Math.min(teto[k] ?? 9, t[1])); });
  const forca = Math.max(a.nin, a.tai, a.gen);
  const altas = X.tecs.filter(t => RK_ORDER.indexOf(String(t.rank).replace("—", "")) >= 3).length;
  return {
    X, a, hbs, tipos, teto, altas, hbN: X.hbN,
    // atributos de combate em que ele é mais forte (só conta de 2 para cima)
    fortes: forca >= 2 ? ["nin", "tai", "gen"].filter(k => a[k] === forca) : [],
    fisico: a.tai >= 2 && a.tai >= a.gen && a.tai >= a.nin - 1,
    armas: !!(tipos.Bukijutsu || tipos.Shurikenjutsu || X.hasT("Chakra Nagashi") || X.hasT("Perito em Kenjutsu") || X.hasT("Mestre das Armas")),
    elems: ELEMS.filter(e => X.hasH(e)),
    // ficha ainda sendo criada: vale sugerir o que só se escolhe na criação
    criacao: X.p0.id === "__zero" || gradLv(X.grad) === 0 || (!X.ownH.size && !X.ownJ.size),
    kekkei: hbs.some(h => h.k === "Clãs" || h.k === "Kekkei Genkais Elementais"),
  };
}

/* O ninja tem atributo para usar uma técnica deste tipo e rank? */
function snUsa(tipo, rank, a) {
  // Fūinjutsu e Juinjutsu pedem +2 Selos e +1 Inteligência; Nintaijutsu é Taijutsu com um pouco de Ninjutsu
  if (tipo === "Fūinjutsu" || tipo === "Juinjutsu") return snUsa("Ninjutsu", rank, { ...a, sel: a.sel - 2, int: a.int - 1 });
  if (tipo === "Nintaijutsu") return snUsa("Taijutsu", rank, a) && a.nin >= Math.max(0, Math.min(5, RK_ORDER.indexOf(String(rank).replace("—", ""))) - 1);
  const base = tipo === "Genjutsu" ? "Genjutsu" : ["Taijutsu", "Bukijutsu", "Shurikenjutsu"].includes(tipo) ? "Taijutsu" : "Ninjutsu";
  const r = String(rank).replace("—", ""); if (r === "E") return true;
  const pede = SN_RANK[base][r === "S+" ? "S" : r]; if (!pede) return false;
  return Object.entries(pede).every(([k, v]) => a[k] >= v);
}

/* Contexto igual ao da ficha, mas como se já tivesse mais uma coisa no plano */
function snCom(X, tipo, slug) {
  const p0 = X.p0, b = p0.build || {};
  const Y = bctx({ ...p0, build: { tal: [...(b.tal || [])], hb: [...(b.hb || [])], j: [...(b.j || [])], sup: [...(b.sup || [])], [tipo]: [...(b[tipo] || []), slug] } });
  Y.cla = X.cla; Y.attrs = X.attrs; Y.grad = X.grad; Y.sec = X.sec;
  return Y;
}

/* Quest que dá a habilidade. Algumas quests são só de uma técnica ou transformação: essas não contam. */
const snQuest = h => (h.qs || []).find((q, i) => i === 0 && !/\((técnica|só a transformação)\)/.test(q.n));
const snReqs = h => [h.r, snQuest(h)?.r];
// Kekkei genkai elemental vem na criação e só uma por ninja (a Jinton é exceção: tem quest própria)
const snSoCriacao = h => h.k === "Kekkei Genkais Elementais" && !snQuest(h);

/* Existe pedido que este ninja nunca vai cumprir? (outro clã, atributo travado, "não ter X") */
function snImpossivel(r, f) {
  if (!r) return false;
  if (Array.isArray(r)) return r.some(x => snImpossivel(x, f));
  if (typeof r === "object") return r.o ? r.o.length > 0 && r.o.every(x => snImpossivel(x, f)) : (r.a || []).some(x => snImpossivel(x, f));
  const s = String(r).replace(/^~/, "");
  if (s[0] === "!") return cev(s, f.X)[0] === 0;
  const i = s.indexOf(":"), t = i < 0 ? s : s.slice(0, i), v = i < 0 ? "" : s.slice(i + 1);
  if (t === "c") return cev(s, f.X)[0] === 0;
  if (t === "i") return !f.criacao;
  if (t === "a" || t === "u") { const [n, m] = v.split(":"), k = ATK[nkey(n)]; if (!k || f.teto[k] == null) return false; const min = t === "a" ? +m : (SN_RANK[n]?.[m]?.[k] || 0); return f.teto[k] < min; }
  if (t === "z") return f.kekkei && /^não ter kekkei genkai/.test(v);
  if (t === "hc") return cev(s, f.X)[0] === 0;
  return false;
}

/* Pegar isto atrapalharia algo que o ninja já tem? Ex.: Berserk pede "não ter Senjutsu". */
function snQuebra(X, Y) {
  return [...X.ownT, ...X.planT].some(s => { const t = BTS.get(s); if (!t) return false; const r = Array.isArray(t.r) ? t.r.filter(x => x !== "i") : t.r; return evalReq(r, X)[0] !== 0 && evalReq(r, Y)[0] === 0; });
}
/* Lista do que não combina (conflitos.js), quando existir. */
function snConflito(tipo, slug, X) {
  if (typeof conflitosDe !== "function") return false;
  try { return (conflitosDe(tipo, slug, X) || []).length > 0; } catch (e) { return false; }
}

const snLista = (arr, max = 3) => arr.slice(0, max).join(", ") + (arr.length > max ? ` e mais ${arr.length - max}` : "");
/* "Um destes": quando são só graduações, basta dizer a menor */
function snOu(L) { const g = L.map(x => /^graduação (.+) ou acima$/.exec(x)?.[1]); return g.every(Boolean) ? `graduação ${g.sort((a, b) => gradLv(a) - gradLv(b))[0]} ou acima` : L.join(" ou "); }
/* Pedidos ainda não cumpridos, em texto curto */
function snFalta(itens, st) { const L = []; (itens || []).forEach(x => { if (x[0] !== st) return; if (x[2] && x[2].length && !x[3]) L.push(...snFalta(x[2], st)); else if (x[3]) { const nivel = x[2].filter(y => /\(conferir o nível\)$/.test(y[1]) && y[0] === 2); L.push(snOu((nivel.length ? nivel : x[2]).map(y => y[1]))); } else L.push(x[1]); }); return L; }

/* Separa o que falta do que só a staff confere. "Capacidade de usar X" dá para conferir pelos atributos. */
function snPendencias(itens, f) {
  const falta = snFalta(itens, 0), conferir = [];
  snFalta(itens, 2).forEach(x => { const m = /^capacidade de usar (\S+) Rank (\S+)$/.exec(x); if (!m) conferir.push(x); else if (!snUsa(m[1], m[2], f.a)) falta.push(`atributos para ${m[1]} Rank ${m[2]}`); });
  return { falta, conferir };
}

/* Habilidades base que o ninja ainda não tem, mas que já "chamam" por ele
   (são do clã ou usam uma habilidade dele): servem de meta. */
function snMetas(f) {
  return BD.h.filter(g => {
    if (f.X.ownH.has(g.s) || f.X.planH.has(g.s) || evoQueCobre(g.n, f.X)) return false;
    if (snSoCriacao(g) && (!f.criacao || f.kekkei)) return false;
    const reqs = snReqs(g); if (reqs.some(r => snImpossivel(r, f))) return false;
    if (/evento global/i.test(g.rq || "")) return false;
    return reqs.flatMap(snPedidos).some(([t, v]) => (t === "c" || t === "h" || t === "ht") && cev(t + ":" + v, f.X)[0] !== 0);
  });
}

function snHB(h, f, metas) {
  const X = f.X; if (X.ownH.has(h.s) || X.planH.has(h.s) || evoQueCobre(h.n, X)) return null;
  const q = snQuest(h), reqs = snReqs(h);
  if (reqs.some(r => snImpossivel(r, f))) return null;
  if (/recompensa de evento/i.test(h.rq || "") && !q) return null;           // só por evento: não dá para planejar
  if (h.k === "Bijū" || h.s === "biju") return null;
  if (SN_ESTILOS.includes(h.s) && f.hbs.filter(x => SN_ESTILOS.includes(x.s)).length >= 2) return null;
  if (/^byakugan-/.test(h.s) && f.hbs.some(x => /^byakugan-/.test(x.s))) return null; // Sōke e Bunke são famílias diferentes do mesmo clã
  const soCria = snSoCriacao(h); if (soCria && (!f.criacao || f.kekkei)) return null;
  if (snConflito("hb", h.s, X)) return null;
  const Y = snCom(X, "hb", h.s); if (snQuebra(X, Y)) return null;

  let pts = 0; const mot = []; const diz = (p, t) => { pts += p; mot.push([p, t]); };
  const pedidos = reqs.flatMap(snPedidos);
  const cl = pedidos.find(([t, v]) => t === "c" && cev("c:" + v, X)[0] === 1);
  if (cl) diz(40, `É do seu clã (${cl[1]}).`);
  else if (typeof CLA_EXTRA !== "undefined" && CLA_EXTRA[h.s] && nkey(X.cla).includes(nkey(CLA_EXTRA[h.s]))) diz(20, `É do seu clã (${CLA_EXTRA[h.s]}).`);

  const usa = [...new Set(pedidos.filter(([t]) => t === "h" || t === "ht" || t === "t").filter(([t, v]) => t === "t" ? X.hasT(v) : X.hasH(snNomeH(v))).map(([, v]) => snNomeH(v)))];
  if (usa.length) diz(14 * Math.min(usa.length, 3), `Aproveita o que você já tem: ${snLista(usa)}.`);

  // Técnicas que juntam esta habilidade com outra que o ninja já tem
  const minhas = f.hbs.map(x => nkey(x.n)); const junta = new Set();
  const chaveH = nkey(h.n);
  JDB.forEach(r => {
    if (X.hasJ(r[0])) return; const donos = (JH.get(nkey(r[0])) || []).map(nkey); const rq = JREQ.get(nkey(r[0])); if (!rq || typeof rq === "string") return;
    const pede = snPedidos(rq).filter(([t]) => t === "h").map(([, v]) => nkey(snNomeH(v)));
    if (!pede.includes(chaveH) && !donos.includes(chaveH)) return;
    if (cev({ a: Array.isArray(rq) ? rq : [rq] }, X)[0] !== 0 && donos.some(d => minhas.includes(d))) return; // já dava sem ela
    if ([...pede, ...donos].some(n => n !== chaveH && minhas.includes(n))) junta.add(r[0]);
  });
  if (junta.size) diz(Math.min(10 * junta.size, 24), `Abre técnica que junta com o que você tem: ${snLista([...junta], 2)}.`);

  // Passo no caminho de outra habilidade que já combina com o ninja
  const passo = metas.filter(g => g.s !== h.s && snReqs(g).flatMap(snPedidos).some(([t, v]) => (t === "h" || t === "ht") && nkey(snNomeH(v)) === chaveH));
  if (passo.length) diz(Math.min(10 * passo.length, 20), `Abre caminho para ${snLista(passo.map(g => g.n))}.`);

  // Técnicas da habilidade no atributo forte, e quantas ele já consegue usar
  const tecs = JDB.filter(r => (JH.get(nkey(r[0])) || []).some(n => nkey(n) === chaveH) && !X.hasJ(r[0]));
  if (tecs.length && f.fortes.length) {
    const nas = tecs.filter(r => f.fortes.some(k => k === "gen" ? r[2] === "Genjutsu" : k === "tai" ? SN_FISICO.includes(r[2]) : !SN_FISICO.includes(r[2]) && r[2] !== "Genjutsu"));
    const agora = nas.filter(r => snUsa(r[2], r[1], f.a) && jSt(r, Y).st !== "no");
    if (nas.length / tecs.length >= .5 && agora.length) {
      const nomes = f.fortes.map(k => `${ATTRS.find(x => x[0] === k)[1]} ${f.a[k]}`).join(" e ");
      diz(6 + Math.min(agora.length, 8), `Usa seu ponto forte (${nomes}): ${agora.length} técnica${agora.length > 1 ? "s" : ""} que você já teria atributo para usar.`);
    }
  }
  const atr = pedidos.filter(([t, v]) => t === "a" && cev("a:" + v, X)[0] === 1 && +v.split(":")[1] >= 3);
  if (atr.length) diz(5 * Math.min(atr.length, 2), `Pede atributos que você já tem: ${snLista(atr.map(([, v]) => v.replace(":", " ")))}.`);
  if (!mot.length) return null;

  const itens = [evalReq(h.r, X), q ? evalReq(q.r, X) : [1]].flatMap(e => e[3] ? [e] : e[2] || []);
  if (!q && !(h.r && (h.r.length || h.r.o)) && !h.cr) itens.push([2, "requisito com a staff"]);
  const { falta, conferir } = snPendencias(itens, f);
  pts += falta.length ? -7 * falta.length : 8; pts -= 3 * conferir.length;
  if (/^[12] vaga/.test(h.v || "")) pts -= 3;
  return { kind: "hb", id: h.s, n: h.n, pts, st: soCria ? "cri" : falta.length ? "no" : conferir.length ? "chk" : "ok", mot, falta, conferir, extra: (h.v || "").replace("1 vaga(s)", "1 vaga").replace("vaga(s)", "vagas") };
}

function snTal(t, f, metas) {
  const X = f.X; if (!t.v || X.ownT.has(t.s) || X.planT.has(t.s)) return null;
  if (snImpossivel(t.r, f) || snConflito("tal", t.s, X)) return null;
  if (t.n === "Talento Inato" && X.cla) return null;                            // só para quem não tem clã
  if (SN_MAESTRIAS.includes(t.n) && SN_MAESTRIAS.some(n => X.hasT(n)) && !X.hasT("Talento Inato")) return null;
  // Exemplo clássico: olho especial já dá reação melhor, e o Instinto Superior não se acumula.
  if (t.n === "Instinto Superior" && f.hbs.some(h => SN_OLHOS.test(nkey(h.n)))) return null;

  let pts = 0; const mot = []; const diz = (p, x) => { pts += p; mot.push([p, x]); };
  const pedidos = snPedidos(t.r), chave = nkey(t.n);
  const deHB = pedidos.filter(([ty, v]) => (ty === "h" || ty === "ht") && X.hasH(snNomeH(v))).map(([, v]) => snNomeH(v));
  if (deHB.length) {
    const el = /^Perícia Elemental/.test(t.n);
    diz(22, el ? `Você tem ${deHB[0]}: libera manipulações livres e pontos no atributo secundário.` : `Feita para quem tem ${snLista(deHB)}.`);
  }
  const cl = pedidos.find(([ty, v]) => ty === "c" && cev("c:" + v, X)[0] === 1);
  if (cl) diz(20, `O fórum libera para o seu clã (${cl[1]}).`);
  const deT = pedidos.filter(([ty, v]) => ty === "t" && X.hasT(v)).map(([, v]) => v);
  if (deT.length) diz(10, `Continua o que você já tem: ${snLista(deT)}.`);

  const pede = r => r && typeof r !== "string" && snPedidos(r).some(([ty, v]) => ty === "t" && nkey(v) === chave);
  const abre = JDB.filter(r => !X.hasJ(r[0]) && (JH.get(nkey(r[0])) || []).some(n => X.hasH(n)) && pede(JREQ.get(nkey(r[0])))).map(r => r[0]);
  if (abre.length) diz(Math.min(8 + 4 * abre.length, 24), `Libera técnica das suas habilidades: ${snLista(abre, 2)}.`);
  const passo = metas.filter(g => snReqs(g).some(pede)).map(g => g.n);
  if (passo.length) diz(Math.min(10 * passo.length, 20), `É pedida para conseguir ${snLista(passo)}.`);

  const mk = Object.entries({ nin: "Mestre em Ninjutsu", tai: "Mestre em Taijutsu", gen: "Mestre em Genjutsu", int: "Gênio", for: "Músculos de Aço", vel: "Rápido", sta: "Vitalidade Lendária", sel: "Mestre em Selos" }).find(([, n]) => n === t.n);
  if (mk) { if (f.a[mk[0]] < 5) { if (!passo.length && !abre.length) return null; } else diz(["nin", "tai", "gen"].includes(mk[0]) ? 24 : 14, `O atributo ${ATTRS.find(x => x[0] === mk[0])[1]} está em ${f.a[mk[0]]}: é o que falta para chegar ao 6 (só um atributo pode).`); }
  const es = SN_ESTILO_TAL[t.n]; if (es && es[0](f)) diz(14, es[1]);
  if (!mot.length || snQuebra(X, snCom(X, "tal", t.s))) return null;

  const s = talSt(t, X), itens = s.e ? (s.e[3] ? [s.e] : s.e[2]) : [];
  const { falta, conferir } = snPendencias(itens, f);
  pts += falta.length ? -6 * falta.length : 6; pts -= 2 * conferir.length;
  return { kind: "tal", id: t.s, n: t.n, pts, st: s.st, mot, falta, conferir, extra: `${t.c} pt${t.c === 1 ? "" : "s"}` };
}

/* Resultado: {hb:[...], tal:[...], f} do que mais combina para o que menos combina */
let snGuardado = { marca: "", r: null }; // se a build não mudou, reaproveita a última conta
function sinergiasDe(X) {
  if (!JH.size && JDB.length) jutsuHBs();
  const marca = snMarca(X) + JSON.stringify([X.tecs, typeof CF !== "undefined" && !!CF, JDB.length]);
  if (snGuardado.marca === marca) return snGuardado.r;
  const f = snFicha(X), metas = snMetas(f);
  const ordena = L => L.filter(x => x && x.pts > 0).map(x => ({ ...x, mot: x.mot.sort((a, b) => b[0] - a[0]).map(m => m[1]) })).sort((a, b) => b.pts - a.pts || a.n.localeCompare(b.n, "pt-BR"));
  const r = { f, hb: ordena(BD.h.filter(h => !X.hbCheio(h.s)).map(h => snHB(h, f, metas))), tal: ordena(BD.t.map(t => snTal(t, f, metas))) };
  snGuardado = { marca, r }; return r;
}

/* ---------- O técnico (IA) ---------- */
const SN = { ia: null, carregando: false, erro: "", mais: {}, fechado: false }; // estado do painel
try { SN.fechado = localStorage.getItem("hub-sinergias") === "fechado"; } catch (e) {}
const SN_MAX = { hb: 10, tal: 14 };                              // quantos candidatos a IA recebe

/* "Impressão digital" da build: se mudar, a resposta antiga da IA não vale mais */
const snMarca = X => JSON.stringify([X.p0.id, X.attrs, X.cla, X.grad, X.sec, [...X.ownH], [...X.planH], [...X.ownT], [...X.planT], [...X.ownJ], [...X.planJ], X.evo]);

/* O que vai para a IA: a ficha resumida e só os candidatos do olheiro */
function snPacote(X, s) {
  const nomes = (set, mapa) => [...set].map(k => mapa.get(k)?.n || String(k).replace(/^\?/, ""));
  const cand = L => L.map(c => ({ nome: c.n, combina_porque: c.mot.slice(0, 3), falta: c.falta, conferir_com_staff: c.conferir, custo_ou_vagas: c.extra }));
  const monta = (h, t, j) => ({
    graduacao: X.grad || "", cla: X.cla || "sem clã",
    atributos: Object.fromEntries(ATTRS.map(([k, n]) => [n, X.attrs[k] | 0])),
    atributos_secundarios: Object.fromEntries(SECS.filter(([k]) => num(X.sec[k])).map(([k, n]) => [n, num(X.sec[k])])),
    vagas_livres_de_habilidade_base: Math.max(0, 6 - X.hbN),
    habilidades_base_na_ficha: nomes(X.ownH, BHS).map(nome => ({ nome })),
    habilidades_base_no_plano: nomes(X.planH, BHS).map(nome => ({ nome })),
    ...evoParaIA(X),
    vantagens_e_desvantagens_na_ficha: nomes(X.ownT, BTS),
    vantagens_e_desvantagens_no_plano: nomes(X.planT, BTS),
    tecnicas: [...X.ownJ, ...X.planJ].map(k => JMAP.get(k)?.[0] || k).slice(0, j),
    candidatas_habilidades_base: cand(s.hb.slice(0, h)),
    candidatos_talentos: cand(s.tal.slice(0, t)),
  });
  // A ponte aceita fichas de até 12 mil letras: se passar, manda menos coisas
  for (const [h, t, j] of [[SN_MAX.hb, SN_MAX.tal, 40], [7, 9, 20], [4, 5, 0]]) { const p = monta(h, t, j); if (JSON.stringify(p).length < 11500) return p; }
  return monta(3, 3, 0);
}

const SN_PERGUNTA = `Monte uma sinergia para este ninja: um conjunto que funcione junto com o clã, os elementos, os atributos e as técnicas dele.
Escolha SÓ entre "candidatas_habilidades_base" (até 2, sem passar das vagas livres) e "candidatos_talentos" (até 4). Copie os nomes exatamente. Não escolha coisas que não se somam entre si ou com o que ele já tem.
Responda só neste formato, sem mais nada:
ESTILO: uma frase com a ideia da build
- Nome exato | por que combina com ele, em 1 ou 2 frases simples
COMBO: como usar o conjunto numa luta, em até 3 frases
ORDEM: o que pegar primeiro, contando o que falta`;

/* Lê a resposta da IA. Só aceita nomes que o olheiro mandou: o resto é ignorado. */
function snLer(texto, cands) {
  const porNome = new Map(cands.map(c => [nkey(c.n), c])), out = { estilo: "", combo: "", ordem: "", itens: [] };
  let campo = "";
  String(texto || "").split(/\n/).forEach(l => {
    const t = l.replace(/\*\*/g, "").trim(); if (!t) return;
    const m = /^#*\s*(ESTILO|COMBO|ORDEM)\s*:\s*(.*)$/i.exec(t); if (m) { campo = m[1].toLowerCase(); out[campo] = m[2]; return; }
    const i = /^(?:[-*•]|\d+[.)])\s*([^|]+?)\s*\|\s*(.+)$/.exec(t);
    if (i) { campo = ""; const c = porNome.get(nkey(i[1])); if (c && !out.itens.some(x => x.c === c)) out.itens.push({ c, porque: i[2] }); return; }
    if (campo) out[campo] += (out[campo] ? " " : "") + t.replace(/^[-*•]\s*/, "");
  });
  return out;
}

async function snPedirIA() {
  if (SN.carregando) return;
  const X = bctx(bPerson()), s = sinergiasDe(X), marca = snMarca(X);
  const cands = [...s.hb.slice(0, SN_MAX.hb), ...s.tal.slice(0, SN_MAX.tal)]; if (!cands.length) return;
  SN.carregando = true; SN.erro = ""; SN.ia = null; snDesenhar();
  try {
    let url = IA_URL; try { url = localStorage.getItem("hub-ia-url") || IA_URL; } catch (e) {}
    const r = await fetch(url, { method: "POST", signal: AbortSignal.timeout(120000), headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pergunta: SN_PERGUNTA, historico: [], ninja: snPacote(X, s) }) });
    const d = await r.json().catch(() => ({}));
    if (!d.resposta) SN.erro = d.erro || "A IA não respondeu agora. As sugestões abaixo continuam valendo.";
    else { const lido = snLer(d.resposta, cands); const { ficam, fora } = snConferir(lido.itens, X); if (ficam.length) SN.ia = { ...lido, itens: ficam, fora, marca }; else SN.erro = "A IA respondeu de um jeito que não deu para ler. Tente de novo."; }
  } catch (e) { SN.erro = e.name === "TimeoutError" ? "A IA demorou demais para responder. Tente de novo daqui a pouco." : "Não consegui falar com a IA. Confira a internet e tente de novo."; }
  SN.carregando = false; snDesenhar();
}

/* A IA pode juntar duas coisas que brigam ENTRE SI ou passar das 6 vagas.
   Aqui o site confere uma por uma, como se as anteriores já estivessem no plano, e tira a que não couber. */
function snConferir(itens, X) {
  let Y = X; const ficam = [], fora = [];
  itens.forEach(i => {
    const cheio = i.c.kind === "hb" && Y.hbCheio(i.c.id), r = i.c.kind === "hb" ? snReqs(BHS.get(i.c.id)) : BTS.get(i.c.id).r;
    const Z = snCom(Y, i.c.kind, i.c.id);
    if (cheio || snConflito(i.c.kind, i.c.id, Y) || snImpossivel(r, snFicha(Y)) || snQuebra(Y, Z)) fora.push(i.c.n); else { ficam.push(i); Y = Z; }
  });
  return { ficam, fora };
}

/* ---------- O painel no Planejador ---------- */
const snCss = document.createElement("style");
snCss.textContent = `
.sn-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr));gap:10px}
.sn-card p{margin:0}
.sn-card .spread{align-items:flex-start;flex-wrap:nowrap}
.sn-mot{margin:0;padding-left:18px;display:grid;gap:4px;font-size:13.5px;line-height:1.4}
.sn-acoes{margin-top:auto;padding-top:4px}
.sn-ia{border:1px solid var(--accent);border-radius:10px;padding:12px 14px}
`;
document.head.appendChild(snCss);

function snCartao(c, porque) {
  const pode = canWrite || BS.who === "__zero" || BS.who === "__link";
  const motivos = porque ? `<p>${esc(porque)}</p>` : `<ul class="sn-mot">${c.mot.slice(0, 3).map(m => `<li>${esc(m)}</li>`).join("")}</ul>`;
  return `<div class="qcard sn-card">
    <div class="spread"><b>${esc(c.n)}</b>${badge(c.st)}</div>
    <span class="b-pts">${c.kind === "hb" ? "Habilidade base" : "Vantagem"}${c.extra ? " · " + esc(c.extra) : ""}</span>
    ${motivos}
    ${c.falta.length ? `<p class="note"><b class="badc">Falta:</b> ${esc(c.falta.join("; "))}.</p>` : ""}
    ${c.conferir.length ? `<p class="note"><b>Conferir com a staff:</b> ${esc(c.conferir.join("; "))}.</p>` : ""}
    <div class="row sn-acoes">${pode ? `<button type="button" class="btn primary" data-act="plan" data-k="${c.kind}" data-id="${esc(c.id)}" aria-label="Pôr ${esc(c.n)} no plano">Pôr no plano</button>` : ""}<button type="button" class="btn" data-sn-ver="${c.kind}:${esc(c.id)}" aria-label="Ver detalhes de ${esc(c.n)}">Ver detalhes</button></div>
  </div>`;
}

function snGrupo(kind, titulo, lista, vazio) {
  const n = SN.mais[kind] ? 12 : 3, vis = lista.slice(0, n);
  return `<div class="stack tight"><h3>${titulo}</h3>${vis.length ? `<div class="sn-grade">${vis.map(c => snCartao(c)).join("")}</div>` : `<p class="note">${vazio}</p>`}
    ${lista.length > 3 ? `<div><button type="button" class="btn" data-sn-mais="${kind}">${SN.mais[kind] ? "Ver menos" : `Ver mais ${Math.min(lista.length, 12) - 3}`}</button></div>` : ""}</div>`;
}

function snDesenhar() {
  const root = $("b-root"), topo = root && root.querySelector(".panel"); if (!topo || !BD || BD.erro || !JDB.length) return;
  const p0 = bPerson(); if (!p0) return;
  let el = $("sn-painel");
  if (!el) { el = document.createElement("section"); el.id = "sn-painel"; el.className = "panel stack"; el.setAttribute("aria-label", "O que combina com o ninja"); topo.after(el); }
  const botaoVer = `<button type="button" class="btn" id="sn-abrir" aria-expanded="${!SN.fechado}">${SN.fechado ? "Mostrar" : "Esconder"}</button>`;
  if (SN.fechado) { el.innerHTML = `<div class="spread"><h2>O que combina com ${esc(p0.nome || "Sem nome")}</h2>${botaoVer}</div>`; return; }
  const X = bctx(p0), s = sinergiasDe(X), nome = p0.nome || "Sem nome", tem = s.hb.length + s.tal.length;
  let ia = "";
  if (SN.carregando) ia = `<p class="note" role="status">A IA está montando a sinergia. Costuma levar alguns segundos, mas pode passar de um minuto se ela estiver ocupada…</p>`;
  else if (SN.erro) ia = `<div class="callout" role="alert">${esc(SN.erro)}</div>`;
  else if (SN.ia && JSON.parse(SN.ia.marca)[0] === p0.id) {
    const velha = SN.ia.marca !== snMarca(X);
    const vivos = new Map([...s.hb, ...s.tal].map(c => [c.kind + c.id, c]));
    const cartoes = SN.ia.itens.map(({ c, porque }) => {
      const agora = vivos.get(c.kind + c.id);
      const pego = c.kind === "hb" ? X.ownH.has(c.id) || X.planH.has(c.id) : X.ownT.has(c.id) || X.planT.has(c.id);
      if (pego) return `<div class="qcard sn-card"><div class="spread"><b>${esc(c.n)}</b>${badge("plano")}</div><p>${esc(porque)}</p></div>`;
      return agora ? snCartao(agora, porque) : "";
    }).join("");
    ia = `<div class="sn-ia stack tight"><div class="spread"><h3>Sinergia montada pela IA</h3><span class="b-pts">A IA pode errar: confira no fórum</span></div>
      ${SN.ia.estilo ? `<p><b>${esc(SN.ia.estilo)}</b></p>` : ""}
      <div class="sn-grade">${cartoes}</div>
      ${SN.ia.fora.length ? `<p class="note">O hub tirou da resposta da IA o que não cabe junto: ${esc(SN.ia.fora.join(", "))}.</p>` : ""}
      ${SN.ia.combo ? `<p><b>Na luta:</b> ${esc(SN.ia.combo)}</p>` : ""}${SN.ia.ordem ? `<p><b>Ordem:</b> ${esc(SN.ia.ordem)}</p>` : ""}
      ${velha ? `<p class="note">A build mudou depois desta resposta. Peça de novo para atualizar.</p>` : ""}</div>`;
  }
  const html = `<div class="spread"><h2>O que combina com ${esc(nome)}</h2><div class="row">${tem ? `<button type="button" class="btn primary" id="sn-ia"${SN.carregando ? " disabled" : ""}>${SN.carregando ? "Pensando…" : SN.ia ? "Pedir outra sinergia à IA" : "Montar sinergia com a IA"}</button>` : ""}${botaoVer}</div></div>
    ${tem ? `<p class="note">Sugestões feitas com o clã, os atributos, os elementos, as técnicas e o que já está no plano. Ao clicar no botão, a IA escolhe entre elas um conjunto que funcione junto (a ficha vai para a IA sem o nome do ninja).</p>` : ""}
    ${ia}
    ${tem ? snGrupo("hb", "Habilidades base", s.hb, X.hbN >= 6 ? "As 6 vagas de habilidade base estão ocupadas. Para ver sugestões, tire uma do plano ou da ficha." : "Nenhuma habilidade base combina de forma clara com esta ficha ainda.") + snGrupo("tal", "Vantagens", s.tal, "Nenhuma vantagem combina de forma clara com esta ficha ainda.")
      : `<p class="note">Ainda falta informação para sugerir. Preencha os atributos, o clã ou as habilidades base do ninja (na ficha ou em “Simular atributos, graduação e clã”) e as sugestões aparecem aqui.</p>`}`;
  el.innerHTML = html;
}

(function () {
  // Sempre que o planejador se redesenha, o painel volta logo abaixo do resumo
  const antes = renderBuild;
  renderBuild = function () { antes.apply(this, arguments); snDesenhar(); };
  const root = $("b-root"); if (!root) return;
  root.addEventListener("click", e => {
    if (e.target.closest("#sn-ia")) { snPedirIA(); return; }
    if (e.target.closest("#sn-abrir")) { SN.fechado = !SN.fechado; try { localStorage.setItem("hub-sinergias", SN.fechado ? "fechado" : "aberto"); } catch (x) {} snDesenhar(); $("sn-abrir").focus(); return; }
    const m = e.target.closest("[data-sn-mais]"); if (m) { const k = m.dataset.snMais; SN.mais[k] = !SN.mais[k]; snDesenhar(); root.querySelector(`[data-sn-mais="${k}"]`)?.focus(); return; }
    const v = e.target.closest("[data-sn-ver]"); if (!v) return;
    const chave = v.dataset.snVer; BS.tab = chave.split(":")[0]; if (BS.tab === "tal") BS.tv = 1;
    BS.f = "all"; BS.q = ""; BS.qf = ""; BS.open = chave; renderBuild();
    const linha = root.querySelector(`[data-open="${CSS.escape(chave)}"]`); if (linha) { linha.focus({ preventScroll: true }); linha.scrollIntoView({ block: "center", behavior: "smooth" }); }
  });
})();
