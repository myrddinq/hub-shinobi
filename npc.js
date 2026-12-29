/* ===== Gerador de NPC =====
   Ideia simples: você escolhe graduação, força, estilo, elemento e clã,
   e o gerador monta um inimigo/aliado pronto para usar:
   - distribui os pontos de atributo seguindo as regras do fórum (soma até 34,
     só dois entre Nin/Tai/Gen no 5, ninguém passa de 5 aqui, então a regra do 6 nunca quebra);
   - escolhe habilidades base que combinam com o estilo;
   - sorteia técnicas dessas habilidades base, só as que o NPC cumpre os requisitos.
   Este arquivo usa coisas que já existem no app.js: BD (build.json), JDB/JMAP/JH/JREQ (jutsus.json),
   cev (confere requisitos), derive (HP, Chakra...), attrRules, fromDB, blank, people, persistLocal, esc, nkey, $ ...
   E do clas.js: CL e montarClas (lista de clãs). */

// Quanto cada graduação recebe, em 3 fases (iniciante, mediano, full).
//   pts = pontos de atributo primário · hp = HP e Chakra base · tec = quantas técnicas · rk = rank máximo · hb = habilidades base
const NPC_GRAD = {
  civil:  { n: "Civil / bandido", g: "Civil",  pts: [7, 8, 9],    hp: [200, 225, 250],   tec: [0, 0, 0],    rk: ["D", "D", "D"], hb: [0, 0, 0] },
  genin:  { n: "Genin",           g: "Genin",  pts: [7, 9, 11],   hp: [200, 255, 310],   tec: [1, 2, 4],    rk: ["C", "C", "C"], hb: [1, 1, 2] },
  chunin: { n: "Chūnin",          g: "Chūnin", pts: [13, 17, 21], hp: [340, 475, 610],   tec: [5, 7, 9],    rk: ["C", "B", "B"], hb: [2, 2, 3] },
  jonin:  { n: "Jōnin",           g: "Jōnin",  pts: [26, 31, 34], hp: [750, 950, 1100],  tec: [11, 14, 17], rk: ["B", "A", "A"], hb: [3, 3, 4] },
  kage:   { n: "Kage / lenda",    g: "Kage",   pts: [34, 34, 34], hp: [1200, 1200, 1200], tec: [20, 24, 28], rk: ["S", "S", "S"], hb: [4, 5, 5] }
};
const NPC_FASE = ["Iniciante", "Mediano", "Full"];

// Peso de cada atributo por estilo: quanto maior, mais pontos ele tende a ganhar.
const NPC_PESO = {
  nin: { nin: 5, tai: 0.5, gen: 1, int: 2, for: 0.5, vel: 1.5, sta: 2, sel: 3 },
  tai: { nin: 0.5, tai: 5, gen: 0.3, int: 1, for: 3, vel: 3, sta: 2, sel: 0.5 },
  gen: { nin: 1.5, tai: 0.3, gen: 5, int: 3, for: 0.3, vel: 1.5, sta: 1.5, sel: 2.5 },
  bal: { nin: 2, tai: 2, gen: 1, int: 1.5, for: 1.5, vel: 2, sta: 2, sel: 1.5 }
};
const NPC_ESTILO = { nin: "Ninjutsu", tai: "Taijutsu", gen: "Genjutsu", bal: "Equilibrado" };
const NPC_TIPOS = { nin: ["Ninjutsu", "Nintaijutsu", "Bunshinjutsu", "Kekkaijutsu", "Fūinjutsu"], tai: ["Taijutsu", "Nintaijutsu", "Bukijutsu", "Shurikenjutsu"], gen: ["Genjutsu"], bal: [] };
const NPC_ELEM = ["Katon", "Suiton", "Fūton", "Raiton", "Doton"];

// Habilidades base "comuns" que um NPC pode ter além do elemento e do clã.
// Deixamos de fora as raras/lendárias (Bijū, Rinnegan, Edo Tensei...), que não fazem sentido num NPC sorteado.
const NPC_HB_EXTRA = ["Gōken", "Kongōken", "Kage Bunshin no Jutsu", "Iryō Ninjutsu", "Kuchiyose no Jutsu", "Rasengan", "Chidori",
  "Modo Chakra Raiton", "Hiraishin no Jutsu", "Oto", "Samurai", "Kugutsu", "Shabondama no Ninjutsu", "Shikigami no Mai", "Chōjū Giga", "Hachimon"];

// Nomes inventados para o sorteio (sobrenome + nome).
const NPC_SOBRENOME = ["Takeda", "Morimoto", "Hayashi", "Ishida", "Kuroda", "Fujikawa", "Sakamoto", "Nakano", "Shimizu", "Kondō", "Aoki", "Murata",
  "Ōno", "Hirano", "Kawaguchi", "Sugimoto", "Tsuchiya", "Miyake", "Noguchi", "Endō", "Kikuchi", "Iwasaki", "Matsuda", "Yoshida", "Takagi", "Ueda"];
const NPC_NOME = {
  M: ["Daisuke", "Kenta", "Ryūji", "Shōta", "Haruto", "Takeshi", "Jirō", "Kaito", "Masaru", "Ren", "Isamu", "Tetsuo", "Genji", "Hiroshi", "Raiden", "Sōta", "Kōji", "Yūma"],
  F: ["Akane", "Hana", "Mei", "Sayuri", "Yui", "Kaede", "Rin", "Natsuki", "Emi", "Chiyo", "Haruka", "Misaki", "Tsubaki", "Aoi", "Kiyomi", "Sora", "Yuzuki", "Nanami"]
};

// O que está escolhido no formulário e o último NPC gerado
const NS = { nome: "", sexo: "", grad: "genin", fase: 1, estilo: "nin", elem: "?", cla: "", npc: null };

const sorteia = lista => lista[Math.floor(Math.random() * lista.length)];
// Sorteio com peso: itens com peso maior saem mais vezes.
function sorteiaPeso(itens, peso) {
  const total = itens.reduce((t, x) => t + peso(x), 0); if (total <= 0) return null;
  let r = Math.random() * total;
  for (const x of itens) { r -= peso(x); if (r <= 0) return x; }
  return itens[itens.length - 1];
}
const rkNum = r => RK_ORDER.indexOf(String(r).replace("—", ""));

/* 1) Atributos: começa com Stamina 1 e vai dando 1 ponto por vez, respeitando as regras */
function npcAtributos(total, estilo) {
  const a = { nin: 0, tai: 0, gen: 0, int: 0, for: 0, vel: 0, sta: 1, sel: 0 };
  const peso = NPC_PESO[estilo];
  for (let i = 1; i < total; i++) {
    const pode = ATTRS.map(([k]) => k).filter(k => {
      if (a[k] >= 5) return false;                         // aqui ninguém passa de 5 (o 6 exige maestria)
      const b = { ...a, [k]: a[k] + 1 };
      return !attrRules(b).msgs.length;                    // soma ≤ 34 e só dois de Nin/Tai/Gen no 5
    });
    const k = sorteiaPeso(pode, x => peso[x]); if (!k) break;
    a[k]++;
  }
  return a;
}

/* "Contexto" do NPC, no mesmo formato que o planejador usa para conferir requisitos (função cev do app.js) */
function npcCtx(npc) {
  const temH = new Set(npc.hbs.map(nkey)), temJ = new Set(npc.tec.map(r => nkey(r[0])));
  return {
    attrs: npc.attrs, grad: npc.grad, cla: npc.cla, sec: {}, peric: 10,
    hasT: () => false,
    hasH: n => temH.has(nkey(n)),
    hasJ: n => temJ.has(nkey(n)),
    tecs: npc.tec.map(r => ({ rank: r[1], tipo: r[2] })),
    hbN: hbVagas(npc.hbs.map(nkey))
  };
}
// Requisito: 0 = não cumpre. 1 (cumpre) e 2 (conferir com a staff) deixamos passar, é só um NPC.
const npcCumpre = (r, X) => !r || (Array.isArray(r) && !r.length) || evalReq(r, X)[0] !== 0;

/* 2) Habilidades base: elemento, clã e as que combinam com o estilo */
function npcHBs(npc, vagas, estilo) {
  const hbs = [];
  if (vagas <= 0) return hbs;
  if (npc.cla) {
    const c = (CL || []).find(x => x.n === npc.cla);
    const h = c && (c.hb.find(h => h.cr) || c.hb[0]);
    if (h) hbs.push(h.n);
  }
  if (npc.elem && hbs.length < vagas) hbs.push(npc.elem);
  npc.hbs = hbs;
  // As extras: só as que o NPC cumpre o requisito e que têm técnica do tipo do estilo
  const tipos = NPC_TIPOS[estilo];
  let extras = NPC_HB_EXTRA.map(n => BHN.get(nkey(n))).filter(Boolean).filter(h => {
    const qs = h.qs && h.qs[0];
    const X = npcCtx(npc);
    return npcCumpre(h.r, X) && (!qs || npcCumpre(qs.r, X));
  });
  while (hbs.length < vagas && extras.length) {
    const h = sorteiaPeso(extras, h => {
      const js = JDB.filter(r => (JH.get(nkey(r[0])) || []).includes(h.n));
      if (!js.length) return 0;                          // sem técnica nenhuma não ajuda o NPC
      const bate = tipos.length ? js.filter(r => tipos.includes(r[2])).length : js.length;
      return 0.3 + bate / js.length * 3;
    });
    if (!h) break;
    hbs.push(h.n); extras = extras.filter(x => x !== h);
  }
  return hbs;
}

/* 3) Técnicas: sorteia das habilidades base do NPC, até o rank máximo, só as que ele cumpre o requisito */
function npcTecnicas(npc, qtd, rkMax, estilo) {
  const tipos = NPC_TIPOS[estilo], max = rkNum(rkMax);
  const daHB = JDB.filter(r => (JH.get(nkey(r[0])) || []).some(h => npc.hbs.includes(h)) && rkNum(r[1]) >= 0 && rkNum(r[1]) <= max);
  npc.tec = [];
  while (npc.tec.length < qtd) {
    const X = npcCtx(npc);
    const pode = daHB.filter(r => !X.hasJ(r[0]) && npcCumpre(JREQ.get(nkey(r[0])), X));
    if (!pode.length) break;
    // Prefere técnicas do tipo do estilo e de rank mais alto (perto do máximo)
    const r = sorteiaPeso(pode, r => (tipos.includes(r[2]) ? 3 : 1) * (1 + rkNum(r[1])));
    npc.tec.push(r);
  }
  npc.tec.sort((a, b) => rkNum(b[1]) - rkNum(a[1]) || a[0].localeCompare(b[0], "pt-BR"));
}

/* 4) Dica de como o NPC luta, a partir do estilo e das técnicas que saíram */
function npcTatica(npc) {
  const cls = c => npc.tec.filter(r => (r[3] || "").includes(c));
  const ofe = cls("O"), def = cls("D"), sup = cls("S");
  const partes = [];
  partes.push({
    nin: "Mantém distância e gasta Chakra com técnicas.",
    tai: "Parte para o corpo a corpo e tenta acertar primeiro.",
    gen: "Evita trocar golpes e tenta prender o alvo numa ilusão.",
    bal: "Lê o adversário antes de escolher entre golpes e técnicas."
  }[npc.estilo]);
  if (sup.length) partes.push(`Prepara o terreno com ${sup[0][0]}.`);
  if (ofe.length) partes.push(`Golpe mais forte: ${ofe[0][0]} (Rank ${ofe[0][1]}).`);
  if (def.length) partes.push(`Se apertar, defende com ${def[0][0]}.`);
  if (!npc.tec.length) partes.push("Não tem técnicas de habilidade base: luta com golpes, armas e o básico da Academia.");
  return partes.join(" ");
}

/* Junta tudo: gera um NPC novo com as escolhas do formulário */
function gerarNPC() {
  const G = NPC_GRAD[NS.grad], f = NS.fase;
  const sexo = NS.sexo || sorteia(["M", "F"]);
  let estilo = NS.estilo;
  let elem = NS.elem === "?" ? sorteia(NPC_ELEM) : NS.elem;
  if (NS.grad === "civil") elem = "";                         // civil não molda elemento
  const npc = { sexo, estilo, elem, cla: NS.cla, grad: G.g, gradN: G.n, fase: NPC_FASE[f], hbs: [], tec: [] };
  npc.nome = NS.nome.trim() || `${NS.cla || sorteia(NPC_SOBRENOME)} ${sorteia(NPC_NOME[sexo])}`;
  npc.attrs = npcAtributos(G.pts[f], estilo);
  npc.hbs = npcHBs(npc, G.hb[f], estilo);
  npcTecnicas(npc, G.tec[f], G.rk[f], estilo);
  // HP e Chakra: o valor base da graduação + o bônus da Stamina (o mesmo cálculo das fichas)
  const d = derive({ ...blank(), attrs: npc.attrs });
  npc.hpMax = G.hp[f] + (d.hpRef - 200); npc.chMax = G.hp[f] + (d.chRef - 200);
  npc.tatica = npcTatica(npc);
  NS.npc = npc;
}

/* Texto pronto para colar no fórum ou num bloco de notas */
function npcTexto(n) {
  const at = ATTRS.map(([k, nm]) => `${nm} ${n.attrs[k]}`).join(" · ");
  const tec = n.tec.length ? n.tec.map(r => `- ${r[0]} (Rank ${r[1]}, ${r[2]}${r[5] && r[5] !== "KG" ? ", " + r[5] : ""})`).join("\n") : "- nenhuma";
  return `[NPC] ${n.nome}
${n.gradN} ${n.fase.toLowerCase()} · estilo ${NPC_ESTILO[n.estilo]}${n.cla ? " · clã " + n.cla : ""}${n.elem ? " · " + n.elem : ""}
HP ${n.hpMax} · Chakra ${n.chMax}
Atributos: ${at}
Habilidades base: ${n.hbs.join(", ") || "nenhuma"}
Técnicas:
${tec}
Como luta: ${n.tatica}`;
}

/* Guarda o NPC como uma ficha normal (aí ele aparece na Calculadora e no Sakki) */
function guardarNPC() {
  const n = NS.npc; if (!n) return;
  if (!local) { setStatus("Só dá para guardar fichas quando elas ficam neste navegador.", true); return; }
  const id = "local-" + Date.now();
  const ficha = { ...blank(), nome: n.nome + " (NPC)", jogador: "NPC", cla: n.cla, graduacao: n.grad, attrs: { ...n.attrs },
    hpMax: n.hpMax, chMax: n.chMax, hbs: n.hbs.slice(), hbCount: n.hbs.length || "", tecnicas: n.tec.map(fromDB), notas: n.tatica, npc: true };
  people = people.filter(p => !String(p.id).startsWith("exemplo")).concat([{ id, ...ficha }]);
  persistLocal(); selId = id; renderRoster();
  setStatus(`${ficha.nome} foi guardado nas suas fichas. Ele já aparece na Calculadora de golpe e no Sakki.`);
}

function renderNPC() {
  const root = $("npc-root"); if (!root) return;
  if (!BD || !JDB.length) { root.innerHTML = `<div class="panel empty">Carregando os dados do fórum…</div>`; return; }
  if (BD.erro) { root.innerHTML = `<div class="panel empty">Não deu para carregar os dados do fórum. Recarregue a página.</div>`; return; }
  if (!JH.size) jutsuHBs();
  if (!CL && typeof montarClas === "function") montarClas();
  const opt = (v, t, sel) => `<option value="${esc(v)}"${String(v) === String(sel) ? " selected" : ""}>${esc(t)}</option>`;
  const G = NPC_GRAD[NS.grad], f = NS.fase;

  root.innerHTML = `<div class="calc">
    <div class="panel stack">
      <h2>Gerar NPC</h2>
      <p class="note">Escolha o tipo de inimigo (ou aliado) e clique em Gerar. Os atributos seguem as regras do fórum e só entram técnicas que o NPC consegue usar.</p>
      <div class="form-grid">
        <label class="f">Nome (vazio = sorteia)<input id="npc-nome" value="${esc(NS.nome)}" placeholder="ex.: Kuroda Ren"></label>
        <label class="f">Sexo<select id="npc-sexo">${opt("", "Aleatório", NS.sexo)}${opt("M", "Masculino", NS.sexo)}${opt("F", "Feminino", NS.sexo)}</select></label>
        <label class="f">Graduação<select id="npc-grad">${Object.entries(NPC_GRAD).map(([k, g]) => opt(k, g.n, NS.grad)).join("")}</select></label>
        <label class="f">Força<select id="npc-fase">${NPC_FASE.map((n, i) => opt(i, n, NS.fase)).join("")}</select></label>
        <label class="f">Estilo<select id="npc-estilo">${Object.entries(NPC_ESTILO).map(([k, n]) => opt(k, n, NS.estilo)).join("")}</select></label>
        <label class="f">Elemento<select id="npc-elem">${opt("?", "Aleatório", NS.elem)}${NPC_ELEM.map(e => opt(e, e, NS.elem)).join("")}${opt("", "Nenhum", NS.elem)}</select></label>
        <label class="f">Clã<select id="npc-cla">${opt("", "Sem clã", NS.cla)}${(CL || []).map(c => opt(c.n, c.n, NS.cla)).join("")}</select></label>
      </div>
      <p class="note">${esc(G.n)} ${esc(NPC_FASE[f].toLowerCase())}: ${G.pts[f]} pontos de atributo · ${G.hp[f]} de HP e Chakra base · ${G.hb[f]} habilidade(s) base · até ${G.tec[f]} técnica(s) de Rank ${G.rk[f]} ou menor.</p>
      <div class="row"><button type="button" class="btn primary" id="npc-gerar">${NS.npc ? "Gerar outro" : "Gerar NPC"}</button></div>
    </div>
    <div class="panel stack" id="npc-out">${NS.npc ? cartaNPC(NS.npc) : `<div class="empty">O NPC gerado aparece aqui.</div>`}</div>
  </div>`;

  const liga = (id, k, conv) => { const el = $(id); el.onchange = el.oninput = () => { NS[k] = conv ? conv(el.value) : el.value; if (el.tagName === "SELECT") renderNPC(); }; };
  liga("npc-nome", "nome"); liga("npc-sexo", "sexo"); liga("npc-grad", "grad"); liga("npc-fase", "fase", Number);
  liga("npc-estilo", "estilo"); liga("npc-elem", "elem"); liga("npc-cla", "cla");
  $("npc-gerar").onclick = () => { gerarNPC(); renderNPC(); };
  const cp = $("npc-copiar"); if (cp) cp.onclick = async () => {
    try { await navigator.clipboard.writeText(npcTexto(NS.npc)); setStatus("Texto do NPC copiado. É só colar no fórum."); }
    catch (e) { const t = $("npc-txt"); t.hidden = false; t.select(); setStatus("Não deu para copiar sozinho: o texto está selecionado, use Ctrl+C.", true); }
  };
  const gd = $("npc-guardar"); if (gd) gd.onclick = guardarNPC;
}

function cartaNPC(n) {
  const d = derive({ ...blank(), attrs: n.attrs, hpMax: n.hpMax, chMax: n.chMax });
  const tecs = n.tec.length ? `<div class="tablewrap"><table><thead><tr><th>Técnica</th><th>Rank</th><th>Tipo</th><th>Classe</th></tr></thead><tbody>
      ${n.tec.map(r => `<tr><td>${esc(r[0])}</td><td><span class="rank${rkNum(r[1]) >= 4 ? " hi" : ""}">${esc(r[1])}</span></td><td>${esc(r[2])}</td><td>${esc((r[3] || "").split("").map(c => ({ O: "Ofensiva", D: "Defensiva", S: "Suplementar" })[c]).filter(Boolean).join(", "))}</td></tr>`).join("")}
    </tbody></table></div>` : `<p class="note">Nenhuma técnica de habilidade base.</p>`;
  return `<div class="spread"><div><h2>${esc(n.nome)}</h2>
      <div class="chips"><span class="chip">${esc(n.gradN)} ${esc(n.fase.toLowerCase())}</span><span class="chip">${esc(NPC_ESTILO[n.estilo])}</span>${n.cla ? `<span class="chip">Clã ${esc(n.cla)}</span>` : ""}${n.elem ? `<span class="chip">${esc(n.elem)}</span>` : ""}</div></div></div>
    <div class="stats">
      <div class="stat"><div class="k">HP</div><div class="v">${fmt(n.hpMax)}</div></div>
      <div class="stat"><div class="k">Chakra</div><div class="v">${fmt(n.chMax)}</div></div>
      <div class="stat"><div class="k">Vigor (ST)</div><div class="v">${fmt(d.stMax)}</div></div>
      <div class="stat"><div class="k">Atributos</div><div class="v">${attrRules(n.attrs).soma}<small> / ${ATTR_MAX_SUM}</small></div></div>
    </div>
    <div class="attrs">${ATTRS.map(([k, nm]) => `<div class="attr"><span>${esc(nm)}</span><b>${n.attrs[k]}</b></div>`).join("")}</div>
    <div><h3>Habilidades base</h3><div class="chips" style="margin-top:6px">${n.hbs.length ? n.hbs.map(h => `<span class="chip">${esc(h)}</span>`).join("") : `<span class="chip">nenhuma</span>`}</div></div>
    <div class="stack tight"><h3>Técnicas (${n.tec.length})</h3>${tecs}</div>
    <div class="callout"><b>Como luta:</b> ${esc(n.tatica)}</div>
    <div class="row"><button type="button" class="btn" id="npc-copiar">Copiar texto</button><button type="button" class="btn primary" id="npc-guardar">Guardar nas minhas fichas</button></div>
    <textarea id="npc-txt" rows="8" hidden readonly>${esc(npcTexto(n))}</textarea>
    <p class="note">Guardado, o NPC vira uma ficha comum: dá para editar, usar na Calculadora de golpe e no Sakki. Técnicas da Academia e vantagens não entram no sorteio; ajuste no editor se quiser.</p>`;
}
